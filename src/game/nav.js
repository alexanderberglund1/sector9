// Flow-field navigation: a Dijkstra distance field from the player's cell over the
// walkable grid (8-connected, no corner cutting). Every zombie descends it, and
// string-pulls toward the farthest directly walkable waypoint to avoid zig-zags.
import { W, D } from '../world/level.js';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
const COST = Float64Array.from(DIRS, (d) => d[2]);
let DOFF = new Int32Array(8);   // index offsets per direction (depend on the map width)

export class FlowField {
  constructor(level) {
    this.level = level;
    DOFF = Int32Array.from(DIRS, ([dx, dz]) => dz * W + dx);
    this.dist = new Float64Array(W * D).fill(Infinity);  // f64: heap keys are f64, f32 rounding would skip nodes
    this.heap = new MinHeap();
    this.goal = [-1, -1];
    this.wallCost = new Float32Array(W * D);
    // cells next to walls cost a bit more -> zombies don't hug walls/corners
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      let n = 0;
      for (const [dx, dz] of DIRS) if (!level.walkable(x + dx, z + dz)) n++;
      this.wallCost[z * W + x] = n * 0.12;
    }
  }

  update(px, pz) {
    let gx = Math.floor(px), gz = Math.floor(pz);
    if (!this.level.walkable(gx, gz)) {
      // player on a prop / in a blocked cell: seed from nearest walkable neighbors
      let best = null, bd = 1e9;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        if (!this.level.walkable(gx + dx, gz + dz)) continue;
        const d = Math.hypot(gx + dx + 0.5 - px, gz + dz + 0.5 - pz);
        if (d < bd) { bd = d; best = [gx + dx, gz + dz]; }
      }
      if (!best) return;
      [gx, gz] = best;
    }
    if (gx === this.goal[0] && gz === this.goal[1] && this.ver === this.level.navVersion) return;
    if (this.maskVer !== this.level.navVersion) this._buildMask();
    this.ver = this.level.navVersion;
    this.goal = [gx, gz];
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

  /** bit i of mask[c]: move DIRS[i] from cell c is allowed (walkable target, no corner cutting) */
  _buildMask() {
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

  distAt(x, z) {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= W || cz >= D) return Infinity;
    return this.dist[cz * W + cx];
  }

  /** next waypoint (world coords) for an agent at (x,z); out = {x,z} */
  waypoint(x, z, out) {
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
