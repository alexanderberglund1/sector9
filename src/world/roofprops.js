// Rooftop kit (St. Aldric's open roof): packaged air handlers, a cooling tower, ducts, ventilators,
// pipe racks, the atrium skylight, a water tank, the antenna mast, the helipad and its floodlights,
// parapet flashing, sandbags and flares. Built like the hospital kit: local frames merged into the
// static chunks, y = world height of the surface a prop stands on. Fans and the windsock are the
// only separate meshes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HospitalKit } from './hospitalprops.js';
import { rng } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const G = {};
const geo = (k, f) => G[k] || (G[k] = f());
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _o = V(1, 1, 1);

export class RoofKit extends HospitalKit {
  /** flat-shaded polygon (counter-clockwise from its front) in a frame */
  poly(f, pts, mat, o = {}) {
    const g = new THREE.BufferGeometry(), n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.flatMap(() => [n.x, n.y, n.z]), 3));
    const idx = []; for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1); g.setIndex(idx);
    f.put(g, mat, new THREE.Matrix4(), o.cast !== false, o.tile ?? 1.5);
  }

  /** painted artwork lying on the roof, w x d metres; draw(ctx, w, h) */
  paint(key, x, y, z, w, d, yaw, px, draw, wear) {
    const mat = this.M.floorPaint(key, Math.round(px), Math.round(px * d / w), draw, wear);
    const g = geo(`pl${w}_${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-PI / 2));
    _m.compose(V(x, y + 0.004, z), _q.setFromEuler(_e.set(0, yaw, 0)), _o);
    this.gb.add(g, _m, mat, 1, { cast: false, keepUV: true });
  }

  // ------------------------------------------------------------------ fans
  /** axial fan in a shroud, facing up: bell mouth, guard rings, hub; blades spin when o.rpm is set */
  fan(f, x, y, z, R, o = {}) {
    const M = this.M;
    f.cyl(x, y + 0.004, z, R * 0.98, 0.008, M.plasticBlack, { seg: 28, cast: false });
    const ring = geo('shroud', () => new THREE.CylinderGeometry(1, 1.06, 1, 30, 1, true));
    f.put(ring, M.hvacDark, f._lm(x, y + 0.09, z, R + 0.03, 0.18, R + 0.03));
    f.put(geo('shroudIn', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 30, 1, true); g.index.array.reverse(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; }), M.hvacDark, f._lm(x, y + 0.09, z, R + 0.02, 0.18, R + 0.02), false);
    const n = Math.max(3, Math.round(R / 0.09));
    for (let i = 1; i <= n; i++) f.ring(x, y + 0.185, z, R * i / n, 0.005, M.galvanized, { rx: PI / 2, ry: 0, cast: false });
    for (let i = 0; i < 4; i++) f.box(x, y + 0.18, z, R * 2.04, 0.012, 0.018, M.galvanized, { ry: i * PI / 4, cast: false });
    f.cyl(x, y + 0.12, z, R * 0.17, 0.12, M.darkSteel, { seg: 14, cast: false });
    // blades: their own mesh so they can turn
    const blades = geo('blades', () => {
      const pos = [], nrm = [], idx = [];
      for (let k = 0; k < 5; k++) {
        const a = k * PI * 2 / 5, c = Math.cos(a), s = Math.sin(a), b = pos.length / 3;
        const P = [[0.15, 0.05, -0.1], [0.95, 0.02, -0.27], [0.97, -0.05, 0.22], [0.15, -0.05, 0.1]];
        for (const [u, h, w] of P) { pos.push(u * c - w * s, h, u * s + w * c); nrm.push(0, 1, 0); }
        idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setIndex(idx); return g;
    });
    const at = f.world(x, y + 0.09, z);
    if (o.rpm) {
      const m = new THREE.Mesh(blades, M.steel); m.position.copy(at); m.scale.setScalar(R); m.castShadow = false; m.receiveShadow = true;
      this.kit.scene.add(m); const w = o.rpm * PI / 30;
      this.kit.dynamic.push({ obj: m, update: (dt) => { m.rotation.y -= w * dt; } });
    } else { _m.compose(at, _q.setFromEuler(_e.set(0, o.rot ?? 0.4, 0)), V(R, R, R)); this.gb.add(blades, _m, M.steel, 1, { cast: false }); }
  }

  // ------------------------------------------------------------------ plant
  /** packaged rooftop unit, long axis x: curb, panelled cabinet, coil section with two fans, intake hood */
  rtu(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), L = o.L ?? 3.8, W = 2.0, H = 1.75, c0 = 0.32, body = o.mat || M.hvac;
    f.box(0, c0 / 2, 0, L - 0.2, c0, W - 0.2, M.galvanized);
    f.box(0, c0 + 0.03, 0, L + 0.04, 0.06, W + 0.04, M.hvacDark);
    const y0 = c0 + 0.06, xc = L * 0.08;                     // the coil section runs from xc to L/2
    f.rbox((-L / 2 + xc) / 2, y0 + H / 2, 0, xc + L / 2, H, W, 0.025, body);
    // cabinet: recessed panel joints, doors with hinges and latches, a rain lip
    for (const sz of [-1, 1]) {
      const zf = sz * (W / 2 + 0.002), n = 3, pw = (xc + L / 2) / n;
      for (let i = 1; i < n; i++) f.box(-L / 2 + pw * i, y0 + H / 2, zf, 0.012, H - 0.08, 0.004, M.plasticBlack, { cast: false });
      for (let i = 0; i < n; i++) {
        const px = -L / 2 + pw * (i + 0.5);
        f.rbox(px, y0 + H / 2 - 0.02, zf + sz * 0.008, pw - 0.09, H - 0.2, 0.024, 0.01, body);
        for (const k of [-0.5, 0.5]) f.cyl(px - pw / 2 + 0.07, y0 + H / 2 + k * (H - 0.5), zf + sz * 0.024, 0.012, 0.1, M.steel, { seg: 6, cast: false });
        f.rbox(px + pw / 2 - 0.12, y0 + H * 0.52, zf + sz * 0.032, 0.035, 0.15, 0.03, 0.008, M.plasticBlack, { cast: false });
      }
      f.box(-L / 2 + pw * 0.5, y0 + H * 0.72, zf + sz * 0.022, 0.24, 0.13, 0.003, M.plasticYellow, { cast: false });
      f.box(-L / 2 + pw * 1.5, y0 + H * 0.78, zf + sz * 0.022, 0.3, 0.16, 0.003, M.stainless, { cast: false });
      // coil: dark fins behind a wire guard
      const cx = (xc + L / 2) / 2, cw = L / 2 - xc;
      f.box(cx, y0 + H / 2, sz * (W / 2 - 0.09), cw - 0.06, H - 0.16, 0.06, M.finCoil, { cast: false });
      for (let i = 0; i < 9; i++) f.box(cx, y0 + 0.14 + i * (H - 0.28) / 8, zf - sz * 0.02, cw - 0.06, 0.008, 0.008, M.galvanized, { cast: false });
      for (let i = 0; i <= 5; i++) f.box(xc + 0.04 + i * (cw - 0.08) / 5, y0 + H / 2, zf - sz * 0.012, 0.008, H - 0.16, 0.008, M.galvanized, { cast: false });
    }
    const cx = (xc + L / 2) / 2, cw = L / 2 - xc;
    f.box(cx, y0 + 0.04, 0, cw, 0.08, W, body); f.box(cx, y0 + H - 0.04, 0, cw, 0.08, W, body);
    for (const sz of [-1, 1]) f.box(L / 2 - 0.04, y0 + H / 2, sz * (W / 2 - 0.04), 0.08, H, 0.08, body);
    f.box(L / 2 - 0.09, y0 + H / 2, 0, 0.06, H - 0.16, W - 0.16, M.finCoil, { cast: false });
    for (let i = 0; i < 9; i++) f.box(L / 2 - 0.02, y0 + 0.14 + i * (H - 0.28) / 8, 0, 0.008, 0.008, W - 0.1, M.galvanized, { cast: false });
    f.rbox(0, y0 + H + 0.02, 0, L + 0.08, 0.05, W + 0.08, 0.02, body);
    for (const k of [-1, 1]) this.fan(f, cx, y0 + H + 0.045, k * W * 0.245, Math.min(0.44, cw * 0.42), { rpm: o.rpm && (o.rpm + k * 14), rot: k });
    // outside-air hood on the far end, a bird screen under it
    const hx = -L / 2, hy = y0 + H * 0.9;
    this.poly(f, [V(hx, hy, -W * 0.38), V(hx - 0.62, hy - 0.42, -W * 0.38), V(hx - 0.62, hy - 0.42, W * 0.38), V(hx, hy, W * 0.38)], body);
    this.poly(f, [V(hx - 0.62, hy - 0.42, -W * 0.38), V(hx - 0.62, hy - 0.72, -W * 0.38), V(hx - 0.62, hy - 0.72, W * 0.38), V(hx - 0.62, hy - 0.42, W * 0.38)], body);
    for (const s of [-1, 1]) { const p = [V(hx, hy, s * W * 0.38), V(hx, hy - 0.72, s * W * 0.38), V(hx - 0.62, hy - 0.72, s * W * 0.38), V(hx - 0.62, hy - 0.42, s * W * 0.38)]; this.poly(f, s > 0 ? p.reverse() : p, body); }
    f.box(hx - 0.31, hy - 0.71, 0, 0.6, 0.01, W * 0.74, M.finCoil, { cast: false });
    // disconnect switch, conduit and gas line off to the side on rubber blocks
    f.rbox(-L * 0.1, y0 + 0.95, -W / 2 - 0.09, 0.26, 0.38, 0.13, 0.015, M.painted.gray);
    f.box(-L * 0.1 + 0.15, y0 + 1.0, -W / 2 - 0.09, 0.03, 0.14, 0.03, M.plasticRed, { cast: false });
    f.pipe([V(-L * 0.1, y0 + 0.77, -W / 2 - 0.09), V(-L * 0.1, 0.12, -W / 2 - 0.09), V(-L * 0.1, 0.12, -W / 2 - 0.55)], 0.018, M.galvanized);
    f.pipe([V(L * 0.02, y0 + 0.4, W / 2), V(L * 0.02, y0 + 0.4, W / 2 + 0.14), V(L * 0.02, 0.13, W / 2 + 0.14), V(L * 0.02, 0.13, W / 2 + 0.6)], 0.022, M.painted.yellow);
    this.col(x, y, z, yaw, L / 2 + 0.05, W / 2 + 0.05, y0 + H + 0.2, 'metal', { decal: true });
    if (!o.noHood) { const h = f.world(hx - 0.3, 0, 0); this.col(h.x, y, h.z, yaw, 0.34, W * 0.38, hy, 'metal', { y0: 0.9, decal: true }); }
  }

  /** induced-draught cooling tower: louvred casing on a steel base, fan stack, ladder, sump piping */
  coolingTower(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), S = 3.1, H = 2.9, b = 0.5;
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) f.box(sx * (S / 2 - 0.12), b / 2, sz * (S / 2 - 0.12), 0.16, b, 0.16, M.hvacDark);
    for (const sz of [-1, 1]) f.box(0, b - 0.06, sz * (S / 2 - 0.12), S, 0.14, 0.14, M.hvacDark);
    f.rbox(0, b + 0.25, 0, S, 0.5, S, 0.03, M.hvac);                                   // basin
    f.box(0, b + 0.5 + 0.55, 0, S - 0.34, 1.1, S - 0.34, M.finCoil, { cast: true });    // wet fill behind the louvres
    f.rbox(0, b + 1.6 + (H - 1.6) / 2, 0, S, H - 1.6, S, 0.03, M.hvac);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * (S / 2 - 0.05), b + 1.05, sz * (S / 2 - 0.05), 0.1, 1.12, 0.1, M.hvac);
    for (let i = 0; i < 7; i++) for (const k of [-1, 1]) {
      const yy = b + 0.6 + i * 0.155;
      f.box(0, yy, k * (S / 2 - 0.07), S - 0.2, 0.012, 0.17, M.galvanized, { rx: k * 0.75 });
      f.box(k * (S / 2 - 0.07), yy, 0, 0.17, 0.012, S - 0.2, M.galvanized, { rz: -k * 0.75 });
    }
    for (const k of [-1, 1]) for (const t of [-0.33, 0.33]) { f.box(t * S, b + 2.25, k * (S / 2 + 0.004), 0.014, H - 1.7, 0.006, M.plasticBlack, { cast: false }); f.box(k * (S / 2 + 0.004), b + 2.25, t * S, 0.006, H - 1.7, 0.014, M.plasticBlack, { cast: false }); }
    const top = b + H;
    f.put(geo('stack', () => new THREE.CylinderGeometry(1, 1.12, 1, 36, 1, true)), M.hvac, f._lm(0, top + 0.28, 0, 1.18, 0.56, 1.18));
    this.fan(f, 0, top + 0.4, 0, 1.14, { rpm: o.rpm });
    // caged ladder to the deck
    const lz = S / 2 + 0.16;
    for (const s of [-1, 1]) f.tube(V(-0.9 + s * 0.2, 0.1, lz), V(-0.9 + s * 0.2, top + 0.9, lz), 0.02, M.galvanized);
    for (let i = 0; i < 12; i++) f.tube(V(-1.1, 0.35 + i * 0.28, lz), V(-0.7, 0.35 + i * 0.28, lz), 0.012, M.galvanized, { seg: 6, cast: false });
    // guard rail round the deck
    for (const s of [-1, 1]) {
      f.tube(V(-S / 2, top + 0.95, s * S / 2 * 0.98), V(S / 2, top + 0.95, s * S / 2 * 0.98), 0.018, M.galvanized); f.tube(V(s * S / 2 * 0.98, top + 0.95, -S / 2), V(s * S / 2 * 0.98, top + 0.95, S / 2), 0.018, M.galvanized);
      for (const t of [-1, 0, 1]) { f.tube(V(t * S / 2 * 0.98, top, s * S / 2 * 0.98), V(t * S / 2 * 0.98, top + 0.95, s * S / 2 * 0.98), 0.016, M.galvanized, { seg: 6 }); if (!t) f.tube(V(s * S / 2 * 0.98, top, 0), V(s * S / 2 * 0.98, top + 0.95, 0), 0.016, M.galvanized, { seg: 6 }); }
    }
    // supply and return risers
    for (const [px, m] of [[0.5, M.painted.green], [1.0, M.painted.blue]]) {
      f.pipe([V(px, b + 0.3, -S / 2), V(px, b + 0.3, -S / 2 - 0.35), V(px, 0.0, -S / 2 - 0.35)], 0.1, m, { seg: 16 });
      f.cyl(px, b + 0.3, -S / 2 - 0.12, 0.15, 0.03, M.darkSteel, { rx: PI / 2, seg: 18 }); f.cyl(px, 0.03, -S / 2 - 0.35, 0.18, 0.06, M.darkSteel, { seg: 18 });
    }
    this.col(x, y, z, yaw, S / 2 + 0.05, S / 2 + 0.05, top + 0.5, 'metal', { decal: true });
  }

  /** rectangular duct through waypoints [x, z] at height h above y, flanged every 1.2 m, on strut frames */
  duct(pts, y, h = 0.45, w = 0.8, d = 0.55, o = {}) {
    const M = this.M, f = this.F(0, y, 0);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], alongX = Math.abs(bx - ax) > Math.abs(bz - az), L = Math.hypot(bx - ax, bz - az), len = L + (i + 2 < pts.length ? w / 2 : 0) + (i ? w / 2 : 0);
      const s0 = i ? -w / 2 : 0, ux = (bx - ax) / L, uz = (bz - az) / L, cx = ax + ux * (s0 + len / 2), cz = az + uz * (s0 + len / 2);
      f.box(cx, h + d / 2, cz, alongX ? len : w, d, alongX ? w : len, M.galvanized);
      for (let t = 0.3; t < L; t += 1.2) f.box(ax + ux * t, h + d / 2, az + uz * t, alongX ? 0.035 : w + 0.07, d + 0.07, alongX ? w + 0.07 : 0.035, M.galvanized);
      for (let t = 0.9; t < L; t += 2.4) {
        const px = ax + ux * t, pz = az + uz * t;
        for (const s of [-1, 1]) { const qx = px + (alongX ? 0 : s * (w / 2 + 0.07)), qz = pz + (alongX ? s * (w / 2 + 0.07) : 0); f.box(qx, h / 2 + 0.05, qz, 0.045, h + 0.1, 0.045, M.hvacDark); f.box(qx, 0.03, qz, 0.2, 0.06, 0.2, M.rubber); }
        f.box(px, h - 0.025, pz, alongX ? 0.045 : w + 0.2, 0.05, alongX ? w + 0.2 : 0.045, M.hvacDark);
      }
      const x0 = Math.min(ax, bx) - (alongX ? 0 : w / 2), x1 = Math.max(ax, bx) + (alongX ? 0 : w / 2), z0 = Math.min(az, bz) - (alongX ? w / 2 : 0), z1 = Math.max(az, bz) + (alongX ? w / 2 : 0);
      this.level.addBox(V(x0, y, z0), V(x1, y + h + d, z1), { kind: 'metal' });
    }
    if (o.drop !== false) for (const e of [pts[0], pts[pts.length - 1]]) if (e[2]) { f.box(e[0], (h + d) / 2, e[1], w, h + d, w, M.galvanized); f.box(e[0], 0.06, e[1], w + 0.24, 0.12, w + 0.24, M.hvacDark); this.level.addBox(V(e[0] - w / 2, y, e[1] - w / 2), V(e[0] + w / 2, y + h + d, e[1] + w / 2), { kind: 'metal' }); }
  }

  /** mushroom exhaust ventilator on a curb */
  ventilator(x, y, z, s = 1) {
    const M = this.M, f = this.F(x, y, z);
    f.box(0, 0.16, 0, 0.8 * s, 0.32, 0.8 * s, M.galvanized); f.box(0, 0.335, 0, 0.9 * s, 0.03, 0.9 * s, M.galvanized);
    f.cyl(0, 0.46, 0, 0.27 * s, 0.24, M.finCoil, { seg: 22 });
    f.put(geo('dome', () => new THREE.SphereGeometry(1, 28, 10, 0, PI * 2, 0, PI / 2)), M.coping, f._lm(0, 0.58, 0, 0.52 * s, 0.32 * s, 0.52 * s));
    f.cyl(0, 0.56, 0, 0.53 * s, 0.05, M.coping, { seg: 28 }); f.cyl(0, 0.58 + 0.33 * s, 0, 0.05, 0.06, M.darkSteel, { seg: 8 });
    this.col(x, y, z, 0, 0.45 * s, 0.45 * s, 0.6 + 0.3 * s, 'metal', { decal: true });
  }
  /** plumbing stacks and a gooseneck: bare pipes in lead boots */
  stacks(x, y, z, n = 3, yaw = 0) {
    const M = this.M, f = this.F(x, y, z, yaw);
    for (let i = 0; i < n; i++) { const h = 0.45 + ((i * 37) % 5) * 0.09, px = (i - (n - 1) / 2) * 0.42; f.cyl(px, h / 2, 0, 0.055, h, M.rusty, { seg: 12 }); f.put(geo('boot', () => new THREE.CylinderGeometry(0.075, 0.19, 0.16, 16)), M.darkSteel, f._lm(px, 0.08, 0, 1, 1, 1)); }
  }
  gooseneck(x, y, z, yaw = 0, r = 0.13) {
    const M = this.M, f = this.F(x, y, z, yaw), pts = [V(0, 0, 0), V(0, 0.75, 0)];
    for (let i = 1; i <= 7; i++) { const a = i / 7 * PI * 0.94; pts.push(V(0, 0.75 + Math.sin(a) * 0.24, 0.24 - Math.cos(a) * 0.24)); }
    f.pipe(pts, r, M.galvanized, { seg: 14 }); f.cyl(0, 0.04, 0, r + 0.12, 0.08, M.darkSteel, { seg: 16 });
    this.col(x, y, z, yaw, 0.2, 0.3, 1.0);
  }

  /** pipes side by side on strut sleepers from a to b ([x, z], axis aligned). spec: [[radius, material]] */
  pipeRack(a, b, y, spec, h = 0.26) {
    const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = this.F(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]));
    const wd = spec.reduce((s, [r]) => s + r * 2 + 0.09, 0); let px = -wd / 2;
    for (const [r, m] of spec) { px += r + 0.045; f.cyl(px, h + r, L / 2, r, L, m, { rx: PI / 2, seg: r > 0.06 ? 16 : 9 }); for (let t = 1.5; t < L; t += 3) f.cyl(px, h + r, t, r + 0.012, 0.05, M.darkSteel, { rx: PI / 2, seg: 14, cast: false }); px += r + 0.045; }
    for (let t = 0.6; t < L; t += 2.2) { f.box(0, h - 0.025, t, wd + 0.16, 0.05, 0.05, M.galvanized); for (const s of [-1, 1]) { f.box(s * wd / 2, h / 2, t, 0.05, h, 0.05, M.galvanized); f.box(s * wd / 2, 0.04, t, 0.13, 0.08, 0.26, M.rubber); } }
    // low enough to step over; bodies climb it rather than stop
    const top = h + 2 * Math.max(...spec.map(([r]) => r)), alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    const hx = alongX ? 0 : wd / 2, hz = alongX ? wd / 2 : 0;
    this.level.addBox(V(Math.min(a[0], b[0]) - hx, y, Math.min(a[1], b[1]) - hz), V(Math.max(a[0], b[0]) + hx, y + Math.min(top, 0.4), Math.max(a[1], b[1]) + hz), { kind: 'metal', nav: false, ground: true });
  }

  /** glazed lantern over a hall: kerb, hipped aluminium frame, frosted panes lit from below, some smashed */
  skylight(x0, z0, x1, z1, y, o = {}) {
    const M = this.M, f = this.F(0, y, 0), k = 0.5, W = x1 - x0, D = z1 - z0, rise = 1.25, hip = D / 2 * 0.75, zm = (z0 + z1) / 2, r = rng(o.seed ?? 5);
    const mt = 0.18;
    for (const [cx, cz, sx, sz] of [[(x0 + x1) / 2, z0, W + mt, mt], [(x0 + x1) / 2, z1, W + mt, mt], [x0, zm, mt, D], [x1, zm, mt, D]]) { f.box(cx, k / 2, cz, sx, k, sz, M.hvacDark); f.box(cx, k + 0.02, cz, sx + 0.1, 0.045, sz + 0.1, M.coping); }
    const ra = V(x0 + hip, k + rise, zm), rb = V(x1 - hip, k + rise, zm), n = Math.max(3, Math.round(W / 1.05));
    f.box((ra.x + rb.x) / 2, k + rise + 0.02, zm, rb.x - ra.x + 0.1, 0.08, 0.12, M.frameAlu);
    const bar = (a, b, w = 0.03) => f.tube(a, b, w, M.frameAlu, { seg: 6 });
    // long slopes: sashes between rafters; the rafters over the hips end on the hip lines
    const ridgeAt = (x) => { const t = x < ra.x ? (x - x0) / hip : x > rb.x ? (x1 - x) / hip : 1; return Math.max(0, Math.min(1, t)); };
    for (const s of [-1, 1]) {
      const ze = zm + s * D / 2;
      const pt = (x, t) => V(x, k + 0.04 + rise * t, ze + (zm - ze) * t);
      for (let i = 0; i < n; i++) {
        const xa = x0 + W * i / n, xb = x0 + W * (i + 1) / n, ta = ridgeAt(xa), tb = ridgeAt(xb);
        for (const [u, v] of [[0, 0.5], [0.5, 1]]) {
          const a1 = Math.min(ta, v), b1 = Math.min(tb, v), a0 = Math.min(ta, u), b0 = Math.min(tb, u);
          if (a1 - a0 < 0.01 && b1 - b0 < 0.01) continue;
          const broken = r() < (o.broken ?? 0.12), P = [pt(xa, a0), pt(xb, b0), pt(xb, b1), pt(xa, a1)].filter((p, q, A) => !q || p.distanceTo(A[q - 1]) > 0.01);
          if (P.length > 2 && P[0].distanceTo(P[P.length - 1]) < 0.01) P.pop();
          this.poly(f, s > 0 ? P : P.reverse(), broken ? M.plasticBlack : M.skylight, { cast: false, tile: 3.2 });
        }
        if (i) bar(pt(xa, 0), pt(xa, ta), 0.024);
      }
      bar(pt(x0, 0), pt(x1, 0)); bar(pt(x0 + hip * 0.5, 0.5), pt(x1 - hip * 0.5, 0.5), 0.02);
      for (const [xe, rr] of [[x0, ra], [x1, rb]]) bar(V(xe, k + 0.04, ze), rr, 0.034);
    }
    for (const [xe, rr, s] of [[x0, ra, -1], [x1, rb, 1]]) {
      const A = V(xe, k + 0.04, z0), B = V(xe, k + 0.04, z1), m = V(xe, k + 0.04, zm);
      this.poly(f, s < 0 ? [A, m, rr] : [m, A, rr], M.skylight, { cast: false, tile: 3.2 }); this.poly(f, s < 0 ? [m, B, rr] : [B, m, rr], M.skylight, { cast: false, tile: 3.2 });
      bar(m, rr, 0.024); bar(A, B);
    }
    this.level.addBox(V(x0 - 0.1, y, z0 - 0.1), V(x1 + 0.1, y + k + 0.3, z1 + 0.1), { kind: 'metal', noDecal: true });
    this.level.addBox(V(x0 + hip * 0.6, y + k, z0 + D * 0.28), V(x1 - hip * 0.6, y + k + rise * 0.85, z1 - D * 0.28), { kind: 'metal', noDecal: true, nav: false });
  }

  /** banded steel water tank on a braced frame */
  waterTank(x, y, z, o = {}) {
    const M = this.M, f = this.F(x, y, z), R = 1.35, b = 0.9, H = 2.3;
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * PI / 2, a2 = a + PI / 2, q = 1.05, p = V(Math.cos(a) * q * 1.2, 0, Math.sin(a) * q * 1.2), p2 = V(Math.cos(a2) * q * 1.2, 0, Math.sin(a2) * q * 1.2);
      f.box(p.x, b / 2, p.z, 0.14, b, 0.14, M.hvacDark); f.box(p.x, 0.02, p.z, 0.34, 0.04, 0.34, M.darkSteel);
      f.tube(V(p.x, 0.1, p.z), V(p2.x, b - 0.1, p2.z), 0.022, M.hvacDark); f.tube(V(p2.x, 0.1, p2.z), V(p.x, b - 0.1, p.z), 0.022, M.hvacDark);
      f.tube(V(p.x, b, p.z), V(p2.x, b, p2.z), 0.06, M.hvacDark);
    }
    f.cyl(0, b + 0.05, 0, R + 0.08, 0.1, M.hvacDark, { seg: 32 });
    f.cyl(0, b + 0.1 + H / 2, 0, R, H, o.mat || M.hvac, { seg: 40 });
    for (const t of [0.04, 0.35, 0.68, 0.97]) f.cyl(0, b + 0.1 + H * t, 0, R + 0.022, 0.05, M.hvacDark, { seg: 40 });
    f.put(geo('cone', () => new THREE.CylinderGeometry(0.12, 1, 1, 40)), M.galvanized, f._lm(0, b + 0.1 + H + 0.2, 0, R + 0.09, 0.4, R + 0.09));
    f.cyl(0, b + H + 0.55, 0, 0.17, 0.12, M.darkSteel, { seg: 14 });
    f.pipe([V(R - 0.2, b, 0.3), V(R - 0.2, 0.2, 0.3), V(R + 0.9, 0.2, 0.3)], 0.055, M.painted.blue, { seg: 12 });
    for (const s of [-1, 1]) f.tube(V(s * 0.2, 0.05, R + 0.12), V(s * 0.2, b + H + 0.3, R + 0.12), 0.018, M.galvanized);
    for (let i = 0; i < 11; i++) f.tube(V(-0.2, 0.3 + i * 0.28, R + 0.12), V(0.2, 0.3 + i * 0.28, R + 0.12), 0.011, M.galvanized, { seg: 6, cast: false });
    this.col(x, y, z, 0, R, R, b + H + 0.3, 'metal', { decal: true });
  }

  /** three-legged lattice mast with dishes, whips and an obstruction light */
  mast(x, y, z, H = 9, lights) {
    const M = this.M, f = this.F(x, y, z, 0.3), R = (t) => 0.42 - 0.22 * t, leg = (i, t) => V(Math.cos(i * 2.094) * R(t), H * t, Math.sin(i * 2.094) * R(t)), n = Math.round(H / 0.8);
    f.cyl(0, 0.06, 0, 0.62, 0.12, M.darkSteel, { seg: 6 });
    for (let i = 0; i < 3; i++) {
      f.tube(leg(i, 0), leg(i, 1), 0.026, M.galvanized);
      for (let k = 0; k < n; k++) { f.tube(leg(i, k / n), leg((i + 1) % 3, (k + 1) / n), 0.011, M.galvanized, { seg: 5 }); f.tube(leg(i, (k + 1) / n), leg((i + 1) % 3, (k + 1) / n), 0.011, M.galvanized, { seg: 5, cast: false }); }
    }
    for (const [h, a, r] of [[H * 0.55, 0.4, 0.42], [H * 0.68, 2.6, 0.3], [H * 0.8, 4.4, 0.36]]) {
      const d = V(Math.cos(a), 0.05, Math.sin(a)), c = V(d.x * 0.55, h, d.z * 0.55);
      f.tube(V(d.x * 0.2, h, d.z * 0.2), c, 0.03, M.galvanized);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
      f.put(geo('dish', () => new THREE.CylinderGeometry(1, 0.86, 0.5, 26)), M.plasticCream, new THREE.Matrix4().compose(c.clone().addScaledVector(d, 0.08), q, V(r, 0.34, r)));
    }
    for (const [a, h] of [[0.9, 1.7], [3.0, 1.2], [5.1, 2.1]]) f.tube(V(Math.cos(a) * 0.24, H * 0.96, Math.sin(a) * 0.24), V(Math.cos(a) * 0.24, H * 0.96 + h, Math.sin(a) * 0.24), 0.009, M.plasticCream, { seg: 5, cast: false });
    f.cyl(0, H + 0.05, 0, 0.09, 0.1, M.darkSteel, { seg: 10 }); f.cyl(0, H + 0.19, 0, 0.075, 0.2, M.lampRed, { seg: 12, cast: false });
    lights?.add('emergency', V(x, y + H + 0.1, z), { dir: V(0, -1, 0), intensity: 26, range: 14, angle: 1.4 });
  }

  // ------------------------------------------------------------------ helipad
  /** landing deck markings: ring, hospital cross with the H, weight limit, edge lights and tie-downs */
  helipad(x, y, z, R, yaw, lights) {
    const M = this.M, S = R * 2 + 0.6;
    this.paint('helipad', x, y, z, S, S, yaw, 1536, (g, w) => {
      const c = w / 2, k = w / S, u = R * k;
      g.lineWidth = 0.42 * k; g.strokeStyle = '#d9d8d0'; g.beginPath(); g.arc(c, c, u - 0.21 * k, 0, 7); g.stroke();
      g.lineWidth = 0.16 * k; g.strokeStyle = '#c79a1c'; g.setLineDash([1.1 * k, 0.55 * k]); g.beginPath(); g.arc(c, c, u * 0.8, 0, 7); g.stroke(); g.setLineDash([]);
      const a = u * 0.56, b = u * 0.2; g.fillStyle = '#dedcd4'; g.fillRect(c - a, c - b, a * 2, b * 2); g.fillRect(c - b, c - a, b * 2, a * 2);
      g.fillStyle = '#a3221a'; const hw = u * 0.13, hh = u * 0.3, t = u * 0.075; g.fillRect(c - hw - t / 2, c - hh, t, hh * 2); g.fillRect(c + hw - t / 2, c - hh, t, hh * 2); g.fillRect(c - hw, c - t / 2, hw * 2, t);
      g.fillStyle = '#d9d8d0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${0.95 * k}px Rajdhani, Arial Narrow, sans-serif`;
      g.fillText('ST. ALDRIC', c, c + u * 0.685); g.fillStyle = '#c79a1c'; g.fillText('5.0 t', c + u * 0.46, c - u * 0.46);
    }, 0.52);
    for (let i = 0; i < 20; i++) {
      const a = i * PI / 10, px = x + Math.cos(a) * (R + 0.35), pz = z + Math.sin(a) * (R + 0.35), dead = i % 7 === 3, f = this.F(px, y, pz);
      f.cyl(0, 0.02, 0, 0.13, 0.04, M.darkSteel, { seg: 14 }); f.cyl(0, 0.07, 0, 0.07, 0.07, dead ? M.lampOff : lights.lampMat(px, pz, 'cage', 'lampGreen', false, y + 1), { seg: 12, cast: false });
      f.ring(0, 0.1, 0, 0.085, 0.006, M.galvanized, { rx: PI / 2, ry: 0, cast: false });
    }
    for (let i = 0; i < 6; i++) { const a = 0.26 + i * PI / 3, f = this.F(x + Math.cos(a) * R * 0.66, y, z + Math.sin(a) * R * 0.66, -a); f.cyl(0, 0.004, 0, 0.11, 0.008, M.darkSteel, { seg: 16, cast: false }); f.ring(0, 0.018, 0, 0.06, 0.009, M.steel, { rx: PI / 2 - 0.2, ry: 0, cast: false }); }
    if (lights) for (const a of [0.8, 2.4, 3.9, 5.5]) lights.add('tank', V(x + Math.cos(a) * (R + 0.35), y + 0.16, z + Math.sin(a) * (R + 0.35)), { dir: V(-Math.cos(a), 0.12, -Math.sin(a)), intensity: 5, range: 6 });
  }

  /** windsock on a tilting pole; the sock streams downwind and flutters */
  windsock(x, y, z, yaw = 0.7) {
    const M = this.M, f = this.F(x, y, z), H = 4.4;
    f.box(0, 0.05, 0, 0.45, 0.1, 0.45, M.darkSteel); f.cyl(0, H / 2, 0, 0.04, H, M.plasticCream, { seg: 12 });
    for (let i = 0; i < 3; i++) f.cyl(0, 1.0 + i * 1.1, 0, 0.042, 0.5, M.plasticRed, { seg: 12, cast: false });
    f.cyl(0, H + 0.12, 0, 0.055, 0.12, M.lampRed, { seg: 10, cast: false });
    const sock = new THREE.Group(), segs = []; sock.position.set(x, y + H - 0.12, z); sock.rotation.y = yaw;
    let par = sock;
    for (let i = 0; i < 5; i++) {
      const r0 = 0.24 - i * 0.03, m = new THREE.Mesh(geo('sock' + i, () => new THREE.CylinderGeometry(r0 - 0.03, r0, 0.42, 16, 1, true).rotateZ(-PI / 2).translate(0.21 + (i ? 0 : 0.06), 0, 0)), i % 2 ? M.linen : M.windsock);
      m.castShadow = true; m.receiveShadow = true; m.position.x = i ? (i === 1 ? 0.47 : 0.41) : 0; par.add(m); segs.push(m); par = m;
    }
    this.kit.scene.add(sock);
    this.kit.dynamic.push({ obj: sock, update: (dt, t) => { sock.rotation.y = yaw + Math.sin(t * 0.31) * 0.35 + Math.sin(t * 0.83) * 0.12; segs.forEach((m, i) => { m.rotation.z = -0.13 + Math.sin(t * 5.1 - i * 1.1) * 0.05; m.rotation.y = Math.sin(t * 4.3 - i * 0.9) * 0.06; }); } });
    this.level.addBox(V(x - 0.1, y, z - 0.1), V(x + 0.1, y + H, z + 0.1), { kind: 'metal', nav: false, noDecal: true });
  }

  /** wheeled generator floodlight: canopy, outriggers, telescoping mast, four heads aimed at [tx, tz] */
  floodTower(x, y, z, yaw, target, lights, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), H = o.H ?? 5.2;
    f.rbox(0, 0.72, 0, 1.7, 0.85, 0.95, 0.06, M.painted.yellow); f.box(0, 0.26, 0, 1.9, 0.1, 0.8, M.darkSteel);
    for (let i = 0; i < 8; i++) f.box(-0.62 + i * 0.08, 0.76, 0.478, 0.03, 0.5, 0.008, M.plasticBlack, { cast: false });
    f.box(0.45, 0.78, 0.478, 0.42, 0.36, 0.01, M.painted.dark, { cast: false }); f.box(0.36, 0.86, 0.486, 0.05, 0.03, 0.006, M.lampGreen, { cast: false });
    for (const s of [-1, 1]) { f.cyl(-0.1, 0.24, s * 0.53, 0.24, 0.14, M.rubber, { rx: PI / 2, seg: 18 }); f.cyl(-0.1, 0.24, s * 0.6, 0.12, 0.03, M.steel, { rx: PI / 2, seg: 12 }); f.box(0.8, 0.3, s * 0.75, 0.07, 0.07, 0.7, M.darkSteel); f.cyl(0.8, 0.15, s * 1.08, 0.025, 0.3, M.steel, { seg: 8 }); f.cyl(0.8, 0.015, s * 1.08, 0.1, 0.03, M.darkSteel, { seg: 12 }); }
    f.tube(V(-0.85, 0.3, 0), V(-1.5, 0.3, 0), 0.035, M.darkSteel); f.cyl(-1.5, 0.15, 0, 0.03, 0.3, M.steel, { seg: 8 }); f.cyl(0.62, 1.22, -0.28, 0.035, 0.24, M.rusty, { seg: 10 });
    f.box(-0.55, (1.1 + H * 0.6) / 2 + 0.3, 0, 0.11, H * 0.6 - 0.5, 0.11, M.galvanized); f.box(-0.55, H * 0.7, 0, 0.075, H * 0.62, 0.075, M.galvanized);
    const top = f.world(-0.55, H, 0), aim = V(target[0] - top.x, 0, target[1] - top.z), dist = aim.length(); aim.normalize();
    const g = this.F(top.x, top.y, top.z, Math.atan2(aim.x, aim.z)), tilt = Math.atan2(H - 0.5, dist);
    g.box(0, 0, 0, 1.5, 0.06, 0.06, M.galvanized);
    for (const k of [-0.56, -0.19, 0.19, 0.56]) { g.rbox(k, 0.02, 0.1, 0.32, 0.26, 0.14, 0.02, M.darkSteel, { rx: tilt }); g.box(k, 0.02 - Math.sin(tilt) * 0.076, 0.1 + Math.cos(tilt) * 0.076, 0.27, 0.21, 0.006, o.off ? M.lampOff : M.lampCold, { rx: tilt, cast: false }); }
    this.col(x, y, z, yaw, 0.95, 0.5, 1.2, 'metal', { decal: true });
    if (!o.off) lights.add(o.mains ? 'padflood' : 'mast', V(top.x + aim.x * 0.3, top.y, top.z + aim.z * 0.3), { dir: V(aim.x, -Math.tan(tilt), aim.z), intensity: o.intensity ?? 520, range: o.range ?? 26, angle: o.angle ?? 0.72 });
  }

  // ------------------------------------------------------------------ edges and odds
  /** metal cap on every parapet edge facing the roof, and the flashing strip where wall meets deck */
  flashing(y, H = 1.1) {
    const L = this.level, M = this.M, F = L.F - 1, f = this.F(0, y, 0);
    const sky = (x, z) => L.cell(x, z, F) === 1 && !!L.map.zones[L.zoneOf(x, z, F)].sky;
    const run = (hor, line, s) => {
      const N = hor ? L.W : L.D; let a = -1, tall = false;
      const flush = (b) => { if (a < 0) return; const len = b - a, c = (a + b) / 2, e = line + (s > 0 ? 0 : 1), o = -s;   // o: from the wall toward the roof
        const put = (h, w, t, off, mat) => f.box(hor ? c : e + o * off, h, hor ? e + o * off : c, hor ? len : t, w, hor ? t : len, mat, { cast: false });
        if (!tall) { f.box(hor ? c : e - o * 0.5, H + 0.03, hor ? e - o * 0.5 : c, hor ? len : 1.12, 0.05, hor ? 1.12 : len, M.coping); put(H - 0.03, 0.12, 0.02, 0.065, M.coping); for (let q = a + 1.5; q < b; q += 3) f.box(hor ? q : e - o * 0.5, H + 0.034, hor ? e - o * 0.5 : q, hor ? 0.06 : 1.14, 0.055, hor ? 1.14 : 0.06, M.coping, { cast: false }); }
        put(0.13, 0.26, 0.014, 0.008, M.hvacDark); f.box(hor ? c : e + o * 0.05, 0.05, hor ? e + o * 0.05 : c, hor ? len : 0.1, 0.012, hor ? 0.1 : len, M.hvacDark, { rx: hor ? o * 0.78 : 0, rz: hor ? 0 : -o * 0.78, cast: false }); a = -1; };
      for (let i = 0; i <= N; i++) {
        const [x, z] = hor ? [i, line] : [line, i], c = i < N ? L.capAt(x, z) : Infinity, edge = i < N && c < Infinity && sky(hor ? x : x - s, hor ? z - s : z) && L.cell(x, z, F) !== 2, t = c > y + H + 0.2;
        if (!edge || (a >= 0 && t !== tall)) flush(i);
        if (edge && a < 0) { a = i; tall = t; }
      }
    };
    for (let z = 0; z < L.D; z++) for (const s of [-1, 1]) run(true, z, s);
    for (let x = 0; x < L.W; x++) for (const s of [-1, 1]) run(false, x, s);
  }

  sandbags(a, b, y, layers = 5) {
    const M = this.M, bag = geo('bag', () => new RoundedBoxGeometry(0.58, 0.16, 0.34, 2, 0.06));
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.6)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let l = 0; l < layers; l++) for (let i = 0; i < n; i++) {
      const t = (i + 0.5 + (l % 2) * 0.5) / n; if (t > 1) continue;
      _m.compose(V(a[0] + (b[0] - a[0]) * t, y + 0.08 + l * 0.15, a[1] + (b[1] - a[1]) * t), _q.setFromEuler(_e.set(0, yaw + Math.sin(i * 7.1 + l * 3.3) * 0.08, Math.sin(i * 3.7 + l) * 0.04)), _o);
      this.gb.add(bag, _m, M.sandbag, 0.8, {});
    }
    this.level.addBox(V(Math.min(a[0], b[0]) - 0.2, y, Math.min(a[1], b[1]) - 0.2), V(Math.max(a[0], b[0]) + 0.2, y + 0.15 * layers, Math.max(a[1], b[1]) + 0.2), { kind: 'concrete' });
  }

  /** bulkhead lamp in a wire cage on a wall face; [nx, nz] points off the wall */
  bulkhead(x, y, z, nx, nz, lights, o = {}) {
    const M = this.M, f = this.F(x, y, z, Math.atan2(nx, nz));
    f.rbox(0, 0, 0.05, 0.34, 0.2, 0.1, 0.03, M.hvacDark); f.rbox(0, -0.01, 0.12, 0.26, 0.14, 0.09, 0.04, M.lampWhite, { cast: false });
    for (const k of [-0.08, 0, 0.08]) f.pipe([V(k, 0.1, 0.06), V(k, 0.09, 0.19), V(k, -0.09, 0.19), V(k, -0.1, 0.06)], 0.006, M.galvanized, { cast: false, seg: 5 });
    f.tube(V(0, 0.1, 0.03), V(0, 0.5, 0.03), 0.012, M.galvanized, { seg: 6, cast: false });
    lights.add('cage', V(x + nx * 0.24, y - 0.02, z + nz * 0.24), { dir: V(nx * 0.8, -0.75, nz * 0.8), intensity: o.intensity ?? 46, range: o.range ?? 13, flicker: o.flicker });
  }

  /** a road flare still burning on the deck */
  flare(x, y, z, yaw, lights) {
    const f = this.F(x, y, z, yaw);
    f.cyl(0, 0.018, 0, 0.016, 0.26, this.M.plasticRed, { rx: PI / 2, seg: 8, cast: false }); f.cyl(0, 0.022, 0.15, 0.02, 0.05, this.M.lampRed, { rx: PI / 2, seg: 8, cast: false });
    lights.add('emergency', V(x, y + 0.32, z), { dir: V(0, -1, 0), intensity: 9, range: 7, angle: 1.45, volMul: 1.6 });
  }

  /** a body under a sheet, laid out on the roof */
  bagged(x, y, z, yaw, sheet = false) {
    const M = this.M, f = this.F(x, y, z, yaw), m = sheet ? M.linen : M.rubber;
    f.rbox(0, 0.12, 0.1, 0.5, 0.24, 1.25, 0.11, m); f.rbox(0, 0.13, -0.62, 0.32, 0.24, 0.42, 0.11, m); f.rbox(0, 0.09, 0.82, 0.38, 0.18, 0.36, 0.08, m);
    if (sheet) f.box(0, 0.012, 0.05, 0.78, 0.014, 2.0, m, { cast: false }); else f.box(0, 0.243, 0.05, 0.02, 0.006, 1.3, M.steel, { cast: false });
  }
}
