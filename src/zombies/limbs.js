// Limbs that have come off. A limb is cut out of the zombie's own body mesh (every triangle that follows the lost
// bones, closed with raw flesh where it tore), keeps that zombie's clothes, wounds and dirt, and falls as three
// linked points. A small pool: the oldest limb makes room for a new one.
import * as THREE from 'three';
import { patchMaterial } from '../render/materials.js';
import { BONE_INDEX } from './body.js';

/** what goes with each part; axis: the bone the limb points to, side: a third point that keeps it from being a stick */
export const PARTS = {
  head: { lost: ['head', 'jaw'], tip: [0, 0.16, 0.01], side: [0, 0.07, 0.09], r: [0.05, 0.075, 0.05], girth: 0.05 },
};
for (const s of ['L', 'R']) {
  PARTS['farm' + s] = { lost: ['farm' + s, 'hand' + s], tip: 'hand' + s, more: 1.45, side: [0, -0.12, 0.05], r: [0.035, 0.03, 0.02], girth: 0.04 };
  PARTS['uarm' + s] = { lost: ['uarm' + s, 'farm' + s, 'hand' + s], tip: 'hand' + s, more: 1.18, side: [0, -0.25, 0.06], r: [0.05, 0.03, 0.03], girth: 0.05 };
  PARTS['shin' + s] = { lost: ['shin' + s, 'foot' + s], tip: 'foot' + s, more: 1.08, side: [0, -0.46, 0.15], r: [0.05, 0.045, 0.035], girth: 0.06 };
  PARTS['thigh' + s] = { lost: ['thigh' + s, 'shin' + s, 'foot' + s], tip: 'foot' + s, more: 1.03, side: [0, -0.86, 0.15], r: [0.08, 0.045, 0.035], girth: 0.08 };
}

const CAP = 12, LIFE = 26, STEP = 1 / 90;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

const CUT = new WeakMap();   // body geometry -> { part: limb geometry }
/** the limb as a mesh of its own, with the joint at the origin */
function limbGeometry(g, part, joint) {
  let all = CUT.get(g); if (!all) CUT.set(g, all = {});
  if (all[part]) return all[part];
  const ids = new Set(PARTS[part].lost.map((n) => BONE_INDEX[n])), A = g.attributes, n = A.position.count, si = A.skinIndex.array, sw = A.skinWeight.array, idx = g.index.array;
  const inside = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let w = 0, all4 = 0; for (let k = 0; k < 4; k++) { const v = sw[i * 4 + k]; all4 += v; if (ids.has(si[i * 4 + k])) w += v; } inside[i] = w > all4 * 0.5 ? 1 : 0; }
  const map = new Int32Array(n).fill(-1), from = [], tri = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (!inside[idx[i]] && !inside[idx[i + 1]] && !inside[idx[i + 2]]) continue;
    for (let k = 0; k < 3; k++) { const v = idx[i + k]; if (map[v] < 0) { map[v] = from.length; from.push(v); } tri.push(map[v]); }
  }
  const out = new THREE.BufferGeometry(), N = from.length;
  for (const [name, a] of Object.entries(A)) {
    if (name === 'skinIndex' || name === 'skinWeight') continue;
    const k = a.itemSize, arr = new a.array.constructor(N * k); for (let i = 0; i < N; i++) for (let c = 0; c < k; c++) arr[i * k + c] = a.array[from[i] * k + c];
    out.setAttribute(name, new THREE.BufferAttribute(arr, k, a.normalized));
  }
  // where it tore: the last ring folds in to a point just inside the limb, and the shader paints it raw
  const pos = out.attributes.position.array, raw = new Float32Array(N), dir = _a.copy(tipOf(part, null)).normalize().multiplyScalar(0.012);
  const rest = new Float32Array(pos);
  for (let i = 0; i < N; i++) {
    if (inside[from[i]]) { pos[i * 3] -= joint.x; pos[i * 3 + 1] -= joint.y; pos[i * 3 + 2] -= joint.z; raw[i] = 0.36 * Math.max(0, 1 - Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) / 0.11); }   // soaked near the tear
    else { raw[i] = 1; pos[i * 3] = dir.x; pos[i * 3 + 1] = dir.y; pos[i * 3 + 2] = dir.z; }
  }
  out.setAttribute('aRest', new THREE.BufferAttribute(rest, 3)); out.setAttribute('aRaw', new THREE.BufferAttribute(raw, 1));
  out.setIndex(new THREE.BufferAttribute(N > 65535 ? new Uint32Array(tri) : new Uint16Array(tri), 1)); out.computeBoundingSphere();
  return all[part] = out;
}
/** the limb's direction at rest, from its joint; b: the zombie's bones (null: roughly down) */
function tipOf(part, b) {
  const P = PARTS[part]; if (Array.isArray(P.tip)) return new THREE.Vector3(...P.tip);
  if (!b) return new THREE.Vector3(0, -1, 0);
  return b[P.tip].userData.rest.clone().sub(b[P.lost[0]].userData.rest).multiplyScalar(P.more);
}

/** the broken end of a bone, standing out of the stump along +Y */
let STUB = null;
function stub() {
  if (!STUB) {
    const g = new THREE.CylinderGeometry(0.013, 0.015, 0.075, 9, 3), p = g.attributes.position; g.translate(0, 0.012, 0);
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.04) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, r < 0.002 ? 0.022 : p.getY(i) + 0.011 * Math.sin(a * 2 + 0.6) - 0.008 * Math.abs(Math.sin(a * 3.5))); }
    g.computeVertexNormals();
    STUB = { g, m: patchMaterial(new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.38, metalness: 0 }), { gi: true }) };
  }
  const o = new THREE.Mesh(STUB.g, STUB.m); o.receiveShadow = true; return o;
}
/** put a broken bone end on zombie z where `part` was; it goes with the parent bone */
export function addStub(z, part) {
  if (part === 'head') return;
  const bone = z.b[PARTS[part].lost[0]], o = stub(), k = /uarm|thigh/.test(part) ? 1.35 : 1, brute = Math.min(1.5, z.assets.variant.girth);
  o.position.copy(bone.userData.restLocal); o.quaternion.setFromUnitVectors(_a.set(0, 1, 0), _b.copy(tipOf(part, z.b)).normalize()); o.scale.set(k * brute, k, k * brute);
  bone.parent.add(o); (z.stubs ||= []).push(o);
}

export class Limbs {
  constructor() { this.live = []; this.free = []; }

  _slot(z) {
    const s = this.free.pop() || (this.live.length >= CAP ? this._drop(0) : null) || null;
    if (s) return s;
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), z.assets.makeMaterial()); mesh.receiveShadow = mesh.castShadow = true;
    return { mesh, p: [0, 1, 2].map(() => new THREE.Vector3()), v: [0, 1, 2].map(() => new THREE.Vector3()), o: [0, 1, 2].map(() => new THREE.Vector3()), L: [0, 0, 0], r: [0, 0, 0], rest: new THREE.Matrix4() };
  }
  _drop(i) { const s = this.live.splice(i, 1)[0]; s.mesh.removeFromParent(); return s; }

  /** one limb per material to draw behind the loading screen, so the first one in a fight costs nothing */
  warm(z) {
    if (!z?.assets.sculpted) return [];
    const s = this._slot(z); this.free.push(s); s.mesh.geometry = limbGeometry(z.assets.lods[1], 'farmL', z.b.farmL.userData.rest); this._look(s.mesh.material, z.material);
    return [s.mesh, stub()];
  }

  /** the same shirt, skin, dirt and wounds as its owner */
  _look(m, from) {
    m.map = from.map; m.normalMap = from.normalMap;
    const A = m.userData.local, B = from.userData.local;
    for (const k of Object.keys(B)) {
      if (k === 'zOff') continue;
      const a = A[k], b = B[k]; if (!a || !b) continue;
      if (Array.isArray(b.value)) b.value.forEach((v, i) => (v?.isVector4 ? a.value[i].copy(v) : (a.value[i] = v)));
      else if (b.value?.isTexture || typeof b.value !== 'object' || b.value === null) a.value = b.value;
      else if (a.value?.copy) a.value.copy(b.value);
    }
  }

  /** z: whose limb; part; M: the lost bone's matrix in the world at that moment; vel: how it leaves */
  throw(z, part, M, vel, scene) {
    if (!z.assets.sculpted) return null;
    const s = this._slot(z), P = PARTS[part], joint = z.b[P.lost[0]].userData.rest, k = z.scale;
    s.mesh.geometry = limbGeometry(z.assets.lods[1], part, joint); this._look(s.mesh.material, z.material);
    const R = [new THREE.Vector3(), tipOf(part, z.b), new THREE.Vector3(...P.side)];
    s.k = k; s.t = 0; s.acc = 0; s.still = 0; s.asleep = false; s.hits = 0;
    this._frame(R[0], R[1], R[2], s.rest).invert();
    const spin = new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 9);
    for (let i = 0; i < 3; i++) {
      s.p[i].copy(R[i]).applyMatrix4(M); s.r[i] = P.r[i] * k * (part === 'head' ? 1 : Math.sqrt(z.assets.variant.girth));
      s.v[i].copy(s.p[i]).sub(s.p[0]).cross(spin).negate().add(vel);
    }
    for (let i = 0; i < 3; i++) s.L[i] = s.p[i].distanceTo(s.p[(i + 1) % 3]);
    s.mesh.visible = true; scene.add(s.mesh); this.live.push(s); this._place(s);
    return s;
  }

  /** a frame on three points: origin a, Y to b, Z to the side of c */
  _frame(a, b, c, out) {
    _b.subVectors(b, a).normalize(); _c.subVectors(c, a); _d.crossVectors(_b, _c); if (_d.lengthSq() < 1e-10) _d.set(1, 0, 0); _d.normalize(); _c.crossVectors(_d, _b);
    return out.makeBasis(_d, _b, _c).setPosition(a);
  }
  _place(s) {
    this._frame(s.p[0], s.p[1], s.p[2], _m).multiply(s.rest); _m.decompose(_a, _q, _b);
    s.mesh.position.copy(_a); s.mesh.quaternion.copy(_q); s.mesh.scale.setScalar(s.k);
    if (s.t > LIFE - 2) s.mesh.position.y -= (s.t - LIFE + 2) * 0.12;
  }

  /** onLand(limb): the first knock on the floor; sight: which storeys the camera can see */
  update(dt, level, onLand, sight) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i]; s.t += dt;
      if (s.t > LIFE) { this.free.push(this._drop(i)); continue; }
      if (sight !== undefined) s.mesh.visible = ((sight >> level.floorAt(s.p[0].x, s.p[0].y, s.p[0].z)) & 1) === 1;
      if (!s.asleep) {
        s.acc += Math.min(dt, 0.1);
        while (s.acc >= STEP) { s.acc -= STEP; this._step(s, level, onLand); }
        this._place(s);
      } else if (s.t > LIFE - 2) this._place(s);
    }
  }

  _step(s, level, onLand) {
    const W = level.water; let moved = 0, hit = 0; const floor = [false, false, false];
    for (let i = 0; i < 3; i++) {
      const v = s.v[i], p = s.p[i]; s.o[i].copy(p); v.y -= 9.81 * STEP;
      if (W && p.y < W.y && W.over(p.x, p.y, p.z) > 0) { if (v.y < -1.4 && !s.wet) { s.wet = true; W.drop(p.x, p.z, 3); } v.multiplyScalar(0.92); v.y += 9.81 * STEP * 0.7; }
      p.addScaledVector(v, STEP);
    }
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < 3; i++) { const a = s.p[i], b = s.p[(i + 1) % 3]; _a.subVectors(b, a); const d = _a.length() || 1e-6; _a.multiplyScalar((d - s.L[i]) / d * 0.5); a.add(_a); b.sub(_a); }
      for (let i = 0; i < 3; i++) {
        const p = s.p[i], r = s.r[i], x = p.x, z = p.z;
        level.collide(p, r, r * 2, r + 0.12);
        const px = p.x - x, pz = p.z - z, l = Math.hypot(px, pz); if (l > 0.04) { p.x = x + px / l * 0.04; p.z = z + pz / l * 0.04; }
        const g = level.groundAt(p.x, p.z, r, p.y - r, 2 * r + 0.12); if (p.y < g + r) { p.y = g + r; floor[i] = true; }
      }
    }
    for (let i = 0; i < 3; i++) {
      const v = s.v[i], old = v.y; v.subVectors(s.p[i], s.o[i]).divideScalar(STEP);
      if (floor[i]) { hit = Math.max(hit, -old); v.y = v.y > 0 ? v.y * 0.3 : 0; if (old < -1.6) v.y = -old * 0.22; v.x *= 0.72; v.z *= 0.72; }
      const sp = v.length(); if (sp > 9) v.multiplyScalar(9 / sp); moved += sp * sp;
    }
    if (hit > 1.2 && s.hits++ < 2) onLand?.(s, hit);
    if (moved < 0.02 && s.t > 0.5) s.still += STEP; else s.still = 0;
    if (s.still > 0.3 || s.t > 6) s.asleep = true;
  }

  clear() { while (this.live.length) this.free.push(this._drop(0)); }
}
