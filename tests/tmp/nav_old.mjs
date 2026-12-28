// Flow-field navigation: a Dijkstra distance field from the player's cell over the
// walkable grid (8-connected, no corner cutting). Every zombie descends it, and
// string-pulls toward the farthest directly walkable waypoint to avoid zig-zags.
import { W, D } from '../../src/world/level.js';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];

export class FlowField {
  constructor(level) {
    this.level = level;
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
    this.ver = this.level.navVersion;
    this.goal = [gx, gz];
    const dist = this.dist, L = this.level;
    dist.fill(Infinity);
    const h = this.heap; h.clear();
    dist[gz * W + gx] = 0; h.push(gz * W + gx, 0);
    while (h.size) {
      const [c, d] = h.pop();
      if (d > dist[c]) continue;
      const cx = c % W, cz = (c / W) | 0;
      for (const [dx, dz, cost] of DIRS) {
        const nx = cx + dx, nz = cz + dz;
        if (!L.walkable(nx, nz)) continue;
        if (dx && dz && (!L.walkable(cx + dx, cz) || !L.walkable(cx, cz + dz))) continue;
        const ni = nz * W + nx;
        const nd = d + cost + this.wallCost[ni];
        if (nd < dist[ni]) { dist[ni] = nd; h.push(ni, nd); }
      }
    }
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
      for (const [dx, dz] of DIRS) {
        const nx = px + dx, nz = pz + dz;
        if (!L.walkable(nx, nz)) continue;
        if (dx && dz && (!L.walkable(px + dx, pz) || !L.walkable(px, pz + dz))) continue;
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

class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  clear() { this.k.length = 0; this.v.length = 0; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (v[p] <= v[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; }
  }
  pop() {
    const k = this.k, v = this.v; const rk = k[0], rv = v[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      k[0] = lk; v[0] = lv; let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1; let m = i;
        if (l < k.length && v[l] < v[m]) m = l;
        if (r < k.length && v[r] < v[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]]; i = m;
      }
    }
    return [rk, rv];
  }
}
