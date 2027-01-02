// Procedural zombie bodies: anatomical SDF primitives (round cones, ellipsoids,
// smooth unions/subtractions) polygonized with surface nets at several LODs and
// automatically skinned to a humanoid skeleton.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ------------------------------------------------------------------ skeleton
// rest positions (world, character faces +Z, feet at y=0). Rest rotations are identity.
export const BONES = [
  ['hips', null, [0, 0.98, 0]],
  ['spine', 'hips', [0, 1.1, 0.0]],
  ['chest', 'spine', [0, 1.3, -0.01]],
  ['neck', 'chest', [0, 1.5, 0.0]],
  ['head', 'neck', [0, 1.6, 0.02]],
  ['jaw', 'head', [0, 1.645, 0.035]],
  ['clavL', 'chest', [0.03, 1.45, 0.0]],
  ['uarmL', 'clavL', [0.19, 1.44, -0.01]],
  ['farmL', 'uarmL', [0.225, 1.17, -0.025]],
  ['handL', 'farmL', [0.245, 0.935, -0.005]],
  ['clavR', 'chest', [-0.03, 1.45, 0.0]],
  ['uarmR', 'clavR', [-0.19, 1.44, -0.01]],
  ['farmR', 'uarmR', [-0.225, 1.17, -0.025]],
  ['handR', 'farmR', [-0.245, 0.935, -0.005]],
  ['thighL', 'hips', [0.1, 0.94, 0.0]],
  ['shinL', 'thighL', [0.11, 0.52, 0.01]],
  ['footL', 'shinL', [0.115, 0.09, -0.01]],
  ['thighR', 'hips', [-0.1, 0.94, 0.0]],
  ['shinR', 'thighR', [-0.11, 0.52, 0.01]],
  ['footR', 'shinR', [-0.115, 0.09, -0.01]],
];
export const BONE_INDEX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

// ------------------------------------------------------------------ SDF primitives
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function roundCone(a, b, ra, rb, bone, op = 'add', k = 0.035) { return { t: 'rc', a: v3(a), b: v3(b), ra, rb, bone, op, k }; }
function ellip(c, r, bone, op = 'add', k = 0.035) { return { t: 'el', c: v3(c), r: v3(r), bone, op, k }; }
function sphere(c, r, bone, op = 'add', k = 0.02) { return { t: 'el', c: v3(c), r: v3([r, r, r]), bone, op, k }; }

function halfSpace(h, op = 'sub', k = 0.01) { return { t: 'hs', h, bone: 'hips', op, k }; } // inside: y < h

function sdPrim(p, s) {
  if (s.t === 'hs') return p.y - s.h;
  if (s.t === 'rc') {
    // round cone (capsule with varying radius) — iq
    const bax = s.b.x - s.a.x, bay = s.b.y - s.a.y, baz = s.b.z - s.a.z;
    const pax = p.x - s.a.x, pay = p.y - s.a.y, paz = p.z - s.a.z;
    const l2 = bax * bax + bay * bay + baz * baz;
    let h = (pax * bax + pay * bay + paz * baz) / l2;
    h = Math.max(0, Math.min(1, h));
    const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (s.ra + (s.rb - s.ra) * h);
  }
  // ellipsoid (approx, iq)
  const x = (p.x - s.c.x), y = (p.y - s.c.y), z = (p.z - s.c.z);
  const k0 = Math.sqrt((x / s.r.x) ** 2 + (y / s.r.y) ** 2 + (z / s.r.z) ** 2);
  const k1 = Math.sqrt((x / (s.r.x * s.r.x)) ** 2 + (y / (s.r.y * s.r.y)) ** 2 + (z / (s.r.z * s.r.z)) ** 2);
  return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(s.r.x, s.r.y, s.r.z);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

// cheap deterministic 3D value noise for surface detail
function hash3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
    l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
}

// ------------------------------------------------------------------ variants
export const VARIANTS = {
  walker:   { height: 1.0, girth: 1.0, arm: 1.0, leg: 1.0, gaunt: 0.3, belly: 0.0, mouth: 0.6, legsMissing: false, hair: 0.2, growths: 0, female: 0, seed: 11 },
  runner:   { height: 1.03, girth: 0.82, arm: 1.06, leg: 1.04, gaunt: 1.0, belly: -0.3, mouth: 0.9, legsMissing: false, hair: 0.0, growths: 0, female: 0, seed: 23, barefoot: 1 },
  brute:    { height: 1.0, girth: 1.45, arm: 1.12, leg: 0.95, gaunt: 0.0, belly: 0.9, mouth: 0.5, legsMissing: false, hair: 0.0, growths: 3, female: 0, seed: 37 },
  crawler:  { height: 1.0, girth: 0.9, arm: 1.04, leg: 1.0, gaunt: 0.8, belly: 0.0, mouth: 1.0, legsMissing: true, hair: 0.4, growths: 0, female: 0, seed: 41 },
  screamer: { height: 1.02, girth: 0.78, arm: 1.08, leg: 1.02, gaunt: 0.9, belly: -0.2, mouth: 1.6, legsMissing: false, hair: 1.0, growths: 0, female: 1, seed: 53 },
  // St. Aldric's patients: bandaged, tubed, tagged (sculpted in Blender: kinds.py)
  patient:  { height: 1.0, girth: 0.8, arm: 1.05, leg: 1.0, gaunt: 1.0, belly: -0.3, mouth: 0.9, legsMissing: false, hair: 0.1, growths: 0, female: 0, seed: 71, barefoot: 1 },
  // Line 4's night shift: hi-vis vest, hard hat, cap lamp (sculpted in Blender: kinds.py; the lamp: caplamp.js)
  lineman:  { height: 1.0, girth: 1.06, arm: 1.0, leg: 1.0, gaunt: 0.3, belly: 0.1, mouth: 0.7, legsMissing: false, hair: 0.0, growths: 0, female: 0, seed: 107 },
  // the harbor's drowned: bloated, a foam life jacket grown over with barnacles and kelp (sculpted in Blender: kinds.py)
  drowned:  { height: 1.0, girth: 1.2, arm: 1.02, leg: 1.0, gaunt: 0.0, belly: 0.6, mouth: 0.8, legsMissing: false, hair: 0.2, growths: 0, female: 0, seed: 131, barefoot: 1 },
  // the living (escort NPCs): a quarantine-line soldier in CBRN kit: helmet, gas mask, plate carrier
  soldier:  { height: 1.01, girth: 1.04, arm: 1.0, leg: 1.0, gaunt: 0.0, belly: 0.0, mouth: 0, legsMissing: false, hair: 0.0, growths: 0, female: 0, seed: 83, human: 1, gear: 'soldier' },
  // Tess Hollis, the last nurse of St. Aldric: scrubs, surgical mask, theatre cap (sculpted in Blender: kinds.py)
  nurse:    { height: 0.95, girth: 0.86, arm: 1.0, leg: 1.0, gaunt: 0.0, belly: 0.0, mouth: 0, legsMissing: false, hair: 0.0, growths: 0, female: 1, seed: 29, human: 1 },
  // Captain Mara Okoye of Checkpoint Four, and Sergeant Reyes: helmet, dust scarf, plate carrier (sculpted in Blender: human.py)
  captain:  { height: 0.99, girth: 0.92, arm: 1.0, leg: 1.0, gaunt: 0.0, belly: 0.0, mouth: 0, legsMissing: false, hair: 0.0, growths: 0, female: 1, seed: 61, human: 1, gear: 'soldier' },
  // Marrow Creek's police, turned in their riot kit: helmet, raised visor, armour, shin guards (shield and baton: riotgear.js)
  riot:     { height: 1.02, girth: 1.1, arm: 1.0, leg: 1.0, gaunt: 0.15, belly: 0.25, mouth: 0.8, legsMissing: false, hair: 0.0, growths: 0, female: 0, seed: 97, gear: 'riot' },
  boss:     { height: 1.0, girth: 1.7, arm: 1.3, leg: 0.95, gaunt: 0.0, belly: 0.6, mouth: 1.2, legsMissing: false, hair: 0.0, growths: 9, female: 0, seed: 67, barefoot: 1 },
};

/** A-pose arm rig: arms angled out so they never fuse with the torso */
export function armAngle(V) { return 0.46 + 0.16 * Math.max(0, V.girth - 1); }
function armRig(V, s) {
  const g = V.girth, A = V.arm, F = V.female ? 0.86 : 1;
  const sx = (x) => x * (0.75 + 0.25 * g) * F;
  const a = armAngle(V), dx = Math.sin(a), dy = -Math.cos(a);
  const sh = [s * sx(0.19), 1.44, -0.01];
  const at = (L, z) => [sh[0] + s * dx * L, sh[1] + dy * L, z];
  return { sh, el: at(0.27 * A, -0.025), wr: at(0.505 * A, -0.005), hand: at(0.57 * A, 0.0), mid: (t, L) => at(L * t, -0.02), dir: [s * dx, dy, 0], a };
}

/** canonical joint positions (before height scaling) consistent with buildPrims */
export function jointPositions(V) {
  const g = V.girth, A = V.arm;
  const F = V.female ? 0.86 : 1;
  const sx = (x) => x * (0.75 + 0.25 * g) * F;
  const J = {};
  for (const [name, , p] of BONES) J[name] = [...p];
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    J['clav' + L] = [s * 0.03, 1.45, 0];
    const ar = armRig(V, s);
    J['uarm' + L] = ar.sh; J['farm' + L] = ar.el; J['hand' + L] = ar.wr;
    J['thigh' + L] = [s * 0.098 * Math.sqrt(g), 0.93, 0.0];
    J['shin' + L] = [s * 0.11, 0.52, 0.012];
    J['foot' + L] = [s * 0.115, 0.095, -0.012];
  }
  return J;
}

function buildPrims(V) {
  const g = V.girth, P = [];
  const F = V.female ? 0.86 : 1; // shoulder width factor
  const sx = (x) => x * (0.75 + 0.25 * g) * F;
  // torso
  P.push(ellip([0, 0.955, -0.005], [0.165 * g * (V.female ? 1.08 : 1), 0.11, 0.115 * g], 'hips', 'add', 0.05));
  P.push(sphere([0.075 * g, 0.905, -0.07], 0.085 * Math.sqrt(g), 'hips', 'add', 0.04));
  P.push(sphere([-0.075 * g, 0.905, -0.07], 0.085 * Math.sqrt(g), 'hips', 'add', 0.04));
  P.push(roundCone([0, 1.0, 0.0], [0, 1.2, 0.0], 0.13 * g, 0.135 * g, 'spine', 'add', 0.06));
  if (V.belly > 0) P.push(ellip([0, 1.07, 0.06 * V.belly], [0.15 * g, 0.13, 0.1 + 0.08 * V.belly], 'spine', 'add', 0.08));
  P.push(ellip([0, 1.32, 0.0], [sx(0.175) * Math.max(1, g * 0.92), 0.17, 0.115 * g], 'chest', 'add', 0.06));
  if (V.female) { for (const s of [1, -1]) P.push(sphere([s * 0.07, 1.31, 0.085], 0.055, 'chest', 'add', 0.04)); }
  else for (const s of [1, -1]) P.push(ellip([s * 0.075 * g, 1.35, 0.06 * g], [0.075 * g, 0.06, 0.05], 'chest', 'add', 0.04)); // pecs
  P.push(roundCone([sx(0.17), 1.44, -0.015], [sx(-0.17), 1.44, -0.015], 0.062 * Math.sqrt(g), 0.062 * Math.sqrt(g), 'chest', 'add', 0.05)); // shoulder girdle
  for (const s of [1, -1]) P.push(sphere([s * sx(0.175), 1.43, -0.01], 0.07 * Math.sqrt(g), s > 0 ? 'uarmL' : 'uarmR', 'add', 0.04)); // deltoids
  // trapezius
  P.push(roundCone([0, 1.5, -0.03], [sx(0.12), 1.44, -0.03], 0.04 * g, 0.035 * g, 'chest', 'add', 0.05));
  P.push(roundCone([0, 1.5, -0.03], [sx(-0.12), 1.44, -0.03], 0.04 * g, 0.035 * g, 'chest', 'add', 0.05));
  // neck & head
  P.push(roundCone([0, 1.46, -0.005], [0, 1.6, 0.015], 0.058 * Math.sqrt(g), 0.05, 'neck', 'add', 0.04));
  P.push(ellip([0, 1.705, 0.005], [0.083, 0.102, 0.1], 'head', 'add', 0.03));       // cranium
  P.push(ellip([0, 1.64, 0.035], [0.066, 0.06, 0.075], 'head', 'add', 0.03));        // midface
  const mo = V.mouth;
  P.push(ellip([0, 1.605 - 0.012 * mo, 0.05], [0.058, 0.035, 0.06], 'jaw', 'add', 0.03)); // jaw
  P.push(sphere([0, 1.585 - 0.016 * mo, 0.082], 0.022, 'jaw', 'add', 0.02));        // chin
  P.push(roundCone([0, 1.69, 0.098], [0, 1.655, 0.115], 0.01, 0.016, 'head', 'add', 0.012)); // nose
  P.push(roundCone([-0.044, 1.716, 0.083], [0.044, 1.716, 0.083], 0.016, 0.016, 'head', 'add', 0.02)); // brow ridge
  for (const s of [1, -1]) {
    P.push(sphere([s * 0.05, 1.672, 0.07], 0.024, 'head', 'add', 0.02)); // cheekbones
    P.push(ellip([s * 0.083, 1.68, 0.0], [0.011, 0.03, 0.019], 'head', 'add', 0.008)); // ears
    P.push(sphere([s * 0.032, 1.692, 0.1], 0.021, 'head', 'sub', 0.012)); // eye sockets
    if (!V.human) P.push(sphere([s * 0.045, 1.645, 0.09], 0.02, 'head', 'sub', 0.025)); // sunken cheeks
  }
  // lips and nostrils come after the sockets are carved (eyelids are explicit geometry)
  for (const s of [1, -1]) {
    P.push(sphere([s * 0.0075, 1.6555, 0.113], 0.0042, 'head', 'sub', 0.003)); // nostrils
  }
  P.push(roundCone([-0.021, 1.6345 - 0.002 * mo, 0.1015], [0.021, 1.6345 - 0.002 * mo, 0.1015], 0.0055, 0.0055, 'head', 'post', 0.008)); // upper lip
  P.push(sphere([0, 1.636 - 0.002 * mo, 0.106], 0.006, 'head', 'post', 0.006)); // philtrum / cupid's bow
  P.push(roundCone([-0.019, 1.6035 - 0.022 * mo, 0.097], [0.019, 1.6035 - 0.022 * mo, 0.097], 0.0062, 0.0062, 'jaw', 'post', 0.008)); // lower lip
  // mouth cavity (open)
  if (!V.human) P.push(ellip([0, 1.622 - 0.008 * mo, 0.1], [0.026 + 0.004 * mo, 0.008 + 0.012 * mo, 0.04], 'jaw', 'sub', 0.008));
  else P.push(roundCone([-0.019, 1.619, 0.104], [0.019, 1.619, 0.104], 0.0018, 0.0018, 'jaw', 'sub', 0.003)); // closed mouth: just the lip line
  if (V.mouth > 1.3) P.push(ellip([0, 1.6, 0.09], [0.034, 0.03, 0.05], 'jaw', 'sub', 0.01)); // screamer: unhinged jaw
  // arms (A-pose)
  const A = V.arm;
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    const ar = armRig(V, s);
    P.push(roundCone(ar.sh, ar.el, 0.05 * g, 0.038 * Math.sqrt(g), 'uarm' + L, 'add', 0.03));
    P.push(roundCone(ar.mid(0.2, 0.27 * A), ar.mid(0.7, 0.27 * A), 0.046 * g, 0.04 * g, 'uarm' + L, 'add', 0.03)); // biceps/triceps
    P.push(roundCone(ar.el, ar.wr, 0.038 * Math.sqrt(g), 0.026 * Math.sqrt(g), 'farm' + L, 'add', 0.025));
    const fm0 = [ar.el[0] + (ar.wr[0] - ar.el[0]) * 0.12, ar.el[1] + (ar.wr[1] - ar.el[1]) * 0.12, -0.02];
    const fm1 = [ar.el[0] + (ar.wr[0] - ar.el[0]) * 0.5, ar.el[1] + (ar.wr[1] - ar.el[1]) * 0.5, -0.015];
    P.push(roundCone(fm0, fm1, 0.037 * g, 0.03 * g, 'farm' + L, 'add', 0.03)); // forearm muscle
    // palm (fingers are explicit geometry)
    P.push(roundCone(ar.wr, ar.hand, 0.022, 0.024, 'hand' + L, 'add', 0.02));
    // flat palm: wide front-to-back, thin across, reaching the knuckles
    const kn = [ar.hand[0] + ar.dir[0] * 0.022, ar.hand[1] + ar.dir[1] * 0.022, 0];
    P.push(roundCone([kn[0], kn[1], -0.022], [kn[0], kn[1], 0.026], 0.013, 0.013, 'hand' + L, 'add', 0.02)); // knuckle line
    P.push(roundCone([ar.wr[0] * 0.7 + kn[0] * 0.3, ar.wr[1] * 0.7 + kn[1] * 0.3, -0.016], [ar.wr[0] * 0.7 + kn[0] * 0.3, ar.wr[1] * 0.7 + kn[1] * 0.3, 0.022], 0.017, 0.017, 'hand' + L, 'add', 0.025));
  }
  // legs
  const Lg = V.leg;
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    const hip = [s * 0.098 * Math.sqrt(g), 0.93, 0.0], knee = [s * 0.11, 0.52, 0.012], ank = [s * 0.115, 0.095, -0.012];
    P.push(roundCone(hip, knee, 0.088 * g, 0.054 * Math.sqrt(g), 'thigh' + L, 'add', 0.04));
    P.push(ellip([s * 0.105 * Math.sqrt(g), 0.76, 0.02], [0.07 * g, 0.15, 0.07 * g], 'thigh' + L, 'add', 0.04)); // quads
    if (!V.legsMissing) {
      P.push(roundCone(knee, ank, 0.05 * Math.sqrt(g), 0.032, 'shin' + L, 'add', 0.03));
      P.push(ellip([s * 0.115, 0.36, -0.03], [0.045 * Math.sqrt(g), 0.1, 0.05 * Math.sqrt(g)], 'shin' + L, 'add', 0.04)); // calf
      const ft = 'foot' + L;
      P.push(roundCone([s * 0.115, 0.1, -0.02], [s * 0.115, 0.14, -0.015], 0.036, 0.04, ft, 'add', 0.03)); // ankle
      P.push(sphere([s * 0.116, 0.045, -0.04], 0.042, ft, 'add', 0.03)); // heel
      if (V.barefoot) {
        P.push(ellip([s * 0.118, 0.042, 0.035], [0.04, 0.036, 0.085], ft, 'add', 0.03)); // arch / instep
        P.push(ellip([s * 0.122, 0.022, 0.105], [0.043, 0.02, 0.035], ft, 'add', 0.02)); // ball of the foot
        for (let t = 0; t < 5; t++) { // toes, big toe on the inside
          const tx = s * (0.103 + t * 0.0085) + (t === 0 ? -s * 0.004 : 0), tl = t === 0 ? 0.03 : 0.024 - t * 0.0025;
          P.push(roundCone([tx, 0.017, 0.125], [tx, 0.012, 0.125 + tl], t === 0 ? 0.011 : 0.0075 - t * 0.0006, t === 0 ? 0.01 : 0.0065 - t * 0.0006, ft, 'add', 0.006));
        }
      } else {
        // shoe: rounded toe box, instep, and a welt that the flat sole cuts below
        P.push(ellip([s * 0.118, 0.05, 0.035], [0.047, 0.048, 0.095], ft, 'add', 0.03));
        P.push(ellip([s * 0.121, 0.034, 0.112], [0.047, 0.034, 0.055], ft, 'add', 0.025));
        P.push(roundCone([s * 0.116, 0.016, -0.055], [s * 0.121, 0.016, 0.15], 0.022, 0.026, ft, 'add', 0.02)); // welt
      }
    } else {
      // ragged stump just below the knee
      P.push(roundCone(knee, [s * 0.112, 0.38, 0.0], 0.052, 0.045, 'shin' + L, 'add', 0.03));
    }
  }
  if (!V.legsMissing) P.push(halfSpace(0.0035, 'sub', 0.006)); // flat soles
  // gaunt ribs: subtract grooves between ribs on the flanks
  if (V.gaunt > 0.5) {
    for (let i = 0; i < 6; i++) {
      const y = 1.42 - i * 0.045;
      for (const s of [1, -1]) P.push(roundCone([s * 0.06, y, 0.11], [s * 0.17, y - 0.03, 0.02], 0.007, 0.007, 'chest', 'sub', 0.012));
    }
  }
  // tumorous growths for brute/boss
  for (let i = 0; i < V.growths; i++) {
    const a = i * 2.39 + 0.5, h = 1.25 + (i % 3) * 0.1;
    P.push(sphere([Math.cos(a) * 0.17 * g, h, -0.06 - Math.abs(Math.sin(a)) * 0.08], 0.05 + (i % 4) * 0.018, i % 2 ? 'chest' : 'spine', 'add', 0.05));
  }
  return P;
}

/** lower bound on a primitive's distance (0 when unknown) */
const lb = (q, s) => { if (!s.bc) return -1e9; const x = q.x - s.bc.x, y = q.y - s.bc.y, z = q.z - s.bc.z; return Math.sqrt(x * x + y * y + z * z) - s.br; };
function bound(s) {
  if (s.t === 'rc') { s.bc = s.a.clone().add(s.b).multiplyScalar(0.5); s.br = s.a.distanceTo(s.b) / 2 + Math.max(s.ra, s.rb); }
  else if (s.t === 'el') { s.bc = s.c.clone(); s.br = Math.max(s.r.x, s.r.y, s.r.z); }
}

function makeSDF(V) {
  const prims = buildPrims(V);
  prims.forEach(bound);
  const adds = prims.filter((p) => p.op === 'add'), subs = prims.filter((p) => p.op === 'sub' && p.t !== 'hs'), cuts = prims.filter((p) => p.t === 'hs'), post = prims.filter((p) => p.op === 'post');
  const H = V.height;
  const seedOff = V.seed * 7.31;
  const fn = (p) => {
    // un-scale into canonical space
    const q = { x: p.x, y: p.y / H, z: p.z };
    let d = 1e9;
    // bounding-sphere culling: a primitive further than d + k cannot change a smooth union,
    // and one further than k - d cannot change a smooth subtraction
    for (const s of adds) { if (lb(q, s) > d + s.k) continue; d = smin(d, sdPrim(q, s), s.k); }
    for (const s of subs) { if (lb(q, s) > s.k - d) continue; d = smax(d, -sdPrim(q, s), s.k); }
    for (const s of post) { if (lb(q, s) > d + s.k) continue; d = smin(d, sdPrim(q, s), s.k); }
    // skin surface detail: wrinkles / decay bumps
    const n = vnoise(q.x * 38 + seedOff, q.y * 38, q.z * 38) - 0.5;
    d += n * 0.0022 + (vnoise(q.x * 9 + seedOff, q.y * 9 + 3, q.z * 9) - 0.5) * 0.006;
    for (const s of cuts) d = smax(d, -sdPrim(q, s), s.k);
    return d;
  };
  return { fn, prims, adds: adds.concat(post) };
}

// ------------------------------------------------------------------ surface nets
function surfaceNets(fn, bmin, bmax, h) {
  const nx = Math.ceil((bmax.x - bmin.x) / h) + 1, ny = Math.ceil((bmax.y - bmin.y) / h) + 1, nz = Math.ceil((bmax.z - bmin.z) / h) + 1;
  const field = new Float32Array(nx * ny * nz);
  const p = { x: 0, y: 0, z: 0 };
  // coarse pass (every C samples) then refine only near the surface
  const C = 4;
  const cx = Math.ceil((nx - 1) / C) + 1, cy = Math.ceil((ny - 1) / C) + 1, cz = Math.ceil((nz - 1) / C) + 1;
  const coarse = new Float32Array(cx * cy * cz);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    p.x = bmin.x + i * C * h; p.y = bmin.y + j * C * h; p.z = bmin.z + k * C * h;
    coarse[i + cx * (j + cy * k)] = fn(p);
  }
  const band = C * h * 1.9;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const fi = i / C, fj = j / C, fk = k / C;
    const i0 = Math.min(cx - 2, Math.floor(fi)), j0 = Math.min(cy - 2, Math.floor(fj)), k0 = Math.min(cz - 2, Math.floor(fk));
    const tx = fi - i0, ty = fj - j0, tz = fk - k0;
    const c = (a, b, d) => coarse[(i0 + a) + cx * ((j0 + b) + cy * (k0 + d))];
    const v = ((c(0, 0, 0) * (1 - tx) + c(1, 0, 0) * tx) * (1 - ty) + (c(0, 1, 0) * (1 - tx) + c(1, 1, 0) * tx) * ty) * (1 - tz)
            + ((c(0, 0, 1) * (1 - tx) + c(1, 0, 1) * tx) * (1 - ty) + (c(0, 1, 1) * (1 - tx) + c(1, 1, 1) * tx) * ty) * tz;
    if (Math.abs(v) > band) { field[i + nx * (j + ny * k)] = v; continue; }
    p.x = bmin.x + i * h; p.y = bmin.y + j * h; p.z = bmin.z + k * h;
    field[i + nx * (j + ny * k)] = fn(p);
  }
  const vidx = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const F = (i, j, k) => field[i + nx * (j + ny * k)];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { const [a, b, d] = corners[c]; cv[c] = F(i + a, j + b, k + d); if (cv[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [e0, e1] of edges) {
      const a = cv[e0], b = cv[e1];
      if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      const c0 = corners[e0], c1 = corners[e1];
      sx += c0[0] + (c1[0] - c0[0]) * t; sy += c0[1] + (c1[1] - c0[1]) * t; sz += c0[2] + (c1[2] - c0[2]) * t; n++;
    }
    vidx[i + nx * (j + ny * k)] = pos.length / 3;
    pos.push(bmin.x + (i + sx / n) * h, bmin.y + (j + sy / n) * h, bmin.z + (k + sz / n) * h);
  }
  const idx = [];
  const V = (i, j, k) => vidx[i + nx * (j + ny * k)];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = F(i, j, k) < 0;
    // x edge
    if (a !== (F(i + 1, j, k) < 0)) {
      const q = [V(i, j - 1, k - 1), V(i, j, k - 1), V(i, j, k), V(i, j - 1, k)];
      if (q.every((v) => v >= 0)) a ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    if (a !== (F(i, j + 1, k) < 0)) {
      const q = [V(i - 1, j, k - 1), V(i, j, k - 1), V(i, j, k), V(i - 1, j, k)];
      if (q.every((v) => v >= 0)) a ? idx.push(q[0], q[2], q[1], q[0], q[3], q[2]) : idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
    if (a !== (F(i, j, k + 1) < 0)) {
      const q = [V(i - 1, j - 1, k), V(i, j - 1, k), V(i, j, k), V(i - 1, j, k)];
      if (q.every((v) => v >= 0)) a ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos, idx };
}

// ------------------------------------------------------------------ assembly
function skinWeights(pts, sdf, H) {
  const n = pts.length / 3;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const nb = BONES.length;
  const d = new Float32Array(nb);
  const q = { x: 0, y: 0, z: 0 };
  for (let v = 0; v < n; v++) {
    q.x = pts[v * 3]; q.y = pts[v * 3 + 1] / H; q.z = pts[v * 3 + 2];
    d.fill(1e9);
    for (const s of sdf.adds) {
      const bi = BONE_INDEX[s.bone];
      d[bi] = Math.min(d[bi], sdPrim(q, s));
    }
    const w = [];
    for (let b = 0; b < nb; b++) if (d[b] < 1e8) w.push([b, Math.exp(-Math.max(d[b], 0) / 0.022)]);
    w.sort((a, b) => b[1] - a[1]);
    let tot = 0; for (let k = 0; k < 4 && k < w.length; k++) tot += w[k][1];
    for (let k = 0; k < 4; k++) {
      if (k < w.length && tot > 0) { si[v * 4 + k] = w[k][0]; sw[v * 4 + k] = w[k][1] / tot; }
    }
  }
  return { si, sw };
}

function addPart(geo, part, boneName, out) {
  // explicit sub-geometry rigidly attached to a bone
  const p = geo.attributes.position, nrm = geo.attributes.normal;
  const bi = BONE_INDEX[boneName];
  const base = out.pos.length / 3;
  for (let i = 0; i < p.count; i++) {
    out.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    out.nrm.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
    out.si.push(bi, 0, 0, 0); out.sw.push(1, 0, 0, 0);
    out.part.push(part);
  }
  const ix = geo.index ? geo.index.array : [...Array(p.count).keys()];
  for (const i of ix) out.idx.push(base + i);
}

/** strand clumps grown from the scalp, draped by gravity and kept out of the body SDF */
function hair(V, out, lod, fn) {
  if (V.hair < 0.35 || lod > 1) return; // thin hair is painted stubble only
  const H = V.height, long = V.hair > 0.6;
  let sd = V.seed * 977 + 13; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const n = Math.round((long ? 150 : 70) * V.hair * (lod === 0 ? 1 : 0.45));
  const q = { x: 0, y: 0, z: 0 };
  const F = (x, y, z) => { q.x = x; q.y = y; q.z = z; return fn(q); };
  const radial = lod === 0 ? 5 : 3;
  for (let c = 0; c < n; c++) {
    // root on the scalp: crown, sides and back, never the face; patchy when short
    const th = rnd() * Math.PI * 2, ph = Math.acos(1 - rnd() * 1.15);
    let dx = Math.sin(ph) * Math.sin(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.cos(th);
    if (dz > 0.35 && dy < 0.8) { dz = -dz * 0.5; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; }
    if (!long && vnoise(dx * 3 + 7, dy * 3, dz * 3) < 0.45) continue; // bald patches
    const cen = [0, 1.705 * H, 0.005], rr = [0.083, 0.102 * H, 0.1];
    let p = [cen[0] + dx * rr[0], cen[1] + dy * rr[1], cen[2] + dz * rr[2]];
    // pull the root onto the surface
    for (let i = 0; i < 6; i++) { const d = F(p[0], p[1], p[2]); p = [p[0] - dx * d, p[1] - dy * d, p[2] - dz * d]; }
    const len = long ? 0.16 + rnd() * 0.2 : 0.025 + rnd() * 0.04, segs = long ? 9 : 3, sl = len / segs;
    const r0 = (long ? 0.0052 : 0.0045) * (0.6 + rnd() * 0.7), flat = 0.3 + rnd() * 0.25;
    const pts = [p.slice()];
    // long hair leaves the scalp at an angle; short matted hair lies flat toward the back
    let dir = long ? [dx * 0.8, dy * 0.8 - 0.2, dz * 0.8] : [dx * 0.25, dy * 0.25 - 0.45, dz * 0.25 - 0.5];
    for (let i = 1; i <= segs; i++) {
      // stiff near the root, then gravity takes over; wet clumps curl a little
      const gk = Math.min(1, i / (long ? 3 : 6));
      dir = [dir[0] * (1 - gk * 0.5) + (rnd() - 0.5) * 0.25, dir[1] * (1 - gk * 0.5) - gk * 0.9, dir[2] * (1 - gk * 0.5) + (rnd() - 0.5) * 0.25 - gk * 0.08];
      const dl = Math.hypot(...dir); dir = dir.map((v) => v / dl);
      let np = [pts[i - 1][0] + dir[0] * sl, pts[i - 1][1] + dir[1] * sl, pts[i - 1][2] + dir[2] * sl];
      // stay just outside the skin
      const rad = r0 * (1 - i / segs * 0.8) + 0.003;
      for (let k = 0; k < 4; k++) {
        const d = F(np[0], np[1], np[2]);
        if (d >= rad) break;
        const e = 0.004, gx = F(np[0] + e, np[1], np[2]) - d, gy = F(np[0], np[1] + e, np[2]) - d, gz = F(np[0], np[1], np[2] + e) - d, gl = Math.hypot(gx, gy, gz) || 1;
        np = [np[0] + gx / gl * (rad - d), np[1] + gy / gl * (rad - d), np[2] + gz / gl * (rad - d)];
      }
      // keep the segment length after the push
      const v = [np[0] - pts[i - 1][0], np[1] - pts[i - 1][1], np[2] - pts[i - 1][2]], vl = Math.hypot(...v) || 1;
      np = [pts[i - 1][0] + v[0] / vl * sl, pts[i - 1][1] + v[1] / vl * sl, pts[i - 1][2] + v[2] / vl * sl];
      dir = v.map((x) => x / vl);
      pts.push(np);
    }
    // tapered, flattened tube along the chain
    const pos = [], nrm = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      // flatten against the head: the wide side faces outward
      const out0 = new THREE.Vector3(pts[i][0] - cen[0], pts[i][1] - cen[1] - 0.05, pts[i][2] - cen[2]).normalize();
      const B = new THREE.Vector3().crossVectors(T, out0).normalize(), N = new THREE.Vector3().crossVectors(B, T);
      const rad = r0 * Math.pow(1 - i / (pts.length - 1) * 0.85, 0.8);
      for (let j = 0; j < radial; j++) {
        const an = j / radial * Math.PI * 2, cx = Math.cos(an), cy = Math.sin(an);
        const o = new THREE.Vector3().addScaledVector(B, cx * rad).addScaledVector(N, cy * rad * flat);
        pos.push(pts[i][0] + o.x, pts[i][1] + o.y, pts[i][2] + o.z);
        const nn = new THREE.Vector3().addScaledVector(B, cx * flat).addScaledVector(N, cy).normalize();
        nrm.push(nn.x, nn.y, nn.z);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + (j + 1) % radial, c2 = a + radial, d = b + radial;
      idx.push(a, c2, b, b, c2, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setIndex(idx);
    addPart(g, 4, 'head', out);
  }
}

/** per-vertex ambient occlusion from the body SDF: armpits, groin, mouth, eye sockets, between fingers */
function bakeAO(out, fn) {
  const n = out.pos.length / 3, ao = new Float32Array(n), q = { x: 0, y: 0, z: 0 };
  const steps = [0.012, 0.03, 0.06, 0.1];
  for (let v = 0; v < n; v++) {
    const x = out.pos[v * 3], y = out.pos[v * 3 + 1], z = out.pos[v * 3 + 2];
    const nx = out.nrm[v * 3], ny = out.nrm[v * 3 + 1], nz = out.nrm[v * 3 + 2];
    // detail parts sit on the surface, so start from where the body field says they are
    q.x = x; q.y = y; q.z = z; const d0 = Math.max(0, fn(q));
    let occ = 0, wsum = 0;
    for (let i = 0; i < steps.length; i++) {
      const t = steps[i];
      q.x = x + nx * t; q.y = y + ny * t; q.z = z + nz * t;
      const d = fn(q), w = 1 / (1 + i);
      occ += Math.max(0, (t + d0 - d) / t) * w; wsum += w;
    }
    ao[v] = Math.max(0.12, 1 - occ / wsum * 1.1);
  }
  return ao;
}

function details(V, out, lod) {
  const H = V.height, g = V.girth;
  const seg = lod === 0 ? 6 : 4;
  // fingers: three jointed, tapered segments curling toward the palm (which faces the thigh in
  // the A-pose), knuckles at the joints, the thumb set forward; the tips are their own part
  let fs = V.seed * 53 + 3; const fr = () => ((fs = (fs * 16807) % 2147483647) / 2147483647);
  const seg3 = (a0, dir, inw, len, r0, curl, side, tipPart) => {
    let p = a0.clone(), d = dir.clone();
    const ax = new THREE.Vector3().crossVectors(d, inw).normalize(); // curl axis
    const L = [0.44, 0.31, 0.25], R = [r0, r0 * 0.88, r0 * 0.76];
    for (let k = 0; k < 3; k++) {
      d.applyAxisAngle(ax, -curl[k]);
      const l = len * L[k];
      const g = new THREE.CapsuleGeometry(R[k], l, 3, seg);
      // capsule along +y -> along d
      g.translate(0, l / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      g.translate(p.x, p.y, p.z);
      addPart(g, k === 2 ? tipPart : 3, side, out);
      p.addScaledVector(d, l);
    }
  };
  for (const s of [1, -1]) {
    const ar = armRig(V, s), side = s > 0 ? 'handL' : 'handR';
    const sg = Math.sqrt(g);
    const dir = new THREE.Vector3(ar.dir[0], ar.dir[1], 0).normalize();
    const inw = new THREE.Vector3(-s * Math.cos(ar.a), -Math.sin(ar.a), 0).normalize();
    const base = new THREE.Vector3(ar.hand[0] + ar.dir[0] * 0.028, (ar.hand[1] + ar.dir[1] * 0.028) * H, 0);
    const fingers = [[0.024, 0.07], [0.008, 0.08], [-0.008, 0.076], [-0.023, 0.062]];
    fingers.forEach(([fz, len], i) => {
      const spread = dir.clone().addScaledVector(new THREE.Vector3(0, 0, 1), fz * 1.6).normalize();
      const a0 = base.clone().addScaledVector(dir, -0.004 * Math.abs(i - 1.5)); a0.z = fz;
      const c = 0.32 + i * 0.07 + fr() * 0.25;
      seg3(a0, spread, inw, len, 0.0094 * sg, [c * 0.7, c, c * 0.8], side, 5);
    });
    // thumb: from the heel of the hand, forward and across the palm
    const tb = base.clone().addScaledVector(dir, -0.035).addScaledVector(inw, 0.012); tb.z = 0.03;
    const td = dir.clone().multiplyScalar(0.55).add(new THREE.Vector3(0, 0, 0.75)).addScaledVector(inw, 0.35).normalize();
    seg3(tb, td, inw, 0.062, 0.0108 * sg, [0.1, 0.35, 0.3], side, 5);
  }
  if (V.gear) gear(V, out, lod);
  if (lod > 1) return;
  // eyes
  for (const s of [1, -1]) {
    const e = new THREE.SphereGeometry(0.0135, lod === 0 ? 14 : 8, lod === 0 ? 10 : 6);
    e.translate(s * 0.032, 1.692 * H, 0.094);
    addPart(e, 1, 'head', out);
  }
  // eyelids: thin skin caps over the eyeballs (too fine for the voxel grid), drooping over
  // the pupil, with a rounded margin; the lower lid sags
  const er = 0.0135, lseg = lod === 0 ? 18 : 10;
  for (const s of [1, -1]) {
    const c = [s * 0.032, 1.692 * H, 0.094];
    const lid = (thLen, tilt, R, up) => {
      const g = new THREE.SphereGeometry(R, lseg, 6, 0, Math.PI * 2, 0, thLen);
      const rim = new THREE.TorusGeometry(R * Math.sin(thLen), 0.0016, 5, lseg);
      rim.rotateX(Math.PI / 2); rim.translate(0, R * Math.cos(thLen), 0);
      for (const p of [g, rim]) {
        if (!up) p.rotateX(Math.PI);
        p.rotateX(tilt); p.rotateY(s * 0.15); p.translate(c[0], c[1], c[2]);
        addPart(p, 0, 'head', out);
      }
    };
    if (V.human) { lid(1.02, -0.12, er * 1.09, true); lid(0.9, 0.12, er * 1.07, false); }   // alert, open eyes
    else {
      lid(1.3, -0.19, er * 1.09, true);  // upper: edge just above the pupil at the front
      lid(1.05, 0.2, er * 1.07, false);  // lower: sagging below the iris
    }
  }
  if (V.human) return; // closed mouth: no teeth to show
  // teeth (upper on head, lower on jaw): rounded crowns of uneven size and tilt, some missing,
  // canines longer
  const mo = V.mouth;
  let ts = V.seed * 31 + 7; const tr = () => ((ts = (ts * 16807) % 2147483647) / 2147483647);
  const tooth = (w, h, d) => { const g = new THREE.CapsuleGeometry(w * 0.5, Math.max(0.0005, h - w), 2, lod === 0 ? 6 : 4); g.scale(1, 1, d / w); return g; };
  for (let i = 0; i < 10; i++) {
    const a = (i / 9 - 0.5) * 2.2;
    const tx = Math.sin(a) * 0.026, tz = 0.1 + Math.cos(a) * 0.012 - 0.012;
    const canine = i === 2 || i === 7, front = i >= 3 && i <= 6;
    if (tr() > 0.12) {
      const h = (front ? 0.012 : canine ? 0.014 : 0.009) * (0.85 + tr() * 0.3);
      const up = tooth(front ? 0.0068 : 0.0058, h, 0.0045);
      up.rotateZ((tr() - 0.5) * 0.35); up.rotateX((tr() - 0.5) * 0.3); up.rotateY(-a);
      up.translate(tx, (1.627 - 0.002 * mo + 0.002 - (h - 0.012) * 0.5) * H, tz); addPart(up, 2, 'head', out);
    }
    if (i % 4 !== 1 && tr() > 0.1) {
      const h = (canine ? 0.011 : 0.0085) * (0.85 + tr() * 0.3);
      const lo = tooth(0.0054, h, 0.0042);
      lo.rotateZ((tr() - 0.5) * 0.4); lo.rotateX((tr() - 0.5) * 0.3); lo.rotateY(-a);
      lo.translate(tx * 0.95, (1.612 - 0.017 * mo) * H, tz - 0.002); addPart(lo, 2, 'jaw', out);
    }
  }
}

/**
 * Soldier kit as explicit geometry. Parts: 6 hard gear (helmet, plates, pouches, filter),
 * 7 lens glass, 8 black rubber (the mask). Rigid on head / chest / spine / shins.
 */
function riotGear(V, out, lod) {
  const H = V.height, g = V.girth, hi = lod === 0 ? 1 : lod === 1 ? 0.75 : 0.45;
  const n = (k) => Math.max(5, Math.round(k * hi));
  const at = (geo, x, y, z) => { geo.translate(x, y * H, z); return geo; };
  const rbox = (w, h, d, r) => { const g = new RoundedBoxGeometry(w, h, d, lod === 0 ? 3 : 2, r); return g.index ? g.toNonIndexed() : g; };
  // helmet: a full-cut shell that comes down over the ears and the back of the skull
  const shell = new THREE.SphereGeometry(0.128, n(30), n(18), 0, Math.PI * 2, 0, Math.PI * 0.6);
  shell.scale(1.0, 0.95, 1.12); shell.rotateX(-0.2);
  addPart(at(shell, 0, 1.712, -0.012), 6, 'head', out);
  const rim = new THREE.TorusGeometry(0.124, 0.008, 6, n(32)); rim.rotateX(Math.PI / 2); rim.scale(1.0, 1, 1.12);
  rim.translate(0, -Math.cos(Math.PI * 0.6) * 0.128 * 0.95, 0); rim.rotateX(-0.2);
  addPart(at(rim, 0, 1.712, -0.012), 8, 'head', out);
  // visor, flipped up: a smoked arc above the brow on its two pivots
  const vis = new THREE.CylinderGeometry(0.142, 0.142, 0.13, n(26), 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  vis.rotateX(-1.05); vis.scale(1, 1, 1.08);
  addPart(at(vis, 0, 1.79, 0.02), 7, 'head', out);
  for (const s of [1, -1]) {
    const piv = new THREE.CylinderGeometry(0.018, 0.018, 0.016, n(12)); piv.rotateZ(Math.PI / 2);
    addPart(at(piv, s * 0.132, 1.72, 0.0), 8, 'head', out);
  }
  // neck guard: a stiff curtain hanging off the back of the helmet
  const ng = new THREE.CylinderGeometry(0.115, 0.13, 0.1, n(16), 1, true, Math.PI * 0.62, Math.PI * 0.76);
  addPart(at(ng, 0, 1.585, -0.02), 8, 'head', out);
  // chin strap
  for (const s of [1, -1]) addPart(at(rbox(0.01, 0.075, 0.014, 0.003).rotateX(0.35), s * 0.075, 1.6, 0.045), 8, 'head', out);
  // torso armour: front and back panels, a collar, shoulder pauldrons and a duty belt
  const pw = 0.3 * Math.max(1, g * 0.95);
  addPart(at(rbox(pw, 0.32, 0.036, 0.014), 0, 1.28, 0.118 * g), 6, 'chest', out);
  addPart(at(rbox(pw * 0.96, 0.33, 0.034, 0.014), 0, 1.3, -0.108 * g), 6, 'chest', out);
  const col = new THREE.TorusGeometry(0.095, 0.022, 6, n(18), Math.PI * 1.25); col.rotateX(Math.PI / 2); col.rotateY(Math.PI * 0.125 + Math.PI);
  addPart(at(col, 0, 1.47, 0.0), 6, 'chest', out);
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    const pa = new THREE.SphereGeometry(0.085, n(16), n(10), 0, Math.PI * 2, 0, Math.PI * 0.5); pa.scale(1.0, 0.55, 1.05);
    addPart(at(pa, 0, 0, 0).translate(s * 0.215 * (0.75 + 0.25 * g), 1.465 * H, 0.0), 6, 'uarm' + L, out);
    if (lod <= 1) {
      addPart(at(rbox(0.075, 0.2, 0.06, 0.018), s * 0.112, 0.34, 0.06), 6, 'shin' + L, out);    // shin guards
      addPart(at(rbox(0.08, 0.075, 0.055, 0.02), s * 0.112, 0.53, 0.07), 6, 'shin' + L, out);  // knee cups
    }
  }
  const belt = new THREE.CylinderGeometry(0.168 * g, 0.165 * g, 0.05, n(24), 1, true); belt.scale(1, 1, 0.74);
  addPart(at(belt, 0, 0.99, 0.0), 8, 'hips', out);
  for (const [x, w] of [[0.1, 0.06], [-0.1, 0.05], [0.155, 0.045]]) addPart(at(rbox(w, 0.07, 0.04, 0.008), x * g, 0.98, 0.115 * g), 8, 'hips', out);
  addPart(at(rbox(0.05, 0.1, 0.035, 0.008), -0.165 * g, 0.97, -0.02), 8, 'hips', out);   // empty holster
}

function gear(V, out, lod) {
  if (V.gear === 'riot') { riotGear(V, out, lod); return; }
  const H = V.height, g = V.girth, hi = lod === 0 ? 1 : lod === 1 ? 0.75 : 0.45;
  const n = (k) => Math.max(5, Math.round(k * hi));
  const at = (geo, x, y, z) => { geo.translate(x, y * H, z); return geo; };
  const rbox = (w, h, d, r) => { const g = new RoundedBoxGeometry(w, h, d, lod === 0 ? 3 : 2, r); return g.index ? g.toNonIndexed() : g; };
  // helmet: a high-cut shell over the cranium with a rolled rim and side rails
  const shell = new THREE.SphereGeometry(0.117, n(28), n(16), 0, Math.PI * 2, 0, Math.PI * 0.53);
  shell.scale(1.0, 0.9, 1.1); shell.rotateX(-0.12);
  addPart(at(shell, 0, 1.718, -0.008), 6, 'head', out);
  const rim = new THREE.TorusGeometry(0.117, 0.0065, 6, n(30)); rim.rotateX(Math.PI / 2); rim.scale(1.0, 1, 1.1);
  rim.translate(0, -Math.cos(Math.PI * 0.53) * 0.117 * 0.9, 0); rim.rotateX(-0.12);
  addPart(at(rim, 0, 1.718, -0.008), 6, 'head', out);
  for (const s of [1, -1]) addPart(at(rbox(0.012, 0.022, 0.09, 0.004), s * 0.113, 1.712, -0.005), 6, 'head', out); // accessory rails
  addPart(at(rbox(0.045, 0.03, 0.012, 0.004).rotateX(-0.5), 0, 1.79, 0.103), 6, 'head', out);                    // NVG shroud
  if (lod <= 2) {
    // gas mask: rubber face piece over nose and mouth, two lenses, a side filter and the voicemitter
    // sphere phi runs from -x through +z (front): centre the patch on the face
    const face = new THREE.SphereGeometry(0.093, n(24), n(14), Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.3, Math.PI * 0.52);
    face.scale(0.98, 1.12, 1.0);
    addPart(at(face, 0, 1.66, 0.04), 8, 'head', out);
    for (const s of [1, -1]) {
      const lens = new THREE.CylinderGeometry(0.0205, 0.0205, 0.006, n(18)); lens.rotateX(Math.PI / 2); lens.rotateY(s * 0.32);
      addPart(at(lens, s * 0.034, 1.693, 0.12 - 0.006), 7, 'head', out);
      const lr = new THREE.TorusGeometry(0.0215, 0.003, 5, n(18)); lr.rotateY(s * 0.32);
      addPart(at(lr, s * 0.034, 1.693, 0.121 - 0.006), 8, 'head', out);
    }
    const vm = new THREE.CylinderGeometry(0.016, 0.019, 0.022, n(14)); vm.rotateX(Math.PI / 2 - 0.35);
    addPart(at(vm, 0, 1.618, 0.128), 8, 'head', out);
    const fil = new THREE.CylinderGeometry(0.03, 0.03, 0.04, n(18)); fil.rotateX(Math.PI / 2); fil.rotateY(0.75); fil.rotateZ(0.2);
    addPart(at(fil, 0.058, 1.612, 0.112), 6, 'head', out);
    const fr2 = new THREE.CylinderGeometry(0.031, 0.031, 0.006, n(18)); fr2.rotateX(Math.PI / 2); fr2.rotateY(0.75); fr2.rotateZ(0.2);
    addPart(at(fr2, 0.07, 1.616, 0.126), 8, 'head', out);
    // head harness: straps from the mask to the back of the head
    for (const s of [1, -1]) for (const [y, a] of [[1.7, -0.15], [1.63, 0.25]]) {
      const st = new THREE.TorusGeometry(0.092, 0.005, 4, n(16), Math.PI * 0.55); st.rotateY(s > 0 ? -Math.PI * 0.05 : Math.PI * 1.05 - Math.PI * 0.55 + Math.PI * 0.05); st.rotateX(Math.PI / 2 + a);
      addPart(at(st, 0, y, -0.005), 8, 'head', out);
    }
  }
  // plate carrier: front and back plates, cummerbund, magazine pouches, shoulder straps
  const pw = 0.27 * Math.max(1, g * 0.95);
  addPart(at(rbox(pw, 0.29, 0.042, 0.012), 0, 1.3, 0.122 * g), 6, 'chest', out);
  addPart(at(rbox(pw, 0.31, 0.04, 0.012), 0, 1.3, -0.118 * g), 6, 'chest', out);
  const cb = new THREE.CylinderGeometry(0.175 * g, 0.17 * g, 0.12, n(24), 1, true); cb.scale(1, 1, 0.74);
  addPart(at(cb, 0, 1.17, 0.0), 6, 'spine', out);
  for (let i = 0; i < 3; i++) addPart(at(rbox(0.07, 0.085, 0.034, 0.008), (i - 1) * 0.075, 1.205, 0.152 * g), 6, 'spine', out);
  addPart(at(rbox(0.11, 0.05, 0.03, 0.008), -0.06, 1.385, 0.147 * g), 6, 'chest', out);   // admin pouch
  for (const s of [1, -1]) {
    addPart(at(rbox(0.05, 0.02, 0.26 * g, 0.006), s * 0.1, 1.455, 0.0), 6, 'chest', out);   // shoulder straps
    if (lod <= 1) addPart(at(rbox(0.07, 0.06, 0.04, 0.01), s * 0.112, 0.525, 0.055), 6, s > 0 ? 'shinL' : 'shinR', out); // knee pads
  }
  // radio on the left hip
  addPart(at(rbox(0.05, 0.09, 0.03, 0.006), 0.16 * g, 1.0, -0.02), 6, 'hips', out);
}

const LOD_H = [0.0088, 0.0125, 0.024, 0.05], DETAIL = [0, 0, 1, 2];

/** builds { lods: [BufferGeometry x3], height } for a variant */
/** the meshes of one body type as plain typed arrays (no three.js objects), so it can be built in
 *  a worker: surface nets over the SDF at every LOD, normals, skin weights, details, hair, AO */
export function buildZombieData(name) {
  const V = VARIANTS[name];
  const sdf = makeSDF(V);
  const H = V.height;
  const bmin = new THREE.Vector3(-0.42 * Math.max(1, V.girth), -0.02, -0.3 * Math.max(1, V.girth * 0.9));
  const bmax = new THREE.Vector3(0.42 * Math.max(1, V.girth), 1.86 * H, 0.32 * Math.max(1, V.girth * 0.9));
  const lods = [];
  for (let l = 0; l < LOD_H.length; l++) {
    const { pos, idx } = surfaceNets(sdf.fn, bmin, bmax, LOD_H[l]);
    // normals from SDF gradient
    const nrm = new Float32Array(pos.length);
    const e = 0.004, q = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      q.x = x + e; q.y = y; q.z = z; const fx1 = sdf.fn(q); q.x = x - e; const fx0 = sdf.fn(q); q.x = x;
      q.y = y + e; const fy1 = sdf.fn(q); q.y = y - e; const fy0 = sdf.fn(q); q.y = y;
      q.z = z + e; const fz1 = sdf.fn(q); q.z = z - e; const fz0 = sdf.fn(q);
      const nx = fx1 - fx0, ny = fy1 - fy0, nz = fz1 - fz0, len = Math.hypot(nx, ny, nz) || 1;
      nrm[i] = nx / len; nrm[i + 1] = ny / len; nrm[i + 2] = nz / len;
    }
    const { si, sw } = skinWeights(pos, sdf, H);
    const out = { pos: [...pos], nrm: [...nrm], si: [...si], sw: [...sw], idx: [...idx], part: new Array(pos.length / 3).fill(0) };
    details(V, out, DETAIL[l]);
    hair(V, out, DETAIL[l], sdf.fn);
    const ao = bakeAO(out, sdf.fn), n = out.pos.length / 3;
    lods.push({ pos: new Float32Array(out.pos), nrm: new Float32Array(out.nrm), part: new Float32Array(out.part), ao: new Float32Array(ao),
      si: new Uint16Array(out.si), sw: new Float32Array(out.sw), idx: n > 65535 ? new Uint32Array(out.idx) : new Uint16Array(out.idx) });
  }
  return { name, lods, height: H };
}

/** typed arrays a worker can hand over without copying */
export const dataTransfers = (d) => d.lods.flatMap((l) => [l.pos, l.nrm, l.part, l.ao, l.si, l.sw, l.idx].map((a) => a.buffer));

export function geometryFromData(d) {
  const lods = d.lods.map((l) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(l.pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(l.nrm, 3));
    geo.setAttribute('aRest', new THREE.BufferAttribute(l.pos.slice(), 3));
    geo.setAttribute('aPart', new THREE.BufferAttribute(l.part, 1));
    geo.setAttribute('aAO', new THREE.BufferAttribute(l.ao, 1));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(l.si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(l.sw, 4));
    geo.setIndex(new THREE.BufferAttribute(l.idx, 1));
    geo.computeBoundingSphere();
    geo.boundingSphere.radius = 1.6;
    return geo;
  });
  return { lods, height: d.height, variant: VARIANTS[d.name] };
}

export function buildZombieGeometry(name) { return geometryFromData(buildZombieData(name)); }

export function createSkeleton(V) {
  const H = V.height, J = jointPositions(V);
  const bones = BONES.map(([name]) => { const b = new THREE.Bone(); b.name = name; return b; });
  BONES.forEach(([name, parent], i) => {
    const p = J[name];
    const wp = new THREE.Vector3(p[0], p[1] * H, p[2]);
    bones[i].userData.rest = wp.clone();
    if (parent) {
      const pi = BONE_INDEX[parent];
      const q = J[parent];
      const pp = new THREE.Vector3(q[0], q[1] * H, q[2]);
      bones[i].position.copy(wp).sub(pp);
      bones[pi].add(bones[i]);
    } else bones[i].position.copy(wp);
    bones[i].userData.restLocal = bones[i].position.clone();
  });
  return bones;
}
