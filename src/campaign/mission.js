// Runs a campaign chapter: steps, objectives, scripted hordes, interactables, radio.
import * as THREE from 'three';
import { SPEAKERS } from './chapters.js';
import { settings } from '../core/settings.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
import { Shutter, Gate, buildPickup, disposeGroup, ownMat } from './props.js';
import { buildGunProp, weaponMaterials } from '../weapons/models.js';
import { patchMaterial } from '../render/materials.js';
import { Survivor } from './survivor.js';
import { Helicopter } from './heli.js';
import { FlowField } from '../game/nav.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const INTERACT_R = 1.7, TAKES = ['keycard', 'drive', 'note', 'case', 'guncase', 'lmg', 'recorder'];

/** file name of a recorded line (tools/voice/record.py computes the same one) */
export function voiceKey(who, text) {
  let h = 5381; const s = who + '|' + text;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) >>> 0;
  return who.toLowerCase() + '_' + h.toString(16).padStart(8, '0');
}
const VOICES = './voice/';

/**
 * Subtitled radio queue with recorded voices (public/voice). Lines play one after another; Enter skips the
 * current one. Someone who is there in person speaks from where they stand, everyone else over the radio.
 */
export class Radio {
  constructor(el, audio) {
    this.el = el; this.audio = audio; this.queue = []; this.cur = null; this.t = 0; this.speaking = false;
    this.clips = new Map();     // key -> promise of the compressed file
    this.where = null;          // set by the mission: speaker -> position of the person, or null when only on the radio
    this.index = null;
    this.ready = fetch(VOICES + 'index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((x) => { this.index = x; });
  }
  /** queue lines; tag 'brief' lines can be dropped by drop() once their step is over */
  say(lines, tag = null) { for (const l of lines) { if (typeof l?.[0] !== 'string' || typeof l[1] !== 'string') { console.error('[radio] not a line: ' + JSON.stringify(l)); continue; } this.queue.push({ l, tag }); this._load(l[0], l[1]); } }
  drop(tag) { this.queue = this.queue.filter((q) => q.tag !== tag); }
  clear() { this.queue = []; this.cur = null; this._render(); this.hush(); }
  skip() { if (this.cur) { this.t = 0; this.hush(); } }
  /** stop any voice that is speaking */
  hush() { const v = this._v; this._v = null; this._say = null; this.speaking = false; if (v) this.audio.stopSpeech(v); }
  get busy() { return !!this.cur || this.queue.length > 0; }

  /** fetch a line's file ahead of time, so that it starts on time */
  _load(who, text) {
    const k = voiceKey(who, text);
    if (!settings.voice || (this.index && !this.index[k])) return null;
    if (!this.clips.has(k)) this.clips.set(k, this.ready.then(() => (this.index[k] ? fetch(VOICES + k + '.mp3').then((r) => (r.ok ? r.arrayBuffer() : null)) : null)).catch(() => { this.clips.delete(k); return null; }));
    return this.clips.get(k);
  }
  /** all lines of a chapter, a few at a time and only its own */
  async preload(chapter) {
    this.clips.clear();
    const todo = [], walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) for (let i = 0; i + 1 < o.length; i++) if (SPEAKERS[o[i]] && typeof o[i + 1] === 'string') todo.push([o[i], o[i + 1]]); for (const v of Object.values(o)) walk(v); };
    walk({ steps: chapter.steps, npcs: chapter.npcs, clock: chapter.clock });
    const run = this._run = {}, next = async () => { while (todo.length && this._run === run) await this._load(...todo.shift()); };
    for (let i = 0; i < 4; i++) next();
  }
  async _speak(who, text) {
    this.hush();
    const f = this._load(who, text); if (!f || !this.audio.ready) return;
    const say = this._say = {}; this.speaking = true;
    let buf = null; try { const a = await f; if (a) buf = await this.audio.ctx.decodeAudioData(a.slice(0)); } catch { /* the subtitle is enough */ }
    if (this._say !== say) return;                       // skipped or replaced while loading
    if (!buf) { this.speaking = false; return; }
    this.t = Math.max(this.t > 0 ? 1.6 : 0, buf.duration + 0.55);   // the subtitle keeps time with the voice
    const at = this.where?.(who) || null; this._who = who;
    this._v = this.audio.speech(buf, { mode: at ? 'near' : who === 'PA' ? 'pa' : 'radio', pos: at, delay: at ? 0.05 : 0.28 });
    const v = this._v; v.src.onended = () => { v.ended?.(); if (this._v === v) { this._v = null; this.speaking = false; if (v.mode === 'radio') this.audio.play('radio', null, { vol: 0.14, rate: 1.35, rateVar: 0.05 }); } };
  }
  update(dt) {
    if (this._v?.mode === 'near') { const p = this.where?.(this._who); if (p) this.audio.moveVoice(this._v, p); }
    // a line stays up for its reading time, and for as long as its voice is still talking
    if (this.cur) { this.t -= dt; if (this.t <= 0 && !(this.speaking && this.t > -12)) { this.cur = null; this._render(); this.gap = 0.35; } return; }
    if (this.gap > 0) { this.gap -= dt; return; }
    if (!this.queue.length) return;
    const [who, text] = this.queue.shift().l;
    this.cur = { who, text };
    this.t = 2.2 + text.length * 0.052;
    if (!(settings.voice && this.where?.(who))) this.audio.play('radio', null, { vol: 0.5, rateVar: 0.05 });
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
  constructor(game, chapter, stepIndex = 0, taken = [], used = [], clock = null) {
    this.g = game;
    this.ch = chapter;
    this.i = stepIndex - 1;
    this.markers = [];          // markers for the current step's points
    this._fixtures = [];        // cabinets/panels from finished steps
    this.done = false; this.clock = clock; this._clockSaid = 0; this.mates = []; game.mates = this.mates; game.still = 0;   // clock: seconds the chapter still has (step.clock), or null
    this._usedAt = used;         // points of the resumed step that were done before its checkpoint (step.saves)
    this.taken = new Set(taken); // optional pickups already used (caches; intel lives in campaign save)
    this.diff = game.campaignDiff || { hpMul: 1, dmgMul: 1, speedMul: 1 };
    this._glowGeo = new THREE.PlaneGeometry(0.55, 0.55);
    this._glowTex = glowTexture();
    // doors: closed unless an earlier step (before the resume point) opened them
    const openedBefore = new Set();
    for (let j = 0; j < stepIndex; j++) for (const id of [...(chapter.steps[j].open || []), ...(chapter.steps[j].openStart || [])]) openedBefore.add(id);
    this.doors = {};
    for (const [id, d] of Object.entries(chapter.doors || {})) if (!openedBefore.has(id)) this.doors[id] = d.style === 'gate' ? new Gate(game.world, id, d.cells, d) : new Shutter(game.world, id, d.cells, d);
    // scripted blasts that already happened before the resume point: the wreck is burnt and still burning
    this.fires = [];
    for (let j = 0; j < stepIndex; j++) {
      const st = chapter.steps[j];
      if (st.spill) this._makeSpill(st.spill, true);
      if (st.blast) this._blast(st.blast, true);
    }
    const hs = chapter.steps.find((s) => s.heli);
    this.heli = hs ? new Helicopter(game, hs.heli.land, hs.heli.y || 0) : null;
    // survivors this chapter escorts: built now, behind the chapter title, not mid-fight
    this.npcs = {};
    for (const [id, n] of Object.entries(chapter.npcs || {})) {
      const npc = new Survivor(n.variant || 'soldier', n.look, { name: n.name, hp: n.hp, walk: n.walk, jog: n.jog, lead: n.lead, wounded: n.wounded, armed: n.armed, chemlight: n.chemlight, gunMat: n.rifle === false ? null : game.world.mats.darkSteel });
      npc.id = id; npc.def_ = n; this.npcs[id] = npc;
      if (n.armed) { const gun = buildGunProp('pistol', weaponMaterials(game.world.texgen)); if (gun) npc.holdGun(gun); }
    }
    // authoring check: escort paths must be straight walkable segments (the survivor does not path-find)
    for (const st of chapter.steps) if (st.type === 'escort' && st.path) {
      const pts = [st.npcAt || st.path[0], ...st.path];
      for (let k = 1; k < pts.length; k++) if (!game.level.walkLine(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1])) console.warn(`[mission] escort path blocked: ${st.obj} segment ${k - 1}->${k}`, pts[k - 1], pts[k]);
    }
    // the dead a chapter names: bodies: [{ variant, at: [x, y, z], yaw, look, pose }]
    this.bodies = (chapter.bodies || []).map((b) => { const n = new Survivor(b.variant || 'soldier', b.look, { chemlight: false, gunMat: null }); n.spawn(b.at[0], b.at[2], { yaw: b.yaw || 0, y: b.at[1] }); n.slump(b.at[1]); n.setLOD(3, 1); n.active = false; game.scene.add(n.mesh); return n; });
    this.npc = null; this._barkT = 0;
    // voices: a survivor you can walk up to talks to you directly, not over the radio
    game.radio.preload(chapter);
    game.radio.where = (who) => { const n = this.npcs[who.toLowerCase()], P = game.player.pos; return n?.active && !n.dead && Math.hypot(n.pos.x - P.x, (n.pos.y - P.y) * 2, n.pos.z - P.z) < 22 ? { x: n.pos.x, y: n.pos.y + 1.55, z: n.pos.z } : null; };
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
    // things of the map a point sets off (point.event): already done on a resume
    chapter.steps.forEach((st, j) => { (st.points || []).forEach((p, k) => { if (p.event) this._event(p.event, j < stepIndex || (j === stepIndex && used.includes(k)), true); }); for (const [, e] of st.acts || []) this._event(e, j < stepIndex, true); });
    for (const k of used) this._power(chapter.steps[stepIndex].points?.[k]?.power, true);
    const RD = game.level.ride; this._speed0 = RD?.speed; this._speed = RD ? chapter.steps.slice(0, stepIndex).reduce((v, q) => q.speed ?? v, RD.speed) : 0; if (RD) RD.speed = this._speed;
    // optional pickups (caches, intel)
    this.pickups = []; const L2 = game.level;
    for (const p of chapter.pickups || []) {
      if (this.taken.has(p.id) || (p.kind === 'intel' && game.intelFound?.(p.id))) continue;
      const pk = { ...p, used: false, prog: 0, optional: true };
      if (p.weapon && !game.canFind(p.weapon)) { if (!p.elseCache) continue; pk.kind = 'cache'; pk.weapon = null; pk.label = 'SUPPLY CACHE'; }   // somebody else's class weapon
      pk.model = buildPickup(game.world, pk.kind === 'intel' ? 'note' : pk.kind, p.at, p.face);
      const crate = pk.kind !== 'intel', halo = haloTexture();
      pk.marker = this._glow([p.at[0], p.at[1] + (pk.kind === 'cache' ? 0.2 : 0), p.at[2]], crate ? 0x6dff96 : 0xfff2d6, 0.35, 1.4, crate ? 1.7 : 0.7);
      if (crate) pk.marker.material.map = halo;
      // a crate on the floor throws its green light around it
      if (crate && Math.abs(p.at[1] - (L2.multi ? L2.floorH(p.at[0], p.at[2], p.f || 0) : 0)) < 0.12) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), ownMat(new THREE.MeshBasicMaterial({ map: halo, color: 0x4dff80, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 })));
        m.rotation.x = -Math.PI / 2; m.position.set(p.at[0], p.at[1] + 0.015, p.at[2]); m.renderOrder = 4; pk.model.group.add(m);
      }
      this.pickups.push(pk);
    }
  }

  /** things of the map (level.events): on, and whether it is long done (now) */
  _event(name, on = true, now = false) { const g = this.g; g.level.events?.[name]?.(on, now, g.audio, g); }

  get step() { return this.ch.steps[this.i] || null; }

  start() { this._next(); }

  /** objective shown in the HUD */
  get objective() {
    const s = this.step; if (!s) return null;
    let prog = '';
    if (s.type === 'interact') prog = s.points.length > 1 ? `${this.used}/${s.points.length}` : '';
    else if (s.type === 'clear' && s.still && this._calm > 0) prog = '';
    else if (s.type === 'survive') prog = `${Math.ceil(Math.max(0, this.timer))}s`;
    else if (s.type === 'kill') prog = this.targets.length > 1 ? `${this.targets.filter((z) => z.dead).length}/${this.targets.length}` : '';
    else if (s.type === 'clear') prog = String(this.g.zombies.alive);
    let sub = '', warn = false;
    if (s.npc && this.npc && !this.npc.dead && !this.npc.safe) {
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
    return { text: this._calm > 0 && s.still?.obj || s.obj, prog, sub, warn, complete: this.complete };
  }

  _zoneCenter(key) {
    const z = this.g.level.map.zones.find((q) => q.key === key);
    return z ? this._wp.set((z.x0 + z.x1) / 2, this._fy(z.f) + 1.2, (z.z0 + z.z1) / 2) : null;
  }
  _zoneFloor(key) { return this.g.level.map.zones.find((q) => q.key === key)?.f; }

  // stacked maps: a step, point or door names its storey with f (nothing changes on single-floor maps)
  _fy(f) { const L = this.g.level; return L.multi && f != null ? L.base[f] : 0; }
  _gy(x, z, f) { const L = this.g.level; return L.relief ? L.floorH(x, z, f ?? 0) : this._fy(f); }   // the ground a marker stands on (a map with relief: that spot's height)
  _onFloor(f, p = this.g.player.pos) { const L = this.g.level; return !L.multi || f == null || L.floorAt(p.x, p.y, p.z) === f; }

  /** a goal on another storey: the marker stands at the next stair on the way there and says which way to go */
  _route(wp, f) {
    this.waypointDist = null;
    const g = this.g, L = g.level, P = g.player.pos;
    if (!wp || !L.multi || f == null) return wp;
    const pf = L.floorAt(P.x, P.y, P.z);
    if (pf === f) { this._rt = null; return wp; }
    const key = `${wp.x.toFixed(1)},${wp.z.toFixed(1)},${f}`;
    let R = this._rt;
    if (!R || R.key !== key || g.time > R.next || g.time < R.next - 1) {
      this.nav || (this.nav = new FlowField(L));
      this.nav.update(wp.x, wp.z, L.base[f] + 0.1);
      const ramp = (x, z, q) => { const zi = L.zoneOf(x, z, q); return zi >= 0 && !!L.map.zones[zi].ramp; };
      const on = ramp(Math.floor(P.x), Math.floor(P.z), pf); let hit = null, n = 0;
      this.nav.trace(P.x, P.z, pf, (x, z, q) => { n++; if (on ? !ramp(x, z, q) : ramp(x, z, q) || q !== pf) { hit = [x + 0.5, L.floorH(x + 0.5, z + 0.5, q) + 1.2, z + 0.5]; return true; } return n > 300; });
      R = this._rt = { key, next: g.time + 0.3, hit, d: this.nav.distAt(P.x, P.z, pf) };
    }
    const k = Math.abs(f - pf);
    this.waypointLabel += ` · ${k > 1 ? k + ' FLOORS' : 'ONE FLOOR'} ${f > pf ? 'UP' : 'DOWN'}`;
    if (isFinite(R.d)) this.waypointDist = R.d;
    return R.hit ? wp.set(R.hit[0], R.hit[1], R.hit[2]) : wp;
  }

  /** world point for the HUD waypoint, or null. Locked onto the exact object to use;
   *  search points show their room until you're inside it. Sets this.waypointLabel. */
  get waypoint() {
    this.waypointLabel = ''; this.waypointDist = null;
    const s = this.step; if (!s || this.complete) return null;
    const P = this.g.player.pos;
    if (s.type === 'reach') {
      const z = s.zone && this.g.level.map.zones.find((q) => q.key === s.zone);
      this.waypointLabel = s.label || (z ? z.name : 'DESTINATION');
      return this._route(s.at ? this._wp.set(s.at[0], this._gy(s.at[0], s.at[1], s.f) + 1.2, s.at[1]) : this._zoneCenter(s.zone), s.at ? s.f : z?.f);
    }
    if (s.type === 'interact') {
      const p = this._nearestPoint(Infinity); if (!p) return null;
      if (p.zone && this.g.level.zoneData(P.x, P.z, P.y)?.key !== p.zone) {
        this.waypointLabel = 'SEARCH ' + (this.g.level.map.zones.find((q) => q.key === p.zone)?.name || '');
        return this._route(this._zoneCenter(p.zone), p.f ?? this._zoneFloor(p.zone));
      }
      this.waypointLabel = p.label;
      return this._route(this._wp.set(p.at[0], p.at[1] + 0.12, p.at[2]), p.f);
    }
    if (s.type === 'escort' && this.npc && !this.npc.dead) {
      const n = this.npc, far = Math.hypot(P.x - n.pos.x, P.z - n.pos.z) > 9;
      if (far || !s.to) { this.waypointLabel = n.name; return this._wp.set(n.pos.x, n.pos.y + 2.05, n.pos.z); }
      this.waypointLabel = s.label || 'DESTINATION';
      return this._route(this._wp.set(s.to[0], this._gy(s.to[0], s.to[1], s.f) + 1.2, s.to[1]), s.f);
    }
    if (s.type === 'hold') {
      if (Math.hypot(P.x - s.at[0], P.z - s.at[1]) < s.r && this._onFloor(s.f)) return null;   // the floor ring is the marker once inside
      this.waypointLabel = s.label || 'HOLD AREA';
      return this._route(this._wp.set(s.at[0], this._gy(s.at[0], s.at[1], s.f) + 1.2, s.at[1]), s.f);
    }
    if (s.type === 'shoot') { this.waypointLabel = s.label || 'TARGET'; return this._wp.set(s.target.at[0], s.target.at[1], s.target.at[2]); }
    if (s.type === 'kill') {
      const z = this.targets.find((t) => !t.dead);
      if (z) { this.waypointLabel = 'TARGET'; return this._route(this._wp.set(z.pos.x, z.pos.y + 2.3 * (z.scale || 1), z.pos.z), this.g.level.multi ? this.g.level.floorAt(z.pos.x, z.pos.y, z.pos.z) : null); }
    }
    return null;
  }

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
  verbFor(p) { return p.optional ? (p.kind === 'cache' ? 'OPEN' : p.kind === 'guncase' ? 'TAKE' : 'READ') : (p.verb || this.step.verb || 'USE'); }

  _nearestPoint(maxD) {
    const s = this.step, P = this.g.player.pos;
    let best = null, bd = maxD > 1e6 ? maxD : 9;   // a point may be used from a little farther away than usual (r): a desk in a tight cab
    for (const p of s.points) {
      if (p.used) continue;
      let d = Math.hypot(P.x - p.at[0], P.z - p.at[2]);
      if (this.g.level.multi) { const dy = Math.abs(P.y + 1 - p.at[1]); if (dy > 1.7) { if (maxD < 1e6) continue; d += dy * 6; } }   // through the floor is not beside you
      if (d < bd && (maxD > 1e6 || d < (p.r || maxD))) { bd = d; best = p; }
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
    this.holdT = 0; this._holdState = ''; this.stepT = 0; this._said = 0; this._acted = 0; this._calm = 0;
    if (s.clock !== undefined) { this.clock = s.clock; this._clockSaid = 0; }
    if (s.type === 'hold') this._ring = this._holdRing(s);
    if (s.npc) this._bringNpc(s);
    if (s.npcLeave) this._dismissNpc();
    this._bringMates(s);
    if (s.speed != null) this._speed = s.speed;
    if (s.sound) this.g.audio.play(s.sound, null, { vol: 0.8, rateVar: 0 });
    if (s.type === 'cut') { this._cut = { t: 0, moved: false, god: this._cut ? this._cut.god : this.g.player.god }; document.body.classList.add('riding'); }
    this._power(s.power);
    if (s.beds) this._fillBeds(s);
    if (s.heli?.landed) this.heli.arrive(1, true);
    if (s.type === 'ride') this._board(s);
    this.used = 0; this.targets = [];
    const before = this._usedAt; this._usedAt = [];   // only the step a checkpoint resumes
    if (s.points) for (const [k, p] of s.points.entries()) {
      p.used = before.includes(k); p.prog = 0; if (p.used) { this.used++; continue; }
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
    if (s.checkpoint && !before.length) this._save(s);
    if (s.still) this._stillness(s.still);
    this.g.onObjective(s);
  }

  /** a retry can always be won: a checkpoint never keeps less time than the step says it needs */
  _save(s, used = []) { this.g.saveCheckpoint(this.i, [...this.taken], used, this.clock == null ? null : Math.max(this.clock, s.clockMin || 150)); }

  /** step.with: { id: [x, z, floor, yaw] | null }: others who are there too. A place: they stand (or sit: step.seats) there; null: they come along */
  _bringMates(s) {
    const g = this.g, W = s.with || {};
    for (const n of [...this.mates]) if (!(n.id in W) || n === this.npc) { this.mates.splice(this.mates.indexOf(n), 1); if (n !== this.npc) { n.active = false; n.mesh.removeFromParent(); } }
    for (const [id, at] of Object.entries(W)) {
      const n = this.npcs[id]; if (!n || n === this.npc) continue;
      if (!this.mates.includes(n)) {
        const p = at || [(this.npc || g.player).pos.x + 0.9, (this.npc || g.player).pos.z + 0.6], y = at && at[2] != null ? g.level.floorH(at[0], at[1], at[2]) : (this.npc || g.player).pos.y;
        n.spawn(p[0], p[1], { yaw: at?.[3] ?? 0, y }); g.scene.add(n.mesh); this.mates.push(n);
      } else if (at) { n.pos.set(at[0], g.level.floorH(at[0], at[1], at[2] || 0), at[1]); n.vel.set(0, 0, 0); if (at[3] != null) n.yaw = at[3]; }
      n.safe = true; n.mode = (at && !s.follow) || s.npcStay ? 'hold' : 'follow'; n.drive = at?.[3] ?? null; n.seat = s.seats?.[id] || null;
    }
    if (this.npc) this.npc.seat = s.seats?.[this.npc.id] || null;
  }

  /** everything that walks stops where it is and turns to face the sea; then all of them come. { time, yaw, n, minD } */
  _stillness(o) {
    const g = this.g; this._calm = o.time; g.still = o.time; g.stillYaw = o.yaw || 0; g.audio.play('stillness', null, { vol: 1, verb: 0.3, rateVar: 0 }); g.player.shake = Math.max(g.player.shake, 0.3);
    // still.at: [[x, z]] places in the open; only those you are not looking at, so they are simply there when you turn round
    const P = g.player, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), open = (o.at || []).filter(([x, z]) => { const dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz); return d > (o.minD || 11) && g.level.walkable(Math.floor(x), Math.floor(z), 0) && ((dx * fx + dz * fz) / d < 0.45 || !g.level.los3(P.pos.x, P.pos.y + 1.6, P.pos.z, x, g.level.floorH(x, z, 0) + 1.5, z)); }).sort(() => Math.random() - 0.5), spot = () => { const q = open.pop(); return q && { x: q[0], z: q[1], y: g.level.floorH(q[0], q[1], 0) }; };
    for (let i = 0; i < (o.n || 0) && g.zombies.alive < g.q.maxZombies; i++) { const p = spot() || g.waves.spawnPoint(o.minD || 11); if (p) g.spawnZombie(pick(this.step.horde.mix), p.x + rnd(-1, 1), p.z + rnd(-1, 1), this._mods(this.step), p.y); }
  }
  _calmUpdate(dt) {
    const g = this.g; this._calm -= dt; g.still = Math.max(0, this._calm); g.player.shake = Math.max(g.player.shake, 0.12);
    if (this._calm > 0) return;
    g.audio.play('scream', { x: g.player.pos.x, y: 3, z: g.player.pos.z + 26 }, { vol: 1.4, ref: 12, occlude: false, rate: 0.7, verb: 2 }); g.player.shake = Math.max(g.player.shake, 0.6);
    for (const z of g.zombies.active) if (!z.dead && !z.decor) { z.aggro = 6; z.groanT = Math.random() * 0.8; }
  }

  /** the chapter's own clock: it runs through steps and checkpoints until a step stops it (clock: null) */
  _clockUpdate(dt) {
    const g = this.g, C = this.ch.clock || {}; this.clock -= dt;
    while (C.lines && this._clockSaid < C.lines.length && this.clock <= C.lines[this._clockSaid || 0][0]) { const l = C.lines[this._clockSaid = this._clockSaid || 0]; this._clockSaid++; if (this.clock > l[0] - 3) g.radio.say([[l[1], l[2]]]); }
    if (this.clock <= 0) { this.clock = 0; g.onMissionFail(C.fail || 'OUT OF TIME', C.failLines); }
  }

  /** put the step's survivor in the world (or keep the one already walking with you) */
  _bringNpc(s) {
    const n = this.npcs[s.npc]; if (!n) return;
    const g = this.g;
    if (this.npc !== n || !n.active || n.dead) {
      if (this.npc && this.npc !== n) this._dismissNpc();
      const at = s.npcAt || n.def_.at || [g.player.pos.x + 1.5, g.player.pos.z];
      // where: [x, z, floor]; without a floor (or a place) it is beside the player
      const L = g.level, y = !L.multi ? 0 : at[2] != null ? L.floorH(at[0], at[1], at[2]) : g.player.pos.y;
      n.spawn(at[0], at[1], { yaw: n.def_.yaw ?? 0, y });
      g.scene.add(n.mesh);
      n.onHurt = (npc, amt) => {
        const b = npc.def_.barks || {};
        g.audio.play('grunt', { x: npc.pos.x, y: npc.pos.y + 1.5, z: npc.pos.z }, { vol: 0.8, rate: npc.def_.voice ?? 1.35 });
        if (this._barkT <= 0) {
          const low = npc.hp < npc.maxHp * 0.35;
          const line = low ? b.low : b.hurt;
          if (line) { g.radio.say([pick2(line)]); this._barkT = low ? 9 : 7; }
        }
      };
      n.onDeath = (npc) => g.onMissionFail(`${npc.name} IS DEAD`, npc.def_.deathLine);
    }
    this.npc = n; g.escort = n;
    // npcTo: she has gone ahead while you were elsewhere; npcSafe: behind a door, the infected leave her alone
    if (s.npcTo) { n.pos.set(s.npcTo[0], g.level.floorH(s.npcTo[0], s.npcTo[1], s.npcTo[2] || 0), s.npcTo[1]); n.vel.set(0, 0, 0); }
    n.safe = !!s.npcSafe; n.drive = s.npcDrive ?? null;
    n.mode = s.path ? 'path' : (s.hold && !s.npcFollow) || s.npcStay ? 'hold' : 'follow';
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

  /** one of everything the later steps create, so its shaders are ready before the chapter starts (kept until dispose) */
  warmObjects() {
    if (this._warm) return this._warm;
    const L = this._warm = [], hold = this.ch.steps.find((s) => s.type === 'hold' && s.at), take = (m) => { m.removeFromParent(); L.push(m); };
    if (hold) take(this._holdRing(hold));
    if (this.ch.steps.some((s) => s.spill) && !this._spill) { this._makeSpill({ at: [0, 0] }); take(this._spill); this._spill = null; }
    if (this.ch.steps.some((s) => s.blast)) L.push(new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), Mission._burnt || (Mission._burnt = burntMaterial())));
    for (const n of Object.values(this.npcs)) if (!n.mesh.parent) L.push(n.mesh);
    return L;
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
    m.position.set(s.at[0], (s.y ?? this._fy(s.f)) + 0.025, s.at[1]);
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
      const burnt = Mission._burnt || (Mission._burnt = burntMaterial());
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
        fx.add.emit({ pos: at, vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.6 + Math.random() * 2.2, (Math.random() - 0.5) * 0.6), life: 0.5 + Math.random() * 0.6, size: (0.35 + Math.random() * 0.5) * (f.k || 1), grow: 1.1 * (f.k || 1), color: [1, 0.38 + Math.random() * 0.2, 0.08], glow: 5, drag: 1.2 });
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
    this.pauseT = s.wait || Math.min(s.pause || 0.5, 1.5);   // wait: seconds until the next step, and its done lines only then
    for (const l of (s.lines || []).slice(this._said)) this.g.radio.say([[l[1], l[2]]]);   // story lines you outran
    this._said = s.lines?.length || 0;
    if (s.done && !s.wait) this.g.radio.say(s.done);
    if (s.shriek) this._shriek(s.shriek);
    if (s.wake) this._wake(s.wake);
    this._openDoors(s.open);
    this._power(s.powerDone);
    if (this._ring) { disposeGroup(this._ring); this._ring = null; }
    this.g.onObjectiveDone(s);
  }

  update(dt, input) {
    const g = this.g, P = g.player.pos;
    for (const d of Object.values(this.doors)) d.update(dt);
    if (this._calm > 0) this._calmUpdate(dt);
    if (this.clock != null && !this.done && !this.complete) this._clockUpdate(dt);
    if (this.heli && !this._ride) { this.heli.update(dt, g.time); this._clearPad(dt); }
    if (this.fires.length) this._updateFires(dt);
    if (this._spill && this._spill.userData.k < 1) { const u = this._spill.userData; u.k = Math.min(1, u.k + dt / 5); const e = Math.sqrt(u.k); this._spill.scale.set(u.r * e * 1.15, u.r * e, 1); }
    const s = this.step; if (!s || this.done) return;
    if (g.level.ride) { const R = g.level.ride; R.speed += (this._speed - R.speed) * Math.min(1, dt * 0.55); }
    // after a cut the light comes back
    if (this._cut && s.type !== 'cut') { document.body.classList.remove('riding'); this._cut.back = (this._cut.back || 0) + dt; const k = 1 - this._cut.back / 1.6; this._veil(Math.max(0, k)); if (this._cut.back > 0.8) g.player.god = this._cut.god; if (k <= 0) this._cut = null; }
    this._hold = 0;
    // marker glows: pulse, billboard, fade with distance
    const pulse = 0.5 + Math.sin(g.time * 4.5) * 0.5;
    for (const m of this.markers) this._animGlow(m.glow, m.point.at, m.point.used ? 0 : 0.35 + pulse * 0.45, P);
    for (const p of this.pickups) if (!p.used) {
      if (p.kind === 'intel') { this._animGlow(p.marker, p.at, 0.12 + pulse * 0.12, P, 9); continue; }
      // crates: the glow grows with the distance, so it stays a clear green light across a big room
      const far = Math.min(1, Math.max(0, (Math.hypot(P.x - p.at[0], P.z - p.at[2]) - 4) / 14));
      p.marker.scale.setScalar(1.7 + far * 2.1); this._animGlow(p.marker, p.at, 0.42 + pulse * 0.25 + far * 0.5, P, 38);
    }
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
      if (this.pauseT <= 0) { if (s.wait && s.done) g.radio.say(s.done); this._next(); }
      return;
    }
    this._horde(dt, s);
    // lines and events tied to the clock of this step (a hold: to its progress in seconds)
    this.stepT += dt; const clock = s.type === 'hold' ? this.holdT : this.stepT;
    while (s.lines && this._said < s.lines.length && clock >= s.lines[this._said][0]) { const l = s.lines[this._said++]; g.radio.say([[l[1], l[2]]]); }
    while (s.acts && this._acted < s.acts.length && clock >= s.acts[this._acted][0]) this._event(s.acts[this._acted++][1]);
    if (s.heli && !s.heli.landed && this.heli.state === 'away' && s.type === 'hold' && this.holdT >= s.time * s.heli.from) this.heli.arrive(Math.min(38, s.time * (1 - s.heli.from) - 2));
    switch (s.type) {
      case 'reach': {
        const ok = s.at ? Math.hypot(P.x - s.at[0], P.z - s.at[1]) < (s.r || 2) && this._onFloor(s.f) : g.level.zoneData(P.x, P.z, P.y)?.key === s.zone;
        if (ok) this._finish();
        break;
      }
      case 'interact': if (this.used >= s.points.length) this._finish(); break;
      case 'cut': this._cutUpdate(dt, s); break;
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
          const R = s.r || 2.5, nd = Math.hypot(n.pos.x - s.to[0], n.pos.z - s.to[1]), pd = Math.hypot(P.x - s.to[0], P.z - s.to[1]) + (this._onFloor(s.f) ? 0 : 99);
          there = (nd < R && this._onFloor(s.f, n.pos)) || (pd < R && nd < R + 3.5 && n.distToPlayer < 4.5);
        }
        if (there) { this._finish(); break; }
        this._barkT -= dt;
        const b = n.def_.barks || {};
        if (this._barkT <= 0 && n.waiting && b.wait) { g.radio.say([pick2(b.wait)]); this._barkT = 14; }
        break;
      }
      case 'hold': {
        const inside = Math.hypot(P.x - s.at[0], P.z - s.at[1]) < s.r && this._onFloor(s.f);
        const contested = inside && s.contest && g.zombies.active.some((z) => !z.dead && !z.decor && this._onFloor(s.f, z.pos) && Math.hypot(z.pos.x - s.at[0], z.pos.z - s.at[1]) < s.r);
        if (inside && !contested) this.holdT += dt;
        else if (!inside && s.drain) this.holdT = Math.max(0, this.holdT - dt * s.drain);
        // guard: { at, r } — the door of whoever you protect: the infected who get that far hurt them
        if (s.guard && this.npc && !this.npc.dead) for (const z of g.zombies.active) {
          if (z.dead || z.decor || Math.hypot(z.pos.x - s.guard.at[0], z.pos.z - s.guard.at[1]) > s.guard.r || !this._onFloor(s.f, z.pos)) continue;
          z.guardT = (z.guardT || 0) + dt; if (z.guardT > 1.3) { z.guardT = 0; this.npc.hurt(z.def.dmg || 10, z.pos, z); g.audio.play('imp_flesh', { x: z.pos.x, y: z.pos.y + 1.2, z: z.pos.z }, { vol: 0.6 }); }
        }
        const st = inside ? (contested ? 'contested' : 'hold') : 'out';
        if (st !== this._holdState) {
          if (this._holdState && st === 'out') g.audio.play('dry', null, { vol: 0.6, rate: 0.6 });
          this._holdState = st;
        }
        if (this._ring) this._animRing(this._ring, s, st, g.time);
        if (this.holdT >= s.time && (!s.heli || this.heli.landed)) this._finish();
        break;
      }
    }
  }

  // ------------------------------------------------------------------ scripted moments
  /** beds: [{ zone, n }] — Patients lie down in the free beds of a room while you cannot see them */
  _fillBeds(s) {
    const L = this.g.level;
    for (const b of s.beds) this.g.fillBeds(b.n, this._mods(s), (q) => L.zoneData(q.x, q.z, q.y + 0.3)?.key === b.zone);
  }
  /** everyone lying in a room gets up, one after the other */
  _wake(zone) {
    const L = this.g.level;
    for (const z of this.g.zombies.active) if (z.state === 'lie' && z.alive && L.zoneData(z.pos.x, z.pos.z, z.ambush.floorY + 0.3)?.key === zone) z.ambush.fuse = 0.15 + Math.random() * 2.2;
  }
  _shriek(o) { this.g.audio.play('scream', { x: o.at[0], y: o.at[1] + 1.6, z: o.at[2] }, { vol: 1.5, ref: 9, occlude: false, verb: 2.4, rate: 0.94 }); this.g.player.shake = Math.max(this.g.player.shake, 0.25); }

  /** a shrieker screamed: the step's call brings more of them, running (game.js) */
  onScream() {
    const s = this.step, c = s?.call; if (!c || this.complete) return;
    this._burst(c);
  }
  /** { mix, n, minD, at }: a group of them at once, already awake, from wherever you are not looking (or from the places in at) */
  _burst(c) {
    const g = this.g, s = this.step;
    for (let i = 0; i < c.n; i++) setTimeout(() => {
      if (this.done || g.state !== 'playing' || (this.step !== s && this.step?.type === 'cut') || g.zombies.alive >= Math.min(20, g.q.maxZombies)) return;
      const a = c.at && c.at[i % c.at.length], p = a ? { x: a[0], z: a[1], y: g.level.floorH(a[0], a[1], a[2] || 0) } : g.waves.spawnPoint(c.minD || 9); if (p) { const z = g.spawnZombie(pick(c.mix), p.x, p.z, this._mods(s), p.y); z.aggro = 4; }
    }, 500 + i * 450);
  }
  /** chapter.avoid: [[x, z, floor, r]] — spawn points a chapter has put somebody else in */
  avoids(x, z, f) { return (this.ch.avoid || []).some((a) => a[2] === f && Math.hypot(a[0] - x, a[1] - z) < a[3]); }

  // ------------------------------------------------------------------ a cut: the picture goes black and you are somewhere else
  /** { type: 'cut', time, fade, to: [x, z, floor], yaw, clear } — end: it stays black (the chapter is over) */
  _cutUpdate(dt, s) {
    const C = this._cut, g = this.g, P = g.player; C.t += dt; P.god = true;
    this._veil(Math.min(1, C.t / (s.fade || 0.25)), s.color);
    if (s.shake) P.shake = Math.max(P.shake, s.shake * Math.max(0, 1 - C.t / 5));
    if (C.t < (s.fade || 0.25)) return;
    if (s.to) {   // held there while it is dark
      P.pos.set(s.to[0], g.level.floorH(s.to[0], s.to[1], s.to[2] || 0), s.to[1]); P.vel.set(0, 0, 0);
      if (!C.moved) { P.yaw = s.yaw ?? P.yaw; P.pitch = 0; }
    }
    if (!C.moved) { C.moved = true; this._power(s.powerCut, true); if (s.clear) g.zombies.clear(); }
    if (C.t >= s.time) this._finish();
  }
  _veil(k, color = '#000') {
    if (!this._fade) { const d = this._fade = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none'; document.getElementById('hud').before(d); }   // under the subtitles
    this._fade.style.background = color; this._fade.style.opacity = String(k);
  }

  // ------------------------------------------------------------------ the ride out
  get riding() { return !!this._ride; }
  _board(s) {
    if (s.boat) return this._cast(s);
    const g = this.g, H = this.heli; H.arrive(1, true); H.update(1.5, g.time); H.depart(s.time + 3);
    this._ride = { t: 0, s, i: 0, idle: 9, py: g.player.yaw, pp: g.player.pitch, yaw: H.yaw, god: g.player.god }; g.player.god = true;
    if (this.npc) { this.npc.mode = 'ride'; }
    this._veil(0);
    g.weapons.stow = true; document.body.classList.add('riding');
  }
  /** called by the game in place of walking: you sit in the open door and can look (and shoot) around */
  rideUpdate(dt) {
    if (this._ride.boat) return this._sail(dt);
    const g = this.g, P = g.player, H = this.heli, R = this._ride, s = R.s; R.t += dt;
    H.update(dt, g.time);
    H.seat(P.pos); P.pos.y -= 0.72; P.vel.set(0, 0, 0); P.onGround = true; P.crouching = false; P.bobAmt = 0; P.sprinting = false;
    P.yaw += H.yaw - R.yaw; R.yaw = H.yaw;
    const out = H.yaw + Math.PI / 2, d = Math.atan2(Math.sin(P.yaw - out), Math.cos(P.yaw - out));   // out of the left door
    // left alone, your eyes stay on the hospital; the mouse always wins
    if (Math.abs(P.yaw - R.py) + Math.abs(P.pitch - R.pp) > 1e-4) R.idle = 0; else R.idle += dt;
    if (R.idle > 0.9 && s.look) {
      const [lx, ly, lz] = s.look, wx = lx - P.pos.x, wy = ly - P.pos.y - 1.6, wz = lz - P.pos.z, k = Math.min(1, dt * 1.5) * Math.min(1, R.idle - 0.9);
      const far = clamp((Math.hypot(wx, wz) - 14) / 16, 0.15, 1), ty = Math.atan2(-wx, -wz), dy = Math.atan2(Math.sin(ty - P.yaw), Math.cos(ty - P.yaw));
      P.yaw += dy * k * far; P.pitch += (clamp(Math.atan2(wy, Math.hypot(wx, wz)) * 0.8, -0.6, 0.2) - P.pitch) * k * far;
    }
    if (Math.abs(d) > 1.25) P.yaw -= (d - Math.sign(d) * 1.25) * Math.min(1, dt * 5);
    R.py = P.yaw; R.pp = P.pitch;
    const n = this.npc; if (n?.active) { H.seat2(n.pos); n.pos.y -= 0.42; n.yaw = H.yaw + Math.PI; n.vel.set(0, 0, 0); }
    while (R.i < s.shells.length && R.t >= s.shells[R.i][0]) {
      const [, x, y, z, near] = s.shells[R.i++], at = new THREE.Vector3(x, y, z); if (near) at.copy(P.pos).add(new THREE.Vector3(...near));
      g.weapons.explode(at, false, { R: 12, DM: 4, noCluster: true, big: true, scale: near ? 0.8 : 2.1, light: near ? 2600 : 16000, reach: 60 });
      if (!near) { this.fires.push({ pos: at.clone(), area: [3.2, 3.2], rate: 1.1, t: 0, life: Infinity, emit: 0, smoke: 0, k: 2.6 }); if (this.fires.length > 5) this.fires.shift(); g.weapons.setFire(at.clone().setY(at.y + 3), 2600, 60); }
      g.pipeline.fx.flash = Math.max(g.pipeline.fx.flash, near ? 1.2 : 0.35); P.shake = Math.max(P.shake, near ? 1.6 : 0.4); if (near) H.hit = 1;
    }
    this._fade.style.opacity = String(Math.min(1, Math.max(0, (R.t - s.time + 0.9) / 0.9)));
    if (R.t >= s.time && !this.complete) { g.radio.drop('brief'); this._finish(); }
  }

  // ------------------------------------------------------------------ the ride on the tug
  /** { type: 'ride', boat: true, time, seat: [x, y, z] on her deck, way: [[x, z]], look: [[sec, x, y, z]], crew: { id: [x, y, z, yaw, sit] }, shells, lines } */
  _cast(s) {
    const g = this.g, T = g.level.tug, P = g.player; T.g = g; T.audio = g.audio; T.state = 'out'; T.group.visible = true; if (g.level.seaDoor) g.level.seaDoor.visible = true;
    const way = new THREE.CatmullRomCurve3(s.way.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), d = way.getTangentAt(0), yaw = Math.atan2(d.x, d.z);
    this._ride = { boat: T, way, len: way.getLength(), u: 0, t: 0, s, i: 0, idle: 9, yaw, god: P.god }; P.god = true; P.yaw = s.yaw ?? yaw + Math.PI; P.pitch = -0.04; this._ride.py = P.yaw; this._ride.pp = P.pitch; g.zombies.clear();
    for (const [id] of Object.entries(s.crew || {})) { const n = this.npcs[id]; if (!n) continue; if (n !== this.npc && !this.mates.includes(n)) { n.spawn(0, 0, {}); g.scene.add(n.mesh); this.mates.push(n); } n.safe = true; n.seat = null; n.drive = null; }
    this._veil(1); g.weapons.stow = true; document.body.classList.add('riding'); this._sail(0);
  }
  _sail(dt) {
    const g = this.g, P = g.player, R = this._ride, s = R.s, T = R.boat; R.t += dt;
    const k = clamp(R.t / s.time, 0, 1), u = clamp(k + (s.slow ?? 0.07) * Math.sin(k * Math.PI), 0, 1), p = R.way.getPointAt(u), d = R.way.getTangentAt(Math.min(0.999, u)), want = Math.atan2(d.x, d.z), dy = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)), turn = dt ? dy * Math.min(1, dt * 1.6) : dy;
    R.yaw += turn; if (dt) T.speed = Math.max(0, u - R.u) * R.len / dt; R.u = u; T.place(p.x, p.z, R.yaw);
    // you stand at the seat, or walk over her deck: walk: [[sec, x, z]]
    let [sx, sy, sz] = s.seat; const W = s.walk || []; let j = W.findIndex((q) => R.t < q[0]);
    if (W.length && j !== 0) { const b = W[j < 0 ? W.length - 1 : j], a = j < 0 ? b : W[j - 1], q = b === a ? 1 : (R.t - a[0]) / (b[0] - a[0]), v = b === a ? 0 : Math.hypot(b[1] - a[1], b[2] - a[2]) / (b[0] - a[0]); sx = a[1] + (b[1] - a[1]) * q; sz = a[2] + (b[2] - a[2]) * q; R.bob = (R.bob || 0) + ((v > 0.3 ? 1 : 0) - (R.bob || 0)) * Math.min(1, dt * 4); R.step = (R.step || 0) + v * dt; sy = T.deck(sz) + 0.05 + R.bob * 0.035 * Math.abs(Math.sin(R.step * 2.1)); const n = Math.floor(R.step / 1.5); if (n > (R.stepN || 0)) { R.stepN = n; g.audio.play('step_metal', null, { vol: 0.35 }); } }
    T.at(sx, sy, sz, P.pos); P.vel.set(0, 0, 0); P.onGround = true; P.crouching = false; P.bobAmt = 0; P.sprinting = false; if (dt) P.yaw += turn;
    for (const [id, c] of Object.entries(s.crew || {})) { const n = this.npcs[id]; if (!n?.active) continue; n.mode = c[4] ? 'ride' : 'deck'; T.at(c[0], c[1], c[2], n.pos); n.yaw = R.yaw + (c[3] || 0); n.vel.set(0, 0, 0); }
    // left alone, your eyes go where things happen; the mouse always wins
    if (Math.abs(P.yaw - R.py - turn) + Math.abs(P.pitch - R.pp) > 1e-4) R.idle = 0; else R.idle += dt;
    let L = null; for (const q of s.look || []) if (R.t >= q[0]) L = q;
    if (L && R.idle > 1.1) { if (L[4]) T.at(L[1], L[2], L[3], this._wp); else this._wp.set(L[1], L[2], L[3]); const wx = this._wp.x - P.pos.x, wy = this._wp.y - P.pos.y - 1.6, wz = this._wp.z - P.pos.z, q = Math.min(1, dt * 1.1) * Math.min(1, R.idle - 1.1), ty = Math.atan2(-wx, -wz), a = Math.atan2(Math.sin(ty - P.yaw), Math.cos(ty - P.yaw)); P.yaw += clamp(a, -0.9, 0.9) * q; P.pitch += (clamp(Math.atan2(wy, Math.hypot(wx, wz)) * 0.8, -0.5, 0.3) - P.pitch) * q; }
    R.py = P.yaw; R.pp = P.pitch;
    while (R.i < (s.shells || []).length && R.t >= s.shells[R.i][0]) this._shell(s.shells[R.i++]);
    this._fade.style.opacity = String(Math.max(Math.min(1, Math.max(0, 1 - (R.t - 1.4) / 1.8)), Math.min(1, Math.max(0, (R.t - s.time + 1.6) / 1.5))));
    if (R.t >= s.time && !this.complete) { g.radio.drop('brief'); this._finish(); }
  }
  /** a round of Harker's guns. [sec, x, y, z, { sea, near }]: on land it burns, in the water it throws up a column */
  _shell([, x, y, z, o = {}]) {
    const g = this.g, at = new THREE.Vector3(x, y, z), d = at.distanceTo(g.player.pos);
    if (o.sea) { for (let i = 0; i < 3; i++) g.fx.waterBlast(x + rnd(-1.6, 1.6), y, z + rnd(-1.6, 1.6)); g.audio.play('explosion', { x, y, z }, { vol: 1.3, ref: 22, occlude: false, rate: 0.8 }); g.audio.play('splash', { x, y, z }, { vol: 1.3, ref: 14, occlude: false, rate: 0.6 }); }
    else { g.weapons.explode(at, false, { R: 12, DM: 4, noCluster: true, big: true, scale: 2.1, light: 16000, reach: 60 }); this.fires.push({ pos: at.clone(), area: [3.2, 3.2], rate: 1.1, t: 0, life: Infinity, emit: 0, smoke: 0, k: 2.6 }); if (this.fires.length > 5) this.fires.shift(); g.weapons.setFire(at.clone().setY(at.y + 3), 2600, 60); }
    const k = clamp(1.3 - d / 90, 0.15, 1.2); g.player.shake = Math.max(g.player.shake, k); g.pipeline.fx.flash = Math.max(g.pipeline.fx.flash, k * 0.5);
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
    const takes = TAKES.includes(u.kind);
    if (m) {
      if (takes) disposeGroup(m.model.group);
      else if (m.model.accent) m.model.accent.material.color.setRGB(...(u.fail ? [3.2, 0.16, 0.05] : [0.22, 3.2, 0.45]));
    }
    g.audio.play(u.fail ? 'dry' : takes ? 'pin' : 'buy', null, { vol: 0.7, rate: u.fail ? 0.5 : 1 });
    if (u.kind === 'console' || !u.kind) g.audio.play('machine', { x: u.at[0], y: u.at[1], z: u.at[2] }, { vol: 0.6, ref: 3 });
    g.message('', u.msg || `${u.label} — ${takes ? 'ACQUIRED' : 'ONLINE'}`, 1.8);
    if (u.radio) g.radio.say(u.radio);
    this._power(u.power);
    if (u.burst) this._burst(u.burst);
    if (u.kind === 'flare') { if (m?.model.lying) m.model.lying.visible = false; g.weapons.signal(() => { g.player.shake = Math.max(g.player.shake, 0.35); this._event(u.event); }); } else if (u.event) this._event(u.event);
    if (u.weapon) g.onPickup({ kind: 'guncase', weapon: u.weapon, story: true });
    // jobs that can be done in any order, far apart: each one is kept
    if (s.saves && this.used < s.points.length) this._save(s, s.points.flatMap((p, k) => (p.used ? [k] : [])));
  }

  /** hold progress 0..1 for the HUD bar (0 when not holding) */
  get holdProgress() { return this._hold || 0; }

  _horde(dt, s) {
    const h = s.horde; if (!h) return;
    const g = this.g;
    if (this.spawned >= (h.total ?? Infinity)) return;
    this.spawnCd -= dt;
    if (this.spawnCd > 0 || g.zombies.alive >= Math.min(h.cap || 8, g.q.maxZombies)) return;
    const type = pick(h.mix); this.spawnCd = rnd(...(h.rate || [2, 4]));
    if (type === 'drowned' && g.fromSea(1, this._mods(s), h.sea).length) { this.spawned++; return; }   // up the quay; away from the water somebody else comes instead
    const p = g.waves.spawnPoint(h.minD || 12);
    if (!p) return;
    g.spawnZombie(type === 'drowned' ? 'walker' : type, p.x, p.z, this._mods(s), p.y);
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
      const takes = TAKES.includes(m.point.kind);
      // persistent fixtures (cabinets, keypads, console strips) stay in the world until the chapter ends
      if (takes) { if (!m.point.used) disposeGroup(m.model.group); }
      else this._fixtures.push(m.model.group);
    }
    this.markers = [];
  }

  /** the rotor wash drives everybody out from under the skids before they touch down */
  _clearPad(dt) {
    const H = this.heli, down = H.state === 'pad' && !this._padClear; if (H.state !== 'in' && !down) return;
    const h = H.pos.y - H.land.y; if (h > 7) return;
    // nobody may be under the hull when it sets down: they are walked out sideways, faster the lower it gets
    const g = this.g, out = (p, r) => {
      if (Math.abs(p.y - H.land.y) > 2) return;
      const step = down ? 9 : h < 4.5 ? dt * (2 + 5 * (1 - h / 4.5)) : 0; if (!step) return;
      const x = p.x - H.land.x, z = p.z - H.land.z;
      for (const [left, right, z0, z1] of [[1.75, 1.95, -5.1, 2.6], [1.3, 1.0, 2.6, 8.8]]) {   // clear of the hull and of the cells it closes
        if (x <= -left || x >= right || z < z0 - r || z > z1 + r) continue;
        const dl = x + left, dr = right - x, nose = z - z0 + r;   // over the nose it is shorter to step out forwards
        if (z0 < 0 && nose < Math.min(dl, dr)) p.z -= Math.min(step, nose); else p.x += dl < dr ? -Math.min(step, dl) : Math.min(step, dr);
        return;
      }
    };
    out(g.player.pos, g.player.radius); if (this.npc?.active) out(this.npc.pos, 0.35);
    for (const z of g.zombies.active) if (!z.dead && !z.decor) out(z.pos, z.radius || 0.35);
    if (down) { this._padClear = true; return; }
    const push = (p, v, k) => { const x = p.x - H.land.x, z = p.z - H.land.z, d = Math.hypot(x, z) || 1; if (d < 3.6 && Math.abs(p.y - H.land.y) < 2) { v.x += x / d * k * dt; v.z += z / d * k * dt; } };
    push(this.g.player.pos, this.g.player.vel, 60); if (this.npc?.active) push(this.npc.pos, this.npc.vel, 40);
    for (const z of this.g.zombies.active) if (!z.dead && !z.decor) { push(z.pos, z.vel, 45); if (h < 1.2 && Math.hypot(z.pos.x - H.land.x, z.pos.z - H.land.z) < 1.4) z.damage(999, 'torso', z.pos, z.lastHitDir, { explosive: true }); }
  }

  dispose() {
    if (this._ride) { this.g.player.god = this._ride.god; this._ride = null; }
    if (this._cut) { this.g.player.god = this._cut.god; this._cut = null; }
    if (this.g.level.ride) this.g.level.ride.speed = this._speed0;
    for (const f of Object.values(this.g.level.events || {})) f.rest ? f.rest() : f(false, true, null, this.g);
    if (this.g.level.seaDoor) this.g.level.seaDoor.visible = false; this.g.still = 0;
    for (const n of this.mates) n.active = false; this.mates.length = 0;
    this.g.weapons.stow = false; document.body.classList.remove('riding');
    this._fade?.remove(); this._fade = null;
    this.heli?.dispose(); this.heli = null; this.nav = null;
    this.g.world.lights.resetPower();
    this.g.weapons.setFire(null); this.fires = [];
    if (this._spill) { disposeGroup(this._spill); this._spill = null; }
    for (const m of Object.values(this.g.world.kit.marks || {})) if (m.burnt) { m.burnt = false; m.group.traverse((o) => { if (o.isMesh && o.userData.mat0) o.material = o.userData.mat0; }); }
    for (const m of this._warm || []) if (m.material !== Mission._burnt && !m.isSkinnedMesh) disposeGroup(m);
    this._warm = null;
    this._dismissNpc();
    for (const n of [...Object.values(this.npcs), ...this.bodies]) { n.mesh.removeFromParent(); n.material.dispose(); } this.bodies = [];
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

const burntMaterial = () => patchMaterial(new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.92, metalness: 0.2 }), {});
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
let _soft = null;
/** a wider, softer halo without a visible rim (supply crates) */
function haloTexture() {
  if (_soft) return _soft;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 12; i++) { const r = i / 12; gr.addColorStop(r, `rgba(255,255,255,${(Math.exp(-r * r * 3.4) * (1 - r * r)).toFixed(3)})`); }
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  _soft = new THREE.CanvasTexture(c);
  return _soft;
}
