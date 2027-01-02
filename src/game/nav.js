// Flow-field navigation: a Dijkstra distance field from the player's cell over the
// walkable grid (8-connected, no corner cutting). Every zombie descends it, and
// string-pulls toward the farthest directly walkable waypoint to avoid zig-zags.
// Stacked maps run the same search over one W*D layer per floor (node f*W*D + z*W + x): a move
// needs the floor heights to meet at the shared edge (no stepping off a stair's side), and
// stair tops link to the landing on the next floor, so the field flows up and down stairs.
// With { climb } a map's low ledges (map.climb: the highest one in metres, a station platform over its
// track) link too: hands and knees up, a drop down. Only the infected use those.
import { W, D } from '../world/level.js';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
const COST = Float64Array.from(DIRS, (d) => d[2]);
let DOFF = new Int32Array(8);   // index offsets per direction (depend on the map width)

export class FlowField {
  constructor(level, { climb = false } = {}) {
    this.level = level; this.climb = climb && level.multi ? level.map.climb || 0 : 0;
    this.use();
    this.F = level.F || 1; this.multi = !!level.multi; this.WD = W * D;
    const N = this.F * W * D;
    this.dist = new Float64Array(N).fill(Infinity);  // f64: heap keys are f64, f32 rounding would skip nodes
    this.heap = new MinHeap();
    this.goal = [-1, -1, -1];
    this.wallCost = new Float32Array(N);
    // cells next to walls cost a bit more -> zombies don't hug walls/corners
    for (let f = 0; f < this.F; f++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      let n = 0;
      for (const [dx, dz] of DIRS) if (!level.walkable(x + dx, z + dz, f)) n++;
      this.wallCost[f * this.WD + z * W + x] = n * 0.12;
    }
  }

  /** this field's map is the one being played (several can be in memory) */
  use() { DOFF = Int32Array.from(DIRS, ([dx, dz]) => dz * W + dx); }

  /** py: the target's world height (picks its floor on stacked maps) */
  update(px, pz, py = 0) {
    const L = this.level, f = this.multi ? L.floorAt(px, py, pz) : 0;
    let gx = Math.floor(px), gz = Math.floor(pz);
    if (!L.walkable(gx, gz, f)) {
      // player on a prop / in a blocked cell: seed from nearest walkable neighbors
      let best = null, bd = 1e9;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        if (!L.walkable(gx + dx, gz + dz, f)) continue;
        const d = Math.hypot(gx + dx + 0.5 - px, gz + dz + 0.5 - pz);
        if (d < bd) { bd = d; best = [gx + dx, gz + dz]; }
      }
      if (!best) return;
      [gx, gz] = best;
    }
    if (gx === this.goal[0] && gz === this.goal[1] && f === this.goal[2] && this.ver === L.navVersion) return;
    if (this.maskVer !== L.navVersion) this._buildMask();
    this.ver = L.navVersion;
    this.goal = [gx, gz, f];
    if (this.multi) return this._solveMulti(f * this.WD + gz * W + gx);
    // Dijkstra over the precomputed move masks (no per-neighbour walkable() calls, no
    // allocations): town-sized grids must recompute inside a frame when the player changes cell
    const dist = this.dist, mask = this.mask, wc = this.wallCost, h = this.heap;
    dist.fill(Infinity); h.clear();
    const s0 = gz * W + gx;
    dist[s0] = 0; h.push(s0, 0);
    while (h.n) {
      h.pop();
      const c = h.pk, d = h.pv;
      if (d > dist[c]) continue;
      const mk = mask[c];
      for (let i = 0; i < 8; i++) {
        if (!(mk & (1 << i))) continue;
        const ni = c + DOFF[i];
        const nd = d + COST[i] + wc[ni];
        if (nd < dist[ni]) { dist[ni] = nd; h.push(ni, nd); }
      }
    }
  }

  _solveMulti(s0) {
    const dist = this.dist, mask = this.mask, wc = this.wallCost, h = this.heap, WD = this.WD;
    const ls = this.linkStart, lt = this.linkTo, lc = this.linkCost;
    dist.fill(Infinity); h.clear();
    dist[s0] = 0; h.push(s0, 0);
    while (h.n) {
      h.pop();
      const c = h.pk, d = h.pv;
      if (d > dist[c]) continue;
      const mk = mask[c];
      for (let i = 0; i < 8; i++) {
        if (!(mk & (1 << i))) continue;
        const ni = c + DOFF[i];
        const nd = d + COST[i] + wc[ni];
        if (nd < dist[ni]) { dist[ni] = nd; h.push(ni, nd); }
      }
      for (let k = ls[c]; k < ls[c + 1]; k++) {
        const ni = lt[k], nd = d + lc[k] + wc[ni];
        if (nd < dist[ni]) { dist[ni] = nd; h.push(ni, nd); }
      }
    }
  }

  /** bit i of mask[c]: move DIRS[i] from cell c is allowed (walkable target, no corner cutting) */
  _buildMask() {
    if (this.multi) return this._buildMaskMulti();
    const L = this.level, N = W * D;
    const wk = new Uint8Array(N);
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) wk[z * W + x] = L.walkable(x, z) ? 1 : 0;
    const m = this.mask || (this.mask = new Uint8Array(N));
    const ok = (x, z) => x >= 0 && z >= 0 && x < W && z < D && wk[z * W + x] === 1;
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      let b = 0;
      if (wk[z * W + x]) for (let i = 0; i < 8; i++) {
        const [dx, dz] = DIRS[i];
        if (!ok(x + dx, z + dz)) continue;
        if (dx && dz && (!ok(x + dx, z) || !ok(x, z + dz))) continue;
        b |= 1 << i;
      }
      m[z * W + x] = b;
    }
    this.maskVer = L.navVersion;
  }

  /** stacked maps: per-floor masks with height continuity, plus cross-floor links (CSR) */
  _buildMaskMulti() {
    const L = this.level, WD = this.WD, F = this.F, N = F * WD;
    const wk = new Uint8Array(N);
    for (let f = 0; f < F; f++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) wk[f * WD + z * W + x] = L.walkable(x, z, f) ? 1 : 0;
    const ok = (x, z, f) => x >= 0 && z >= 0 && x < W && z < D && wk[f * WD + z * W + x] === 1;
    // floor heights of two neighbouring cells meet at their shared edge (each cell's own surface, evaluated there)
    const meets = (x, z, f, nx, nz, g) => {
      const mx = (x + nx) / 2 + 0.5, mz = (z + nz) / 2 + 0.5;
      const ax = Math.min(x + 0.999, Math.max(x + 0.001, mx)), az = Math.min(z + 0.999, Math.max(z + 0.001, mz));
      const bx = Math.min(nx + 0.999, Math.max(nx + 0.001, mx)), bz = Math.min(nz + 0.999, Math.max(nz + 0.001, mz));
      return Math.abs(L.floorH(ax, az, f) - L.floorH(bx, bz, g)) < 0.35;
    };
    const m = this.mask || (this.mask = new Uint8Array(N));
    const links = [], costs = [];
    for (let f = 0; f < F; f++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const c = f * WD + z * W + x;
      let b = 0;
      if (wk[c]) for (let i = 0; i < 8; i++) {
        const [dx, dz] = DIRS[i], nx = x + dx, nz = z + dz;
        if (ok(nx, nz, f) && meets(x, z, f, nx, nz, f) && (dx && dz
          ? L.passable(x, z, dx, 0, f) && L.passable(x, z, 0, dz, f) && L.passable(nx, z, 0, dz, f) && L.passable(x, nz, dx, 0, f) && L.straight(x, z, nx, nz, f)
          : L.passable(x, z, dx, dz, f))) {
          if (!(dx && dz && (!ok(x + dx, z, f) || !ok(x, z + dz, f) || !meets(x, z, f, x + dx, z, f) || !meets(x, z, f, x, z + dz, f)))) b |= 1 << i;
        }
        // stairs: a straight step onto the neighbouring cell of the floor above / below
        if (i < 4) for (const g of [f - 1, f + 1]) {
          if (g < 0 || g >= F || !ok(nx, nz, g) || !meets(x, z, f, nx, nz, g)) continue;
          links.push(c, g * WD + nz * W + nx); costs.push(1);
        }
        // a ledge: the field runs from the goal outward, so the link c -> n is walked from n to c
        if (this.climb && i < 4 && wk[c] && ok(nx, nz, f) && !meets(x, z, f, nx, nz, f) && L.passable(x, z, dx, dz, f) && !L.isRamp(x, z, f) && !L.isRamp(nx, nz, f)) {
          const rise = L.floorH(x + 0.5, z + 0.5, f) - L.floorH(nx + 0.5, nz + 0.5, f);
          if (rise > 0 ? rise <= this.climb : -rise <= (L.map.drop ?? this.climb)) { links.push(c, f * WD + nz * W + nx); costs.push(rise > 0 ? 5 + Math.max(0, rise - 1.2) * 5 : 1.6); }
        }
      }
      m[c] = b;
    }
    const ls = new Int32Array(N + 1), cnt = new Int32Array(N);
    for (let k = 0; k < links.length; k += 2) cnt[links[k]]++;
    for (let i = 0; i < N; i++) ls[i + 1] = ls[i] + cnt[i];
    const lt = new Int32Array(links.length / 2), lc = new Float32Array(links.length / 2), fill = ls.slice(0, N);
    for (let k = 0; k < links.length; k += 2) { const j = fill[links[k]]++; lt[j] = links[k + 1]; lc[j] = costs[k >> 1]; }
    this.linkStart = ls; this.linkTo = lt; this.linkCost = lc;
    this.links = links.length / 2;
    this.maskVer = L.navVersion;
  }

  distAt(x, z, f = 0) {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= W || cz >= D) return Infinity;
    return this.dist[f * this.WD + cz * W + cx];
  }

  /** follow the field from (x, z) on floor f, cell by cell: visit(x, z, f) returns true to stop */
  trace(x, z, f, visit, max = 500) {
    let c = f * this.WD + Math.floor(z) * W + Math.floor(x);
    if (!(c >= 0 && c < this.dist.length)) return;
    if (!isFinite(this.dist[c])) { let b = Infinity, k = c; for (let i = 0; i < 8; i++) { const n = c + DOFF[i]; if (this.dist[n] < b) { b = this.dist[n]; k = n; } } if (k === c) return; c = k; }
    for (let n = 0; n < max; n++) {
      let best = this.dist[c], to = -1; const mk = this.mask[c];
      for (let i = 0; i < 8; i++) if (mk & (1 << i)) { const q = c + DOFF[i]; if (this.dist[q] < best) { best = this.dist[q]; to = q; } }
      if (this.linkStart) for (let k = this.linkStart[c]; k < this.linkStart[c + 1]; k++) { const q = this.linkTo[k]; if (this.dist[q] < best) { best = this.dist[q]; to = q; } }
      if (to < 0) return;
      c = to; const r = c % this.WD; if (visit(r % W, Math.floor(r / W), Math.floor(c / this.WD))) return;
    }
  }

  /**
   * next waypoint (world coords) for an agent at (x,z) on floor f; out = {x,z,f}. slack: how far a wide
   * body may stay from a cell's standing point (a brute beside a column never gets onto it)
   */
  waypoint(x, z, out, f = 0, slack = 0) {
    if (this.multi) return this._waypointMulti(x, z, out, f, slack);
    let cx = Math.floor(x), cz = Math.floor(z);
    const L = this.level;
    if (!L.walkable(cx, cz) || this.dist[cz * W + cx] === Infinity) {
      // off-grid: step to best neighbor
      let best = Infinity, bx = cx, bz = cz;
      for (const [dx, dz] of DIRS) {
        const nx = cx + dx, nz = cz + dz;
        if (!L.walkable(nx, nz)) continue;
        const d = this.dist[nz * W + nx];
        if (d < best) { best = d; bx = nx; bz = nz; }
      }
      out.x = bx + 0.5; out.z = bz + 0.5; return best < Infinity;
    }
    // descend up to N steps, keep the farthest that is directly walkable
    let px = cx, pz = cz;
    out.x = cx + 0.5; out.z = cz + 0.5;
    for (let step = 0; step < 6; step++) {
      let best = this.dist[pz * W + px], bx = px, bz = pz;
      const mk = this.mask[pz * W + px];
      for (let i = 0; i < 8; i++) {
        if (!(mk & (1 << i))) continue;
        const nx = px + DIRS[i][0], nz = pz + DIRS[i][1];
        const d = this.dist[nz * W + nx];
        if (d < best) { best = d; bx = nx; bz = nz; }
      }
      if (bx === px && bz === pz) break;
      px = bx; pz = bz;
      if (step === 0 || L.walkLine(x, z, px + 0.5, pz + 0.5)) { out.x = px + 0.5; out.z = pz + 0.5; } else break;
    }
    return true;
  }
}

const _spot = { x: 0, z: 0 };
FlowField.prototype._waypointMulti = function (x, z, out, f, slack = 0) {
  const L = this.level, WD = this.WD, dist = this.dist, mask = this.mask, ls = this.linkStart, lt = this.linkTo;
  let c = f * WD + Math.floor(z) * W + Math.floor(x);
  out.f = f;
  // best next node from c over moves and links
  const next = (c) => {
    let best = dist[c], bn = c;
    const mk = mask[c];
    for (let i = 0; i < 8; i++) {
      if (!(mk & (1 << i))) continue;
      const ni = c + DOFF[i]; if (dist[ni] < best) { best = dist[ni]; bn = ni; }
    }
    for (let k = ls[c]; k < ls[c + 1]; k++) { const ni = lt[k]; if (dist[ni] < best) { best = dist[ni]; bn = ni; } }
    return bn;
  };
  const cx = Math.floor(x), cz = Math.floor(z);
  if (!L.walkable(cx, cz, f) || dist[c] === Infinity) {
    // off-grid: best walkable neighbour on this floor
    let best = Infinity, bx = cx, bz = cz;
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx, nz = cz + dz;
      if (!L.walkable(nx, nz, f)) continue;
      const d = dist[f * WD + nz * W + nx];
      if (d < best) { best = d; bx = nx; bz = nz; }
    }
    L.spotIn(bx, bz, f, out); return best < Infinity;
  }
  L.spotIn(cx, cz, f, out);
  for (let step = 0; step < 6; step++) {
    const n = next(c);
    if (n === c) break;
    const nf = (n / WD) | 0, r = n - nf * WD, nx = r % W, nz = (r / W) | 0;
    if (nf !== f) { if (step === 0) { out.x = nx + 0.5; out.z = nz + 0.5; out.f = nf; } break; }   // a stair link: walk onto it, then re-plan
    c = n;
    L.spotIn(nx, nz, f, _spot);
    // a prop between here and the next cell: line up on this cell's own standing point first
    if (step === 0 && L.fit && !L.walkLine(x, z, _spot.x, _spot.z, f)) {
      const ox = out.x, oz = out.z;
      if (Math.hypot(ox - x, oz - z) > 0.15 + slack && L.walkLine(ox, oz, _spot.x, _spot.z, f)) break;
    }
    if (step === 0 || L.walkLine(x, z, _spot.x, _spot.z, f)) { out.x = _spot.x; out.z = _spot.z; } else break;
  }
  return true;
};

// binary min-heap on typed arrays with lazy deletion; pop() leaves the result in pk / pv
class MinHeap {
  constructor(cap = 1 << 14) { this.k = new Int32Array(cap); this.v = new Float64Array(cap); this.n = 0; this.pk = -1; this.pv = 0; }
  get size() { return this.n; }
  clear() { this.n = 0; }
  push(key, val) {
    if (this.n === this.k.length) {
      const k = new Int32Array(this.n * 2), v = new Float64Array(this.n * 2); k.set(this.k); v.set(this.v); this.k = k; this.v = v;
    }
    const k = this.k, v = this.v; let i = this.n++;
    while (i > 0) {
      const p = (i - 1) >> 1; if (v[p] <= val) break;
      k[i] = k[p]; v[i] = v[p]; i = p;
    }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v;
    this.pk = k[0]; this.pv = v[0];
    const n = --this.n; if (n === 0) return;
    const lk = k[n], lv = v[n]; let i = 0;
    for (;;) {
      const l = i * 2 + 1; if (l >= n) break;
      const r = l + 1, m = r < n && v[r] < v[l] ? r : l;
      if (v[m] >= lv) break;
      k[i] = k[m]; v[i] = v[m]; i = m;
    }
    k[i] = lk; v[i] = lv;
  }
}
