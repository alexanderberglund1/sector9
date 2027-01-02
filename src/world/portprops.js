// Container harbor kit: boxes, wrecked boxes, yard ramps and steel stairs, flat wagons, the gantry crane,
// quay edges with bollards and fenders. Pieces draw only; where you can walk or not is the map's relief
// (level.js), except for loose things, which bring their own colliders.
import * as THREE from 'three';
import { rng } from './props.js';
import { modelFile } from '../weapons/modelfile.js';
import { PORT, LINES, shipSheet, shipName, shipMark, shipLoad, shipWarn, spray } from './portart.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = {};
const cyl = (n) => CYL[n] || (CYL[n] = new THREE.CylinderGeometry(1, 1, 1, n, 1));
const _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _p = new THREE.Vector3();
export const COLORS = ['red', 'blue', 'green', 'gray', 'orange', 'teal', 'navy', 'cream', 'maroon', 'white'];
const W = 2.438, H = 2.6, PITCH = 0.278, DEPTH = 0.036;   // W, PITCH and DEPTH as in tools/blender/portbox.py
const CLEAR = new Set(['glass', 'lamp']);
const CASTLESS = new Set(['cast', 'galv', 'rubber', 'dark', 'tag']);

const KEYS = Object.keys(LINES).filter((k) => k !== 'coldreach');
const pickColor = (r) => COLORS[(r() * COLORS.length) | 0];
const pickLine = (r, color) => { const l = KEYS.filter((k) => LINES[k][0].includes(color)); return l.length ? l[(r() * l.length) | 0] : 'tarn'; };

export class PortKit {
  constructor(kit) {
    this.kit = kit; this.M = kit.M; this.level = kit.level; this.r = rng(909); this.sets = {}; this._dec = {};
    for (const f of ['portbox', 'portset', 'tug']) for (const m of modelFile(f) || []) (this.sets[m.part] ||= []).push(m);
    // container steel is laid out by the box itself (v = height), so its rust sits at its own rails on every level of a stack
    for (const list of Object.values(this.sets)) for (const m of list) if (m.mat === 'skin' || m.mat === 'frame' || m.mat === 'inner') {
      const P = m.geo.attributes.position, N = m.geo.attributes.normal, U = m.geo.attributes.uv, k = 1 / 5.2;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)); if (ay > ax && ay > az) U.setXY(i, z * k, (x + 1.3) * k); else if (ax >= az) U.setXY(i, z * k, y * k); else U.setXY(i, x * k, y * k); }
    }
  }

  /** a Blender part in frame f. o.mats: { name: material }; o.uvo / o.uvV shift the painted surfaces */
  part(f, name, lm = null, o = {}) {
    const m = lm ? new THREE.Matrix4().multiplyMatrices(f.m, lm) : f.m, M = this.M;
    for (const p of this.sets[name] || []) {
      const mat = o.mats?.[p.mat] || M.port[p.mat] || M.painted.gray, steel = p.mat === 'skin' || p.mat === 'frame' || p.mat === 'inner';
      this.kit.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, { cast: o.cast !== false && !CLEAR.has(p.mat) && !(o.box && CASTLESS.has(p.mat)), keepUV: steel, uvOffset: o.uvo ?? 0, uvV: steel ? o.uvV ?? 0 : undefined });
    }
  }
  /** a drawing of portart.js on a side of a box, following its folds. side: 1 / -1 (x) or 0 (the door end); u, y: its middle as seen from outside; flat: smooth sides */
  _onBox(f, L, side, u, y, w, rect, o = {}) {
    const h = w * o.ar, key = [L, side, u, y, w, rect.u0, rect.v0].join(), x0 = u - w / 2, x1 = u + w / 2; let g = this._dec[key];
    if (!g) {
      const pr = [], a = -(L / 2 - 0.13), b = -a;   // the fold, as portbox.py makes it
      if (side && !o.flat) { const n = Math.max(1, Math.round((b - a) / PITCH)), p = (b - a) / n; pr.push([a, 0]); for (let i = 0; i < n; i++) { const s = a + i * p; pr.push([s + p * 0.135, 0], [s + p * 0.365, DEPTH], [s + p * 0.635, DEPTH], [s + p * 0.865, 0]); } pr.push([b, 0]); } else pr.push([-9, 0], [9, 0]);
      const pos = [], nrm = [], uv = [], idx = [], out = (o.flat ? W / 2 - 0.008 : W / 2 - 0.01) + 0.004;
      for (let i = 0; i + 1 < pr.length; i++) {
        let [t0, d0] = pr[i], [t1, d1] = pr[i + 1]; if (t1 <= x0 || t0 >= x1) continue;
        const D = (t) => d0 + (d1 - d0) * (t - t0) / (t1 - t0), ta = Math.max(t0, x0), tb = Math.min(t1, x1), da = D(ta), db = D(tb), n = pos.length / 3, l = Math.hypot(tb - ta, db - da), nz = (db - da) / l, nx = (tb - ta) / l;
        for (const [t, d] of [[ta, da], [tb, db]]) for (const v of [0, 1]) {
          const q = rect.u0 + (rect.u1 - rect.u0) * (t - x0) / w, yy = y + (v - 0.5) * h;
          if (side) { pos.push(side * (out - d), yy, -side * t); nrm.push(side * nx, 0, -side * nz); } else { pos.push(t, yy, 0.004 + (o.z || 0)); nrm.push(0, 0, 1); }
          uv.push(q, rect.v0 + (rect.v1 - rect.v0) * v);
        }
        idx.push(n, n + 2, n + 3, n, n + 3, n + 1);
      }
      g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); this._dec[key] = g;
    }
    this.kit.gb.add(g, f.m, shipSheet(this.M).mat, 1, { keepUV: true, cast: false });
  }
  /** words sprayed on the side of a box that stands in frame f */
  spray(f, L, side, u, y, w, text, col) { const r = spray(this.M, text, col), ar = 130 / Math.min(900, 60 + text.length * 62); this._onBox(f, L, side, u, y, w, r, { ar }); }

  /** a local frame: box / cyl placed in it, all merged into the static chunks */
  F(x, y, z, yaw = 0, pitch = 0, roll = 0) {
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), V(1, 1, 1)), gb = this.kit.gb;
    const put = (g, lx, ly, lz, sx, sy, sz, mat, o) => {
      _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)); _l.compose(_p.set(lx, ly, lz), _q, _s.set(sx, sy, sz)).premultiply(m);
      gb.add(g, _l, mat, o.tile ?? mat.userData.tile ?? 2.4, { cast: o.cast !== false, uvOffset: o.uvo ?? 0 });
    };
    return {
      m,
      box: (lx, ly, lz, w, h, d, mat, o = {}) => put(BOX, lx, ly, lz, w, h, d, mat, o),
      cyl: (lx, ly, lz, r, h, mat, o = {}) => put(cyl(o.seg || 14), lx, ly, lz, r, h, r, mat, o),
      world: (lx, ly, lz) => V(lx, ly, lz).applyMatrix4(m),
    };
  }

  /**
   * a shipping container in frame f: origin at the middle of its underside, long axis z, doors at +z.
   * o: open (doors swung back), dent, reefer, line (shipping line), ends [front, doors] shown or hidden behind a neighbour, under (seen from below), bare (no names)
   */
  _box(f, len, color, o = {}) {
    const M = this.M, S = M.ship, r = this.r, long = len > 7, L = long ? 11.97 : len < 5.9 ? len - 0.03 : 5.97, short = L < 5.9 ? new THREE.Matrix4().makeScale(1, 1, L / 5.97) : null, E = new THREE.Matrix4(),   // short: a 10 ft box, only its body is squeezed
      at = (z, flip) => E.makeRotationY(flip ? Math.PI : 0).setPosition(0, 0, z), ends = o.ends || [true, true];
    const line = o.line || (o.reefer ? 'coldreach' : pickLine(r, color)), mats = { skin: S.skin[color] || S.skin.gray, frame: S.frame[color] || S.frame.gray }, uvo = r(), q = { mats, uvo, uvV: r() < 0.5 ? 0 : 0.5, box: true, cast: !!(o.open || o.dent) };
    if (!this.sets.c20) { f.box(0, H / 2, 0, W, H, L, M.corrugated[color] || M.corrugated.gray); return line; }   // model file missing
    // the shadow of a closed box is that of a plain one, just inside its folds (a face in front of them would put them in the shade);
    // towards a neighbour in the stack it closes the gap instead
    if (!q.cast) { const sd = o.sides || [1, -1], x = (s) => W / 2 + (sd.includes(s) ? -0.07 : 0.03), z = (e) => L / 2 + (e ? -0.08 : 0.03); this.kit.gb.caster(-x(-1), -0.05, -z(ends[0]), x(1), H - 0.07, z(ends[1]), f.m); }
    this.part(f, o.reefer ? 'r40' : long ? 'c40' : o.dent ? 'c20d' : 'c20', short, q);
    if (o.under) this.part(f, long ? 'under40' : 'under20', short, q);
    this.part(f, o.reefer && ends[0] ? 'reef' : 'front', at(-L / 2, true), q);
    if (!ends[1]) this.part(f, 'front', at(L / 2, false), q);
    else if (!o.open) { for (const d of ['doorL', 'doorR', 'plate']) this.part(f, d, at(L / 2, false), q); }
    else {   // leaves folded back along the sides; the left one hangs half way
      if (!long) this.part(f, 'in20', null, q);
      for (const [s, a] of [[1, o.open[0]], [-1, o.open[1]]]) { const m = new THREE.Matrix4().makeTranslation(s * 1.12, 0, L / 2 - 0.01).multiply(new THREE.Matrix4().makeRotationY(s * a)).multiply(new THREE.Matrix4().makeTranslation(-s * 1.12, 0, 0.01)); this.part(f, s > 0 ? 'doorL' : 'doorR', m, q); this.part(f, s > 0 ? 'backL' : 'backR', m, q); }
    }
    if (o.bare || o.dent) return line;
    const no = 1 + ((r() * 3) | 0), name = shipName(M, line), mark = shipMark(M, line, no), nw = Math.min(L - 1.3, long ? 5.6 : line === 'baltara' ? 4.2 : 3.5), flat = !!o.reefer;
    for (const s of o.sides || [1, -1]) { this._onBox(f, L, s, long ? -1.2 : 0, 1.45, nw, name, { ar: 200 / 880, flat }); this._onBox(f, L, s, L / 2 - 0.95, 2.28, 1.15, mark, { ar: 96 / 330, flat }); }
    if (ends[1] && !o.open) { const g = { m: new THREE.Matrix4().multiplyMatrices(f.m, at(L / 2 - 0.012, false)) }; this._onBox(g, L, 0, 0.54, 2.12, 0.8, mark, { ar: 96 / 330 }); this._onBox(g, L, 0, 0.56, 1.60, 0.42, shipLoad(M, line), { ar: 1 }); if (r() < 0.25) this._onBox(g, L, 0, -0.5, 1.58, 0.3, shipWarn(M, r() < 0.5 ? 'haz' : 'warn'), { ar: 1 }); }
    return line;
  }
  /** a 20 ft tank in its frame, same origin */
  tank(f, color = 'blue') { const S = this.M.ship; this.part(f, 'tank20', null, { mats: { frame: S.frame[color] }, uvo: this.r() }); }
  container(x, y, z, yaw, len = 6.06, color = null, o = {}) {
    this._box(this.F(x, y, z, yaw, o.pitch || 0, o.roll || 0), len, color || COLORS[(this.r() * COLORS.length) | 0], o);
    if (o.solid) { const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (W * c + len * s) / 2, hz = (W * s + len * c) / 2; this.level.addBox(V(x - hx, y, z - hz), V(x + hx, y + H, z + hz), { kind: 'metal' }); }
  }

  /** a block of boxes filling x0..x1, z0..z1, n high, lying along its longer side (or o.along). tanks: some of the top boxes are tanks */
  stack({ x0, z0, x1, z1, n, on = 0, along = null, tanks = 0, plain = false }) {
    const X = along ? along === 'x' : x1 - x0 >= z1 - z0, L = X ? x1 - x0 : z1 - z0, T = X ? z1 - z0 : x1 - x0, rows = Math.max(1, Math.round(T / 2.5)), pitch = T / rows, r = this.r, N = Math.round(n - on / H);
    for (let lv = 0; lv < N; lv++) for (let q = 0; q < rows; q++) {
      let u = 0;
      while (u < L - 1) {
        const left = L - u, len = left >= 11.9 && r() < 0.5 ? 12 : Math.min(left, 6), t = (q + 0.5) * pitch, c = u + len / 2, y = on + lv * H, j = (r() - 0.5) * 0.05, flip = r() < 0.5;
        const yaw = (X ? Math.PI / 2 : 0) + (flip ? Math.PI : 0), f = this.F(X ? x0 + c : x0 + t + j, y, X ? z0 + t + j : z0 + c, yaw), lo = u < 0.1, hi = u + len > L - 0.1;   // lo / hi: this end of the box is an end of the block
        const sides = rows === 1 ? [1, -1] : [1, -1].filter((s) => { const w = f.world(s * 1.3, 0, 0), v = X ? w.z - z0 : w.x - x0; return v < 0.25 || v > T - 0.25; });
        if (tanks && lv === N - 1 && len < 7 && r() < tanks) this.tank(f, ['blue', 'gray', 'red'][(r() * 3) | 0]);
        else { const reefer = len > 7 && r() < 0.22; this._box(f, len, reefer ? 'white' : pickColor(r), { ends: flip ? [hi, lo] : [lo, hi], sides, reefer, bare: plain }); }
        u += len;
      }
    }
  }

  /** riveted steel plates laid over a gap: top at y */
  plates(x0, z0, x1, z1, y) {
    const M = this.M, n = Math.max(1, Math.round((x1 - x0) / 2));
    for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, f = this.F(x0 + (i + 0.5) * w, y - 0.02 - (i % 2) * 0.008, (z0 + z1) / 2, (this.r() - 0.5) * 0.02); f.box(0, 0, 0, w + 0.06, 0.03, z1 - z0 + 0.3, M.floorDiamond, { tile: 1 }); }
  }

  /** a ramp zone as a mobile yard ramp: plate deck on two box girders with legs and kerbs */
  yardRamp(zn) {
    const M = this.M, r = zn.ramp, X = r.axis === 'x', run = r.b - r.a, rise = r.y1 - r.y0, L = Math.hypot(run, rise), w0 = X ? zn.z0 : zn.x0, w1 = X ? zn.z1 : zn.x1, w = w1 - w0;
    const mid = (r.a + r.b) / 2, yaw = X ? (run > 0 ? Math.PI / 2 : -Math.PI / 2) : run > 0 ? 0 : Math.PI, pitch = -Math.atan2(rise, Math.abs(run));
    const f = this.F(X ? mid : (w0 + w1) / 2, (r.y0 + r.y1) / 2, X ? (w0 + w1) / 2 : mid, yaw, pitch);
    f.box(0, -0.03, 0, w - 0.1, 0.06, L, M.floorDiamond, { tile: 1 });
    for (const s of [-1, 1]) { f.box(s * (w / 2 - 0.1), -0.2, 0, 0.14, 0.34, L, M.painted.yellow); f.box(s * (w / 2 - 0.07), 0.06, 0, 0.1, 0.16, L, M.hazard || M.painted.yellow); }
    for (let t = -L / 2 + 0.5; t < L / 2; t += 0.9) f.box(0, -0.12, t, w - 0.3, 0.12, 0.08, M.darkSteel, { cast: false });
    for (const k of [0.45, 0.94]) for (const s of [-1, 1]) { const u = r.a + run * k, t = (w0 + w1) / 2 + s * (w / 2 - 0.3), h = r.y0 + rise * k - 0.35, g = this.F(X ? u : t, 0, X ? t : u); g.box(0, h / 2, 0, 0.14, h, 0.14, M.darkSteel); g.box(0, 0.04, 0, 0.4, 0.08, 0.4, M.darkSteel); }
  }

  /** a ramp zone as an open steel stair: treads, stringers, handrails (colliders only for the rails) */
  steelStair(zn, o = {}) {
    const M = this.M, r = zn.ramp, X = r.axis === 'x', L = this.level, w0 = X ? zn.z0 : zn.x0, w1 = X ? zn.z1 : zn.x1, w = w1 - w0, mid = (w0 + w1) / 2;
    for (const { ua, ub, y } of L.stairTreads(zn)) { if (y - Math.min(r.y0, r.y1) < 0.02) continue; const c = (ua + ub) / 2, d = Math.abs(ub - ua), f = this.F(X ? c : mid, y, X ? mid : c, X ? Math.PI / 2 : 0); f.box(0, -0.02, 0, w - 0.1, 0.04, d + 0.03, M.floorDiamond, { tile: 1 }); f.box(0, -0.03, (r.b - r.a) * (r.y1 - r.y0) > 0 ? -d / 2 : d / 2, w - 0.12, 0.05, 0.02, M.painted.yellow, { cast: false }); }
    const run = Math.abs(r.b - r.a), rise = Math.abs(r.y1 - r.y0), len = Math.hypot(run, rise), up = (r.b > r.a) === (r.y1 > r.y0) ? 1 : -1, yaw = X ? (up > 0 ? Math.PI / 2 : -Math.PI / 2) : up > 0 ? 0 : Math.PI, um = (r.a + r.b) / 2, ym = (r.y0 + r.y1) / 2;
    for (const s of [-1, 1]) {
      const t = mid + s * (w / 2 - 0.03), f = this.F(X ? um : t, ym, X ? t : um, yaw, -Math.atan2(rise, run));
      f.box(0, -0.1, 0, 0.05, 0.28, len, M.painted.gray);
      if (o.rails === false) continue;
      f.cyl(0, 1.0, 0, 0.024, len, M.painted.yellow, { rx: Math.PI / 2, seg: 8 }); f.cyl(0, 0.52, 0, 0.018, len, M.painted.yellow, { rx: Math.PI / 2, seg: 6 });
      const n = Math.max(2, Math.round(run / 1.3)), lo = Math.min(r.a, r.b);
      for (let i = 0; i <= n; i++) { const u = lo + run * i / n, y = r.y0 + (r.y1 - r.y0) * (u - r.a) / (r.b - r.a), g = this.F(X ? u : t, y, X ? t : u); g.box(0, 0.52, 0, 0.04, 1.08, 0.04, M.painted.yellow); }
      for (let i = 0; i < n; i++) { const a = lo + run * i / n, b = a + run / n, ya = r.y0 + (r.y1 - r.y0) * (a - r.a) / (r.b - r.a), yb = r.y0 + (r.y1 - r.y0) * (b - r.a) / (r.b - r.a), y0 = Math.min(ya, yb), y1 = Math.max(ya, yb) + 1.0; L.addBox(X ? V(a, y0, t - 0.03) : V(t - 0.03, y0, a), X ? V(b, y1, t + 0.03) : V(t + 0.03, y1, b), { kind: 'metal', nav: false, porous: 0.15 }); }
    }
    if (Math.min(r.y0, r.y1) < 0.1) for (const s of [-1, 1]) { const u = r.y1 > r.y0 ? r.b : r.a, h = Math.max(r.y0, r.y1) - 0.1, t = mid + s * (w / 2 - 0.1), uu = u - Math.sign((r.b - r.a) * (r.y1 - r.y0)) * 0.1, g = this.F(X ? uu : t, 0, X ? t : uu); g.box(0, h / 2, 0, 0.12, h, 0.12, M.painted.gray); }
  }

  /** railing along a straight edge a -> b at height y, with a thin collider */
  rail(a, b, y, o = {}) {
    const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = this.F(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1])), n = Math.max(1, Math.round(L / 1.5)), mat = o.mat || M.painted.yellow;
    for (let i = 0; i <= n; i++) f.box(0, 0.53, i * L / n, 0.045, 1.06, 0.045, mat);
    f.cyl(0, 1.05, L / 2, 0.024, L, mat, { rx: Math.PI / 2, seg: 8 }); f.cyl(0, 0.55, L / 2, 0.018, L, mat, { rx: Math.PI / 2, seg: 6 });
    f.box(0, 0.06, L / 2, 0.02, 0.12, L, mat);
    this.level.addBox(V(Math.min(a[0], b[0]) - 0.03, y, Math.min(a[1], b[1]) - 0.03), V(Math.max(a[0], b[0]) + 0.03, y + 1.05, Math.max(a[1], b[1]) + 0.03), { kind: 'metal', nav: false, porous: 0.15 });
  }

  /** flat wagon: deck top at 1.1 */
  wagon(x0, z0, x1, z1) {
    const M = this.M, L = x1 - x0, f = this.F((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.PI / 2);
    f.box(0, 1.04, 0, z1 - z0 - 0.1, 0.12, L, M.woodDark, { tile: 1.5 });
    for (const s of [-1, 1]) f.box(s * ((z1 - z0) / 2 - 0.1), 0.86, 0, 0.12, 0.34, L, M.rusty);
    f.box(0, 0.8, 0, 0.5, 0.3, L, M.darkSteel);
    for (const e of [-1, 1]) {
      for (const k of [-0.9, 0.9]) { f.cyl(0, 0.46, e * (L / 2 - 2.2) + k, 0.06, 2, M.darkSteel, { rz: Math.PI / 2, seg: 8 }); for (const s of [-1, 1]) { f.cyl(s * 0.72, 0.46, e * (L / 2 - 2.2) + k, 0.46, 0.12, M.rusty, { rz: Math.PI / 2, seg: 18 }); } }
      for (const s of [-1, 1]) { f.box(s * 0.95, 0.5, e * (L / 2 - 2.2), 0.1, 0.25, 2.3, M.darkSteel); f.cyl(s * 0.85, 0.95, e * (L / 2 + 0.22), 0.2, 0.06, M.darkSteel, { rx: Math.PI / 2 }); f.cyl(s * 0.85, 0.95, e * (L / 2 + 0.1), 0.07, 0.3, M.darkSteel, { rx: Math.PI / 2, seg: 8 }); }
    }
  }
  /** a pair of rails set in the ground along x or z */
  track(a, b, gauge = 1.435, mat = this.M.rusty) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = this.F((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]));
    for (const s of [-1, 1]) f.box(s * gauge / 2, 0.03, 0, 0.07, 0.07, L, mat, { cast: false });
  }

  /** the quay's edge: a concrete kerb with a steel angle, bollards, tyres on the wall. side: which way the water lies */
  quay(a, b, side, o = {}) {
    const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), f = this.F(a[0], 0, a[1], yaw), s = side;
    f.box(-s * 0.16, 0.14, L / 2, 0.32, 0.28, L, M.slabDry); f.box(s * 0.01, 0.2, L / 2, 0.05, 0.18, L, M.rusty, { cast: false });
    this.level.addBox(V(Math.min(a[0], b[0], f.world(-s * 0.32, 0, 0).x), 0, Math.min(a[1], b[1], f.world(-s * 0.32, 0, 0).z)), V(Math.max(a[0], b[0], f.world(-s * 0.32, 0, 0).x), 0.28, Math.max(a[1], b[1], f.world(-s * 0.32, 0, 0).z)), { kind: 'concrete', nav: false });
    for (let i = 1; i < L / 3; i++) f.box(-s * 0.16, 0.141, i * 3, 0.325, 0.285, 0.018, M.darkSteel, { cast: false });   // joints
    let k = 0; for (let t = o.from ?? 4; t < L - 1; t += o.every ?? 9, k++) {
      this.part(f, 'bollard', this._lm(-s * 0.75, 0, t, k * 1.3)); const p = f.world(-s * 0.75, 0, t); this.level.addBox(V(p.x - 0.22, 0, p.z - 0.22), V(p.x + 0.22, 0.66, p.z + 0.22), { kind: 'metal', nav: false });
      if (k % 3 === 1 && t + 3 < L) { this.part(f, 'ladder', this._lm(s * 0.02, 0, t + 3, s > 0 ? Math.PI / 2 : -Math.PI / 2), { cast: false }); }
      if (k % 2 === 0 && t + 1.1 < L) { const m = this._lm(-s * 1.15, 0, t + 1.3, k * 2.1); this.part(f, 'coil', m, { cast: false }); this.kit.gb.caster(-0.3, 0, -0.3, 0.3, 0.12, 0.3, m.premultiply(f.m)); }
      if (k % 4 === 2 && t + 4.4 < L) this.part(f, 'lifering', this._lm(-s * 0.16, 0.28, t + 4.4, s > 0 ? -Math.PI / 2 : Math.PI / 2));
    }
    for (let t = 1.5; t < L; t += 3) this.part(f, 'tyre', this._lm(s * 0.02, -0.12 - 0.16 * Math.sin(t * 2.3), t, s > 0 ? Math.PI / 2 : -Math.PI / 2), { cast: false });
  }
  _lm(x, y, z, yaw = 0, rx = 0, rz = 0, k = 1) { return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz, 'YXZ')), V(k, k, k)); }
  /** a slack rope or cable from a to b (world points), sag in metres */
  rope(a, b, sag, r = 0.03, mat = this.M.ropeFibre, n = 12) { let p = a.clone(); for (let i = 1; i <= n; i++) { const t = i / n, q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t); this.kit.tube(p, q, r, mat, { seg: 6, cast: r > 0.02 }); p = q; } }
  /** chain of stud links from a to b */
  chain(a, b, sag = 0, k = 1) { const L = a.distanceTo(b) + sag, n = Math.max(2, Math.round(L / (0.40 * k))), at = (t) => { const q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t); return q; }, m = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); Q.setFromUnitVectors(V(0, 0, 1), q.clone().sub(p).normalize()); R.setFromAxisAngle(V(0, 0, 1), i % 2 ? 0.9 : -0.67); m.compose(p.add(q).multiplyScalar(0.5), Q.multiply(R), V(k, k, k)); for (const g of this.sets.link || []) this.kit.gb.add(g.geo, m, this.M.rusty, 1.5); } }

  // ------------------------------------------------------------------ machines
  _solid(f, x0, y0, z0, x1, y1, z1, o = {}) { const P = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => f.world(x, 0, z)), y = f.world(0, 0, 0).y; this.level.addBox(V(Math.min(...P.map((p) => p.x)), y + y0, Math.min(...P.map((p) => p.z))), V(Math.max(...P.map((p) => p.x)), y + y1, Math.max(...P.map((p) => p.z))), { kind: 'metal', ...o }); }
  /** container truck, cab towards +z of yaw. o.load: container colour, 'tank' or null (flat deck); o.cab: 0..3 paint */
  truck(x, z, yaw, o = {}) {
    const f = this.F(x, 0, z, yaw), mats = { cab: this.M.cabs[o.cab ?? 0] }; if (o.lamp) mats.lamp = o.lamp; for (const p of ['truck', 'trucklamp']) this.part(f, p, null, { mats, uvo: this.r() });
    const b = { m: new THREE.Matrix4().multiplyMatrices(f.m, this._lm(0, 1.225, -1.5, Math.PI)), cyl: null }; b.world = (lx, ly, lz) => V(lx, ly, lz).applyMatrix4(b.m);
    if (o.load === 'tank') this.tank(b, 'gray'); else if (o.load) this._box(b, 6, o.load, { line: o.line }); else this.part(f, 'flatdeck');
    this._solid(f, -1.3, 0, -4.6, 1.3, 3.55, 5.4);
  }
  armyTruck(x, z, yaw) { const f = this.F(x, 0, z, yaw); this.part(f, 'army'); this.part(f, 'armylamp'); this._solid(f, -1.25, 0, -3.75, 1.25, 2.95, 4.5); }
  forklift(x, z, yaw) { const f = this.F(x, 0, z, yaw); this.part(f, 'fork'); this.part(f, 'forklamp'); this._solid(f, -0.65, 0, -1.3, 0.65, 2.2, 1.9); }
  /** a part with its own block: half sizes hx, hz, height h */
  prop(name, x, y, z, yaw, hx, hz, h, o = {}) { const f = this.F(x, y, z, yaw); this.part(f, name, null, o); if (hx) this._solid(f, -hx, 0, -hz, hx, h, hz, { decal: true, ...o.box }); return f; }

  // ------------------------------------------------------------------ building fronts: every piece stands on a wall, +z of yaw is out
  /** concrete foot, corner posts, coping and downpipes along a wall from a to b (seen with a on the left), h high. gaps: [from, to] along it, where doors are */
  front(a, b, h, o = {}) {
    const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), f = this.F(a[0], 0, a[1], yaw), gaps = [...(o.gaps || []), [L, L]]; let u = 0;
    for (const [g0, g1] of gaps) { if (g0 - u > 0.05 && !o.noFoot) { f.box((u + g0) / 2, 0.28, 0.04, g0 - u, 0.56, 0.1, M.slabDry); f.box((u + g0) / 2, 0.57, 0.045, g0 - u, 0.03, 0.12, M.galvanized, { cast: false }); } u = g1; }
    f.box(L / 2, h + 0.03, 0.02, L + 0.16, 0.09, 0.34, o.cap || M.galvanized); f.box(L / 2, h - 0.12, 0.05, L + 0.12, 0.22, 0.08, o.trim || M.port.dark);
    if (o.posts !== false) for (const q of [0.05, L - 0.05]) f.box(q, h / 2, 0.03, 0.16, h, 0.1, o.trim || M.port.dark);
    for (const q of o.pipes || []) { f.cyl(q, h / 2 + 0.1, 0.13, 0.06, h - 0.3, M.galvanized, { seg: 10 }); f.box(q, h - 0.28, 0.13, 0.28, 0.3, 0.22, M.galvanized); for (let y = 1; y < h - 0.5; y += 1.8) f.box(q, y, 0.08, 0.18, 0.04, 0.16, M.darkSteel, { cast: false }); f.cyl(q, 0.16, 0.2, 0.06, 0.24, M.galvanized, { seg: 10, rx: 1.1 }); }
    return f;
  }
  /** steel window band in frame f: n panes of pw x ph with their sill at y; lit, broken: lists of panes */
  panes(f, u, y, n, pw, ph, o = {}) {
    const M = this.M, w = n * pw; f.box(u, y + ph / 2, 0.012, w, ph, 0.02, M.winBack.dark, { cast: false });
    for (let i = 0; i < n; i++) if (!(o.broken || []).includes(i)) f.box(u - w / 2 + (i + 0.5) * pw, y + ph / 2, 0.03, pw - 0.04, ph - 0.04, 0.008, (o.lit || []).includes(i) ? (M.winLitPort ||= (() => { const m = M.lampOff.clone(); m.onBeforeCompile = M.lampOff.onBeforeCompile; m.customProgramCacheKey = M.lampOff.customProgramCacheKey; m.emissive.setHex(0xd8a860); m.emissiveIntensity = 0.5; return m; })()) : M.carGlass, { cast: false });
    for (let i = 0; i <= n; i++) f.box(u - w / 2 + i * pw, y + ph / 2, 0.05, 0.05, ph, 0.07, M.port.dark, { cast: false }); for (const v of [0, ph * 0.55, ph]) f.box(u, y + v, 0.05, w + 0.05, 0.05, 0.07, M.port.dark, { cast: false }); f.box(u, y - 0.05, 0.1, w + 0.2, 0.06, 0.2, M.galvanized);
  }
  /** steel door with its frame, closer and handle */
  steelDoor(f, u, y = 0, mat = this.M.painted.teal, w = 1.0) { const M = this.M, h = 2.1; f.box(u, y + h / 2, 0.03, w, h, 0.05, mat); for (const s of [-1, 1]) f.box(u + s * (w / 2 + 0.05), y + h / 2, 0.05, 0.1, h + 0.1, 0.12, M.port.dark); f.box(u, y + h + 0.05, 0.05, w + 0.2, 0.1, 0.12, M.port.dark); f.box(u - w * 0.38, y + 1.02, 0.07, 0.03, 0.14, 0.03, M.stainless, { cast: false }); f.box(u - w * 0.38 + 0.06, y + 1.04, 0.1, 0.15, 0.025, 0.025, M.stainless, { cast: false }); f.box(u, y + 0.15, 0.058, w - 0.06, 0.28, 0.006, M.stainless, { cast: false }); f.box(u + 0.2, y + h - 0.12, 0.09, 0.3, 0.07, 0.06, M.port.dark, { cast: false }); f.box(u, y + h + 0.32, 0.32, w + 0.5, 0.04, 0.64, M.galvanized, { rx: 0.12 }); f.box(u, y + 0.03, 0.3, w + 0.3, 0.06, 0.5, M.slabDry); }
  louvre(f, u, y, w, h) { const M = this.M; f.box(u, y, 0.03, w, h, 0.05, M.plasticBlack, { cast: false }); for (let v = -h / 2 + 0.06; v < h / 2; v += 0.11) f.box(u, y + v, 0.07, w - 0.06, 0.09, 0.015, M.galvanized, { rx: 0.6, cast: false }); for (const s of [-1, 1]) { f.box(u + s * w / 2, y, 0.05, 0.06, h + 0.06, 0.1, M.galvanized); f.box(u, y + s * h / 2, 0.05, w + 0.06, 0.06, 0.1, M.galvanized); } }
  /** coils of razor wire along the top of a wall: drawing only, out of reach */
  wire(a, b, y) { const M = this.M, g = this._coil ||= new THREE.TorusGeometry(0.3, 0.006, 3, 14), L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), m = new THREE.Matrix4(), f = this.F(a[0], y, a[1], yaw); for (let t = 0.1; t < L; t += 0.2) this.kit.gb.add(g, m.multiplyMatrices(f.m, this._lm(t, 0.28, 0, Math.PI / 2 + 0.35 * Math.sin(t * 3))), M.galvanized, 1, { cast: false }); for (let t = 0.5; t < L; t += 2.5) for (const s of [-1, 1]) f.box(t, 0.24, s * 0.14, 0.03, 0.55, 0.03, M.galvanized, { rx: s * 0.5, cast: false }); }
  /** in situ concrete wall: joints, tie holes and a worn top, on the face a -> b (a on the left) */
  wallFace(a, b, h) { const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), f = this.F(a[0], 0, a[1], yaw); for (let u = 2.4; u < L - 0.3; u += 2.4) f.box(u, h / 2, 0.0, 0.03, h, 0.012, M.darkSteel, { cast: false }); f.box(L / 2, h + 0.05, -0.1, L, 0.12, 0.5, M.slabDry); f.box(L / 2, 0.12, 0.05, L, 0.24, 0.1, M.slabDry); return f; }

  /** ship-to-shore gantry crane: legs at x0/x1 on rails z0/z1, boom out over the water to zb */
  crane(x0, x1, z0, z1, zb, o = {}) {
    const M = this.M, B = M.painted.crane, H1 = 27, xm = (x0 + x1) / 2, Ye = M.port.yellow, UP = V(0, 1, 0);
    const beam = (a, b, w, h, mat = B, cast = true) => { const d = b.clone().sub(a), L = d.length(); d.normalize(); const X = Math.abs(d.y) > 0.98 ? V(1, 0, 0) : new THREE.Vector3().crossVectors(UP, d).normalize(), Yy = new THREE.Vector3().crossVectors(d, X), m = new THREE.Matrix4().makeBasis(X.multiplyScalar(w), Yy.multiplyScalar(h), d.multiplyScalar(L)).setPosition(a.clone().add(b).multiplyScalar(0.5)); this.kit.gb.add(BOX, m, mat, 2.4, { cast }); };
    // plated joints: a collar with bolts where members meet
    const collar = (p, w, h, d) => { beam(V(p.x, p.y - h / 2, p.z), V(p.x, p.y + h / 2, p.z), w, d); for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) for (const q of [-1, 1]) this.kit.gb.add(cyl(6), new THREE.Matrix4().compose(V(p.x + sx * (w / 2 + 0.02), p.y + q * h * 0.36, p.z + (i - 1.5) * d * 0.24), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V(0.035, 0.05, 0.035)), M.galvanized, 1.5, { cast: false }); };
    const run = (a, b, side = 0) => {   // a walkway with rails from a to b, 0.8 wide
      beam(a, b, 0.8, 0.05, M.galvanized); const d = b.clone().sub(a), L = d.length(), n = Math.round(L / 1.6), x = new THREE.Vector3().crossVectors(UP, d).normalize().multiplyScalar(0.4);
      for (const s of side ? [side] : [-1, 1]) { const o2 = x.clone().multiplyScalar(s); for (const y of [0.55, 1.05]) beam(a.clone().add(o2).add(V(0, y, 0)), b.clone().add(o2).add(V(0, y, 0)), 0.035, 0.035, Ye, false); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n).add(o2); beam(p, p.clone().add(V(0, 1.05, 0)), 0.035, 0.035, Ye, false); } }
    };
    for (const x of [x0, x1]) for (const z of [z0, z1]) {
      beam(V(x, 1.5, z), V(x, H1, z), 1.1, 1.1); this.level.addBox(V(x - 0.55, 1.2, z - 0.55), V(x + 0.55, 6, z + 0.55), { kind: 'metal' });
      this.part(this.F(x, 0, z, Math.PI / 2), 'bogie'); for (const y of [1.75, 9.5, 18.2, H1 - 0.5]) collar(V(x, y, z), 1.24, y === 9.5 ? 1.9 : 0.5, 1.24);
      this.level.addBox(V(x - 2.2, 0, z - 0.5), V(x + 2.2, 1.6, z + 0.5), { kind: 'metal' });
      for (const q of [-1, 1]) beam(V(x + q * 0.56, 2.2, z), V(x + q * 0.56, 8.4, z), 0.02, 0.5, M.hazard || Ye, false);
    }
    for (const z of [z0, z1]) { beam(V(x0, 9.5, z), V(x1, 9.5, z), 1.0, 1.4); beam(V(x0, H1, z), V(x1, H1, z), 1.0, 1.4); for (const s of [-1, 1]) beam(V(xm + s * 1.2, 10.1, z), V(xm + s * (xm - x0 - 0.5), 17.6, z), 0.3, 0.3); beam(V(x0, 18.2, z), V(x1, 18.2, z), 0.5, 0.6); }
    for (const x of [x0, x1]) { beam(V(x, 10.2, z0), V(x, H1 - 1, z1), 0.5, 0.5); beam(V(x, 9.5, z0), V(x, 9.5, z1), 0.7, 0.9); beam(V(x, H1 - 0.2, z0), V(x, H1 - 0.2, z1), 0.7, 0.9); beam(V(x, 10.2, z1), V(x, 18.2, z0 + (z1 - z0) * 0.46), 0.34, 0.34); }
    run(V(x0 - 0.9, 10.3, z0), V(x0 - 0.9, 10.3, z1)); this._signs?.(x0, z0, z1);
    // stairs up the landside leg: flights between landings
    for (let i = 0; i < 6; i++) { const y = 1.7 + i * 1.45, s = i % 2 ? 1 : -1, a = V(x1 + 1.0, y, z0 + s * -1.5), b = V(x1 + 1.0, y + 1.45, z0 + s * 1.5); beam(a, b, 0.7, 0.05, M.galvanized); for (const q of [-0.35, 0.35]) { beam(a.clone().add(V(q, 0.95, 0)), b.clone().add(V(q, 0.95, 0)), 0.035, 0.035, Ye, false); beam(a.clone().add(V(q, -0.08, 0)), b.clone().add(V(q, -0.08, 0)), 0.04, 0.2, B, false); } beam(b.clone().add(V(0, 0, 0)), b.clone().add(V(0, 0, s * 0.7)), 0.8, 0.05, M.galvanized); }
    // boom: two plate girders with stiffeners, cross frames, trolley rails, a walkway and its stays
    const zA = z0 - 9;
    for (const s of [-1, 1]) { const x = xm + s * 2.6; beam(V(x, H1 + 1.2, zA), V(x, H1 + 1.2, zb), 0.62, 1.7); for (const q of [-0.84, 0.84]) beam(V(x, H1 + 1.2 + q, zA), V(x, H1 + 1.2 + q, zb), 0.86, 0.07); for (let z = zA + 1; z < zb; z += 2.2) beam(V(x + s * 0.34, H1 + 0.4, z), V(x + s * 0.34, H1 + 2.0, z), 0.08, 0.05, B, false); beam(V(x - s * 0.5, H1 + 0.42, zA), V(x - s * 0.5, H1 + 0.42, zb), 0.09, 0.12, M.rusty, false); }
    for (let z = zA; z <= zb; z += 5.5) { beam(V(xm - 2.6, H1 + 1.6, z), V(xm + 2.6, H1 + 1.6, z), 0.3, 0.5); if (z + 5.5 <= zb) { beam(V(xm - 2.4, H1 + 1.9, z), V(xm + 2.4, H1 + 1.9, z + 5.5), 0.14, 0.14, B, false); } }
    run(V(xm + 3.5, H1 + 1.0, zA), V(xm + 3.5, H1 + 1.0, zb - 1));
    const top = [V(xm - 1.2, H1 + 14, z1 - 3), V(xm + 1.2, H1 + 14, z1 - 3)];
    for (const s of [-1, 1]) {
      const T = V(xm + s * 1.2, H1 + 14, z1 - 3); beam(V(xm + s * 2.6, H1 + 1, z1), T, 0.7, 0.7); beam(V(xm + s * 2.6, H1 + 1, z0), T, 0.45, 0.45);
      for (const t of [0.45, 0.95]) { const e = V(xm + s * 2.6, H1 + 2, z1 + (zb - z1) * t), a = V(xm + s * 1.3, H1 + 13.6, z1 - 3); for (const q of [-0.16, 0.16]) beam(a.clone().add(V(q, 0, 0)), e.clone().add(V(q, 0, 0)), 0.05, 0.14, M.port.dark); beam(e.clone().add(V(0, -0.1, 0)), e.clone().add(V(0, 0.6, 0)), 0.5, 0.5); for (const k of [0.33, 0.66]) beam(a.clone().lerp(e, k).add(V(-0.25, 0, 0)), a.clone().lerp(e, k).add(V(0.25, 0, 0)), 0.14, 0.26, M.port.dark, false); }
      for (const k of [0.3, 0.62]) { const a = V(xm + s * 2.6, H1 + 1, z1).lerp(T, k), b = V(xm + s * 2.6, H1 + 1, z0).lerp(T, k); beam(a, b, 0.22, 0.22); }
    }
    beam(top[0], top[1], 0.7, 0.7); for (const k of [0.3, 0.62]) beam(V(xm - 2.6, H1 + 1, z1).lerp(top[0], k), V(xm + 2.6, H1 + 1, z1).lerp(top[1], k), 0.3, 0.3);
    beam(V(xm, H1 + 14.3, z1 - 3), V(xm, H1 + 17, z1 - 3), 0.06, 0.06, M.galvanized, false); for (const sx of [-0.8, 0.8]) this.kit.gb.add(cyl(18), new THREE.Matrix4().compose(V(xm + sx, H1 + 14.5, z1 - 3), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V(0.55, 0.14, 0.55)), M.port.dark, 1.5);
    // machinery house: corrugated, louvred, a ladder and its door
    const hz = z0 - 3, k2 = this.kit, W2 = M.ship.skin.white; k2.box(xm, H1 + 2.05, hz, 4.6, 3.4, 7, M.corrugated.gray, { col: false, tile: 2.4 }); k2.box(xm, H1 + 5.45, hz, 4.9, 0.12, 7.3, B, { col: false }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k2.box(xm + sx * 2.3, H1 + 2.05, hz + sz * 3.5, 0.18, 3.4, 0.18, B, { col: false });
    { const f = this.F(xm - 2.3, H1 + 2.05, hz, -Math.PI / 2); this.louvre(f, -1.9, 2.0, 1.6, 1.2); this.louvre(f, 1.9, 2.0, 1.6, 1.2); const g = this.F(xm, H1 + 2.05, hz + 3.5, 0); this.steelDoor(g, 1.2, 0, M.painted.gray, 0.9); void W2; }
    // trolley, driver's cab, hoist ropes, spreader and its load
    const tz = o.trolley ?? z1 + 4, hy = o.hook ?? 14;
    // o.detach(fn): builds fn's pieces as a group of their own, so that a mission can move them
    const own = o.detach || ((fn) => { fn(); return null; }), out = { xm, H1, tz, hy };
    out.trolley = own(() => {
      k2.box(xm, H1 - 0.05, tz, 4.5, 0.5, 3.4, M.port.dark, { col: false }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.kit.gb.add(cyl(20), new THREE.Matrix4().compose(V(xm + sx * 2.1, H1 + 0.7, tz + sz * 1.3), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V(0.32, 0.2, 0.32)), M.rusty, 1.5); for (const sx of [-0.9, 0.9]) this.kit.gb.add(cyl(24), new THREE.Matrix4().compose(V(xm + sx, H1 + 0.4, tz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V(0.5, 0.5, 0.5)), M.port.dark, 1.5);
      this.part(this.F(xm - 1.2, H1 - 0.3, tz - 3.1, 0), 'cranecab');
    });
    out.ropes = own(() => { for (const sx of [-0.9, 0.9]) for (const sz of [-0.42, 0.42]) for (const e of [-0.3, 0.3]) this.kit.tube(V(xm + sx, hy + 1.24, tz + sz + e), V(xm + sx, H1, tz + sz + e), 0.018, M.darkSteel, { seg: 5, cast: false }); });
    out.spreader = own(() => this.part(this.F(xm, hy, tz, 0.05), 'spreader'));
    if (o.load) out.load = own(() => this._box(this.F(xm, hy - 2.62, tz, Math.PI / 2 + 0.05), 6, o.load, { under: true, line: o.line }));
    // a 40 ft box for the mission, and the spreader's arms run out to reach its corners
    if (o.detach && o.long) {
      out.arms = own(() => { const f = this.F(xm, hy, tz, 0); for (const s of [-1, 1]) { for (const z of [-0.28, 0.28]) f.box(s * 4.35, 0.37, z, 3.3, 0.2, 0.14, M.port.yellow); f.box(s * 5.95, 0.28, 0, 0.14, 0.36, 2.4, M.port.yellow); for (const z of [-1.12, 1.12]) { f.box(s * 5.95, 0.08, z, 0.2, 0.16, 0.2, M.port.dark); f.cyl(s * 5.95, -0.03, z, 0.03, 0.22, M.port.dark, { seg: 10 }); } } });
      out.long = own(() => this._box(this.F(xm, hy - 2.62, tz, Math.PI / 2), 12, o.long, { under: true, line: o.line }));
    }
    return out;
  }

  /** the tug Kittiwake as a group of its own, afloat: { group, lamps }. K: the kit that hangs up drawings. Move the group; update(t) lets her ride the swell */
  tug(T, K, x, z, yaw, y) {
    const M = this.M, c = (tint) => this._std(tint), mats = this._tug ||= { ...M.port, hull: c(0x1f4a42), boot: c(0x5e1f18), deck: c(0x5a3026), cream: M.port.cream, ochre: c(0xb07a26), steel: M.stainless, brass: M.brass, lampR: M.lampRed, lampG: M.lampOff };
    const res = T.detached(this.kit.scene, () => {
      const f = this.F(0, 0, 0); for (const p of ['hull', 'house', 'gear', 'mast', 'lamps', 'glass']) this.part(f, p, null, { mats });
      for (const s of [-1, 1]) { const g = K.F(s * 3.02, 2.62, 9.15, s * 1.07); K.art(g, PORT.kitty, 0, 0, 0.02, 2.1, { id: 'p_kitty', rx: 0.24 }); } K.art(K.F(0, 1.48, -11.94, Math.PI), PORT.home, 0, 0, 0.03, 2.6, { id: 'p_home' });
    });
    const g = res.group; g.position.set(x, y, z); g.rotation.set(0, yaw, 0, 'YXZ');
    res.update = (t) => { g.position.y = y + 0.05 * Math.sin(t * 0.9) + 0.03 * Math.sin(t * 1.7 + 1); g.rotation.z = 0.018 * Math.sin(t * 0.8 + 0.6); g.rotation.x = 0.008 * Math.sin(t * 1.1); }; res.update(0);
    return res;
  }
  _std(tint) { const m = this.M.port.grey.clone(); return this.M.paintedLike?.(tint) || m; }

  /** a floodlight on a bracket: stands off a wall at (x, y, z) whose outside is +z of yaw, aimed at a point. Returns { pos, dir } of its light */
  flood(x, y, z, yaw, aim, lamp) {
    const M = this.M, f = this.F(x, y, z, yaw), p = f.world(0, 0, 0.42), d = aim.clone().sub(p).normalize();
    f.box(0, 0, 0.02, 0.22, 0.3, 0.04, M.galvanized, { cast: false }); f.box(0, 0.02, 0.2, 0.05, 0.05, 0.36, M.galvanized, { cast: false }); f.box(0, -0.1, 0.2, 0.04, 0.04, 0.38, M.galvanized, { rx: -0.5, cast: false });
    const g = this.F(p.x, p.y, p.z, Math.atan2(d.x, d.z), Math.asin(-d.y)); g.box(0, 0, -0.09, 0.44, 0.32, 0.18, M.port.dark); for (let i = -3; i <= 3; i++) g.box(i * 0.055, 0, -0.2, 0.012, 0.28, 0.06, M.port.dark, { cast: false }); g.box(0, 0, 0.012, 0.47, 0.35, 0.025, M.galvanized, { cast: false }); g.box(0, 0, 0.03, 0.38, 0.26, 0.012, lamp, { cast: false }); g.box(0, 0.19, 0.08, 0.48, 0.015, 0.18, M.port.dark, { cast: false }); for (const s of [-1, 1]) g.box(s * 0.245, 0, -0.08, 0.015, 0.1, 0.14, M.galvanized, { cast: false });
    return { pos: p.clone().addScaledVector(d, 0.15), dir: d };
  }
  /** a tall lamp mast: returns where its light comes from */
  mast(x, z, h, yaw, lamp) {
    const M = this.M, f = this.F(x, 0, z, yaw);
    f.box(0, 0.3, 0, 0.9, 0.6, 0.9, M.slabDry); f.cyl(0, 0.63, 0, 0.34, 0.06, M.galvanized, { seg: 20 }); for (let i = 0; i < 6; i++) f.cyl(0.27 * Math.cos(i * 1.047), 0.69, 0.27 * Math.sin(i * 1.047), 0.025, 0.09, M.galvanized, { seg: 6, cast: false });
    for (let i = 0; i < 4; i++) { const a = h / 4 * i + 0.6, b = Math.min(h - 0.3, h / 4 * (i + 1) + 0.75); f.cyl(0, (a + b) / 2, 0, 0.2 - i * 0.03, b - a, M.galvanized, { seg: 14 }); }
    f.box(0, 1.1, 0.2, 0.2, 0.5, 0.06, M.port.grey, { cast: false }); for (let y = 2.6; y < h - 0.4; y += 0.45) f.box(0, y, -0.22, 0.34, 0.03, 0.03, M.galvanized, { cast: false }); for (const q of [-0.17, 0.17]) f.box(q, h / 2 + 1, -0.24, 0.03, h - 3, 0.03, M.galvanized, { cast: false });
    for (const p of ['masthead', 'mastlamp']) this.part(f, p, this._lm(0, h, 0.12), lamp ? { mats: { lamp } } : {});
    this.level.addBox(V(x - 0.45, 0, z - 0.45), V(x + 0.45, 3, z + 0.45), { kind: 'metal' });
    return f.world(0, h - 0.3, 0.5);
  }
}
