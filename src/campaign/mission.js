// Runs a campaign chapter: steps, objectives, scripted hordes, interactables, radio.
import * as THREE from 'three';
import { SPEAKERS } from './chapters.js';
import { settings } from '../core/settings.js';

// placeholder voices: the system's English text-to-speech voices, cast by speaker
const FEMALE = /zira|female|samantha|susan|hazel|karen|moira|tessa|victoria|fiona|serena|libby|aria|jenny|sonia|catherine|natasha|clara|emma|ava|allison/i;
const MALE = /david|male|mark|george|daniel|alex|fred|guy|ryan|thomas|james|christopher|eric|brian|oliver/i;
// English voices only (the lines are English; a system default such as Swedish would read them
// phonetically), best first: neural / natural / online voices sound far less robotic
const QUALITY = (x) => (/natural|neural|online/i.test(x.name) ? 0 : /google/i.test(x.name) ? 1 : 2) + (/en-(us|gb)/i.test(x.lang) ? 0 : 0.5);
function castVoice(v) {
  const S = window.speechSynthesis; if (!S) return null;
  const all = S.getVoices().filter((x) => /^en([-_]|$)/i.test(x.lang)).sort((a, b) => QUALITY(a) - QUALITY(b));
  if (!all.length) return null;
  const best = QUALITY(all[0]), top = all.filter((x) => QUALITY(x) <= best + 0.5);
  const re = v.sex === 'f' ? FEMALE : MALE;
  const pick = (l) => l.filter((x) => re.test(x.name) && !(v.sex === 'm' && FEMALE.test(x.name)));
  const list = pick(top).length ? pick(top) : pick(all).length ? pick(all) : top;
  return list[(v.pick || 0) % list.length];
}
import { Shutter, Gate, buildPickup, disposeGroup, ownMat } from './props.js';
import { patchMaterial } from '../render/materials.js';
import { Survivor } from './survivor.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const INTERACT_R = 1.7;

/** Subtitled radio queue. Lines play one after another; Enter skips the current line. */
export class Radio {
  constructor(el, audio) { this.el = el; this.audio = audio; this.queue = []; this.cur = null; this.t = 0; }
  /** queue lines; tag 'brief' lines can be dropped by drop() once their step is over */
  say(lines, tag = null) { for (const l of lines) this.queue.push({ l, tag }); }
  drop(tag) { this.queue = this.queue.filter((q) => q.tag !== tag); }
  clear() { this.queue = []; this.cur = null; this._render(); this.hush(); }
  skip() { if (this.cur) { this.t = 0; this.hush(); } }
  /** stop any voice that is speaking */
  hush() { clearTimeout(this._spkT); this._utt = null; try { window.speechSynthesis?.cancel(); } catch { /* */ } this.speaking = false; }
  pauseVoice(on) { try { const S = window.speechSynthesis; if (S) on ? S.pause() : S.resume(); } catch { /* */ } }
  get busy() { return !!this.cur || this.queue.length > 0; }
  _speak(who, text) {
    const S = window.speechSynthesis, sp = SPEAKERS[who];
    if (!settings.voices || !S || !sp?.voice) return;
    const v = castVoice(sp.voice); if (!v) return;   // no English voice installed: subtitles only
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang || 'en-US';
    u.pitch = sp.voice.pitch ?? 1; u.rate = sp.voice.rate ?? 1; u.volume = Math.min(1, (settings.volume ?? 0.8) * 1.1);
    u.onend = u.onerror = () => { if (this._utt === u) this.speaking = false; };
    this._utt = u; this.speaking = true;
    S.cancel();
    clearTimeout(this._spkT); this._spkT = setTimeout(() => { if (this._utt === u) S.speak(u); }, 300);   // after the key-up squelch
  }
  update(dt) {
    // a line stays up for its reading time, and for as long as its voice is still talking
    if (this.cur) { this.t -= dt; if (this.t <= 0 && !(this.speaking && this.t > -12)) { this.cur = null; this._render(); this.gap = 0.35; } return; }
    if (this.gap > 0) { this.gap -= dt; return; }
    if (!this.queue.length) return;
    const [who, text] = this.queue.shift().l;
    this.cur = { who, text };
    this.t = 2.2 + text.length * 0.052;
    this.audio.play('radio', null, { vol: 0.5, rateVar: 0.05 });
    this._render();
    this._speak(who, text);
  }
  _render() {
    const el = this.el;
    if (!this.cur) { el.classList.remove('on'); return; }
    const s = SPEAKERS[this.cur.who] || { name: this.cur.who, color: '#ddd' };
    el.innerHTML = `<div class="r-who" style="color:${s.color}">${s.name}</div><div class="r-text"></div>`;
    el.querySelector('.r-text').textContent = this.cur.text;
    el.classList.add('on');
  }
}

export class Mission {
  constructor(game, chapter, stepIndex = 0, taken = []) {
    this.g = game;
    this.ch = chapter;
    this.i = stepIndex - 1;
    this.markers = [];          // markers for the current step's points
    this._fixtures = [];        // cabinets/panels from finished steps
    this.done = false;
    this.taken = new Set(taken); // optional pickups already used (caches; intel lives in campaign save)
    this.diff = game.campaignDiff || { hpMul: 1, dmgMul: 1, speedMul: 1 };
    this._glowGeo = new THREE.PlaneGeometry(0.55, 0.55);
    this._glowTex = glowTexture();
    // doors: closed unless an earlier step (before the resume point) opened them
    const openedBefore = new Set();
    for (let j = 0; j < stepIndex; j++) for (const id of [...(chapter.steps[j].open || []), ...(chapter.steps[j].openStart || [])]) openedBefore.add(id);
    this.doors = {};
    for (const [id, d] of Object.entries(chapter.doors || {})) if (!openedBefore.has(id)) this.doors[id] = d.style === 'gate' ? new Gate(game.world, id, d.cells, d) : new Shutter(game.world, id, d.cells);
    // scripted blasts that already happened before the resume point: the wreck is burnt and still burning
    this.fires = [];
    for (let j = 0; j < stepIndex; j++) {
      const st = chapter.steps[j];
      if (st.spill) this._makeSpill(st.spill, true);
      if (st.blast) this._blast(st.blast, true);
    }
    // survivors this chapter escorts: built now, behind the chapter title, not mid-fight
    this.npcs = {};
    for (const [id, n] of Object.entries(chapter.npcs || {})) {
      const npc = new Survivor(n.variant || 'soldier', n.look, { name: n.name, hp: n.hp, walk: n.walk, jog: n.jog, lead: n.lead, wounded: n.wounded, gunMat: game.world.mats.darkSteel });
      npc.id = id; npc.def_ = n; this.npcs[id] = npc;
    }
    // authoring check: escort paths must be straight walkable segments (the survivor does not path-find)
    for (const st of chapter.steps) if (st.type === 'escort' && st.path) {
      const pts = [st.npcAt || st.path[0], ...st.path];
      for (let k = 1; k < pts.length; k++) if (!game.level.walkLine(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1])) console.warn(`[mission] escort path blocked: ${st.obj} segment ${k - 1}->${k}`, pts[k - 1], pts[k]);
    }
    this.npc = null; this._barkT = 0;
    // zone power: the chapter's opening state plus every change scripted before the resume point
    const L = game.world.lights;
    L.resetPower();
    this._power(chapter.power, true);
    for (let j = 0; j < stepIndex; j++) {
      const st = chapter.steps[j];
      this._power(st.power, true);
      for (const p of st.points || []) this._power(p.power, true);
      this._power(st.powerDone, true);
    }
    // optional pickups (caches, intel)
    this.pickups = [];
    for (const p of chapter.pickups || []) {
      if (this.taken.has(p.id) || (p.kind === 'intel' && game.intelFound?.(p.id))) continue;
      const pk = { ...p, used: false, prog: 0, optional: true };
      pk.model = buildPickup(game.world, p.kind === 'intel' ? 'note' : p.kind, p.at, p.face);
      pk.marker = this._glow([p.at[0], p.at[1] + (p.kind === 'cache' ? 0.2 : 0), p.at[2]], p.kind === 'cache' ? 0x9dffb0 : 0xfff2d6, 0.35, 1.4, 0.7);
      this.pickups.push(pk);
    }
  }

  get step() { return this.ch.steps[this.i] || null; }

  start() { this._next(); }

  /** objective shown in the HUD */
  get objective() {
    const s = this.step; if (!s) return null;
    let prog = '';
    if (s.type === 'interact') prog = s.points.length > 1 ? `${this.used}/${s.points.length}` : '';
    else if (s.type === 'survive') prog = `${Math.ceil(Math.max(0, this.timer))}s`;
    else if (s.type === 'kill') prog = this.targets.length > 1 ? `${this.targets.filter((z) => z.dead).length}/${this.targets.length}` : '';
    else if (s.type === 'clear') prog = String(this.g.zombies.alive);
    let sub = '', warn = false;
    if (s.npc && this.npc && !this.npc.dead) {
      const hp = Math.max(0, Math.round(this.npc.hp / this.npc.maxHp * 100));
      sub = `${this.npc.name} · ${hp}%${this.npc.waiting ? ' · WAITING FOR YOU' : ''}`; warn = hp < 35;
    }
    if (s.type === 'hold') {
      prog = `${Math.min(100, Math.floor(this.holdT / s.time * 100))}%`;
      if (!this.complete) {
        if (this._holdState === 'out') { sub = s.drain ? 'RETURN TO THE AREA — PROGRESS IS DRAINING' : 'RETURN TO THE AREA'; warn = true; }
        else if (this._holdState === 'contested') { sub = 'CONTESTED — CLEAR THE AREA'; warn = true; }
        else sub = s.sub || 'STAY INSIDE THE AREA';
      }
    }
    return { text: s.obj, prog, sub, warn, complete: this.complete };
  }

  _zoneCenter(key) {
    const z = this.g.level.map.zones.find((q) => q.key === key);
    return z ? this._wp.set((z.x0 + z.x1) / 2, 1.2, (z.z0 + z.z1) / 2) : null;
  }

  /** world point for the HUD waypoint, or null. Locked onto the exact object to use;
   *  search points show their room until you're inside it. Sets this.waypointLabel. */
  get waypoint() {
    this.waypointLabel = '';
    const s = this.step; if (!s || this.complete) return null;
    const P = this.g.player.pos;
    if (s.type === 'reach') {
      const z = s.zone && this.g.level.map.zones.find((q) => q.key === s.zone);
      this.waypointLabel = s.label || (z ? z.name : 'DESTINATION');
      return s.at ? this._wp.set(s.at[0], 1.2, s.at[1]) : this._zoneCenter(s.zone);
    }
    if (s.type === 'interact') {
      const p = this._nearestPoint(Infinity); if (!p) return null;
      if (p.zone && this.g.level.zoneData(P.x, P.z, P.y)?.key !== p.zone) {
        this.waypointLabel = 'SEARCH ' + (this.g.level.map.zones.find((q) => q.key === p.zone)?.name || '');
        return this._zoneCenter(p.zone);
      }
      this.waypointLabel = p.label;
      return this._wp.set(p.at[0], p.at[1] + 0.12, p.at[2]);
    }
    if (s.type === 'escort' && this.npc && !this.npc.dead) {
      const n = this.npc, far = Math.hypot(P.x - n.pos.x, P.z - n.pos.z) > 9;
      if (far || !s.to) { this.waypointLabel = n.name; return this._wp.set(n.pos.x, 2.05, n.pos.z); }
      this.waypointLabel = s.label || 'DESTINATION';
      return this._wp.set(s.to[0], 1.2, s.to[1]);
    }
    if (s.type === 'hold') {
      if (Math.hypot(P.x - s.at[0], P.z - s.at[1]) < s.r) return null;   // the floor ring is the marker once inside
      this.waypointLabel = s.label || 'HOLD AREA';
      return this._wp.set(s.at[0], 1.2, s.at[1]);
    }
    if (s.type === 'shoot') { this.waypointLabel = s.label || 'TARGET'; return this._wp.set(s.target.at[0], s.target.at[1], s.target.at[2]); }
    if (s.type === 'kill') {
      const z = this.targets.find((t) => !t.dead);
      if (z) { this.waypointLabel = 'TARGET'; return this._wp.set(z.pos.x, 2.3 * (z.scale || 1), z.pos.z); }
    }
    return null;
  }

  /** supply terminal allowed right now */
  get safe() { return !!this.step?.safe && this.g.zombies.alive === 0; }

  /** the interactable the player can use right now (in range): objective point or optional pickup */
  get usable() {
    const s = this.step; if (!s || this.complete) return null;
    let best = s.type === 'interact' ? this._nearestPoint(INTERACT_R) : null;
    const P = this.g.player.pos;
    let bd = best ? Math.hypot(P.x - best.at[0], P.z - best.at[2]) : INTERACT_R;
    for (const p of this.pickups) {
      if (p.used) continue;
      const d = Math.hypot(P.x - p.at[0], P.z - p.at[2]);
      if (d < bd && Math.abs(P.y + 1.0 - p.at[1]) < 1.6) { bd = d; best = p; }
    }
    return best;
  }

  /** verb shown in the interact prompt */
  verbFor(p) { return p.optional ? (p.kind === 'cache' ? 'OPEN' : 'READ') : (p.verb || this.step.verb || 'USE'); }

  _nearestPoint(maxD) {
    const s = this.step, P = this.g.player.pos;
    let best = null, bd = maxD;
    for (const p of s.points) {
      if (p.used) continue;
      const d = Math.hypot(P.x - p.at[0], P.z - p.at[2]);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  _openDoors(ids) {
    for (const id of ids || []) { const d = this.doors[id]; if (d && !d.open) { d.openUp(); this.g.audio.play('machine', d.center, { vol: 0.9, ref: 4 }); this.g.audio.play('alarm', d.center, { vol: 0.25, ref: 4 }); } }
  }

  _next() {
    this._clearMarkers();
    this.i++;
    const s = this.step;
    if (!s) { this.done = true; this.g.onChapterComplete(); return; }
    this.complete = false; this.pauseT = 0;
    this.spawned = 0; this.spawnCd = 1.2; this.timer = s.time || 0;
    this.holdT = 0; this._holdState = '';
    if (s.type === 'hold') this._ring = this._holdRing(s);
    if (s.npc) this._bringNpc(s);
    if (s.npcLeave) this._dismissNpc();
    this._power(s.power);
    this.used = 0; this.targets = [];
    if (s.points) for (const p of s.points) {
      p.used = false; p.prog = 0;
      const m = { point: p, model: buildPickup(this.g.world, p.kind || 'console', p.at, p.face) };
      if (!p.kind || p.kind === 'console') { m.model.accent = this._consoleStrip(p.at, p.face); m.model.group.add(m.model.accent); }
      m.glow = this._glow(p.at, 0xffb040, 0.6);
      this.markers.push(m);
    }
    const L = this.g.level;
    if (s.spawn) for (const [type, x, z, f = 0] of s.spawn) this.targets.push(this.g.spawnZombie(type, x, z, this._mods(s), L.multi ? L.floorH(x, z, f) : 0));
    this._openDoors(s.openStart);
    // unplayed instructions from the previous step are stale now; story lines from 'done' stay
    this.g.radio.drop('brief');
    if (s.radio) this.g.radio.say(s.radio, 'brief');
    if (s.checkpoint) this.g.saveCheckpoint(this.i, [...this.taken]);
    this.g.onObjective(s);
  }

  /** put the step's survivor in the world (or keep the one already walking with you) */
  _bringNpc(s) {
    const n = this.npcs[s.npc]; if (!n) return;
    const g = this.g;
    if (this.npc !== n || !n.active || n.dead) {
      if (this.npc && this.npc !== n) this._dismissNpc();
      const at = s.npcAt || n.def_.at || [g.player.pos.x + 1.5, g.player.pos.z];
      n.spawn(at[0], at[1], { yaw: n.def_.yaw ?? 0 });
      g.scene.add(n.mesh);
      n.onHurt = (npc, amt) => {
        const b = npc.def_.barks || {};
        g.audio.play('grunt', { x: npc.pos.x, y: 1.5, z: npc.pos.z }, { vol: 0.8, rate: npc.def_.variant === 'survivorM' ? 0.95 : 1.35 });
        if (this._barkT <= 0) {
          const low = npc.hp < npc.maxHp * 0.35;
          const line = low ? b.low : b.hurt;
          if (line) { g.radio.say([pick2(line)]); this._barkT = low ? 9 : 7; }
        }
      };
      n.onDeath = (npc) => g.onMissionFail(`${npc.name} IS DEAD`, npc.def_.deathLine);
    }
    this.npc = n; g.escort = n;
    n.mode = s.path ? 'path' : s.hold ? 'hold' : 'follow';
    n.path = s.path || null; n.pathI = 0; n.arrived = false;
    if (s.npcHp) n.hp = Math.min(n.maxHp, n.hp + n.maxHp * s.npcHp);
  }

  _dismissNpc() {
    const n = this.npc; if (!n) return;
    n.active = false; n.mesh.removeFromParent();
    this.npc = null; this.g.escort = null;
  }

  /** zone power changes: { zoneKey: 'normal' | 'dark' | 'red' | 'flicker' | 'off' } */
  _power(map, instant = false) {
    if (!map) return;
    for (const [zone, mode] of Object.entries(map)) this.g.world.lights.setZonePower(zone, mode, { instant });
  }

  /** hold-area floor marker: a dashed ring whose arc fills with progress */
  _holdRing(s) {
    const mat = ownMat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4,
      uniforms: { uProg: { value: 0 }, uCol: { value: new THREE.Color(5, 2.2, 0.35) }, uWarn: { value: 0 }, uTime: { value: 0 }, uR: { value: s.r } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uProg, uWarn, uTime, uR; uniform vec3 uCol;
        void main(){
          float d = length(vP), a = atan(vP.x, vP.y) / 6.2831853 + 0.5;
          float edge = 1.0 - smoothstep(0.0, 0.07, abs(d - uR + 0.08));
          float inner = 1.0 - smoothstep(0.0, 0.035, abs(d - uR + 0.3));
          float dash = step(0.45, fract(a * uR * 9.0 - uTime * 0.25));
          float filled = step(a, uProg);
          float fill = smoothstep(uR, 0.0, d) * 0.05;
          float pulse = 0.65 + 0.35 * sin(uTime * (uWarn > 0.5 ? 9.0 : 3.0));
          vec3 c = mix(uCol, vec3(6.0, 0.45, 0.25), uWarn);
          float k = edge * mix(0.22 * dash, 1.0, filled) * pulse + inner * 0.35 * filled + fill * pulse;
          gl_FragColor = vec4(c * k, 1.0);
        }`,
    }));
    const m = new THREE.Mesh(new THREE.CircleGeometry(s.r + 0.05, 96), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(s.at[0], (s.y ?? 0) + 0.025, s.at[1]);
    m.renderOrder = 4;
    this.g.scene.add(m);
    return m;
  }

  _animRing(m, s, st, t) {
    const u = m.material.uniforms;
    u.uProg.value = Math.min(1, this.holdT / s.time); u.uTime.value = t;
    u.uWarn.value += ((st === 'hold' ? 0 : 1) - u.uWarn.value) * 0.15;
  }

  _mods(s) {
    const m = s.horde?.mods || {}, d = this.diff;
    return { hpMul: (m.hpMul || 1) * d.hpMul, speedMul: (m.speedMul || 1) * d.speedMul, dmgMul: (m.dmgMul || 1) * d.dmgMul };
  }

  /** a world hit (bullet impact or explosion) — 'shoot' steps finish when it lands on the target */
  onImpact(p) {
    const s = this.step; if (!s || this.complete || s.type !== 'shoot') return;
    const t = s.target.at;
    if (Math.hypot(p.x - t[0], p.y - t[1], p.z - t[2]) < (s.target.r || 1.5)) this._finish();
  }

  /**
   * scripted blast: { at: [x, y, z], R, k, mark (kit.marks key to char), fire: { i, range, area: [hx, hz], life } }.
   * instant (checkpoint resume): no damage or noise, just the burnt wreck and its fire.
   */
  /** a spreading puddle of fuel: glossy, dark, growing to radius r */
  _makeSpill(sp, instant = false) {
    if (this._spill) return;
    const mat = ownMat(patchMaterial(new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -3 }), {}));
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat);
    m.rotation.x = -Math.PI / 2; m.position.set(sp.at[0], (sp.y ?? 0) + 0.012, sp.at[1]); m.renderOrder = 3;
    m.userData.r = sp.r || 2.5; m.userData.k = instant ? 1 : 0.02;
    m.scale.set(m.userData.r * m.userData.k * 1.15, m.userData.r * m.userData.k, 1);
    this.g.scene.add(m); this._spill = m;
  }

  _blast(b, instant = false) {
    const g = this.g, W = g.weapons;
    if (this._spill) { disposeGroup(this._spill); this._spill = null; }
    const p = new THREE.Vector3(...b.at);
    const mark = b.mark && g.world.kit.marks?.[b.mark];
    if (mark?.group && !mark.burnt) {
      mark.burnt = true;
      const burnt = Mission._burnt || (Mission._burnt = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.92, metalness: 0.2 }), {}));
      mark.group.traverse((o) => { if (o.isMesh) { o.userData.mat0 = o.material; o.material = burnt; } });
    }
    if (!instant) {
      W.blast(p, b.R || 14, b.k || 2.2);
      // secondary bursts as the barrel splits and the spill catches
      const sub = b.sub || [[0.45, 4, -2.5], [1.2, -3.5, 1.0], [2.1, 1.5, 0.5]];
      for (const [t, dx, dz] of sub) setTimeout(() => { if (this.done) return; W.explode(p.clone().add(new THREE.Vector3(dx, 0.4, dz)), false, { R: 6, DM: 0.9, noCluster: true }); }, t * 1000);
      g.pipeline.fx.flash = Math.max(g.pipeline.fx.flash, 0.9);
    }
    // fires: on the wreck and on the burning spill ({ at?, area, rate?, i, range } or a list);
    // the first one also lights the area through the shared explosion light
    const fires = b.fire ? (Array.isArray(b.fire) ? b.fire : [b.fire]) : [];
    fires.forEach((fd, i) => {
      const at = fd.at ? new THREE.Vector3(...fd.at) : p.clone().setY(p.y + 0.4);
      this.fires.push({ pos: at, area: fd.area || [4, 1.2], rate: fd.rate ?? 1, t: 0, life: fd.life ?? Infinity, emit: 0, smoke: 0 });
      if (i === 0) W.setFire(at.clone().setY(at.y + 1.2), fd.i ?? 320, fd.range ?? 34);
    });
  }

  _updateFires(dt) {
    const g = this.g, fx = g.fx, P = g.player.pos;
    for (const f of this.fires) {
      f.t += dt;
      const fade = f.life === Infinity ? 1 : Math.max(0, 1 - f.t / f.life);
      if (fade <= 0) continue;
      const [hx, hz] = f.area;
      f.emit += dt * 46 * fade * f.rate;
      while (f.emit >= 1) {
        f.emit--;
        const u = (Math.random() * 2 - 1) * hx, v = (Math.random() * 2 - 1) * hz;
        const at = new THREE.Vector3(f.pos.x + u, f.pos.y - 0.2 + Math.random() * 0.8, f.pos.z + v);
        fx.add.emit({ pos: at, vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.6 + Math.random() * 2.2, (Math.random() - 0.5) * 0.6), life: 0.5 + Math.random() * 0.6, size: 0.35 + Math.random() * 0.5, grow: 1.1, color: [1, 0.38 + Math.random() * 0.2, 0.08], glow: 5, drag: 1.2 });
        if (Math.random() < 0.12) fx.add.emit({ pos: at, vel: new THREE.Vector3((Math.random() - 0.5) * 2, 3 + Math.random() * 4, (Math.random() - 0.5) * 2), life: 1.4 + Math.random(), size: 0.012, color: [1, 0.55, 0.15], glow: 8, drag: 0.6 });
      }
      f.smoke += dt * 7 * fade * f.rate;
      while (f.smoke >= 1) {
        f.smoke--;
        fx.lit.emit({ pos: new THREE.Vector3(f.pos.x + (Math.random() * 2 - 1) * hx, f.pos.y + 2.2, f.pos.z + (Math.random() * 2 - 1) * hz), vel: new THREE.Vector3(0.4 + Math.random() * 0.4, 1.4 + Math.random(), (Math.random() - 0.5) * 0.4), life: 5 + Math.random() * 3, size: 1.2, grow: 1.6, color: [0.05, 0.045, 0.04], alpha: 0.55, drag: 0.4, fade: 2 });
      }
      // standing in it hurts, the living and the dead alike
      const inFire = (x, z, pad) => Math.abs(x - f.pos.x) < hx + pad && Math.abs(z - f.pos.z) < hz + pad;
      if (inFire(P.x, P.z, 0.8) && fade > 0.3) g.player.damage(22 * dt, null, 0, true);
      for (const z of g.zombies.active) if (!z.dead && !z.decor && inFire(z.pos.x, z.pos.z, 0.6)) z.damage(60 * dt, 'torso', z.pos, z.lastHitDir, { noRagdoll: false });
    }
  }

  _finish() {
    const s = this.step;
    this.complete = true;
    if (s.blast) this._blast(s.blast);
    if (s.spill) this._makeSpill(s.spill);
    this.pauseT = Math.min(s.pause || 0.5, 1.5);
    if (s.done) this.g.radio.say(s.done);
    this._openDoors(s.open);
    this._power(s.powerDone);
    if (this._ring) { disposeGroup(this._ring); this._ring = null; }
    this.g.onObjectiveDone(s);
  }

  update(dt, input) {
    const g = this.g, P = g.player.pos;
    for (const d of Object.values(this.doors)) d.update(dt);
    if (this.fires.length) this._updateFires(dt);
    if (this._spill && this._spill.userData.k < 1) { const u = this._spill.userData; u.k = Math.min(1, u.k + dt / 5); const e = Math.sqrt(u.k); this._spill.scale.set(u.r * e * 1.15, u.r * e, 1); }
    const s = this.step; if (!s || this.done) return;
    this._hold = 0;
    // marker glows: pulse, billboard, fade with distance
    const pulse = 0.5 + Math.sin(g.time * 4.5) * 0.5;
    for (const m of this.markers) this._animGlow(m.glow, m.point.at, m.point.used ? 0 : 0.35 + pulse * 0.45, P);
    for (const p of this.pickups) if (!p.used) this._animGlow(p.marker, p.at, 0.12 + pulse * 0.12, P, 7);
    // interaction (objective points and optional pickups share the F key)
    const u = this.complete ? null : this.usable;
    if (u && input.down('KeyF')) {
      const hold = u.optional ? (u.hold || 0.7) : (u.hold || s.hold || 1);
      u.prog = (u.prog || 0) + dt;
      this._hold = Math.min(1, u.prog / hold);
      if (Math.random() < dt * 6) g.audio.play('mech', null, { vol: 0.15, rate: 0.6 + this._hold * 0.6 });
      if (u.prog >= hold) this._use(u, s);
    }
    if (this.complete) {
      // short beat, then the next objective (and its pin) right away; closing radio lines keep playing
      this.pauseT -= dt;
      if (this.pauseT <= 0) this._next();
      return;
    }
    this._horde(dt, s);
    switch (s.type) {
      case 'reach': {
        const ok = s.at ? Math.hypot(P.x - s.at[0], P.z - s.at[1]) < (s.r || 2) : g.level.zoneData(P.x, P.z, P.y)?.key === s.zone;
        if (ok) this._finish();
        break;
      }
      case 'interact': if (this.used >= s.points.length) this._finish(); break;
      case 'survive': this.timer -= dt; if (this.timer <= 0) this._finish(); break;
      case 'kill': if (this.targets.every((z) => z.dead)) this._finish(); break;
      case 'clear': if (g.zombies.alive === 0 && this.spawned >= (s.horde?.total ?? 0)) this._finish(); break;
      case 'talk': if (!g.radio.busy) this._finish(); break;
      case 'escort': {
        const n = this.npc; if (!n) { this._finish(); break; }
        if (n.dead) break;   // the failure is raised by the death callback
        // a follower stops ~3 m off your shoulder: with you inside the area it counts once it is close behind
        let there = n.arrived;
        if (!s.path) {
          const R = s.r || 2.5, nd = Math.hypot(n.pos.x - s.to[0], n.pos.z - s.to[1]), pd = Math.hypot(P.x - s.to[0], P.z - s.to[1]);
          there = nd < R || (pd < R && nd < R + 3.5 && n.distToPlayer < 4.5);
        }
        if (there) { this._finish(); break; }
        this._barkT -= dt;
        const b = n.def_.barks || {};
        if (this._barkT <= 0 && n.waiting && b.wait) { g.radio.say([pick2(b.wait)]); this._barkT = 14; }
        break;
      }
      case 'hold': {
        const inside = Math.hypot(P.x - s.at[0], P.z - s.at[1]) < s.r;
        const contested = inside && s.contest && g.zombies.active.some((z) => !z.dead && !z.decor && Math.hypot(z.pos.x - s.at[0], z.pos.z - s.at[1]) < s.r);
        if (inside && !contested) this.holdT += dt;
        else if (!inside && s.drain) this.holdT = Math.max(0, this.holdT - dt * s.drain);
        const st = inside ? (contested ? 'contested' : 'hold') : 'out';
        if (st !== this._holdState) {
          if (this._holdState && st === 'out') g.audio.play('dry', null, { vol: 0.6, rate: 0.6 });
          this._holdState = st;
        }
        if (this._ring) this._animRing(this._ring, s, st, g.time);
        if (this.holdT >= s.time) this._finish();
        break;
      }
    }
  }

  _use(u, s) {
    const g = this.g;
    u.used = true;
    if (u.optional) {
      this.taken.add(u.id);
      disposeGroup(u.model.group); disposeGroup(u.marker);
      g.onPickup(u);
      return;
    }
    this.used++;
    const m = this.markers.find((q) => q.point === u);
    const takes = ['keycard', 'drive', 'note', 'case'].includes(u.kind);
    if (m) {
      if (takes) disposeGroup(m.model.group);
      else if (m.model.accent) m.model.accent.material.color.setRGB(...(u.fail ? [3.2, 0.16, 0.05] : [0.22, 3.2, 0.45]));
    }
    g.audio.play(u.fail ? 'dry' : takes ? 'pin' : 'buy', null, { vol: 0.7, rate: u.fail ? 0.5 : 1 });
    if (u.kind === 'console' || !u.kind) g.audio.play('machine', { x: u.at[0], y: u.at[1], z: u.at[2] }, { vol: 0.6, ref: 3 });
    g.message('', u.msg || `${u.label} — ${takes ? 'ACQUIRED' : 'ONLINE'}`, 1.8);
    if (u.radio) g.radio.say(u.radio);
    this._power(u.power);
  }

  /** hold progress 0..1 for the HUD bar (0 when not holding) */
  get holdProgress() { return this._hold || 0; }

  _horde(dt, s) {
    const h = s.horde; if (!h) return;
    const g = this.g;
    if (this.spawned >= (h.total ?? Infinity)) return;
    this.spawnCd -= dt;
    if (this.spawnCd > 0 || g.zombies.alive >= Math.min(h.cap || 8, g.q.maxZombies)) return;
    const p = g.waves.spawnPoint(h.minD || 12);
    this.spawnCd = rnd(...(h.rate || [2, 4]));
    if (!p) return;
    g.spawnZombie(pick(h.mix), p.x, p.z, this._mods(s), p.y);
    this.spawned++;
  }

  _glow(at, color, opacity, hdr = 4, size = 1) {
    const gm = ownMat(new THREE.MeshBasicMaterial({ map: this._glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity }));
    gm.color.multiplyScalar(hdr);          // HDR: blooms like a real light source in the pipeline
    const glow = new THREE.Mesh(this._glowGeo, gm);
    glow.scale.setScalar(size);
    glow.position.set(at[0], at[1] + 0.12, at[2]);
    glow.renderOrder = 5;
    this.g.scene.add(glow);
    return glow;
  }

  _animGlow(glow, at, op, P, maxD = 30) {
    const d = Math.hypot(P.x - at[0], P.z - at[2]);
    glow.material.opacity = op * Math.min(1, Math.max(0, (maxD - d) / 4));
    glow.quaternion.copy(this.g.camera.quaternion);
  }

  /** amber status strip on existing consoles (generators, breakers) */
  _consoleStrip(at, face = [1, 0]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), ownMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.4, 0.2) })));
    m.position.set(at[0] + face[0] * 0.01, at[1] + 0.12, at[2] + face[1] * 0.01);
    m.rotation.y = Math.atan2(face[0], face[1]);
    return m;
  }

  _clearMarkers() {
    for (const m of this.markers) {
      if (m.glow) disposeGroup(m.glow);
      const takes = ['keycard', 'drive', 'note', 'case'].includes(m.point.kind);
      // persistent fixtures (cabinets, keypads, console strips) stay in the world until the chapter ends
      if (takes) { if (!m.point.used) disposeGroup(m.model.group); }
      else this._fixtures.push(m.model.group);
    }
    this.markers = [];
  }

  dispose() {
    this.g.world.lights.resetPower();
    this.g.weapons.setFire(null); this.fires = [];
    if (this._spill) { disposeGroup(this._spill); this._spill = null; }
    for (const m of Object.values(this.g.world.kit.marks || {})) if (m.burnt) { m.burnt = false; m.group.traverse((o) => { if (o.isMesh && o.userData.mat0) o.material = o.userData.mat0; }); }
    this._dismissNpc();
    for (const n of Object.values(this.npcs)) { n.mesh.removeFromParent(); n.material.dispose(); }
    this.npcs = {};
    if (this._ring) { disposeGroup(this._ring); this._ring = null; }
    for (const m of this.markers) { if (m.glow) disposeGroup(m.glow); disposeGroup(m.model.group); }
    this.markers = [];
    this._fixtures.forEach(disposeGroup); this._fixtures = [];
    for (const p of this.pickups) { if (!p.used) { disposeGroup(p.model.group); disposeGroup(p.marker); } }
    for (const d of Object.values(this.doors)) d.dispose();
    this.doors = {};
    this.done = true;
  }
}
Mission.prototype._wp = new THREE.Vector3();

const pick2 = (a) => a[Math.floor(Math.random() * a.length)];

function pick(mix) {
  let s = 0; for (const v of Object.values(mix)) s += v;
  let r = Math.random() * s;
  for (const [k, v] of Object.entries(mix)) { r -= v; if (r <= 0) return k; }
  return 'walker';
}

let _glow = null;
function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  _glow = new THREE.CanvasTexture(c);
  return _glow;
}
