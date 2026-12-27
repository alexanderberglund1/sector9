// Procedural zombie bodies: anatomical SDF primitives (round cones, ellipsoids,
// smooth unions/subtractions) polygonized with surface nets at several LODs and
// automatically skinned to a humanoid skeleton.
import * as THREE from 'three';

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

function sdPrim(p, s) {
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
  runner:   { height: 1.03, girth: 0.82, arm: 1.06, leg: 1.04, gaunt: 1.0, belly: -0.3, mouth: 0.9, legsMissing: false, hair: 0.0, growths: 0, female: 0, seed: 23 },
  brute:    { height: 1.0, girth: 1.45, arm: 1.12, leg: 0.95, gaunt: 0.0, belly: 0.9, mouth: 0.5, legsMissing: false, hair: 0.0, growths: 3, female: 0, seed: 37 },
  crawler:  { height: 1.0, girth: 0.9, arm: 1.04, leg: 1.0, gaunt: 0.8, belly: 0.0, mouth: 1.0, legsMissing: true, hair: 0.4, growths: 0, female: 0, seed: 41 },
  screamer: { height: 1.02, girth: 0.78, arm: 1.08, leg: 1.02, gaunt: 0.9, belly: -0.2, mouth: 1.6, legsMissing: false, hair: 1.0, growths: 0, female: 1, seed: 53 },
  boss:     { height: 1.0, girth: 1.7, arm: 1.3, leg: 0.95, gaunt: 0.0, belly: 0.6, mouth: 1.2, legsMissing: false, hair: 0.0, growths: 9, female: 0, seed: 67 },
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
    P.push(sphere([s * 0.045, 1.645, 0.09], 0.02, 'head', 'sub', 0.025)); // sunken cheeks
  }
  // mouth cavity (open)
  P.push(ellip([0, 1.622 - 0.008 * mo, 0.1], [0.026 + 0.004 * mo, 0.008 + 0.012 * mo, 0.04], 'jaw', 'sub', 0.008));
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
    P.push(roundCone([ar.hand[0], ar.hand[1], -0.025], [ar.hand[0], ar.hand[1], 0.03], 0.015, 0.015, 'hand' + L, 'add', 0.025));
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
      P.push(roundCone([s * 0.115, 0.06, -0.03], [s * 0.12, 0.035, 0.13], 0.04, 0.032, 'foot' + L, 'add', 0.03)); // foot
      P.push(sphere([s * 0.115, 0.05, -0.035], 0.04, 'foot' + L, 'add', 0.02));
    } else {
      // ragged stump just below the knee
      P.push(roundCone(knee, [s * 0.112, 0.38, 0.0], 0.052, 0.045, 'shin' + L, 'add', 0.03));
    }
  }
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

function makeSDF(V) {
  const prims = buildPrims(V);
  const adds = prims.filter((p) => p.op === 'add'), subs = prims.filter((p) => p.op === 'sub');
  const H = V.height;
  const seedOff = V.seed * 7.31;
  const fn = (p) => {
    // un-scale into canonical space
    const q = { x: p.x, y: p.y / H, z: p.z };
    let d = 1e9;
    for (const s of adds) d = smin(d, sdPrim(q, s), s.k);
    for (const s of subs) d = smax(d, -sdPrim(q, s), s.k);
    // skin surface detail: wrinkles / decay bumps
    const n = vnoise(q.x * 38 + seedOff, q.y * 38, q.z * 38) - 0.5;
    d += n * 0.004 + (vnoise(q.x * 9 + seedOff, q.y * 9 + 3, q.z * 9) - 0.5) * 0.008;
    return d;
  };
  return { fn, prims, adds };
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

function details(V, out, lod) {
  const H = V.height, g = V.girth;
  const seg = lod === 0 ? 6 : 4;
  // fingers: clawed, slightly curled, aligned with the A-pose hand
  for (const s of [1, -1]) {
    const ar = armRig(V, s);
    const hx = ar.hand[0] + ar.dir[0] * 0.02, hy = (ar.hand[1] + ar.dir[1] * 0.02) * H;
    const fingers = [[0.028, 0.075], [0.01, 0.085], [-0.008, 0.08], [-0.025, 0.065]];
    fingers.forEach(([fz, len], i) => {
      const gf = new THREE.CapsuleGeometry(0.0085 * Math.sqrt(g), len, 3, seg);
      gf.translate(0, -len / 2, 0); gf.rotateX(-0.45 - i * 0.05); gf.rotateZ(s * ar.a); gf.translate(hx, hy, fz);
      addPart(gf, 3, s > 0 ? 'handL' : 'handR', out);
    });
    const th = new THREE.CapsuleGeometry(0.01 * Math.sqrt(g), 0.05, 3, seg);
    th.translate(0, -0.025, 0); th.rotateZ(s * 0.5); th.rotateX(-0.9); th.rotateZ(s * ar.a); th.translate(hx - s * 0.01, hy + 0.03, 0.04);
    addPart(th, 3, s > 0 ? 'handL' : 'handR', out);
  }
  if (lod > 1) return;
  // eyes
  for (const s of [1, -1]) {
    const e = new THREE.SphereGeometry(0.0135, lod === 0 ? 14 : 8, lod === 0 ? 10 : 6);
    e.translate(s * 0.032, 1.692 * H, 0.094);
    addPart(e, 1, 'head', out);
  }
  // teeth (upper on head, lower on jaw)
  const mo = V.mouth;
  for (let i = 0; i < 10; i++) {
    const a = (i / 9 - 0.5) * 2.2;
    const tx = Math.sin(a) * 0.026, tz = 0.1 + Math.cos(a) * 0.012 - 0.012;
    const up = new THREE.BoxGeometry(0.006, 0.012 + (i % 3) * 0.002, 0.004); up.rotateY(-a);
    up.translate(tx, (1.627 - 0.002 * mo) * H, tz); addPart(up, 2, 'head', out);
    if (i % 4 !== 1) {
      const lo = new THREE.BoxGeometry(0.0055, 0.01, 0.004); lo.rotateY(-a);
      lo.translate(tx * 0.95, (1.612 - 0.017 * mo) * H, tz - 0.002); addPart(lo, 2, 'jaw', out);
    }
  }
}

const LOD_H = [0.0125, 0.024, 0.05];

/** builds { lods: [BufferGeometry x3], height } for a variant */
export function buildZombieGeometry(name) {
  const V = VARIANTS[name];
  const sdf = makeSDF(V);
  const H = V.height;
  const bmin = new THREE.Vector3(-0.42 * Math.max(1, V.girth), -0.02, -0.3 * Math.max(1, V.girth * 0.9));
  const bmax = new THREE.Vector3(0.42 * Math.max(1, V.girth), 1.86 * H, 0.32 * Math.max(1, V.girth * 0.9));
  const lods = [];
  for (let l = 0; l < 3; l++) {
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
    details(V, out, l);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(out.nrm, 3));
    geo.setAttribute('aRest', new THREE.Float32BufferAttribute(out.pos, 3));
    geo.setAttribute('aPart', new THREE.Float32BufferAttribute(out.part, 1));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.si, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(out.sw, 4));
    geo.setIndex(out.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(out.idx, 1) : new THREE.Uint16BufferAttribute(out.idx, 1));
    geo.computeBoundingSphere();
    geo.boundingSphere.radius = 1.6;
    lods.push(geo);
  }
  return { lods, height: H, variant: V };
}

/** create a skeleton instance (bones in hierarchy) for a variant */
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
