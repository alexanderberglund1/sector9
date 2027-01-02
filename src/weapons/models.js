// Procedural first-person weapon models. Each model is built from primitive parts merged per
// (part, material); moving parts (magazine, slide, pump, bolt, support hand) are separate groups
// so the weapon system can animate them. Coordinates: camera space, origin at the trigger /
// right hand, barrel toward -Z, +X right, +Y up.
//
// Shapes: silhouettes are filleted side profiles extruded with a rounded bevel (prof), round
// parts are chamfered lathes, small parts are rounded boxes. Every primitive keeps its smooth
// normals and gets an aWear attribute (edge factor from its own bevels, the weapon's wear amount,
// handling polish) that the viewmodel material turns into edge wear, scratches and grime.
// Sight geometry (posts, notches, reticle) is kept sharp and at the exact heights ADS expects.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { patchMaterial } from '../render/materials.js';
import { modelFile, buildModel } from './modelfile.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

let MATS = null;
export function weaponMaterials(texgen) {
  if (MATS) return MATS;
  const pm = texgen.get('paintedMetal', 3), rm = texgen.get('rustyMetal', 5), wd = texgen.get('walnut', 2), fb = texgen.get('concreteFloor', 4), lt = texgen.get('leather', 3), cl = texgen.get('fabric', 2);
  const mk = (p, tex, ns = 0.35, vm = null) => {
    const m = new THREE.MeshStandardMaterial({ ...p });
    if (tex) { m.normalMap = tex.normalMap; m.normalScale = new THREE.Vector2(ns, ns); m.roughnessMap = tex.ormMap; }
    return patchMaterial(m, { gi: true, vm: vm || { bare: p.color, rough: p.roughness, metal: p.metalness, cavity: 0 } });
  };
  const steelBare = { bare: 0x9a9da0, rough: 0.28, metal: 1, cavity: 0.6 };
  MATS = {
    gunmetal: mk({ color: 0x1d1f21, metalness: 0.85, roughness: 0.55 }, pm, 0.22, steelBare),
    parkerized: mk({ color: 0x272826, metalness: 0.65, roughness: 0.82 }, rm, 0.28, steelBare),
    blued: mk({ color: 0x15181d, metalness: 0.9, roughness: 0.36 }, pm, 0.12, { bare: 0xa4a6a8, rough: 0.25, metal: 1, cavity: 0.5 }),
    polymer: mk({ color: 0x17181a, metalness: 0.0, roughness: 0.72 }, pm, 0.55, { bare: 0x34363a, rough: 0.42, metal: 0, cavity: 0.4 }),
    grip: mk({ color: 0x141516, metalness: 0.0, roughness: 0.9 }, fb, 1.6, { bare: 0x2a2c2f, rough: 0.6, metal: 0, cavity: 0.3 }),
    tan: mk({ color: 0x6b5c45, metalness: 0.0, roughness: 0.78 }, pm, 0.45, { bare: 0x3b3833, rough: 0.5, metal: 0.4, cavity: 0.6 }),
    rubber: mk({ color: 0x101011, metalness: 0, roughness: 0.95 }, fb, 1.2, { bare: 0x1a1a1b, rough: 0.9, metal: 0, cavity: 0.2 }),
    steel: mk({ color: 0x8e9194, metalness: 1, roughness: 0.34 }, pm, 0.12, { bare: 0xb4b7ba, rough: 0.2, metal: 1, cavity: 0.5 }),
    hardened: mk({ color: 0x55524d, metalness: 0.9, roughness: 0.6 }, rm, 0.14, { bare: 0x8f8d88, rough: 0.42, metal: 1, cavity: 0.6 }),   // case-hardened steel
    cavity: mk({ color: 0x050505, metalness: 0.3, roughness: 0.9 }, null),
    wood: mk({ color: 0x84604c, metalness: 0, roughness: 0.95, map: wd?.map }, wd, 0.45, { bare: 0x9a6a40, rough: 0.35, metal: 0, cavity: 0.8 }),
    holoGlass: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.6, 0.55), transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }),
    coat: (() => { const m = new THREE.MeshStandardMaterial({ color: 0x1a2a38, metalness: 0.6, roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false }); return patchMaterial(m, { gi: true }); })(),
    glass: patchMaterial(new THREE.MeshStandardMaterial({ color: 0x07121a, metalness: 0.5, roughness: 0.04 }), { gi: true }),
    glove: mk({ color: 0x23221f, metalness: 0, roughness: 0.95 }, lt, 0.7),
    palm: mk({ color: 0x3a342b, metalness: 0, roughness: 0.82 }, lt, 1.1),
    knuckle: mk({ color: 0x161616, metalness: 0, roughness: 0.55 }, pm, 0.5),
    sleeve: mk({ color: 0x2a2f24, metalness: 0, roughness: 0.98 }, cl, 1.2),
    nylon: mk({ color: 0x2c3026, metalness: 0, roughness: 0.9 }, cl, 1.6),
    skin: mk({ color: 0x8d6650, metalness: 0, roughness: 0.6 }, null),
    brass: mk({ color: 0xc09a4a, metalness: 1, roughness: 0.3 }, null),
    shell: mk({ color: 0x8a1c14, metalness: 0.1, roughness: 0.5 }, null),
    signal: mk({ color: 0xc23c0c, metalness: 0, roughness: 0.62 }, pm, 0.4, { bare: 0x6e5f55, rough: 0.7, metal: 0, cavity: 0.7 }),   // rescue orange, moulded in
    dot: new THREE.MeshBasicMaterial({ color: new THREE.Color(40, 2, 1) }),
    tritium: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 4, 1.2) }),
    medshell: mk({ color: 0x7f857b, metalness: 0, roughness: 0.8 }, pm, 0.5, { bare: 0x3d3f3c, rough: 0.5, metal: 0.2, cavity: 0.7 }),   // pale moulded plastic, dirty at the edges
    serum: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.3, 0.2) }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 2.2, 0.4) }),
  };
  return MATS;
}

// ------------------------------------------------------------------ geometry helpers
/** fillet a closed polygon [[u,v,r?]...]: each corner rounded with radius r (default R) */
function fillet(pts, R = 0.003, seg = 4) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const r = p[2] ?? R;
    if (r <= 0) { out.push(new THREE.Vector2(p[0], p[1])); continue; }
    const P = new THREE.Vector2(p[0], p[1]), A = new THREE.Vector2(a[0], a[1]), B = new THREE.Vector2(b[0], b[1]);
    const la = P.distanceTo(A), lb = P.distanceTo(B);
    const t = Math.min(r, la * 0.45, lb * 0.45);
    const p0 = P.clone().lerp(A, t / la), p1 = P.clone().lerp(B, t / lb);
    for (let k = 0; k <= seg; k++) {
      const s = k / seg, u = 1 - s;
      out.push(new THREE.Vector2(u * u * p0.x + 2 * u * s * P.x + s * s * p1.x, u * u * p0.y + 2 * u * s * P.y + s * s * p1.y));
    }
  }
  return out;
}
function shapeFrom(pts, holes, R) {
  let v = fillet(pts, R);
  if (THREE.ShapeUtils.isClockWise(v)) v = v.reverse();
  const sh = new THREE.Shape(v);
  for (const h of holes || []) {
    let hv = fillet(h, R * 0.8);
    if (!THREE.ShapeUtils.isClockWise(hv)) hv = hv.reverse();
    sh.holes.push(new THREE.Path(hv));
  }
  return sh;
}
/** chamfered lathe profile [[r, t]...] around +Y */
function latheGeo(profile, seg) {
  const g = new THREE.LatheGeometry(profile.map(([r, t]) => new THREE.Vector2(Math.max(r, 0.00001), t)), seg);
  return g;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1);
function basis(x, y, z, pos) { return new THREE.Matrix4().makeBasis(x, y, z).setPosition(pos); }

class Builder {
  constructor(M, wear = 0.5) { this.M = M; this.parts = {}; this.wear = wear; this.handle = 0; }
  /**
   * add a geometry: edge kind decides how the aWear edge factor comes out of the local normals
   * ('box' corners of rounded boxes, 'z' extrusions along local Z, 'y' lathes around Y, 'none').
   */
  _add(part, mat, g, kind, m4, o = {}) {
    if (g.index) g = g.toNonIndexed();
    const n = g.attributes.normal, cnt = n.count, w = new Float32Array(cnt * 3);
    const wearAmt = o.wear ?? (mat === 'glove' || mat === 'palm' || mat === 'sleeve' || mat === 'knuckle' || mat === 'nylon' ? 0 : this.wear);
    for (let i = 0; i < cnt; i++) {
      const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
      let e = 0;
      if (kind === 'box') e = 1 - Math.max(x, y, z);
      else if (kind === 'z') e = 1 - Math.max(z, Math.hypot(x, y));
      else if (kind === 'y') e = 1 - Math.max(y, Math.hypot(x, z));
      else if (kind === 'x') e = 1 - Math.max(x, Math.hypot(y, z));
      w[i * 3] = Math.min(1, e * 3.4 * (o.edge ?? 1)); w[i * 3 + 1] = wearAmt; w[i * 3 + 2] = o.handle ?? this.handle;
    }
    g.setAttribute('aWear', new THREE.BufferAttribute(w, 3));
    if (m4) g.applyMatrix4(m4);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'aWear') g.deleteAttribute(k);
    const key = part + '|' + mat;
    ((this.parts[key] ||= { part, mat, geos: [] }).geos).push(g);
    return this;
  }
  _xf(x, y, z, o) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e);
    return new THREE.Matrix4().compose(V(x, y, z), _q, _s);
  }
  /** rounded box (all edges bevelled unless o.sharp) */
  box(mat, w, h, d, x, y, z, o = {}) {
    const r = o.sharp ? 0 : Math.min(o.round ?? 0.0012, w / 2.05, h / 2.05, d / 2.05);
    const g = r > 0.0001 ? new RoundedBoxGeometry(w, h, d, o.rseg || 2, r) : new THREE.BoxGeometry(w, h, d);
    return this._add(o.part || 'body', mat, g, 'box', o.m4 || this._xf(x, y, z, o), o);
  }
  /** chamfered cylinder along Z (or Y with o.vertical) */
  cyl(mat, r, len, x, y, z, o = {}) {
    const r2 = o.r2 ?? r, c = Math.min(o.ch ?? 0.0012, r * 0.3, r2 * 0.3, len * 0.3), h = len / 2;
    const prof = o.open ? [[r, -h], [r2, h]] : [[0, -h], [r - c, -h], [r, -h + c], [r2, h - c], [r2 - c, h], [0, h]];
    const g = latheGeo(prof, o.seg || 24);
    if (!o.vertical) g.rotateX(-Math.PI / 2);   // lathe +Y -> -Z (r2 end toward the muzzle)
    return this._add(o.part || 'body', mat, g, o.vertical ? 'y' : 'z', o.m4 || this._xf(x, y, z, o), o);
  }
  /** lathe along Z: profile [[r, z]...], z toward -Z is forward */
  lathe(mat, profile, x, y, z, o = {}) {
    const g = latheGeo(profile.map(([r, t]) => [r, -t]), o.seg || 32);
    g.rotateX(-Math.PI / 2);
    if (o.phase) g.rotateZ(o.phase);
    return this._add(o.part || 'body', mat, g, 'z', o.m4 || this._xf(x, y, z, o), o);
  }
  /**
   * side profile [[z, y, r?]...] extruded across X with a rounded bevel; o.holes, o.bev, o.R (fillet)
   * o.axis 'z': front profile [[x, y]...] extruded along Z instead.
   */
  prof(mat, pts, width, x = 0, y = 0, z = 0, o = {}) {
    const bev = Math.min(o.bev ?? 0.0016, width * 0.3);
    const sh = shapeFrom(pts, o.holes, o.R ?? 0.0025);
    let g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(width - 2 * bev, 0.0002), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: o.bseg || 3, curveSegments: 6 });
    g.translate(0, 0, -(width - 2 * bev) / 2);
    g = toCreasedNormals(g, o.crease ?? 0.7);
    if (o.axis !== 'z') g.rotateY(-Math.PI / 2);   // shape (u,v) = (z,y), extrusion -> X
    return this._add(o.part || 'body', mat, g, o.axis === 'z' ? 'z' : 'x', o.m4 || this._xf(x, y, z, o), o);
  }
  sphere(mat, r, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, o.seg || 14, o.seg2 || 10); g.scale(o.sx || 1, o.sy || 1, o.sz || 1); return this._add(o.part || 'body', mat, g, 'none', o.m4 || this._xf(x, y, z, o), o); }
  torus(mat, R, r, x, y, z, o = {}) { const g = new THREE.TorusGeometry(R, r, 8, o.seg || 28, o.arc || Math.PI * 2); return this._add(o.part || 'body', mat, g, 'none', o.m4 || this._xf(x, y, z, o), o); }
  capsule(mat, r, len, x, y, z, o = {}) { const g = new THREE.CapsuleGeometry(r, len, 4, 12); return this._add(o.part || 'body', mat, g, 'none', o.m4 || this._xf(x, y, z, o), o); }
  /** tapered rounded segment between two points */
  seg(mat, a, b, r0, r1, o = {}) {
    const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, o.seg || 14, 1, true).translate(0, len / 2, 0);
    const m4 = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()), _s);
    this._add(o.part || 'body', mat, g, 'none', m4, o);
    if (o.capA !== false) this.sphere(mat, r0, a.x, a.y, a.z, { ...o, seg: 12, seg2: 8, m4: null, sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0 });
    if (o.capB !== false) this.sphere(mat, r1, b.x, b.y, b.z, { ...o, seg: 12, seg2: 8, m4: null, sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0 });
    return this;
  }
  /** ellipsoid with semi-axes (rx, ry, rz) along the frame X, Y, Z */
  ellipsoid(mat, c, X, Y, Z, rx, ry, rz, o = {}) {
    const g = new THREE.SphereGeometry(1, o.seg || 18, o.seg2 || 12); g.scale(rx, ry, rz);
    return this._add(o.part || 'body', mat, g, 'none', basis(X, Y, Z, c), o);
  }
  /** rounded box in an arbitrary frame: columns X,Y,Z unit vectors, centre pos */
  boxB(mat, w, h, d, X, Y, Z, pos, o = {}) { return this.box(mat, w, h, d, 0, 0, 0, { ...o, m4: basis(X, Y, Z, pos) }); }

  build(pivots = {}) {
    const root = new THREE.Group(); const groups = { body: root };
    for (const { part, mat, geos } of Object.values(this.parts)) {
      let g = groups[part];
      if (!g) { g = groups[part] = new THREE.Group(); g.name = part; const pv = pivots[part]; if (pv) g.position.copy(pv); root.add(g); }
      for (const x of geos) boxUV(x, mat === 'wood' ? 9 : 14);
      const geo = mergeGeometries(geos, false);
      if (pivots[part]) geo.translate(-pivots[part].x, -pivots[part].y, -pivots[part].z);
      const m = new THREE.Mesh(geo, this.M[mat]);
      m.layers.set(1); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
      g.add(m);
    }
    return groups;
  }
}
/** box-projected UVs from model-space position so texel density is the same on every part */
function boxUV(g, k) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * k; uv[i * 2 + 1] = v * k;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ------------------------------------------------------------------ hands
// Tactical gloves: synthetic leather palm, nylon back with a moulded knuckle guard, padded
// finger segments with visible joints, velcro wrist strap, sleeve with a cuff.
const FINGER = [ // [proximal, middle, distal] lengths and base radius, index..little
  { l: [0.042, 0.026, 0.021], r: 0.0098 },
  { l: [0.046, 0.029, 0.022], r: 0.0102 },
  { l: [0.043, 0.027, 0.021], r: 0.0097 },
  { l: [0.034, 0.021, 0.019], r: 0.0088 },
];
function fingerChain(b, pts, r, part) {
  for (let i = 0; i < pts.length - 1; i++) {
    const r0 = r * (1 - i * 0.07), r1 = r * (1 - (i + 1) * 0.07);
    b.seg(i === pts.length - 2 ? 'palm' : 'glove', pts[i], pts[i + 1], r0, r1 * (i === pts.length - 2 ? 0.92 : 1), { part });
    // seam ridge at each joint (padded segments)
    if (i > 0) b.sphere('glove', r0 * 1.06, pts[i].x, pts[i].y, pts[i].z, { part, sy: 0.85 });
  }
}
/**
 * Hand wrapped around a grip.
 * g: { C: axis point (where the index finger sits), A: axis direction (index -> little finger),
 *      P: palm side (unit, perpendicular to A), Q: direction the fingers curl toward from the knuckles,
 *      a, b: grip half-size along P and Q, th0: knuckle angle (rad from P toward Q),
 *      spread: spacing along A, curl: extra squeeze, index: custom index points | null,
 *      thumb: [points], wrist: forearm direction, elbow: point, part }
 */
function gripHand(b, g) {
  const part = g.part || 'body', A = g.A.clone().normalize();
  const P = g.P.clone().addScaledVector(A, -g.P.dot(A)).normalize();
  const Q = g.Q.clone().addScaledVector(A, -g.Q.dot(A)).addScaledVector(P, -g.Q.dot(P)).normalize();
  const at = (s, t, rr) => g.C.clone().addScaledVector(A, s).addScaledVector(P, Math.cos(t) * (g.a + rr)).addScaledVector(Q, Math.sin(t) * (g.b + rr));
  const tan = (t) => P.clone().multiplyScalar(-Math.sin(t) * g.a).addScaledVector(Q, Math.cos(t) * g.b).normalize();
  const spread = g.spread ?? 0.0215;
  const knuckles = [];
  for (let f = 0; f < 4; f++) {
    const F = FINGER[f], s = (g.s0 ?? 0) + f * spread, rr = F.r;
    const th0 = g.th0 ?? 0.9;
    const pts = [at(s, th0, rr)];
    knuckles.push(pts[0]);
    if (f === 0 && g.index) { fingerChain(b, [pts[0], ...g.index], F.r, part); continue; }
    let t = th0;
    for (let j = 0; j < 3; j++) {
      // walk along the ellipse until the chord equals the phalanx length
      const prev = pts[pts.length - 1]; let q = prev;
      const want = F.l[j] * (f === 3 ? 1 : 1) * (g.len ?? 1);
      while (q.distanceTo(prev) < want && t < th0 + 4.5) { t += 0.02; q = at(s + (j * 0.002) * (f - 1.5), t, rr * (1 - j * 0.12) + (g.curl ?? 0)); }
      pts.push(q);
    }
    fingerChain(b, pts, F.r, part);
  }
  // palm: one flattened ellipsoid per metacarpal from knuckle to wrist (they fuse into a soft
  // padded back of the hand with natural knuckle bumps), thenar/hypothenar pads, knuckle guard
  const th0 = g.th0 ?? 0.9;
  const K = knuckles[0].clone().add(knuckles[3]).multiplyScalar(0.5);
  const T = tan(th0), N = P.clone().multiplyScalar(Math.cos(th0) * g.b).addScaledVector(Q, Math.sin(th0) * g.a).normalize();
  const back = T.clone().multiplyScalar(-1);
  const W = K.clone().addScaledVector(back, g.palmLen ?? 0.078).addScaledVector(N, 0.003);
  for (let f = 0; f < 4; f++) {
    const Kf = knuckles[f], Wf = W.clone().addScaledVector(A, (f - 1.5) * 0.0065);
    const Y = Wf.clone().sub(Kf), L = Y.length(); Y.normalize();
    const Zf = N.clone().addScaledVector(Y, -N.dot(Y)).normalize(), Xf = new THREE.Vector3().crossVectors(Y, Zf);
    const c = Kf.clone().lerp(Wf, 0.5).addScaledVector(Zf, -0.001);
    b.ellipsoid('glove', c, Xf, Y, Zf, FINGER[f].r * 1.3, L / 2 + 0.006, 0.0128, { part });
    b.sphere('glove', FINGER[f].r * 1.12, Kf.x, Kf.y, Kf.z, { part });   // knuckle joint
  }
  const Z = new THREE.Vector3().crossVectors(A, N).normalize();   // right-handed frame (A, N, Z)
  const span = knuckles[0].distanceTo(knuckles[3]);
  // moulded knuckle guard: a ridge over the knuckles and a plate behind it
  b.boxB('knuckle', span + 0.012, 0.0065, 0.016, A, N, Z, K.clone().addScaledVector(back, 0.004).addScaledVector(N, 0.0135), { part, round: 0.003, rseg: 3 });
  b.boxB('knuckle', span - 0.006, 0.005, 0.026, A, N, Z, K.clone().addScaledVector(back, 0.033).addScaledVector(N, 0.0135), { part, round: 0.0024, rseg: 3 });
  for (let f = 0; f < 4; f++) { // padded finger backs on the proximal phalanges
    const Kf = knuckles[f]; b.sphere('knuckle', FINGER[f].r * 0.85, Kf.x, Kf.y, Kf.z, { part, sx: 1, sy: 1, sz: 1, m4: basis(A, N, Z, Kf.clone().addScaledVector(N, 0.006)) });
  }
  // heel of the hand / pads on the palm side
  const palmC = K.clone().lerp(W, 0.55);
  b.ellipsoid('palm', palmC.clone().addScaledVector(A, span * 0.35).addScaledVector(N, -0.006), A, back, N, 0.017, 0.03, 0.011, { part });
  // thumb
  if (g.thumb) {
    const base = palmC.clone().addScaledVector(A, -span * 0.62).addScaledVector(back, 0.012).addScaledVector(N, -0.004);
    const t0 = g.thumb[0], Yt = t0.clone().sub(base).normalize();
    const Zt = N.clone().addScaledVector(Yt, -N.dot(Yt)).normalize(), Xt = new THREE.Vector3().crossVectors(Yt, Zt);
    b.ellipsoid('glove', base.clone().lerp(t0, 0.35), Xt, Yt, Zt, 0.016, base.distanceTo(t0) * 0.5 + 0.008, 0.013, { part });   // thenar
    fingerChain(b, [base.clone().lerp(t0, 0.55), ...g.thumb], 0.0112, part);
  }
  // wrist + forearm
  const wrist = W.clone();
  const elbow = g.elbow;
  const fd = elbow.clone().sub(wrist).normalize();
  { const Y = fd, Zw = N.clone().addScaledVector(Y, -N.dot(Y)).normalize(), Xw = new THREE.Vector3().crossVectors(Y, Zw);
    b.ellipsoid('glove', wrist.clone().addScaledVector(fd, -0.004), Xw, Y, Zw, 0.031, 0.02, 0.022, { part }); }
  const cuffA = wrist.clone().addScaledVector(fd, 0.01), cuffB = wrist.clone().addScaledVector(fd, 0.055);
  b.seg('glove', cuffA, cuffB, 0.031, 0.034, { part, capB: false });
  b.seg('nylon', wrist.clone().addScaledVector(fd, 0.022), wrist.clone().addScaledVector(fd, 0.04), 0.0335, 0.0345, { part, capA: false, capB: false });
  b.seg('sleeve', wrist.clone().addScaledVector(fd, 0.045), elbow, 0.041, 0.058, { part });
  // rolled cuff and loose cloth folds bunching toward the wrist
  const Zs = N.clone().addScaledVector(fd, -N.dot(fd)).normalize(), Xs = new THREE.Vector3().crossVectors(fd, Zs);
  b.ellipsoid('sleeve', wrist.clone().addScaledVector(fd, 0.058), Xs, fd, Zs, 0.046, 0.016, 0.045, { part });
  const fl = elbow.distanceTo(wrist);
  for (let i = 0; i < 5; i++) {
    const k = 0.13 + i * 0.13 + (i % 2) * 0.03, r = 0.041 + (0.058 - 0.041) * k;
    const c = wrist.clone().lerp(elbow, k).addScaledVector(Xs, (i % 2 ? 1 : -1) * 0.004);
    const tilt = Xs.clone().multiplyScalar(i % 2 ? 0.25 : -0.3).add(fd).normalize();
    const Zf = Zs.clone().addScaledVector(tilt, -Zs.dot(tilt)).normalize(), Xf = new THREE.Vector3().crossVectors(tilt, Zf);
    b.ellipsoid('sleeve', c, Xf, tilt, Zf, r * 1.022, fl * 0.06, r * 1.018, { part });
  }
}

// common bits ---------------------------------------------------------------
function slingSwivel(b, x, y, z, o = {}) {
  // QD cup with a steel loop: side-mounted (o.side = -1 left / 1 right) or a stud underneath
  if (o.side) {
    b.cyl('steel', 0.0055, 0.006, x, y, z, { ry: Math.PI / 2, ch: 0.001 });
    b.torus('steel', 0.0085, 0.0016, x + o.side * 0.006, y - 0.007, z, { rz: o.side * 0.5 });
  } else {
    b.cyl('steel', 0.0035, 0.008, x, y, z, { vertical: true, ch: 0.0008 });
    b.torus('steel', 0.0085, 0.0016, x, y - 0.012, z, { ry: Math.PI / 2 });
  }
}
function screw(b, x, y, z, o = {}) {
  b.cyl('steel', o.r || 0.0022, 0.0012, x, y, z, { ...o, ch: 0.0004, seg: 12 });
}
function pin(b, x, y, z, w) { b.cyl('steel', 0.0022, w, x, y, z, { ry: Math.PI / 2, ch: 0.0005, seg: 12 }); }

// --------------------------------------------------------------------- pistol
function pistol(M) {
  const file = modelFile('pistol'), pivots = { slide: V(0, 0.047, -0.075), mag: V(0, -0.06, 0.02), lhand: V(-0.01, -0.035, -0.005) };
  const rig = { sight: V(0, 0.0728, 0), muzzle: V(0, 0.047, -0.18), eject: V(0.02, 0.055, -0.07), hip: V(0.12, -0.13, -0.31), adsZ: -0.28, magDrop: V(0, -0.2, 0.04) };
  if (file) return { groups: buildModel(file, M, pivots), ...rig };
  const b = new Builder(M, 0.65);
  // slide: rear z=0.022, front z=-0.172, y 0.030..0.064 (top), width 0.030
  b.prof('gunmetal', [[0.022, 0.031, 0.001], [0.022, 0.058, 0.004], [0.014, 0.064, 0.003], [-0.164, 0.064, 0.004], [-0.172, 0.056, 0.004], [-0.172, 0.031, 0.001]], 0.03, 0, 0, 0, { part: 'slide', bev: 0.0035 });
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) b.box('cavity', 0.0011, 0.024, 0.0016, sx * 0.0151, 0.046, 0.013 - i * 0.0042, { part: 'slide', rx: -0.32, sharp: true });
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) b.box('cavity', 0.0011, 0.018, 0.0016, sx * 0.0151, 0.047, -0.134 - i * 0.0042, { part: 'slide', rx: -0.32, sharp: true });
  // ejection port on top-right with the barrel hood inside it, extractor claw
  b.box('cavity', 0.018, 0.012, 0.037, 0.004, 0.0585, -0.069, { part: 'slide', sharp: true });
  b.box('steel', 0.0165, 0.0115, 0.028, 0.0035, 0.0588, -0.0735, { part: 'slide', round: 0.0012 });
  b.box('steel', 0.002, 0.004, 0.02, 0.0156, 0.05, -0.052, { part: 'slide', round: 0.0006 });
  // three-dot iron sights: slide top is y=0.064, all sight tops at y=0.073 (sight line)
  b.box('gunmetal', 0.0032, 0.009, 0.006, 0, 0.0685, -0.158, { part: 'slide', sharp: true });  // front post
  b.box('tritium', 0.0018, 0.0018, 0.001, 0, 0.0703, -0.1548, { part: 'slide', sharp: true });
  b.box('gunmetal', 0.022, 0.003, 0.009, 0, 0.0655, 0.012, { part: 'slide', round: 0.0008 });     // rear dovetail base
  for (const sx of [-1, 1]) {
    b.box('gunmetal', 0.0075, 0.009, 0.008, sx * 0.0061, 0.0685, 0.012, { part: 'slide', sharp: true }); // rear posts, 4.7mm notch
    b.box('tritium', 0.0018, 0.0018, 0.001, sx * 0.0061, 0.0703, 0.0165, { part: 'slide', sharp: true });
  }
  // barrel crown with a dark bore, guide rod below
  b.cyl('steel', 0.0066, 0.008, 0, 0.047, -0.1735, { part: 'slide', ch: 0.0012 });
  b.cyl('cavity', 0.0046, 0.0012, 0, 0.047, -0.1777, { part: 'slide', ch: 0 });
  b.cyl('steel', 0.0035, 0.006, 0, 0.022, -0.1695, { ch: 0.0008 });
  // frame: dust cover with rail, trigger guard (real opening), raked grip with finger grooves and beavertail
  const frame = [[0.026, 0.0305, 0.002], [-0.166, 0.0305, 0.002], [-0.168, 0.012, 0.004], [-0.062, 0.010, 0.003], [-0.066, -0.012, 0.006], [-0.059, -0.021, 0.004],
    [-0.01, -0.021, 0.004], [-0.003, -0.027, 0.003], [0.002, -0.039, 0.004], [-0.0005, -0.05, 0.004], [0.008, -0.06, 0.004], [0.006, -0.07, 0.004], [0.015, -0.081, 0.004],
    [0.021, -0.097, 0.003], [0.074, -0.097, 0.004], [0.068, -0.084, 0.006], [0.047, -0.03, 0.008], [0.04, -0.004, 0.006], [0.052, 0.014, 0.006], [0.047, 0.025, 0.004], [0.03, 0.0305, 0.002]];
  const guardHole = [[-0.057, 0.004], [-0.058, -0.011, 0.005], [-0.052, -0.0155, 0.003], [-0.009, -0.0155, 0.004], [-0.004, 0.004, 0.002]];
  b.prof('polymer', frame, 0.029, 0, 0, 0, { holes: [guardHole], bev: 0.0045, R: 0.003 });
  // stippled grip panels and mag well flare
  b.prof('grip', [[0.006, -0.03], [0.017, -0.088], [0.064, -0.088], [0.046, -0.026], [0.04, -0.01]], 0.0312, 0, 0, 0, { bev: 0.003, R: 0.006 });
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) b.box('cavity', 0.0008, 0.005, 0.022, sx * 0.0146, 0.0105, -0.085 - i * 0.022, { sharp: true }); // rail slots
  b.box('polymer', 0.004, 0.006, 0.01, -0.0158, 0.0255, -0.04, { round: 0.0012 });   // slide stop
  b.box('polymer', 0.0035, 0.005, 0.014, -0.0158, 0.022, -0.065, { round: 0.0012 }); // takedown
  pin(b, 0, 0.018, -0.008, 0.0298); pin(b, 0, 0.003, -0.068, 0.0298);
  b.box('polymer', 0.004, 0.009, 0.009, -0.0156, -0.006, 0.002, { round: 0.0015 }); // mag release
  // trigger with safety blade
  b.prof('polymer', [[-0.026, 0.006], [-0.03, -0.004, 0.003], [-0.027, -0.012, 0.002], [-0.022, -0.011], [-0.024, -0.003, 0.003], [-0.021, 0.006]], 0.007, 0, 0, 0, { bev: 0.0015, R: 0.0015 });
  b.box('steel', 0.0018, 0.008, 0.002, 0, -0.004, -0.0285, { rx: 0.25, round: 0.0005 });
  // magazine baseplate (moves with the mag)
  b.prof('polymer', [[0.018, -0.096], [0.024, -0.106, 0.003], [0.074, -0.106, 0.003], [0.074, -0.096]], 0.032, 0, 0, 0, { part: 'mag', bev: 0.0035 });
  b.box('steel', 0.024, 0.003, 0.03, 0, -0.0945, 0.046, { part: 'mag', round: 0.001 });
  // hands: right hand around the grip, finger on the trigger; left hand cups it
  const A = V(0, -0.96, 0.27).normalize();
  b.handle = 0.8;
  gripHand(b, { C: V(0, -0.024, 0.013), A, P: V(1, 0, 0.35), Q: V(0, 0, -1), a: 0.016, b: 0.022, th0: 0.55, s0: 0.0, spread: 0.0185,
    index: [V(0.016, -0.012, -0.016), V(0.007, -0.008, -0.032), V(0.0, -0.012, -0.034)],
    thumb: [V(-0.017, 0.012, -0.006), V(-0.02, 0.014, -0.034), V(-0.019, 0.014, -0.055)], elbow: V(0.2, -0.33, 0.48) });
  b.handle = 0;
  gripHand(b, { C: V(0, -0.04, 0.014), A, P: V(-1, 0, 0.2), Q: V(0, 0, -1), a: 0.03, b: 0.035, th0: 0.55, s0: 0.0, spread: 0.0175, part: 'lhand', curl: -0.002,
    thumb: [V(-0.026, 0.009, -0.03), V(-0.023, 0.012, -0.056), V(-0.021, 0.012, -0.075)], elbow: V(-0.26, -0.34, 0.45) });
  return { groups: b.build(pivots), ...rig };
}

// --------------------------------------------------------------------- SMG
function smg(M) {
  const file = modelFile('smg'), pivots = { mag: V(0, 0, -0.13), lhand: V(0, 0, -0.27) };
  const rig = { sight: V(0, 0.0918, 0), muzzle: V(0, 0.042, -0.48), eject: V(0.03, 0.05, -0.08), hip: V(0.13, -0.15, -0.33), adsZ: -0.24, magDrop: V(0, -0.25, 0.02) };
  if (file) return { groups: buildModel(file, M, pivots), ...rig };
  const b = new Builder(M, 0.5);
  // stamped receiver, rounded top, y 0.0..0.07, z 0.05..-0.23
  b.prof('gunmetal', [[0.05, 0.004, 0.002], [0.05, 0.062, 0.008], [0.04, 0.07, 0.006], [-0.226, 0.07, 0.006], [-0.232, 0.06, 0.004], [-0.232, 0.004, 0.002]], 0.046, 0, 0, 0, { bev: 0.009, bseg: 4 });
  // reinforcement ribs pressed into the sides
  for (const sx of [-1, 1]) b.prof('gunmetal', [[0.03, 0.042], [0.03, 0.05], [-0.2, 0.05], [-0.2, 0.042]], 0.003, sx * 0.0225, 0, 0, { bev: 0.0012, R: 0.003 });
  // cocking tube and handle (left, forward), ejection port right
  b.cyl('gunmetal', 0.0085, 0.2, -0.004, 0.058, -0.26);
  b.box('cavity', 0.004, 0.004, 0.1, -0.017, 0.058, -0.2, { sharp: true });
  b.box('steel', 0.022, 0.009, 0.01, -0.024, 0.058, -0.2, { round: 0.003 }); b.cyl('polymer', 0.0055, 0.014, -0.036, 0.058, -0.2, { ry: Math.PI / 2 });
  b.box('cavity', 0.0012, 0.017, 0.04, 0.0232, 0.04, -0.075, { sharp: true });
  b.box('steel', 0.0014, 0.012, 0.03, 0.0236, 0.04, -0.078, { round: 0.0005 });
  // handguard with grip ribs, barrel shroud, muzzle with bore
  b.prof('polymer', [[-0.2, 0.002, 0.003], [-0.2, 0.036, 0.004], [-0.36, 0.036, 0.006], [-0.37, 0.026, 0.006], [-0.37, 0.002, 0.004], [-0.36, -0.006, 0.006], [-0.21, -0.006, 0.006]], 0.054, 0, 0, 0, { bev: 0.012, bseg: 4 });
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) b.box('cavity', 0.001, 0.016, 0.0035, sx * 0.0272, 0.016, -0.235 - i * 0.022, { sharp: true });
  b.cyl('gunmetal', 0.0135, 0.07, 0, 0.042, -0.405, { r2: 0.012 });
  b.lathe('steel', [[0, -0.44], [0.0085, -0.44], [0.0095, -0.445], [0.0095, -0.47], [0.0075, -0.475], [0, -0.475]], 0, 0.042, 0);
  b.cyl('cavity', 0.0045, 0.001, 0, 0.042, -0.4755, { ch: 0 });
  // top rail with real slots
  b.box('gunmetal', 0.022, 0.006, 0.24, 0, 0.073, -0.12, { round: 0.0015 });
  for (let i = 0; i < 10; i++) b.box('gunmetal', 0.024, 0.004, 0.006, 0, 0.078, -0.01 - i * 0.022, { round: 0.0008 });
  // irons: rear notch between protective wings, hooded front post; tops at y=0.092
  b.box('gunmetal', 0.03, 0.004, 0.014, 0, 0.078, 0.005, { round: 0.0008 });
  for (const sx of [-1, 1]) {
    b.box('gunmetal', 0.007, 0.012, 0.01, sx * 0.0058, 0.086, 0.005, { sharp: true });   // notch posts
    b.box('gunmetal', 0.004, 0.019, 0.012, sx * 0.0135, 0.0865, 0.005, { round: 0.0015 }); // wings
    b.box('gunmetal', 0.003, 0.018, 0.01, sx * 0.0095, 0.085, -0.215, { round: 0.0008 });  // front hood ears
  }
  b.box('gunmetal', 0.022, 0.004, 0.014, 0, 0.078, -0.215, { round: 0.0008 });
  b.box('gunmetal', 0.0035, 0.012, 0.006, 0, 0.086, -0.215, { sharp: true });            // front post
  b.box('tritium', 0.002, 0.002, 0.001, 0, 0.0895, -0.2118, { sharp: true });
  // trigger group: housing with guard opening, grip, selector
  b.prof('polymer', [[0.05, 0.004], [-0.07, 0.004], [-0.074, -0.004, 0.004], [-0.07, -0.026, 0.006], [-0.012, -0.03, 0.004], [-0.004, -0.04, 0.004], [0.002, -0.06, 0.004], [0.01, -0.08, 0.004], [0.014, -0.092, 0.004],
    [0.054, -0.094, 0.004], [0.05, -0.07, 0.008], [0.04, -0.03, 0.008], [0.05, -0.005, 0.004]], 0.03, 0, 0, 0, { holes: [[[-0.062, -0.004], [-0.062, -0.019, 0.006], [-0.012, -0.022, 0.004], [-0.008, -0.004]]], bev: 0.0045 });
  b.prof('grip', [[0.005, -0.04], [0.016, -0.086], [0.048, -0.086], [0.038, -0.035]], 0.0312, 0, 0, 0, { bev: 0.003, R: 0.006 });
  b.prof('steel', [[-0.028, -0.002], [-0.032, -0.012, 0.003], [-0.029, -0.019, 0.002], [-0.024, -0.018], [-0.026, -0.01, 0.003], [-0.023, -0.002]], 0.006, 0, 0, 0, { bev: 0.0012, R: 0.0015 });
  b.cyl('steel', 0.006, 0.003, -0.0165, -0.01, 0.025, { ry: Math.PI / 2 }); b.box('steel', 0.002, 0.014, 0.004, -0.0182, -0.006, 0.027, { rx: 0.5, round: 0.0008 });
  pin(b, 0, -0.004, 0.035, 0.032); pin(b, 0, -0.004, -0.06, 0.032);
  // straight 30-round magazine with ribs and a baseplate
  b.prof('polymer', [[-0.115, 0.004], [-0.145, 0.004], [-0.15, -0.165, 0.006], [-0.116, -0.168, 0.006]], 0.024, 0, 0, 0, { part: 'mag', bev: 0.004 });
  for (let i = 0; i < 5; i++) b.box('polymer', 0.025, 0.003, 0.03, 0, -0.03 - i * 0.025, -0.131 - i * 0.0008, { part: 'mag', round: 0.001 });
  b.prof('polymer', [[-0.11, -0.163], [-0.155, -0.163], [-0.157, -0.176, 0.003], [-0.108, -0.176, 0.003]], 0.03, 0, 0, 0, { part: 'mag', bev: 0.003 });
  b.box('cavity', 0.032, 0.006, 0.038, 0, 0.006, -0.13, { sharp: true });     // mag well opening
  // folding wire stock with a rubber butt and sling loop
  for (const sx of [-1, 1]) { b.cyl('gunmetal', 0.004, 0.2, sx * 0.018, 0.04, 0.1, { seg: 12 }); b.box('gunmetal', 0.008, 0.016, 0.012, sx * 0.018, 0.04, 0.003, { round: 0.003 }); }
  b.box('gunmetal', 0.046, 0.008, 0.008, 0, 0.04, 0.198, { round: 0.003 });
  b.prof('rubber', [[0.19, 0.05], [0.19, -0.05, 0.01], [0.212, -0.05, 0.006], [0.212, 0.05, 0.008]], 0.045, 0, 0, 0, { bev: 0.006 });
  for (let i = 0; i < 6; i++) b.box('cavity', 0.04, 0.0015, 0.001, 0, -0.035 + i * 0.015, 0.2125, { sharp: true });
  b.torus('steel', 0.008, 0.0016, 0.024, 0.0, 0.18, { ry: Math.PI / 2 });
  b.handle = 0.8;
  gripHand(b, { C: V(0, -0.036, 0.011), A: V(0, -0.97, 0.24), P: V(1, 0, 0.35), Q: V(0, 0, -1), a: 0.016, b: 0.021, th0: 0.55, spread: 0.0185,
    index: [V(0.016, -0.02, -0.016), V(0.008, -0.012, -0.034), V(0.0, -0.016, -0.036)],
    thumb: [V(-0.018, 0.002, -0.008), V(-0.021, 0.008, -0.035), V(-0.02, 0.012, -0.056)], elbow: V(0.2, -0.33, 0.5) });
  gripHand(b, { C: V(0, 0.015, -0.31), A: V(0, 0, 1), P: V(0, -1, 0), Q: V(1, 0, 0), a: 0.024, b: 0.027, th0: 0.15, spread: 0.0205, part: 'lhand',
    thumb: [V(-0.03, 0.022, -0.322), V(-0.029, 0.03, -0.342), V(-0.027, 0.034, -0.36)], elbow: V(-0.2, -0.3, 0.2) });
  b.handle = 0;
  return { groups: b.build(pivots), ...rig };
}

// --------------------------------------------------------------------- rifle
function rifle(M) {
  const file = modelFile('rifle'), pivots = { mag: V(0, 0, -0.11), lhand: V(0, 0.02, -0.38) };
  const rig = { sight: V(0, 0.13, 0), muzzle: V(0, 0.058, -0.72), eject: V(0.03, 0.06, -0.06), hip: V(0.13, -0.16, -0.34), adsZ: -0.115, magDrop: V(0, -0.26, 0.05) };
  if (file) return { groups: buildModel(file, M, pivots), ...rig };
  const b = new Builder(M, 0.42);
  // lower receiver: buffer area, trigger guard (open), flared mag well
  b.prof('parkerized', [[0.06, 0.036, 0.002], [-0.168, 0.036, 0.002], [-0.168, 0.004, 0.004], [-0.158, -0.024, 0.005], [-0.074, -0.024, 0.005], [-0.07, -0.006, 0.004], [-0.064, -0.006, 0.002],
    [-0.062, -0.027, 0.006], [-0.054, -0.034, 0.005], [-0.002, -0.034, 0.005], [0.006, -0.016, 0.004], [0.034, -0.012, 0.004], [0.06, 0.008, 0.006]], 0.044, 0, 0, 0,
  { holes: [[[-0.058, -0.012], [-0.056, -0.027, 0.004], [-0.006, -0.028, 0.004], [-0.002, -0.012]]], bev: 0.003 });
  b.box('cavity', 0.032, 0.004, 0.064, 0, -0.025, -0.115, { sharp: true });   // mag well mouth
  // upper receiver with ejection port (open dust cover), brass deflector, forward assist
  b.prof('parkerized', [[0.07, 0.036, 0.001], [0.07, 0.078, 0.004], [0.06, 0.086, 0.003], [-0.232, 0.086, 0.002], [-0.232, 0.036, 0.002]], 0.05, 0, 0, 0, { bev: 0.0045 });
  b.box('cavity', 0.0014, 0.02, 0.07, 0.0252, 0.06, -0.06, { sharp: true });
  b.box('steel', 0.0018, 0.013, 0.05, 0.0254, 0.061, -0.054, { round: 0.0008 });             // bolt carrier
  b.box('blued', 0.0012, 0.005, 0.012, 0.0258, 0.061, -0.087, { round: 0.0004 });            // bolt face lugs
  b.prof('parkerized', [[-0.026, 0.0], [-0.092, 0.0], [-0.092, 0.003], [-0.026, 0.003]], 0.0015, 0.029, 0.047, 0, { rz: -1.25, bev: 0.0005, R: 0.001 }); // open dust cover
  b.prof('parkerized', [[0.028, 0.05], [0.004, 0.05], [-0.002, 0.068, 0.006], [0.028, 0.072, 0.005]], 0.008, 0.027, 0, 0, { bev: 0.003 });
  b.cyl('parkerized', 0.0075, 0.035, 0.024, 0.066, 0.042, { ry: 0.12 }); for (let i = 0; i < 5; i++) b.cyl('cavity', 0.0078, 0.0008, 0.0242, 0.066, 0.033 + i * 0.004, { ry: 0.12, ch: 0 });
  // left side controls: bolt catch, selector, mag release, pins
  b.prof('parkerized', [[-0.03, 0.008], [-0.05, 0.004, 0.003], [-0.052, 0.024, 0.003], [-0.036, 0.026, 0.004]], 0.003, -0.0235, 0, 0, { bev: 0.0012 });
  b.cyl('steel', 0.0065, 0.003, -0.0232, 0.016, 0.012, { ry: Math.PI / 2 }); b.box('steel', 0.003, 0.004, 0.022, -0.0255, 0.016, 0.004, { rx: 0.3, round: 0.0015 });
  pin(b, 0, 0.03, -0.145, 0.0465); pin(b, 0, 0.03, 0.04, 0.0465); pin(b, 0, 0.0, -0.035, 0.0465); pin(b, 0, 0.0, -0.005, 0.0465);
  b.box('steel', 0.004, 0.01, 0.01, 0.0235, 0.006, -0.06, { round: 0.003 });
  // charging handle (T at the rear of the upper)
  b.box('parkerized', 0.05, 0.008, 0.012, 0, 0.081, 0.075, { round: 0.003 }); b.box('parkerized', 0.012, 0.007, 0.02, 0, 0.081, 0.064, { round: 0.002 });
  // free-float octagonal handguard with M-LOK slots, QD sling cup
  b.lathe('polymer', [[0, -0.23], [0.029, -0.23], [0.0325, -0.234], [0.0325, -0.525], [0.029, -0.53], [0, -0.53]], 0, 0.058, 0, { seg: 8, phase: Math.PI / 8 });
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) {
    b.box('cavity', 0.0012, 0.008, 0.032, sx * 0.0301, 0.058, -0.27 - i * 0.05, { sharp: true });
    b.box('cavity', 0.0012, 0.008, 0.032, sx * 0.0215, 0.0365, -0.27 - i * 0.05, { rz: sx * Math.PI / 4, sharp: true });
  }
  slingSwivel(b, -0.032, 0.058, -0.25, { side: -1 });
  b.box('parkerized', 0.024, 0.008, 0.31, 0, 0.09, -0.38, { round: 0.002 });     // handguard top rail
  // top rail (receiver) with recoil lugs
  b.box('parkerized', 0.024, 0.008, 0.3, 0, 0.09, -0.08, { round: 0.002 });
  for (let i = 0; i < 22; i++) b.box('parkerized', 0.026, 0.005, 0.008, 0, 0.096, 0.04 - i * 0.025, { round: 0.0012 });
  // barrel, gas block, muzzle brake with ports and bore
  b.cyl('blued', 0.009, 0.15, 0, 0.058, -0.6, { seg: 20 });
  b.lathe('parkerized', [[0, -0.66], [0.0135, -0.66], [0.016, -0.663], [0.016, -0.712], [0.0135, -0.716], [0, -0.716]], 0, 0.058, 0, { seg: 10 });
  for (const a of [0, 1, 2]) for (const sx of [-1, 1]) b.box('cavity', 0.0012, 0.008, 0.007, sx * 0.0161, 0.058, -0.67 - a * 0.014, { sharp: true });
  b.box('cavity', 0.008, 0.0012, 0.012, 0, 0.0742, -0.69, { sharp: true });
  b.cyl('cavity', 0.0048, 0.001, 0, 0.058, -0.7165, { ch: 0 });
  // pistol grip
  b.prof('grip', [[0.008, -0.01, 0.003], [-0.002, -0.026, 0.004], [0.004, -0.045, 0.004], [0.002, -0.058, 0.004], [0.01, -0.07, 0.004], [0.016, -0.094, 0.004], [0.05, -0.096, 0.006],
    [0.054, -0.084, 0.006], [0.036, -0.03, 0.008], [0.034, -0.008, 0.004]], 0.031, 0, 0, 0, { bev: 0.006, bseg: 4 });
  b.prof('steel', [[-0.028, -0.008], [-0.032, -0.018, 0.003], [-0.029, -0.025, 0.002], [-0.024, -0.024], [-0.026, -0.016, 0.003], [-0.023, -0.008]], 0.006, 0, 0, 0, { bev: 0.0012, R: 0.0015 });
  // buffer tube, castle nut, collapsible stock with cheek line, rubber pad, QD cup + sling slot
  b.cyl('parkerized', 0.0155, 0.19, 0, 0.05, 0.155);
  b.lathe('parkerized', [[0, 0.07], [0.0185, 0.07], [0.0185, 0.06], [0, 0.06]], 0, 0.05, 0, { seg: 12 });
  b.prof('tan', [[0.115, 0.07, 0.006], [0.27, 0.074, 0.008], [0.285, 0.07, 0.004], [0.285, -0.02, 0.004], [0.27, -0.03, 0.006], [0.2, -0.004, 0.02], [0.135, 0.02, 0.012], [0.115, 0.03, 0.006]], 0.042, 0, 0, 0, { bev: 0.012, bseg: 5 });
  b.prof('tan', [[0.14, 0.071], [0.14, 0.081, 0.006], [0.25, 0.083, 0.008], [0.25, 0.071]], 0.03, 0, 0, 0, { bev: 0.007, bseg: 4 });   // cheek riser
  for (const sx of [-1, 1]) b.prof('tan', [[0.15, 0.05], [0.15, 0.062, 0.004], [0.24, 0.064, 0.004], [0.25, 0.02, 0.008], [0.2, 0.03, 0.004]], 0.003, sx * 0.0205, 0, 0, { bev: 0.0012 }); // side panel
  b.box('cavity', 0.046, 0.012, 0.03, 0, 0.0, 0.245, { rx: -0.35, sharp: true });
  b.prof('rubber', [[0.284, 0.073], [0.302, 0.073, 0.004], [0.302, -0.03, 0.004], [0.284, -0.022]], 0.046, 0, 0, 0, { bev: 0.005 });
  for (let i = 0; i < 7; i++) b.box('cavity', 0.04, 0.0015, 0.001, 0, -0.018 + i * 0.013, 0.3025, { sharp: true });
  slingSwivel(b, -0.0235, 0.045, 0.14, { side: -1 });
  b.cyl('steel', 0.004, 0.02, 0, 0.032, 0.17, { seg: 10 });  // adjustment lever
  // vertical foregrip with a ribbed body
  b.lathe('polymer', [[0, 0.0], [0.016, 0.0], [0.0165, -0.002], [0.0145, -0.06], [0.016, -0.064], [0.016, -0.07], [0, -0.07]], 0, 0.025, -0.38, { rx: -Math.PI / 2, seg: 20 });
  for (let i = 0; i < 5; i++) b.lathe('polymer', [[0.0152, -0.0], [0.0162, -0.002], [0.0152, -0.004]], 0, 0.002 - i * 0.011 - 0.01, -0.38, { rx: -Math.PI / 2, seg: 20 });
  // holographic sight: base with cross-bolt knob, battery tube, housing, hood and two window frames
  b.prof('polymer', [[-0.024, 0.094], [-0.024, 0.104, 0.002], [-0.1, 0.104, 0.002], [-0.104, 0.094]], 0.034, 0, 0, 0, { bev: 0.003 });
  b.cyl('steel', 0.006, 0.006, -0.022, 0.097, -0.055, { ry: Math.PI / 2 }); for (let i = 0; i < 10; i++) b.box('steel', 0.006, 0.0014, 0.0014, -0.022, 0.097 + Math.cos(i * 0.628) * 0.006, -0.055 + Math.sin(i * 0.628) * 0.006, { rx: i * 0.628, sharp: true });
  b.cyl('polymer', 0.0075, 0.03, 0.0, 0.1, -0.108, { ry: Math.PI / 2, ch: 0.002 });
  b.cyl('steel', 0.0068, 0.0035, 0.0165, 0.1, -0.108, { ry: Math.PI / 2, ch: 0.0008 });
  // open window frames front and rear (sight line y=0.13 passes through both openings)
  for (const z of [-0.095, -0.03]) {
    b.prof('polymer', [[-0.021, 0.105], [0.021, 0.105], [0.021, 0.151, 0.004], [-0.021, 0.151, 0.004]], 0.008, 0, 0, z, { axis: 'z',
      holes: [[[-0.016, 0.1095], [0.016, 0.1095], [0.016, 0.146], [-0.016, 0.146]]], bev: 0.0015, R: 0.0035 });
  }
  b.prof('polymer', [[-0.026, 0.1485], [-0.02, 0.1535, 0.004], [-0.1, 0.1535, 0.003], [-0.1, 0.1485]], 0.042, 0, 0, 0, { bev: 0.002 });   // hood
  for (const sx of [-1, 1]) b.prof('polymer', [[-0.03, 0.103], [-0.03, 0.111], [-0.094, 0.111], [-0.094, 0.103]], 0.004, sx * 0.0195, 0, 0, { bev: 0.0012 });
  b.box('rubber', 0.007, 0.008, 0.009, 0.023, 0.12, -0.044, { round: 0.003 }); b.box('rubber', 0.007, 0.008, 0.009, 0.023, 0.12, -0.057, { round: 0.003 });
  b.box('led', 0.0008, 0.0016, 0.0016, 0.0265, 0.127, -0.05, { sharp: true });
  b.box('holoGlass', 0.032, 0.037, 0.0015, 0, 0.1285, -0.094, { sharp: true });
  b.box('coat', 0.032, 0.0365, 0.0008, 0, 0.1285, -0.0915, { sharp: true });
  // reticle: ring + centre dot, emissive red, drawn on the glass
  { const ring = new THREE.TorusGeometry(0.0055, 0.00028, 6, 40); ring.translate(0, 0.13, -0.0932); b._add('body', 'dot', ring, 'none', null); }
  b.sphere('dot', 0.0006, 0, 0.13, -0.0932);
  // curved polymer magazine (bottom sweeps forward) with ribs and a flared floorplate
  b.prof('polymer', [[-0.083, 0.012], [-0.147, 0.012], [-0.156, -0.06, 0.03], [-0.178, -0.145, 0.006], [-0.118, -0.152, 0.006], [-0.098, -0.07, 0.03]], 0.027, 0, 0, 0, { part: 'mag', bev: 0.004 });
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) b.box('polymer', 0.0014, 0.012, 0.05, sx * 0.0137, -0.035 - i * 0.026, -0.122 - i * 0.008, { part: 'mag', rx: 0.24, round: 0.0006 });
  b.prof('polymer', [[-0.113, -0.148], [-0.183, -0.14, 0.004], [-0.186, -0.153, 0.004], [-0.113, -0.162, 0.004]], 0.031, 0, 0, 0, { part: 'mag', bev: 0.003 });
  // hands: right on the grip (finger on trigger), left on the foregrip
  b.handle = 0.8;
  gripHand(b, { C: V(0, -0.03, 0.017), A: V(0, -0.96, 0.27), P: V(1, 0, 0.35), Q: V(0, 0, -1), a: 0.0155, b: 0.02, th0: 0.6, spread: 0.0185,
    index: [V(0.016, -0.024, -0.014), V(0.008, -0.016, -0.034), V(0.0, -0.02, -0.036)],
    thumb: [V(-0.019, 0.006, -0.004), V(-0.023, 0.016, -0.03), V(-0.021, 0.018, -0.05)], elbow: V(0.21, -0.31, 0.52) });
  gripHand(b, { C: V(0, 0.012, -0.38), A: V(0, -1, 0), P: V(-1, 0, 0.25), Q: V(0, 0, -1), a: 0.0165, b: 0.0165, th0: 0.55, s0: 0.004, spread: 0.0175, part: 'lhand',
    thumb: [V(-0.022, 0.03, -0.37), V(-0.029, 0.04, -0.392), V(-0.03, 0.046, -0.414)], elbow: V(-0.2, -0.32, 0.12) });
  b.handle = 0;
  return { groups: b.build(pivots), ...rig };
}

// --------------------------------------------------------------------- shotgun
function shotgun(M) {
  const file = modelFile('shotgun'), pivots = { pump: V(0, 0.022, -0.33), shellIn: V(0, 0, 0) };
  const rig = { sight: V(0, 0.077, 0), muzzle: V(0, 0.058, -0.68), eject: V(0.03, 0.05, -0.05), hip: V(0.13, -0.15, -0.35), adsZ: -0.22 };
  if (file) return { groups: buildModel(file, M, pivots), ...rig };
  const b = new Builder(M, 0.9);
  // receiver with ejection port (right), loading port (bottom), engraved panel line
  b.prof('blued', [[0.06, 0.012, 0.002], [0.06, 0.06, 0.008], [0.05, 0.072, 0.006], [-0.152, 0.072, 0.004], [-0.162, 0.062, 0.004], [-0.162, 0.0, 0.004], [-0.152, -0.004, 0.004], [-0.004, -0.004, 0.004], [0.004, 0.004, 0.004]], 0.05, 0, 0, 0, { bev: 0.006, bseg: 4 });
  b.box('cavity', 0.0014, 0.026, 0.074, 0.0252, 0.047, -0.055, { sharp: true });
  b.box('steel', 0.0016, 0.016, 0.055, 0.0255, 0.05, -0.05, { round: 0.0006 });
  b.box('cavity', 0.03, 0.0014, 0.09, 0, -0.0045, -0.09, { sharp: true });
  for (const sx of [-1, 1]) b.box('cavity', 0.0006, 0.0012, 0.17, sx * 0.0252, 0.064, -0.05, { sharp: true });
  b.box('steel', 0.008, 0.004, 0.012, 0, 0.074, 0.03, { round: 0.0015 });   // tang safety
  pin(b, 0, 0.002, -0.02, 0.0505); pin(b, 0, 0.002, 0.035, 0.0505);
  // barrel with ventilated rib and bead (sight y=0.077), magazine tube with cap and sling stud
  b.cyl('blued', 0.012, 0.52, 0, 0.058, -0.42, { seg: 24 });
  b.box('blued', 0.008, 0.003, 0.5, 0, 0.0715, -0.41, { round: 0.001 });
  for (let i = 0; i < 12; i++) b.box('blued', 0.004, 0.003, 0.006, 0, 0.0685, -0.18 - i * 0.04, { round: 0.0008 });
  b.sphere('steel', 0.004, 0, 0.073, -0.665);                                      // bead
  b.cyl('cavity', 0.0095, 0.001, 0, 0.058, -0.6805, { ch: 0 });
  b.cyl('blued', 0.011, 0.42, 0, 0.026, -0.37, { seg: 20 });
  b.lathe('blued', [[0, -0.578], [0.012, -0.578], [0.0125, -0.582], [0.0125, -0.6], [0.0095, -0.605], [0, -0.605]], 0, 0.026, 0, { seg: 16 });
  b.cyl('steel', 0.003, 0.008, 0, 0.012, -0.592, { vertical: true }); b.torus('steel', 0.008, 0.0016, 0, 0.004, -0.592, { ry: Math.PI / 2, rz: Math.PI });
  b.prof('blued', [[-0.585, 0.07], [-0.615, 0.07], [-0.615, 0.014, 0.006], [-0.585, 0.014, 0.006]], 0.03, 0, 0, 0, { bev: 0.006, holes: [[[-0.595, 0.05], [-0.605, 0.05], [-0.605, 0.064], [-0.595, 0.064]]] }); // barrel clamp
  // trigger guard (real opening) and trigger
  b.prof('blued', [[0.03, 0.0], [-0.062, 0.0], [-0.066, -0.01, 0.006], [-0.056, -0.032, 0.006], [-0.006, -0.034, 0.008], [0.03, -0.01]], 0.02, 0, 0, 0, { holes: [[[-0.054, -0.004], [-0.056, -0.012, 0.004], [-0.05, -0.027, 0.004], [-0.01, -0.027, 0.004], [0.0, -0.004]]], bev: 0.003 });
  b.prof('steel', [[-0.026, -0.002], [-0.03, -0.012, 0.003], [-0.027, -0.02, 0.002], [-0.022, -0.019], [-0.024, -0.011, 0.003], [-0.021, -0.002]], 0.006, 0, 0, 0, { bev: 0.0012, R: 0.0015 });
  // walnut stock: wrist with a pistol-grip swell, comb, rubber recoil pad, sling stud
  b.prof('wood', [[0.058, 0.062, 0.004], [0.2, 0.046, 0.04], [0.34, 0.036, 0.008], [0.34, -0.078, 0.006], [0.3, -0.074, 0.03], [0.13, -0.036, 0.04], [0.07, -0.026, 0.02], [0.035, -0.038, 0.012], [0.02, -0.02, 0.01], [0.034, 0.0, 0.006], [0.058, 0.01]], 0.04, 0, 0, 0, { bev: 0.0135, bseg: 6 });
  b.prof('rubber', [[0.338, 0.038], [0.358, 0.038, 0.008], [0.358, -0.08, 0.008], [0.338, -0.078]], 0.042, 0, 0, 0, { bev: 0.009, bseg: 4 });
  for (let i = 0; i < 6; i++) b.box('cavity', 0.032, 0.0015, 0.001, 0, -0.064 + i * 0.017, 0.3585, { sharp: true });
  b.cyl('steel', 0.003, 0.008, 0, -0.068, 0.28, { vertical: true }); b.torus('steel', 0.008, 0.0016, 0, -0.08, 0.28, { ry: Math.PI / 2 });
  for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) b.box('cavity', 0.0006, 0.022, 0.0008, sx * 0.0175, -0.035, 0.03 + i * 0.004, { rx: 0.7, sharp: true }); // checkering
  // ribbed walnut pump around the mag tube
  const pumpP = [[0, -0.245], [0.0225, -0.245], [0.026, -0.252]];
  for (let i = 0; i < 8; i++) { const z = -0.262 - i * 0.017; pumpP.push([0.026, z + 0.004], [0.0235, z], [0.026, z - 0.004]); }
  pumpP.push([0.026, -0.41], [0.0225, -0.418], [0, -0.418]);
  b.lathe('wood', pumpP, 0, 0.03, 0, { part: 'pump', seg: 28 });
  b.box('blued', 0.006, 0.006, 0.14, 0.017, 0.045, -0.2, { part: 'pump', round: 0.002 });   // action bar
  b.cyl('shell', 0.0095, 0.05, 0.0, 0.0, 0.0, { part: 'shellIn' });
  b.cyl('brass', 0.0098, 0.008, 0.0, 0.0, 0.027, { part: 'shellIn' });
  b.handle = 0.9;
  gripHand(b, { C: V(0, -0.022, 0.03), A: V(0, -0.85, 0.53), P: V(1, 0, 0.4), Q: V(0, 0, -1), a: 0.0175, b: 0.022, th0: 0.6, spread: 0.0185,
    index: [V(0.016, -0.016, -0.012), V(0.008, -0.01, -0.032), V(0.0, -0.014, -0.034)],
    thumb: [V(-0.02, 0.01, 0.034), V(-0.02, 0.02, 0.006), V(-0.016, 0.028, -0.014)], elbow: V(0.22, -0.32, 0.55) });
  gripHand(b, { C: V(0, 0.03, -0.37), A: V(0, 0, 1), P: V(0, -1, 0), Q: V(1, 0, 0), a: 0.026, b: 0.027, th0: 0.15, spread: 0.0205, part: 'pump',
    thumb: [V(-0.028, 0.034, -0.382), V(-0.027, 0.045, -0.4), V(-0.024, 0.05, -0.415)], elbow: V(-0.2, -0.3, 0.15) });
  b.handle = 0;
  return { groups: b.build(pivots), ...rig };
}

// --------------------------------------------------------------------- sniper
function sniper(M) {
  const file = modelFile('sniper'), pivots = { bolt: V(0, 0.045, 0), mag: V(0, -0.01, -0.09), lhand: V(0, 0, -0.3) };
  const rig = { sight: V(0, 0.115, 0), muzzle: V(0, 0.045, -0.8), eject: V(0.03, 0.05, 0), hip: V(0.13, -0.16, -0.35), adsZ: -0.12, magDrop: V(0, -0.2, 0.03) };
  if (file) return { groups: buildModel(file, M, pivots), ...rig };
  const b = new Builder(M, 0.3);
  // round receiver with recoil lug, fluted barrel, brake with ports
  b.cyl('blued', 0.0205, 0.24, 0, 0.045, -0.07, { ch: 0.004 });
  b.box('cavity', 0.0014, 0.014, 0.07, 0.0203, 0.05, -0.035, { sharp: true });
  b.cyl('blued', 0.011, 0.56, 0, 0.045, -0.47, { r2: 0.009, seg: 24 });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.box('cavity', 0.0012, 0.0024, 0.34, Math.cos(a) * 0.0098, 0.045 + Math.sin(a) * 0.0098, -0.48, { rz: a, sharp: true }); }
  b.lathe('blued', [[0, -0.745], [0.014, -0.745], [0.016, -0.75], [0.016, -0.79], [0.014, -0.795], [0, -0.795]], 0, 0.045, 0, { seg: 12 });
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) b.box('cavity', 0.0012, 0.009, 0.008, sx * 0.0161, 0.045, -0.757 - i * 0.012, { sharp: true });
  b.cyl('cavity', 0.005, 0.001, 0, 0.045, -0.7955, { ch: 0 });
  // chassis forend with a bipod stud and sling stud, grip, adjustable stock, cheek riser, pad
  b.prof('polymer', [[0.0, 0.03, 0.004], [-0.42, 0.03, 0.004], [-0.43, 0.02, 0.006], [-0.43, -0.02, 0.008], [-0.41, -0.03, 0.008], [-0.1, -0.03, 0.006], [-0.064, -0.012, 0.004], [0.0, -0.012]], 0.05, 0, 0, 0, { bev: 0.009, bseg: 4 });
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) b.box('cavity', 0.0012, 0.012, 0.04, sx * 0.0251, 0.002, -0.15 - i * 0.055, { sharp: true });
  b.cyl('steel', 0.004, 0.01, 0, -0.035, -0.4, { vertical: true }); b.torus('steel', 0.009, 0.0016, 0, -0.048, -0.4, { ry: Math.PI / 2, rz: Math.PI });
  b.prof('polymer', [[0.03, -0.012], [-0.06, -0.012], [-0.062, -0.022, 0.006], [-0.054, -0.03, 0.006], [-0.004, -0.032, 0.006], [0.03, -0.02]], 0.022, 0, 0, 0, { holes: [[[-0.054, -0.015], [-0.052, -0.025, 0.004], [-0.008, -0.026, 0.004], [-0.004, -0.015]]], bev: 0.003 });
  b.prof('grip', [[0.008, -0.012, 0.003], [0.0, -0.03, 0.004], [0.008, -0.05, 0.004], [0.006, -0.062, 0.004], [0.016, -0.075, 0.004], [0.022, -0.098, 0.004], [0.058, -0.1, 0.006], [0.06, -0.088, 0.006], [0.042, -0.03, 0.01], [0.04, -0.012, 0.004]], 0.032, 0, 0, 0, { bev: 0.006, bseg: 4 });
  b.prof('polymer', [[0.03, 0.03, 0.004], [0.33, 0.03, 0.004], [0.33, -0.07, 0.004], [0.3, -0.07, 0.006], [0.22, -0.035, 0.012], [0.12, -0.03, 0.02], [0.06, -0.012, 0.006], [0.03, -0.012]], 0.046, 0, 0, 0, { bev: 0.009, bseg: 4,
    holes: [[[0.08, 0.016], [0.17, 0.018], [0.15, -0.012], [0.09, -0.004]]] });
  b.prof('polymer', [[0.12, 0.031], [0.12, 0.066, 0.008], [0.26, 0.068, 0.01], [0.26, 0.031]], 0.036, 0, 0, 0, { bev: 0.008, bseg: 4 });
  for (const z of [0.15, 0.23]) b.cyl('steel', 0.004, 0.035, 0, 0.034, z, { vertical: true, ch: 0.0008 });
  b.prof('rubber', [[0.329, 0.032], [0.348, 0.032, 0.006], [0.348, -0.072, 0.006], [0.329, -0.07]], 0.048, 0, 0, 0, { bev: 0.006 });
  for (let i = 0; i < 6; i++) b.box('cavity', 0.042, 0.0015, 0.001, 0, -0.06 + i * 0.016, 0.3485, { sharp: true });
  slingSwivel(b, 0, -0.06, 0.29);
  b.prof('steel', [[-0.026, -0.012], [-0.03, -0.019, 0.003], [-0.027, -0.026, 0.002], [-0.022, -0.025], [-0.024, -0.017, 0.003], [-0.021, -0.012]], 0.006, 0, 0, 0, { bev: 0.0012, R: 0.0015 });
  // scope: eyepiece, power ring (knurled), tube, turrets (elevation top, windage right, parallax left), objective bell, sunshade, coated lenses
  const sy = 0.115;
  b.lathe('gunmetal', [[0, 0.075], [0.019, 0.075], [0.0215, 0.072], [0.0215, 0.045], [0.019, 0.04], [0.0165, 0.03], [0.0165, 0.02], [0.0172, 0.016], [0.0172, 0.0], [0.0155, -0.004], [0.0155, -0.16], [0.018, -0.168],
    [0.0255, -0.2], [0.026, -0.2], [0.026, -0.236], [0.0245, -0.238], [0, -0.238]], 0, sy, 0, { seg: 40 });
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; b.box('gunmetal', 0.0016, 0.0014, 0.012, Math.cos(a) * 0.0172, sy + Math.sin(a) * 0.0172, 0.008, { rz: a, sharp: true }); }
  b.cyl('glass', 0.0195, 0.001, 0, sy, 0.0752, { ch: 0 });
  b.cyl('glass', 0.0238, 0.001, 0, sy, -0.2382, { ch: 0 });
  b.cyl('coat', 0.0238, 0.0005, 0, sy, -0.2388, { ch: 0 });
  b.lathe('gunmetal', [[0.024, -0.238], [0.0262, -0.238], [0.0262, -0.268], [0.0245, -0.27]], 0, sy, 0, { seg: 40 });  // sunshade
  const turret = (dir, r, h, out) => {
    // dir: 'top' | 1 (right) | -1 (left). base collar + knurled cap + zero line
    if (dir === 'top') {
      b.cyl('gunmetal', r * 0.78, out, 0, sy + 0.012 + out / 2, -0.07, { vertical: true });
      b.cyl('gunmetal', r, h, 0, sy + 0.012 + out + h / 2, -0.07, { vertical: true, ch: 0.0015, seg: 32 });
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; b.box('gunmetal', 0.0014, h * 0.7, 0.0014, Math.cos(a) * r, sy + 0.012 + out + h / 2, -0.07 + Math.sin(a) * r, { ry: -a, sharp: true }); }
      b.box('steel', 0.0008, 0.0006, 0.008, 0, sy + 0.012 + out + h + 0.0002, -0.074, { sharp: true });
    } else {
      const x0 = dir * (0.015 + out / 2), x1 = dir * (0.015 + out + h / 2);
      b.cyl('gunmetal', r * 0.78, out, x0, sy, -0.07, { ry: Math.PI / 2 });
      b.cyl('gunmetal', r, h, x1, sy, -0.07, { ry: Math.PI / 2, ch: 0.0015, seg: 32 });
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; b.box('gunmetal', h * 0.7, 0.0014, 0.0014, x1, sy + Math.cos(a) * r, -0.07 + Math.sin(a) * r, { rx: -a, sharp: true }); }
    }
  };
  b.box('gunmetal', 0.03, 0.022, 0.034, 0, sy, -0.07, { round: 0.006 });
  turret('top', 0.0115, 0.014, 0.006);
  turret(1, 0.0105, 0.012, 0.004);
  turret(-1, 0.0095, 0.01, 0.004);
  // rings on picatinny bases with cross screws
  for (const z of [-0.135, -0.005]) {
    b.lathe('gunmetal', [[0.0158, z + 0.008], [0.0198, z + 0.008], [0.0205, z + 0.006], [0.0205, z - 0.006], [0.0198, z - 0.008], [0.0158, z - 0.008]], 0, sy, 0, { seg: 32 });
    b.prof('gunmetal', [[z + 0.009, 0.064], [z + 0.009, sy - 0.012, 0.004], [z - 0.009, sy - 0.012, 0.004], [z - 0.009, 0.064]], 0.028, 0, 0, 0, { bev: 0.003 });
    for (const sx of [-1, 1]) { screw(b, sx * 0.0145, sy - 0.018, z, { ry: Math.PI / 2 }); screw(b, sx * 0.0145, 0.072, z, { ry: Math.PI / 2, r: 0.003 }); }
  }
  b.box('gunmetal', 0.022, 0.008, 0.2, 0, 0.0655, -0.07, { round: 0.002 });
  for (let i = 0; i < 9; i++) b.box('gunmetal', 0.024, 0.004, 0.006, 0, 0.0705, 0.02 - i * 0.022, { round: 0.0008 });
  // flip caps (open)
  b.prof('polymer', [[0.0, 0.0], [0.0, 0.044, 0.006], [0.004, 0.044, 0.006], [0.004, 0.0]], 0.044, 0, sy + 0.023, 0.079, { rx: -1.2, bev: 0.0015 });
  // bolt with a tactical knob
  b.cyl('steel', 0.012, 0.09, 0, 0.045, 0.0, { part: 'bolt' });
  b.cyl('blued', 0.012, 0.02, 0, 0.045, 0.052, { part: 'bolt', ch: 0.003 });
  b.cyl('steel', 0.0045, 0.05, 0.03, 0.045, 0.03, { vertical: true, rz: Math.PI / 2, part: 'bolt' });
  b.sphere('polymer', 0.0105, 0.058, 0.043, 0.03, { part: 'bolt', sx: 1.1, sy: 0.95 });
  for (let i = 0; i < 8; i++) b.box('cavity', 0.012, 0.0008, 0.0008, 0.058, 0.043 + Math.cos(i * 0.785) * 0.0104, 0.03 + Math.sin(i * 0.785) * 0.0104, { part: 'bolt', rx: i * 0.785, sharp: true });
  // detachable box magazine
  b.prof('polymer', [[-0.055, -0.012], [-0.125, -0.012], [-0.127, -0.06, 0.004], [-0.053, -0.06, 0.004]], 0.03, 0, 0, 0, { part: 'mag', bev: 0.004 });
  b.prof('steel', [[-0.05, -0.058], [-0.13, -0.058], [-0.13, -0.066, 0.003], [-0.05, -0.066, 0.003]], 0.032, 0, 0, 0, { part: 'mag', bev: 0.002 });
  b.handle = 0.7;
  gripHand(b, { C: V(0, -0.034, 0.024), A: V(0, -0.95, 0.31), P: V(1, 0, 0.35), Q: V(0, 0, -1), a: 0.016, b: 0.021, th0: 0.6, spread: 0.0185,
    index: [V(0.016, -0.026, -0.012), V(0.008, -0.018, -0.032), V(0.0, -0.022, -0.034)],
    thumb: [V(-0.019, 0.004, 0.008), V(-0.022, 0.014, -0.016), V(-0.02, 0.016, -0.036)], elbow: V(0.21, -0.31, 0.53) });
  gripHand(b, { C: V(0, 0.0, -0.34), A: V(0, 0, 1), P: V(0, -1, 0), Q: V(1, 0, 0), a: 0.03, b: 0.026, th0: 0.15, spread: 0.0205, part: 'lhand',
    thumb: [V(-0.032, 0.006, -0.352), V(-0.031, 0.018, -0.372), V(-0.028, 0.024, -0.392)], elbow: V(-0.2, -0.3, 0.18) });
  b.handle = 0;
  return { groups: b.build(pivots), ...rig };
}

// --------------------------------------------------------------------- knife
function knife(M) {
  const file = modelFile('knife'), pivots = {};
  const rig = { sight: V(), muzzle: V(0, 0, -0.2), eject: V(), hip: V(0.15, -0.2, -0.3), adsZ: -0.3 };
  if (file) return { groups: buildModel(file, M, pivots), ...rig };
  const b = new Builder(M, 0.5);
  // handle with finger grooves, guard and pommel
  b.prof('grip', [[0.05, 0.012, 0.006], [-0.05, 0.013, 0.004], [-0.05, -0.013, 0.004], [-0.04, -0.015, 0.006], [-0.03, -0.011, 0.006], [-0.02, -0.015, 0.006], [-0.008, -0.011, 0.006], [0.004, -0.015, 0.006], [0.02, -0.012, 0.006], [0.05, -0.013, 0.006]], 0.022, 0, 0, 0, { bev: 0.007, bseg: 4 });
  b.prof('steel', [[-0.05, 0.018], [-0.058, 0.018], [-0.058, -0.03, 0.004], [-0.05, -0.03, 0.004]], 0.026, 0, 0, 0, { bev: 0.003 });
  b.lathe('steel', [[0, 0.05], [0.012, 0.05], [0.013, 0.056], [0.009, 0.064], [0, 0.064]], 0, 0, 0, { seg: 16 });
  // blade with a fuller and a ground edge
  const blade = new THREE.Shape(); blade.moveTo(0, 0.0); blade.lineTo(-0.18, 0.004); blade.quadraticCurveTo(-0.2, 0.006, -0.185, 0.02); blade.lineTo(0, 0.026); blade.lineTo(0, 0);
  let g = new THREE.ExtrudeGeometry(blade, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 2 });
  g = toCreasedNormals(g, 0.6);
  g.rotateY(Math.PI / 2); g.translate(-0.002, -0.012, -0.062);
  b._add('body', 'steel', g, 'z', null);
  b.box('cavity', 0.0002, 0.003, 0.1, 0.0026, 0.005, -0.12, { sharp: true }); b.box('cavity', 0.0002, 0.003, 0.1, -0.0026, 0.005, -0.12, { sharp: true });
  b.handle = 0.8;
  gripHand(b, { C: V(0, 0.0, -0.038), A: V(0, 0, 1), P: V(1, 0.3, 0), Q: V(0, -1, 0), a: 0.012, b: 0.015, th0: 0.4, spread: 0.0205,
    thumb: [V(-0.014, 0.018, -0.03), V(-0.008, 0.02, -0.05), V(-0.002, 0.018, -0.066)], elbow: V(0.12, -0.25, 0.4) });
  return { groups: b.build(pivots), ...rig };
}

function grenade(b, part = 'body') {
  b.lathe('parkerized', [[0, 0.04], [0.012, 0.039], [0.026, 0.03], [0.032, 0.012], [0.033, -0.004], [0.029, -0.026], [0.018, -0.038], [0, -0.04]].map(([r, t]) => [r, t]), 0, 0, 0, { rx: -Math.PI / 2, seg: 24, part });
  b.cyl('steel', 0.012, 0.02, 0, 0.044, 0, { vertical: true, part });
  b.prof('steel', [[0.0, 0.054], [0.03, 0.05, 0.004], [0.036, 0.0, 0.01], [0.032, -0.03, 0.006], [0.028, -0.03], [0.031, 0.0, 0.01], [0.026, 0.046]], 0.012, 0, 0, 0, { ry: Math.PI / 2, rz: 0, part, bev: 0.001 }); // spoon
}
// --------------------------------------------------------------------- .44 revolver (tools/blender/revolver.py)
function revolver(M) {
  const file = modelFile('revolver'); if (!file) return pistol(M);
  const hinge = V(0, 0.019, -0.08), axis = V(0, 0.0372, -0.05);
  const groups = buildModel(file, M, { crane: hinge, cyl: axis, star: axis, cases: axis, bullets: axis, hammer: V(0, 0.031, -0.001), lhand: V(-0.01, -0.035, -0.005) });
  // the cylinder hangs on the crane; star, cases and bullets turn with the cylinder
  groups.crane.add(groups.cyl); groups.cyl.position.copy(axis).sub(hinge);
  for (const k of ['star', 'cases', 'bullets']) { groups.cyl.add(groups[k]); groups[k].position.set(0, 0, 0); }
  for (const k of ['loadhand', 'loader', 'fresh']) groups[k].visible = false;
  return { groups, sight: V(0, 0.0788, 0), muzzle: V(0, 0.052, -0.235), eject: V(0.02, 0.05, -0.05), hip: V(0.125, -0.135, -0.33), adsZ: -0.3 };
}
// --------------------------------------------------------------------- guns from the survival terminal (tools/blender/<name>.py)
// Their files arrive after the menu is up; until then the rig is there without a mesh.
const late = (name, pivots, rig, link) => (M) => {
  const file = modelFile(name); if (!file) return { groups: { body: new THREE.Group() }, ...rig };
  const groups = buildModel(file, M, pivots); link?.(groups, pivots);
  for (const k of Object.keys(groups)) if (/^(loadhand|fresh\d)$/.test(k)) groups[k].visible = false;
  return { groups, ...rig };
};
const ak = late('ak', { mag: V(0, -0.012, -0.118), lhand: V(0, 0.02, -0.33), carrier: V(0.02, 0.056, -0.07) },
  { sight: V(0, 0.1035, 0), muzzle: V(0, 0.0445, -0.655), eject: V(0.03, 0.055, -0.07), hip: V(0.13, -0.155, -0.34), adsZ: -0.2, magDrop: V(0, -0.27, -0.02), magRock: 0.5, carrierRun: 0.075, magPose: { x: -0.05, y: 0.075, z: -0.02, rx: 0.02, ry: 0.34, rz: -1.0 } });
const pdw = late('pdw', { mag: V(0, -0.06, 0.026), lhand: V(0, -0.02, -0.17) },
  { sight: V(0, 0.1115, 0), muzzle: V(0, 0.046, -0.275), eject: V(0.03, 0.05, -0.02), hip: V(0.125, -0.145, -0.33), adsZ: -0.2, magDrop: V(-0.01, -0.17, 0.03), magPose: { x: -0.05, y: 0.16, z: -0.12, rx: 0.12, ry: 0.45, rz: -0.95 } });
/** barrels, forend, support hand and everything in the chambers swing about one hinge */
const hinged = (G, P) => { for (const k of ['lhand', 'loadhand', 'case0', 'case1', 'fresh0', 'fresh1']) if (G[k]) { G.barrels.add(G[k]); G[k].position.sub(P.barrels); } };
const CH = 0.0555;   // bore height of the double barrel
const dbarrel = late('dbarrel', { barrels: V(0, 0.022, -0.115), latch: V(0, 0.071, -0.005), lhand: V(0, 0.03, -0.3), case0: V(0.0125, CH, -0.06), case1: V(-0.0125, CH, -0.06), fresh0: V(0.0125, CH, -0.06), fresh1: V(-0.0125, CH, -0.06), loadhand: V(0, CH, -0.03) },
  { sight: V(0, 0.082, 0), muzzle: V(0, CH, -0.66), eject: V(0.02, 0.05, -0.05), hip: V(0.13, -0.15, -0.35), adsZ: -0.22, drop: 0.62, feed: 0.085, hold: 0.036 }, hinged);
const launcher = late('launcher', { barrels: V(0, 0.014, -0.128), latch: V(0, 0.084, -0.004), lhand: V(0, 0.03, -0.25), case0: V(0, 0.056, -0.06), fresh0: V(0, 0.056, -0.06), loadhand: V(0, 0.056, -0.02) },
  { sight: V(0, 0.116, 0), muzzle: V(0, 0.056, -0.42), eject: V(0.02, 0.05, -0.05), hip: V(0.13, -0.155, -0.33), adsZ: -0.21, drop: 0.66, feed: 0.11, hold: 0.042 }, hinged);
const lever = late('lever', { lever: V(0, -0.004, -0.052), rhand: V(0, -0.02, 0.03), bolt: V(0, 0.05, -0.03), hammer: V(0, 0.022, 0.026), lhand: V(0, 0.03, -0.33), loadhand: V(0.026, 0.02, -0.06), fresh0: V(0.026, 0.02, -0.06) },
  { sight: V(0, 0.0895, 0), muzzle: V(0, 0.0555, -0.62), eject: V(0.02, 0.06, -0.05), hip: V(0.13, -0.15, -0.35), adsZ: -0.22, loop: V(0, -0.042, 0.075), boltRun: 0.062, cock: 0.72,
    gatePose: { x: -0.15, y: 0.04, z: -0.03, rx: 0.12, ry: -0.28, rz: 0.36 }, gateDir: V(-0.28, 0.05, -0.96).normalize(), gateRun: 0.05 });
const medical = (name) => late(name, { mag: V(0, -0.02, -0.1075), lhand: V(0, 0.03, -0.22), fluid: V(-0.033, 0.06, -0.029) },
  { sight: V(0, 0.118, 0), muzzle: V(0, 0.052, -0.385), eject: V(0.03, 0.055, -0.04), hip: V(0.128, -0.15, -0.33), adsZ: -0.2, magDrop: V(-0.01, -0.2, 0.02), magPose: { x: -0.04, y: 0.1, z: -0.06, rx: 0.08, ry: 0.36, rz: -0.95 }, injectPose: { x: -0.17, y: 0.045, z: -0.02, rx: 0.1, ry: 0.5, rz: 0.12 } });
const md7 = medical('md7');
const r203 = late('r203', { mag: V(0, 0, -0.11), tube: V(0, 0, 0), lhand: V(0, 0, 0), case0: V(0, -0.003, -0.195), fresh0: V(0, -0.003, -0.195), loadhand: V(0, -0.003, -0.19) },
  { sight: V(0, 0.13, 0), muzzle: V(0, 0.058, -0.685), tubeMuzzle: V(0, -0.003, -0.475), eject: V(0.03, 0.06, -0.06), hip: V(0.13, -0.15, -0.34), adsZ: -0.25, magDrop: V(0, -0.24, 0.05), magPose: { x: -0.04, y: 0.07, z: -0.02, rx: 0.02, ry: 0.32, rz: -0.95 }, tubePose: { x: -0.05, y: 0.075, z: 0.1, rx: 0.1, ry: 0.42, rz: -0.42 } });
const as20 = late('as20', { mag: V(0, -0.02, -0.115), lhand: V(0, 0.03, -0.31), carrier: V(0.012, 0.058, -0.062) },
  { sight: V(0, 0.124, 0), muzzle: V(0, 0.06, -0.595), eject: V(0.03, 0.058, -0.06), hip: V(0.135, -0.165, -0.34), adsZ: -0.2, magDrop: V(0, -0.27, -0.02), carrierRun: 0.056, magPose: { x: -0.05, y: 0.085, z: -0.03, rx: 0.03, ry: 0.34, rz: -0.85 } });
const am50 = late('am50', { mag: V(0, -0.02, -0.098), lhand: V(0, 0, -0.3), carrier: V(0.005, 0.0415, -0.05) },
  { sight: V(0, 0.115, 0), muzzle: V(0, 0.042, -0.88), eject: V(0.035, 0.045, -0.04), hip: V(0.135, -0.165, -0.35), adsZ: -0.12, magDrop: V(0, -0.27, 0.0), carrierRun: 0.07, magPose: { x: -0.05, y: 0.085, z: -0.03, rx: 0.03, ry: 0.34, rz: -0.85 } });
const v45 = late('v45', { mag: V(0, -0.02, -0.098), lhand: V(0, -0.02, -0.17) },
  { sight: V(0, 0.101, 0), muzzle: V(0, 0.019, -0.28), eject: V(0.03, 0.032, -0.085), hip: V(0.125, -0.135, -0.33), adsZ: -0.2, magDrop: V(-0.01, -0.24, 0.01), magPose: { x: -0.05, y: 0.13, z: -0.08, rx: 0.08, ry: 0.4, rz: -0.95 } });
const s17 = late('s17', { mag: V(0, -0.02, -0.111), lhand: V(0, 0.03, -0.31), carrier: V(0.012, 0.055, -0.052) },
  { sight: V(0, 0.129, 0), muzzle: V(0, 0.058, -0.65), eject: V(0.03, 0.055, -0.05), hip: V(0.13, -0.165, -0.34), adsZ: -0.2, magDrop: V(0, -0.25, 0), carrierRun: 0.05, magPose: { x: -0.05, y: 0.085, z: -0.03, rx: 0.03, ry: 0.34, rz: -0.9 } });
const BELT = [[-0.0215, 0.0712], [-0.0342, 0.0706], [-0.0462, 0.0662], [-0.0552, 0.0575], [-0.0598, 0.046], [-0.0602, 0.0336], [-0.0578, 0.0214], [-0.0544, 0.0095], [-0.0506, -0.0022]];   // the same places as in l60.py
const l60 = late('l60', { cover: V(0, 0.078, -0.224), mag: V(-0.046, -0.02, -0.1), lhand: V(0, 0.03, -0.31), carrier: V(0.012, 0.0525, -0.095), ...Object.fromEntries(BELT.map(([x, y], i) => ['b' + i, V(x, y, -0.1)])) },
  { sight: V(0, 0.133, 0), muzzle: V(0, 0.05, -0.69), eject: V(0.03, 0.05, -0.09), hip: V(0.135, -0.165, -0.33), adsZ: -0.2, magDrop: V(-0.06, -0.3, 0.05), carrierRun: 0.055, beltPose: { x: -0.06, y: 0.03, z: -0.06, rx: 0.08, ry: 0.42, rz: 0.12 },
    beltHand: [[0, 0, 0, 0], [0.075, -0.035, 0.03, 0.27], [0.16, -0.045, 0.15, 0.2], [0.24, -0.055, -0.11, 0.2], [0.35, -0.13, -0.42, 0.26], [0.42, -0.13, -0.42, 0.26], [0.505, -0.055, -0.11, 0.2], [0.56, -0.075, 0.0, 0.2], [0.68, -0.045, 0.045, 0.2], [0.72, -0.045, 0.14, 0.21], [0.785, -0.035, 0.045, 0.26], [0.83, -0.035, 0.03, 0.26], [0.95, 0, 0, 0], [1, 0, 0, 0]] });
const md12 = (M) => ({ ...medical('md12')(M), muzzle: V(0, 0.052, -0.518), magDrop: V(-0.01, -0.22, 0.02) });
const drumAxis = V(0, 0.03, 0), port = V(-0.0381, 0.008, -0.075);
const m32 = late('m32', { cyl: drumAxis, ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => ['r' + i, drumAxis])), lhand: V(0, 0.01, -0.262), fresh0: port, loadhand: port },
  { sight: V(0, 0.136, 0), muzzle: V(0, 0.074, -0.355), eject: V(0.02, 0.05, -0.05), hip: V(0.145, -0.185, -0.36), adsZ: -0.21, gatePose: { x: -0.03, y: 0.08, z: -0.08, rx: 0.1, ry: 0.4, rz: -0.35 } },
  (G) => { for (let i = 0; i < 6; i++) { G.cyl.add(G['r' + i]); G['r' + i].position.set(0, 0, 0); } });
/** a 40 mm round as it flies, nose along -Z */
export function buildRound(M) {
  const g = new THREE.Group(), add = (geo, m) => { geo.setAttribute('aWear', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)); const o = new THREE.Mesh(geo, m); o.layers.set(0); g.add(o); };
  add(new THREE.CylinderGeometry(0.019, 0.0195, 0.03, 20).rotateX(-Math.PI / 2).translate(0, 0, 0.012), M.cavity);
  add(new THREE.SphereGeometry(0.019, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.003), M.brass);
  return g;
}
/** a gun lying in the world, without hands: one mesh per material, or null when its file is missing */
export function buildGunProp(name, M) {
  const file = modelFile(name); if (!file) return null;
  const root = new THREE.Group();
  for (const { part, mat, geo } of file) {
    if (/hand$|^loader$|^fresh\d?$/.test(part) || /^(glove|palm|knuckle|nylon|sleeve)$/.test(mat)) continue;
    const m = new THREE.Mesh(geo, M[mat]); m.receiveShadow = true; root.add(m);
  }
  return root;
}

export const MODEL_BUILDERS = { pistol, smg, rifle, shotgun, sniper, knife, revolver, ak, pdw, dbarrel, launcher, lever, md7, r203, m32, as20, am50, v45, s17, l60, md12 };
export function buildGrenadeMesh(M, layer = 0) {
  const file = modelFile('grenade');
  const b = new Builder(M, 0.6); if (!file) grenade(b);
  const g = file ? buildModel(file, M).body : b.build({}).body;
  g.scale.setScalar(1.25);
  g.traverse((o) => { if (o.isMesh) { o.layers.set(layer); o.castShadow = layer === 0; } });
  return g;
}

/** first-person left hand holding a grenade (for the throw animation) */
/** the signal pistol in a right hand, or null without its file */
export function buildSignalHand(M) { const file = modelFile('flaregun'); return file ? buildModel(file, M).body : null; }

export function buildThrowHand(M) {
  const file = modelFile('throw'); if (file) return buildModel(file, M).body;
  const b = new Builder(M, 0.6);
  grenade(b);
  b.torus('steel', 0.009, 0.0014, -0.012, 0.055, 0.0, { rx: Math.PI / 2 });     // pin ring
  gripHand(b, { C: V(0.0, 0.012, -0.03), A: V(0, -0.2, 1), P: V(0.2, -1, 0), Q: V(-1, 0, 0), a: 0.03, b: 0.03, th0: 0.2, spread: 0.019,
    thumb: [V(0.03, 0.018, 0.02), V(0.026, 0.036, 0.0), V(0.016, 0.046, -0.01)], elbow: V(-0.06, -0.3, 0.45) });
  return b.build({}).body;
}
