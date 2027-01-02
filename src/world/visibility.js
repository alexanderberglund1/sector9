// Room visibility: which rooms can the camera see through doors, windows and open sides, this frame?
// Indoor maps are a grid of 1 m cells whose solid cells really are solid geometry, so sight between
// rooms only passes through the openings between them (portals). Each frame the view is clipped to
// every portal in turn, from the camera's room outward: a room no chain of portals shows is not
// drawn. This is exact, not sampled; whatever is hidden was behind a wall.
//
// node = a connected piece of one zone, or one doorway / window; every sky zone and the open air
// over the roofs together are one node.
import * as THREE from 'three';
import { W, D, ZONES, SOLID, AIR, VOID, SKY_TOP } from './level.js';

const NEAR = 0.35;   // a camera this close to a portal sees everything behind it
const FULL = [-1, -1, 1, 1];
const _m = new THREE.Matrix4(), _pl = [], _b = new THREE.Box3();

export class Visibility {
  /** town: the open air is one node seen from almost everywhere, and distance merging owns `visible`: hide by layers */
  constructor(level, town = false) {
    this.level = level; this.town = town;
    this._nodes();
    this._portals();
    this.sets = new Map();     // 'a,b' -> { nodes, items, on }: things that touch the same nodes
    this.seen = new Uint8Array(this.n); this.seen2 = new Uint8Array(this.n);
    this.path = new Uint8Array(this.n);
  }

  _nodes() {
    const L = this.level, F = L.F, N = F * W * D, node = this.node = new Int16Array(N).fill(-1);
    this.names = []; this.sky = -1; let n = 0;
    if (ZONES.some((z) => z.sky)) { this.sky = n++; this.names.push('SKY'); }
    const stack = [];
    for (let f = 0; f < F; f++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const k = L.idx(x, z, f), c = L.cells[k];
      if (c === SOLID || c === VOID || node[k] >= 0) continue;
      if (c === AIR && ZONES[L.zone[k]].sky) { node[k] = this.sky; continue; }
      const id = n++; this.names.push((c === AIR ? '' : 'door/') + ZONES[L.zone[k]].key);
      node[k] = id; stack.push(x, z);
      while (stack.length) {
        const pz = stack.pop(), px = stack.pop();
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const qx = px + dx, qz = pz + dz; if (!L.inside(qx, qz)) continue;
          const q = L.idx(qx, qz, f);
          if (node[q] >= 0 || L.cells[q] !== c || (c === AIR && L.zone[q] !== L.zone[k])) continue;
          node[q] = id; stack.push(qx, qz);
        }
      }
    }
    this.n = n;
    // open intervals of every column [lo, hi, node, ...]; stairs count from their storey's floor
    this.cols = Array.from({ length: W * D }, (_, i) => {
      const x = i % W, z = (i / W) | 0, out = [];
      for (let f = 0; f < F; f++) {
        const s = L.span(x, z, f); if (!s) continue;
        const k = L.idx(x, z, f), ramp = L.cells[k] === AIR && ZONES[L.zone[k]].ramp;
        out.push(ramp ? L.base[f] + (L.relief ? Math.min(0, ramp.y0 || 0, ramp.y1) : 0) : s[0], s[1], node[k]);
      }
      const cap = L.capAt(x, z); if (cap < Infinity) out.push(cap, SKY_TOP, this.sky);
      return out;
    });
    this.outCol = this.sky >= 0 ? [L.groundY, SKY_TOP, this.sky] : [];
  }
  col(x, z) { return this.level.inside(x, z) ? this.cols[z * W + x] : this.outCol; }

  _portals() {
    const runs = new Map();
    const side = (ax, az, bx, bz, axis, plane, t) => {   // the open face between two neighbouring columns
      const A = this.col(ax, az), B = this.col(bx, bz);
      for (let i = 0; i < A.length; i += 3) for (let j = 0; j < B.length; j += 3) {
        const a = A[i + 2], b = B[j + 2]; if (a === b) continue;
        const lo = Math.max(A[i], B[j]), hi = Math.min(A[i + 1], B[j + 1]); if (hi - lo < 0.01) continue;
        const key = a + ':' + b + ':' + axis + ':' + plane + ':' + lo.toFixed(2) + ':' + hi.toFixed(2), r = runs.get(key), last = r && r[r.length - 1];
        if (last && last.t1 === t) last.t1 = t + 1;
        else { const p = { a, b, axis, plane, lo, hi, t0: t, t1: t + 1 }; if (r) r.push(p); else runs.set(key, [p]); }
      }
    };
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      if (x + 1 < W) side(x, z, x + 1, z, 0, x + 1, z);
      if (z + 1 < D) side(x, z, x, z + 1, 2, z + 1, x);
    }
    this.out = Array.from({ length: this.n }, () => []);
    for (const r of runs.values()) for (const p of r) {
      const v = p.axis === 0 ? [p.plane, p.lo, p.t0, p.plane, p.lo, p.t1, p.plane, p.hi, p.t1, p.plane, p.hi, p.t0] : [p.t0, p.lo, p.plane, p.t1, p.lo, p.plane, p.t1, p.hi, p.plane, p.t0, p.hi, p.plane];
      this.out[p.a].push({ to: p.b, axis: p.axis, plane: p.plane, dir: 1, v }); this.out[p.b].push({ to: p.a, axis: p.axis, plane: p.plane, dir: -1, v });
    }
  }

  /** key of the nodes a world box touches ('' when it touches none, or too many to be worth tracking) */
  keyOf(x0, y0, z0, x1, y1, z1, grow = 0.04) {
    const ns = [];
    for (let z = Math.floor(z0 - grow); z <= Math.floor(z1 + grow); z++) for (let x = Math.floor(x0 - grow); x <= Math.floor(x1 + grow); x++) {
      const c = this.col(x, z);
      for (let i = 0; i < c.length; i += 3) if (c[i] < y1 + grow && c[i + 1] > y0 - grow && !ns.includes(c[i + 2])) ns.push(c[i + 2]);
    }
    if (!ns.length) return grow < 0.4 ? this.keyOf(x0, y0, z0, x1, y1, z1, grow + 0.18) : '';
    if (this.town && ns.length > 1 && ns.includes(this.sky)) return '';   // walls and porches: part of the street scene, not split up by house
    return ns.length > 6 ? '' : ns.sort((a, b) => a - b).join(',');
  }
  /** node a world point is in, or -1 (inside a wall or slab) */
  nodeAt(x, y, z) { const c = this.col(Math.floor(x), Math.floor(z)); for (let i = 0; i < c.length; i += 3) if (y >= c[i] - 1e-3 && y <= c[i + 1] + 1e-3) return c[i + 2]; return -1; }

  /** is any room within r of a point in sight (one that is inside a wall counts as seen) */
  seesBody(seen, x, y, z, r) {
    let any = false;
    for (let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++) for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      const c = this.col(cx, cz);
      for (let i = 0; i < c.length; i += 3) if (c[i] < y + r && c[i + 1] > y - r) { if (seen[c[i + 2]]) return true; any = true; }
    }
    return !any;
  }

  /** register an object to be shown only while one of its nodes is in sight */
  track(key, obj) {
    if (!key) return;
    let s = this.sets.get(key); if (!s) this.sets.set(key, s = { nodes: key.split(',').map(Number), items: [], on: true });
    s.items.push(obj);
  }

  /** the same for a separately built object, by its bounds */
  trackGroup(o) { const b = _b.setFromObject(o); if (!b.isEmpty()) this.track(this.keyOf(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z), o); }

  /**
   * Fill `seen` with the nodes in sight of a camera. mirrorY: as seen in a floor mirror at that
   * height. Unfolded, that sight line runs straight on below the floor: it passes the real openings
   * until it meets the floor and their mirror images from there on.
   */
  look(camera, seen, mirrorY = null) {
    const e = camera.matrixWorld.elements, ex = e[12], ey = e[13], ez = e[14], start = this.nodeAt(ex, ey, ez);
    if (start < 0) { seen.fill(1); return seen; }
    seen.fill(0);
    const M = _m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
    const walk = (node, rect, depth) => {
      seen[node] = 1; if (depth > 24) return;
      this.path[node] = 1;
      for (const p of this.out[node]) {
        if (this.path[p.to]) continue;
        const dist = (p.plane - (p.axis === 0 ? ex : ez)) * p.dir;
        if (dist < -NEAR) continue;   // it faces away: sight lines cannot leave through it
        const r = this._clip(p, M, ex, ey, ez, dist, rect, mirrorY);
        if (r) walk(p.to, r, depth + 1);
      }
      this.path[node] = 0;
    };
    walk(start, FULL, 0);
    return seen;
  }
  /** screen rectangle of a portal, cut to the one it is seen through; null when nothing is left */
  _clip(p, M, ex, ey, ez, dist, rect, mirrorY) {
    const v = p.v; let y0 = v[1], y1 = v[7];
    if (mirrorY !== null) y0 = Math.min(y0, 2 * mirrorY - y1);   // the real opening before the floor, its mirror image after
    if (dist < NEAR) {
      const u = p.axis === 0 ? ez : ex, a = p.axis === 0 ? v[2] : v[0], b = p.axis === 0 ? v[5] : v[3];
      if (u > a - NEAR && u < b + NEAR && (mirrorY !== null || (ey > y0 - NEAR && ey < y1 + NEAR))) return rect;
      if (dist < -0.05) return null;
    }
    const w0 = 0.02, P = _pl; P.length = 0;
    for (let i = 0; i < 12; i += 3) { const x = v[i], y = i < 6 ? y0 : y1, z = v[i + 2]; P.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[3] * x + M[7] * y + M[11] * z + M[15]); }
    let nx0 = 1e9, ny0 = 1e9, nx1 = -1e9, ny1 = -1e9;
    const add = (x, y, w) => { x /= w; y /= w; if (x < nx0) nx0 = x; if (x > nx1) nx1 = x; if (y < ny0) ny0 = y; if (y > ny1) ny1 = y; };
    for (let i = 0; i < 12; i += 3) {
      const j = (i + 3) % 12, wa = P[i + 2], wb = P[j + 2];
      if (wa > w0) add(P[i], P[i + 1], wa);
      if ((wa > w0) !== (wb > w0)) { const t = (w0 - wa) / (wb - wa); add(P[i] + (P[j] - P[i]) * t, P[i + 1] + (P[j + 1] - P[i + 1]) * t, w0); }
    }
    const e = 0.004;   // a couple of pixels of slack for rasterisation
    const r = [Math.max(rect[0], nx0 - e), Math.max(rect[1], ny0 - e), Math.min(rect[2], nx1 + e), Math.min(rect[3], ny1 + e)];
    return r[0] < r[2] && r[1] < r[3] ? r : null;
  }

  /** show exactly the tracked objects of the nodes in `seen` (null: everything) */
  apply(seen) {
    for (const s of this.sets.values()) {
      let on = !seen; if (seen) for (const n of s.nodes) if (seen[n]) { on = true; break; }
      if (on === s.on) continue;
      s.on = on;
      if (this.town) for (const o of s.items) { const u = o.userData; if (on) { if (u.mask0) o.layers.mask = u.mask0; } else { if (o.layers.mask) u.mask0 = o.layers.mask; o.layers.mask = 0; } }
      else for (const o of s.items) o.visible = on;
    }
  }
}
