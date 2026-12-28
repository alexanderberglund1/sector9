// Riot zombie kit carried as separate meshes: a polycarbonate riot shield (held in front of the
// chest, blocks bullets from the front, cracks in stages, then shatters and drops) and a baton.
import * as THREE from 'three';
import { patchMaterial } from '../render/materials.js';

export const SHIELD_HP = 420;
// shield panel: a shallow cylinder segment, convex to the front (+z)
const SW = 0.6, SH = 0.98, SR = 1.6, STH = SW / SR;
// hit volume in shield space (the curve is inside it)
export const SHIELD_BOX = { x: SW / 2 + 0.01, y: SH / 2 + 0.01, z: 0.045 };

let _shared = null;
function shared() {
  if (_shared) return _shared;
  // face: faint smoky tint, scuffs, the POLICE band and a stencilled number
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 416;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(34,40,44,0.2)'; g.fillRect(0, 0, 256, 416);
  for (let i = 0; i < 260; i++) {   // scratches
    const x = Math.random() * 256, y = Math.random() * 416, a = Math.random() * Math.PI, l = 4 + Math.random() * 30;
    g.strokeStyle = `rgba(235,240,240,${0.05 + Math.random() * 0.14})`; g.lineWidth = 0.6 + Math.random();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // road grime thickening toward the bottom edge, and dried blood: a hand smear and a few runs
  const gg = g.createLinearGradient(0, 260, 0, 416); gg.addColorStop(0, 'rgba(48,42,34,0)'); gg.addColorStop(1, 'rgba(48,42,34,0.45)');
  g.fillStyle = gg; g.fillRect(0, 260, 256, 156);
  for (let i = 0; i < 5; i++) {
    const x = 30 + Math.random() * 196, y = 120 + Math.random() * 160, l = 30 + Math.random() * 90;
    g.strokeStyle = `rgba(62,9,7,${0.35 + Math.random() * 0.3})`; g.lineCap = 'round';
    g.lineWidth = 2 + Math.random() * 3; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 2, y + l * 0.3, x - 3, y + l * 0.7, x + 1, y + l); g.stroke();
    g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x + 1, y + l, g.lineWidth * 0.9, 0, 6.28); g.fill();
  }
  for (let k = 0; k < 4; k++) {   // a dragged palm print
    const x = 150 + k * 9, y = 170 + k * 3;
    g.strokeStyle = 'rgba(58,8,6,0.4)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 14, y + 55); g.stroke();
  }
  g.fillStyle = 'rgba(245,245,240,0.9)'; g.font = 'bold 46px "Arial Black", Arial, sans-serif'; g.textAlign = 'center';
  g.fillText('POLICE', 128, 78);
  g.fillStyle = 'rgba(245,245,240,0.55)'; g.font = 'bold 20px Arial, sans-serif';
  g.fillText('MCPD 14', 128, 392);
  const face = splitAlpha(cv);
  // cracks, three stages: each adds fractures from new impact points to the ones before
  const stages = [];
  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 416;
  const c = cc.getContext('2d');
  const star = (x, y, n, L) => {
    for (let k = 0; k < n; k++) {
      let a = (k / n) * Math.PI * 2 + Math.random() * 0.5, px = x, py = y;
      c.strokeStyle = `rgba(240,248,250,${0.55 + Math.random() * 0.35})`; c.lineWidth = 0.8 + Math.random() * 1.2;
      c.beginPath(); c.moveTo(px, py);
      const segs = 3 + (Math.random() * 4 | 0);
      for (let s = 0; s < segs; s++) { a += (Math.random() - 0.5) * 0.7; const l = L * (0.4 + Math.random() * 0.8) / segs * 2; px += Math.cos(a) * l; py += Math.sin(a) * l; c.lineTo(px, py); }
      c.stroke();
    }
    // concentric ring fragments around the impact
    c.strokeStyle = 'rgba(240,248,250,0.45)'; c.lineWidth = 0.8;
    for (let r = 6; r < L * 0.5; r += 7 + Math.random() * 6) { c.beginPath(); const a0 = Math.random() * 6.28; c.arc(x, y, r, a0, a0 + 0.6 + Math.random() * 1.6); c.stroke(); }
    const gr = c.createRadialGradient(x, y, 0, x, y, 10); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(x - 10, y - 10, 20, 20);
  };
  const pts = [[[120, 210, 9, 120], [70, 160, 7, 80]], [[180, 280, 10, 140], [96, 330, 7, 90], [150, 130, 6, 70]], [[60, 250, 11, 160], [200, 180, 9, 130], [128, 370, 8, 120], [40, 120, 6, 60]]];
  for (const stage of pts) {
    for (const [x, y, n, L] of stage) star(x, y, n, L);
    stages.push(splitAlpha(cc));
  }
  const panel = new THREE.CylinderGeometry(SR, SR, SH, 20, 1, true, -STH / 2, STH);
  panel.translate(0, 0, -SR);
  // the rubber edge trim and the back grip and arm straps
  const parts = [];
  const add = (geo, x, y, z, ry = 0) => { geo.rotateY(ry); geo.translate(x, y, z); parts.push(geo); };
  const zAt = (x) => Math.sqrt(SR * SR - x * x) - SR;
  for (const s of [1, -1]) add(new THREE.BoxGeometry(0.022, SH + 0.02, 0.026), s * SW / 2 * 0.995, 0, zAt(SW / 2) - 0.002, -s * STH / 2);
  for (const y of [SH / 2, -SH / 2]) for (let i = 0; i < 4; i++) {
    const x0 = -SW / 2 + (i + 0.5) * SW / 4, a = Math.asin(x0 / SR);
    add(new THREE.BoxGeometry(SW / 4 + 0.012, 0.022, 0.026), x0, y, zAt(x0) - 0.002, -a);
  }
  add(new THREE.BoxGeometry(0.03, 0.14, 0.03), 0.02, 0.02, -0.085);           // grip
  for (const y of [0.11, -0.07]) { add(new THREE.BoxGeometry(0.02, 0.025, 0.07), 0.02, y, -0.05); }
  add(new THREE.BoxGeometry(0.2, 0.05, 0.012), 0.0, 0.2, -0.04);              // arm strap
  for (const s of [1, -1]) add(new THREE.BoxGeometry(0.025, 0.06, 0.05), s * 0.1, 0.2, -0.022);
  const trim = mergeGeos(parts);
  // baton: rubberised shaft with a side handle stub and a grip
  const bat = [];
  const shaft = new THREE.CylinderGeometry(0.016, 0.018, 0.6, 10); shaft.rotateX(Math.PI / 2); shaft.translate(0, 0, 0.22); bat.push(shaft);
  const grip = new THREE.CylinderGeometry(0.02, 0.02, 0.15, 10); grip.rotateX(Math.PI / 2); grip.translate(0, 0, -0.02); bat.push(grip);
  const knob = new THREE.SphereGeometry(0.022, 10, 6); knob.translate(0, 0, -0.1); bat.push(knob);
  const side = new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8); side.rotateZ(Math.PI / 2); side.translate(0.065, 0, 0.06); bat.push(side);
  const baton = mergeGeos(bat);
  const rubber = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.7, metalness: 0 }), {});
  _shared = { face, stages, panel, trim, baton, rubber };
  return _shared;
}

/** the world material patch reads a colour map's alpha as a tint mask, so transparency rides in a separate alpha map */
function splitAlpha(src) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h);
  const rgb = document.createElement('canvas'), al = document.createElement('canvas');
  rgb.width = al.width = w; rgb.height = al.height = h;
  const R = new ImageData(w, h), A = new ImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    R.data[i] = d.data[i]; R.data[i + 1] = d.data[i + 1]; R.data[i + 2] = d.data[i + 2]; R.data[i + 3] = 255;
    A.data[i] = A.data[i + 1] = A.data[i + 2] = d.data[i + 3]; A.data[i + 3] = 255;
  }
  rgb.getContext('2d').putImageData(R, 0, 0); al.getContext('2d').putImageData(A, 0, 0);
  const map = new THREE.CanvasTexture(rgb); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const alphaMap = new THREE.CanvasTexture(al); alphaMap.anisotropy = 8;
  return { map, alphaMap };
}

function mergeGeos(list) {
  // a minimal merge (non-indexed position + normal) so the kit stays one draw each
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nrm.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.computeBoundingSphere();
  return out;
}

/** a zombie's riot kit: one shield (own materials, for its crack stage) and a baton */
export class RiotKit {
  constructor() {
    const S = shared();
    this.faceMat = patchMaterial(new THREE.MeshStandardMaterial({ ...S.face, transparent: true, depthWrite: false, roughness: 0.1, metalness: 0, side: THREE.DoubleSide }), {});
    this.crackMat = patchMaterial(new THREE.MeshStandardMaterial({ ...S.stages[0], transparent: true, depthWrite: false, roughness: 0.35, metalness: 0, side: THREE.DoubleSide, opacity: 0 }), {});
    this.shield = new THREE.Group();
    const face = new THREE.Mesh(S.panel, this.faceMat); face.renderOrder = 2;
    const crack = new THREE.Mesh(S.panel, this.crackMat); crack.renderOrder = 3; crack.scale.setScalar(1.001);
    const trim = new THREE.Mesh(S.trim, S.rubber); trim.castShadow = true;
    this.shield.add(face, crack, trim);
    this.baton = new THREE.Mesh(S.baton, S.rubber); this.baton.castShadow = true;
    this.stages = S.stages;
    this.dropV = new THREE.Vector3(); this.dropW = new THREE.Vector3();
  }

  /** crack stage from the remaining shield fraction */
  setDamage(frac) {
    const st = frac > 0.78 ? -1 : frac > 0.5 ? 0 : frac > 0.25 ? 1 : 2;
    if (st < 0) { this.crackMat.opacity = 0; return; }
    if (this.crackMat.map !== this.stages[st].map) { this.crackMat.map = this.stages[st].map; this.crackMat.alphaMap = this.stages[st].alphaMap; this.crackMat.needsUpdate = true; }
    this.crackMat.opacity = 0.9;
  }

  reset() { this.setDamage(1); this.shield.visible = true; this.baton.visible = true; this.dropped = null; }

  /** detach a piece into the world with a toss; it tumbles and settles flat on the ground */
  drop(obj, scene, vel, spin) {
    obj.updateWorldMatrix(true, false);
    const m = obj.matrixWorld.clone();
    scene.add(obj);
    m.decompose(obj.position, obj.quaternion, obj.scale);
    obj.userData.v = vel.clone(); obj.userData.w = spin.clone(); obj.userData.rest = false;
    (this.dropped ||= []).push(obj);
  }

  /** tumble dropped pieces until they lie on the ground (y = ground height) */
  update(dt, groundAt) {
    if (!this.dropped) return;
    for (const o of this.dropped) {
      const u = o.userData; if (u.rest) continue;
      const ground = groundAt ? groundAt(o.position.x, o.position.z, o.position.y) : 0;
      u.v.y -= 9.8 * dt;
      o.position.addScaledVector(u.v, dt);
      _q.setFromEuler(_e.set(u.w.x * dt, u.w.y * dt, u.w.z * dt)); o.quaternion.premultiply(_q);
      const lo = ground + (o === this.shield ? 0.03 : 0.02);
      if (o.position.y <= lo) {
        o.position.y = lo; u.v.multiplyScalar(0.35); u.v.y = Math.abs(u.v.y) * 0.25; u.w.multiplyScalar(0.4);
        // settle flat: the shield lies face up or face down, the baton on its side
        const up = _v.set(0, 0, 1).applyQuaternion(o.quaternion);
        const target = o === this.shield ? (up.y >= 0 ? _up : _dn) : null;
        if (target) { _q.setFromUnitVectors(up, target); o.quaternion.premultiply(_q2.identity().slerp(_q, 0.35)); }
        if (u.v.lengthSq() < 0.04) { u.rest = true; if (target) { _q.setFromUnitVectors(_v.set(0, 0, 1).applyQuaternion(o.quaternion), target); o.quaternion.premultiply(_q); } }
      }
    }
  }

  /** put the pieces back on the body (pooled zombie respawn) */
  /** take dropped pieces out of the world (the corpse was cleared) */
  clearDropped() { for (const o of this.dropped || []) o.removeFromParent(); this.dropped = null; }

  reattach(shieldParent, batonParent) {
    this.clearDropped();
    for (const o of [this.shield, this.baton]) { o.position.copy(o.userData.p0 ??= o.position.clone()); o.quaternion.copy(o.userData.q0 ??= o.quaternion.clone()); o.scale.set(1, 1, 1); }
    shieldParent.add(this.shield); batonParent.add(this.baton);
  }
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0), _dn = new THREE.Vector3(0, -1, 0);

const _inv = new THREE.Matrix4(), _lo = new THREE.Vector3(), _ld = new THREE.Vector3();
/** ray (world) against the shield's hit box; returns t along the world ray or -1 */
export function rayShield(shield, o, d, maxT) {
  shield.updateWorldMatrix(true, false);
  _inv.copy(shield.matrixWorld).invert();
  _lo.copy(o).applyMatrix4(_inv);
  _ld.copy(o).add(d).applyMatrix4(_inv).sub(_lo);   // un-normalised local direction, so t stays in world units
  let t0 = 0, t1 = maxT;
  const B = SHIELD_BOX;
  for (const [oc, dc, h] of [[_lo.x, _ld.x, B.x], [_lo.y, _ld.y, B.y], [_lo.z + 0.02, _ld.z, B.z]]) {
    if (Math.abs(dc) < 1e-9) { if (oc < -h || oc > h) return -1; continue; }
    let a = (-h - oc) / dc, b = (h - oc) / dc;
    if (a > b) { const t = a; a = b; b = t; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return -1;
  }
  return t0 > 0 ? t0 : -1;
}
