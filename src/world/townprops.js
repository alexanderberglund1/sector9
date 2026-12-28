// Street furniture and yard dressing for town maps: trees, cars, fences, hedges, utility poles
// with wires, mailboxes, hydrants, bins, the gas station canopy and pumps, a church steeple.
// Everything merges into the static chunks through the PropKit's GeoBuilder.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng } from './props.js';
import { GeoBuilder } from './geobuilder.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = f());

export class TownKit {
  constructor(kit) {
    this.kit = kit; this.M = kit.M; this.level = kit.level; this.gb = kit.gb;
    this.r = rng(4242);
  }

  /** nav-only blocker over the cells a thin barrier crosses (zombies route around fences) */
  navLine(a, b, h = 1.5) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.5));
    const seen = new Set();
    for (let i = 0; i <= n; i++) {
      const x = Math.floor(a[0] + (b[0] - a[0]) * i / n), z = Math.floor(a[1] + (b[1] - a[1]) * i / n);
      const k = x + ',' + z; if (seen.has(k)) continue; seen.add(k);
      this.level.addBox(V(x, 0, z), V(x + 1, h, z + 1), { solid: false, nav: true });
    }
  }
  /** thin collider along a segment (axis aligned segments only) */
  colLine(a, b, h, t = 0.06, kind = 'wood') {
    const x0 = Math.min(a[0], b[0]) - t, x1 = Math.max(a[0], b[0]) + t, z0 = Math.min(a[1], b[1]) - t, z1 = Math.max(a[1], b[1]) + t;
    this.level.addBox(V(x0, 0, z0), V(x1, h, z1), { kind, nav: false });
  }

  // ------------------------------------------------------------------ trees
  /** bare deciduous tree (late autumn): recursive tapered limbs */
  tree(x, z, o = {}) {
    const M = this.M, r = rng(o.seed ?? Math.floor(x * 131 + z * 71));
    const H = (o.h ?? 4.2) * (0.85 + r() * 0.3), R = (o.r ?? 0.22) * (0.85 + r() * 0.3);
    const lean = V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize();
    const tube = (a, b, ra, rb, seg) => {
      const d = new THREE.Vector3().subVectors(b, a), L = d.length();
      const g = geo('cone' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1).translate(0, 0.5, 0));
      _q.setFromUnitVectors(Y, d.normalize());
      _m.compose(a, _q, _s.set((ra + rb) / 2, L, (ra + rb) / 2));
      this.gb.add(g, _m, M.bark, 1.2, { cast: ra > 0.03 });
    };
    const limb = (p, dir, len, rad, depth) => {
      const end = p.clone().addScaledVector(dir, len);
      tube(p, end, rad, rad * 0.7, rad > 0.1 ? 9 : rad > 0.04 ? 6 : 4);
      if (depth <= 0 || rad < 0.012) return;
      const kids = depth > 3 ? 2 + (r() < 0.5 ? 1 : 0) : 2 + (r() < 0.3 ? 1 : 0);
      const perp = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) < 0.9 ? Y : V(1, 0, 0)).normalize();
      const twist = r() * Math.PI * 2;
      for (let i = 0; i < kids; i++) {
        const ax = perp.clone().applyAxisAngle(dir, twist + (i / kids) * Math.PI * 2 + (r() - 0.5) * 0.8);
        const nd = dir.clone().applyAxisAngle(ax, 0.35 + r() * 0.5);
        nd.y += 0.18; nd.normalize();      // limbs reach for the light
        limb(end, nd, len * (0.62 + r() * 0.2), rad * 0.62, depth - 1);
      }
      if (r() < 0.5 && depth > 1) limb(end, dir.clone().add(V((r() - 0.5) * 0.3, 0.1, (r() - 0.5) * 0.3)).normalize(), len * 0.75, rad * 0.7, depth - 1);
    };
    // root flare, trunk, crown
    tube(V(x, 0, z), V(x, 0.35, z), R * 1.5, R, 10);
    const top = V(x, 0, z).addScaledVector(lean, H * 0.55);
    tube(V(x, 0.3, z), top, R, R * 0.78, 10);
    const n = 3 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r();
      const d = V(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55).normalize();
      limb(top, d, H * 0.32, R * 0.62, o.depth ?? 5);
    }
    this.level.addBox(V(x - R * 0.8, 0, z - R * 0.8), V(x + R * 0.8, 3, z + R * 0.8), { kind: 'wood' });
  }

  /** conifer: trunk and layered drooping tiers */
  conifer(x, z, o = {}) {
    const M = this.M, r = rng(o.seed ?? Math.floor(x * 53 + z * 97));
    const H = (o.h ?? 9) * (0.8 + r() * 0.4), R = H * (0.24 + r() * 0.06);
    this.kit.cyl(x, 0, z, 0.16, H * 0.3, M.bark, { col: o.col !== false, kind: 'wood', seg: 7, tile: 1 });
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const y = H * (0.12 + t * 0.78), rr = R * (1 - t * 0.85) * (0.9 + r() * 0.2), hh = H * (0.3 - t * 0.12);
      const g = geo('tier', () => new THREE.ConeGeometry(1, 1, 11, 1).translate(0, 0.5, 0));
      _q.setFromEuler(_e.set((r() - 0.5) * 0.1, r() * 6.3, (r() - 0.5) * 0.1));
      _m.compose(V(x, y - hh * 0.25, z), _q, _s.set(rr, hh, rr * (0.9 + r() * 0.2)));
      this.gb.add(g, _m, M.needles, 1.6, { cast: true });
    }
  }

  /** an irregular band of conifers between two corners (map edge tree line) */
  treeLine(x0, z0, x1, z1, spacing = 4.2) {
    const r = this.r;
    for (let z = z0; z < z1; z += spacing) for (let x = x0; x < x1; x += spacing) {
      if (r() < 0.12) continue;
      this.conifer(x + (r() - 0.5) * spacing * 0.8, z + (r() - 0.5) * spacing * 0.8, { h: 8 + r() * 7, col: false, seed: Math.floor(r() * 1e6) });
    }
  }

  // ------------------------------------------------------------------ hedges and fences
  hedge(x0, z0, x1, z1, h = 1.2) {
    const M = this.M;
    const g = geo('hedge', () => new (THREE.BoxGeometry)(1, 1, 1, 3, 2, 3).translate(0, 0.5, 0));
    const pos = g.attributes.position;
    if (!g.userData.lumpy) {   // lumpy top: push the top vertices about
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y > 0.9) pos.setY(i, y + (Math.sin(pos.getX(i) * 9.1 + pos.getZ(i) * 7.3) * 0.06)); }
      g.computeVertexNormals(); g.userData.lumpy = true;
    }
    _m.compose(V((x0 + x1) / 2, 0, (z0 + z1) / 2), _q.identity(), _s.set(x1 - x0, h, z1 - z0));
    this.gb.add(g, _m, M.needles, 1.6, { cast: true });
    this.level.addBox(V(x0, 0, z0), V(x1, h, z1), { kind: 'wood' });
  }

  /** white picket fence along an axis-aligned segment; gaps: [[t0,t1]] metres along it left open */
  picket(a, b, o = {}) {
    const M = this.M, mat = o.mat || M.trim.white, h = o.h ?? 1.0;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const rot = Math.atan2(-uz, ux);
    const gaps = o.gaps || [];
    const open = (t) => gaps.some(([g0, g1]) => t > g0 && t < g1);
    const at = (t) => [a[0] + ux * t, a[1] + uz * t];
    for (let t = 0; t <= L + 1e-3; t += 2.4) { if (open(t)) continue; const [x, z] = at(Math.min(t, L)); this.kit.box(x, 0, z, 0.09, h + 0.08, 0.09, mat, { rot, col: false }); }
    for (let t = 0.07; t < L; t += 0.15) {
      if (open(t)) continue;
      const [x, z] = at(t);
      this.kit.box(x, 0.06, z, 0.075, h - 0.06, 0.022, mat, { rot, col: false, cast: true });
      this.kit.box(x, h - 0.02, z, 0.05, 0.04, 0.022, mat, { rot: { x: 0, y: rot, z: Math.PI / 4 }, col: false, cast: false });
    }
    // rails and colliders per open stretch
    const stretches = []; let t0 = 0;
    for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > t0) stretches.push([t0, g0]); t0 = g1; }
    if (t0 < L) stretches.push([t0, L]);
    for (const [s0, s1] of stretches) {
      const [cx, cz] = at((s0 + s1) / 2);
      for (const y of [0.22, h - 0.25]) this.kit.box(cx, y, cz, s1 - s0, 0.07, 0.035, mat, { rot, col: false, cast: false });
      const p0 = at(s0), p1 = at(s1);
      this.colLine(p0, p1, h);
      this.navLine(p0, p1);
    }
  }

  /** 1.8 m board privacy fence */
  privacy(a, b) {
    const M = this.M, h = 1.8;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, rot = Math.atan2(-uz, ux);
    const r = this.r;
    for (let t = 0; t < L; t += 0.145) {
      const x = a[0] + ux * (t + 0.07), z = a[1] + uz * (t + 0.07);
      this.kit.box(x, 0.04, z, 0.14, h - 0.04 - (r() < 0.04 ? 0.4 : 0), 0.02, M.plywood, { rot: rot + (r() - 0.5) * 0.03, col: false, tile: 1.2 });
    }
    for (let t = 0; t <= L; t += 2.4) this.kit.box(a[0] + ux * Math.min(t, L), 0, a[1] + uz * Math.min(t, L), 0.1, h + 0.05, 0.1, M.woodDark, { rot, col: false });
    this.colLine(a, b, h); this.navLine(a, b, 1.6);
  }

  /** chain-link fence with a top rail; gaps left open */
  chainlink(a, b, o = {}) {
    const M = this.M, h = o.h ?? 2.4;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, rot = Math.atan2(-uz, ux);
    for (let t = 0; t <= L + 1e-3; t += 3) {
      const x = a[0] + ux * Math.min(t, L), z = a[1] + uz * Math.min(t, L);
      this.kit.cyl(x, 0, z, 0.035, h + 0.05, M.galvanized, { col: false, seg: 8 });
      if (o.wire) this.kit.box(x - uz * 0.2, h, z + ux * 0.2, 0.03, 0.45, 0.03, M.galvanized, { rot: { x: 0, y: rot, z: 0 }, col: false, cast: false });
    }
    const c = [a[0] + ux * L / 2, a[1] + uz * L / 2];
    this.kit.tube(V(a[0], h - 0.03, a[1]), V(b[0], h - 0.03, b[1]), 0.025, M.galvanized, { seg: 6 });
    this.kit.tube(V(a[0], 0.08, a[1]), V(b[0], 0.08, b[1]), 0.015, M.galvanized, { seg: 5 });
    this.kit.box(c[0], 0.04, c[1], L, h - 0.06, 0.004, M.chainlink, { rot, col: false, cast: true, tile: M.chainlink.userData.tile, uvo: 0 });
    if (o.wire) for (let i = 0; i < 3; i++) this.kit.tube(V(a[0] - uz * (0.08 + i * 0.07), h + 0.12 + i * 0.12, a[1] + ux * (0.08 + i * 0.07)), V(b[0] - uz * (0.08 + i * 0.07), h + 0.12 + i * 0.12, b[1] + ux * (0.08 + i * 0.07)), 0.006, M.galvanized, { seg: 3, cast: false });
    this.colLine(a, b, h, 0.05, 'metal'); this.navLine(a, b);
  }

  // ------------------------------------------------------------------ street furniture
  /** wooden utility pole with a crossarm; returns the wire attachment points */
  utilityPole(x, z, yaw = 0, o = {}) {
    const M = this.M, H = 8.6;
    this.kit.cyl(x, 0, z, 0.15, H, M.utilityWood, { seg: 10, kind: 'wood', tile: 1.2 });
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.kit.box(x, H - 0.75, z, 2.2, 0.11, 0.11, M.utilityWood, { rot: yaw, col: false });
    const pts = [];
    for (const k of [-0.95, -0.35, 0.95]) {
      const px = x + c * k, pz = z - s * k;
      this.kit.cyl(px, H - 0.64, pz, 0.035, 0.14, M.plasticWhite, { col: false, seg: 8, cast: false });
      pts.push(V(px, H - 0.5, pz));
    }
    if (o.transformer) {
      this.kit.cyl(x + s * 0.3, H - 2.6, z + c * 0.3, 0.28, 0.95, M.galvanized, { col: false, seg: 14 });
      this.kit.cyl(x + s * 0.3, H - 1.65, z + c * 0.3, 0.3, 0.06, M.galvanized, { col: false, seg: 14 });
    }
    // a lower telephone cable
    pts.push(V(x, H - 2.0, z));
    return pts;
  }
  /** sagging wires between attachment point sets */
  wires(A, B) {
    const M = this.M;
    for (let i = 0; i < Math.min(A.length, B.length); i++) {
      const a = A[i], b = B[i], L = a.distanceTo(b), sag = L * 0.03 + (i === 3 ? 0.25 : 0);
      let prev = a;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t);
        this.kit.tube(prev, p, i === 3 ? 0.012 : 0.008, M.darkSteel, { seg: 3, cast: false });
        prev = p;
      }
    }
  }
  /** a row of poles with wires along a line */
  poleRun(pts, yaw, o = {}) {
    let prev = null;
    pts.forEach(([x, z], i) => {
      const w = this.utilityPole(x, z, yaw, { transformer: o.transformers?.includes(i) });
      if (prev) this.wires(prev, w);
      prev = w;
    });
  }

  mailbox(x, z, yaw, mat) {
    const M = this.M;
    this.kit.box(x, 0, z, 0.09, 1.05, 0.09, M.woodDark, { col: false });
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.kit.box(x, 1.02, z, 0.5, 0.2, 0.22, mat || M.painted.gray, { rot: yaw, col: false });
    const g = geo('mbTop', () => new THREE.CylinderGeometry(0.11, 0.11, 0.5, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2));
    _q.setFromEuler(_e.set(0, yaw, 0)); _m.compose(V(x, 1.22, z), _q, _s.set(1, 1, 1));
    this.gb.add(g, _m, mat || M.painted.gray, 1, { cast: true });
    this.kit.box(x + s * 0.12, 1.12, z + c * 0.12, 0.03, 0.16, 0.02, M.painted.red, { rot: yaw, col: false, cast: false });
    this.level.addBox(V(x - 0.15, 0, z - 0.15), V(x + 0.15, 1.3, z + 0.15), { kind: 'metal', nav: false });
  }

  hydrant(x, z) {
    const M = this.M, m = M.painted.red;
    this.kit.cyl(x, 0, z, 0.15, 0.08, m, { col: false, seg: 12 });
    this.kit.cyl(x, 0.08, z, 0.12, 0.55, m, { seg: 12, kind: 'metal' });
    this.kit.cyl(x, 0.63, z, 0.135, 0.06, m, { col: false, seg: 12 });
    this.kit.cyl(x, 0.69, z, 0.09, 0.1, M.painted.yellow, { col: false, seg: 12 });
    for (const [dx, dz] of [[0.16, 0], [-0.16, 0], [0, 0.16]]) this.kit.cyl(x + dx * 0.6, 0.38, z + dz * 0.6, 0.05, 0.12, m, { col: false, seg: 8, rx: dz ? Math.PI / 2 : 0, rz: dx ? Math.PI / 2 : 0 });
  }

  bin(x, z, yaw, mat, tipped = false) {
    const M = this.M;
    if (tipped) {
      this.kit.box(x, 0, z, 1.0, 0.6, 0.6, mat, { rot: yaw, col: false });
      this.level.addBox(V(x - 0.5, 0, z - 0.5), V(x + 0.5, 0.6, z + 0.5), { kind: 'metal', nav: false });
      return;
    }
    this.kit.box(x, 0.05, z, 0.6, 0.98, 0.72, mat, { rot: yaw, kind: 'metal' });
    this.kit.box(x, 1.03, z, 0.64, 0.05, 0.78, mat, { rot: yaw, col: false });
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const k of [-0.24, 0.24]) this.kit.cyl(x + c * k - s * 0.3, 0.09, z - s * k - c * 0.3, 0.09, 0.05, M.rubber, { col: false, rx: Math.PI / 2, ry: yaw, seg: 10 });
  }

  // ------------------------------------------------------------------ cars
  /** body profile (length along x, height y) for the extruded shell */
  static _profile(kind) {
    const P = {
      sedan: [[-2.35, 0.3], [-2.38, 0.6], [-2.22, 0.9], [-1.2, 0.96], [-0.72, 1.36], [0.42, 1.38], [1.02, 0.98], [2.25, 0.84], [2.38, 0.58], [2.34, 0.3]],
      wagon: [[-2.4, 0.3], [-2.42, 0.62], [-2.34, 1.32], [-2.1, 1.42], [0.42, 1.42], [1.02, 0.98], [2.25, 0.84], [2.38, 0.58], [2.34, 0.3]],
      pickup: [[-2.7, 0.42], [-2.72, 1.05], [-0.62, 1.05], [-0.6, 1.62], [0.62, 1.64], [1.08, 1.12], [2.4, 1.0], [2.52, 0.68], [2.48, 0.42]],
    }[kind];
    return P;
  }
  car(x, z, yaw, o = {}) {
    const M = this.M, kind = o.kind || 'sedan', r = rng(o.seed ?? Math.floor(x * 37 + z * 59));
    const paint = o.paint || M.painted.gray, W = kind === 'pickup' ? 1.9 : 1.78;
    const body = geo('car_' + kind, () => {
      const sh = new THREE.Shape(TownKit._profile(kind).map(([a, b]) => new THREE.Vector2(a, b)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: W - 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 1 });
      g.translate(0, 0, -(W - 0.12) / 2);
      return g;
    });
    const sink = o.flat ? 0.06 : 0;
    const base = new THREE.Matrix4().compose(V(x, -sink, z), _q.setFromEuler(_e.set(o.roll || 0, yaw, 0)), _s.set(1, 1, 1));
    const put = (g, mat, lm, cast = true) => { _l.multiplyMatrices(base, lm); this.gb.add(g, _l, mat, 1.5, { cast }); };
    const lbox = (cx, cy, cz, sx, sy, sz, mat, rx = 0, ry = 0, rz = 0, cast = true) => {
      put(geo('cbox', () => new THREE.BoxGeometry(1, 1, 1)), mat, new THREE.Matrix4().compose(V(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)), cast);
    };
    put(body, paint, new THREE.Matrix4());
    // glass: side windows follow the greenhouse, windscreen and back light on the slopes
    const P = TownKit._profile(kind);
    const gh = kind === 'sedan' ? [P[3], P[4], P[5], P[6]] : kind === 'wagon' ? [[-2.3, 0.98], P[3], P[4], P[5]] : [[-0.58, 1.08], P[3], P[4], P[5]];
    const glass = o.broken ? M.winBack.dark : M.carGlass;
    const half = W / 2 + 0.005;
    const inset = (pts, k) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.map(([a, b]) => [cx + (a - cx) * k, cy + (b - cy) * k]); };
    const sidePts = inset(gh, 0.9);
    for (const sz of [-1, 1]) {
      const g = geo('cglass_' + kind + sz, () => {
        const sh = new THREE.Shape(sidePts.map(([a, b]) => new THREE.Vector2(a, b)));
        const sg = new THREE.ShapeGeometry(sh); sg.translate(0, 0, sz * half);
        if (sz < 0) { const ix = sg.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } sg.computeVertexNormals(); }
        return sg;
      });
      put(g, glass, new THREE.Matrix4(), false);
      // B-pillar and door gaps
      const bx = (gh[0][0] + gh[3][0]) / 2 + 0.1;
      lbox(bx, (gh[0][1] + gh[2][1]) / 2, sz * (half + 0.002), 0.07, (gh[2][1] - gh[0][1]) * 0.85, 0.005, M.plasticBlack, 0, 0, 0, false);
      for (const dx of [bx - 1.0, bx, bx + 1.05]) lbox(dx, 0.62, sz * (half - 0.004), 0.012, 0.6, 0.02, M.plasticBlack, 0, 0, 0, false);
      lbox(gh[3][0] - 0.12, gh[0][1] + 0.02, sz * (half + 0.12), 0.14, 0.1, 0.16, M.plasticBlack);   // mirror
      // wheel arches (dark liners) and wheels
      for (const wx of kind === 'pickup' ? [-1.75, 1.55] : [-1.45, 1.42]) {
        const wr = kind === 'pickup' ? 0.4 : 0.34, wy = wr - (o.flat && wx > 0 && sz > 0 ? 0.08 : 0);
        put(geo('arch', () => new THREE.CylinderGeometry(1, 1, 0.02, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)), M.plasticBlack, new THREE.Matrix4().compose(V(wx, wr, sz * (half + 0.004)), new THREE.Quaternion(), V(wr + 0.06, wr + 0.06, 1)), false);
        put(geo('tire', () => new THREE.CylinderGeometry(1, 1, 1, 18).rotateX(Math.PI / 2)), M.rubber, new THREE.Matrix4().compose(V(wx, wy, sz * (half - 0.14)), new THREE.Quaternion(), V(wr, wr, 0.24)));
        put(geo('rim', () => new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2)), M.galvanized, new THREE.Matrix4().compose(V(wx, wy, sz * (half - 0.015)), new THREE.Quaternion(), V(wr * 0.6, wr * 0.6, 0.02)), false);
      }
    }
    // windscreen and rear glass as quads on the profile slopes
    const slope = (p0, p1, k = 0.92) => {
      const a = V(p0[0], p0[1], 0), b = V(p1[0], p1[1], 0), mid = a.clone().add(b).multiplyScalar(0.5), d = new THREE.Vector3().subVectors(b, a);
      const n = V(-d.y, d.x, 0).normalize(); if (n.y < 0) n.negate();
      const c = mid.addScaledVector(n, 0.065);
      const ang = Math.atan2(d.y, d.x);
      lbox(c.x, c.y, 0, d.length() * k, 0.005, W - 0.3, glass, 0, 0, ang, false);
    };
    if (kind === 'sedan') { slope(P[5], P[6]); slope(P[3], P[4]); } else if (kind === 'wagon') { slope(P[4], P[5]); lbox(-2.4, 1.1, 0, 0.005, 0.5, W - 0.35, glass, 0, 0, 0, false); } else { slope(P[4], P[5]); lbox(-0.66, 1.33, 0, 0.005, 0.4, W - 0.4, glass, 0, 0, 0, false); }
    // bumpers, grille, lamps, plate
    const fx = P[P.length - 2][0] + 0.04, rx = P[1][0] - 0.04;
    lbox(fx + 0.02, 0.42, 0, 0.12, 0.18, W + 0.04, M.plasticBlack);
    lbox(rx - 0.02, 0.42, 0, 0.12, 0.18, W + 0.04, M.plasticBlack);
    lbox(fx, 0.66, 0, 0.04, 0.16, W * 0.45, M.darkSteel, 0, 0, 0, false);
    for (const sz of [-1, 1]) {
      lbox(fx - 0.01, 0.68, sz * (W / 2 - 0.22), 0.05, 0.12, 0.3, o.lit ? M.lampWhite : M.plasticWhite, 0, 0, 0, false);
      lbox(rx + 0.01, 0.74, sz * (W / 2 - 0.2), 0.05, 0.14, 0.28, M.lampOff, 0, 0, 0, false);
      lbox(rx + 0.012, 0.74, sz * (W / 2 - 0.2), 0.03, 0.1, 0.24, M.painted.red, 0, 0, 0, false);
    }
    lbox(rx - 0.005, 0.55, 0, 0.02, 0.12, 0.34, M.paper, 0, 0, 0, false);
    if (kind === 'pickup') {   // open bed: dark floor and side rails
      lbox(-1.66, 1.06, 0, 2.0, 0.02, W - 0.1, M.plasticBlack, 0, 0, 0, false);
    }
    if (o.police) {
      lbox(0, 1.44, 0, 0.3, 0.1, 1.3, M.plasticBlack);
      for (const sz of [-1, 1]) lbox(0, 1.5, sz * 0.36, 0.26, 0.09, 0.5, sz < 0 ? M.lampRed : M.lampCold, 0, 0, 0, false);
      for (const sz of [-1, 1]) lbox(0.2, 0.7, sz * (half + 0.003), 2.0, 0.42, 0.004, M.plasticBlack, 0, 0, 0, false);
    }
    if (o.doorOpen) {
      const bx = (gh[0][0] + gh[3][0]) / 2 + 0.1, sz = o.doorOpen;
      lbox(bx + 0.55 - Math.cos(1.0) * 0.5, 0.75, sz * (half + Math.sin(1.0) * 0.5), 1.05, 0.85, 0.06, paint, 0, sz * 1.0, 0);
    }
    // collider: an oriented car is approximated by its axis-aligned footprint, slightly shrunk
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), L = (P[P.length - 2][0] - P[1][0]);
    const hx = (L * c + W * s) / 2 - 0.1, hz = (L * s + W * c) / 2 - 0.1;
    this.level.addBox(V(x - hx, 0, z - hz), V(x + hx, kind === 'pickup' ? 1.6 : 1.35, z + hz), { kind: 'metal' });
    void r;
  }

  // ------------------------------------------------------------------ landmarks
  /** gas station canopy over pump islands. (x0,z0)-(x1,z1) canopy footprint */
  gasCanopy(x0, z0, x1, z1, sign, signMat) {
    const M = this.M, H = 4.7, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    this.kit.box(cx, H, cz, x1 - x0, 0.32, z1 - z0, M.plasticWhite, { col: false });
    // fascia band in the brand colour with a white pinstripe, lettering on two sides
    for (const [fx, fz, w, d] of [[cx, z0, x1 - x0 + 0.1, 0.06], [cx, z1, x1 - x0 + 0.1, 0.06], [x0, cz, 0.06, z1 - z0], [x1, cz, 0.06, z1 - z0]]) {
      this.kit.box(fx, H + 0.32, fz, w, 0.62, d, signMat || M.painted.red, { col: false });
      this.kit.box(fx, H + 0.4, fz, w + 0.012, 0.05, d + 0.012, M.plasticWhite, { col: false, cast: false });
    }
    if (sign) { this.kit.sign(cx, H + 0.66, z1 + 0.04, 0, sign, { bg: '#b5231b', fg: '#f6f2e6', w: 640, h: 128, size: 92, pw: 3.2, ph: 0.55 }); this.kit.sign(cx, H + 0.66, z0 - 0.04, Math.PI, sign, { bg: '#b5231b', fg: '#f6f2e6', w: 640, h: 128, size: 92, pw: 3.2, ph: 0.55 }); }
    // recessed canopy lights (dead), columns, islands with pumps
    for (let x = x0 + 2; x < x1 - 1; x += 3) for (let z = z0 + 2; z < z1 - 1; z += 3) this.kit.box(x, H - 0.012, z, 0.9, 0.02, 0.9, M.lampOff, { col: false, cast: false });
    const islands = [];
    for (let x = x0 + 3.5; x < x1 - 2; x += 6) islands.push(x);
    for (const ix of islands) {
      this.kit.box(ix, 0, cz, 1.3, 0.18, z1 - z0 - 3, M.sidewalk, { tile: 1.5 });
      this.level.addBox(V(ix - 0.65, 0, z0 + 1.5), V(ix + 0.65, 0.18, z1 - 1.5), { kind: 'concrete', ground: true });
      this.kit.box(ix, 0.18, cz, 0.45, H - 0.18, 0.45, M.plasticWhite, { kind: 'metal' });
      for (const k of [-1, 1]) {
        const pz = cz + k * (z1 - z0) * 0.22;
        this.kit.box(ix, 0.18, pz, 0.62, 1.75, 1.1, M.plasticWhite, { kind: 'metal' });
        this.kit.box(ix, 1.93, pz, 0.66, 0.2, 1.14, signMat || M.painted.red, { col: false });
        for (const sx of [-1, 1]) {
          this.kit.box(ix + sx * 0.315, 1.15, pz, 0.01, 0.3, 0.45, M.screen, { col: false, cast: false });
          this.kit.box(ix + sx * 0.33, 0.7, pz + 0.3, 0.06, 0.3, 0.1, M.plasticBlack, { col: false, cast: false });
          this.kit.tube(V(ix + sx * 0.33, 0.8, pz + 0.3), V(ix + sx * 0.45, 0.25, pz + 0.55), 0.018, M.rubber, { seg: 5, cast: false });
        }
      }
      for (const k of [-1, 1]) this.kit.cyl(ix, 0.18, cz + k * ((z1 - z0) / 2 - 1.8), 0.1, 0.95, M.painted.yellow, { seg: 10 });
    }
  }

  /** tall price sign on a pole */
  priceSign(x, z, rot, name) {
    const M = this.M;
    this.kit.box(x, 0, z, 0.3, 6.2, 0.3, M.galvanized);
    this.kit.box(x, 6.2, z, 2.6, 1.0, 0.36, M.painted.red, { rot, col: false });
    this.kit.box(x, 4.6, z, 2.4, 1.5, 0.3, M.plasticWhite, { rot, col: false });
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const k of [1, -1]) {
      const ox = s * 0.19 * k, oz = c * 0.19 * k, rr = rot + (k < 0 ? Math.PI : 0);
      this.kit.sign(x + ox, 6.7, z + oz, rr, name, { bg: '#b5231b', fg: '#f6f2e6', w: 512, h: 196, size: 110, pw: 2.4, ph: 0.9 });
      this.kit.sign(x + ox * 0.85, 5.35, z + oz * 0.85, rr, 'REGULAR  3.49\nPREMIUM  3.89\nDIESEL  4.19', { bg: '#efece2', fg: '#1a1a1a', w: 512, h: 320, size: 64, pw: 2.2, ph: 1.35 });
    }
  }

  /** church steeple on a solid tower block: belfry louvres, clock, spire and cross */
  steeple(x0, z0, x1, z1, h, spire, roofMat) {
    const M = this.M, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0;
    // belfry louvres on each face
    const faces = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const [fx, fz] of faces) {
      const px = cx + fx * (w / 2 + 0.01), pz = cz + fz * (w / 2 + 0.01), rot = fx ? Math.PI / 2 : 0;
      this.kit.box(px, h - 3.2, pz, fx ? 0.04 : 1.4, 2.0, fz ? 0.04 : 1.4, M.winBack.dark, { col: false });
      for (let i = 0; i < 7; i++) this.kit.box(px + fx * 0.04, h - 3.1 + i * 0.27, pz + fz * 0.04, fx ? 0.03 : 1.3, 0.05, fz ? 0.03 : 1.3, M.trim.dark, { rot: { x: fz ? -0.5 * fz : 0, y: 0, z: fx ? 0.5 * fx : 0 }, col: false, cast: false });
      this.kit.box(px + fx * 0.05, h - 1.05, pz + fz * 0.05, fx ? 0.12 : 1.7, 0.16, fz ? 0.12 : 1.7, M.foundation, { col: false });
      // clock face lower down
      const g = geo('clock', () => new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2));
      _q.setFromEuler(_e.set(0, rot, 0)); _m.compose(V(px + fx * 0.03, h - 5.3, pz + fz * 0.03), _q, _s.set(0.8, 0.8, 0.06));
      this.gb.add(g, _m, M.plasticWhite, 1, { cast: false });
      this.kit.box(px + fx * 0.08, h - 5.3, pz + fz * 0.08, fx ? 0.02 : 0.05, 0.55, fz ? 0.02 : 0.05, M.plasticBlack, { col: false, cast: false });
      this.kit.box(px + fx * 0.08, h - 5.32, pz + fz * 0.08, fx ? 0.02 : 0.4, 0.04, fz ? 0.02 : 0.4, M.plasticBlack, { rot: { x: 0, y: 0, z: 0.6 }, col: false, cast: false });
    }
    // cornice and spire
    this.kit.box(cx, h, cz, w + 0.5, 0.3, w + 0.5, M.foundation, { col: false });
    const top = V(cx, h + 0.3 + spire, cz), e = w / 2 + 0.05, y0 = h + 0.3;
    const C = [V(cx - e, y0, cz - e), V(cx + e, y0, cz - e), V(cx + e, y0, cz + e), V(cx - e, y0, cz + e)];
    for (let i = 0; i < 4; i++) {
      const a = C[i], b = C[(i + 1) % 4];
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(top, a));
      const pts = n.y < 0 ? [b, a, top] : [a, b, top];
      const g = new THREE.BufferGeometry().setFromPoints(pts); g.computeVertexNormals();
      _m.identity(); this.gb.add(g, _m, roofMat, 2, { cast: true });
    }
    this.kit.box(cx, top.y - 0.1, cz, 0.08, 1.5, 0.08, M.steel, { col: false });
    this.kit.box(cx, top.y + 0.9, cz, 0.6, 0.08, 0.08, M.steel, { col: false });
  }
  // ------------------------------------------------------------------ checkpoint props
  /** sandbag wall along a segment, layers high (0.15 m each) */
  sandbags(a, b, layers = 5) {
    const M = this.M;
    const bag = geo('bag', () => new RoundedBoxGeometry(0.58, 0.16, 0.34, 2, 0.06));
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.6)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let l = 0; l < layers; l++) for (let i = 0; i < n + (l % 2 ? 0 : 0); i++) {
      const t = (i + 0.5 + (l % 2) * 0.5) / n; if (t > 1.0) continue;
      for (const off of layers > 4 && l < 2 ? [-0.18, 0.18] : [0]) {
        const px = a[0] + (b[0] - a[0]) * t - Math.sin(yaw) * off, pz = a[1] + (b[1] - a[1]) * t - Math.cos(yaw) * off;
        _q.setFromEuler(_e.set(0, yaw + Math.sin(i * 7.1 + l * 3.3) * 0.07, Math.sin(i * 3.7 + l) * 0.03));
        _m.compose(V(px, 0.08 + l * 0.15, pz), _q, _s.set(1, 1, 1));
        this.gb.add(bag, _m, M.sandbag, 0.8, { cast: true });
      }
    }
    const hgt = 0.15 * layers;
    const lo = [Math.min(a[0], b[0]) - 0.25, Math.min(a[1], b[1]) - 0.25], hi = [Math.max(a[0], b[0]) + 0.25, Math.max(a[1], b[1]) + 0.25];
    this.level.addBox(V(lo[0], 0, lo[1]), V(hi[0], hgt, hi[1]), { kind: 'concrete', nav: false });
    if (hgt > 0.45) this.navLine(a, b);
  }

  /** concertina wire coils along a segment */
  razorWire(a, b) {
    const M = this.M;
    const ring = geo('coil', () => new THREE.TorusGeometry(0.42, 0.005, 3, 14));
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let t = 0; t < L; t += 0.22) {
      const k = t / L;
      _q.setFromEuler(_e.set(0, yaw + Math.PI / 2, 0.35 * Math.sin(t * 3)));
      _m.compose(V(a[0] + (b[0] - a[0]) * k, 0.42, a[1] + (b[1] - a[1]) * k), _q, _s.set(1, 1, 1));
      this.gb.add(ring, _m, M.galvanized, 1, { cast: false });
    }
    this.colLine(a, b, 0.85, 0.35, 'metal'); this.navLine(a, b, 1.0);
  }

  /** concrete jersey barrier, 3 m */
  jersey(x, z, yaw) {
    const M = this.M;
    const g = geo('jersey', () => {
      const sh = new THREE.Shape([[-0.3, 0], [0.3, 0], [0.28, 0.08], [0.12, 0.32], [0.08, 0.81], [-0.08, 0.81], [-0.12, 0.32], [-0.28, 0.08]].map(([a, b]) => new THREE.Vector2(a, b)));
      return new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }).translate(0, 0, -1.5).rotateY(Math.PI / 2);
    });
    _q.setFromEuler(_e.set(0, yaw, 0)); _m.compose(V(x, 0, z), _q, _s.set(1, 1, 1));
    this.gb.add(g, _m, M.sidewalk, 1.5, { cast: true });
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (3 * c + 0.6 * s) / 2, hz = (3 * s + 0.6 * c) / 2;
    this.level.addBox(V(x - hx, 0, z - hz), V(x + hx, 0.81, z + hz), { kind: 'concrete' });
  }

  /** trailer light tower: four heads on a mast; returns the light position and aim */
  /** build fn's geometry as its own group (not merged into the town chunks) so a script can change it later */
  detached(scene, fn) {
    const k = this.kit, saved = k.gb; k.gb = new GeoBuilder(1000);
    let out;
    try { out = fn(); } finally { const g = new THREE.Group(); k.gb.build(g); k.gb = saved; scene.add(g); out = { ...(out || {}), group: g }; }
    return out;
  }

  /**
   * fuel tanker: a cab-over tractor and a single-barrel trailer, length along local +x from the
   * cab (front) to the rear valves. Returns the barrel centre and the valve points (world).
   */
  tanker(x, z, yaw, o = {}) {
    const M = this.M, k = this.kit, c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    const bx = (u, y, v, w, h, d, mat, ro = {}) => { const [px, pz] = P(u, v); k.box(px, y, pz, w, h, d, mat, { rot: ro.rx || ro.rz ? { x: ro.rx || 0, y: yaw, z: ro.rz || 0 } : yaw, col: false, cast: ro.cast }); };
    const bar = (u, y, v, r, len, mat) => { const [px, pz] = P(u, v); k.cyl(px, y, pz, r, len, mat, { rz: Math.PI / 2, ry: yaw, col: false, seg: 24 }); };   // horizontal along -u from (u, v)
    const paint = o.paint || M.painted.white, cabPaint = o.cab || M.painted.red;
    // a wheel on side sv: the axle along local v (Rz lays the cylinder on -x, the extra quarter turn points that at v)
    const wheel = (u, sv) => {
      const v0 = sv > 0 ? 0.95 : -1.29;
      const [px, pz] = P(u, v0); k.cyl(px, 0.5, pz, 0.5, 0.34, M.rubber, { rz: Math.PI / 2, ry: yaw + Math.PI / 2, col: false, seg: 18 });
      const [hx, hz] = P(u, sv > 0 ? 1.29 : -1.3); k.cyl(hx, 0.5, hz, 0.24, 0.01, M.galvanized, { rz: Math.PI / 2, ry: yaw + Math.PI / 2, col: false, seg: 14, cast: false });
    };
    // trailer barrel (u 0 .. 9), on a frame, with end caps, a catwalk and the hazard placards
    const R = 1.08, y0 = 1.35;
    bar(9.0, y0, 0, R, 8.6, paint);
    for (const [u, dir] of [[0.4, -1], [9.0, 1]]) { const [px, pz] = P(u + dir * 0.06, 0); k.cyl(px, y0, pz, R * 0.92, 0.12, paint, { rz: Math.PI / 2, ry: yaw, col: false, seg: 24 }); }
    for (const u of [2.0, 4.4, 6.8]) bar(u + 0.06, y0, 0, R + 0.03, 0.12, M.steel);   // girth rings
    bx(4.7, y0 + R - 0.02, 0, 7.6, 0.06, 0.5, M.galvanized);                       // catwalk
    for (const u of [2.2, 4.7, 7.2]) bx(u, y0 + R + 0.04, 0, 0.6, 0.14, 0.6, M.steel);   // manway lids
    for (const sv of [-1, 1]) {
      bx(4.7, 0.62, sv * 0.55, 8.6, 0.28, 0.18, M.darkSteel);                      // frame rails
      bx(8.4, 0.95, sv * (R + 0.02), 0.32, 0.32, 0.01, M.painted.orange, { cast: false });   // UN placard
      bx(1.6, 0.95, sv * (R + 0.02), 0.32, 0.32, 0.01, M.painted.orange, { cast: false });
      bx(4.7, 1.2, sv * (R + 0.015), 4.0, 0.22, 0.01, M.painted.red, { cast: false });       // FLAMMABLE band
      for (const u of [7.6, 8.6]) wheel(u, sv);
    }
    bx(5.0, 0.9, 0, 1.2, 0.5, 2.3, M.darkSteel);                                    // landing legs/box
    // rear: valve manifold, hose tray, bumper
    bx(9.25, 0.55, 0, 0.5, 0.45, 2.1, M.darkSteel);
    for (const sv of [-0.55, 0.55]) { bar(9.55, 0.78, sv, 0.08, 0.3, M.painted.yellow); bx(9.6, 0.7, sv, 0.08, 0.22, 0.22, M.painted.red); }
    bx(9.5, 0.25, 0, 0.18, 0.18, 2.4, M.hazard);
    // tractor (u -3.7 .. -0.2): cab-over with a raked windshield, roof fairing, slatted grille,
    // steel bumper, entry steps, door seams and handles, mirrors on arms, saddle tanks, one stack
    const F = -3.62;                                                                 // cab front face
    bx(-1.9, 0.7, 0, 3.2, 0.3, 1.9, M.darkSteel);                                    // chassis
    bx(-1.0, 1.0, 0, 1.4, 0.12, 1.5, M.darkSteel);                                   // fifth wheel plate
    bx(-2.68, 0.95, 0, 1.88, 1.05, 2.3, cabPaint);                                   // lower cab
    bx(-2.58, 2.0, 0, 1.68, 0.88, 2.26, cabPaint);                                   // greenhouse
    bx(-2.5, 2.88, 0, 1.5, 0.06, 2.2, cabPaint);                                     // roof
    bx(-2.35, 2.94, 0, 1.1, 0.3, 2.1, cabPaint, { rz: -0.32 });                      // air deflector
    bx(-3.43, 2.04, 0, 0.05, 0.8, 2.04, M.carGlass, { rz: 0.12, cast: false });       // windshield
    bx(-3.45, 2.42, 0, 0.07, 0.05, 2.1, M.darkSteel, { rz: 0.12, cast: false });      // its frame
    bx(-3.42, 2.0, 0, 0.07, 0.06, 2.1, M.darkSteel, { cast: false });
    bx(-3.47, 2.0, 0, 0.05, 0.86, 0.05, M.darkSteel, { rz: 0.12, cast: false });       // centre post
    bx(F - 0.01, 1.05, 0, 0.04, 0.8, 1.7, M.darkSteel, { cast: false });              // grille recess
    for (let i = 0; i < 6; i++) bx(F - 0.03, 1.12 + i * 0.12, 0, 0.03, 0.035, 1.64, M.chrome, { cast: false });
    bx(F - 0.12, 0.45, 0, 0.22, 0.32, 2.42, M.steel);                                // bumper
    bx(F - 0.12, 0.45, 0, 0.05, 0.05, 2.42, M.darkSteel, { cast: false });
    bx(F - 0.03, 1.92, 0, 0.03, 0.06, 2.3, M.chrome, { cast: false });               // drip rail
    for (const sv of [-1, 1]) {
      bx(F - 0.02, 0.78, sv * 0.86, 0.04, 0.2, 0.34, M.galvanized, { cast: false });  // headlamp bezel
      bx(F - 0.04, 0.8, sv * 0.86, 0.02, 0.15, 0.28, M.carGlass, { cast: false });    // lens (dark: no power)
      bx(-2.55, 2.06, sv * 1.135, 1.2, 0.66, 0.01, M.carGlass, { cast: false });      // door window
      bx(-2.55, 2.4, sv * 1.14, 1.26, 0.04, 0.02, M.darkSteel, { cast: false });
      bx(-1.88, 1.0, sv * 1.152, 0.02, 1.88, 0.01, M.darkSteel, { cast: false });     // door seams
      bx(-3.12, 1.0, sv * 1.152, 0.02, 1.0, 0.01, M.darkSteel, { cast: false });
      bx(-2.05, 1.62, sv * 1.165, 0.2, 0.04, 0.03, M.chrome, { cast: false });       // handle
      bx(-1.78, 1.2, sv * 1.165, 0.04, 1.3, 0.04, M.chrome, { cast: false });        // grab bar
      for (const [y, d] of [[0.5, 0.26], [0.85, 0.18]]) bx(-2.0, y, sv * (1.15 + d / 2 - 0.08), 0.5, 0.04, d, M.galvanized);   // steps
      bx(-3.48, 2.2, sv * 1.3, 0.04, 0.04, 0.36, M.darkSteel, { cast: false });       // mirror arm
      bx(-3.48, 2.1, sv * 1.48, 0.1, 0.42, 0.18, M.plasticBlack);                     // mirror
      const [px, pz] = P(-1.2, sv * 1.05); k.cyl(px, 0.55, pz, 0.28, 1.1, M.chrome, { rz: Math.PI / 2, ry: yaw, col: false, seg: 18 });   // saddle tank
      for (const u of [-3.0, -0.6]) wheel(u, sv);
      bx(-3.0, 1.0, sv * 1.05, 1.0, 0.08, 0.5, M.darkSteel, { cast: false });        // fenders
      bx(-0.6, 1.0, sv * 1.05, 1.0, 0.08, 0.5, M.darkSteel, { cast: false });
      bx(-2.65, 2.9, sv * 0.8, 0.12, 0.08, 0.12, M.painted.orange, { cast: false });  // marker lamps
    }
    { const [px, pz] = P(-1.7, -0.9); k.cyl(px, 1.0, pz, 0.08, 2.6, M.chrome, { col: false, seg: 10 }); k.cyl(px, 3.6, pz, 0.09, 0.04, M.darkSteel, { col: false, seg: 10 }); }
    // collision: the tractor and the trailer as two boxes (plus a nav blocker under the barrel)
    for (const [u0, u1, h] of [[-3.7, -0.2, 2.95], [0.3, 9.6, 2.45]]) {
      const pts = [P(u0, -1.25), P(u1, -1.25), P(u0, 1.25), P(u1, 1.25)];
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
      this.kit.level.addBox(new THREE.Vector3(Math.min(...xs), 0, Math.min(...zs)), new THREE.Vector3(Math.max(...xs), h, Math.max(...zs)), { kind: 'metal' });
    }
    const ctr = P(4.7, 0);
    return { center: [ctr[0], y0, ctr[1]], valves: [-0.55, 0.55].map((sv) => { const [px, pz] = P(9.95, sv); return [px, 0.9, pz, [c, -s]]; }) };
  }

  /** a skid-mounted backup generator against a wall (length along local u, front toward +v) */
  generator(x, z, yaw) {
    const M = this.M, k = this.kit, c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    const bx = (u, y, v, w, h, d, mat, cast = true) => { const [px, pz] = P(u, v); k.box(px, y, pz, w, h, d, mat, { rot: yaw, col: false, cast }); };
    bx(0, 0, 0, 2.2, 0.15, 1.1, M.darkSteel);
    bx(0, 0.15, 0, 2.1, 1.2, 1.0, M.painted.green);
    for (let i = 0; i < 9; i++) bx(-0.9 + i * 0.12, 0.45, 0.505, 0.06, 0.6, 0.01, M.darkSteel, false);   // louvres
    bx(0.75, 0.6, 0.505, 0.4, 0.5, 0.02, M.painted.gray, false);   // control panel
    bx(0.75, 0.95, 0.52, 0.06, 0.04, 0.01, M.lampRed, false);
    { const [px, pz] = P(-0.8, -0.2); k.cyl(px, 1.35, pz, 0.06, 0.6, M.rusty, { col: false, seg: 10 }); }
    const pts = [P(-1.1, -0.55), P(1.1, -0.55), P(-1.1, 0.55), P(1.1, 0.55)];
    k.level.addBox(new THREE.Vector3(Math.min(...pts.map((p) => p[0])), 0, Math.min(...pts.map((p) => p[1]))), new THREE.Vector3(Math.max(...pts.map((p) => p[0])), 1.4, Math.max(...pts.map((p) => p[1]))), { kind: 'metal' });
    const [px, pz] = P(0.75, 0.56);
    return { panel: [px, 0.85, pz, [s, c]] };
  }

  lightTower(x, z, yaw, aim) {
    const M = this.M, c = Math.cos(yaw), s = Math.sin(yaw);
    this.kit.box(x, 0.35, z, 2.6, 1.1, 1.3, M.painted.yellow, { rot: yaw, kind: 'metal' });
    for (const k of [-0.8, 0.8]) this.kit.cyl(x + c * k, 0, z - s * k, 0.32, 0.22, M.rubber, { rx: Math.PI / 2, ry: yaw, seg: 12, col: false });
    this.kit.box(x - c * 1.6, 0.4, z + s * 1.6, 0.8, 0.08, 0.08, M.darkSteel, { rot: yaw, col: false });
    for (const k of [-1, 1]) this.kit.box(x + c * 1.1 * k, 0, z - s * 1.1 * k, 0.12, 0.4, 0.12, M.darkSteel, { col: false });
    const H = 7.5;
    this.kit.box(x, 1.45, z, 0.16, H - 1.45, 0.16, M.galvanized, { col: false });
    const ax = Math.cos(aim), az = -Math.sin(aim);
    this.kit.box(x, H, z, 1.8, 0.1, 0.1, M.galvanized, { rot: aim + Math.PI / 2, col: false });
    for (const k of [-0.65, -0.22, 0.22, 0.65]) {
      const px = x + az * k, pz = z - ax * k;
      this.kit.box(px, H + 0.05, pz, 0.36, 0.36, 0.2, M.darkSteel, { rot: { x: 0, y: aim + Math.PI / 2, z: 0 }, col: false });
      this.kit.box(px + ax * 0.11, H + 0.08, pz + az * 0.11, 0.3, 0.3, 0.02, M.lampCold, { rot: { x: 0, y: aim + Math.PI / 2, z: 0 }, col: false, cast: false });
    }
    return { pos: V(x + ax * 0.4, H + 0.1, z + az * 0.4), dir: V(ax, -0.32, az).normalize() };
  }
}
