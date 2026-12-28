// Light fixtures + dynamic light pool.
// Every fixture is baked into the irradiance volume (indirect) and, when it is among
// the most relevant ones for the camera, gets one of the real-time shadowed spot lights.
import * as THREE from 'three';
import { shadowSeesProxies } from '../render/lightpatch.js';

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
};

export class Lights {
  constructor(scene, level, mats, q) {
    this.scene = scene; this.level = level; this.mats = mats; this.q = q;
    this.fixtures = [];
    this.group = new THREE.Group(); this.group.name = 'fixtures';
    scene.add(this.group);
    this.pool = [];
    this.time = 0;
  }

  /** add a fixture. opts: { type, pos, dir, flicker (0 none,1 occasional,2 broken), off, rotating, meshParent } */
  add(type, pos, opts = {}) {
    const t = TYPES[type];
    const f = {
      type, pos: pos.clone(), dir: (opts.dir || new THREE.Vector3(0, -1, 0)).clone().normalize(),
      color: new THREE.Color(opts.color ?? t.color), intensity: opts.intensity ?? t.intensity,
      angle: opts.angle ?? t.angle, penumbra: t.penumbra, range: opts.range ?? t.range, vol: t.vol * (opts.volMul ?? 1),
      flicker: opts.flicker || 0, off: !!opts.off, rotating: !!opts.rotating, bake: opts.bake !== false && !opts.rotating && type !== 'spark',
      zone: this.level.zoneAt(pos.x, pos.z), level: 1, target: 1, weight: 0, seed: Math.random() * 1000, mesh: null, emissive: null,
      flickT: 0, flickState: 1,
    };
    if (f.off) f.level = 0;
    f.bakeOnly = !!opts.bakeOnly;
    // emissive material per flickering fixture so its glow follows the light
    if (opts.mesh) {
      const base = this.mats[t.mat];
      if (f.flicker || f.rotating || f.off || type === 'spark') {
        f.emissive = base.clone();
        f.baseEmissive = base.emissiveIntensity;
        opts.mesh.traverse((o) => { if (o.isMesh && o.material === base) o.material = f.emissive; });
        if (f.off) f.emissive.emissiveIntensity = 0;
      }
      f.mesh = opts.mesh;
    }
    this.fixtures.push(f);
    // ceiling fixtures also throw some light upward/sideways: bake-only companion
    if (!opts.bakeOnly && !f.off && ['fluoro', 'fluoroWarm', 'cold', 'cage', 'sodium'].includes(type)) {
      f.companion = this.add(type, pos.clone().add(new THREE.Vector3(0, 0.15, 0)), { dir: new THREE.Vector3(0, 1, 0), intensity: f.intensity * (type === 'sodium' ? 0.12 : 0.3), angle: 1.25, range: f.range * 0.6, bakeOnly: true });
    }
    return f;
  }

  createPool() {
    const q = this.q;
    for (const l of this.pool) { this.scene.remove(l); l.shadow.map?.dispose(); l.dispose(); }
    this.pool = [];
    for (let i = 0; i < q.poolLights; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 10, 1, 0.8, 2);
      l.castShadow = i < q.poolShadows;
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
    for (const f of this.fixtures) {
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
      if (f.type === 'emergency' && f.pulse) lv *= 0.55 + 0.45 * Math.sin(T * 3 + f.seed);
      if (f.rotating) {
        const a = T * 3.6 + f.seed;
        f.dir.set(Math.cos(a), -0.25, Math.sin(a)).normalize();
        if (f.mesh && f.mesh.userData.spinner) f.mesh.userData.spinner.rotation.y = -a;
      }
      f.level = lv;
      if (f.emissive) f.emissive.emissiveIntensity = f.baseEmissive * (f.type === 'spark' ? lv * 3 : Math.max(lv, 0.03));
    }
    this._assign(dt, camPos);
  }

  _assign(dt, cam) {
    const K = this.pool.length;
    if (!K || this._poolOff) return;
    // score fixtures
    const scored = [];
    const camZone = this.level.zoneAt(cam.x, cam.z);
    for (const f of this.fixtures) {
      if ((f.off && !f.flicker) || f.bakeOnly) continue;
      const dx = f.pos.x - cam.x, dz = f.pos.z - cam.z, dy = f.pos.y - cam.y;
      const d2 = dx * dx + dz * dz + dy * dy * 0.3;
      if (d2 > 45 * 45) continue;
      // visibility from camera (cached per fixture, refreshed occasionally)
      if (!f._losT || this.time - f._losT > 0.25) {
        f._losT = this.time + Math.random() * 0.1;
        const tx = f.pos.x - f.dir.x * 0.3 - Math.sign(dx) * 0.05, tz = f.pos.z - f.dir.z * 0.3;
        f._los = this.level.los(cam.x, cam.z, tx, tz, Math.min(cam.y, 2.0));
      }
      const vis = f._los ? 1 : (f.zone === camZone ? 0.6 : 0.08);
      const s = (f.intensity * (f.type === 'sodium' ? 0.25 : 1) + 25) * vis / (d2 + 4);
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
