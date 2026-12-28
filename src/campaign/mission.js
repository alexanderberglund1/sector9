// Runs a campaign chapter: steps, objectives, scripted hordes, interactables, radio.
import * as THREE from 'three';
import { SPEAKERS } from './chapters.js';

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
  constructor(game, chapter, stepIndex = 0) {
    this.g = game;
    this.ch = chapter;
    this.i = stepIndex - 1;
    this.markers = [];
    this.done = false;
    this.diff = game.campaignDiff || { hpMul: 1, dmgMul: 1, speedMul: 1 };
    this._markerGeo = new THREE.BoxGeometry(0.16, 0.11, 0.025);
    this._glowGeo = new THREE.PlaneGeometry(0.5, 0.5);
    this._glowTex = glowTexture();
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

  /** world point for the HUD waypoint, or null */
  get waypoint() {
    const s = this.step; if (!s || this.complete) return null;
    if (s.type === 'reach') {
      if (s.at) return this._wp.set(s.at[0], 1.2, s.at[1]);
      const z = this.g.level.map.zones.find((q) => q.key === s.zone);
      if (z) return this._wp.set((z.x0 + z.x1) / 2, 1.2, (z.z0 + z.z1) / 2);
    }
    if (s.type === 'interact') {
      const p = this._nearestPoint(Infinity); if (p) return this._wp.set(p.at[0], p.at[1] + 0.25, p.at[2]);
    }
    if (s.type === 'kill') {
      const z = this.targets.find((t) => !t.dead); if (z) return this._wp.set(z.pos.x, 2.3 * (z.scale || 1), z.pos.z);
    }
    return null;
  }

  /** supply terminal allowed right now */
  get safe() { return !!this.step?.safe && this.g.zombies.alive === 0; }

  /** the interactable the player can use right now (in range), or null */
  get usable() {
    const s = this.step; if (!s || s.type !== 'interact' || this.complete) return null;
    return this._nearestPoint(INTERACT_R);
  }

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

  _next() {
    this._clearMarkers();
    this.i++;
    const s = this.step;
    if (!s) { this.done = true; this.g.onChapterComplete(); return; }
    this.complete = false; this.pauseT = 0;
    this.spawned = 0; this.spawnCd = 1.2; this.timer = s.time || 0;
    this.used = 0; this.holdT = 0; this.targets = [];
    if (s.points) for (const p of s.points) { p.used = false; this._addMarker(p); }
    if (s.spawn) for (const [type, x, z] of s.spawn) {
      const zb = this.g.spawnZombie(type, x, z, this._mods(s));
      this.targets.push(zb);
    }
    // unplayed instructions from the previous step are stale now; story lines from 'done' stay
    this.g.radio.drop('brief');
    if (s.radio) this.g.radio.say(s.radio, 'brief');
    if (s.checkpoint) this.g.saveCheckpoint(this.i);
    this.g.onObjective(s);
  }

  _mods(s) {
    const m = s.horde?.mods || {}, d = this.diff;
    return { hpMul: (m.hpMul || 1) * d.hpMul, speedMul: (m.speedMul || 1) * d.speedMul, dmgMul: (m.dmgMul || 1) * d.dmgMul };
  }

  _finish() {
    const s = this.step;
    this.complete = true;
    this.pauseT = s.pause || 0.6;
    if (s.done) this.g.radio.say(s.done);
    this.g.onObjectiveDone(s);
  }

  update(dt, input) {
    const s = this.step; if (!s || this.done) return;
    const g = this.g, P = g.player.pos;
    this._hold = 0;
    // markers pulse
    for (const m of this.markers) {
      const k = m.point.used ? 0.6 : 3 + Math.sin(g.time * 5) * 1.5;
      m.glow.material.opacity = m.point.used ? 0.15 : 0.55 + Math.sin(g.time * 5) * 0.25;
      m.mesh.material.color.copy(m.point.used ? this._green : this._amber).multiplyScalar(k);
      m.glow.quaternion.copy(g.camera.quaternion);
    }
    if (this.complete) {
      // wait for the pause and for done-radio to finish before moving on
      this.pauseT -= dt;
      if (this.pauseT <= 0 && (!this.step.done || !g.radio.busy)) this._next();
      return;
    }
    this._horde(dt, s);
    switch (s.type) {
      case 'reach': {
        const ok = s.at ? Math.hypot(P.x - s.at[0], P.z - s.at[1]) < (s.r || 2) : g.level.zoneData(P.x, P.z)?.key === s.zone;
        if (ok) this._finish();
        break;
      }
      case 'interact': {
        const p = this.usable;
        if (p && input.down('KeyF')) {
          p.prog = (p.prog || 0) + dt;
          this._hold = Math.min(1, p.prog / s.hold);
          if (Math.random() < dt * 6) g.audio.play('mech', null, { vol: 0.15, rate: 0.6 + this._hold * 0.6 });
          if (p.prog >= s.hold) {
            p.used = true; this.used++;
            g.audio.play('buy', null, { vol: 0.7 });
            g.audio.play('machine', { x: p.at[0], y: p.at[1], z: p.at[2] }, { vol: 0.6, ref: 3 });
            g.message('', `${p.label} — ${s.verb === 'TAKE' ? 'RECOVERED' : 'ONLINE'}`, 1.6);
            if (this.used >= s.points.length) this._finish();
          }
        }
        break;
      }
      case 'survive':
        this.timer -= dt;
        if (this.timer <= 0) this._finish();
        break;
      case 'kill':
        if (this.targets.every((z) => z.dead)) this._finish();
        break;
      case 'clear':
        if (g.zombies.alive === 0 && this.spawned >= (s.horde?.total ?? 0)) this._finish();
        break;
      case 'talk':
        if (!g.radio.busy) this._finish();
        break;
    }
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

  _addMarker(point) {
    const mat = new THREE.MeshBasicMaterial({ color: this._amber.clone().multiplyScalar(3), toneMapped: false });
    const mesh = new THREE.Mesh(this._markerGeo, mat);
    mesh.position.set(point.at[0], point.at[1], point.at[2]);
    const gm = new THREE.MeshBasicMaterial({ map: this._glowTex, color: 0xffb040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
    const glow = new THREE.Mesh(this._glowGeo, gm);
    glow.position.copy(mesh.position);
    this.g.scene.add(mesh, glow);
    this.markers.push({ mesh, glow, point });
  }

  _clearMarkers() {
    for (const m of this.markers) { m.mesh.removeFromParent(); m.glow.removeFromParent(); m.mesh.material.dispose(); m.glow.material.dispose(); }
    this.markers = [];
  }

  dispose() { this._clearMarkers(); this.done = true; }
}
Mission.prototype._wp = new THREE.Vector3();
Mission.prototype._amber = new THREE.Color(1.0, 0.55, 0.12);
Mission.prototype._green = new THREE.Color(0.2, 1.0, 0.35);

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
