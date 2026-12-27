// Procedural first-person weapon models. Each model is built from primitive parts
// merged per (part, material); moving parts (magazine, slide, pump, bolt) are
// separate groups so the weapon system can animate them. Coordinates: camera space,
// origin at the trigger / right hand, barrel toward -Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patchMaterial } from '../render/materials.js';

let MATS = null;
export function weaponMaterials(texgen) {
  if (MATS) return MATS;
  const pm = texgen.get('paintedMetal', 3), rm = texgen.get('rustyMetal', 5), wd = texgen.get('wood', 7), fb = texgen.get('concreteFloor', 4);
  const mk = (p, tex, ns = 0.35) => {
    const m = new THREE.MeshStandardMaterial({ ...p });
    if (tex) { m.normalMap = tex.normalMap; m.normalScale = new THREE.Vector2(ns, ns); m.roughnessMap = tex.ormMap; }
    return patchMaterial(m, { gi: true });
  };
  MATS = {
    gunmetal: mk({ color: 0x202224, metalness: 0.85, roughness: 0.62 }, pm, 0.25),
    parkerized: mk({ color: 0x2b2c2a, metalness: 0.7, roughness: 0.85 }, rm, 0.3),
    polymer: mk({ color: 0x18191a, metalness: 0.0, roughness: 0.78 }, pm, 0.6),
    tan: mk({ color: 0x6b5c45, metalness: 0.0, roughness: 0.8 }, pm, 0.5),
    steel: mk({ color: 0x8e9194, metalness: 1, roughness: 0.4 }, pm, 0.15),
    wood: mk({ color: 0x7a4f2e, metalness: 0, roughness: 0.62, map: wd?.map }, wd, 0.6),
    holoGlass: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.6, 0.55), transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }),
    glass: patchMaterial(new THREE.MeshStandardMaterial({ color: 0x0a1418, metalness: 0.2, roughness: 0.05 }), { gi: true }),
    glove: mk({ color: 0x1e1d1b, metalness: 0, roughness: 0.82 }, fb, 0.7),
    sleeve: mk({ color: 0x353a2c, metalness: 0, roughness: 0.92 }, fb, 0.9),
    skin: mk({ color: 0x8d6650, metalness: 0, roughness: 0.6 }, null),
    brass: mk({ color: 0xc09a4a, metalness: 1, roughness: 0.3 }, null),
    shell: mk({ color: 0x8a1c14, metalness: 0.1, roughness: 0.5 }, null),
    dot: new THREE.MeshBasicMaterial({ color: new THREE.Color(40, 2, 1) }),
    tritium: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 4, 1.2) }),
  };
  return MATS;
}

class Builder {
  constructor(M) { this.M = M; this.parts = {}; }
  _push(part, mat, g) { const k = part + '|' + mat; ((this.parts[k] ||= { part, mat, geos: [] }).geos).push(g); }
  box(mat, w, h, d, x, y, z, o = {}) {
    const g = o.round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(o.round, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
    this._xf(g, x, y, z, o); this._push(o.part || 'body', mat, g); return this;
  }
  cyl(mat, r, len, x, y, z, o = {}) {
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, len, o.seg || 18, 1, !!o.open);
    if (!o.vertical) g.rotateX(Math.PI / 2);   // along Z
    this._xf(g, x, y, z, o); this._push(o.part || 'body', mat, g); return this;
  }
  sphere(mat, r, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, 12, 8); g.scale(o.sx || 1, o.sy || 1, o.sz || 1); this._xf(g, x, y, z, o); this._push(o.part || 'body', mat, g); return this; }
  capsule(mat, r, len, x, y, z, o = {}) { const g = new THREE.CapsuleGeometry(r, len, 4, 10); this._xf(g, x, y, z, o); this._push(o.part || 'body', mat, g); return this; }
  /** tapered limb between two points */
  limb(mat, a, b, r0, r1, o = {}) {
    const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, 14, 1, true).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    g.translate(a.x, a.y, a.z); this._push(o.part || 'body', mat, g); return this;
  }
  _xf(g, x, y, z, o) {
    if (o.rx || o.ry || o.rz) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')));
    g.translate(x, y, z);
  }
  build(pivots = {}) {
    const root = new THREE.Group(); const groups = { body: root };
    for (const { part, mat, geos } of Object.values(this.parts)) {
      let g = groups[part];
      if (!g) { g = groups[part] = new THREE.Group(); g.name = part; const pv = pivots[part]; if (pv) g.position.copy(pv); root.add(g); }
      const geo = mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x)).map((x) => { x.deleteAttribute('uv1'); return x; }), false);
      if (pivots[part]) geo.translate(-pivots[part].x, -pivots[part].y, -pivots[part].z);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, this.M[mat]);
      m.layers.set(1); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
      g.add(m);
    }
    return groups;
  }
}

// --------------------------------------------------------------------- hands
function rightHand(b, gx, gy, gz, tilt = 0.25) {
  const M = 'glove';
  // palm wraps the grip from the right; fingers curl around the front
  b.box(M, 0.03, 0.085, 0.07, gx + 0.026, gy - 0.02, gz + 0.006, { round: 0.012, rx: tilt });
  for (let i = 0; i < 4; i++) {
    const y = gy + 0.012 - i * 0.022 - i * i * 0.0012;
    b.capsule(M, 0.0095, 0.03, gx + 0.003, y, gz - 0.03 + i * 0.006 * tilt, { rz: Math.PI / 2, ry: 0.15 });
  }
  b.capsule(M, 0.01, 0.035, gx - 0.022, gy + 0.03, gz - 0.004, { rx: Math.PI / 2 - 0.4 });       // thumb
  // forearm
  b.limb(M, new THREE.Vector3(gx + 0.03, gy - 0.05, gz + 0.04), new THREE.Vector3(gx + 0.06, gy - 0.1, gz + 0.12), 0.034, 0.038);
  b.limb('sleeve', new THREE.Vector3(gx + 0.055, gy - 0.093, gz + 0.105), new THREE.Vector3(gx + 0.17, gy - 0.28, gz + 0.45), 0.048, 0.065);
}
function leftHand(b, fx, fy, fz, part = 'lhand') {
  const M = 'glove';
  b.box(M, 0.075, 0.028, 0.085, fx - 0.01, fy - 0.028, fz, { round: 0.012, rz: 0.35, part });
  for (let i = 0; i < 4; i++) b.capsule(M, 0.0095, 0.03, fx + 0.025, fy - 0.005, fz - 0.03 + i * 0.021, { rz: 0.2, part });
  b.capsule(M, 0.0105, 0.035, fx - 0.03, fy + 0.006, fz + 0.012, { rx: Math.PI / 2, rz: -0.3, part });
  b.limb(M, new THREE.Vector3(fx - 0.03, fy - 0.04, fz + 0.04), new THREE.Vector3(fx - 0.06, fy - 0.09, fz + 0.12), 0.032, 0.036, { part });
  b.limb('sleeve', new THREE.Vector3(fx - 0.055, fy - 0.08, fz + 0.1), new THREE.Vector3(fx - 0.2, fy - 0.3, fz + 0.5), 0.046, 0.064, { part });
}

// --------------------------------------------------------------------- models
function pistol(M) {
  const b = new Builder(M);
  b.box('gunmetal', 0.03, 0.034, 0.19, 0, 0.047, -0.075, { round: 0.004, part: 'slide' });
  for (let i = 0; i < 6; i++) b.box('gunmetal', 0.031, 0.026, 0.003, 0, 0.047, -0.005 - i * 0.007, { part: 'slide' }); // serrations
  b.box('steel', 0.008, 0.008, 0.035, 0.012, 0.05, -0.07, { part: 'slide' });   // ejection port
  // three-dot iron sights: slide top is y=0.064, all sight tops at y=0.073 (sight line)
  b.box('gunmetal', 0.0032, 0.009, 0.006, 0, 0.0685, -0.158, { part: 'slide' });  // front post
  b.box('tritium', 0.0018, 0.0018, 0.001, 0, 0.0703, -0.1548, { part: 'slide' });
  b.box('gunmetal', 0.022, 0.003, 0.009, 0, 0.0655, 0.012, { part: 'slide' });     // rear dovetail base
  for (const sx of [-1, 1]) {
    b.box('gunmetal', 0.0075, 0.009, 0.008, sx * 0.0061, 0.0685, 0.012, { part: 'slide' }); // rear posts, 4.7mm notch
    b.box('tritium', 0.0018, 0.0018, 0.001, sx * 0.0061, 0.0703, 0.0165, { part: 'slide' });
  }
  b.cyl('steel', 0.006, 0.012, 0, 0.047, -0.172, { part: 'slide' });
  b.box('polymer', 0.028, 0.024, 0.165, 0, 0.022, -0.065, { round: 0.004 });     // frame
  b.box('polymer', 0.022, 0.006, 0.03, 0, 0.012, -0.12);                          // rail
  b.box('polymer', 0.031, 0.11, 0.048, 0, -0.035, 0.012, { round: 0.008, rx: 0.22 }); // grip
  b.box('polymer', 0.006, 0.006, 0.05, 0, -0.004, -0.03, {});                     // trigger guard
  b.box('polymer', 0.006, 0.03, 0.006, 0, 0.004, -0.055);
  b.box('steel', 0.004, 0.018, 0.004, 0, 0.004, -0.02, { rx: 0.3 });               // trigger
  b.box('polymer', 0.026, 0.018, 0.044, 0, -0.094, 0.026, { round: 0.004, rx: 0.22, part: 'mag' });
  rightHand(b, 0, 0.0, 0.015, 0.22);
  leftHand(b, -0.01, -0.035, -0.005);
  return { groups: b.build({ slide: new THREE.Vector3(0, 0.047, -0.075), mag: new THREE.Vector3(0, -0.06, 0.02), lhand: new THREE.Vector3(-0.01, -0.035, -0.005) }),
    sight: new THREE.Vector3(0, 0.0728, 0), muzzle: new THREE.Vector3(0, 0.047, -0.18), eject: new THREE.Vector3(0.02, 0.055, -0.07),
    hip: new THREE.Vector3(0.12, -0.13, -0.31), adsZ: -0.28, magDrop: new THREE.Vector3(0, -0.2, 0.04) };
}

function smg(M) {
  const b = new Builder(M);
  b.box('gunmetal', 0.048, 0.07, 0.28, 0, 0.035, -0.09, { round: 0.006 });        // receiver
  b.box('polymer', 0.052, 0.035, 0.16, 0, 0.015, -0.28, { round: 0.01 });        // handguard
  b.cyl('gunmetal', 0.014, 0.12, 0, 0.042, -0.37);                               // shroud
  b.cyl('steel', 0.008, 0.04, 0, 0.042, -0.45);
  b.box('gunmetal', 0.022, 0.006, 0.24, 0, 0.073, -0.12);                         // top rail
  for (let i = 0; i < 10; i++) b.box('gunmetal', 0.024, 0.004, 0.006, 0, 0.078, -0.01 - i * 0.022);
  // irons: rear notch between protective wings, hooded front post; tops at y=0.092
  b.box('gunmetal', 0.03, 0.004, 0.014, 0, 0.078, 0.005);
  for (const sx of [-1, 1]) {
    b.box('gunmetal', 0.007, 0.012, 0.01, sx * 0.0058, 0.086, 0.005);   // notch posts
    b.box('gunmetal', 0.004, 0.019, 0.012, sx * 0.0135, 0.0865, 0.005, { round: 0.0015 }); // wings
    b.box('gunmetal', 0.003, 0.018, 0.01, sx * 0.0095, 0.085, -0.215);  // front hood ears
  }
  b.box('gunmetal', 0.022, 0.004, 0.014, 0, 0.078, -0.215);
  b.box('gunmetal', 0.0035, 0.012, 0.006, 0, 0.086, -0.215);            // front post
  b.box('tritium', 0.002, 0.002, 0.001, 0, 0.0895, -0.2118);
  b.box('polymer', 0.03, 0.1, 0.045, 0, -0.04, 0.012, { round: 0.008, rx: 0.2 });
  b.box('polymer', 0.006, 0.006, 0.05, 0, -0.005, -0.03); b.box('steel', 0.004, 0.016, 0.004, 0, 0.002, -0.022, { rx: 0.3 });
  b.box('steel', 0.01, 0.012, 0.03, -0.028, 0.04, -0.06);                          // charging handle
  b.box('polymer', 0.026, 0.17, 0.036, 0, -0.07, -0.13, { round: 0.004, rx: -0.08, part: 'mag' });
  // folding wire stock
  b.box('gunmetal', 0.008, 0.008, 0.2, 0.018, 0.04, 0.1); b.box('gunmetal', 0.008, 0.008, 0.2, -0.018, 0.04, 0.1);
  b.box('polymer', 0.045, 0.1, 0.02, 0, 0.0, 0.2, { round: 0.006 });
  rightHand(b, 0, 0.0, 0.015, 0.2);
  leftHand(b, 0, 0.0, -0.27);
  return { groups: b.build({ mag: new THREE.Vector3(0, -0.0, -0.13), lhand: new THREE.Vector3(0, 0, -0.27) }),
    sight: new THREE.Vector3(0, 0.0918, 0), muzzle: new THREE.Vector3(0, 0.042, -0.48), eject: new THREE.Vector3(0.03, 0.05, -0.08),
    hip: new THREE.Vector3(0.13, -0.15, -0.33), adsZ: -0.24, magDrop: new THREE.Vector3(0, -0.25, 0.02) };
}

function rifle(M) {
  const b = new Builder(M);
  b.box('parkerized', 0.044, 0.05, 0.22, 0, 0.012, -0.06, { round: 0.004 });     // lower
  b.box('parkerized', 0.05, 0.05, 0.3, 0, 0.06, -0.08, { round: 0.005 });        // upper
  b.box('steel', 0.006, 0.018, 0.06, 0.026, 0.06, -0.06);                         // port
  b.box('polymer', 0.06, 0.062, 0.3, 0, 0.055, -0.38, { round: 0.012 });        // handguard
  for (let i = 0; i < 8; i++) b.box('polymer', 0.062, 0.012, 0.018, 0, 0.04, -0.27 - i * 0.032);
  b.box('parkerized', 0.024, 0.008, 0.56, 0, 0.09, -0.22);                       // top rail
  for (let i = 0; i < 22; i++) b.box('parkerized', 0.026, 0.005, 0.008, 0, 0.096, 0.04 - i * 0.025);
  b.cyl('gunmetal', 0.009, 0.14, 0, 0.058, -0.6);                                 // barrel
  b.cyl('gunmetal', 0.016, 0.055, 0, 0.058, -0.69, { seg: 8 });                    // muzzle brake
  b.box('polymer', 0.03, 0.1, 0.044, 0, -0.04, 0.02, { round: 0.008, rx: 0.25 }); // grip
  b.box('parkerized', 0.006, 0.006, 0.06, 0, -0.018, -0.03); b.box('steel', 0.004, 0.018, 0.004, 0, -0.01, -0.02, { rx: 0.3 });
  b.cyl('parkerized', 0.016, 0.16, 0, 0.05, 0.1);                                  // buffer tube
  b.box('tan', 0.042, 0.08, 0.16, 0, 0.035, 0.2, { round: 0.012 });               // stock
  b.box('polymer', 0.044, 0.1, 0.02, 0, 0.025, 0.285, { round: 0.008 });
  b.cyl('polymer', 0.015, 0.07, 0, -0.005, -0.38, { vertical: true });             // vertical grip
  // holographic sight
  b.box('polymer', 0.034, 0.012, 0.075, 0, 0.1, -0.06, { round: 0.003 });
  // open window frames front and rear (sight line y=0.13 passes through both openings)
  for (const z of [-0.095, -0.03]) {
    b.box('polymer', 0.005, 0.046, 0.008, -0.0185, 0.128, z, { round: 0.0015 });
    b.box('polymer', 0.005, 0.046, 0.008, 0.0185, 0.128, z, { round: 0.0015 });
    b.box('polymer', 0.042, 0.005, 0.008, 0, 0.1485, z, { round: 0.0015 });
    b.box('polymer', 0.042, 0.004, 0.008, 0, 0.107, z);
  }
  b.box('polymer', 0.042, 0.005, 0.07, 0, 0.1525, -0.062);                       // hood
  b.box('polymer', 0.008, 0.01, 0.012, 0.022, 0.12, -0.05);                      // brightness buttons
  b.box('holoGlass', 0.032, 0.037, 0.0015, 0, 0.1285, -0.094);
  // reticle: ring + centre dot, emissive red, drawn on the glass
  { const ring = new THREE.TorusGeometry(0.0055, 0.00028, 6, 40); ring.translate(0, 0.13, -0.0932); b._push('body', 'dot', ring); }
  b.sphere('dot', 0.0006, 0, 0.13, -0.0932);
  b.box('parkerized', 0.028, 0.16, 0.07, 0, -0.07, -0.11, { round: 0.005, rx: -0.22, part: 'mag' });
  rightHand(b, 0, 0.0, 0.02, 0.25);
  leftHand(b, 0, 0.02, -0.38);
  return { groups: b.build({ mag: new THREE.Vector3(0, -0.0, -0.11), lhand: new THREE.Vector3(0, 0.02, -0.38) }),
    sight: new THREE.Vector3(0, 0.13, 0), muzzle: new THREE.Vector3(0, 0.058, -0.72), eject: new THREE.Vector3(0.03, 0.06, -0.06),
    hip: new THREE.Vector3(0.13, -0.16, -0.34), adsZ: -0.115, magDrop: new THREE.Vector3(0, -0.26, 0.05) };
}

function shotgun(M) {
  const b = new Builder(M);
  b.box('gunmetal', 0.05, 0.07, 0.22, 0, 0.035, -0.05, { round: 0.006 });        // receiver
  b.box('steel', 0.006, 0.025, 0.07, 0.026, 0.045, -0.05);
  b.cyl('gunmetal', 0.012, 0.52, 0, 0.058, -0.42);                                 // barrel
  b.cyl('gunmetal', 0.011, 0.42, 0, 0.026, -0.37);                                 // mag tube
  b.box('gunmetal', 0.012, 0.012, 0.03, 0, 0.042, -0.6);                           // clamp
  b.sphere('steel', 0.004, 0, 0.073, -0.665);                                      // bead
  b.box('gunmetal', 0.006, 0.006, 0.05, 0, -0.008, -0.025); b.box('steel', 0.004, 0.018, 0.004, 0, -0.002, -0.02, { rx: 0.3 });
  b.box('wood', 0.034, 0.085, 0.05, 0, -0.035, 0.05, { round: 0.01, rx: 0.5 });   // wrist
  b.box('wood', 0.042, 0.095, 0.26, 0, -0.015, 0.2, { round: 0.015, rx: -0.07 }); // stock
  b.box('polymer', 0.044, 0.105, 0.02, 0, -0.025, 0.33, { round: 0.006 });
  b.box('wood', 0.05, 0.05, 0.17, 0, 0.022, -0.33, { round: 0.015, part: 'pump' });
  for (let i = 0; i < 7; i++) b.box('wood', 0.052, 0.004, 0.006, 0, 0.022, -0.27 - i * 0.02, { part: 'pump' });
  b.cyl('shell', 0.0095, 0.05, 0.0, 0.0, 0.0, { part: 'shellIn' });
  rightHand(b, 0, 0.0, 0.03, 0.4);
  leftHand(b, 0, 0.03, -0.33, 'pump');
  return { groups: b.build({ pump: new THREE.Vector3(0, 0.022, -0.33), shellIn: new THREE.Vector3(0, 0, 0) }),
    sight: new THREE.Vector3(0, 0.077, 0), muzzle: new THREE.Vector3(0, 0.058, -0.68), eject: new THREE.Vector3(0.03, 0.05, -0.05),
    hip: new THREE.Vector3(0.13, -0.15, -0.35), adsZ: -0.22 };
}

function sniper(M) {
  const b = new Builder(M);
  b.cyl('gunmetal', 0.021, 0.24, 0, 0.045, -0.07);                                 // receiver
  b.cyl('gunmetal', 0.011, 0.56, 0, 0.045, -0.47, { r2: 0.009 });                  // barrel
  b.cyl('gunmetal', 0.016, 0.05, 0, 0.045, -0.77, { seg: 10 });
  b.box('polymer', 0.05, 0.06, 0.42, 0, 0.0, -0.2, { round: 0.012 });             // forend/chassis
  b.box('polymer', 0.032, 0.095, 0.045, 0, -0.045, 0.025, { round: 0.009, rx: 0.3 });
  b.box('polymer', 0.046, 0.1, 0.24, 0, 0.0, 0.2, { round: 0.014 });              // stock
  b.box('polymer', 0.036, 0.03, 0.12, 0, 0.06, 0.18, { round: 0.008 });           // cheek rest
  b.box('rubberish' in M ? 'rubberish' : 'polymer', 0.048, 0.115, 0.02, 0, 0.0, 0.33, { round: 0.007 });
  b.box('gunmetal', 0.006, 0.006, 0.05, 0, -0.012, -0.025); b.box('steel', 0.004, 0.018, 0.004, 0, -0.006, -0.02, { rx: 0.3 });
  // scope
  b.cyl('gunmetal', 0.017, 0.2, 0, 0.115, -0.07);
  b.cyl('gunmetal', 0.026, 0.07, 0, 0.115, -0.2, { r2: 0.018 });
  b.cyl('gunmetal', 0.023, 0.06, 0, 0.115, 0.045, { r2: 0.017 });
  b.cyl('glass', 0.022, 0.002, 0, 0.115, -0.236);
  b.cyl('gunmetal', 0.02, 0.025, 0, 0.14, -0.07, { vertical: true });               // turret
  b.box('gunmetal', 0.03, 0.05, 0.02, 0, 0.08, -0.13); b.box('gunmetal', 0.03, 0.05, 0.02, 0, 0.08, -0.01);
  // bolt
  b.cyl('steel', 0.012, 0.09, 0, 0.045, 0.0, { part: 'bolt' });
  b.cyl('steel', 0.005, 0.05, 0.03, 0.045, 0.03, { vertical: true, rz: Math.PI / 2, part: 'bolt' });
  b.sphere('steel', 0.01, 0.055, 0.045, 0.03, { part: 'bolt' });
  b.box('polymer', 0.026, 0.05, 0.07, 0, -0.035, -0.09, { round: 0.004, part: 'mag' });
  rightHand(b, 0, 0.0, 0.025, 0.3);
  leftHand(b, 0, 0.0, -0.3);
  return { groups: b.build({ bolt: new THREE.Vector3(0, 0.045, 0.0), mag: new THREE.Vector3(0, -0.01, -0.09), lhand: new THREE.Vector3(0, 0, -0.3) }),
    sight: new THREE.Vector3(0, 0.115, 0), muzzle: new THREE.Vector3(0, 0.045, -0.8), eject: new THREE.Vector3(0.03, 0.05, 0),
    hip: new THREE.Vector3(0.13, -0.16, -0.35), adsZ: -0.12, magDrop: new THREE.Vector3(0, -0.2, 0.03) };
}

function knife(M) {
  const b = new Builder(M);
  b.box('polymer', 0.022, 0.026, 0.11, 0, 0, 0.0, { round: 0.008 });
  b.box('gunmetal', 0.05, 0.012, 0.01, 0, 0.0, -0.058);
  const blade = new THREE.Shape(); blade.moveTo(0, 0.0); blade.lineTo(-0.18, 0.004); blade.quadraticCurveTo(-0.2, 0.006, -0.185, 0.02); blade.lineTo(0, 0.026); blade.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(blade, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 1 });
  g.rotateY(Math.PI / 2); g.translate(-0.002, -0.012, -0.062);
  b._push('body', 'steel', g);
  rightHand(b, 0, 0.0, 0.0, 0);
  return { groups: b.build({}), sight: new THREE.Vector3(), muzzle: new THREE.Vector3(0, 0, -0.2), eject: new THREE.Vector3(), hip: new THREE.Vector3(0.15, -0.2, -0.3), adsZ: -0.3 };
}

function grenade(M) {
  const b = new Builder(M);
  b.sphere('parkerized', 0.032, 0, 0, 0, { sy: 1.25 });
  b.cyl('steel', 0.012, 0.02, 0, 0.042, 0, { vertical: true });
  b.box('steel', 0.01, 0.07, 0.006, 0.016, 0.01, 0, { rz: -0.15 });
  return b.build({});
}

export const MODEL_BUILDERS = { pistol, smg, rifle, shotgun, sniper, knife };
export function buildGrenadeMesh(M, layer = 0) {
  const g = grenade(M).body;
  g.scale.setScalar(1.25);
  g.traverse((o) => { if (o.isMesh) { o.layers.set(layer); o.castShadow = layer === 0; } });
  return g;
}

/** first-person left hand holding a grenade (for the throw animation) */
export function buildThrowHand(M) {
  const b = new Builder(M);
  b.sphere('parkerized', 0.032, 0, 0, 0, { sy: 1.25 });
  b.cyl('steel', 0.012, 0.02, 0, 0.042, 0, { vertical: true });
  b.box('steel', 0.01, 0.07, 0.006, 0.016, 0.01, 0, { rz: -0.15 });
  b.sphere('steel', 0.009, -0.012, 0.055, 0.0, { sx: 1.4, sy: 0.4 });               // pin ring
  // gloved hand wrapped around it from below/behind
  b.box('glove', 0.07, 0.03, 0.075, 0.0, -0.04, 0.02, { round: 0.012, rx: 0.3 });
  for (let i = 0; i < 4; i++) b.capsule('glove', 0.0095, 0.03, -0.034, -0.02 + i * 0.0, -0.022 + i * 0.019, { rz: 0.5, rx: 0.1 });
  b.capsule('glove', 0.0105, 0.035, 0.03, 0.005, 0.02, { rx: Math.PI / 2 - 0.5, rz: -0.4 });
  b.limb('glove', new THREE.Vector3(0.0, -0.05, 0.05), new THREE.Vector3(-0.01, -0.09, 0.13), 0.032, 0.036);
  b.limb('sleeve', new THREE.Vector3(-0.01, -0.085, 0.115), new THREE.Vector3(-0.06, -0.3, 0.45), 0.046, 0.064);
  return b.build({}).body;
}
