// Prop kit: primitives + assemblies merged into static chunk meshes, with colliders.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const UBOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const UCYL = (seg) => new THREE.CylinderGeometry(1, 1, 1, seg, 1).translate(0, 0.5, 0);
const CYLS = {};
const cyl = (seg = 20) => CYLS[seg] || (CYLS[seg] = UCYL(seg));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
const Y = new THREE.Vector3(0, 1, 0);

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

export class PropKit {
  constructor(level, gb, mats, scene) {
    this.level = level; this.gb = gb; this.M = mats; this.scene = scene;
    this.r = rng(1337);
    this.dynamic = []; // animated props {obj, update(dt,t)}
  }

  // ------------------------------------------------------------ primitives
  /** box with bottom-center at (x, y, z); rot = yaw (radians) or {x,y,z} euler */
  box(x, y, z, w, h, d, mat, o = {}) {
    if (typeof o.rot === 'object') _e.set(o.rot.x || 0, o.rot.y || 0, o.rot.z || 0); else _e.set(0, o.rot || 0, 0);
    _q.setFromEuler(_e);
    _m.compose(_p.set(x, y, z), _q, _s.set(w, h, d));
    this.gb.add(UBOX, _m, mat, o.tile ?? 1.5, { cast: o.cast !== false, uvOffset: o.uvo ?? (x * 0.37 + z * 0.61) % 1 });
    if (o.col !== false && h > 0.25 && !(typeof o.rot === 'object' && (o.rot.x || o.rot.z))) {
      const yaw = typeof o.rot === 'object' ? (o.rot.y || 0) : (o.rot || 0);
      const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
      const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
      const shrink = o.colShrink ?? 0;
      this.level.addBox(new THREE.Vector3(x - hx + shrink, y, z - hz + shrink), new THREE.Vector3(x + hx - shrink, y + h, z + hz - shrink), { kind: o.kind || 'metal', nav: o.nav });
    } else if (o.colBox) {
      this.level.addBox(o.colBox[0], o.colBox[1], { kind: o.kind || 'metal', nav: o.nav });
    }
  }

  /** vertical cylinder with bottom center at (x,y,z) */
  cyl(x, y, z, r, h, mat, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e);
    _m.compose(_p.set(x, y, z), _q, _s.set(r, h, r));
    this.gb.add(cyl(o.seg || 20), _m, mat, o.tile ?? 1.5, { cast: o.cast !== false, uvOffset: (x * 0.31 + z * 0.17) % 1 });
    if (o.col !== false && h > 0.25 && !o.rx && !o.rz) {
      const k = r * 0.9;
      this.level.addBox(new THREE.Vector3(x - k, y, z - k), new THREE.Vector3(x + k, y + h, z + k), { kind: o.kind || 'metal', nav: o.nav });
    }
  }

  /** tube between points a and b */
  tube(a, b, r, mat, o = {}) {
    const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length(); dir.normalize();
    _q.setFromUnitVectors(Y, dir);
    _m.compose(_p.copy(a), _q, _s.set(r, len, r));
    this.gb.add(cyl(o.seg || 12), _m, mat, o.tile ?? 1, { cast: o.cast !== false });
    if (o.col) {
      const mn = new THREE.Vector3().copy(a).min(b).subScalar(r), mx = new THREE.Vector3().copy(a).max(b).addScalar(r);
      this.level.addBox(mn, mx, { kind: 'metal', nav: o.nav });
    }
  }

  geo(geometry, matrix, mat, tile = 1, o = {}) { this.gb.add(geometry, matrix, mat, tile, { cast: o.cast !== false, keepUV: o.keepUV }); }

  // ------------------------------------------------------------ assemblies
  crate(x, z, s = 1, rot = 0, y = 0) {
    const M = this.M, w = s, h = s * 0.95;
    this.box(x, y, z, w * 0.94, h * 0.94, w * 0.94, M.woodDark, { rot, tile: 1, kind: 'wood' });
    const c = Math.cos(rot), sn = Math.sin(rot);
    const P = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    const t = 0.07 * s;
    // frame slats
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const [px, pz] = P(lx * (w / 2 - t / 2), lz * (w / 2 - t / 2));
      this.box(px, y, pz, t, h, t, M.wood, { rot, col: false, tile: 1 });
    }
    for (const yy of [y, y + h - t]) for (const lz of [-1, 1]) {
      const [px, pz] = P(0, lz * (w / 2 - t / 2)); this.box(px, yy, pz, w, t, t, M.wood, { rot, col: false });
      const [qx, qz] = P(lz * (w / 2 - t / 2), 0); this.box(qx, yy, qz, t, t, w, M.wood, { rot, col: false });
    }
    // diagonal brace
    const [bx, bz] = P(0, w / 2 - t / 2 + 0.005);
    this.box(bx, y + h * 0.1, bz, t, h * 1.15, t * 0.8, M.wood, { rot: { x: 0, y: rot, z: 0.78 }, col: false });
  }

  pallet(x, z, rot = 0, y = 0) {
    const M = this.M;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let i = -2; i <= 2; i++) {
      const lx = i * 0.27; this.box(x + lx * c, y + 0.1, z - lx * s, 0.14, 0.03, 1.0, M.wood, { rot, col: false });
    }
    for (const lz of [-0.45, 0, 0.45]) this.box(x + lz * s, y, z + lz * c, 1.2, 0.1, 0.1, M.wood, { rot, col: false });
    this.level.addBox(new THREE.Vector3(x - 0.6, y, z - 0.6), new THREE.Vector3(x + 0.6, y + 0.13, z + 0.6), { kind: 'wood', nav: false });
  }

  boxStack(x, z, rot, y = 0, n = 4) {
    const M = this.M, r = this.r;
    this.pallet(x, z, rot, y);
    let top = y + 0.13;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let lv = 0; lv < n; lv++) {
      const h = 0.35 + r() * 0.2;
      for (let i = 0; i < 4; i++) {
        if (r() < 0.12 && lv > 0) continue;
        const lx = (i % 2 - 0.5) * 0.56, lz = ((i >> 1) - 0.5) * 0.48;
        this.box(x + lx * c + lz * s + (r() - 0.5) * 0.04, top, z - lx * s + lz * c + (r() - 0.5) * 0.04, 0.54, h, 0.46, M.cardboard, { rot: rot + (r() - 0.5) * 0.08, col: false, tile: 0.8 });
      }
      top += h;
    }
    this.level.addBox(new THREE.Vector3(x - 0.6, y, z - 0.55), new THREE.Vector3(x + 0.6, top, z + 0.55), { kind: 'wood' });
  }

  drum(x, z, mat, o = {}) {
    const M = this.M, y = o.y || 0;
    if (o.tipped) {
      const a = o.rot || 0;
      _q.setFromEuler(_e.set(Math.PI / 2, a, 0, 'YXZ'));
      _m.compose(_p.set(x, y + 0.29, z), _q, _s.set(0.29, 0.88, 0.29));
      const g = cyl(20).clone().translate(0, -0.5, 0);
      this.gb.add(g, _m, mat, 1, {});
      this.level.addBox(new THREE.Vector3(x - 0.45, y, z - 0.45), new THREE.Vector3(x + 0.45, y + 0.58, z + 0.45), { kind: 'metal', nav: false });
      return;
    }
    this.cyl(x, y, z, 0.29, 0.88, mat, { seg: 20 });
    for (const h of [0.02, 0.3, 0.58, 0.86]) this.cyl(x, y + h, z, 0.3, 0.025, M.darkSteel, { seg: 20, col: false });
    this.cyl(x, y + 0.875, z, 0.27, 0.01, M.darkSteel, { col: false });
  }

  container(x, z, rot, color, y = 0, open = false) {
    const M = this.M, L = 6.06, Wd = 2.44, H = 2.6;
    const mat = M.corrugated[color];
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    // walls (thin) so the doors can open
    const t = 0.06;
    for (const side of [-1, 1]) {
      const [px, pz] = P(side * (Wd / 2 - t / 2), 0);
      this.box(px, y + 0.15, pz, t, H - 0.3, L - 0.2, mat, { rot, col: false, tile: 2.4 });
    }
    const [fx, fz] = P(0, -L / 2 + t / 2);
    this.box(fx, y + 0.15, fz, Wd - 0.1, H - 0.3, t, mat, { rot, col: false, tile: 2.4 });
    this.box(x, y + H - 0.15, z, Wd, 0.15, L, M.painted.dark, { rot, col: false });
    this.box(x, y, z, Wd, 0.15, L, M.painted.dark, { rot, col: false });
    // corner posts
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const [px, pz] = P(sx * (Wd / 2 - 0.08), sz * (L / 2 - 0.08));
      this.box(px, y, pz, 0.16, H, 0.16, M.painted.dark, { rot, col: false });
    }
    // doors
    const [dx, dz] = P(0, L / 2 - 0.05);
    if (!open) {
      for (const side of [-1, 1]) {
        const [px, pz] = P(side * Wd / 4, L / 2 - 0.05);
        this.box(px, y + 0.15, pz, Wd / 2 - 0.04, H - 0.3, 0.05, mat, { rot, col: false, tile: 2.4 });
        for (const k of [-0.25, 0.25]) {
          const [qx, qz] = P(side * Wd / 4 + k * 0.8, L / 2);
          this.box(qx, y + 0.2, qz, 0.04, H - 0.4, 0.04, M.steel, { rot, col: false });
        }
      }
    } else {
      // one door swung open 100 deg
      const [hx, hz] = P(Wd / 2, L / 2);
      const a = rot - 1.75;
      this.box(hx + Math.cos(a) * Wd / 4, y + 0.15, hz - Math.sin(a) * Wd / 4, Wd / 2 - 0.04, H - 0.3, 0.05, mat, { rot: a, col: false });
      const [px, pz] = P(-Wd / 4, L / 2 - 0.05);
      this.box(px, y + 0.15, pz, Wd / 2 - 0.04, H - 0.3, 0.05, mat, { rot, col: false });
    }
    void dx; void dz;
    const hx = (Wd * Math.abs(c) + L * Math.abs(s)) / 2, hz = (Wd * Math.abs(s) + L * Math.abs(c)) / 2;
    this.level.addBox(new THREE.Vector3(x - hx, y, z - hz), new THREE.Vector3(x + hx, y + H, z + hz), { kind: 'metal' });
  }

  truck(x, z, rot) {
    const M = this.M, c = Math.cos(rot), s = Math.sin(rot);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    // cargo box (lz from -3.2 to 3.2), cab ahead (+lz)
    let [px, pz] = P(0, -0.9);
    this.box(px, 1.05, pz, 2.5, 2.5, 6.4, M.corrugated.gray, { rot, col: false, tile: 2.4 });
    [px, pz] = P(0, 2.95); this.box(px, 0.75, pz, 2.4, 0.5, 1.0, M.painted.dark, { rot, col: false });
    // chassis
    [px, pz] = P(0, 0); this.box(px, 0.55, pz, 1.2, 0.35, 9.4, M.darkSteel, { rot, col: false });
    // cab
    [px, pz] = P(0, 3.9); this.box(px, 0.95, pz, 2.4, 1.15, 1.9, M.painted.white, { rot, col: false });
    [px, pz] = P(0, 3.6); this.box(px, 2.1, pz, 2.35, 0.95, 1.3, M.painted.white, { rot, col: false });
    [px, pz] = P(0, 4.27); this.box(px, 2.15, pz, 2.2, 0.8, 0.05, M.glass, { rot: { x: -0.25, y: rot, z: 0 }, col: false, cast: false });
    [px, pz] = P(0, 4.86); this.box(px, 0.6, pz, 2.45, 0.35, 0.18, M.darkSteel, { rot, col: false });
    // grille + lights
    [px, pz] = P(0, 4.86); this.box(px, 1.0, pz, 1.4, 0.5, 0.04, M.darkSteel, { rot, col: false });
    for (const sd of [-0.95, 0.95]) { [px, pz] = P(sd, 4.87); this.box(px, 1.05, pz, 0.3, 0.18, 0.03, M.plasticWhite, { rot, col: false }); }
    // wheels
    for (const lz of [-3.0, -1.7, 3.5]) for (const sd of [-1.05, 1.05]) {
      [px, pz] = P(sd, lz);
      _q.setFromEuler(_e.set(0, rot, Math.PI / 2, 'YXZ'));
      _m.compose(_p.set(px, 0.5, pz), _q, _s.set(0.5, 0.32, 0.5));
      this.gb.add(cyl(18).clone().translate(0, -0.5, 0), _m, M.rubber, 1, {});
      _m.compose(_p.set(px + Math.sign(sd) * 0.02 * c, 0.5, pz - Math.sign(sd) * 0.02 * s), _q, _s.set(0.28, 0.34, 0.28));
      this.gb.add(cyl(12).clone().translate(0, -0.5, 0), _m, M.steel, 1, {});
    }
    // mirrors
    for (const sd of [-1.35, 1.35]) { [px, pz] = P(sd, 4.2); this.box(px, 1.9, pz, 0.06, 0.4, 0.22, M.darkSteel, { rot, col: false }); }
    const hx = (2.6 * Math.abs(c) + 10 * Math.abs(s)) / 2, hz = (2.6 * Math.abs(s) + 10 * Math.abs(c)) / 2;
    [px, pz] = P(0, 0.4);
    this.level.addBox(new THREE.Vector3(px - hx, 0, pz - hz), new THREE.Vector3(px + hx, 3.55, pz + hz), { kind: 'metal' });
  }

  forklift(x, z, rot) {
    const M = this.M, c = Math.cos(rot), s = Math.sin(rot);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    let [px, pz] = P(0, 0);
    this.box(px, 0.25, pz, 1.15, 0.9, 2.0, M.painted.yellow, { rot, col: false });
    [px, pz] = P(0, -0.85); this.box(px, 0.2, pz, 1.1, 1.1, 0.5, M.darkSteel, { rot, col: false });
    // cage
    for (const [lx, lz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.45], [0.5, 0.45]]) { [px, pz] = P(lx, lz); this.box(px, 1.15, pz, 0.06, 1.1, 0.06, M.darkSteel, { rot, col: false }); }
    [px, pz] = P(0, 0); this.box(px, 2.22, pz, 1.1, 0.06, 1.05, M.darkSteel, { rot, col: false });
    // seat & wheel
    [px, pz] = P(0, -0.15); this.box(px, 1.15, pz, 0.5, 0.15, 0.45, M.fabric, { rot, col: false });
    [px, pz] = P(0, 0.35); this.box(px, 1.45, pz, 0.35, 0.04, 0.35, M.rubber, { rot: { x: -0.6, y: rot, z: 0 }, col: false });
    // mast and forks
    [px, pz] = P(0, 1.05); this.box(px, 0.1, pz, 0.9, 2.6, 0.12, M.darkSteel, { rot, col: false });
    for (const lx of [-0.3, 0.3]) { [px, pz] = P(lx, 1.65); this.box(px, 0.08, pz, 0.12, 0.05, 1.1, M.darkSteel, { rot, col: false }); }
    for (const lz of [-0.65, 0.6]) for (const lx of [-0.55, 0.55]) {
      [px, pz] = P(lx, lz);
      _q.setFromEuler(_e.set(0, rot, Math.PI / 2, 'YXZ'));
      _m.compose(_p.set(px, 0.27, pz), _q, _s.set(0.27, 0.22, 0.27));
      this.gb.add(cyl(14).clone().translate(0, -0.5, 0), _m, M.rubber, 1, {});
    }
    const hx = (1.3 * Math.abs(c) + 3 * Math.abs(s)) / 2, hz = (1.3 * Math.abs(s) + 3 * Math.abs(c)) / 2;
    [px, pz] = P(0, 0.4);
    this.level.addBox(new THREE.Vector3(px - hx, 0, pz - hz), new THREE.Vector3(px + hx, 2.25, pz + hz), { kind: 'metal' });
  }

  /** pallet rack row along x from x0 to x1 at center z */
  rack(x0, x1, z, opts = {}) {
    const M = this.M, r = this.r;
    const depth = 1.1, H = opts.h || 5.2, bay = (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 2.7));
    const nb = Math.round((x1 - x0) / bay);
    const levels = [0.0, 1.7, 3.35, 5.0].filter((v) => v < H - 0.3);
    for (let i = 0; i <= nb; i++) {
      const x = x0 + i * bay;
      for (const sz of [-1, 1]) this.box(x, 0, z + sz * (depth / 2 - 0.05), 0.09, H, 0.09, M.painted.blue, { col: false });
      // bracing
      for (let k = 0; k < 4; k++) this.box(x, 0.4 + k * 1.2, z, 0.03, 0.03, depth - 0.1, M.painted.blue, { col: false, rot: { x: k % 2 ? 0.75 : -0.75, y: 0, z: 0 } });
    }
    for (let i = 0; i < nb; i++) {
      const xa = x0 + i * bay, xc = xa + bay / 2;
      for (const lv of levels) {
        if (lv > 0) for (const sz of [-1, 1]) this.box(xc, lv - 0.12, z + sz * (depth / 2 - 0.05), bay - 0.09, 0.12, 0.07, M.painted.orange, { col: false });
        // pallets with goods
        for (const off of [-0.65, 0.65]) {
          if (r() < 0.22) continue;
          const px = xc + off * (bay / 2.7);
          const base = lv + (lv > 0 ? 0.0 : 0.0);
          const kind = r();
          if (kind < 0.5) {
            const n = 2 + Math.floor(r() * 2);
            this.pallet(px, z, Math.PI / 2, base);
            for (let k = 0; k < n; k++) for (let q = 0; q < 2; q++) this.box(px + (q - 0.5) * 0.5, base + 0.13 + k * 0.4, z + (r() - 0.5) * 0.05, 0.48, 0.38, 0.95, M.cardboard, { col: false, tile: 0.8 });
          } else if (kind < 0.75) {
            this.pallet(px, z, Math.PI / 2, base);
            for (const dzz of [-0.25, 0.25]) for (const dxx of [-0.25, 0.25]) this.drum(px + dxx, z + dzz, r() < 0.5 ? M.painted.blue : M.painted.green, { y: base + 0.13 });
          } else {
            this.box(px, base + 0.0, z, 1.0, 0.9 + r() * 0.4, 0.95, M.plasticWhite, { col: false, tile: 0.8 });
          }
        }
      }
    }
    this.level.addBox(new THREE.Vector3(x0 - 0.05, 0, z - depth / 2), new THREE.Vector3(x1 + 0.05, H, z + depth / 2), { kind: 'metal' });
  }

  pipeRun(a, b, r, mat, brackets = 3) {
    this.tube(a, b, r, mat, { seg: 14, cast: true });
    const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length();
    for (let t = brackets; t < len; t += brackets) {
      const p = new THREE.Vector3().copy(a).addScaledVector(dir, t / len);
      this.box(p.x, p.y - r - 0.02, p.z, Math.abs(dir.z) > Math.abs(dir.x) ? 0.25 : 0.05, 0.03, Math.abs(dir.z) > Math.abs(dir.x) ? 0.05 : 0.25, this.M.darkSteel, { col: false });
      this.cyl(p.x, p.y, p.z, r * 1.25, 0.06, this.M.darkSteel, { col: false, rz: Math.abs(dir.x) > 0.5 ? Math.PI / 2 : 0, rx: Math.abs(dir.z) > 0.5 ? Math.PI / 2 : 0, seg: 12 });
    }
  }

  ibeam(a, b, h = 0.35, w = 0.2, mat) {
    const M = this.M; mat = mat || M.rusty;
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), rot = Math.atan2(dx, dz);
    const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
    this.box(cx, a.y - h, cz, w, 0.025, len, mat, { rot, col: false, tile: 2 });
    this.box(cx, a.y - 0.025, cz, w, 0.025, len, mat, { rot, col: false, tile: 2 });
    this.box(cx, a.y - h, cz, 0.02, h, len, mat, { rot, col: false, tile: 2 });
  }

  desk(x, z, rot) {
    const M = this.M, c = Math.cos(rot), s = Math.sin(rot);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    let [px, pz] = P(0, 0);
    this.box(px, 0.72, pz, 1.6, 0.04, 0.8, M.woodDark, { rot, col: false });
    for (const lx of [-0.75, 0.75]) { [px, pz] = P(lx, 0); this.box(px, 0, pz, 0.05, 0.72, 0.75, M.painted.gray, { rot, col: false }); }
    [px, pz] = P(0.45, 0); this.box(px, 0.05, pz, 0.6, 0.65, 0.7, M.painted.gray, { rot, col: false });
    this.level.addBox(new THREE.Vector3(x - 0.85, 0, z - 0.85), new THREE.Vector3(x + 0.85, 0.76, z + 0.85).setX(x + 0.85), { kind: 'wood' });
  }

  monitor(x, y, z, rot, mat) {
    const M = this.M;
    this.box(x, y, z, 0.2, 0.02, 0.15, M.plasticBlack, { rot, col: false });
    this.box(x, y, z, 0.04, 0.12, 0.04, M.plasticBlack, { rot, col: false });
    const c = Math.cos(rot), s = Math.sin(rot);
    this.box(x - s * 0.02, y + 0.1, z - c * 0.02, 0.5, 0.32, 0.05, M.plasticBlack, { rot, col: false });
    this.box(x + s * 0.006, y + 0.115, z + c * 0.006, 0.46, 0.28, 0.01, mat || M.screen, { rot, col: false, cast: false });
  }

  chair(x, z, rot, tipped = false) {
    const M = this.M, c = Math.cos(rot), s = Math.sin(rot);
    if (tipped) {
      this.box(x, 0.2, z, 0.5, 0.08, 0.5, M.fabric, { rot: { x: 1.4, y: rot, z: 0 }, col: false });
      this.box(x + s * 0.3, 0.02, z + c * 0.3, 0.5, 0.08, 0.6, M.fabric, { rot, col: false });
      return;
    }
    this.cyl(x, 0, z, 0.03, 0.45, M.darkSteel, { col: false });
    this.box(x, 0.45, z, 0.5, 0.08, 0.5, M.fabric, { rot, col: false });
    this.box(x - s * 0.24, 0.5, z - c * 0.24, 0.46, 0.5, 0.06, M.fabric, { rot, col: false });
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; this.box(x + Math.cos(a) * 0.15, 0.03, z + Math.sin(a) * 0.15, 0.3, 0.03, 0.04, M.darkSteel, { rot: -a, col: false }); }
  }

  locker(x, z, rot, n = 4, color = 'teal') {
    const M = this.M, c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < n; i++) {
      const lx = (i - (n - 1) / 2) * 0.42;
      const px = x + lx * c, pz = z - lx * s;
      this.box(px, 0.08, pz, 0.4, 1.85, 0.5, M.painted[color], { rot, col: false, tile: 1 });
      // vents and handle
      const fx = px + s * 0.255, fz = pz + c * 0.255;
      for (let k = 0; k < 3; k++) this.box(fx, 1.5 + k * 0.05, fz, 0.22, 0.012, 0.01, M.darkSteel, { rot, col: false });
      this.box(fx + c * 0.13, 1.0, fz - s * 0.13, 0.02, 0.12, 0.02, M.steel, { rot, col: false });
      if (this.r() < 0.25) {
        // door hanging open
        const hx = px + s * 0.25 - c * 0.2, hz = pz + c * 0.25 + s * 0.2;
        const a = rot + 1.3 + this.r() * 0.4;
        this.box(hx + Math.sin(a) * 0.2, 0.1, hz + Math.cos(a) * 0.2, 0.02, 1.8, 0.38, M.painted[color], { rot: a + Math.PI / 2, col: false });
      }
    }
    this.box(x, 0, z, n * 0.42, 0.08, 0.5, M.darkSteel, { rot, col: false });
    const w = n * 0.42;
    const hx = (w * Math.abs(c) + 0.5 * Math.abs(s)) / 2, hz = (w * Math.abs(s) + 0.5 * Math.abs(c)) / 2;
    this.level.addBox(new THREE.Vector3(x - hx, 0, z - hz), new THREE.Vector3(x + hx, 1.95, z + hz), { kind: 'metal' });
  }

  labBench(x, z, len, rot) {
    const M = this.M, c = Math.cos(rot), s = Math.sin(rot);
    this.box(x, 0, z, len, 0.88, 0.85, M.painted.white, { rot, col: false });
    this.box(x, 0.88, z, len + 0.05, 0.04, 0.9, M.darkSteel, { rot, col: false });
    // shelf riser
    this.box(x, 0.92, z, len, 0.5, 0.06, M.painted.white, { rot, col: false });
    this.box(x - s * 0.15, 1.42, z - c * 0.15, len, 0.03, 0.35, M.steel, { rot, col: false });
    // bottles / instruments
    for (let i = 0; i < len * 3; i++) {
      if (this.r() < 0.4) continue;
      const lx = (i / (len * 3) - 0.5) * (len - 0.3), lz = 0.15 + this.r() * 0.2;
      const px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      const kind = this.r();
      if (kind < 0.5) this.cyl(px, 0.92, pz, 0.03 + this.r() * 0.03, 0.1 + this.r() * 0.2, this.r() < 0.5 ? M.glassTank : M.plasticWhite, { col: false, seg: 10 });
      else if (kind < 0.8) this.box(px, 0.92, pz, 0.25, 0.15 + this.r() * 0.2, 0.22, M.plasticWhite, { rot: rot + this.r(), col: false });
      else this.monitor(px, 0.92, pz, rot, M.screen);
    }
    const hx = (len * Math.abs(c) + 0.9 * Math.abs(s)) / 2, hz = (len * Math.abs(s) + 0.9 * Math.abs(c)) / 2;
    this.level.addBox(new THREE.Vector3(x - hx, 0, z - hz), new THREE.Vector3(x + hx, 0.92, z + hz), { kind: 'metal' });
  }

  gurney(x, z, rot, tipped = false) {
    const M = this.M;
    if (tipped) {
      this.box(x, 0.0, z, 0.7, 0.06, 2.0, M.steel, { rot: { x: 0, y: rot, z: 1.45 }, col: false });
      this.box(x, 0.4, z, 0.65, 0.12, 1.9, M.mattress, { rot: { x: 0, y: rot, z: 1.45 }, col: false });
      this.level.addBox(new THREE.Vector3(x - 0.5, 0, z - 1.0), new THREE.Vector3(x + 0.5, 0.75, z + 1.0), { kind: 'metal' });
      return;
    }
    const c = Math.cos(rot), s = Math.sin(rot);
    this.box(x, 0.72, z, 0.7, 0.05, 2.0, M.steel, { rot, col: false });
    this.box(x, 0.77, z, 0.65, 0.1, 1.9, M.mattress, { rot, col: false });
    for (const [lx, lz] of [[-0.3, -0.9], [0.3, -0.9], [-0.3, 0.9], [0.3, 0.9]]) {
      const px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      this.cyl(px, 0.1, pz, 0.018, 0.62, M.steel, { col: false, seg: 8 });
      this.cyl(px, 0.0, pz, 0.05, 0.1, M.rubber, { col: false, seg: 10 });
    }
    const hx = (0.7 * Math.abs(c) + 2.0 * Math.abs(s)) / 2, hz = (0.7 * Math.abs(s) + 2.0 * Math.abs(c)) / 2;
    this.level.addBox(new THREE.Vector3(x - hx, 0, z - hz), new THREE.Vector3(x + hx, 0.88, z + hz), { kind: 'metal' });
  }

  sandbags(x, z, len, rot, rows = 3) {
    const M = this.M, c = Math.cos(rot), s = Math.sin(rot);
    const bagMat = M.burlap;
    const n = Math.round(len / 0.55);
    for (let rI = 0; rI < rows; rI++) for (let i = 0; i < n - (rI % 2); i++) {
      const lx = (i - (n - 1) / 2 + (rI % 2) * 0.5) * 0.55;
      const px = x + lx * c, pz = z - lx * s;
      _q.setFromEuler(_e.set(0, rot + (this.r() - 0.5) * 0.15, 0));
      _m.compose(_p.set(px, 0.09 + rI * 0.17, pz), _q, _s.set(0.29, 0.1, 0.2));
      this.gb.add(this.bagGeo || (this.bagGeo = new THREE.SphereGeometry(1, 12, 8)), _m, bagMat, 0.6, {});
    }
    const hx = (len * Math.abs(c) + 0.45 * Math.abs(s)) / 2, hz = (len * Math.abs(s) + 0.45 * Math.abs(c)) / 2;
    this.level.addBox(new THREE.Vector3(x - hx, 0, z - hz), new THREE.Vector3(x + hx, rows * 0.17 + 0.02, z + hz), { kind: 'wood' });
  }

  debris(x0, z0, x1, z1, n, set = 'industrial') {
    const M = this.M, r = this.r;
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
      if (!this.level.walkable(Math.floor(x), Math.floor(z))) continue;
      const k = r();
      const rot = { x: (r() - 0.5) * 0.3, y: r() * 6.28, z: (r() - 0.5) * 0.3 };
      if (k < 0.3) this.box(x, 0, z, 0.05 + r() * 0.25, 0.02 + r() * 0.06, 0.05 + r() * 0.2, r() < 0.5 ? M.ceiling : M.walls.corridor, { rot, col: false, tile: 0.5 });
      else if (k < 0.5) this.box(x, 0.003, z, 0.21, 0.002, 0.29, M.paper, { rot: { x: 0, y: r() * 6.28, z: 0 }, col: false, cast: false });
      else if (k < 0.62 && set !== 'lab') this.tube(new THREE.Vector3(x, 0.03, z), new THREE.Vector3(x + (r() - 0.5) * 1.6, 0.03, z + (r() - 0.5) * 1.6), 0.025, M.rusty, { seg: 8 });
      else if (k < 0.74) this.box(x, 0, z, 0.3 + r() * 0.5, 0.02, 0.05 + r() * 0.1, M.wood, { rot, col: false });
      else if (k < 0.84) this.box(x, 0, z, 0.25, 0.25, 0.25, M.cardboard, { rot: { x: 0, y: r() * 6.28, z: r() < 0.3 ? 1.57 : 0 }, col: false, tile: 0.6 });
      else if (k < 0.92) this.cyl(x, 0, z, 0.035, 0.12, r() < 0.5 ? M.steel : M.plasticWhite, { col: false, seg: 8, rz: r() < 0.6 ? 1.57 : 0 });
      else this.box(x, 0, z, 0.4 + r() * 0.4, 0.015, 0.3 + r() * 0.3, M.glass, { rot, col: false, cast: false });
    }
  }

  // ------------------------------------------------------------ street furniture (outdoor maps)
  /**
   * Cobra-head street light: concrete footing, tapered galvanised pole with a handhole, an
   * up-swept arm and a die-cast head with a glowing refractor bowl. yaw points the arm.
   * Returns the light position and aim for lights.add('street', ...).
   */
  streetLight(x, z, yaw, lensMat, o = {}) {
    const M = this.M, H = o.h ?? 7.4, reach = o.reach ?? 1.9;
    const ax = Math.cos(yaw), az = Math.sin(yaw);
    const at = (d, y) => new THREE.Vector3(x + ax * d, y, z + az * d);
    // footing, base plate, anchor nuts
    this.cyl(x, 0, z, 0.27, 0.22, M.sidewalk || M.floorConcrete, { seg: 18, col: false, tile: 1.5 });
    this.box(x, 0.22, z, 0.3, 0.025, 0.3, M.galvanized, { rot: yaw, col: false });
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      this.cyl(x + (u * c - v * sn) * 0.11, 0.245, z + (u * sn + v * c) * 0.11, 0.016, 0.035, M.galvanized, { seg: 6, col: false, cast: false });
    }
    // tapered pole with a handhole cover
    _m.compose(_p.set(x, 0.245 + H / 2, z), _q.identity(), _s.set(1, 1, 1));
    this.gb.add(new THREE.CylinderGeometry(0.062, 0.1, H, 18, 1), _m, M.galvanized, 1.5, { cast: true });
    this.level.addBox(new THREE.Vector3(x - 0.1, 0, z - 0.1), new THREE.Vector3(x + 0.1, H, z + 0.1), { kind: 'metal' });
    this.box(x - ax * 0.095, 0.62, z - az * 0.095, 0.012, 0.22, 0.08, M.galvanized, { rot: yaw + Math.PI / 2, col: false, cast: false });
    // arm: clamp, up-swept bend, straight run
    const top = H + 0.245;
    this.cyl(x, top - 0.55, z, 0.085, 0.16, M.galvanized, { seg: 14, col: false });
    const a0 = at(0.05, top - 0.47), a1 = at(0.75, top - 0.12), a2 = at(reach, top - 0.02);
    this.tube(a0, a1, 0.042, M.galvanized); this.tube(a1, a2, 0.04, M.galvanized);
    // head: housing along the arm with a slight upward tilt, refractor bowl underneath
    const hx = reach + 0.32, tilt = 0.08;
    const head = new RoundedBoxGeometry(0.8, 0.16, 0.36, 3, 0.06);
    _q.setFromEuler(_e.set(0, -yaw, tilt, 'YXZ'));
    _m.compose(at(hx, top + 0.01), _q, _s.set(1, 1, 1));
    this.gb.add(head, _m, M.polePaint || M.darkSteel, 1, { cast: true });
    const bowl = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    _m.compose(at(hx + 0.04, top - 0.06), _q, _s.set(0.3, 0.075, 0.15));
    this.gb.add(bowl, _m, lensMat, 1, { cast: false });
    const pos = at(hx + 0.04, top - 0.17);
    const dir = new THREE.Vector3(ax * 0.12, -1, az * 0.12).normalize();
    return { pos, dir };
  }

  /**
   * Raised sidewalk slab (0.15 m) with a cast kerb on the road edges and a concrete gutter pan
   * in front of it. edges: any of 'n','s','e','w' (n = -z side). Walkable: player and zombies
   * step up onto it.
   */
  sidewalk(x0, z0, x1, z1, edges = '', o = {}) {
    const M = this.M, h = o.h ?? 0.15, mat = o.mat || M.sidewalk;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    this.box(cx, 0, cz, x1 - x0, h, z1 - z0, mat, { col: false, tile: 3, uvo: 0 });
    this.level.addBox(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, h, z1), { kind: 'concrete', ground: true });
    const kw = 0.16, gw = 0.32;
    for (const e of edges) {
      const alongX = e === 'n' || e === 's';
      const sg = e === 'n' || e === 'w' ? -1 : 1;
      const L = alongX ? x1 - x0 : z1 - z0;
      const ex = alongX ? cx : (sg > 0 ? x1 : x0), ez = alongX ? (sg > 0 ? z1 : z0) : cz;
      // kerb stone: a hair proud of the slab with a rounded-looking chamfer strip
      const kx = alongX ? ex : ex - sg * kw / 2, kz = alongX ? ez - sg * kw / 2 : ez;
      this.box(kx, 0, kz, alongX ? L : kw, h + 0.008, alongX ? kw : L, M.sidewalk, { col: false, tile: 1.5 });
      // gutter pan on the road side
      const gx = alongX ? ex : ex + sg * gw / 2, gz = alongX ? ez + sg * gw / 2 : ez;
      this.box(gx, 0, gz, alongX ? L : gw, 0.012, alongX ? gw : L, M.sidewalk, { col: false, tile: 1.5, cast: false });
    }
  }

  /** painted road line from a to b ([x,z]); dash/gap in metres (dash 0 = solid) */
  roadLine(a, b, o = {}) {
    const M = this.M, w = o.w ?? 0.12, mat = o.mat || M.roadPaintWhite, dash = o.dash ?? 0, gap = o.gap ?? 0;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(-uz, ux);
    const seg = dash > 0 ? dash : L, step = dash > 0 ? dash + gap : L;
    for (let t = 0; t + seg <= L + 1e-3; t += step) {
      const m = t + seg / 2;
      this.box(a[0] + ux * m, 0.0, a[1] + uz * m, seg, 0.006, w, mat, { rot: yaw, col: false, cast: false, tile: mat.userData.tile ?? 1.5, uvo: 0 });
    }
  }

  sign(x, y, z, rot, text, opts = {}) {
    const m = this.M.signMaker(text, opts);
    const w = opts.pw || 1.2, h = opts.ph || 0.38;
    const g = new THREE.PlaneGeometry(w, h);
    _q.setFromEuler(_e.set(0, rot, 0));
    _m.compose(_p.set(x, y, z), _q, _s.set(1, 1, 1));
    this.gb.add(g, _m, m, 1, { keepUV: true, cast: false });
  }
}
