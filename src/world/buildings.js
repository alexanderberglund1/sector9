// Building kit for town maps. The level grid gives every building block its walls (facade
// texture), collision and flat roof; this kit dresses a block with what makes it a building:
// pitched roofs with overhangs, fascia, gutters and downspouts; trimmed windows (curtains,
// blinds, boarded or broken); doors and porches; chimneys, foundations and corner boards.
//
// A block opts in with block.style = { kind: 'house', ... } (see dressHouse for the fields).
// Real openings (map doors/windows on the block's outer wall) are framed in place; the rest of
// the facade gets decorative windows. Enterable buildings get decorative windows only on upper
// storeys, so the inside never shows a wall where the outside shows a window.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng } from './props.js';

const RBox = () => RoundedBoxGeometry;

const CBOX = new THREE.BoxGeometry(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const SIDES = {
  n: { u: V(1, 0, 0), n: V(0, 0, -1) },
  s: { u: V(1, 0, 0), n: V(0, 0, 1) },
  w: { u: V(0, 0, 1), n: V(-1, 0, 0) },
  e: { u: V(0, 0, 1), n: V(1, 0, 0) },
};

export class BuildKit {
  constructor(kit) {
    this.kit = kit; this.M = kit.M; this.level = kit.level; this.gb = kit.gb;
    this._openings();
  }

  // ------------------------------------------------------------------ primitives
  /** oriented box: centre c, unit axes ex/ey/ez, sizes along them */
  obox(c, ex, ey, ez, sx, sy, sz, mat, o = {}) {
    _a.copy(ex).multiplyScalar(sx); _b.copy(ey).multiplyScalar(sy); _c.copy(ez).multiplyScalar(sz);
    if (_a.dot(_d.crossVectors(_b, _c)) < 0) _a.negate();   // keep the basis right-handed
    _m.makeBasis(_a, _b, _c).setPosition(c);
    this.gb.add(CBOX, _m, mat, o.tile ?? mat.userData.tile ?? 1.5, { cast: o.cast !== false });
  }

  /**
   * Convex planar polygon (counter-clockwise seen from its front). roof: UVs run along the eave
   * (u) and up the slope (v) in tiles, so shingle courses follow every roof plane.
   */
  poly(pts, mat, o = {}) {
    const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
    const pos = [], nrm = [], uv = [], idx = [];
    const tile = o.tile ?? mat.userData.tile ?? 2;
    let up, along;
    if (o.roof) {
      up = Y.clone().addScaledVector(n, -n.y).normalize();
      along = new THREE.Vector3().crossVectors(up, n).normalize();
    }
    for (const p of pts) {
      pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z);
      if (o.roof) uv.push(p.dot(along) / tile, p.dot(up) / tile); else uv.push(0, 0);
    }
    for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    _m.identity();
    this.gb.add(g, _m, mat, tile, { cast: o.cast !== false, keepUV: !!o.roof });
  }

  /** a roof plane with thickness: shingled top, soffit underneath */
  slab(pts, mat, soffit, t = 0.1) {
    this.poly(pts, mat, { roof: true });
    const dn = pts.map((p) => p.clone().addScaledVector(Y, -t));
    this.poly(dn.reverse(), soffit, { cast: false });
  }

  /** a beam between two points; side = the axis its width runs along (perpendicular to a-b) */
  beam(a, b, side, w, h, mat, o = {}) {
    const ex = new THREE.Vector3().subVectors(b, a); const L = ex.length(); ex.normalize();
    const ez = side ? side.clone().addScaledVector(ex, -side.dot(ex)).normalize() : new THREE.Vector3().crossVectors(ex, Y).normalize();
    const ey = new THREE.Vector3().crossVectors(ez, ex).normalize();
    if (ey.y < 0) { ey.negate(); ez.negate(); }
    const c = a.clone().add(b).multiplyScalar(0.5).addScaledVector(ey, o.dy || 0).addScaledVector(ez, o.dz || 0);
    this.obox(c, ex, ey, ez, L + (o.ext || 0), h, w, mat, o);
  }

  // ------------------------------------------------------------------ facade frame
  /** wall frame of one side of a block: origin corner, along-axis u, outward normal n, length */
  side(b, s) {
    const f = SIDES[s];
    const o = s === 'n' ? V(b.x0, 0, b.z0) : s === 's' ? V(b.x0, 0, b.z1) : s === 'w' ? V(b.x0, 0, b.z0) : V(b.x1, 0, b.z0);
    return { s, o, u: f.u, n: f.n, L: s === 'n' || s === 's' ? b.x1 - b.x0 : b.z1 - b.z0 };
  }
  /** box on a facade: a along the wall (centre), y bottom, out = gap from the wall */
  wbox(F, a, y, out, w, h, d, mat, o = {}) {
    const c = F.o.clone().addScaledVector(F.u, a).addScaledVector(F.n, out + d / 2);
    c.y = y + h / 2;
    if (o.tilt) {
      const ca = Math.cos(o.tilt), sa = Math.sin(o.tilt);
      const ex = F.u.clone().multiplyScalar(ca).addScaledVector(Y, sa), ey = F.u.clone().multiplyScalar(-sa).addScaledVector(Y, ca);
      this.obox(c, ex, ey, F.n, w, h, d, mat, o);
    } else this.obox(c, F.u, Y, F.n, w, h, d, mat, o);
  }
  /** world point on a facade */
  wpt(F, a, y, out = 0) { const p = F.o.clone().addScaledVector(F.u, a).addScaledVector(F.n, out); p.y = y; return p; }

  /** real door / window openings on each block's outer walls: block index -> side -> [{a, w, door}] */
  _openings() {
    const map = this.level.map, blocks = map.blocks || [];
    this.open = blocks.map(() => ({ n: [], s: [], w: [], e: [] }));
    const put = (list, door) => {
      for (const [x0, z0, x1, z1] of list || []) {
        blocks.forEach((b, bi) => {
          if (x0 < b.x0 || x1 >= b.x1 || z0 < b.z0 || z1 >= b.z1) return;
          let s = null;
          if (z0 === b.z0 && z1 === b.z0) s = 'n'; else if (z0 === b.z1 - 1 && z1 === b.z1 - 1) s = 's';
          else if (x0 === b.x0 && x1 === b.x0) s = 'w'; else if (x0 === b.x1 - 1 && x1 === b.x1 - 1) s = 'e';
          if (!s) return;
          const along = s === 'n' || s === 's' ? (x0 + x1 + 1) / 2 - b.x0 : (z0 + z1 + 1) / 2 - b.z0;
          const w = s === 'n' || s === 's' ? x1 - x0 + 1 : z1 - z0 + 1;
          this.open[bi][s].push({ a: along, w, door });
        });
      }
    };
    put(map.doors, true); put(map.windows, false);
  }

  // ------------------------------------------------------------------ elements
  /** decorative window. sill y, size w x h; look: glass | boarded | broken; shutters material or null */
  window(F, a, y, w, h, o = {}) {
    const M = this.M, trim = o.trim, d0 = 0.005;
    const look = o.look || 'glass';
    this.wbox(F, a, y, d0, w, h, 0.01, o.back || M.winBack.dark, { cast: false });
    if (look === 'glass') this.wbox(F, a, y + 0.02, 0.05, w - 0.06, h - 0.04, 0.004, M.winGlass, { cast: false });
    if (look !== 'boarded') {
      // double-hung sash: meeting rail and a centre muntin, sash frames
      this.wbox(F, a, y + h / 2 - 0.025, d0, w, 0.05, 0.06, trim, { cast: false });
      this.wbox(F, a, y, d0, 0.035, h, 0.045, trim, { cast: false });
      this.wbox(F, a, y + h * 0.75 - 0.015, d0, w, 0.03, 0.045, trim, { cast: false });
      this.wbox(F, a, y + h * 0.25 - 0.015, d0, w, 0.03, 0.045, trim, { cast: false });
    }
    // casing, head with a drip cap, sill
    for (const k of [-1, 1]) this.wbox(F, a + k * (w / 2 + 0.05), y - 0.02, 0, 0.1, h + 0.06, 0.07, trim, { cast: false });
    this.wbox(F, a, y + h + 0.03, 0, w + 0.3, 0.15, 0.08, trim);
    this.wbox(F, a, y + h + 0.17, 0, w + 0.38, 0.03, 0.11, trim, { cast: false });
    this.wbox(F, a, y - 0.07, 0, w + 0.32, 0.055, 0.12, trim);
    if (o.shutters) for (const k of [-1, 1]) {
      const sa = a + k * (w / 2 + 0.1 + 0.21);
      this.wbox(F, sa, y, 0.01, 0.42, h, 0.035, o.shutters);
      for (let i = 0; i < 3; i++) this.wbox(F, sa, y + 0.06 + i * (h - 0.16) / 2, 0.045, 0.36, 0.04, 0.01, o.shutters, { cast: false });
    }
    if (look === 'boarded') {
      const r = o.r || Math.random;
      for (let i = 0; i < 3; i++) this.wbox(F, a, y + h * (0.2 + i * 0.3) - 0.1, 0.075, w + 0.35, 0.2, 0.022, M.plywood, { tilt: (r() - 0.5) * 0.18 });
    } else if (look === 'broken') {
      const r = o.r || Math.random;
      // jagged remnants left in the sash
      for (let i = 0; i < 3; i++) this.wbox(F, a + (r() - 0.5) * w * 0.7, y + (i === 0 ? 0.03 : h - 0.2), 0.045, 0.12 + r() * 0.18, 0.16, 0.004, M.winGlass, { cast: false, tilt: (r() - 0.5) * 1.4 });
    }
  }

  /** casing around a real 2-cell opening (door or window) */
  frameOpening(F, op, trim, h0, h1) {
    const half = op.w / 2;
    for (const k of [-1, 1]) this.wbox(F, op.a + k * (half + 0.06), h0 - (op.door ? 0 : 0.02), 0, 0.12, h1 - h0 + (op.door ? 0 : 0.04), 0.06, trim, { cast: false });
    this.wbox(F, op.a, h1, 0, op.w + 0.36, 0.16, 0.07, trim);
    this.wbox(F, op.a, h1 + 0.15, 0, op.w + 0.44, 0.03, 0.1, trim, { cast: false });
    if (!op.door) this.wbox(F, op.a, h0 - 0.07, 0, op.w + 0.34, 0.06, 0.12, trim);
  }

  /** decorative front door: panelled leaf, casing, a step of the given height */
  door(F, a, y, mat, trim) {
    const M = this.M, w = 0.95, h = 2.1;
    this.wbox(F, a, y, 0, w, h, 0.04, mat);
    for (const [px, py, ph] of [[-0.2, 0.15, 0.7], [0.2, 0.15, 0.7], [-0.2, 1.05, 0.85], [0.2, 1.05, 0.85]]) this.wbox(F, a + px, y + py, 0.04, 0.3, ph, 0.015, mat, { cast: false });
    this.wbox(F, a + 0.36, y + 1.0, 0.04, 0.05, 0.05, 0.06, M.galvanized, { cast: false });
    for (const k of [-1, 1]) this.wbox(F, a + k * (w / 2 + 0.06), y, 0, 0.12, h + 0.05, 0.06, trim, { cast: false });
    this.wbox(F, a, y + h + 0.05, 0, w + 0.36, 0.16, 0.07, trim);
  }

  // ------------------------------------------------------------------ roofs
  /**
   * Gable or hip roof over a footprint [x0,z0]-[x1,z1] with the eave at height h.
   * ridge: 'x' | 'z' (the ridge's direction). Returns the ridge height.
   */
  roof(x0, z0, x1, z1, h, o) {
    const M = this.M, mat = o.mat, soffit = o.soffit, fascia = o.fascia;
    const p = o.pitch, tp = Math.tan(p), ov = o.over ?? 0.42, rk = o.rake ?? 0.3;
    // work in a frame where the ridge runs along +X: (a, b) = (along ridge, across)
    const alongX = o.ridge === 'x';
    const A0 = alongX ? x0 : z0, A1 = alongX ? x1 : z1, B0 = alongX ? z0 : x0, B1 = alongX ? z1 : x1;
    const P = (a, y, b) => (alongX ? V(a, y, b) : V(b, y, a));
    const half = (B1 - B0) / 2, Bc = (B0 + B1) / 2, yr = h + half * tp, ye = h - ov * tp;
    const across = alongX ? V(0, 0, 1) : V(1, 0, 0), alongV = alongX ? V(1, 0, 0) : V(0, 0, 1);
    const ccw = (pts) => {   // make the polygon face up
      const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0]));
      return n.y < 0 ? pts.reverse() : pts;
    };
    const centre = alongX ? V((A0 + A1) / 2, 0, Bc) : V(Bc, 0, (A0 + A1) / 2);
    const eaveFascia = (a, b) => {
      const out = new THREE.Vector3().subVectors(b, a).cross(Y).normalize();
      const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = 0;
      if (out.dot(mid.sub(centre)) < 0) out.negate();
      this.beam(a, b, out, 0.05, 0.2, fascia, { dy: -0.08, dz: 0, ext: 0.05 });
      // gutter just below and outside the fascia
      const g0 = a.clone().addScaledVector(out, 0.08).addScaledVector(Y, -0.1), g1 = b.clone().addScaledVector(out, 0.08).addScaledVector(Y, -0.1);
      this.beam(g0, g1, out, 0.12, 0.1, o.gutter || fascia, { cast: false, ext: 0.05 });
    };
    if (o.type === 'hip') {
      const ra0 = Math.min(A0 + half, (A0 + A1) / 2), ra1 = Math.max(A1 - half, (A0 + A1) / 2);
      const E = [P(A0 - ov, ye, B0 - ov), P(A1 + ov, ye, B0 - ov), P(A1 + ov, ye, B1 + ov), P(A0 - ov, ye, B1 + ov)];
      const yrr = h + (Math.min(half, (A1 - A0) / 2)) * tp;
      const R0 = P(ra0, yrr, Bc), R1 = P(ra1, yrr, Bc);
      this.slab(ccw([E[0], E[1], R1, R0]), mat, soffit);
      this.slab(ccw([E[2], E[3], R0, R1]), mat, soffit);
      this.slab(ccw([E[1], E[2], R1]), mat, soffit);
      this.slab(ccw([E[3], E[0], R0]), mat, soffit);
      for (let i = 0; i < 4; i++) eaveFascia(E[i], E[(i + 1) % 4]);
      // ridge and hip caps
      if (ra1 - ra0 > 0.05) this.beam(R0, R1, across, 0.26, 0.06, mat, { dy: 0.0 });
      for (const [e, r] of [[E[0], R0], [E[3], R0], [E[1], R1], [E[2], R1]]) this.beam(e, r, null, 0.22, 0.05, mat);
      return yrr;
    }
    // gable: two planes, triangular gable walls at the ends, rake boards
    const a0 = A0 - rk, a1 = A1 + rk;
    const L = [P(a0, ye, B0 - ov), P(a1, ye, B0 - ov), P(a1, yr, Bc), P(a0, yr, Bc)];
    const R = [P(a1, ye, B1 + ov), P(a0, ye, B1 + ov), P(a0, yr, Bc), P(a1, yr, Bc)];
    this.slab(ccw(L), mat, soffit);
    this.slab(ccw(R), mat, soffit);
    this.beam(P(a0, yr + 0.01, Bc), P(a1, yr + 0.01, Bc), across, 0.3, 0.07, mat);
    for (const ae of [A0, A1]) {
      const out = ae === A0 ? -1 : 1;
      const tri = [P(ae, h, B0), P(ae, h, B1), P(ae, yr, Bc)];
      const n = new THREE.Vector3().subVectors(tri[1], tri[0]).cross(new THREE.Vector3().subVectors(tri[2], tri[0]));
      const want = alongX ? V(out, 0, 0) : V(0, 0, out);
      this.poly(n.dot(want) < 0 ? tri.reverse() : tri, o.gableMat);
      // rake boards along both slopes at the overhang edge
      const ar = ae === A0 ? a0 : a1;
      for (const bb of [B0 - ov, B1 + ov]) this.beam(P(ar, ye, bb), P(ar, yr, Bc), alongV, 0.05, 0.22, fascia, { dy: -0.05, ext: 0.08 });
      // gable vent
      if (yr - h > 1.4 && o.vent) {
        const F = { o: P(ae, 0, Bc), u: across, n: want };
        this.wbox(F, 0, h + (yr - h) * 0.32, 0, 0.55, 0.42, 0.05, fascia);
        for (let i = 0; i < 4; i++) this.wbox(F, 0, h + (yr - h) * 0.32 + 0.06 + i * 0.09, 0.05, 0.45, 0.025, 0.02, soffit, { cast: false });
      }
    }
    eaveFascia(L[0], L[1]); eaveFascia(R[0], R[1]);
    return yr;
  }

  // ------------------------------------------------------------------ houses
  /**
   * style: { kind: 'house', front: 'n'|'s'|'e'|'w', roof: 'gable'|'hip', ridge?: 'x'|'z',
   *   pitch?, roofColor?, trim?, shutters?, door?, porch?: 'full'|'entry'|null,
   *   chimney?: 'end'|'ridge'|null, seed?, boarded?, broken? (fractions of the windows) }
   */
  house(bi) {
    const M = this.M, b = this.level.blocks[bi], st = b.style;
    const r = rng(st.seed ?? (b.x0 * 73 + b.z0 * 151));
    const trim = M.trim[st.trim || 'white'];
    const shut = st.shutters ? M.shutter[st.shutters] : null;
    const roofMat = M.roof[st.roofColor || 'gray'];
    const facade = M.facade[b.wall];
    const brick = /brick/.test(b.wall);
    const h = b.h, storeys = h > 4.4 ? 2 : 1;
    const op = this.open[bi];
    const enter = op.n.length + op.s.length + op.e.length + op.w.length > 0;
    const front = st.front, roofType = st.roof || 'gable';
    const longX = b.x1 - b.x0 >= b.z1 - b.z0;
    const ridge = roofType === 'hip' ? (longX ? 'x' : 'z') : st.ridge || ((front === 'n' || front === 's') ? 'x' : 'z');
    const gableSide = (s) => roofType !== 'hip' && ((ridge === 'x' && (s === 'w' || s === 'e')) || (ridge === 'z' && (s === 'n' || s === 's')));
    const backs = [M.winBack.dark, M.winBack.dark, M.winBack.curtain, M.winBack.blind, M.winBack.curtainRed, M.winBack.dark];
    const FOUND = 0.42, CORNER = 0.06;

    // ---- foundation band (split at door openings), water table, corner boards, frieze
    for (const s of ['n', 's', 'w', 'e']) {
      const F = this.side(b, s);
      const cuts = op[s].filter((q) => q.door).map((q) => [q.a - q.w / 2, q.a + q.w / 2]).sort((p, q) => p[0] - q[0]);
      let cur = 0;
      for (const [c0, c1] of [...cuts, [F.L, F.L]]) {
        if (c0 - cur > 0.05) {
          const e0 = cur === 0 ? CORNER : 0, e1 = c0 === F.L ? CORNER : 0;
          const a = (cur + c0) / 2 + (e1 - e0) / 2, w = c0 - cur + e0 + e1;
          this.wbox(F, a, 0, 0, w, FOUND, CORNER, M.foundation);
          if (!brick) this.wbox(F, a, FOUND, 0, w + 0.02, 0.08, 0.075, trim, { cast: false });
        }
        cur = c1;
      }
      if (!brick) for (const a of [0.02, F.L - 0.02]) this.wbox(F, a, FOUND, 0, 0.16, h - FOUND - 0.2, 0.05, trim, { cast: false });
      this.wbox(F, F.L / 2, h - 0.24, 0, F.L + 0.1, 0.24, 0.04, brick ? M.facade.block : trim, { cast: false });
    }

    // ---- roof
    const pitch = st.pitch ?? (roofType === 'hip' ? 0.42 : storeys === 2 ? 0.62 : 0.52);
    const yr = this.roof(b.x0, b.z0, b.x1, b.z1, h, { type: roofType, ridge, pitch, mat: roofMat, soffit: trim, fascia: trim, gutter: M.trim.white, gableMat: facade, vent: true });

    // ---- chimney: on a gable end clear of openings, else through the roof
    let endChim = null;
    if (st.chimney) {
      const brickM = r() < 0.5 ? M.facade.brick : M.facade.brickDark;
      const ends = ['n', 's', 'w', 'e'].filter((s) => gableSide(s) && s !== front && !op[s].some((q) => Math.abs(q.a - this.side(b, s).L / 2) < 2.2));
      if (st.chimney === 'end' && ends.length) {
        const s = ends[Math.floor(r() * ends.length)], F = this.side(b, s), a = F.L / 2;
        endChim = s;
        this.wbox(F, a, 0, 0, 1.5, h - 0.7, 0.72, brickM);
        // shoulders stepping in to the stack
        this.wbox(F, a, h - 0.7, 0, 1.5, 0.08, 0.76, M.facade.block, { cast: false });
        this.wbox(F, a, h - 0.62, 0, 0.82, yr - h + 1.55, 0.6, brickM);
        this.wbox(F, a, yr + 0.93, -0.04, 0.94, 0.1, 0.68, M.facade.block);
        this.wbox(F, a - 0.15, yr + 1.03, 0.2, 0.2, 0.22, 0.2, M.facade.brickDark, { cast: false });
        const c0 = this.wpt(F, a - 0.75, 0, 0), c1 = this.wpt(F, a + 0.75, 0, 0.74);
        this.level.addBox(V(Math.min(c0.x, c1.x), 0, Math.min(c0.z, c1.z)), V(Math.max(c0.x, c1.x), h, Math.max(c0.z, c1.z)), { kind: 'concrete' });
      } else {
        // through the roof on the ridge line, off centre
        const off = (r() < 0.5 ? -1 : 1) * 0.25;
        const cx = ridge === 'x' ? b.x0 + (b.x1 - b.x0) * (0.5 + off) : (b.x0 + b.x1) / 2 + 0.45;
        const cz = ridge === 'z' ? b.z0 + (b.z1 - b.z0) * (0.5 + off) : (b.z0 + b.z1) / 2 + 0.45;
        this.kit.box(cx, h, cz, 0.82, yr - h + 0.95, 0.64, brickM, { col: false });
        this.kit.box(cx, yr + 0.95, cz, 0.94, 0.1, 0.76, M.facade.block, { col: false });
      }
    }

    // ---- facades
    const look = () => { const q = r(), bo = st.boarded ?? 0.15, br = st.broken ?? 0.12; return q < bo ? 'boarded' : q < bo + br ? 'broken' : 'glass'; };
    const backSide = { n: 's', s: 'n', e: 'w', w: 'e' }[front];
    const upperY = (wh) => h - 0.24 - 0.28 - wh;
    for (const s of ['n', 's', 'w', 'e']) {
      const F = this.side(b, s), ops = op[s];
      const isFront = s === front;
      for (const q of ops) this.frameOpening(F, q, trim, q.door ? 0 : 1.0, q.door ? 2.6 : 2.2);
      // the front door of a solid house: on the porch, or a concrete stoop
      let doorA = null;
      if (isFront) {
        const d = ops.find((q) => q.door);
        doorA = d ? d.a : (st.doorAt ?? F.L / 2);
        if (!d) {
          const dm = M.shutter[st.door || st.shutters || 'black'] || M.trim.brown;
          this.door(F, doorA, st.porch ? 0.3 : 0.3, dm, trim);
          if (!st.porch) {
            this.wbox(F, doorA, 0, 0, 1.7, 0.3, 1.0, M.sidewalk, { tile: 1.5 });
            this.wbox(F, doorA, 0, 1.0, 1.7, 0.15, 0.36, M.sidewalk, { tile: 1.5 });
            const p0 = this.wpt(F, doorA - 0.85, 0, 0), p1 = this.wpt(F, doorA + 0.85, 0, 1.36);
            this.level.addBox(V(Math.min(p0.x, p1.x), 0, Math.min(p0.z, p1.z)), V(Math.max(p0.x, p1.x), 0.3, Math.max(p0.z, p1.z)), { kind: 'concrete', ground: true });
          }
        }
      }
      const spacing = isFront ? 2.5 : 3.1;
      const n = Math.max(1, Math.floor((F.L - 0.6) / spacing));
      for (let fl = 0; fl < storeys; fl++) {
        if (fl === 0 && enter) continue;
        const wh = fl === 0 ? 1.35 : 1.2, y = fl === 0 ? 1.0 : upperY(wh);
        for (let i = 0; i < n; i++) {
          const a = F.L * (i + 0.5) / n;
          if (fl === 0 && doorA != null && Math.abs(a - doorA) < 1.35) continue;
          if (ops.some((q) => Math.abs(q.a - a) < q.w / 2 + 0.85)) continue;
          if (s === endChim && Math.abs(a - F.L / 2) < 1.5) continue;
          if (!isFront && r() < 0.18) continue;
          this.window(F, a, y, 0.92, wh, { trim, shutters: isFront ? shut : null, back: backs[Math.floor(r() * backs.length)], look: look(), r });
        }
      }
      // gable windows in a tall gable (attic room)
      if (gableSide(s) && yr - h > 2.2 && s !== endChim) this.window(F, F.L / 2, h + 0.35, 0.8, 1.0, { trim, back: M.winBack.dark, look: look(), r });
      // downspouts on the eave sides
      if (!gableSide(s) && (isFront || s === backSide)) for (const a of [0.14, F.L - 0.14]) {
        this.wbox(F, a, 0.2, 0.02, 0.07, h - 0.45, 0.07, M.trim.white, { cast: false });
        this.wbox(F, a, h - 0.32, 0.02, 0.07, 0.07, 0.5, M.trim.white, { cast: false });
        this.wbox(F, a, 0.04, 0.02, 0.09, 0.1, 0.38, M.trim.white, { cast: false });
      }
      if (isFront && st.porch) {
        const pw = st.porch === 'full' ? F.L - 0.6 : Math.min(4.4, F.L - 1);
        const pa = st.porch === 'full' ? F.L / 2 : Math.max(pw / 2 + 0.3, Math.min(F.L - pw / 2 - 0.3, doorA));
        // under an eave on a one-storey front the porch roof tucks below the main soffit
        const y0 = storeys === 2 ? 3.25 : gableSide(s) ? Math.min(3.25, h - 0.05) : h - 0.5;
        this.porch(F, pw, pa, y0, trim, roofMat);
      }
    }
  }

  /** front porch: deck, step, posts, railings, shed roof from y0 at the wall */
  porch(F, pw, pa, y0, trim, roofMat) {
    const M = this.M, D = 2.2, dh = 0.3;
    this.wbox(F, pa, 0, 0, pw, dh, D, M.wood, { tile: 1.2 });
    for (const k of [-1, 1]) this.wbox(F, pa + k * (pw / 2 - 0.01), 0, 0, 0.04, dh + 0.01, D + 0.02, trim, { cast: false });
    this.wbox(F, pa, 0, D - 0.01, pw + 0.04, dh + 0.01, 0.04, trim, { cast: false });
    this.wbox(F, pa, 0, D, 1.6, 0.15, 0.4, M.sidewalk, { tile: 1.5 });
    const box = (a0, a1, y1, out0, out1, ground) => {
      const p0 = this.wpt(F, a0, 0, out0), p1 = this.wpt(F, a1, 0, out1);
      this.level.addBox(V(Math.min(p0.x, p1.x), 0, Math.min(p0.z, p1.z)), V(Math.max(p0.x, p1.x), y1, Math.max(p0.z, p1.z)), { kind: 'wood', ground });
    };
    box(pa - pw / 2, pa + pw / 2, dh, 0, D, true);
    box(pa - 0.8, pa + 0.8, 0.15, D, D + 0.4, true);
    const y1 = y0 - 0.3, top = y1 - 0.02;
    const posts = pw > 5 ? [-pw / 2 + 0.12, -1.0, 1.0, pw / 2 - 0.12] : [-pw / 2 + 0.12, pw / 2 - 0.12];
    for (const pp of posts) {
      this.wbox(F, pa + pp, dh, D - 0.3, 0.15, top - dh - 0.2, 0.15, trim);
      this.wbox(F, pa + pp, dh, D - 0.32, 0.21, 0.14, 0.19, trim, { cast: false });
      box(pa + pp - 0.08, pa + pp + 0.08, top, D - 0.3, D - 0.15, false);
    }
    this.wbox(F, pa, top - 0.22, D - 0.33, pw, 0.22, 0.18, trim);
    // railings between the posts, open in the middle for the steps
    const segs = [];
    for (let i = 0; i < posts.length - 1; i++) {
      let a0 = posts[i] + 0.08, a1 = posts[i + 1] - 0.08;
      if (a0 < -0.8 && a1 > 0.8) { segs.push([a0, -0.8]); segs.push([0.8, a1]); } else if (a1 <= -0.8 || a0 >= 0.8) segs.push([a0, a1]);
    }
    const rail = (a0, a1, out, along) => {   // along: rail runs along the wall (front) or out from it (ends)
      const L = a1 - a0;
      if (L < 0.3) return;
      if (along) {
        const am = pa + (a0 + a1) / 2;
        this.wbox(F, am, dh + 0.86, out - 0.06, L, 0.06, 0.12, trim);
        this.wbox(F, am, dh + 0.08, out - 0.04, L, 0.05, 0.08, trim, { cast: false });
        for (let t = 0.1; t < L - 0.05; t += 0.14) this.wbox(F, pa + a0 + t, dh + 0.13, out - 0.02, 0.04, 0.73, 0.04, trim);
        box(pa + a0, pa + a1, dh + 0.92, out - 0.08, out + 0.04, false);
      }
    };
    for (const [a0, a1] of segs) rail(a0, a1, D - 0.2, true);
    for (const k of [-1, 1]) {
      const a = pa + k * (pw / 2 - 0.1);
      this.wbox(F, a, dh + 0.86, 0.12, 0.12, 0.06, D - 0.42, trim);
      this.wbox(F, a, dh + 0.08, 0.12, 0.08, 0.05, D - 0.42, trim, { cast: false });
      for (let t = 0.22; t < D - 0.32; t += 0.14) this.wbox(F, a, dh + 0.13, t, 0.04, 0.73, 0.04, trim);
      box(a - 0.06, a + 0.06, dh + 0.92, 0.1, D - 0.3, false);
    }
    // shed roof
    const q = (a, y, out) => this.wpt(F, a, y, out);
    const pts = [q(pa - pw / 2 - 0.15, y0, 0), q(pa + pw / 2 + 0.15, y0, 0), q(pa + pw / 2 + 0.15, y1, D + 0.15), q(pa - pw / 2 - 0.15, y1, D + 0.15)];
    const nrm = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0]));
    this.slab(nrm.y < 0 ? pts.reverse() : pts, roofMat, trim, 0.08);
    this.wbox(F, pa, y1 - 0.2, D + 0.13, pw + 0.34, 0.2, 0.04, trim);
    // porch light by the door (dead: the grid is down)
    this.wbox(F, pa + Math.min(1.5, pw / 2 - 0.5), 1.95, 0.0, 0.16, 0.26, 0.12, M.darkSteel, { cast: false });
  }

  // ------------------------------------------------------------------ shops and civic buildings
  /**
   * style: { kind: 'shop', front, sign?, signBg?, signFg?, awning?: colour key, kick?: colour key,
   *   storefront?: true | false (punched windows instead), bays?: [along...] (roll-up garage doors),
   *   upper?: windows per upper floor, trim?, ghost?: painted ad text on a side wall, rooftop?: n }
   */
  shop(bi) {
    const M = this.M, b = this.level.blocks[bi], st = b.style;
    const r = rng(st.seed ?? (b.x0 * 91 + b.z0 * 37));
    const facade = M.facade[b.wall], brick = /brick/.test(b.wall);
    const trim = M.trim[st.trim || (brick ? 'cream' : 'white')];
    const h = b.h, F = this.side(b, st.front), L = F.L, ops = this.open[bi][st.front];
    const SF = 3.0;                                   // storefront head height
    const rot = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 }[st.front];
    const plate = (a, y, out, text, o) => {           // sign plane on the facade
      const p = this.wpt(F, a, y, out);
      this.kit.sign(p.x, p.y, p.z, rot, text, o);
    };

    // ---- ground floor
    if (st.bays) {
      // service bays: roll-up doors with panel ribs, a small office window
      for (const a of st.bays) {
        this.wbox(F, a, 0, 0, 3.2, 3.3, 0.04, M.frameAlu);
        for (let y = 0.2; y < 3.25; y += 0.32) this.wbox(F, a, y, 0.04, 3.0, 0.04, 0.012, M.frameAlu, { cast: false });
        for (const k of [-1, 1]) this.wbox(F, a + k * 1.66, 0, 0, 0.14, 3.45, 0.08, M.kick.dark);
        this.wbox(F, a, 3.3, 0, 3.46, 0.16, 0.08, M.kick.dark);
      }
    } else if (st.storefront !== false) {
      // bays of 2 m: real window = smashed display window, real door = doorway, wall = fixed glass
      const kick = M.kick[st.kick || 'dark'];
      const bays = [];
      const n = Math.max(1, Math.round((L - 0.8) / 2.2));
      const bw = (L - 0.8) / n;
      for (let i = 0; i < n; i++) bays.push(0.4 + bw * (i + 0.5));
      const doorFake = ops.some((q) => q.door) ? null : (st.doorAt ?? bays[Math.floor(n / 2)]);
      const taken = (a) => ops.find((q) => Math.abs(q.a - a) < q.w / 2 + 0.2);
      // real openings first
      for (const q of ops) {
        if (q.door) {
          this.wbox(F, q.a, 2.6, 0.0, q.w + 0.1, SF - 2.6, 0.01, M.winBack.dark, { cast: false });
          this.wbox(F, q.a, 2.62, 0.04, q.w, SF - 2.64, 0.004, M.winGlass, { cast: false });
        } else {
          this.wbox(F, q.a, 0.0, 0, q.w + 0.06, 1.0, 0.05, kick);                       // kickplate under the sill
          this.wbox(F, q.a, 2.2, 0.0, q.w + 0.06, SF - 2.2, 0.01, M.winBack.dark, { cast: false });   // transom
          this.wbox(F, q.a, 2.22, 0.04, q.w, SF - 2.24, 0.004, M.winGlass, { cast: false });
          for (let i = 0; i < 4; i++) this.wbox(F, q.a + (r() - 0.5) * q.w * 0.9, i < 2 ? 1.02 : 2.02, 0.03, 0.1 + r() * 0.25, 0.16, 0.004, M.winGlass, { cast: false, tilt: (r() - 0.5) * 1.6 });
        }
        for (const k of [-1, 1]) this.wbox(F, q.a + k * (q.w / 2 + 0.04), 0, 0, 0.08, SF, 0.08, M.frameAlu);
        this.wbox(F, q.a, 2.18, 0, q.w, 0.05, 0.07, M.frameAlu, { cast: false });
      }
      for (const a of bays) {
        if (taken(a)) continue;
        if (doorFake != null && Math.abs(a - doorFake) < bw / 2) {
          // glazed shop door with a push bar, transom over it
          this.wbox(F, a, 0, 0.0, 1.0, 2.25, 0.01, M.winBack.dark, { cast: false });
          this.wbox(F, a, 0.05, 0.04, 0.9, 2.15, 0.004, M.winGlass, { cast: false });
          this.wbox(F, a, 0, 0.0, 1.0, 0.2, 0.05, M.frameAlu);
          this.wbox(F, a, 1.0, 0.05, 0.75, 0.05, 0.05, M.frameAlu, { cast: false });
          for (const k of [-1, 1]) this.wbox(F, a + k * 0.52, 0, 0, 0.07, 2.3, 0.07, M.frameAlu);
          this.wbox(F, a, 2.25, 0, 1.1, 0.06, 0.07, M.frameAlu);
          if (bw > 1.3) for (const k of [-1, 1]) this.wbox(F, a + k * (bw / 4 + 0.29), 0.5, 0.0, bw / 2 - 0.58, 2.4, 0.01, M.winBack.dark, { cast: false });
          continue;
        }
        const look = r();
        this.wbox(F, a, 0, 0, bw, 0.5, 0.06, kick);
        this.wbox(F, a, 0.5, 0.0, bw, SF - 0.5, 0.01, look < 0.2 ? M.plywood : look < 0.35 ? M.winBack.blind : M.winBack.dark, { cast: false });
        if (look >= 0.2 && look < 0.75) this.wbox(F, a, 0.52, 0.04, bw - 0.04, SF - 0.54, 0.004, M.winGlass, { cast: false });
        else if (look >= 0.75) for (let i = 0; i < 3; i++) this.wbox(F, a + (r() - 0.5) * bw * 0.8, i ? 2.7 : 0.52, 0.03, 0.12 + r() * 0.3, 0.2, 0.004, M.winGlass, { cast: false, tilt: (r() - 0.5) * 1.6 });
        if (look < 0.2) for (let i = 0; i < 3; i++) this.wbox(F, a, 0.8 + i * 0.7, 0.03, bw + 0.1, 0.25, 0.025, M.plywood, { tilt: (r() - 0.5) * 0.12 });
        this.wbox(F, a, 2.2, 0, bw, 0.05, 0.07, M.frameAlu, { cast: false });
      }
      // mullions between bays and at the ends
      for (let i = 0; i <= n; i++) { const a = 0.4 + bw * i; if (!taken(a)) this.wbox(F, a, 0.5, 0, 0.07, SF - 0.5, 0.08, M.frameAlu); }
      this.wbox(F, L / 2, SF - 0.06, 0, L - 0.6, 0.08, 0.1, M.frameAlu);
    } else {
      // punched windows (offices, civic buildings)
      const n = Math.max(1, Math.floor((L - 1) / 2.6));
      const doorFake = ops.some((q) => q.door) ? null : (st.doorAt ?? L / 2);
      for (const q of ops) this.frameOpening(F, q, trim, q.door ? 0 : 1.0, q.door ? 2.6 : 2.2);
      if (doorFake != null) this.door(F, doorFake, 0.15, M.kick.dark, trim);
      for (let i = 0; i < n; i++) {
        const a = L * (i + 0.5) / n;
        if (doorFake != null && Math.abs(a - doorFake) < 1.4) continue;
        if (ops.some((q) => Math.abs(q.a - a) < q.w / 2 + 0.8)) continue;
        if (ops.length) continue;   // enterable: the ground floor shows only its real windows
        this.window(F, a, 0.95, 1.1, 1.6, { trim, back: r() < 0.3 ? M.winBack.blind : M.winBack.dark, look: r() < 0.2 ? 'boarded' : 'glass', r });
      }
    }

    // ---- sign band, awning
    if (st.sign) {
      const bandH = 0.8, y = SF + 0.08;
      if (!st.signOnWall) this.wbox(F, L / 2, SF, 0, L - 0.2, bandH + 0.16, 0.12, M.kick[st.band || 'dark']);
      // the plane keeps the canvas aspect (160 px per 0.62 m) so the lettering never stretches
      const ph = bandH * 0.78, pw = Math.min(L - 1.2, Math.max(3.0, st.sign.length * 0.34));
      plate(L / 2, y + bandH / 2, st.signOnWall ? 0.03 : 0.13, st.sign, { bg: st.signBg || '#d8d2bf', fg: st.signFg || '#1d1b18', w: Math.min(2048, Math.round(160 * pw / ph)), h: 160, size: 92, pw, ph });
    }
    if (st.awning) {
      const am = M.awning[st.awning], depth = 1.35, y0 = SF - 0.02, y1 = SF - 0.5;
      const aw = Math.min(L - 0.6, st.awningW ?? L - 0.6), aa = st.awningAt ?? L / 2;
      const p = (a, y, out) => this.wpt(F, a, y, out);
      const pts = [p(aa - aw / 2, y0, 0.02), p(aa + aw / 2, y0, 0.02), p(aa + aw / 2, y1, depth), p(aa - aw / 2, y1, depth)];
      const nrm = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0]));
      this.poly(nrm.y < 0 ? pts.reverse() : pts, am);
      this.wbox(F, aa, y1 - 0.28, depth - 0.01, aw, 0.3, 0.012, am);          // valance
      for (const k of [-1, 1]) this.beam(p(aa + k * aw / 2, y0, 0.02), p(aa + k * aw / 2, y1, depth), null, 0.025, 0.025, M.frameAlu, { cast: false });
    }

    // ---- upper floors
    const floors = Math.floor((h - SF - 1.0) / 3.0);
    const nu = st.upper ?? Math.max(1, Math.floor((L - 1) / 2.4));
    for (let fl = 0; fl < floors; fl++) {
      const y = SF + 1.25 + fl * 3.0;
      if (y + 1.7 > h - 0.7) break;
      for (let i = 0; i < nu; i++) {
        const a = L * (i + 0.5) / nu;
        const q = r();
        this.window(F, a, y, 1.05, 1.7, { trim, back: q < 0.25 ? M.winBack.blind : q < 0.4 ? M.winBack.curtain : M.winBack.dark, look: q > 0.85 ? 'broken' : q > 0.78 ? 'boarded' : 'glass', r });
      }
    }

    // ---- cornice, parapet with coping (all sides), rooftop units
    this.wbox(F, L / 2, h - 0.5, 0, L + 0.1, 0.18, 0.22, brick ? trim : M.kick.dark);
    this.wbox(F, L / 2, h - 0.32, 0, L + 0.2, 0.1, 0.32, brick ? trim : M.kick.dark);
    this.wbox(F, L / 2, h, -0.3, L, 0.75, 0.3, facade);
    this.wbox(F, L / 2, h + 0.75, -0.34, L + 0.06, 0.1, 0.42, M.foundation);
    for (const s of ['n', 's', 'w', 'e']) {
      if (s === st.front) continue;
      const S = this.side(b, s);
      this.wbox(S, S.L / 2, h, -0.25, S.L, 0.3, 0.25, facade);
      this.wbox(S, S.L / 2, h + 0.3, -0.28, S.L, 0.08, 0.33, M.foundation, { cast: false });
    }
    for (let i = 0; i < (st.rooftop ?? 1 + Math.floor(r() * 2)); i++) {
      const x = b.x0 + 2 + r() * (b.x1 - b.x0 - 4), z = b.z0 + 2 + r() * (b.z1 - b.z0 - 4);
      this.kit.box(x, h, z, 1.5, 1.0, 1.1, M.galvanized, { col: false });
      this.kit.cyl(x, h + 1.0, z, 0.38, 0.06, M.darkSteel, { col: false, seg: 14 });
      this.kit.box(x + 0.9, h, z, 0.3, 0.35, 0.3, M.darkSteel, { col: false });
    }
    // painted advert on a side wall (faded)
    if (st.ghost) {
      const s = st.ghost.side, S = this.side(b, s);
      const rs = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 }[s];
      const p = this.wpt(S, S.L / 2, h - 2.2, 0.02);
      this.kit.sign(p.x, p.y, p.z, rs, st.ghost.text, { bg: '#5c3b2c', fg: '#cfc6a8', w: 1024, h: 384, size: 110, pw: Math.min(S.L - 2, 7), ph: 2.4 });
    }
  }

  // ------------------------------------------------------------------ church
  /** style: { kind: 'church', front, pitch?, roofColor? } — front gable, buttresses, lancet heads, rose window */
  church(bi) {
    const M = this.M, b = this.level.blocks[bi], st = b.style, h = b.h;
    const facade = M.facade[b.wall], stone = M.foundation, roofMat = M.roof[st.roofColor || 'black'];
    const ridge = st.front === 'w' || st.front === 'e' ? 'x' : 'z';
    const yr = this.roof(b.x0, b.z0, b.x1, b.z1, h, { type: 'gable', ridge, pitch: st.pitch ?? 0.85, mat: roofMat, soffit: M.trim.dark, fascia: M.trim.dark, gutter: M.trim.dark, gableMat: facade, over: 0.35, rake: 0.25 });
    for (const s of ['n', 's', 'w', 'e']) {
      const F = this.side(b, s), ops = this.open[bi][s];
      this.wbox(F, F.L / 2, 0, 0, F.L + 0.12, 0.6, 0.06, stone);
      this.wbox(F, F.L / 2, h - 0.3, 0, F.L + 0.1, 0.3, 0.1, stone, { cast: false });
      const gable = (ridge === 'x' && (s === 'w' || s === 'e')) || (ridge === 'z' && (s === 'n' || s === 's'));
      if (!gable) {
        // buttresses between the bays, stepped back near the top
        const n = Math.max(2, Math.round(F.L / 4));
        for (let i = 0; i <= n; i++) {
          const a = Math.min(F.L - 0.35, Math.max(0.35, F.L * i / n));
          if (ops.some((q) => Math.abs(q.a - a) < q.w / 2 + 0.4)) continue;
          this.wbox(F, a, 0, 0, 0.7, h * 0.55, 0.75, facade);
          this.wbox(F, a, h * 0.55, 0, 0.6, h * 0.3, 0.45, facade);
          this.wbox(F, a, h * 0.55 - 0.08, 0, 0.74, 0.1, 0.8, stone, { cast: false });
          this.wbox(F, a, h * 0.85 - 0.08, 0, 0.64, 0.1, 0.5, stone, { cast: false });
        }
      }
      // lancet heads over the real openings: tall stone surround with a pointed top
      for (const q of ops) {
        if (q.door) {
          this.frameOpening(F, q, stone, 0, 2.6);
          const p0 = this.wpt(F, q.a - q.w / 2 - 0.2, 2.95, 0.07), p1 = this.wpt(F, q.a + q.w / 2 + 0.2, 2.95, 0.07), p2 = this.wpt(F, q.a, 4.0, 0.07);
          this._tri(p0, p1, p2, F.n, stone);
          continue;
        }
        this.wbox(F, q.a, 0.9, 0, q.w + 0.3, 0.1, 0.14, stone);
        for (const k of [-1, 1]) this.wbox(F, q.a + k * (q.w / 2 + 0.08), 1.0, 0, 0.16, h - 2.4, 0.08, stone, { cast: false });
        // the opening is 1.0-2.2 m: tall dark leaded glass fills the rest of the lancet
        this.wbox(F, q.a, 2.2, 0.0, q.w, h - 3.7, 0.01, M.winBack.dark, { cast: false });
        this.wbox(F, q.a, 2.2, 0.035, q.w - 0.05, h - 3.72, 0.004, M.winGlass, { cast: false });
        for (let y = 2.6; y < h - 1.6; y += 0.45) this.wbox(F, q.a, y, 0.01, q.w, 0.025, 0.03, M.darkSteel, { cast: false });
        this.wbox(F, q.a, 2.2, 0.01, 0.03, h - 3.7, 0.03, M.darkSteel, { cast: false });
        const top = h - 1.5;
        this._tri(this.wpt(F, q.a - q.w / 2 - 0.16, top, 0.045), this.wpt(F, q.a + q.w / 2 + 0.16, top, 0.045), this.wpt(F, q.a, top + 1.05, 0.045), F.n, stone);
        this._tri(this.wpt(F, q.a - q.w / 2, top, 0.05), this.wpt(F, q.a + q.w / 2, top, 0.05), this.wpt(F, q.a, top + 0.85, 0.05), F.n, M.winBack.dark);
      }
      // rose window high on the entrance gable
      if (s === st.front) {
        const c = this.wpt(F, F.L / 2, h + (yr - h) * 0.28, 0.02);
        const g = this._disc || (this._disc = new THREE.CylinderGeometry(1, 1, 1, 32));
        const q = new THREE.Quaternion().setFromUnitVectors(Y, F.n);
        _m.compose(c, q, new THREE.Vector3(1.35, 0.12, 1.35)); this.gb.add(g, _m, stone, 1, { cast: false });
        _m.compose(c.clone().addScaledVector(F.n, 0.04), q, new THREE.Vector3(1.1, 0.06, 1.1)); this.gb.add(g, _m, M.winBack.dark, 1, { cast: false });
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2;
          const d = F.u.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a));
          this.beam(c.clone().addScaledVector(F.n, 0.09), c.clone().addScaledVector(F.n, 0.09).addScaledVector(d, 1.1), F.n, 0.04, 0.05, stone, { cast: false });
        }
      }
    }
  }
  _tri(a, b, c, want, mat) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    this.poly(n.dot(want) < 0 ? [a, c, b] : [a, b, c], mat, { cast: false });
  }

  // ------------------------------------------------------------------ checkpoint structures
  /** style: { kind: 'tent', front, cross? } — canvas tent: low walls, pitched canvas roof, door flap */
  tent(bi) {
    const M = this.M, b = this.level.blocks[bi], st = b.style, h = b.h;
    const canvas = M.facade[b.wall];
    const ridge = st.front === 'n' || st.front === 's' ? 'z' : 'x';
    const yr = this.roof(b.x0, b.z0, b.x1, b.z1, h, { type: 'gable', ridge, pitch: 0.55, mat: canvas, soffit: canvas, fascia: canvas, gutter: canvas, gableMat: canvas, over: 0.25, rake: 0.1 });
    const F = this.side(b, st.front);
    this.wbox(F, F.L / 2, 0, 0.01, 1.4, 2.1, 0.02, M.winBack.dark, { cast: false });
    this.wbox(F, F.L / 2 - 0.95, 0.1, 0.03, 0.5, 2.0, 0.02, canvas, { tilt: 0.12 });
    // guy ropes and stakes along the eaves
    for (const s of ['n', 's', 'w', 'e']) {
      const S = this.side(b, s);
      if ((ridge === 'z' && (s === 'n' || s === 's')) || (ridge === 'x' && (s === 'w' || s === 'e'))) continue;
      for (let a = 0.8; a < S.L; a += 2.2) {
        const top = this.wpt(S, a, h - 0.05, 0.25), foot = this.wpt(S, a, 0.05, 1.5);
        this.kit.tube(top, foot, 0.006, M.burlap, { seg: 3, cast: false });
        this.kit.box(foot.x, 0, foot.z, 0.04, 0.12, 0.04, M.darkSteel, { col: false, cast: false });
      }
    }
    if (st.cross) for (const s of [st.front, { n: 's', s: 'n', e: 'w', w: 'e' }[st.front]]) {
      const S = this.side(b, s);
      const c = this.wpt(S, S.L / 2, h + (yr - h) * 0.4, 0.012);
      const rot = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 }[s];
      this.kit.sign(c.x, c.y, c.z, rot, '+', { bg: '#d8d6cc', fg: '#a3140f', w: 256, h: 256, size: 300, pw: 1.3, ph: 1.3 });
    }
    void yr;
  }

  /** style: { kind: 'cabin', front, sign? } — corrugated site cabin: windows, door, AC unit, mast */
  cabin(bi) {
    const M = this.M, b = this.level.blocks[bi], st = b.style, h = b.h;
    const F = this.side(b, st.front), trim = M.trim.dark;
    this.kit.box((b.x0 + b.x1) / 2, h, (b.z0 + b.z1) / 2, b.x1 - b.x0 + 0.3, 0.12, b.z1 - b.z0 + 0.3, M.galvanized, { col: false });
    for (const s of ['n', 's', 'w', 'e']) {
      const S = this.side(b, s);
      this.wbox(S, S.L / 2, 0, 0, S.L + 0.1, 0.3, 0.08, M.darkSteel, { cast: false });
      for (const a of [0.06, S.L - 0.06]) this.wbox(S, a, 0, 0, 0.12, h, 0.12, M.darkSteel, { cast: false });
    }
    this.door(F, F.L * 0.25, 0.3, M.darkSteel, trim);
    this.wbox(F, F.L * 0.25, 0, 0, 1.5, 0.3, 1.0, M.galvanized);
    for (const a of [F.L * 0.55, F.L * 0.8]) this.window(F, a, 1.1, 1.1, 0.9, { trim, back: M.winBack.blind, look: 'glass' });
    if (st.sign) { const p = this.wpt(F, F.L * 0.65, h - 0.45, 0.02); this.kit.sign(p.x, p.y, p.z, { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 }[st.front], st.sign, { bg: '#3c4230', fg: '#e4e0cc', pw: 2.6, ph: 0.42, w: 768, h: 124, size: 76 }); }
    const B = this.side(b, { n: 's', s: 'n', e: 'w', w: 'e' }[st.front]);
    this.wbox(B, B.L * 0.3, 1.0, 0, 0.9, 0.7, 0.6, M.galvanized);
    const mp = this.wpt(B, B.L * 0.85, h, -0.3);
    this.kit.tube(mp, mp.clone().add(V(0, 5.5, 0)), 0.03, M.galvanized, { seg: 6 });
    for (let i = 0; i < 3; i++) this.kit.tube(mp.clone().add(V(0, 2 + i * 1.4, 0)), mp.clone().add(V(0.6, 2 + i * 1.4, 0)), 0.01, M.galvanized, { seg: 3, cast: false });
  }

  /** style: { kind: 'watchtower', front } — HESCO base, steel legs, a sandbagged cabin with a ladder */
  watchtower(bi) {
    const M = this.M, b = this.level.blocks[bi], st = b.style, h = b.h;
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0 + 0.6, d = b.z1 - b.z0 + 0.6;
    const y0 = h + 2.4;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.kit.box(cx + sx * (w / 2 - 0.1), h, cz + sz * (d / 2 - 0.1), 0.14, 2.4, 0.14, M.galvanized, { col: false });
    this.kit.box(cx, y0, cz, w + 0.2, 0.15, d + 0.2, M.galvanized, { col: false });
    // sandbagged parapet with a gap at the front, roof on posts
    this.sandbagRing(cx, y0 + 0.15, cz, w, d, st.front);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.kit.box(cx + sx * (w / 2), y0 + 0.15, cz + sz * (d / 2), 0.1, 2.1, 0.1, M.woodDark, { col: false });
    this.kit.box(cx, y0 + 2.25, cz, w + 0.7, 0.1, d + 0.7, M.corrugated.green, { col: false, rot: { x: 0.06, y: 0, z: 0 } });
    // ladder down the back
    const F = this.side(b, { n: 's', s: 'n', e: 'w', w: 'e' }[st.front]);
    for (const k of [-0.25, 0.25]) this.kit.tube(this.wpt(F, F.L / 2 + k, 0, 0.35), this.wpt(F, F.L / 2 + k, y0 + 0.9, 0.35), 0.025, M.galvanized, { seg: 5 });
    for (let y = 0.3; y < y0 + 0.8; y += 0.3) this.kit.tube(this.wpt(F, F.L / 2 - 0.25, y, 0.35), this.wpt(F, F.L / 2 + 0.25, y, 0.35), 0.015, M.galvanized, { seg: 4, cast: false });
  }
  sandbagRing(cx, y, cz, w, d, gapSide) {
    const M = this.M;
    const bag = this._bag || (this._bag = new (RBox())(0.58, 0.16, 0.34, 2, 0.06));
    const lay = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.6)), yaw = Math.atan2(-(z1 - z0), x1 - x0);
      for (let l = 0; l < 4; l++) for (let i = 0; i < n; i++) {
        const t = (i + 0.5 + (l % 2) * 0.5) / n; if (t > 1) continue;
        _m.compose(V(x0 + (x1 - x0) * t, y + 0.08 + l * 0.15, z0 + (z1 - z0) * t), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + (Math.sin(i * 7.1 + l) * 0.08), 0)), V(1, 1, 1));
        this.gb.add(bag, _m, M.sandbag, 0.8, { cast: true });
      }
    };
    const hw = w / 2, hd = d / 2;
    if (gapSide !== 'n') lay(cx - hw, cz - hd, cx + hw, cz - hd); else { lay(cx - hw, cz - hd, cx - 0.5, cz - hd); lay(cx + 0.5, cz - hd, cx + hw, cz - hd); }
    if (gapSide !== 's') lay(cx - hw, cz + hd, cx + hw, cz + hd); else { lay(cx - hw, cz + hd, cx - 0.5, cz + hd); lay(cx + 0.5, cz + hd, cx + hw, cz + hd); }
    lay(cx - hw, cz - hd, cx - hw, cz + hd); lay(cx + hw, cz - hd, cx + hw, cz + hd);
  }

  /** dress every block that has a style */
  build() {
    this.level.blocks.forEach((b, bi) => {
      if (!b.style) return;
      if (b.style.kind === 'house') this.house(bi);
      else if (b.style.kind === 'shop') this.shop(bi);
      else if (b.style.kind === 'church') this.church(bi);
      else if (b.style.kind === 'tent') this.tent(bi);
      else if (b.style.kind === 'cabin') this.cabin(bi);
      else if (b.style.kind === 'watchtower') this.watchtower(bi);
    });
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
