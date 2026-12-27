// Facility layout, static geometry, collision, ray casting and navigation grid.
import * as THREE from 'three';
import { GeoBuilder } from './geobuilder.js';

export const SOLID = 0, AIR = 1, DOOR = 2, WINDOW = 3;
export const DOOR_H = 2.6, SILL = 1.0, HEAD = 2.2;

export const W = 72, D = 56;

// x0,z0 inclusive ; x1,z1 exclusive
export const ZONES = [
  { key: 'bay',       name: 'LOADING BAY',      x0: 1,  z0: 1,  x1: 29, z1: 25, h: 9.0, floor: 'floorConcreteWet', wall: 'bay' },
  { key: 'storage',   name: 'STORAGE HALL',     x0: 30, z0: 1,  x1: 58, z1: 25, h: 7.5, floor: 'floorConcrete', wall: 'storage' },
  { key: 'pump',      name: 'PUMP ROOM',        x0: 59, z0: 1,  x1: 71, z1: 25, h: 5.0, floor: 'floorConcreteWet', wall: 'pump' },
  { key: 'corridor',  name: 'SERVICE CORRIDOR', x0: 1,  z0: 26, x1: 71, z1: 29, h: 3.6, floor: 'floorConcrete', wall: 'corridor' },
  { key: 'generator', name: 'GENERATOR HALL',   x0: 1,  z0: 30, x1: 17, z1: 55, h: 6.5, floor: 'floorDiamond', wall: 'generator' },
  { key: 'office',    name: 'SECURITY OFFICE',  x0: 18, z0: 30, x1: 29, z1: 39, h: 3.2, floor: 'floorConcrete', wall: 'office' },
  { key: 'locker',    name: 'DECON & LOCKERS',  x0: 18, z0: 40, x1: 31, z1: 55, h: 3.2, floor: 'floorTile', wall: 'locker' },
  { key: 'lab',       name: 'RESEARCH LAB B',   x0: 32, z0: 30, x1: 57, z1: 55, h: 3.8, floor: 'floorTile', wall: 'lab' },
  { key: 'vault',     name: 'SPECIMEN VAULT',   x0: 58, z0: 30, x1: 71, z1: 55, h: 4.5, floor: 'floorConcrete', wall: 'vault' },
];

// door / window openings: [x0, z0, x1, z1] inclusive cell ranges (one of them is a wall line)
const DOORS = [
  [29, 9, 29, 11], [29, 19, 29, 20],          // bay <-> storage
  [58, 6, 58, 7], [58, 17, 58, 18],           // storage <-> pump
  [6, 25, 7, 25], [20, 25, 22, 25],           // bay <-> corridor
  [42, 25, 43, 25],                           // storage <-> corridor
  [65, 25, 66, 25],                           // pump <-> corridor
  [7, 29, 8, 29],                             // corridor <-> generator
  [23, 29, 24, 29],                           // corridor <-> office
  [36, 29, 37, 29], [50, 29, 51, 29],         // corridor <-> lab
  [63, 29, 64, 29],                           // corridor <-> vault
  [17, 46, 17, 47],                           // generator <-> locker
  [31, 49, 31, 50],                           // locker <-> lab
  [57, 42, 57, 43],                           // lab <-> vault
  [44, 36, 44, 37],                           // lab partition door
];
const WINDOWS = [
  [19, 29, 21, 29], [26, 29, 28, 29],         // office overlooking corridor
  [44, 31, 44, 34], [44, 39, 44, 42],         // lab glass partition
  [57, 33, 57, 36],                           // lab -> vault observation
];
// extra internal walls (inclusive ranges)
const INNER_WALLS = [
  [44, 30, 44, 43],                           // lab partition (with door/windows carved later)
];

export const SPAWNS = [
  [3.5, 2.5], [14.5, 2.5], [26.5, 2.5], [3.5, 23.5],
  [56.5, 3.5], [45.5, 23.5], [31.5, 2.5],
  [69.5, 3.5], [69.5, 23.5],
  [2.5, 53.5], [15.5, 53.5], [2.5, 31.5],
  [29.5, 53.5], [19.5, 53.5],
  [55.5, 53.5], [33.5, 53.5], [55.5, 31.5],
  [69.5, 53.5], [69.5, 31.5],
  [2.5, 27.5], [69.5, 27.5],
];

export const PLAYER_START = new THREE.Vector3(24.5, 0, 27.5);

export class Level {
  constructor() {
    this.cells = new Uint8Array(W * D);     // SOLID by default
    this.zone = new Int8Array(W * D).fill(-1);
    this.blocked = new Uint8Array(W * D);  // nav blocked by props
    this.boxes = [];                        // prop colliders {min:Vector3, max:Vector3, mat, kind}
    this.boxGrid = new Map();
    this._layout();
  }

  idx(x, z) { return z * W + x; }
  inside(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  cell(x, z) { return this.inside(x, z) ? this.cells[z * W + x] : SOLID; }
  zoneOf(x, z) { return this.inside(x, z) ? this.zone[z * W + x] : -1; }
  zoneAt(px, pz) { return this.zoneOf(Math.floor(px), Math.floor(pz)); }
  zoneData(px, pz) { const z = this.zoneAt(px, pz); return z >= 0 ? ZONES[z] : null; }
  ceilAt(px, pz) {
    const x = Math.floor(px), z = Math.floor(pz), c = this.cell(x, z);
    if (c === DOOR) return DOOR_H;
    const zi = this.zoneOf(x, z);
    return zi >= 0 ? ZONES[zi].h : 3;
  }

  _layout() {
    ZONES.forEach((zn, i) => {
      for (let z = zn.z0; z < zn.z1; z++) for (let x = zn.x0; x < zn.x1; x++) {
        this.cells[this.idx(x, z)] = AIR; this.zone[this.idx(x, z)] = i;
      }
    });
    for (const [x0, z0, x1, z1] of INNER_WALLS)
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.cells[this.idx(x, z)] = SOLID;
    const carve = (list, type) => {
      for (const [x0, z0, x1, z1] of list)
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          this.cells[this.idx(x, z)] = type;
          // inherit a zone from an adjacent room for styling
          const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => this.zoneOf(x + dx, z + dz)).filter((v) => v >= 0);
          this.zone[this.idx(x, z)] = n.length ? n[0] : 0;
        }
    };
    carve(DOORS, DOOR);
    carve(WINDOWS, WINDOW);
    this.doors = DOORS; this.windows = WINDOWS;
  }

  /** open vertical interval at a cell [lo, hi]; null if solid */
  interval(x, z) {
    const c = this.cell(x, z);
    if (c === AIR) return [0, ZONES[this.zone[this.idx(x, z)]].h];
    if (c === DOOR) return [0, DOOR_H];
    if (c === WINDOW) return [SILL, HEAD];
    return null;
  }

  // ------------------------------------------------------------------ geometry
  buildGeometry(mats, parent) {
    const gb = new GeoBuilder(12);
    this.gb = gb;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const wallMat = (zi) => mats.walls[ZONES[zi]?.wall || 'corridor'];

    // vertical face on the boundary between cell (x,z) and neighbor in dir (dx,dz), facing the neighbor
    const face = (x, z, dx, dz, y0, y1, mat, tile = 2.4) => {
      if (y1 <= y0) return;
      const n = V(dx, 0, dz);
      if (dx === 1) gb.quad(V(x + 1, y0, z + 1), V(x + 1, y0, z), V(x + 1, y1, z), V(x + 1, y1, z + 1), n, mat, tile);
      else if (dx === -1) gb.quad(V(x, y0, z), V(x, y0, z + 1), V(x, y1, z + 1), V(x, y1, z), n, mat, tile);
      else if (dz === 1) gb.quad(V(x, y0, z + 1), V(x + 1, y0, z + 1), V(x + 1, y1, z + 1), V(x, y1, z + 1), n, mat, tile);
      else gb.quad(V(x + 1, y0, z), V(x, y0, z), V(x, y1, z), V(x + 1, y1, z), n, mat, tile);
    };
    const hface = (x, z, y, up, mat, tile = 4) => {
      if (up) gb.quad(V(x, y, z + 1), V(x + 1, y, z + 1), V(x + 1, y, z), V(x, y, z), V(0, 1, 0), mat, tile);
      else gb.quad(V(x, y, z), V(x + 1, y, z), V(x + 1, y, z + 1), V(x, y, z + 1), V(0, -1, 0), mat, tile);
    };

    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const c = this.cell(x, z);
      const zi = this.zone[this.idx(x, z)];
      if (c === SOLID) {
        for (const [dx, dz] of dirs) {
          const nc = this.cell(x + dx, z + dz), nz = this.zoneOf(x + dx, z + dz);
          if (nc === AIR) face(x, z, dx, dz, 0, ZONES[nz].h, wallMat(nz));
          else if (nc === DOOR) face(x, z, dx, dz, 0, DOOR_H, mats.darkSteel, 1);
          else if (nc === WINDOW) face(x, z, dx, dz, SILL, HEAD, mats.painted.gray, 1);
        }
      } else if (c === DOOR || c === WINDOW) {
        let top = 0;
        for (const [dx, dz] of dirs) if (this.cell(x + dx, z + dz) === AIR) top = Math.max(top, ZONES[this.zoneOf(x + dx, z + dz)].h);
        const lo = c === DOOR ? DOOR_H : HEAD;
        for (const [dx, dz] of dirs) {
          const nc = this.cell(x + dx, z + dz), nz = this.zoneOf(x + dx, z + dz);
          if (nc === AIR) {
            face(x, z, dx, dz, lo, ZONES[nz].h, wallMat(nz));
            if (c === WINDOW) face(x, z, dx, dz, 0, SILL, wallMat(nz));
          }
        }
        hface(x, z, lo, false, c === DOOR ? mats.darkSteel : mats.painted.gray, 1);
        if (c === WINDOW) hface(x, z, SILL, true, mats.painted.gray, 1);
        if (c === DOOR) hface(x, z, 0, true, mats[ZONES[zi].floor], 4);
      } else if (c === AIR) {
        const zn = ZONES[zi];
        hface(x, z, 0, true, mats[zn.floor], zn.floor === 'floorTile' ? 1.2 : zn.floor === 'floorDiamond' ? 1.0 : 4);
        hface(x, z, zn.h, false, mats.ceiling, 4);
      }
    }
    return gb;
  }

  // ------------------------------------------------------------------ colliders
  addBox(min, max, opts = {}) {
    const b = { min: min.clone(), max: max.clone(), kind: opts.kind || 'metal', nav: opts.nav !== false, solid: opts.solid !== false, id: this.boxes.length };
    this.boxes.push(b);
    const x0 = Math.floor(min.x / 4), x1 = Math.floor(max.x / 4), z0 = Math.floor(min.z / 4), z1 = Math.floor(max.z / 4);
    for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
      const k = gx + ',' + gz;
      if (!this.boxGrid.has(k)) this.boxGrid.set(k, []);
      this.boxGrid.get(k).push(b);
    }
    return b;
  }

  boxesNear(x, z, r = 1) {
    const out = new Set();
    const x0 = Math.floor((x - r) / 4), x1 = Math.floor((x + r) / 4), z0 = Math.floor((z - r) / 4), z1 = Math.floor((z + r) / 4);
    for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
      const l = this.boxGrid.get(gx + ',' + gz); if (l) for (const b of l) out.add(b);
    }
    return out;
  }

  finalizeNav() {
    // mark cells blocked by props (coverage-based)
    for (const b of this.boxes) {
      if (!b.nav || b.max.y < 0.45 || b.min.y > 1.6) continue;
      const x0 = Math.floor(b.min.x), x1 = Math.floor(b.max.x - 1e-4), z0 = Math.floor(b.min.z), z1 = Math.floor(b.max.z - 1e-4);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        if (!this.inside(x, z)) continue;
        const ox = Math.min(b.max.x, x + 1) - Math.max(b.min.x, x);
        const oz = Math.min(b.max.z, z + 1) - Math.max(b.min.z, z);
        if (ox * oz > 0.3) this.blocked[this.idx(x, z)] = 1;
      }
    }
  }

  walkable(x, z) {
    const c = this.cell(x, z);
    return (c === AIR || c === DOOR) && !this.blocked[z * W + x];
  }

  /** resolve a vertical cylinder against walls and props. Returns true if collided. */
  collide(pos, radius, height, stepUp = 0.4) {
    let hit = false;
    const cx = Math.floor(pos.x), cz = Math.floor(pos.z);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
      const c = this.cell(x, z);
      if (c === AIR || c === DOOR) continue;
      if (c === WINDOW && (pos.y > HEAD || pos.y + height < SILL)) continue;
      if (this._pushOut(pos, radius, x, z, x + 1, z + 1)) hit = true;
    }
    for (const b of this.boxesNear(pos.x, pos.z, radius + 0.5)) {
      if (!b.solid) continue;
      if (pos.y + height <= b.min.y || pos.y >= b.max.y - stepUp) continue;
      if (this._pushOut(pos, radius, b.min.x, b.min.z, b.max.x, b.max.z)) hit = true;
    }
    return hit;
  }

  _pushOut(pos, r, x0, z0, x1, z1) {
    const qx = Math.max(x0, Math.min(pos.x, x1)), qz = Math.max(z0, Math.min(pos.z, z1));
    let dx = pos.x - qx, dz = pos.z - qz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return false;
    if (d2 < 1e-8) {
      // center inside box: push along shortest axis
      const l = pos.x - x0, rr = x1 - pos.x, t = pos.z - z0, bt = z1 - pos.z;
      const m = Math.min(l, rr, t, bt);
      if (m === l) pos.x = x0 - r; else if (m === rr) pos.x = x1 + r; else if (m === t) pos.z = z0 - r; else pos.z = z1 + r;
      return true;
    }
    const d = Math.sqrt(d2), push = (r - d) / d;
    pos.x += dx * push; pos.z += dz * push;
    return true;
  }

  /** highest prop top under a circle that is reachable from footY */
  groundAt(x, z, r, footY, stepUp = 0.45) {
    let g = 0;
    for (const b of this.boxesNear(x, z, r + 0.2)) {
      if (!b.solid) continue;
      if (b.max.y > footY + stepUp) continue;
      if (x + r * 0.6 < b.min.x || x - r * 0.6 > b.max.x || z + r * 0.6 < b.min.z || z - r * 0.6 > b.max.z) continue;
      g = Math.max(g, b.max.y);
    }
    return g;
  }

  // ------------------------------------------------------------------ ray casting
  /** world ray cast: returns {t, point, normal, kind} or null */
  raycast(o, d, maxT = 200, opts = {}) {
    let best = null;
    // grid DDA
    let x = Math.floor(o.x), z = Math.floor(o.z);
    const sx = d.x > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
    const tdx = d.x !== 0 ? Math.abs(1 / d.x) : Infinity, tdz = d.z !== 0 ? Math.abs(1 / d.z) : Infinity;
    let tmx = d.x !== 0 ? ((sx > 0 ? x + 1 : x) - o.x) / d.x : Infinity;
    let tmz = d.z !== 0 ? ((sz > 0 ? z + 1 : z) - o.z) / d.z : Infinity;
    let t = 0, axis = -1;
    for (let it = 0; it < 400; it++) {
      const iv = this.interval(x, z);
      const y = o.y + d.y * t;
      if (!iv || y < iv[0] - 1e-4 || y > iv[1] + 1e-4) {
        const n = new THREE.Vector3();
        if (axis === 0) n.x = -sx; else if (axis === 1) n.z = -sz; else n.y = 1;
        best = { t, normal: n, kind: this.cell(x, z) === SOLID ? 'concrete' : 'metal', world: true };
        break;
      }
      const tNext = Math.min(tmx, tmz);
      const tEnd = Math.min(tNext, maxT);
      if (d.y < 0) {
        const tl = (iv[0] - o.y) / d.y;
        if (tl >= t && tl <= tEnd) { best = { t: tl, normal: new THREE.Vector3(0, 1, 0), kind: 'floor', world: true }; break; }
      } else if (d.y > 0) {
        const th = (iv[1] - o.y) / d.y;
        if (th >= t && th <= tEnd) { best = { t: th, normal: new THREE.Vector3(0, -1, 0), kind: 'concrete', world: true }; break; }
      }
      if (tNext >= maxT) break;
      t = tNext;
      if (tmx < tmz) { x += sx; tmx += tdx; axis = 0; } else { z += sz; tmz += tdz; axis = 1; }
    }
    const limit = best ? best.t : maxT;
    // props
    const hb = this.raycastBoxes(o, d, limit);
    if (hb) best = hb;
    if (best) best.point = o.clone().addScaledVector(d, best.t);
    return best;
  }

  raycastBoxes(o, d, maxT) {
    let best = null, bestT = maxT;
    // walk the 4m bucket grid along the ray
    const seen = new Set();
    const steps = Math.ceil(maxT / 2) + 1;
    for (let i = 0; i <= steps; i++) {
      const tt = Math.min(i * 2, maxT);
      if (tt > bestT + 3) break;
      const px = o.x + d.x * tt, pz = o.z + d.z * tt;
      for (const b of this.boxesNear(px, pz, 2.2)) {
        if (seen.has(b)) continue; seen.add(b);
        const r = rayBox(o, d, b.min, b.max);
        if (r && r.t >= 0 && r.t < bestT) { bestT = r.t; best = { t: r.t, normal: r.n, kind: b.kind, world: true, box: b }; }
      }
    }
    return best;
  }

  /** 2D line of sight over the grid (eye height considered for windows) */
  los(ax, az, bx, bz, y = 1.5) {
    const dx = bx - ax, dz = bz - az, dist = Math.hypot(dx, dz);
    const n = Math.ceil(dist * 3);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = Math.floor(ax + dx * t), z = Math.floor(az + dz * t);
      const c = this.cell(x, z);
      if (c === SOLID) return false;
      if (c === WINDOW && (y < SILL || y > HEAD)) return false;
    }
    return true;
  }

  /** walk-line test (no windows, no blocked cells) */
  walkLine(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, dist = Math.hypot(dx, dz);
    const n = Math.ceil(dist * 3);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (!this.walkable(Math.floor(ax + dx * t), Math.floor(az + dz * t))) return false;
    }
    return true;
  }
}

const _inv = new THREE.Vector3();
export function rayBox(o, d, mn, mx) {
  _inv.set(1 / d.x, 1 / d.y, 1 / d.z);
  let t1 = (mn.x - o.x) * _inv.x, t2 = (mx.x - o.x) * _inv.x;
  let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2), ax = 0;
  t1 = (mn.y - o.y) * _inv.y; t2 = (mx.y - o.y) * _inv.y;
  let a = Math.min(t1, t2), b = Math.max(t1, t2);
  if (a > tmin) { tmin = a; ax = 1; } tmax = Math.min(tmax, b);
  t1 = (mn.z - o.z) * _inv.z; t2 = (mx.z - o.z) * _inv.z;
  a = Math.min(t1, t2); b = Math.max(t1, t2);
  if (a > tmin) { tmin = a; ax = 2; } tmax = Math.min(tmax, b);
  if (tmax < Math.max(tmin, 0)) return null;
  const n = new THREE.Vector3();
  if (ax === 0) n.x = -Math.sign(d.x); else if (ax === 1) n.y = -Math.sign(d.y); else n.z = -Math.sign(d.z);
  return { t: tmin, n };
}
