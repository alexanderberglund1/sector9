// Runs a campaign chapter: steps, objectives, scripted hordes, interactables, radio.
import * as THREE from 'three';
import { SPEAKERS } from './chapters.js';
import { Shutter, buildPickup, disposeGroup, ownMat } from './props.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const INTERACT_R = 1.7;

/** Subtitled radio queue. Lines play one after another; Enter skips the current line. */
export class Radio {
  constructor(el, audio) { this.el = el; this.audio = audio; this.queue = []; this.cur = null; this.t = 0; }
  /** queue lines; tag 'brief' lines can be dropped by drop() once their step is over */
  say(lines, tag = null) { for (const l of lines) this.queue.push({ l, tag }); }
  drop(tag) { this.queue = this.queue.filter((q) => q.tag !== tag); }
  clear() { this.queue = []; this.cur = null; this._render(); }
  skip() { if (this.cur) this.t = 0; }
  get busy() { return !!this.cur || this.queue.length > 0; }
  update(dt) {
    if (this.cur) { this.t -= dt; if (this.t <= 0) { this.cur = null; this._render(); this.gap = 0.35; } return; }
    if (this.gap > 0) { this.gap -= dt; return; }
    if (!this.queue.length) return;
    const [who, text] = this.queue.shift().l;
    this.cur = { who, text };
    this.t = 2.2 + text.length * 0.052;
    this.audio.play('radio', null, { vol: 0.5, rateVar: 0.05 });
    this._render();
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
    for (const [id, d] of Object.entries(chapter.doors || {})) if (!openedBefore.has(id)) this.doors[id] = new Shutter(game.world, id, d.cells);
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
    return { text: s.obj, prog, complete: this.complete };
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
      if (p.zone && this.g.level.zoneData(P.x, P.z)?.key !== p.zone) {
        this.waypointLabel = 'SEARCH ' + (this.g.level.map.zones.find((q) => q.key === p.zone)?.name || '');
        return this._zoneCenter(p.zone);
      }
      this.waypointLabel = p.label;
      return this._wp.set(p.at[0], p.at[1] + 0.12, p.at[2]);
    }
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
    this.used = 0; this.targets = [];
    if (s.points) for (const p of s.points) {
      p.used = false; p.prog = 0;
      const m = { point: p, model: buildPickup(this.g.world, p.kind || 'console', p.at, p.face) };
      if (!p.kind || p.kind === 'console') { m.model.accent = this._consoleStrip(p.at, p.face); m.model.group.add(m.model.accent); }
      m.glow = this._glow(p.at, 0xffb040, 0.6);
      this.markers.push(m);
    }
    if (s.spawn) for (const [type, x, z] of s.spawn) this.targets.push(this.g.spawnZombie(type, x, z, this._mods(s)));
    this._openDoors(s.openStart);
    // unplayed instructions from the previous step are stale now; story lines from 'done' stay
    this.g.radio.drop('brief');
    if (s.radio) this.g.radio.say(s.radio, 'brief');
    if (s.checkpoint) this.g.saveCheckpoint(this.i, [...this.taken]);
    this.g.onObjective(s);
  }

  _mods(s) {
    const m = s.horde?.mods || {}, d = this.diff;
    return { hpMul: (m.hpMul || 1) * d.hpMul, speedMul: (m.speedMul || 1) * d.speedMul, dmgMul: (m.dmgMul || 1) * d.dmgMul };
  }

  _finish() {
    const s = this.step;
    this.complete = true;
    this.pauseT = Math.min(s.pause || 0.5, 1.5);
    if (s.done) this.g.radio.say(s.done);
    this._openDoors(s.open);
    this.g.onObjectiveDone(s);
  }

  update(dt, input) {
    const g = this.g, P = g.player.pos;
    for (const d of Object.values(this.doors)) d.update(dt);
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
        const ok = s.at ? Math.hypot(P.x - s.at[0], P.z - s.at[1]) < (s.r || 2) : g.level.zoneData(P.x, P.z)?.key === s.zone;
        if (ok) this._finish();
        break;
      }
      case 'interact': if (this.used >= s.points.length) this._finish(); break;
      case 'survive': this.timer -= dt; if (this.timer <= 0) this._finish(); break;
      case 'kill': if (this.targets.every((z) => z.dead)) this._finish(); break;
      case 'clear': if (g.zombies.alive === 0 && this.spawned >= (s.horde?.total ?? 0)) this._finish(); break;
      case 'talk': if (!g.radio.busy) this._finish(); break;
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
    const takes = ['keycard', 'drive', 'note'].includes(u.kind);
    if (m) {
      if (takes) disposeGroup(m.model.group);
      else if (m.model.accent) m.model.accent.material.color.setRGB(...(u.fail ? [6, 0.3, 0.1] : [0.4, 6, 0.8]));
    }
    g.audio.play(u.fail ? 'dry' : takes ? 'pin' : 'buy', null, { vol: 0.7, rate: u.fail ? 0.5 : 1 });
    if (u.kind === 'console' || !u.kind) g.audio.play('machine', { x: u.at[0], y: u.at[1], z: u.at[2] }, { vol: 0.6, ref: 3 });
    g.message('', u.msg || `${u.label} — ${takes ? 'ACQUIRED' : 'ONLINE'}`, 1.8);
    if (u.radio) g.radio.say(u.radio);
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
    g.spawnZombie(pick(h.mix), p.x, p.z, this._mods(s));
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
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.02), ownMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.2, 0.3) })));
    m.position.set(at[0] + face[0] * 0.01, at[1] + 0.12, at[2] + face[1] * 0.01);
    m.rotation.y = Math.atan2(face[0], face[1]);
    return m;
  }

  _clearMarkers() {
    for (const m of this.markers) {
      if (m.glow) disposeGroup(m.glow);
      const takes = ['keycard', 'drive', 'note'].includes(m.point.kind);
      // persistent fixtures (cabinets, keypads, console strips) stay in the world until the chapter ends
      if (takes) { if (!m.point.used) disposeGroup(m.model.group); }
      else this._fixtures.push(m.model.group);
    }
    this.markers = [];
  }

  dispose() {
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
