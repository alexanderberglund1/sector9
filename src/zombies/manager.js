// Zombie pooling, spawning, spatial hashing, LOD, hit-scan and area damage.
import * as THREE from 'three';
import { buildZombieGeometry, geometryFromData } from './body.js';
import { createZombieMaterial, randomizeLook } from './zmaterial.js';
import { loadZombieModel } from './zmodel.js';
import { rayShield } from './riotgear.js';
import { Zombie, ZTYPES } from './zombie.js';
import { Limbs } from './limbs.js';

const TYPES = Object.keys(ZTYPES), MODELLED = new URLSearchParams(location.search).has('oldz') ? [] : ['walker', 'runner', 'crawler', 'brute', 'riot', 'screamer', 'patient', 'lineman', 'drowned', 'boss'];   // sculpted in Blender
const LAZY = new Set(['drowned']);   // types of a single map: loaded with it (need), not with the game
const _ab = new THREE.Vector3(), _ao = new THREE.Vector3();

/** ray vs capsule (iq). returns t or -1 */
export function rayCapsule(ro, rd, pa, pb, r) {
  _ab.subVectors(pb, pa); _ao.subVectors(ro, pa);
  const baba = _ab.dot(_ab), bard = _ab.dot(rd), baoa = _ab.dot(_ao), rdoa = rd.dot(_ao), oaoa = _ao.dot(_ao);
  let a = baba - bard * bard, b = baba * rdoa - baoa * bard, c = baba * oaoa - baoa * baoa - r * r * baba;
  let h = b * b - a * c;
  if (h >= 0 && a > 1e-9) {
    const t = (-b - Math.sqrt(h)) / a;
    const y = baoa + t * bard;
    if (y > 0 && y < baba) return t;
    // caps
    const oc = y <= 0 ? _ao : new THREE.Vector3().subVectors(ro, pb);
    b = rd.dot(oc); c = oc.dot(oc) - r * r; h = b * b - c;
    if (h > 0) return -b - Math.sqrt(h);
  } else if (a <= 1e-9) {
    b = rd.dot(_ao); c = oaoa - r * r; h = b * b - c;
    if (h > 0) return -b - Math.sqrt(h);
  }
  return -1;
}

export class ZombieManager {
  constructor(scene, q) {
    this.scene = scene; this.q = q;
    this.assets = {};
    this.pool = Object.fromEntries(TYPES.map((t) => [t, []]));
    this.active = [];
    this.targets = [];   // things that take hits like an infected but are none (the firing range's dummies)
    this.grid = new Map();
    this.frame = 0;
    this.limbs = new Limbs();
  }

  /** meshes every body type: in parallel on a few workers (the SDF meshing is pure CPU), on the
   *  main thread for any type a worker could not build */
  async build(progress) {
    let done = 0;
    const ALL = TYPES.filter((t) => !LAZY.has(t)), tick = () => progress(done / ALL.length, `Growing specimens — ${done} / ${ALL.length}`);
    tick();
    await Promise.all(MODELLED.filter((t) => !LAZY.has(t)).map(async (t) => { const a = await loadZombieModel(t); if (a) { this.assets[t] = a; done++; tick(); } }));
    const queue = ALL.filter((t) => !this.assets[t]), n = Math.max(0, Math.min(queue.length, (navigator.hardwareConcurrency || 4) - 1, 4));
    const runWorker = () => new Promise((resolve) => {
      let w;
      try { w = new Worker(new URL('./bodyworker.js', import.meta.url), { type: 'module' }); } catch { resolve(); return; }
      const next = () => { const t = queue.shift(); if (!t) { w.terminate(); resolve(); return; } w.postMessage(t); };
      w.onmessage = (e) => {
        if (e.data.ok) { this.assets[e.data.d.name] = geometryFromData(e.data.d); done++; tick(); }
        else console.warn('body worker failed on', e.data.name, e.data.err);
        next();
      };
      w.onerror = (e) => { e.preventDefault?.(); console.warn('body worker unavailable', e.message || ''); w.terminate(); resolve(); };
      next();
    });
    await Promise.all(Array.from({ length: n }, runWorker));
    for (const t of ALL) if (!this.assets[t]) {   // fallback
      await new Promise((r) => setTimeout(r, 0));
      this.assets[t] = buildZombieGeometry(t); done++; tick();
    }
    progress(1, 'Specimens ready');
  }

  /** the types only some maps have, before such a map is played */
  async need(types) { for (const t of types) if (!this.assets[t]) this.assets[t] = (MODELLED.includes(t) && await loadZombieModel(t)) || buildZombieGeometry(t); }

  get alive() { let n = 0; for (const z of this.active) if (z.alive && !z.decor && z.state !== 'lie') n++; return n; }

  spawn(type, x, z, opts = {}) {
    let zb = this.pool[type].find((o) => !o.active);
    if (!zb) {
      const A = this.assets[type];
      zb = new Zombie(type, A.alt ? { ...A, lods: A.alt[this.pool[type].length % 2] } : A, A.makeMaterial ? A.makeMaterial() : createZombieMaterial());
      this.pool[type].push(zb);
    }
    randomizeLook(zb.material, type);
    zb.material.userData.local.zH.value = this.assets[type].height;
    zb.spawn(x, z, opts);
    zb.decor = !!opts.decor;
    if (!zb.mesh.parent) this.scene.add(zb.mesh);
    this.active.push(zb);
    return zb;
  }

  /** a permanent corpse prop (environmental storytelling) */
  corpse(type, x, z, yaw, style = 'back', y = 0) {
    const zb = this.spawn(type, x, z, { yaw, decor: true, y });
    zb.state = 'chase'; zb.stateT = 9;
    // stand it in an idle pose, then let it fall and settle physically on its first update
    zb.distToPlayer = 99; zb._animate(1 / 60, 0, { time: Math.random() * 10 });
    zb.mesh.position.copy(zb.pos); zb.mesh.rotation.set(0, yaw, 0); zb.mesh.updateMatrixWorld(true);
    const back = style === 'back' ? 1 : -1;
    zb._die('torso', new THREE.Vector3(Math.sin(yaw) * back, 0, Math.cos(yaw) * back).multiplyScalar(-1), { force: 0.6 + Math.random() * 0.8 });
    if (zb.rag) zb.rag.presettle = true;
    zb.deathStyle = style; zb.deathT = 3; zb.corpseT = -1e9; zb.vel.set(0, 0, 0);
    zb.material.userData.local.zBlood.value = 1;
    return zb;
  }

  release(z) {
    z.active = false; z.alive = false;
    z.kit?.clearDropped(); z.dropStubs();
    z.mesh.visible = false;
    if (z.mesh.parent) z.mesh.parent.remove(z.mesh);
    const i = this.active.indexOf(z); if (i >= 0) this.active.splice(i, 1);
  }

  clear() { for (const z of [...this.active]) this.release(z); this.limbs.clear(); }

  _hash() {
    this.grid.clear();
    for (const z of this.active) {
      if (z.dead) continue;
      const k = (Math.floor(z.pos.x / 2) << 8) | Math.floor(z.pos.z / 2);
      let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); l.push(z);
    }
  }

  *neighbors(z) {
    const gx = Math.floor(z.pos.x / 2), gz = Math.floor(z.pos.z / 2);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const l = this.grid.get(((gx + dx) << 8) | (gz + dz)); if (l) yield* l;
    }
  }

  update(dt, ctx, camera) {
    this.frame++;
    this._hash();
    ctx.neighbors = (z) => this.neighbors(z);
    const cam = camera.position, L = ctx.level, sight = L.multi ? L.sightMask : undefined;
    let corpses = 0;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const z = this.active[i];
      z.update(dt, ctx);
      if (z.dead && !z.decor) {
        corpses++;
        if (z.corpseT > 21) { this.release(z); continue; }
      }
      z.setLOD(cam.distanceTo(z.pos), this.q.zombieLodBias);
      // stacked maps: nothing is drawn on a storey the camera cannot see (on stairs: either storey)
      if (sight !== undefined) z.mesh.visible = ((sight >> L.floorAt(z.pos.x, z.pos.y, z.pos.z) | sight >> L.floorAt(z.pos.x, z.pos.y + 1.6, z.pos.z)) & 1) === 1;
      z.mesh.updateMatrixWorld(true);
      z.lamp?.update(dt, cam);
    }
    this.limbs.update(dt, L, ctx.onLimbLand, sight);
    // cap corpses
    if (corpses > 14) {
      const dead = this.active.filter((z) => z.dead && !z.decor).sort((a, b) => b.corpseT - a.corpseT);
      for (let i = 0; i < dead.length - 14; i++) dead[i].corpseT = Math.max(dead[i].corpseT, 18);
    }
  }

  /** before each scene pass: do not draw bodies in rooms this camera cannot see (their shadows stay) */
  look(vis, seen) {
    for (const z of this.active) {
      const h = z.bones[0].position, s = z.mesh.scale.x, c = Math.cos(z.mesh.rotation.y), n = Math.sin(z.mesh.rotation.y), p = z.mesh.position;
      z.mesh.layers.mask = !seen || vis.seesBody(seen, p.x + (h.x * c + h.z * n) * s, p.y + h.y * s, p.z + (h.z * c - h.x * n) * s, 1.0 * s) ? 1 : 0;
    }
  }

  /** nearest zombie hit along a ray (alive or dead for blood) */
  raycast(o, d, maxT, opts = {}) {
    let best = null;
    for (const z of this.targets.length ? [...this.active, ...this.targets] : this.active) {
      if (z.decor && !opts.corpses) continue;
      if (z.dead && !opts.corpses) continue;
      if (opts.exclude && opts.exclude.has(z)) continue;
      // broad phase: sphere around torso
      const cx = z.pos.x - o.x, cy = z.pos.y + (z.lie > 0.5 && !z.dead ? 0.35 : 1.0) * z.scale - o.y, cz = z.pos.z - o.z;
      const tca = cx * d.x + cy * d.y + cz * d.z;
      if (tca < -1.5 || tca > maxT + 1.5) continue;
      const d2 = cx * cx + cy * cy + cz * cz - tca * tca;
      const R = 1.3 * z.scale * Math.max(1, z.assets.variant.girth);
      if (d2 > R * R) continue;
      for (const hb of z.hitboxes(this.frame)) {
        if (hb.r <= 0) continue;
        const t = rayCapsule(o, d, hb.a, hb.b, hb.r);
        if (t > 0 && t < maxT && (!best || t < best.t)) best = { t, zombie: z, zone: hb.zone, bone: hb.bone };
      }
      // a raised riot shield in front of the body takes the bullet
      if (z.shieldUp && !z.dead && !opts.corpses && !opts.noShield?.has(z)) {
        const t = rayShield(z.kit.shield, o, d, maxT);
        if (t > 0 && (!best || t < best.t)) best = { t, zombie: z, zone: 'shield', bone: null };
      }
    }
    if (best) best.point = o.clone().addScaledVector(d, best.t);
    return best;
  }

  inRadius(p, r) {
    const out = [];
    for (const z of this.targets.length ? [...this.active, ...this.targets] : this.active) if (!z.dead && !z.decor && z.pos.distanceTo(p) < r + z.radius) out.push(z);
    return out;
  }
}
