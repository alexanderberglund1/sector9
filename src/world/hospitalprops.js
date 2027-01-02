// Hospital dressing kit (Chapter 2, St. Aldric): beds, gurneys, IV poles, wheelchairs, crash carts,
// nurse stations, waiting seats, privacy curtains, theatre lamps, morgue cabinets, the autopsy
// table, vending machines, wayfinding, handrails and railings, wall bumpers, drop-ceiling damage.
// Every assembly is built in its own local frame (x across, z along, y up from its floor) and merges
// into the static chunks through the PropKit's GeoBuilder. y is the world floor height, so the
// same props dress every storey.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from './props.js';
import { GeoBuilder } from './geobuilder.js';
import { SILL, HEAD } from './level.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _p = new THREE.Vector3();
const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = f());
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = (seg) => geo('cyl' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg, 1));
const RBOX = (sx, sy, sz, r) => geo(`rb${sx.toFixed(3)}_${sy.toFixed(3)}_${sz.toFixed(3)}_${r}`, () => mergeVertices(new RoundedBoxGeometry(sx, sy, sz, Math.max(sx, sy, sz) < 0.16 ? 1 : 2, Math.min(r, sx / 2, sy / 2, sz / 2) * 0.999)));   // welded: a quarter of the vertices; hand-sized things get one bevel step
const TORUS = (k) => geo('tor' + k, () => new THREE.TorusGeometry(1, k, 8, 28));

/** a local frame: put primitives relative to (x, y, z, yaw) */
class Frame {
  constructor(gb, x, y, z, yaw = 0, roll = 0) {
    this.gb = gb; this.yaw = yaw;
    this.m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, yaw, 0, 'YXZ')), V(1, 1, 1));
  }
  put(g, mat, lm, cast = true, tile = 1.5) { _l.multiplyMatrices(this.m, lm); this.gb.add(g, _l, mat, tile, { cast }); }
  _lm(cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().compose(_p.set(cx, cy, cz), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); }
  /** centred box */
  box(cx, cy, cz, sx, sy, sz, mat, o = {}) { this.put(BOX(), mat, this._lm(cx, cy, cz, sx, sy, sz, o.rx, o.ry, o.rz), o.cast !== false, o.tile ?? 1.5); }
  /** centred rounded box (radius in metres) */
  rbox(cx, cy, cz, sx, sy, sz, r, mat, o = {}) { this.put(RBOX(sx, sy, sz, r), mat, this._lm(cx, cy, cz, 1, 1, 1, o.rx, o.ry, o.rz), o.cast !== false, o.tile ?? 1.5); }
  /** centred cylinder along y (rx / rz turn it) */
  cyl(cx, cy, cz, r, h, mat, o = {}) { this.put(CYL(o.seg || 14), mat, this._lm(cx, cy, cz, r, h, r, o.rx, o.ry, o.rz), o.cast !== false, o.tile ?? 1.5); }
  /** tube between two local points */
  tube(a, b, r, mat, o = {}) {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length(); if (L < 1e-4) return;
    const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
    this.put(CYL(o.seg || 8), mat, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(r, L, r)), o.cast !== false, 1);
  }
  /** polyline of tubes with a ball at each joint */
  pipe(pts, r, mat, o = {}) { for (let i = 0; i + 1 < pts.length; i++) this.tube(pts[i], pts[i + 1], r, mat, o); }
  /** torus (wheel) in the plane perpendicular to the local x axis by default */
  ring(cx, cy, cz, R, r, mat, o = {}) { this.put(TORUS(+(r / R).toFixed(3)), mat, this._lm(cx, cy, cz, R, R, R, o.rx || 0, o.ry ?? Math.PI / 2, o.rz || 0), o.cast !== false, 1); }
  /** a local point in world space */
  world(lx, ly, lz) { return V(lx, ly, lz).applyMatrix4(this.m); }
}

export class HospitalKit {
  constructor(kit) {
    this.kit = kit; this.M = kit.M; this.level = kit.level;
  }
  get gb() { return this.kit.gb; }
  F(x, y, z, yaw = 0, roll = 0) { return new Frame(this.kit.gb, x, y, z, yaw, roll); }

  /** collider: the axis-aligned bounds of a local box (hx, hz half extents) turned by yaw */
  col(x, y, z, yaw, hx, hz, h, kind = 'metal', o = {}) {
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
    const ax = hx * c + hz * s, az = hx * s + hz * c;
    this.level.addBox(V(x - ax, y + (o.y0 || 0), z - az), V(x + ax, y + h, z + az), { kind, nav: o.nav, noDecal: !o.decal, porous: o.decal ? undefined : o.porous ?? 0.25 });   // open frames take no decals on their invisible collider faces
  }
  /** collider along a straight segment (thin barriers: rails, counters) */
  colLine(a, b, y0, y1, t = 0.05, kind = 'metal') {
    t = Math.max(t, 0.16);   // thin barriers stay thick enough that a shove cannot pop a body through to the far side
    this.level.addBox(V(Math.min(a[0], b[0]) - t, y0, Math.min(a[1], b[1]) - t), V(Math.max(a[0], b[0]) + t, y1, Math.max(a[1], b[1]) + t), { kind, noDecal: true, porous: 0.3 });
  }

  // ------------------------------------------------------------------ beds and trolleys
  /**
   * Electric ward bed. o.sheet: 'made' | 'messy' | 'stripped'; o.rails: 'up' | 'down' | 'half';
   * o.back: backrest angle (rad); o.body: a covered body under the sheet; o.blood: a stain.
   */
  bed(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 97 + z * 31 + y * 7));
    const L = 2.12, Wd = 0.98, deck = 0.56, back = o.back ?? (r() < 0.5 ? 0.35 : 0.08);
    if (!o.body && this.level) (this.level.beds ||= []).push({ x, y, z, yaw, top: y + deck + 0.17, back });   // where a Patient can lie in wait
    const rails = o.rails ?? (r() < 0.6 ? 'up' : 'down');
    // base frame and covers, casters with brake pedals
    f.rbox(0, 0.2, 0, Wd - 0.18, 0.12, L - 0.35, 0.03, M.plasticCream);
    f.box(0, 0.12, 0, 0.12, 0.06, L - 0.3, M.darkSteel);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = sx * (Wd / 2 - 0.13), cz = sz * (L / 2 - 0.16);
      f.cyl(cx, 0.13, cz, 0.035, 0.1, M.darkSteel, { seg: 10 });
      f.cyl(cx, 0.062, cz + 0.03, 0.062, 0.05, M.rubber, { rz: Math.PI / 2, seg: 14 });
      f.box(cx, 0.1, cz - sz * 0.08, 0.05, 0.02, 0.09, M.plasticRed, { cast: false });
    }
    // lift column and deck
    f.box(0, 0.38, -0.25, 0.16, 0.3, 0.16, M.steel);
    f.box(0, deck - 0.05, 0.25, Wd - 0.06, 0.04, L * 0.55, M.darkSteel);
    // mattress: foot section flat, back section raised about the hip hinge
    const hipZ = -0.12, backLen = L / 2 - 0.08 + hipZ;
    const mH = 0.15;
    f.rbox(0, deck + mH / 2, (hipZ + L / 2 - 0.1) / 2, Wd - 0.12, mH, L / 2 - 0.1 - hipZ, 0.05, M.vinylPad);
    const bz = hipZ - Math.cos(back) * backLen / 2, by = deck + mH / 2 + Math.sin(back) * backLen / 2;
    f.rbox(0, by, bz, Wd - 0.12, mH, backLen, 0.05, M.vinylPad, { rx: back });
    f.box(0, deck + 0.02 + Math.sin(back) * backLen / 2, bz, Wd - 0.1, 0.04, backLen * 0.98, M.darkSteel, { rx: back });
    // linen
    if (o.sheet !== 'stripped') {
      const top = deck + mH + 0.008;
      f.rbox(0, top, (hipZ + L / 2 - 0.1) / 2, Wd - 0.06, 0.02, L / 2 - 0.08 - hipZ, 0.01, M.linen, { cast: false });
      f.rbox(0, by + Math.cos(back) * (mH / 2 + 0.008), bz + Math.sin(back) * (mH / 2 + 0.008), Wd - 0.06, 0.02, backLen, 0.01, M.linen, { rx: back, cast: false });
      for (const sx of [-1, 1]) f.box(sx * (Wd / 2 - 0.03), top - 0.12, (hipZ + L / 2 - 0.1) / 2, 0.012, 0.22, L / 2 - 0.12 - hipZ, M.linen, { cast: false });   // drape
      // pillow
      const pz = hipZ - Math.cos(back) * (backLen - 0.25), py = deck + mH + Math.sin(back) * (backLen - 0.25) + 0.06;
      f.rbox(0, py, pz, 0.62, 0.12, 0.38, 0.05, M.linen, { rx: back + 0.15 });
      if (o.sheet === 'messy') {
        // blanket thrown back over the foot, a corner trailing to the floor
        f.rbox(0.05, top + 0.06, 0.55, Wd - 0.1, 0.09, 0.5, 0.04, M.curtain.sand, { ry: 0.12 });
        // the drape hangs over the edge where the rail is down (the left side on 'half')
        const ds = rails === 'up' ? 0 : -1;
        if (ds) {
          f.rbox(ds * (Wd / 2 - 0.02), top + 0.035, 0.6, 0.14, 0.05, 0.46, 0.02, M.curtain.sand, { rz: -0.5 * ds, cast: false });
          f.rbox(ds * (Wd / 2 + 0.05), top - 0.24, 0.62, 0.03, 0.5, 0.44, 0.015, M.curtain.sand, { rz: 0.06 * ds, cast: false });
        }
      } else {
        f.rbox(0, top + 0.035, L / 2 - 0.42, Wd - 0.04, 0.06, 0.42, 0.03, M.curtain.sand);   // folded blanket
      }
      if (o.body) {
        // a covered shape: head, chest, legs under the sheet
        f.rbox(0, top + 0.1, 0.35, 0.42, 0.16, 1.0, 0.07, M.linen);
        f.rbox(0, by + 0.16, bz + 0.2, 0.46, 0.2, 0.62, 0.09, M.linen, { rx: back });
      }
      if (o.blood) f.box(0.12, top + 0.012, 0.05, 0.36, 0.004, 0.42, M.blood, { cast: false, ry: 0.4 });
    }
    // head and foot boards
    f.rbox(0, deck + 0.28, -L / 2 + 0.03, Wd, 0.62, 0.06, 0.03, M.plasticCream);
    f.rbox(0, deck + 0.17, L / 2 - 0.03, Wd, 0.36, 0.06, 0.03, M.plasticCream);
    f.box(0, deck + 0.24, L / 2 - 0.065, Wd * 0.55, 0.1, 0.012, M.laminateDark, { cast: false });   // chart holder
    for (const sx of [-1, 1]) f.box(sx * (Wd / 2 - 0.14), deck + 0.47, -L / 2 + 0.03, 0.18, 0.08, 0.07, M.plasticBlack, { cast: false });   // grips
    // side rails: open frames (top bar, bottom bar, end posts), head and foot sections per side
    for (const sx of [-1, 1]) {
      const up = rails === 'up' || (rails === 'half' && sx > 0);
      const rx = sx * (Wd / 2 + 0.03), y0 = up ? deck + 0.1 : deck - 0.1, y1 = up ? deck + 0.38 : deck + 0.04;
      for (const [cz, len] of [[-0.42, 0.72], [0.48, 0.7]]) {
        f.rbox(rx, y1, cz, 0.04, 0.05, len, 0.018, M.plasticCream);
        f.rbox(rx, y0, cz, 0.03, 0.035, len - 0.04, 0.012, M.plasticCream);
        for (const e of [-1, 1]) f.rbox(rx, (y0 + y1) / 2, cz + e * (len / 2 - 0.04), 0.03, y1 - y0, 0.06, 0.012, M.plasticCream);
        if (up) f.box(rx + sx * 0.012, y1 - 0.07, cz - len * 0.2, 0.01, 0.05, 0.12, M.laminateDark, { cast: false });   // control pad
      }
    }
    if (o.pole !== false && r() < 0.5) this.ivPole(...f.world(-(Wd / 2 + 0.25), 0, -L / 2 + 0.35).toArray(), { seed: r() * 999 });
    this.col(x, y, z, yaw, Wd / 2 + 0.05, L / 2, deck + mH + 0.1, 'metal', { porous: 0.6 });   // the mattress stops most
  }

  /** emergency stretcher: pad on a scissor base, fold-down rails, push bars. o.tipped knocks it on its side */
  gurney(x, y, z, yaw, o = {}) {
    const M = this.M;
    const f = this.F(x, y + (o.tipped ? 0.37 : 0), z, yaw, o.tipped ? 1.45 : 0);
    const L = 1.95, Wd = 0.62, top = 0.78;
    // base
    for (const sx of [-1, 1]) f.box(sx * 0.22, 0.12, 0, 0.05, 0.05, L - 0.25, M.steel);
    for (const sz of [-1, 1]) {
      f.box(0, 0.12, sz * (L / 2 - 0.16), 0.5, 0.05, 0.05, M.steel);
      for (const sx of [-1, 1]) {
        f.cyl(sx * 0.22, 0.09, sz * (L / 2 - 0.16), 0.025, 0.06, M.darkSteel, { seg: 8 });
        f.cyl(sx * 0.22, 0.055, sz * (L / 2 - 0.16), 0.055, 0.045, M.rubber, { rz: Math.PI / 2, seg: 12 });
      }
    }
    // scissor legs
    for (const sx of [-1, 1]) for (const k of [-1, 1]) {
      f.tube(V(sx * 0.2, 0.14, k * 0.45), V(sx * 0.2, top - 0.08, -k * 0.45), 0.018, M.steel);
    }
    f.box(0, top - 0.06, 0, Wd - 0.06, 0.04, L - 0.12, M.steel);
    // pad: head section raised
    f.rbox(0, top + 0.03, 0.25, Wd - 0.08, 0.08, L * 0.62, 0.035, o.pad || M.padGreen);
    f.rbox(0, top + 0.16, -0.62, Wd - 0.08, 0.08, 0.62, 0.035, o.pad || M.padGreen, { rx: -0.42 });
    // straps
    for (const zz of [0.0, 0.55]) f.box(0, top + 0.075, zz, Wd - 0.04, 0.012, 0.05, M.plasticBlack, { cast: false });
    // rails and push bars
    for (const sx of [-1, 1]) {
      const down = o.railsDown;
      f.pipe([V(sx * (Wd / 2 + 0.02), top + (down ? -0.02 : 0.22), -0.5), V(sx * (Wd / 2 + 0.02), top + (down ? -0.02 : 0.22), 0.55)], 0.014, M.chrome);
      for (const zz of [-0.45, 0.5]) f.tube(V(sx * (Wd / 2 + 0.02), top - 0.04, zz), V(sx * (Wd / 2 + 0.02), top + (down ? -0.02 : 0.22), zz), 0.012, M.chrome);
    }
    for (const sz of [-1, 1]) f.pipe([V(-0.25, top + 0.02, sz * (L / 2 + 0.02)), V(-0.25, top + 0.3, sz * (L / 2 + 0.1)), V(0.25, top + 0.3, sz * (L / 2 + 0.1)), V(0.25, top + 0.02, sz * (L / 2 + 0.02))], 0.014, M.chrome);
    if (o.sheet) f.rbox(0, top + 0.08, 0.2, Wd - 0.04, 0.015, L * 0.55, 0.006, M.linen, { cast: false });
    if (o.bag) f.rbox(0.02, top + 0.16, 0.15, 0.48, 0.2, 1.6, 0.09, M.rubber);   // body bag
    if (o.tipped) this.col(x, y, z, yaw, 0.55, L / 2 + 0.1, 0.75);
    else this.col(x, y, z, yaw, Wd / 2 + 0.05, L / 2 + 0.1, top + 0.12);
  }

  /** IV stand: five-star base on casters, chrome pole, hook crown, bags, drip lines, a pump */
  ivPole(x, y, z, o = {}) {
    const M = this.M, r = rng(o.seed ?? Math.floor(x * 53 + z * 29)), f = this.F(x, y, z, r() * 6.28);
    const H = 2.05;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566, ex = Math.cos(a) * 0.3, ez = Math.sin(a) * 0.3;
      f.tube(V(0, 0.1, 0), V(ex, 0.07, ez), 0.016, M.chrome);
      f.cyl(ex, 0.03, ez, 0.026, 0.04, M.plasticBlack, { seg: 8, cast: false });
    }
    f.cyl(0, 0.11, 0, 0.035, 0.05, M.plasticBlack, { seg: 10 });
    f.cyl(0, H / 2 + 0.05, 0, 0.013, H - 0.1, M.chrome, { seg: 8 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      f.pipe([V(0, H - 0.05, 0), V(Math.cos(a) * 0.12, H, Math.sin(a) * 0.12), V(Math.cos(a) * 0.14, H - 0.05, Math.sin(a) * 0.14)], 0.006, M.chrome, { cast: false });
    }
    const bags = o.bags ?? 1 + Math.floor(r() * 2);
    for (let i = 0; i < bags; i++) {
      const a = i * Math.PI, bx = Math.cos(a) * 0.14, bz = Math.sin(a) * 0.14, fill = 0.3 + r() * 0.7;
      f.rbox(bx, H - 0.2, bz, 0.13, 0.24, 0.03, 0.012, M.ivBag, { cast: false });
      f.box(bx, H - 0.32 + fill * 0.1, bz, 0.11, 0.18 * fill, 0.02, M.ivLine, { cast: false });
      f.cyl(bx, H - 0.38, bz, 0.01, 0.06, M.ivLine, { seg: 6, cast: false });
      // drip line: a slack loop down past the pump
      const sw = (r() - 0.5) * 0.3;
      f.pipe([V(bx, H - 0.41, bz), V(bx * 0.6 + sw, 1.35, bz * 0.6), V(0.18 + sw, 0.85, 0.1), V(0.35 + sw, 0.75, 0.25)], 0.003, M.ivLine, { cast: false, seg: 5 });
    }
    if (o.pump !== false && r() < 0.7) {
      f.rbox(0, 1.25, 0.07, 0.16, 0.22, 0.12, 0.02, M.plasticCream);
      f.box(0, 1.3, 0.132, 0.1, 0.05, 0.004, (M.screenLit || M.screen), { cast: false });
      f.box(0, 1.2, 0.132, 0.1, 0.06, 0.004, M.plasticBlack, { cast: false });
    }
    this.level.addBox(V(x - 0.08, y, z - 0.08), V(x + 0.08, y + 1.9, z + 0.08), { kind: 'metal', nav: false, noDecal: true, porous: 0.15 });
  }

  /** folding wheelchair. o.tipped lays it on its side */
  wheelchair(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y + (o.tipped ? 0.33 : 0), z, yaw, o.tipped ? 1.5 : 0);
    const Wd = 0.62, R = 0.3;
    for (const sx of [-1, 1]) {
      const wx = sx * (Wd / 2 + 0.03);
      f.ring(wx, R, 0.12, R, 0.018, M.rubber);
      f.ring(wx + sx * 0.035, R, 0.12, R - 0.03, 0.007, M.chrome, { cast: false });   // push rim
      f.cyl(wx, R, 0.12, 0.03, 0.06, M.darkSteel, { rz: Math.PI / 2, seg: 10 });
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; f.box(wx, R, 0.12, 0.004, (R - 0.03) * 2, 0.008, M.chrome, { rx: a, cast: false }); }
      // frame: side loop, armrest, front post to the caster, push handle
      const fx = sx * (Wd / 2 - 0.02);
      f.pipe([V(fx, 0.52, 0.18), V(fx, 0.5, -0.28), V(fx, 0.18, -0.36)], 0.012, M.chrome);
      f.pipe([V(fx, 0.5, 0.2), V(fx, 0.95, 0.24), V(fx, 0.97, 0.34)], 0.012, M.chrome);
      f.rbox(fx, 0.72, -0.02, 0.05, 0.035, 0.3, 0.012, M.plasticBlack);
      f.tube(V(fx, 0.52, -0.1), V(fx, 0.7, -0.1), 0.01, M.chrome);
      f.cyl(fx, 0.07, -0.38, 0.065, 0.03, M.rubber, { rz: Math.PI / 2, seg: 12 });
      f.tube(V(fx, 0.18, -0.36), V(fx, 0.08, -0.38), 0.01, M.chrome);
      f.box(fx - sx * 0.06, 0.16, -0.44, 0.14, 0.012, 0.12, M.plasticBlack);   // footplate
      f.rbox(fx, 0.96, 0.36, 0.03, 0.03, 0.12, 0.01, M.rubber);   // grip
    }
    f.box(0, 0.5, -0.05, Wd - 0.04, 0.02, 0.42, M.fabric);                 // sling seat
    f.box(0, 0.75, 0.2, Wd - 0.04, 0.4, 0.015, M.fabric, { rx: -0.12 });     // back
    for (const k of [-1, 1]) f.tube(V(-Wd / 2 + 0.03, 0.3, k * 0.12), V(Wd / 2 - 0.03, 0.48, -k * 0.12), 0.008, M.chrome);   // cross brace
    this.col(x, y, z, yaw, Wd / 2 + 0.06, 0.45, o.tipped ? 0.7 : 0.95);
  }

  /** resuscitation trolley: red drawer stack, top tray, defibrillator, oxygen cylinder, CPR board */
  crashCart(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    const Wd = 0.78, D = 0.52, H = 0.98;
    f.rbox(0, H / 2 + 0.08, 0, Wd, H - 0.1, D, 0.025, M.plasticRed);
    const dh = [0.12, 0.12, 0.16, 0.2, 0.22];
    let yy = H - 0.06;
    dh.forEach((h, i) => {
      yy -= h;
      const open = o.open === i ? 0.22 : 0;
      f.rbox(0, yy + h / 2, D / 2 + 0.005 + open, Wd - 0.06, h - 0.012, 0.02, 0.006, M.plasticRed);
      f.box(0, yy + h - 0.035, D / 2 + 0.022 + open, Wd * 0.5, 0.018, 0.018, M.chrome, { cast: false });
      if (open) f.box(0, yy + h / 2, D / 2 - open / 2 + 0.005, Wd - 0.1, h - 0.03, open, M.plasticRed, { cast: false });
    });
    f.rbox(0, H + 0.05, 0, Wd + 0.06, 0.05, D + 0.06, 0.02, M.plasticCream);   // top tray
    for (const sx of [-1, 1]) f.box(sx * (Wd / 2 + 0.03), H + 0.1, 0, 0.02, 0.06, D + 0.06, M.plasticCream);
    // defibrillator with screen and paddles
    f.rbox(-0.12, H + 0.2, -0.02, 0.36, 0.24, 0.28, 0.03, M.plasticYellow);
    f.box(-0.12, H + 0.24, 0.125, 0.2, 0.12, 0.005, (M.screenLit || M.screen), { cast: false });
    for (const k of [-1, 1]) f.rbox(0.2 + k * 0.06, H + 0.12, 0.05, 0.08, 0.06, 0.14, 0.02, M.plasticBlack);
    // oxygen cylinder in its side bracket, CPR board on the back
    f.cyl(Wd / 2 + 0.08, 0.55, 0.05, 0.07, 0.8, M.painted.green, { seg: 14 });
    f.cyl(Wd / 2 + 0.08, 0.98, 0.05, 0.045, 0.06, M.steel, { seg: 10 });
    f.box(Wd / 2 + 0.03, 0.55, 0.05, 0.02, 0.04, 0.18, M.darkSteel);
    f.rbox(0, 0.62, -D / 2 - 0.03, Wd - 0.1, 0.7, 0.025, 0.01, M.plasticYellow);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.cyl(sx * (Wd / 2 - 0.06), 0.04, sz * (D / 2 - 0.06), 0.045, 0.04, M.rubber, { rz: Math.PI / 2, seg: 12 });
    this.col(x, y, z, yaw, Wd / 2 + 0.12, D / 2 + 0.04, H + 0.3, 'metal', { decal: true });
  }

  /** procedure light: ceiling mount, articulated arms and two dished heads. Returns the head centres (world) */
  orLamp(x, ceilY, z, yaw = 0, o = {}) {
    const M = this.M, f = this.F(x, ceilY, z, yaw);
    f.cyl(0, -0.05, 0, 0.2, 0.1, M.plasticCream, { seg: 20 });
    f.cyl(0, -0.4, 0, 0.04, 0.6, M.plasticCream, { seg: 12 });
    const heads = [];
    for (const [a, len, drop] of [[0.3, 0.9, 1.15], [2.6, 0.75, 1.0]]) {
      const ex = Math.cos(a) * len, ez = Math.sin(a) * len;
      f.pipe([V(0, -0.7, 0), V(ex * 0.9, -0.72, ez * 0.9), V(ex, -drop + 0.15, ez)], 0.032, M.plasticCream);
      const tilt = 0.35;
      f.cyl(ex, -drop, ez, 0.36, 0.12, M.plasticCream, { seg: 28, rx: tilt * Math.sin(a), rz: -tilt * Math.cos(a) });
      f.cyl(ex, -drop - 0.065, ez, 0.3, 0.012, o.off ? M.lampOff : M.lampCold, { seg: 28, rx: tilt * Math.sin(a), rz: -tilt * Math.cos(a), cast: false });
      f.cyl(ex, -drop - 0.13, ez, 0.03, 0.12, M.chrome, { seg: 8 });   // sterile handle
      heads.push(f.world(ex, -drop - 0.08, ez));
    }
    return heads;
  }

  /** operating table on its column */
  orTable(x, y, z, yaw) {
    const M = this.M, f = this.F(x, y, z, yaw);
    f.rbox(0, 0.05, 0, 0.6, 0.1, 0.9, 0.04, M.plasticCream);
    f.rbox(0, 0.45, 0, 0.3, 0.7, 0.24, 0.05, M.plasticCream);
    f.box(0, 0.83, 0, 0.56, 0.06, 2.0, M.stainless);
    f.rbox(0, 0.9, 0.1, 0.52, 0.08, 1.4, 0.035, M.padGreen);
    f.rbox(0, 0.9, -0.72, 0.52, 0.08, 0.5, 0.035, M.padGreen);
    for (const sx of [-1, 1]) f.box(sx * 0.3, 0.83, 0, 0.02, 0.04, 1.9, M.chrome);
    f.rbox(0.75, 0.86, -0.25, 0.12, 0.05, 0.6, 0.02, M.padGreen, { ry: 0.5 });   // arm board
    this.col(x, y, z, yaw, 0.34, 1.02, 1.0);
  }

  // ------------------------------------------------------------------ morgue
  /** cold-room cabinet face: cols x rows stainless doors; o.open: [[c, r], ...] pulled out with a tray */
  morgueCabinet(x, y, z, yaw, cols = 3, rows = 3, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    const dw = 0.78, dh = 0.62, Wd = cols * dw + 0.1, H = rows * dh + 0.3, D = o.depth || 2.3;
    f.box(0, H / 2, -D / 2, Wd, H, D, M.stainless, { tile: 2 });
    f.box(0, 0.08, 0.01, Wd, 0.16, 0.04, M.darkSteel);
    // recessed door grid: dark reveals between the doors, a heavier frame round the bank
    for (let c = 0; c <= cols; c++) f.box(-Wd / 2 + 0.05 + dw * c, 0.2 + rows * dh / 2, 0.004, 0.03, rows * dh, 0.01, M.darkSteel, { cast: false });
    for (let r = 0; r <= rows; r++) f.box(0, 0.2 + dh * r, 0.004, Wd - 0.08, 0.03, 0.01, M.darkSteel, { cast: false });
    f.box(0, H - 0.05, 0.02, Wd, 0.1, 0.04, M.stainless);
    f.box(0, H - 0.05, 0.042, Wd * 0.5, 0.05, 0.004, M.paper, { cast: false });   // unit label strip
    const open = new Set((o.open || []).map((q) => q.join(',')));
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const cx = -Wd / 2 + 0.05 + dw * (c + 0.5), cy = 0.2 + dh * (r + 0.5);
      if (open.has(c + ',' + r)) {
        // door swung open on its left hinge, tray rolled out, a body bag on it (o.empty leaves it bare)
        f.box(cx, cy, 0.0, dw - 0.06, dh - 0.06, 0.01, M.plasticBlack, { cast: false });   // dark cavity
        f.box(cx - dw / 2 + 0.02, cy, 0.36, 0.05, dh - 0.06, dw - 0.06, M.stainless, { ry: 0.08 });
        f.box(cx, cy - dh / 2 + 0.12, 0.6, dw - 0.14, 0.03, 1.2, M.stainless);
        for (const k of [-1, 1]) f.box(cx + k * (dw / 2 - 0.09), cy - dh / 2 + 0.06, 0.95, 0.025, 0.1, 0.025, M.chrome);
        if (!o.empty) f.rbox(cx, cy - dh / 2 + 0.22, 0.55, dw - 0.26, 0.18, 1.1, 0.08, M.rubber);
        const t = f.world(cx, 0, 0.6);
        this.col(t.x, y, t.z, yaw, dw / 2 - 0.05, 0.6, cy - dh / 2 + 0.32, 'metal', { y0: cy - dh / 2 + 0.05 });
      } else {
        f.rbox(cx, cy, 0.02, dw - 0.07, dh - 0.07, 0.035, 0.012, M.stainless);
        f.box(cx + dw / 2 - 0.1, cy, 0.05, 0.05, 0.2, 0.035, M.chrome);                    // latch lever
        f.box(cx + dw / 2 - 0.1, cy + 0.07, 0.045, 0.07, 0.04, 0.03, M.darkSteel);
        f.box(cx - dw / 2 + 0.06, cy + dh / 2 - 0.12, 0.03, 0.03, 0.06, 0.02, M.darkSteel); // hinges
        f.box(cx - dw / 2 + 0.06, cy - dh / 2 + 0.12, 0.03, 0.03, 0.06, 0.02, M.darkSteel);
        f.box(cx - 0.12, cy + dh / 2 - 0.1, 0.03, 0.14, 0.06, 0.004, M.paper, { cast: false });   // name card
      }
    }
    const c = f.world(0, 0, -D / 2);
    this.col(c.x, y, c.z, yaw, Wd / 2, D / 2, H, 'metal', { decal: true });
  }

  /** autopsy table: fluted stainless top with a drain, pedestal, the sink at its foot */
  autopsyTable(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    f.rbox(0, 0.4, -0.5, 0.36, 0.8, 0.36, 0.04, M.stainless);
    f.box(0, 0.86, 0, 0.78, 0.04, 2.3, M.stainless, { tile: 1 });
    for (const sx of [-1, 1]) f.box(sx * 0.38, 0.92, 0, 0.03, 0.1, 2.3, M.stainless);
    for (let i = -4; i <= 4; i++) f.box(i * 0.07, 0.885, 0.1, 0.01, 0.006, 1.8, M.darkSteel, { cast: false });
    f.cyl(0, 0.89, 0.95, 0.04, 0.012, M.plasticBlack, { seg: 12, cast: false });
    f.box(0, 0.9, 1.3, 0.7, 0.16, 0.5, M.stainless);
    f.box(0, 0.94, 1.3, 0.6, 0.1, 0.4, M.darkSteel, { cast: false });
    f.pipe([V(0, 0.98, 1.52), V(0, 1.35, 1.52), V(0, 1.38, 1.38)], 0.012, M.chrome);
    if (o.body) f.rbox(0, 1.0, -0.15, 0.5, 0.2, 1.75, 0.08, M.linen);
    if (o.blood) f.box(0.08, 0.882, 0.6, 0.3, 0.003, 0.7, M.blood, { cast: false });
    this.col(x, y, z, yaw, 0.42, 1.55, 1.0);
  }

  // ------------------------------------------------------------------ public areas
  /** row of linked waiting seats on a beam. o.missing: seat indices knocked off */
  waitingSeats(x, y, z, yaw, n = 4, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), pitch = 0.56, L = n * pitch, r = rng(o.seed ?? Math.floor(x * 7 + z * 13));
    const mat = o.mat || M.vinylPad, miss = new Set(o.missing || []);
    f.box(0, 0.32, 0, L + 0.06, 0.06, 0.08, M.darkSteel);
    for (const lx of [-L / 2 + 0.2, L / 2 - 0.2]) {
      f.box(lx, 0.16, 0, 0.06, 0.32, 0.06, M.darkSteel);
      f.box(lx, 0.012, 0, 0.08, 0.025, 0.6, M.darkSteel);
    }
    for (let i = 0; i < n; i++) {
      const cx = -L / 2 + pitch * (i + 0.5);
      if (miss.has(i)) continue;
      f.box(cx, 0.38, 0, 0.06, 0.06, 0.2, M.darkSteel);
      f.rbox(cx, 0.44, 0.02, pitch - 0.06, 0.07, 0.48, 0.025, mat);
      f.rbox(cx, 0.72, -0.24, pitch - 0.06, 0.48, 0.06, 0.025, mat, { rx: 0.12 });
      if (r() < 0.15) f.box(cx, 0.49, 0.05, 0.22, 0.012, 0.3, M.paper, { cast: false, ry: r() * 2 });   // a magazine
    }
    for (let i = 0; i <= n; i++) {
      const cx = -L / 2 + pitch * i;
      f.rbox(cx, 0.63, -0.02, 0.05, 0.03, 0.42, 0.012, M.plasticBlack);
      f.box(cx, 0.5, -0.18, 0.03, 0.26, 0.03, M.darkSteel);
    }
    this.col(x, y, z, yaw, L / 2 + 0.03, 0.3, 0.9, 'metal');
  }

  /**
   * nurses' station: an L or straight counter with a raised transaction ledge facing the corridor,
   * desk level behind with monitors, files, a phone. len along local x; the public faces +z.
   */
  nurseStation(x, y, z, yaw, len = 3.2, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 17 + z * 3));
    const D = 0.75, fz = D / 2;
    // public face: wood-look laminate panels with reveals, a steel kick plate, a solid-surface ledge
    f.box(0, 0.6, fz - 0.03, len, 1.0, 0.05, M.laminateDark);
    for (let i = 1, n = Math.max(2, Math.round(len / 0.9)); i < n; i++) f.box(-len / 2 + i * len / n, 0.6, fz - 0.003, 0.012, 0.98, 0.004, M.plasticBlack, { cast: false });
    f.box(0, 0.06, fz - 0.02, len, 0.12, 0.06, M.stainless);
    f.rbox(0, 1.12, fz - 0.06, len + 0.06, 0.045, 0.36, 0.015, M.plasticCream);
    f.box(0, 1.1, fz - 0.24, len, 0.08, 0.04, M.laminate);
    // privacy glass on stand-offs behind the ledge
    f.box(0, 1.31, fz - 0.2, len - 0.1, 0.3, 0.01, M.glass, { cast: false });
    for (let i = 0, n = Math.max(2, Math.round(len / 1.1)); i <= n; i++) f.cyl(-len / 2 + 0.05 + i * (len - 0.1) / n, 1.31, fz - 0.2, 0.012, 0.32, M.chrome, { seg: 6, cast: false });
    this.kit.sign(...f.world(-len / 2 + 0.55, 0.85, fz + 0.002).toArray(), yaw, o.label || 'NURSES · 2', { bg: '#e9e6dc', fg: '#1d3550', size: 50, w: 512, h: 128, pw: 0.7, ph: 0.175 });
    // staff side
    f.box(0, 0.74, -0.02, len, 0.035, D - 0.1, M.laminate);
    for (const sx of [-1, 1]) f.box(sx * (len / 2 - 0.02), 0.6, -0.02, 0.04, 1.2, D - 0.1, M.laminateDark);
    f.box(len / 2 - 0.35, 0.37, -0.05, 0.6, 0.7, D - 0.2, M.laminate);           // pedestal drawers
    for (let i = 0; i < 3; i++) f.box(len / 2 - 0.35, 0.18 + i * 0.22, -0.31, 0.5, 0.01, 0.01, M.chrome, { cast: false });
    for (let i = 0, n = Math.max(1, Math.floor(len / 1.5)); i < n; i++) {
      const mx = -len / 2 + (i + 0.5) * (len / n);
      this.kit.monitor(...f.world(mx, 0.76, 0.05).toArray(), this.yawOf(f) + Math.PI, o.dead ? M.lampOff : (M.screenLit || M.screen));
      f.box(mx, 0.765, -0.12, 0.42, 0.02, 0.14, M.plasticBlack, { cast: false });   // keyboard
    }
    // binders, loose papers, the phone, a chart rack
    for (let i = 0; i < 5; i++) f.box(-len / 2 + 0.15 + i * 0.065, 0.92, 0.18, 0.05, 0.3, 0.26, [M.painted.blue, M.painted.red, M.painted.white, M.painted.green][i % 4]);
    for (let i = 0; i < 4; i++) f.box(-0.3 + r() * 0.6, 0.76 + i * 0.002, -0.1 + r() * 0.2, 0.21, 0.003, 0.3, M.paper, { cast: false, ry: r() * 1.2 - 0.6 });
    f.rbox(0.35, 0.79, 0.1, 0.18, 0.06, 0.2, 0.02, M.plasticCream);
    if (o.chair !== false) { const c = f.world(-0.2, 0, -0.75); this.officeChair(c.x, y, c.z, yaw + Math.PI + 0.4 + r(), r() < 0.25); }
    this.col(x, y, z, yaw, len / 2 + 0.02, D / 2 + 0.02, 1.15, 'wood', { decal: true });
  }
  yawOf(f) { return f.yaw; }

  /** swivel task chair on five castors (tipped: on its back) */
  officeChair(x, y, z, yaw, tipped = false) {
    const M = this.M;
    if (tipped) {
      const f = this.F(x, y + 0.29, z, yaw, -1.56);   // rests on the back and on the castors behind it
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 - Math.PI / 2; f.box(Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14, 0.28, 0.03, 0.04, M.plasticBlack, { ry: -a }); f.cyl(Math.cos(a) * 0.27, 0.025, Math.sin(a) * 0.27, 0.025, 0.03, M.plasticBlack, { rz: Math.PI / 2, seg: 8, cast: false }); }
      f.rbox(0, 0.48, 0, 0.48, 0.08, 0.48, 0.03, M.fabric);
      f.rbox(0, 0.8, -0.25, 0.44, 0.46, 0.06, 0.03, M.fabric, { rx: 0.1 }); f.box(0, 0.55, -0.25, 0.05, 0.2, 0.03, M.darkSteel);
      f.cyl(0, 0.22, 0, 0.025, 0.4, M.darkSteel, { seg: 8 });
      this.col(x, y, z, yaw, 0.35, 0.45, 0.6);
      return;
    }
    const f = this.F(x, y, z, yaw);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; f.box(Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14, 0.28, 0.03, 0.04, M.plasticBlack, { ry: -a }); f.cyl(Math.cos(a) * 0.27, 0.025, Math.sin(a) * 0.27, 0.025, 0.03, M.plasticBlack, { rz: Math.PI / 2, seg: 8, cast: false }); }
    f.cyl(0, 0.27, 0, 0.025, 0.4, M.darkSteel, { seg: 8 });
    f.rbox(0, 0.48, 0, 0.48, 0.08, 0.48, 0.03, M.fabric);
    f.rbox(0, 0.8, -0.25, 0.44, 0.46, 0.06, 0.03, M.fabric, { rx: 0.1 });
    f.box(0, 0.55, -0.25, 0.05, 0.2, 0.03, M.darkSteel);
  }

  /** snack machine. o.lit: lit display; o.broken: smashed glass, product on the floor */
  vending(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 41 + z * 19));
    const Wd = 0.92, H = 1.85, D = 0.82, body = o.body || M.painted.dark;
    const wx0 = -Wd / 2 + 0.05, wx1 = 0.2, wy0 = 0.42, wy1 = 1.72, fz = D / 2;   // the display window
    // shell: back, sides, top band, bottom band, the keypad column, a dark recess behind the products
    f.box(0, H / 2, -0.1, Wd, H, D - 0.2, body);
    for (const sx of [-1, 1]) f.box(sx * (Wd / 2 - 0.02), H / 2, fz - 0.1, 0.04, H, 0.2, body);
    f.box((wx0 + wx1) / 2, (H + wy1) / 2, fz - 0.1, wx1 - wx0, H - wy1, 0.2, body);
    f.box((wx0 + wx1) / 2, wy0 / 2, fz - 0.1, wx1 - wx0, wy0, 0.2, body);
    f.box((wx1 + Wd / 2 - 0.04) / 2, H / 2, fz - 0.1, Wd / 2 - 0.04 - wx1, H, 0.2, body);
    f.box((wx0 + wx1) / 2, (wy0 + wy1) / 2, fz - 0.199, wx1 - wx0, wy1 - wy0, 0.002, M.plasticBlack, { cast: false });
    // interior light down the side of the window
    if (o.lit) f.box(wx0 + 0.02, (wy0 + wy1) / 2, fz - 0.05, 0.012, wy1 - wy0 - 0.06, 0.012, M.lampCold, { cast: false });
    const cols = [M.painted.red, M.painted.orange, M.painted.yellow, M.painted.blue, M.painted.green, M.painted.white, M.painted.teal];
    const nc = 5, pitch = (wx1 - wx0 - 0.04) / nc;
    for (let row = 0; row < 6; row++) {
      const ry = wy0 + 0.08 + row * 0.205;
      f.box((wx0 + wx1) / 2, ry - 0.01, fz - 0.1, wx1 - wx0 - 0.02, 0.01, 0.19, M.steel, { cast: false });
      f.box((wx0 + wx1) / 2, ry - 0.03, fz - 0.012, wx1 - wx0 - 0.02, 0.028, 0.006, M.plasticWhite, { cast: false });   // price rail
      for (let c = 0; c < nc; c++) {
        const cx = wx0 + 0.02 + pitch * (c + 0.5);
        f.pipe([V(cx, ry + 0.01, fz - 0.19), V(cx, ry + 0.01, fz - 0.03)], 0.014, M.chrome, { cast: false, seg: 5 });   // spiral
        if (r() < (o.broken ? 0.55 : 0.1)) continue;
        const m = cols[Math.floor(r() * cols.length)];
        for (let k = 0; k < 3; k++) f.box(cx, ry + 0.075, fz - 0.16 + k * 0.05, pitch * 0.7, 0.13, 0.03, m, { cast: false });
      }
    }
    if (!o.broken) f.box((wx0 + wx1) / 2, (wy0 + wy1) / 2, fz - 0.005, wx1 - wx0, wy1 - wy0, 0.006, M.glass, { cast: false });
    else for (let i = 0; i < 5; i++) f.box(wx0 + 0.05 + r() * 0.5, wy0 + 0.05 + r() * 1.2, fz - 0.005, 0.05 + r() * 0.12, 0.05 + r() * 0.15, 0.006, M.glass, { cast: false, rz: r() * 3 });
    f.box(0.33, 1.15, fz + 0.005, 0.2, 0.5, 0.012, M.darkSteel, { cast: false });   // keypad panel
    f.box(0.33, 1.32, fz + 0.012, 0.13, 0.05, 0.004, o.lit ? M.lampGreen : (M.screenLit || M.screen), { cast: false });
    for (let i = 0; i < 12; i++) f.box(0.29 + (i % 3) * 0.04, 1.2 - Math.floor(i / 3) * 0.04, fz + 0.013, 0.03, 0.03, 0.004, M.steel, { cast: false });
    f.box(0.33, 0.95, fz + 0.012, 0.05, 0.08, 0.004, M.plasticBlack, { cast: false });   // coin / card slot
    f.box((wx0 + wx1) / 2, 0.25, fz + 0.005, wx1 - wx0 - 0.04, 0.16, 0.02, M.plasticBlack, { cast: false });   // delivery flap
    f.box(0, H - 0.07, fz + 0.005, Wd - 0.08, 0.1, 0.01, o.lit ? M.lampCold : M.painted.red, { cast: false });
    if (o.broken) for (let i = 0; i < 7; i++) {
      const p = f.world(-0.4 + r() * 0.9, 0, fz + 0.1 + r() * 0.7);
      this.kit.box(p.x, y, p.z, 0.09, 0.03, 0.13, cols[Math.floor(r() * cols.length)], { rot: r() * 6.28, col: false, cast: false });
    }
    if (o.lit && o.lights) o.lights.add('cold', f.world(0, 1.2, fz + 0.3), { dir: f.world(0, 1.0, fz + 1.5).sub(f.world(0, 1.2, fz + 0.3)), intensity: 6, range: 3.5, angle: 1.3 });
    this.col(x, y, z, yaw, Wd / 2, D / 2, H, 'metal', { decal: true });
  }

  // ------------------------------------------------------------------ soft furnishing
  /**
   * cubicle curtain on a ceiling track between two points (world x, z) at ceilY. o.open: 0..1 of
   * the run left bare (the curtain bunches at the a end); o.mat: curtain fabric
   */
  curtain(a, b, y, ceilY, o = {}) {
    const M = this.M, mat = o.mat || M.curtain.blue;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    // track and drop rods
    const f = this.F(a[0], ceilY, a[1], Math.atan2(-dz, dx));
    f.box(L / 2, -0.02, 0, L, 0.03, 0.035, M.plasticCream, { cast: false });
    for (let s = 0.6; s < L; s += 1.6) f.cyl(s, -0.0, 0, 0.006, 0.04, M.chrome, { seg: 6, cast: false });
    const open = o.open ?? 0, len = Math.max(0.35, L * (1 - open));
    const top = ceilY - 0.06, meshH = 0.45, bot = y + 0.28;
    const n = Math.max(6, Math.ceil(len / 0.07)), bunch = (1 - open) < 0.25 ? 0.1 : 0.055;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = t * len, amp = open > 0 ? 0.035 + (1 - t) * 0.02 : 0.045;
      const w = Math.sin(s / bunch * Math.PI) * amp;
      pts.push([a[0] + ux * s - uz * w, a[1] + uz * s + ux * w]);
    }
    // two sides with their own vertices (shared vertices with both windings would cancel the normals)
    const sheet = (y0, y1, m, sway) => {
      const pos = [], idx = [], uv = [], N = (n + 1) * 2;
      for (const side of [0, 1]) for (let i = 0; i <= n; i++) {
        const [px, pz] = pts[i], k = i / n, sx = sway * Math.sin(k * 7.1 + a[0]);
        pos.push(px, y1, pz, px + sx * uz, y0, pz - sx * ux);
        uv.push(k * len / 1.2, (y1 - y0) / 1.2, k * len / 1.2, 0);
        void side;
      }
      for (let i = 0; i < n; i++) {
        const q = i * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
        const b = N + q; idx.push(b, b + 2, b + 1, b + 2, b + 3, b + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      this.gb.add(g, new THREE.Matrix4(), m, 1, { cast: true, keepUV: true });
    };
    sheet(top - meshH, top, o.meshMat || M.linen, 0);      // open-weave header band
    sheet(bot, top - meshH, mat, 0.04);
  }

  // ------------------------------------------------------------------ imaging
  /**
   * MRI scanner: a rounded gantry with a lit bore (axis along local z, mouth facing +z), the patient
   * table running out of it, a quench pipe to the ceiling (o.ceilY) and the yellow 5-gauss line on the floor.
   */
  mri(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    const GW = 2.1, GH = 2.05, GD = 1.5, BY = 1.1, BR = 0.36;
    const gantry = geo('mriGantry', () => {
      const s = new THREE.Shape(), w = GW / 2, r = 0.42;
      s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, GH - r); s.quadraticCurveTo(w, GH, w - r, GH);
      s.lineTo(-w + r, GH); s.quadraticCurveTo(-w, GH, -w, GH - r); s.lineTo(-w, 0);
      const h = new THREE.Path(); h.absarc(0, BY, BR, 0, Math.PI * 2, true); s.holes.push(h);
      const g = new THREE.ExtrudeGeometry(s, { depth: GD - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3, curveSegments: 40 });
      g.translate(0, 0, -(GD - 0.08) / 2);
      return g;
    });
    f.put(gantry, M.plasticCream, f._lm(0, 0, 0, 1, 1, 1));
    f.box(0, 0.03, 0, GW + 0.02, 0.06, GD + 0.04, M.darkSteel);                                    // plinth
    for (const side of [1, -1]) {
      const fz = side * (GD / 2 + 0.035);
      f.ring(0, BY, fz, BR + 0.05, 0.045, M.plasticCream, { ry: 0 });                               // flared bore lip
      f.ring(0, BY, fz + side * 0.004, 0.66, 0.012, M.painted.blue, { ry: 0, cast: false });        // trim ring
    }
    // the bore: a cold light strip along the top, the dark liner seam
    f.box(0, BY + BR - 0.03, 0, 0.12, 0.012, GD - 0.1, M.lampCold, { cast: false });
    // front panel: status display and the stop / table buttons
    f.box(0, BY + 0.62, GD / 2 + 0.045, 0.34, 0.13, 0.01, o.dead ? M.lampOff : (M.screenLit || M.screen), { cast: false });
    for (const sx of [-1, 1]) {
      f.box(sx * 0.62, BY - 0.1, GD / 2 + 0.042, 0.16, 0.22, 0.012, M.plasticBlack, { cast: false });
      f.cyl(sx * 0.62, BY - 0.05, GD / 2 + 0.05, 0.022, 0.012, M.plasticRed, { rx: Math.PI / 2, seg: 10, cast: false });
    }
    // patient table: pedestal, cradle running into the bore, pad, head coil, folded sheet
    const tz0 = 0.2, tz1 = GD / 2 + 2.15, top = 0.95;
    f.rbox(0, 0.42, (GD / 2 + 0.35 + tz1 - 0.25) / 2, 0.5, 0.84, tz1 - 0.25 - GD / 2 - 0.35, 0.05, M.plasticCream);
    f.box(0, 0.86, (tz0 + tz1) / 2, 0.42, 0.06, tz1 - tz0, M.darkSteel);
    f.rbox(0, top - 0.035, (tz0 + tz1) / 2, 0.56, 0.05, tz1 - tz0, 0.02, M.plasticCream);
    f.rbox(0, top + 0.02, (tz0 + tz1) / 2 + 0.3, 0.5, 0.06, tz1 - tz0 - 0.7, 0.025, M.vinylPad);
    f.rbox(0, top + 0.11, tz1 - 0.35, 0.36, 0.2, 0.3, 0.06, M.plasticCream);                      // head coil
    f.box(0, top + 0.14, tz1 - 0.35, 0.2, 0.08, 0.31, M.plasticBlack, { cast: false });
    if (o.sheet !== false) f.rbox(0.04, top + 0.065, tz1 - 1.1, 0.46, 0.03, 0.42, 0.012, M.linen, { cast: false, ry: 0.06 });
    // quench vent to the ceiling
    if (o.ceilY) {
      const qx = -0.55, qz = -GD / 2 + 0.25, h = o.ceilY - y - GH + 0.05;
      if (h > 0.1) { f.cyl(qx, GH + h / 2 - 0.05, qz, 0.09, h, M.stainless, { seg: 16 }); f.cyl(qx, GH + 0.01, qz, 0.13, 0.05, M.darkSteel, { seg: 16 }); }
    }
    // 5-gauss line: a yellow rectangle around scanner and table
    if (o.gauss !== false) {
      const c = [[-1.75, -GD / 2 - 0.9], [1.75, -GD / 2 - 0.9], [1.75, tz1 + 0.5], [-1.75, tz1 + 0.5]].map(([lx, lz]) => { const p = f.world(lx, 0, lz); return [p.x, p.z]; });
      this.floorLine([...c, c[0]], y, 'yellow', 0.08);
    }
    this.col(x, y, z, yaw, GW / 2 + 0.03, GD / 2 + 0.05, GH, 'metal', { decal: true });
    const tc = f.world(0, 0, (GD / 2 + tz1) / 2);
    this.col(tc.x, y, tc.z, yaw, 0.3, (tz1 - GD / 2) / 2, top + 0.05, 'metal');
  }

  /** operator console: a long desk with screens, keyboards, the intercom; len along local x, the operator sits on -z */
  controlDesk(x, y, z, yaw, len = 2.4, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), D = 0.7;
    f.box(0, 0.74, 0, len, 0.035, D, M.laminate);
    for (const sx of [-1, 1]) f.box(sx * (len / 2 - 0.02), 0.37, 0, 0.035, 0.74, D - 0.04, M.laminateDark);
    f.box(0, 0.45, D / 2 - 0.03, len - 0.04, 0.55, 0.02, M.laminateDark);                         // modesty panel
    const n = Math.max(2, Math.round(len / 0.8));
    for (let i = 0; i < n; i++) {
      const mx = -len / 2 + (i + 0.5) * len / n;
      this.kit.monitor(...f.world(mx, 0.76, 0.12).toArray(), yaw + Math.PI, o.dead || (o.deadOne === i) ? M.lampOff : (M.screenLit || M.screen));
      f.box(mx, 0.765, -0.12, 0.42, 0.02, 0.14, M.plasticBlack, { cast: false });
    }
    f.cyl(len / 2 - 0.25, 0.8, -0.05, 0.05, 0.05, M.plasticBlack, { seg: 12 });                    // intercom base
    f.tube(V(len / 2 - 0.25, 0.82, -0.05), V(len / 2 - 0.25, 1.0, -0.12), 0.006, M.darkSteel, { cast: false });
    if (o.chair !== false) { const c = f.world(-0.3, 0, -0.7); this.officeChair(c.x, y, c.z, yaw + Math.PI + 0.3, false); }
    this.col(x, y, z, yaw, len / 2 + 0.02, D / 2 + 0.02, 0.78, 'wood', { decal: true });
  }

  /**
   * glazing for a run of map window cells [x0, z0, x1, z1] on a storey with floor height y: a pane
   * (wired glass by default) set in a painted frame in the middle of the wall
   */
  windowPane(x0, z0, x1, z1, y, o = {}) {
    const M = this.M, mat = o.mat || M.glassWired, fm = o.frame || M.painted.white;
    const alongX = z0 === z1, L = alongX ? x1 - x0 + 1 : z1 - z0 + 1;
    const cx = alongX ? (x0 + x1 + 1) / 2 : x0 + 0.5, cz = alongX ? z0 + 0.5 : (z0 + z1 + 1) / 2;
    const f = this.F(cx, y, cz, alongX ? 0 : Math.PI / 2), h = HEAD - SILL;
    f.box(0, SILL + h / 2, 0, L - 0.08, h - 0.08, 0.012, mat, { cast: false, tile: mat.userData.tile || 0.25 });
    for (const sy of [SILL + 0.03, HEAD - 0.03]) f.box(0, sy, 0, L, 0.06, 0.07, fm);
    for (let i = 0; i <= Math.round(L / 1.5); i++) f.box(-L / 2 + 0.03 + i * (L - 0.06) / Math.round(L / 1.5), SILL + h / 2, 0, 0.06, h, 0.07, fm);
  }

  // ------------------------------------------------------------------ records, laundry, plant
  /** steel records shelving (len along local x, open faces ±z): five shelves of box files and folders, gaps, a few on the floor */
  fileShelf(x, y, z, yaw, len = 2.4, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), r = rng(o.seed ?? Math.floor(x * 31 + z * 17 + y));
    const D = 0.62, H = 2.1, cols = [M.painted.blue, M.painted.red, M.painted.white, M.painted.green, M.cardboard, M.painted.cream];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * (len / 2 - 0.02), H / 2, sz * (D / 2 - 0.02), 0.035, H, 0.035, M.painted.gray);
    for (let k = 0; k < 6; k++) {
      const sy = 0.08 + k * 0.4;
      f.box(0, sy, 0, len, 0.025, D, M.painted.gray);
      if (k === 5) break;
      for (let lx = -len / 2 + 0.06; lx < len / 2 - 0.1;) {
        const w = 0.06 + r() * 0.05, h = 0.26 + r() * 0.08;
        if (r() < 0.12) { lx += 0.2 + r() * 0.3; continue; }                       // a gap where files were pulled
        const lean = r() < 0.08 ? 0.3 : 0;
        for (const side of [-1, 1]) f.box(lx + w / 2, sy + 0.012 + h / 2, side * D / 4, w, h, D / 2 - 0.04, cols[(r() * cols.length) | 0], { rz: lean, cast: false });
        lx += w + 0.004;
      }
    }
    for (let i = 0; i < (o.spill ?? 3); i++) f.box(-len / 2 + r() * len, 0.01 + i * 0.004, (r() < 0.5 ? -1 : 1) * (D / 2 + 0.2 + r() * 0.4), 0.24, 0.006, 0.31, M.paper, { ry: r() * 3, cast: false });
    this.col(x, y, z, yaw, len / 2 + 0.03, D / 2 + 0.03, H, 'wood', { decal: true });
  }

  /** laundry cart: steel frame, canvas bag of linen, castors */
  linenCart(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw, o.tipped ? 1.5 : 0);
    const W = 0.6, L = 0.9, H = 0.95;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { f.box(sx * W / 2, H / 2 + 0.08, sz * L / 2, 0.025, H, 0.025, M.chrome); f.cyl(sx * W / 2, 0.05, sz * L / 2, 0.045, 0.035, M.rubber, { rz: Math.PI / 2, seg: 10 }); }
    for (const sy of [0.12, H + 0.06]) { f.box(0, sy, L / 2, W, 0.02, 0.02, M.chrome); f.box(0, sy, -L / 2, W, 0.02, 0.02, M.chrome); f.box(W / 2, sy, 0, 0.02, 0.02, L, M.chrome); f.box(-W / 2, sy, 0, 0.02, 0.02, L, M.chrome); }
    f.rbox(0, 0.62, 0, W - 0.04, 0.9, L - 0.04, 0.06, M.curtain.blue);
    f.rbox(0.02, H + 0.06, 0.05, W - 0.1, 0.16, L - 0.2, 0.07, M.linen, { cast: false });
    this.col(x, y, z, yaw, W / 2 + 0.03, L / 2 + 0.03, o.tipped ? 0.65 : H + 0.1, 'metal', { porous: 0.7 });
  }

  /** horizontal boiler / calorifier on saddles, with a flue up to the ceiling (o.ceilY) and a gauge */
  boiler(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), R = 0.75, L = o.len || 3.2, cy = 0.35 + R, mat = o.mat || M.painted.teal;
    f.cyl(0, cy, 0, R, L, mat, { rx: Math.PI / 2, seg: 28 });
    for (const sz of [-1, 1]) { f.cyl(0, cy, sz * L / 2, R * 0.96, 0.08, M.darkSteel, { rx: Math.PI / 2, seg: 28 }); f.box(0, 0.25, sz * (L / 2 - 0.4), R * 1.6, 0.5, 0.18, M.darkSteel); }
    for (let k = -1; k <= 1; k++) f.cyl(0, cy, k * L / 3, R + 0.02, 0.05, M.darkSteel, { rx: Math.PI / 2, seg: 28, cast: false });
    f.cyl(0, cy + R + 0.12, L / 2 - 0.5, 0.12, 0.25, M.steel, { seg: 12 });                                   // valve neck
    f.cyl(0.35, cy + 0.2, L / 2 + 0.05, 0.08, 0.03, M.plasticCream, { rx: Math.PI / 2, seg: 16, cast: false });  // gauge
    if (o.ceilY) { const h = o.ceilY - y - (cy + R); if (h > 0.1) f.cyl(0, cy + R + h / 2, -L / 2 + 0.6, 0.18, h, M.steel, { seg: 14 }); }
    this.col(x, y, z, yaw, R + 0.05, L / 2 + 0.05, cy + R, 'metal', { decal: true });
  }

  /** circulation pump on a plinth with its motor and two pipe stubs */
  pump(x, y, z, yaw) {
    const M = this.M, f = this.F(x, y, z, yaw);
    f.box(0, 0.08, 0, 0.9, 0.16, 0.6, M.painted.gray);
    f.cyl(-0.12, 0.42, 0, 0.2, 0.5, M.painted.blue, { rz: Math.PI / 2, seg: 18 });
    f.cyl(0.25, 0.42, 0, 0.17, 0.3, M.darkSteel, { seg: 16 });
    for (const sz of [-1, 1]) f.cyl(0.25, 0.42, sz * 0.3, 0.09, 0.3, M.steel, { rx: Math.PI / 2, seg: 12 });
    this.col(x, y, z, yaw, 0.5, 0.4, 0.7, 'metal', { decal: true });
  }

  /**
   * Standby diesel generator on a concrete plinth, 3.6 m long: engine with its radiator and belt-driven fan at the
   * -x end, alternator and control cabinet at +x, exhaust through the ceiling, day tank beside it. Turns while the zone has power.
   * Returns the control panel: [x, y, z, facing]
   */
  genset(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), PI = Math.PI, B = 0.62, G = M.painted.green, D = M.darkSteel, c = B + 0.62;   // c: crankshaft height
    f.box(0, B / 2, 0, 4.1, B, 1.5, M.concrete || M.painted.gray); for (const s of [-1, 1]) f.box(0, B - 0.05, s * 0.752, 4.1, 0.1, 0.006, M.hazard || M.painted.yellow, { cast: false });
    for (const s of [-1, 1]) { f.box(0, B + 0.09, s * 0.36, 3.7, 0.16, 0.09, D); for (const k of [-1.55, -0.5, 0.55, 1.5]) f.cyl(k, B + 0.03, s * 0.36, 0.06, 0.06, M.rubber, { seg: 12, cast: false }); }
    // engine: block, sump, rocker covers, injector lines, intake and exhaust manifolds, turbo
    f.rbox(-0.45, c + 0.02, 0, 1.55, 0.62, 0.56, 0.03, G); f.rbox(-0.45, B + 0.28, 0, 1.4, 0.24, 0.42, 0.05, D);
    for (let i = 0; i < 6; i++) { const X = -1.08 + i * 0.252; f.rbox(X, c + 0.39, 0, 0.21, 0.13, 0.34, 0.03, G); f.cyl(X, c + 0.47, 0, 0.022, 0.05, M.steel, { seg: 8, cast: false }); f.tube(V(X, c + 0.4, 0.16), V(X, c + 0.12, 0.31), 0.008, M.steel, { seg: 6, cast: false }); f.tube(V(X, c + 0.28, -0.28), V(X, c + 0.28, -0.4), 0.045, M.rusty, { seg: 10 }); f.box(X, c - 0.02, 0.283, 0.17, 0.2, 0.012, D, { cast: false }); }
    f.tube(V(-1.12, c + 0.28, -0.42), V(0.24, c + 0.28, -0.42), 0.07, M.rusty, { seg: 14 }); f.cyl(0.3, c + 0.34, -0.42, 0.13, 0.13, M.steel, { rz: PI / 2, seg: 20 }); f.cyl(0.41, c + 0.34, -0.42, 0.10, 0.10, D, { rz: PI / 2, seg: 18 });
    f.rbox(-0.55, c + 0.12, 0.37, 0.8, 0.16, 0.12, 0.03, D); f.cyl(-0.02, c + 0.05, 0.4, 0.075, 0.3, M.painted.yellow, { seg: 16 }); f.cyl(-0.2, c - 0.02, 0.4, 0.06, 0.24, M.painted.white, { seg: 16 });
    f.cyl(0.1, c + 0.72, 0.12, 0.17, 0.52, M.galvanized, { rz: PI / 2, seg: 22 }); f.tube(V(0.36, c + 0.72, 0.12), V(0.42, c + 0.4, -0.36), 0.05, M.rubber, { seg: 10 });
    // radiator, shroud, guard and hoses
    f.box(-1.72, c + 0.12, 0, 0.16, 1.16, 1.06, D); for (let i = 0; i < 15; i++) f.box(-1.805, c - 0.4 + i * 0.074, 0, 0.012, 0.03, 0.96, M.galvanized, { cast: false });
    f.box(-1.72, c + 0.73, 0, 0.2, 0.1, 1.1, G); f.cyl(-1.72, c + 0.8, 0.2, 0.04, 0.05, M.steel, { seg: 12, cast: false }); f.tube(V(-1.62, c + 0.6, 0.18), V(-1.2, c + 0.34, 0.12), 0.04, M.rubber, { seg: 10 }); f.tube(V(-1.62, c - 0.32, -0.2), V(-1.2, c - 0.16, -0.2), 0.04, M.rubber, { seg: 10 });
    for (const r of [0.16, 0.27, 0.38, 0.47]) f.ring(-1.36, c + 0.14, 0, r, 0.006, M.galvanized, { ry: PI / 2, cast: false }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; f.tube(V(-1.36, c + 0.14, 0), V(-1.40, c + 0.14 + Math.sin(a) * 0.47, Math.cos(a) * 0.47), 0.005, M.galvanized, { seg: 5, cast: false }); }
    // alternator, coupling guard, terminal box
    f.cyl(0.42, c, 0, 0.27, 0.22, M.painted.yellow, { rz: PI / 2, seg: 24 }); f.cyl(1.02, c, 0, 0.34, 0.98, G, { rz: PI / 2, seg: 30 }); f.cyl(1.55, c, 0, 0.3, 0.1, D, { rz: PI / 2, seg: 30 }); for (let i = 0; i < 9; i++) f.box(0.66 + i * 0.09, c + 0.343, 0, 0.02, 0.014, 0.3, D, { cast: false });
    f.rbox(1.02, c + 0.44, 0, 0.5, 0.22, 0.4, 0.02, M.painted.gray);
    // control cabinet on a post at the front, readable from the aisle
    const px = 1.35, pz = 0.6, py = B + 0.98; f.box(px, B + 0.4, pz - 0.06, 0.08, 0.8, 0.08, D); f.rbox(px, py, pz, 0.62, 0.62, 0.2, 0.02, M.painted.gray); f.box(px, py, pz + 0.102, 0.55, 0.55, 0.004, M.painted.dark, { cast: false });
    for (const [i, k] of [-0.17, 0, 0.17].entries()) { f.cyl(px + k, py + 0.16, pz + 0.11, 0.062, 0.012, M.plasticCream, { rx: PI / 2, seg: 20, cast: false }); f.box(px + k + 0.012, py + 0.172, pz + 0.118, 0.05, 0.005, 0.002, M.plasticRed, { rz: 0.9 - i * 0.7, cast: false }); f.ring(px + k, py + 0.16, pz + 0.114, 0.064, 0.005, M.chrome, { cast: false }); }
    for (const k of [-0.2, -0.12]) f.cyl(px + k, py - 0.12, pz + 0.11, 0.018, 0.016, M.steel, { rx: PI / 2, seg: 12, cast: false }); f.cyl(px + 0.2, py - 0.13, pz + 0.12, 0.034, 0.04, M.plasticRed, { rx: PI / 2, seg: 16, cast: false }); f.box(px + 0.02, py - 0.12, pz + 0.108, 0.09, 0.05, 0.008, M.plasticBlack, { cast: false });
    this.plate(this.F(...f.world(px, py - 0.225, pz + 0.106).toArray(), yaw), 'EMERGENCY GENERATOR', 0, 0, 0, 0.5, { h: 0.075, bg: '#1b1c1c', fg: '#e8e4d4' });
    // exhaust: flexible bellows, lagged riser, thimble in the slab
    const top = (o.ceilY ?? y + 3.4) - y; f.tube(V(0.5, c + 0.34, -0.42), V(0.62, c + 0.5, -0.42), 0.07, D, { seg: 14 }); for (let i = 0; i < 6; i++) f.ring(0.62, c + 0.56 + i * 0.045, -0.42, 0.075, 0.016, M.galvanized, { rx: PI / 2, cast: false });
    f.cyl(0.62, (c + 0.82 + top) / 2, -0.42, 0.13, top - c - 0.82, M.galvanized, { seg: 18 }); for (let h = c + 1.0; h < top - 0.1; h += 0.42) f.cyl(0.62, h, -0.42, 0.136, 0.025, M.steel, { seg: 18, cast: false }); f.cyl(0.62, top - 0.02, -0.42, 0.22, 0.03, M.steel, { seg: 20, cast: false });
    // batteries on the plinth, cable tray up from the alternator
    for (const k of [-1.05, -0.72]) { f.rbox(k, B + 0.14, 0.6, 0.29, 0.22, 0.19, 0.015, M.plasticBlack); for (const q of [-0.09, 0.09]) f.cyl(k + q, B + 0.265, 0.6, 0.014, 0.03, M.steel, { seg: 8, cast: false }); } f.tube(V(-0.81, B + 0.28, 0.6), V(-0.3, c - 0.28, 0.3), 0.012, M.plasticRed, { seg: 6, cast: false });
    f.box(1.5, (c + 0.5 + top) / 2, -0.1, 0.24, top - c - 0.5, 0.05, M.galvanized); for (const q of [-0.07, 0, 0.07]) f.tube(V(1.5 + q, c + 0.45, -0.06), V(1.5 + q, top, -0.06), 0.02, M.rubber, { seg: 8, cast: false });
    this.col(x, y, z, yaw, 2.06, 0.76, c + 0.6, 'metal', { decal: true });
    // what moves: the fan, and the whole engine's shiver is left to the sound
    const fan = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.40, 0.15), D); b.position.y = 0.23; b.rotation.y = 0.6; const a = new THREE.Group(); a.rotation.x = i * PI / 3; a.add(b); fan.add(a); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16).rotateZ(PI / 2), D); fan.add(hub); const w = f.world(-1.5, c + 0.14, 0), hold = new THREE.Group(); hold.position.copy(w); hold.rotation.y = yaw; hold.add(fan); this.kit.scene.add(hold); fan.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    let sp = 0; const L = this.level; this.kit.dynamic.push({ obj: hold, update: (dt) => { const m = o.lights?.zonePower(L.zoneAt(w.x, w.z, w.y)) ?? 'normal'; sp += ((m === 'normal' ? 26 : m === 'flicker' ? 17 : 0) - sp) * Math.min(1, dt * 0.7); if (sp > 0.02) fan.rotation.x += sp * dt; } });
    const p = f.world(px, py, pz + 0.11); return [p.x, p.y, p.z, [Math.sin(yaw), Math.cos(yaw)]];
  }

  /** weatherproof switch cabinet on a stanchion, its door hanging open (the helipad's lighting controls) */
  switchPost(x, y, z, yaw, label) {
    const M = this.M, f = this.F(x, y, z, yaw), PI = Math.PI;
    f.box(0, 0.01, 0, 0.3, 0.02, 0.3, M.darkSteel); for (const s of [-1, 1]) f.box(s * 0.16, 0.85, -0.06, 0.045, 1.7, 0.045, M.galvanized); f.box(0, 1.32, 0, 0.5, 0.62, 0.02, M.painted.gray);
    for (const s of [-1, 1]) { f.box(s * 0.24, 1.32, 0.08, 0.02, 0.62, 0.16, M.painted.gray); f.box(0, 1.32 + s * 0.3, 0.08, 0.5, 0.02, 0.16, M.painted.gray); } f.box(0, 1.66, 0.07, 0.6, 0.02, 0.28, M.galvanized, { rx: 0.12 });
    f.box(-0.25 - 0.17, 1.32, 0.34, 0.5, 0.6, 0.02, M.painted.gray, { ry: -0.95 });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { f.box(-0.15 + i * 0.06, 1.44 - r * 0.15, 0.035, 0.048, 0.1, 0.05, M.plasticBlack, { cast: false }); f.box(-0.15 + i * 0.06, 1.455 - r * 0.15, 0.066, 0.016, 0.034, 0.02, i === 4 && r ? M.plasticRed : M.plasticCream, { cast: false }); }
    f.box(0, 1.14, 0.04, 0.36, 0.09, 0.05, M.darkSteel, { cast: false }); f.cyl(0.11, 1.14, 0.075, 0.022, 0.03, M.lampGreen, { rx: PI / 2, seg: 12, cast: false }); f.cyl(-0.1, 1.14, 0.075, 0.026, 0.04, M.plasticRed, { rx: PI / 2, seg: 12, cast: false });
    this.kit.sign(...f.world(0, 1.79, 0.021).toArray(), yaw, label, { bg: '#c79a1c', fg: '#17150e', size: 60, w: 512, h: 107, pw: 0.62, ph: 0.13 }); f.box(0, 1.79, 0.012, 0.64, 0.15, 0.01, M.galvanized, { cast: false });
    f.tube(V(0.1, 1.02, -0.02), V(0.1, 0.05, -0.02), 0.022, M.galvanized, { seg: 10 }); f.tube(V(0.1, 0.05, -0.02), V(0.1, 0.05, -0.9), 0.022, M.galvanized, { seg: 10, cast: false });
    this.col(x, y, z, yaw, 0.27, 0.12, 1.7, 'metal');
  }

  // ------------------------------------------------------------------ wayfinding and protection
  /** double-sided sign hung from the ceiling on two rods */
  hangSign(x, y, z, yaw, text, ceilY, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), w = o.w || 1.4, h = o.h || 0.32;
    const opts = { bg: o.bg || '#1e3e5c', fg: o.fg || '#e8ecea', size: o.size || 58, w: 512, h: Math.round(512 * h / w) };
    f.box(0, 0, 0, w + 0.04, h + 0.04, 0.05, M.painted.white);
    for (const side of [1, -1]) this.kit.sign(...f.world(0, 0, side * 0.027).toArray(), f.yaw + (side < 0 ? Math.PI : 0), text, { ...opts, pw: w, ph: h });
    for (const k of [-1, 1]) f.cyl(k * (w / 2 - 0.12), (ceilY - y) / 2 + h / 2, 0, 0.006, ceilY - y - h / 2, M.chrome, { seg: 6, cast: false });
  }
  /** wall-mounted sign (text faces +z of the frame) */
  wallSign(x, y, z, yaw, text, o = {}) {
    const w = o.w || 0.8, h = o.h || 0.22;
    // must hang on a wall: the cell 10 cm behind the face is solid on this storey
    { const L = this.level, f = L.floorAt(x, y - 1.2, z), bx = x - Math.sin(yaw) * 0.1, bz = z - Math.cos(yaw) * 0.1;
      if (L.cell(Math.floor(bx), Math.floor(bz), f) !== 0) console.warn(`[hospital] wall sign "${text}" at ${x},${z} floor ${f} has no wall behind it`); }
    this.F(x, y, z, yaw).box(0, 0, -0.008, w + 0.02, h + 0.02, 0.012, this.M.painted.white, { cast: false });
    this.kit.sign(x + Math.sin(yaw) * 0.002, y, z + Math.cos(yaw) * 0.002, yaw, text, { bg: o.bg || '#e9e6dc', fg: o.fg || '#1d3550', size: o.size || 56, w: 512, h: Math.round(512 * h / w), pw: w, ph: h });
  }
  /** coloured wayfinding line on the floor between points (follow the blue line to radiology) */
  floorLine(pts, y, color = 'blue', w = 0.1) {
    const m = this.M.painted[color] || this.M.painted.blue;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      this.F((ax + bx) / 2, y + 0.002, (az + bz) / 2, Math.atan2(bx - ax, bz - az)).box(0, 0, 0, w, 0.003, L + w, m, { cast: false });
    }
  }
  /** corridor crash rail along a wall: a vinyl-faced rail on stand-off brackets. n: wall normal (x, z) */
  bumperRail(a, b, y, n, o = {}) {
    const M = this.M, h = o.h ?? 0.92, mat = o.mat || M.laminateDark;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const f = this.F((a[0] + b[0]) / 2 + n[0] * 0.05, y, (a[1] + b[1]) / 2 + n[1] * 0.05, Math.atan2(b[0] - a[0], b[1] - a[1]));
    f.rbox(0, h, 0, 0.04, 0.14, L, 0.015, mat);
    f.box(0, h + 0.055, 0, 0.045, 0.012, L, M.plasticCream, { cast: false });
  }
  /** stainless corner guard on an outside wall corner */
  cornerGuard(x, y, z, yaw, h = 1.5) {
    const f = this.F(x, y, z, yaw);
    f.box(0.03, h / 2 + 0.1, 0, 0.06, h, 0.004, this.M.stainless, { cast: false });
    f.box(0, h / 2 + 0.1, 0.03, 0.004, h, 0.06, this.M.stainless, { cast: false });
  }

  /** balcony / gallery railing between points: posts, a round top rail, mid rails or glass infill */
  railing(a, b, y, o = {}) {
    const M = this.M, L = Math.hypot(b[0] - a[0], b[1] - a[1]), H = o.h || 1.08;
    const f = this.F(a[0], y, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]));   // local z runs a -> b
    const n = Math.max(1, Math.round(L / 1.2));
    for (let i = 0; i <= n; i++) f.box(0, H / 2, i * L / n, 0.05, H, 0.05, M.stainless);
    f.cyl(0, H + 0.02, L / 2, 0.025, L, M.stainless, { rx: Math.PI / 2, seg: 10 });
    if (o.glass) for (let i = 0; i < n; i++) f.box(0, H / 2 + 0.03, (i + 0.5) * L / n, 0.012, H - 0.2, L / n - 0.1, M.glass, { cast: false });
    else for (const yy of [0.35, 0.7]) f.box(0, yy, L / 2, 0.02, 0.025, L, M.stainless);
    f.box(0, 0.05, L / 2, 0.08, 0.1, L, M.stainless);   // kick plate
    this.colLine(a, b, y, y + H, 0.04);
  }

  /**
   * dress a stair zone: handrails on both sides following the flight, a nosing strip on every tread.
   * o.nosing: material key (default yellow safety strip); o.open: sides with no wall get a railing
   */
  stairDress(zn, o = {}) {
    const M = this.M, L = this.level, r = zn.ramp, B = L.base[zn.f || 0], X = r.axis === 'x';
    const treads = L.stairTreads(zn);
    const w0 = X ? zn.z0 : zn.x0, w1 = X ? zn.z1 : zn.x1;
    const nose = o.nosing ? M.painted[o.nosing] : M.painted.yellow;
    const dir = Math.sign(r.b - r.a);
    const P = (u, w, yy) => (X ? V(u, yy, w) : V(w, yy, u));
    for (const t of treads) {
      if (t.k === 0) continue;
      const u = t.ua + dir * 0.025;
      const c = P(u, (w0 + w1) / 2, t.y + 0.003);
      this.kit.box(c.x, c.y, c.z, X ? 0.05 : w1 - w0 - 0.04, 0.006, X ? w1 - w0 - 0.04 : 0.05, nose, { col: false, cast: false });
    }
    // handrails 0.9 m above the pitch line, on brackets, returning at the ends
    const y0 = B + (r.y0 || 0), y1 = B + r.y1;
    for (const [w, nw] of [[w0 + 0.07, 1], [w1 - 0.07, -1]]) {
      const a = P(r.a - dir * 0.3, w, y0 + 0.9), b = P(r.b + dir * 0.3, w, y1 + 0.9);
      const a2 = P(r.a, w, y0 + 0.9), b2 = P(r.b, w, y1 + 0.9);
      const f = this.F(0, 0, 0, 0);
      f.pipe([a, a2, b2, b], 0.022, M.stainless, { seg: 10 });
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, p = a2.clone().lerp(b2, t);
        const wallP = X ? V(p.x, p.y, w - nw * 0.07) : V(w - nw * 0.07, p.y, p.z);
        f.pipe([V(p.x, p.y - 0.02, p.z), V(p.x, p.y - 0.07, p.z).lerp(wallP, 0.4), wallP.setY(p.y - 0.07)], 0.008, M.stainless, { cast: false });
      }
    }
  }

  // ------------------------------------------------------------------ lighting
  /**
   * recessed 600 x 1200 troffer in the ceiling grid with its light. o.flicker / o.off build it as a
   * separate mesh so its diffuser follows the light; o.type: fixture type (fluoro, fluoroWarm, cold)
   */
  troffer(lights, x, ceilY, z, yaw = 0, o = {}) {
    const M = this.M, type = o.type || 'fluoro', key = type === 'cold' ? 'lampCold' : 'lampWhite';
    const sep = o.flicker || o.off;
    const saved = this.kit.gb; let group = null;
    if (sep) this.kit.gb = new GeoBuilder(1000);
    const f = this.F(x, ceilY, z, yaw);
    f.box(0, -0.012, 0, 0.62, 0.024, 1.22, M.painted.white, { cast: false });
    f.box(0, -0.026, 0, 0.56, 0.006, 1.16, o.off ? M.lampOff : lights.lampMat(x, z, type, key, false, ceilY - 0.3), { cast: false });
    for (const k of [-1, 1]) f.box(k * 0.14, -0.03, 0, 0.012, 0.006, 1.16, M.painted.white, { cast: false });   // louvre bars
    if (sep) { group = new THREE.Group(); this.kit.gb.build(group); this.kit.scene.add(group); this.kit.gb = saved; saved.vis?.trackGroup(group); }
    return lights.add(type, V(x, ceilY - 0.12, z), { flicker: o.flicker, off: o.off, intensity: o.intensity, mesh: group || undefined });
  }

  // ------------------------------------------------------------------ ceiling damage
  /** a drop-ceiling tile hanging from one edge, with the dark plenum showing above (600 mm grid) */
  hangingTile(x, ceilY, z, yaw = 0, o = {}) {
    const M = this.M, f = this.F(x, ceilY, z, yaw);
    f.box(0, -0.003, 0, 0.58, 0.004, 0.58, M.plasticBlack, { cast: false });   // the hole
    f.box(0, -0.25, -0.29 + Math.cos(1.1) * 0.29, 0.58, 0.015, 0.58, M.plasticCream, { rx: 1.1 * (o.dir || 1) });
    if (o.wires !== false) {
      f.pipe([V(0.1, -0.01, 0.05), V(0.14, -0.45, 0.1), V(0.08, -0.7, 0.18)], 0.005, M.plasticBlack, { cast: false });
      f.pipe([V(-0.15, -0.01, -0.1), V(-0.2, -0.35, -0.05)], 0.004, M.painted.red, { cast: false });
    }
  }
  /** an empty grid cell: just the dark hole and a dangling cable */
  missingTile(x, ceilY, z) {
    const f = this.F(x, ceilY, z);
    f.box(0, -0.003, 0, 0.58, 0.004, 0.58, this.M.plasticBlack, { cast: false });
    f.pipe([V(0.05, -0.01, 0.1), V(0.08, -0.5, 0.12)], 0.005, this.M.plasticBlack, { cast: false });
  }
}

export { Frame };
