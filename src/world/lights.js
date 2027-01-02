// Light fixtures + dynamic light pool.
// Every fixture is baked into the irradiance volume (indirect) and, when it is among
// the most relevant ones for the camera, gets one of the real-time shadowed spot lights.
import * as THREE from 'three';
import { shadowSeesProxies } from '../render/lightpatch.js';

const _N = [1, 1, 1], _P = [1, 1, 1];
const TYPES = {
  fluoro:    { color: 0xeef3ff, intensity: 70,  angle: 1.45, penumbra: 0.9, range: 13, vol: 0.55, mat: 'lampWhite' },
  fluoroWarm:{ color: 0xfff0d8, intensity: 55,  angle: 1.45, penumbra: 0.9, range: 11, vol: 0.5,  mat: 'lampWhite' },
  sodium:    { color: 0xffa860, intensity: 420, angle: 1.05, penumbra: 0.8, range: 20, vol: 0.9,  mat: 'lampSodium' },
  cold:      { color: 0xbfe0ff, intensity: 60,  angle: 1.42,  penumbra: 0.85, range: 12, vol: 0.6, mat: 'lampCold' },
  cage:      { color: 0xffd9a8, intensity: 60,  angle: 1.35, penumbra: 0.9, range: 12, vol: 0.7,  mat: 'lampWhite' },
  emergency: { color: 0xff2410, intensity: 34,  angle: 1.1,  penumbra: 0.7, range: 10, vol: 1.1,  mat: 'lampRed' },
  tank:      { color: 0x40ff78, intensity: 18,  angle: 1.45, penumbra: 1.0, range: 7,  vol: 0.6,  mat: 'lampGreen' },
  spark:     { color: 0x9fc8ff, intensity: 0,   angle: 1.5,  penumbra: 1.0, range: 8,  vol: 1.2,  mat: 'lampCold' },
  flood:     { color: 0xffe0b4, intensity: 46,  angle: 0.95, penumbra: 0.85, range: 11, vol: 0.3, mat: 'lampWhite' }, // battery twin-head emergency light
  beacon:    { color: 0xff6a00, intensity: 90,  angle: 0.45, penumbra: 0.5, range: 14, vol: 1.6,  mat: 'lampSodium' },
  street:    { color: 0xffa24c, intensity: 680, angle: 1.15, penumbra: 0.7, range: 22, vol: 0.75, mat: 'lensSodium' },  // HPS cobra-head street light
  padflood:  { color: 0xdde6ff, intensity: 900, angle: 0.72, penumbra: 0.6, range: 28, vol: 0.8, mat: 'lampCold' },   // the helipad's own floodlight: on the mains, unlike a mast
  fire:      { color: 0xff7a26, intensity: 260, angle: 1.5,  penumbra: 1.0, range: 17, vol: 0.5,  mat: 'lampSodium' },   // open flames (world/fire.js moves and flickers it)
  caplamp:   { color: 0xffdca4, intensity: 90,  angle: 0.36, penumbra: 0.75, range: 17, vol: 0.9, mat: 'lampWhite' },   // a track worker's helmet lamp (zombies/caplamp.js)
  headlamp:  { color: 0xffe2b8, intensity: 260, angle: 0.42, penumbra: 0.8, range: 30, vol: 1.1, mat: 'lampWhite' },   // a truck's lights, on its own battery
  mast:      { color: 0xdde6ff, intensity: 1500, angle: 0.62, penumbra: 0.55, range: 46, vol: 0.9, mat: 'lampCold' },  // generator light tower (metal halide)
};

// Power circuits. Mains fixtures die with the zone's power; battery units (emergency
// lights, the twin-head floods, warning beacons) keep running on their own cells.
const BATTERY = new Set(['emergency', 'flood', 'beacon', 'mast', 'caplamp', 'fire', 'headlamp']);   // mast: its own generator
export const POWER_MODES = ['normal', 'dark', 'red', 'flicker', 'off'];
const MODE = {   // steady multipliers: mains, battery, emergency boost
  normal:  [1, 1, 1],
  dark:    [0, 1, 1],
  red:     [0, 1, 1.7],
  flicker: [1, 1, 1],   // mains run a dying-flicker pattern (see _mainsLevel)
  off:     [0, 0, 1],
};
const DOWN_T = 0.42, UP_T = 1.25;   // transition lengths: a breaker drop is fast, tubes take a while to strike

export class Lights {
  constructor(scene, level, mats, q) {
    this.scene = scene; this.level = level; this.mats = mats; this.q = q;
    this.fixtures = [];
    this.group = new THREE.Group(); this.group.name = 'fixtures';
    scene.add(this.group);
    this.pool = [];
    this.time = 0;
    this.zoneMode = new Map();   // zone index -> { mode, from, t } (absent = normal)
    this._lampMats = new Map();  // `${zone}|${circuit}|${key}` -> emissive clone shared by that zone's merged lamps
    this.onPower = null;         // (zoneIndex, mode, prevMode) — sound/GI hooks
  }

  /**
   * The lamp material a fixture in this zone should be built with: one clone per zone, circuit
   * and base material, so a merged batch of tubes can be powered down with its zone.
   */
  /** y: fixture height (picks the storey on stacked maps) */
  lampMat(x, z, type, key, standby = false, y = 0, circuit = null) {
    const zone = circuit ? this._circuit(circuit) : this.level.zoneAt(x, z, y), circ = standby ? 's' : BATTERY.has(type) ? 'b' : 'm';
    const id = `${zone}|${circ}|${key}`;
    let m = this._lampMats.get(id);
    if (!m) {
      const base = this.mats[key];
      m = base.clone(); m.name = `${key}@${zone}${circ}`;
      m.userData.lampBase = base; m.userData.baseEmissive = base.emissiveIntensity; m.userData.zone = zone; m.userData.circuit = circ;
      this._lampMats.set(id, m);
    }
    return m;
  }
  /** every per-zone lamp clone (the GI bake dims them with the shared lamp materials) */
  get lampMats() { return [...this._lampMats.values()]; }

  /** a zone's key or index, or the name of a circuit of its own (map.circuits: lamps of many zones on one breaker, numbered past the zones) */
  _circuit(key) { if (typeof key === 'number') return key; const c = (this.level.map.circuits || []).indexOf(key); return c >= 0 ? 1000 + c : this.level.map.zones.findIndex((q) => q.key === key); }

  /** zone power state. mode: normal | dark | red | flicker | off. instant skips the transition. */
  setZonePower(zoneKey, mode, { instant = false } = {}) {
    const zi = this._circuit(zoneKey);
    if (zi < 0 || !MODE[mode]) return false;
    const cur = this.zoneMode.get(zi);
    const prev = cur ? cur.mode : 'normal';
    if (prev === mode && (!cur || cur.t >= 1)) return false;
    const down = MODE[mode][0] < MODE[prev][0] || (mode === 'off' && prev !== 'off') || (mode === 'flicker' && prev === 'normal');
    this.zoneMode.set(zi, { mode, from: prev, down, t: instant ? 1 : 0, len: down ? DOWN_T : UP_T, seed: Math.random() * 100 });
    this._powerDirty = true;
    this.onPower && this.onPower(zi, mode, prev, instant);
    return true;
  }
  zonePower(zoneKey) {
    return this.zoneMode.get(this._circuit(zoneKey))?.mode || 'normal';
  }
  resetPower() {
    const had = this.zoneMode.size > 0;
    this.zoneMode.clear(); this._powerDirty = had;
    for (const m of this._lampMats.values()) m.emissiveIntensity = m.userData.baseEmissive;
    if (had) this.onPower && this.onPower(-1, 'normal', null, true);
  }

  // mains level of a zone in a steady mode (flicker: a sick circuit that keeps browning out)
  _steady(mode, T, seed) {
    if (mode !== 'flicker') return MODE[mode][0];
    const a = Math.sin(T * 1.7 + seed) + Math.sin(T * 2.9 + seed * 1.7) * 0.6 + Math.sin(T * 0.53 + seed * 0.3);
    if (a > 1.2) return 0.04;                       // brown-out
    if (a > 0.95) return (Math.sin(T * 120) > 0.2) ? 0.7 : 0.05;  // stutter at the edges
    return 0.82 + 0.18 * Math.sin(T * 7 + seed);
  }
  /** this zone's [mains, battery, emergency boost] right now, transition included */
  _power(zi, T) {
    const s = this.zoneMode.get(zi);
    if (!s) return _N;
    const to = MODE[s.mode], fr = MODE[s.from];
    const mTo = this._steady(s.mode, T, s.seed), mFr = this._steady(s.from, T, s.seed);
    if (s.t >= 1) return [mTo, to[1], to[2]];
    const t = s.t, k = Math.min(1, t * 1.15);
    let m;
    if (s.down) {
      // breaker drop: two fast stutters, then out
      const st = (t < 0.18) ? 0.25 : (t < 0.3) ? 1 : (t < 0.42) ? 0.08 : (t < 0.52) ? 0.6 : (t < 0.62) ? 0.03 : 0;
      m = mTo + (mFr - mTo) * st;
    } else {
      // power back: dead air, the tubes strike a few times, then settle with a warm-up ramp
      const strike = t < 0.18 ? 0 : t < 0.24 ? 0.9 : t < 0.34 ? 0 : t < 0.38 ? 0.7 : t < 0.5 ? 0.02 : t < 0.56 ? 1 : t < 0.6 ? 0.15 : 0.55 + 0.45 * Math.min(1, (t - 0.6) / 0.4);
      m = mFr + (mTo - mFr) * strike;
    }
    _P[0] = m; _P[1] = fr[1] + (to[1] - fr[1]) * (to[1] < fr[1] ? (t > 0.5 ? 1 : 0) : k); _P[2] = fr[2] + (to[2] - fr[2]) * k;
    return _P;
  }

  /** add a fixture. opts: { type, pos, dir, flicker (0 none,1 occasional,2 broken), off, rotating, meshParent } */
  add(type, pos, opts = {}) {
    const t = TYPES[type];
    const f = {
      type, pos: pos.clone(), dir: (opts.dir || new THREE.Vector3(0, -1, 0)).clone().normalize(),
      color: new THREE.Color(opts.color ?? t.color), intensity: opts.intensity ?? t.intensity,
      angle: opts.angle ?? t.angle, penumbra: t.penumbra, range: opts.range ?? t.range, vol: t.vol * (opts.volMul ?? 1),
      flicker: opts.flicker || 0, off: !!opts.off, rotating: !!opts.rotating, bake: opts.bake !== false && !opts.rotating && type !== 'spark',
      zone: opts.circuit ? this._circuit(opts.circuit) : this.level.zoneAt(pos.x, pos.z, pos.y - 0.3), level: 1, target: 1, weight: 0, seed: Math.random() * 1000, mesh: null, emissive: null,
      flickT: 0, flickState: 1,
    };
    if (f.off) f.level = 0;
    f.bakeOnly = !!opts.bakeOnly;
    f.live = undefined; f.added = !!opts.added; if (f.added) f.bake = false;   // added: not in the bake, its bounce is laid over the daylight instead (GIVolume.applyPower)
    f.fill = !!opts.fill;   // baked like any lamp, but never a real light in play: only what it throws back counts (skylight in a street)
    // standby (non-maintained) emergency fitting: dark on mains power, lights when its zone's mains fail.
    // Not baked; the GI adds its bounce light on the fly (GIVolume.applyPower)
    f.standby = !!opts.standby && BATTERY.has(type);
    if (f.standby) f.bake = false;
    // emissive material per flickering fixture so its glow follows the light
    f.battery = BATTERY.has(type);
    if (opts.mesh) {
      // separately built fixtures get their own emissive so the glow follows this light;
      // the mesh may use the shared lamp material or this zone's clone of it
      const base = this.mats[t.mat];
      if (f.flicker || f.rotating || f.off || type === 'spark') {
        let src = null;
        opts.mesh.traverse((o) => { if (o.isMesh && (o.material === base || o.material.userData.lampBase === base)) src = o.material; });
        f.emissive = (src || base).clone();
        f.baseEmissive = base.emissiveIntensity;
        opts.mesh.traverse((o) => { if (o.isMesh && (o.material === base || o.material.userData.lampBase === base)) o.material = f.emissive; });
        if (f.off) f.emissive.emissiveIntensity = 0;
      }
      f.mesh = opts.mesh;
    } else if (opts.emissive) {
      // merged static geometry (street-light bowls): the caller gives the fixture its own material
      f.emissive = opts.emissive; f.baseEmissive = opts.emissive.userData.baseEmissive ?? opts.emissive.emissiveIntensity;
      if (f.off) f.emissive.emissiveIntensity = 0;
    }
    this.fixtures.push(f);
    // ceiling fixtures also throw some light upward/sideways: bake-only companion
    if (!opts.bakeOnly && !f.off && ['fluoro', 'fluoroWarm', 'cold', 'cage', 'sodium', 'street'].includes(type)) {
      const k = type === 'sodium' ? 0.12 : type === 'street' ? 0.05 : 0.3;
      f.companion = this.add(type, pos.clone().add(new THREE.Vector3(0, 0.15, 0)), { dir: new THREE.Vector3(0, 1, 0), intensity: f.intensity * k, angle: 1.25, range: f.range * 0.6, bakeOnly: true });
    }
    return f;
  }

  createPool() {
    const q = this.q;
    for (const l of this.pool) { this.scene.remove(l); l.shadow.map?.dispose(); l.dispose(); }
    this.pool = [];
    for (let i = 0; i < q.poolLights; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 10, 1, 0.8, 2);
      l.castShadow = i < Math.min(q.poolShadows, this.shadowBudget ?? q.poolShadows);
      if (l.castShadow) {
        l.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 2.5;
        l.shadow.camera.near = 0.15;
        l.shadow.autoUpdate = false;
        shadowSeesProxies(l);
      }
      l.layers.enableAll();
      l.userData.fixture = null;
      this.scene.add(l); this.scene.add(l.target);
      this.pool.push(l);
    }
    this._shadowCursor = 0;
  }

  // ---------------------------------------------------------------- per frame
  update(dt, camPos, gunfireNoise = 0) {
    this.time += dt;
    const T = this.time;
    // zone power: advance transitions, then light the zone's merged lamp materials
    let changing = false;
    for (const s of this.zoneMode.values()) if (s.t < 1) { s.t = Math.min(1, s.t + dt / s.len); changing = true; }
    if (this.zoneMode.size || this._powerDirty) {
      for (const m of this._lampMats.values()) {
        const P = this._power(m.userData.zone, T);
        const c = m.userData.circuit;
        let k = c === 'b' ? P[1] : c === 's' ? P[1] * (1 - Math.min(1, P[0])) : P[0];
        if (P[2] > 1.01 && m.userData.lampBase === this.mats.lampRed) k *= (0.55 + 0.45 * Math.sin(T * 4.2 + this.zoneMode.get(m.userData.zone).seed)) * 1.4;   // alarm strobe
        m.emissiveIntensity = m.userData.baseEmissive * Math.max(0, k);
      }
    }
    this.powerChanging = changing || this._powerDirty || [...this.zoneMode.values()].some((s) => s.mode === 'flicker');
    this._powerDirty = false;
    for (const f of this.fixtures) {
      const P = this.zoneMode.size ? this._power(f.zone, T) : _N;
      f.power = f.battery ? P[1] * (f.type === 'emergency' ? P[2] : 1) * (f.standby ? 1 - Math.min(1, P[0]) : 1) : P[0];
      f.alarm = f.type === 'emergency' && P[2] > 1.01;
      const zs = this.zoneMode.get(f.zone);
      f.live = f.standby ? f.power > 0.01 || (zs && zs.t < 1)
        : !zs || zs.t < 1 || (f.battery ? MODE[zs.mode][1] : MODE[zs.mode][0]) > 0;   // dead circuits give up their pool light
      let lv = f.off ? 0 : 1;
      if (f.flicker === 1) {
        // mostly on, occasional stutter bursts
        f.flickT -= dt;
        if (f.flickT <= 0) { f.flickState = f.flickState ? 0 : 1; f.flickT = f.flickState ? 2 + Math.random() * 7 : 0.04 + Math.random() * 0.12; if (!f.flickState && Math.random() < 0.5) f.burst = 3 + (Math.random() * 4 | 0); }
        if (!f.flickState && f.burst > 0 && f.flickT < 0.02) { f.burst--; f.flickState = 1; f.flickT = 0.03 + Math.random() * 0.05; }
        lv = f.flickState ? 1 : 0.05;
      } else if (f.flicker === 2) {
        // dying tube: buzzing, long dark periods
        f.flickT -= dt;
        if (f.flickT <= 0) { f.flickState = Math.random() < 0.35 ? 1 : 0; f.flickT = f.flickState ? 0.05 + Math.random() * 0.4 : 0.2 + Math.random() * 1.8; }
        lv = f.flickState ? 0.65 + 0.35 * Math.sin(T * 120) : 0.0;
      }
      if (f.type === 'spark') {
        f.flickT -= dt;
        if (f.flickT <= 0) { f.flickT = Math.random() < 0.15 ? 0.03 + Math.random() * 0.05 : 0.4 + Math.random() * 2.5; f.flickState = f.flickT < 0.1 ? 1 : 0; if (f.flickState) f.onSpark && f.onSpark(f); }
        lv = f.flickState ? 1 : 0;
      }
      if (f.type === 'emergency' && (f.pulse || f.alarm)) lv *= 0.55 + 0.45 * (f.alarm ? Math.sin(T * 4.2 + zs.seed) : Math.sin(T * 3 + f.seed));
      lv *= f.power;
      if (f.rotating) {
        const a = T * 3.6 + f.seed;
        f.dir.set(Math.cos(a), -0.25, Math.sin(a)).normalize();
        if (f.mesh && f.mesh.userData.spinner) f.mesh.userData.spinner.rotation.y = -a;
      }
      f.level = lv;
      if (f.emissive) f.emissive.emissiveIntensity = f.baseEmissive * (f.type === 'spark' ? lv * 3 : f.power < 0.01 ? 0 : Math.max(lv, 0.03));   // a dead circuit has no afterglow
    }
    this._assign(dt, camPos);
  }

  _assign(dt, cam) {
    const K = this.pool.length;
    if (!K || this._poolOff) return;
    // score fixtures
    const scored = [];
    const camZone = this.level.zoneAt(cam.x, cam.z, cam.y - 1.5);
    for (const f of this.fixtures) {
      if ((f.off && !f.flicker) || f.bakeOnly || f.fill || f.live === false) continue;
      const dx = f.pos.x - cam.x, dz = f.pos.z - cam.z, dy = f.pos.y - cam.y;
      const d2 = dx * dx + dz * dz + dy * dy * 0.3;
      const far = f.type === 'street' || f.type === 'mast' || f.type === 'padflood' || f.type === 'headlamp';
      if (d2 > (far ? 70 * 70 : 45 * 45)) continue;
      // visibility from camera (cached per fixture, refreshed occasionally)
      if (!f._losT || this.time - f._losT > 0.25) {
        f._losT = this.time + Math.random() * 0.1;
        const tx = f.pos.x - f.dir.x * 0.3 - Math.sign(dx) * 0.05, tz = f.pos.z - f.dir.z * 0.3;
        f._los = this.level.multi ? this.level.los3(cam.x, cam.y, cam.z, tx, f.pos.y - 0.2, tz) : this.level.los(cam.x, cam.z, tx, tz, Math.min(cam.y, 2.0));
      }
      const vis = f._los ? 1 : (f.zone === camZone ? 0.6 : 0.08);
      const s = (f.intensity * (f.type === 'sodium' || far ? 0.25 : 1) + 25) * vis / (d2 + 4);
      scored.push([s, f]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const want = new Set();
    for (let i = 0; i < Math.min(K, scored.length); i++) want.add(scored[i][1]);
    for (const f of this.fixtures) f.target = want.has(f) ? 1 : 0;

    // release slots whose fixture faded out, assign free slots
    for (const l of this.pool) {
      const f = l.userData.fixture;
      if (f) {
        f.weight += (f.target - f.weight) * Math.min(1, dt * 6);
        if (f.target === 0 && f.weight < 0.02) { f.weight = 0; f.slot = null; l.userData.fixture = null; }
      }
    }
    for (const [, f] of scored) {
      if (!want.has(f) || f.slot) continue;
      const free = this.pool.find((l) => !l.userData.fixture);
      if (!free) break;
      free.userData.fixture = f; f.slot = free; f.weight = 0;
      free.shadow.needsUpdate = true;
    }
    // apply
    this.volFixtures = [];
    for (const l of this.pool) {
      const f = l.userData.fixture;
      if (!f) { l.intensity = 0; continue; }
      l.position.copy(f.pos);
      l.target.position.copy(f.pos).add(f.dir);
      l.target.updateMatrixWorld();
      l.color.copy(f.color);
      l.angle = f.angle; l.penumbra = f.penumbra; l.distance = f.range;
      l.intensity = f.intensity * f.level * f.weight;
      if (l.castShadow) l.shadow.camera.far = f.range;
      if (l.intensity > 0.5 && f._los !== false) this.volFixtures.push({ pos: f.pos, dir: f.dir, color: f.color, vol: f.vol * f.level * f.weight * f.intensity * 0.05, angle: f.angle, range: f.range * 0.85 });
    }
    // round-robin shadow refresh (dynamic casters move)
    const casters = this.pool.filter((l) => l.castShadow && l.userData.fixture && l.intensity > 0.01);
    const n = Math.min(casters.length, 3);
    for (let i = 0; i < n; i++) {
      const l = casters[(this._shadowCursor + i) % casters.length];
      l.shadow.needsUpdate = true;
    }
    this._shadowCursor = (this._shadowCursor + n) % Math.max(1, casters.length);
    this.volFixtures.sort((a, b) => b.vol - a.vol);
  }

  /** hide/show the pool (used by GI bake) */
  setPoolEnabled(on) { for (const l of this.pool) { l.intensity = 0; if (l.castShadow) l.shadow.needsUpdate = false; } this._poolOff = !on; }
}
