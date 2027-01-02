// Facility layout, static geometry, collision, ray casting and navigation grid.
import * as THREE from 'three';
import { GeoBuilder } from './geobuilder.js';

export const SOLID = 0, AIR = 1, DOOR = 2, WINDOW = 3, VOID = 4;   // VOID: open to a taller room on a floor below (stairwell, atrium)
export const DOOR_H = 2.6, SILL = 1.0, HEAD = 2.2;
export const SKY_TOP = 40;   // ray ceiling of open-sky zones

// Map-dependent dimensions/zones. Live bindings: set by the Level constructor so nav/gi
// (which import them) always see the active map. Only one map is loaded at a time.
export let W = 0, D = 0, ZONES = [];

// Floors. A map with `floorY: [y0, y1, ...]` (base heights, ascending) has stacked storeys:
// every per-cell array holds one W*D layer per floor (index f*W*D + z*W + x), zones carry their
// floor in `f`, and doors/windows/innerWalls take it as a 5th entry. A zone whose top reaches past
// a higher floor's base punches VOID cells there (stair shafts, atria). A zone may raise its floor
// (`lift`) or slope it (`ramp: {axis:'x'|'z', a, b, y0, y1}`: floor height y0 at coordinate a,
// y1 at b, linear between). Single-floor maps keep their original code paths everywhere.
// A stacked map may open its roof: a `sky` zone on the top storey has no ceiling, and every column
// that is not under such a zone gets an outer top (`capY`): the slab over its highest room, a
// parapet beside a sky zone, or the street (`groundY`) outside the building. Above it is open air
// for rays, sight and light; bodies are never let onto it.
// An outdoor map with `relief: true` is one storey with hills: zones may lie on top of each other (the
// last one wins), each with its own `lift`, and every solid column ends at its block's height (a stack
// of containers, a roof, the harbor bed). It runs the stacked maps' code for bodies, rays and paths,
// so whoever stands on a container stands on ground. `kind` on a zone or block: what a shot hits there;
// `side`: the material of a raised zone's flanks; `bare`: props draw it.
const RAMP_TOL = 0.45;
const SLAB = 0.3, PARAPET = 1.1;

const FIT = 8;   // body-clearance samples per metre (stacked maps)
export class Level {
  /** several maps can be in memory: make this one's size and rooms the current ones */
  use() { W = this.map.W; D = this.map.D; ZONES = this.map.zones; }

  constructor(map) {
    this.map = map;
    this.W = map.W; this.D = map.D; this.use();
    this.base = Float32Array.from(map.floorY || [0]);
    this.relief = !!map.relief; this.F = this.base.length; this.multi = this.F > 1 || this.relief; this.WD = W * D;
    const N = this.F * W * D;
    this.cells = new Uint8Array(N);     // SOLID by default
    this.zone = new Int16Array(N).fill(-1);
    this.blocked = new Uint8Array(N);  // nav blocked by props
    this.sealed = new Uint8Array(N);   // closed doors/shutters: solid for nav, sight and sound
    this.navVersion = 0;                   // bumps whenever walkability changes at runtime
    // outdoor maps: solid cells can have a height (building blocks, border walls) with open sky
    // above, and floors can be resurfaced per cell (road, sidewalk, lawn)
    this.solidH = new Float32Array(W * D);
    this.blockOf = new Int16Array(W * D).fill(-1);
    this.groundOf = new Int16Array(W * D).fill(-1);
    this.boxes = [];                        // prop colliders {min:Vector3, max:Vector3, mat, kind}
    this.boxGrid = new Map();
    this.hasGround = this.multi;   // zombies follow floor heights (stairs, upper storeys)
    this.openSky = this.multi && !this.relief && ZONES.some((zn) => zn.sky);
    this.groundY = map.groundY ?? 0;
    this.capY = null;                      // openSky maps: outer top of each column (Infinity under a sky zone)
    this._layout();
    if (this.openSky) this._caps(); else if (this.relief) this._reliefCaps();
  }

  idx(x, z, f = 0) { return f * this.WD + z * W + x; }
  inside(x, z) { return x >= 0 && z >= 0 && x < W && z < D; }
  cell(x, z, f = 0) { return this.inside(x, z) && f >= 0 && f < this.F ? this.cells[f * this.WD + z * W + x] : SOLID; }
  zoneOf(x, z, f = 0) { return this.inside(x, z) && f >= 0 && f < this.F ? this.zone[f * this.WD + z * W + x] : -1; }
  /** zone index at a world point (py picks the floor on stacked maps) */
  zoneAt(px, pz, py = 0) { return this.zoneOf(Math.floor(px), Math.floor(pz), this.multi ? this.floorAt(px, py, pz) : 0); }
  zoneData(px, pz, py = 0) { const z = this.zoneAt(px, pz, py); return z >= 0 ? ZONES[z] : null; }
  ceilAt(px, pz, py = 0) {
    if (this.multi) { const f = this.floorAt(px, py, pz), s = this.span(Math.floor(px), Math.floor(pz), f, px, pz); return s ? s[1] : this.base[f] + 3; }
    const x = Math.floor(px), z = Math.floor(pz), c = this.cell(x, z);
    if (c === DOOR) return DOOR_H;
    const zi = this.zoneOf(x, z);
    return zi >= 0 ? ZONES[zi].h : 3;
  }

  // ------------------------------------------------------------------ floors
  /** floor height a zone adds over its storey's base at a point (raised landings, stair ramps) */
  static lift(zn, px, pz) {
    if (!zn) return 0;
    const r = zn.ramp;
    if (!r) return zn.lift || 0;
    const c = r.axis === 'x' ? px : pz, t = Math.min(1, Math.max(0, (c - r.a) / (r.b - r.a)));
    return (r.y0 || 0) + (r.y1 - (r.y0 || 0)) * t;
  }
  /** world floor height of a cell column on floor f, at the point (px, pz) inside it */
  floorH(px, pz, f = 0) {
    const x = Math.floor(px), z = Math.floor(pz), zi = this.zoneOf(x, z, f);
    const c = this.cell(x, z, f);
    if (zi < 0) return this.base[f];
    const zn = ZONES[zi];
    return this.base[f] + (c === AIR || !zn.ramp ? Level.lift(zn, px, pz) : 0);
  }
  /** open world interval [lo, hi] of a cell column on floor f, or null (solid / void) */
  span(x, z, f, px = x + 0.5, pz = z + 0.5) {
    const c = this.cell(x, z, f), b = this.base[f];
    if (c === AIR) { const zn = ZONES[this.zone[this.idx(x, z, f)]]; return [b + Level.lift(zn, px, pz), zn.sky ? SKY_TOP : b + zn.h]; }
    if (c === DOOR || c === WINDOW) {
      const zn = ZONES[this.zone[this.idx(x, z, f)]], l = zn && !zn.ramp ? zn.lift || 0 : 0;
      return c === DOOR ? [b + l, b + l + DOOR_H] : [b + l + SILL, b + l + HEAD];
    }
    return null;
  }
  /** openSky maps: height above which a column is open air (the street outside the grid) */
  capAt(x, z) { return !this.capY ? Infinity : this.inside(x, z) ? this.capY[z * W + x] : this.map.sea && z >= this.map.sea.z ? -6 : this.groundY; }   // past the edge: the street, or the bed of an open sea
  /** what a loose object at a point comes to rest on: its storey's floor, a parapet, a lower roof, the street */
  restY(px, py, pz) {
    const x = Math.floor(px), z = Math.floor(pz);
    if (this.capY) { const s = this.spanAt(x, z, py, px, pz); if (s) return s[0]; const c = this.capAt(x, z); if (c < Infinity && py > c - 0.6) return c; }
    return this.floorH(px, pz, this.floorAt(px, py, pz));
  }
  /** the storey an agent at (px, py, pz) stands in: the highest floor whose open span it is in (or just above the floor of) */
  floorAt(px, py, pz) {
    if (!this.multi) return 0;
    const x = Math.floor(px), z = Math.floor(pz);
    for (let f = this.F - 1; f >= 0; f--) {
      const s = this.span(x, z, f, px, pz);
      if (s && py >= s[0] - RAMP_TOL && py <= s[1]) return f;
    }
    for (let f = this.F - 1; f > 0; f--) if (py >= this.base[f] - RAMP_TOL) return f;
    return 0;
  }
  /** the open span containing world height y at a point, or null; out = [lo, hi, f, 1 if the open air over a cap] */
  spanAt(x, z, y, px, pz, out = _sp) {
    for (let f = this.F - 1; f >= 0; f--) {
      const s = this.span(x, z, f, px, pz);
      if (s && y >= s[0] - 1e-4 && y <= s[1] + 1e-4) { out[0] = s[0]; out[1] = s[1]; out[2] = f; out[3] = 0; return out; }
    }
    const cap = this.capAt(x, z);
    if (y >= cap - 1e-4 && y <= SKY_TOP + 1e-4) { out[0] = cap; out[1] = SKY_TOP; out[2] = this.F - 1; out[3] = 1; return out; }
    return null;
  }

  _layout() {
    const WD = this.WD;
    ZONES.forEach((zn, i) => {
      const f = zn.f || 0;
      for (let z = zn.z0; z < zn.z1; z++) for (let x = zn.x0; x < zn.x1; x++) {
        const k = this.idx(x, z, f);
        if (this.multi && !this.relief && this.cells[k] !== SOLID) console.warn(`[level] zone ${zn.key} overlaps zone ${ZONES[this.zone[k]]?.key} at ${x},${z} floor ${f}`);
        this.cells[k] = AIR; this.zone[k] = i;
      }
    });
    const { doors: DOORS, windows: WINDOWS, innerWalls: INNER_WALLS = [] } = this.map;
    for (const [x0, z0, x1, z1, f = 0] of INNER_WALLS)
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.cells[this.idx(x, z, f)] = SOLID;
    const carve = (list, type) => {
      for (const [x0, z0, x1, z1, f = 0] of list)
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          this.cells[this.idx(x, z, f)] = type;
          // inherit a zone from an adjacent room for styling
          const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => this.zoneOf(x + dx, z + dz, f)).filter((v) => v >= 0);
          if (this.map.relief && type === WINDOW) n.sort((a, b) => !!ZONES[a].sky - !!ZONES[b].sky);   // upstairs windows belong to the room, not to the ground outside
          this.zone[this.idx(x, z, f)] = n.length ? n[0] : 0;
        }
    };
    carve(DOORS, DOOR);
    carve(WINDOWS, WINDOW);
    this.doors = DOORS; this.windows = WINDOWS;
    if (this.multi) {
      // tall rooms punch through the storeys above them
      ZONES.forEach((zn) => {
        const f = zn.f || 0, top = this.base[f] + zn.h;
        for (let g = f + 1; g < this.F; g++) {
          if (this.base[g] >= top - 0.05) break;
          for (let z = zn.z0; z < zn.z1; z++) for (let x = zn.x0; x < zn.x1; x++) {
            const k = this.idx(x, z, g);
            if (this.cells[k] !== SOLID) { console.warn(`[level] ${zn.key} (floor ${f}) rises into an open cell at ${x},${z} floor ${g}`); continue; }
            this.cells[k] = VOID;
          }
        }
      });
    }
    this._outdoor();
  }

  /** outer tops of the columns of an openSky map (see the header). map.caps: [x0, z0, x1, z1, h] raises some */
  _caps() {
    const cap = this.capY = new Float32Array(this.WD).fill(this.groundY), top = this.base[this.F - 1];
    const room = new Float32Array(this.WD).fill(-Infinity), sky = new Uint8Array(this.WD);
    for (let f = 0; f < this.F; f++) for (let i = 0; i < this.WD; i++) {
      const k = f * this.WD + i; if (this.cells[k] !== AIR) continue;
      const zn = ZONES[this.zone[k]];
      if (zn.sky) sky[i] = 1; else room[i] = Math.max(room[i], this.base[f] + zn.h);
    }
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const i = z * W + x;
      if (sky[i]) { cap[i] = Infinity; continue; }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!this.inside(x + dx, z + dz)) continue;
        const j = i + dz * W + dx;
        cap[i] = Math.max(cap[i], room[j] + SLAB, sky[j] ? top + (this.map.parapet ?? PARAPET) : -Infinity);
      }
    }
    for (const [x0, z0, x1, z1, h] of this.map.caps || []) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = z * W + x; if (!sky[i]) cap[i] = Math.max(cap[i], h); }
  }

  /** relief maps: a column not under open sky ends at its block's (or the border wall's) height */
  _reliefCaps() {
    const cap = this.capY = new Float32Array(this.WD), bh = this.map.borderH ?? 3.2;
    for (let i = 0; i < this.WD; i++) {
      const b = this.blockOf[i], c = this.cells[i];
      cap[i] = c === AIR && ZONES[this.zone[i]].sky ? Infinity : b >= 0 ? this.blocks[b].h : this.solidH[i] || bh;
    }
  }
  /** relief maps: what a shot hits on a column */
  kindAt(x, z) {
    if (!this.inside(x, z)) return 'concrete';
    const i = z * W + x, b = this.blockOf[i];
    return (this.cells[i] === AIR ? ZONES[this.zone[i]].kind : b >= 0 && this.blocks[b].kind) || 'concrete';
  }

  /** building blocks, border walls and ground surfacing (outdoor maps; no-op indoors) */
  _outdoor() {
    const m = this.map, blocks = m.blocks || [];
    this.blocks = blocks;
    blocks.forEach((b, bi) => {
      for (let z = b.z0; z < b.z1; z++) for (let x = b.x0; x < b.x1; x++) {
        if (!this.inside(x, z)) continue;
        const i = this.idx(x, z), zi = this.zone[i];
        if (b.sea && this.cells[i] === AIR) continue;   // piers stand in the harbor
        this.blockOf[i] = bi;
        // the footprint is solid, except interior rooms (roofed zones) and carved doors/windows
        if (this.cells[i] === AIR && (zi < 0 || ZONES[zi].sky)) this.cells[i] = SOLID;
        if (this.cells[i] !== AIR) this.solidH[i] = b.h;
      }
    });
    // border walls: unclaimed solid cells touching open sky get the map's border height
    const bh = m.borderH ?? 3.2;
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const i = this.idx(x, z);
      if (this.cells[i] !== SOLID || this.blockOf[i] >= 0) continue;
      let sky = false;
      for (let dz = -1; dz <= 1 && !sky; dz++) for (let dx = -1; dx <= 1; dx++) {
        const nz = this.zoneOf(x + dx, z + dz);
        if (nz >= 0 && ZONES[nz].sky && this.cell(x + dx, z + dz) !== SOLID) { sky = true; break; }
      }
      if (sky) this.solidH[i] = bh;
    }
    (m.ground || []).forEach(([x0, z0, x1, z1, key], gi) => {
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (this.inside(x, z)) this.groundOf[this.idx(x, z)] = gi;
    });
  }

  /** does any 4-neighbour lie under open sky (door and window cells in an outer wall) */
  isSkyAdj(x, z) { return this.isSky(x + 1, z) || this.isSky(x - 1, z) || this.isSky(x, z + 1) || this.isSky(x, z - 1); }
  /** is the cell under open sky */
  isSky(x, z) { const zi = this.zoneOf(x, z); return zi >= 0 && !!ZONES[zi].sky && this.cell(x, z) !== SOLID; }

  /** open vertical interval at a cell [lo, hi]; null if solid */
  interval(x, z) {
    const c = this.cell(x, z);
    if (c === AIR) return [0, ZONES[this.zone[this.idx(x, z)]].h];
    if (c === DOOR) return [0, DOOR_H];
    if (c === WINDOW) return [SILL, HEAD];
    const sh = this.solidH[this.idx(x, z)];
    return sh > 0 ? [sh, SKY_TOP] : null;   // open air above a roof or border wall
  }

  // ------------------------------------------------------------------ geometry
  buildGeometry(mats, parent, vis = null) {
    // merge chunk: town maps use bigger chunks (many small materials, wide open views); indoor maps
    // are already cut into rooms, and one piece per room and material is the cheapest to draw
    const gb = new GeoBuilder(vis ? 64 : this.map.chunk ?? 12);
    this.gb = gb; gb.vis = vis;
    if (this.multi) gb.storeyOf = (y) => { let f = 0; for (let g = 1; g < this.F; g++) if (y >= this.base[g] - 0.4) f = g; return f; };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const wallMat = (zi) => mats.walls[ZONES[zi]?.wall || 'corridor'];
    const blocks = this.blocks, map = this.map;
    const tileOf = (m, d) => m.userData.tile ?? d;
    // outdoor: facade / roof of a solid cell, wall top seen from a neighbouring zone
    const facadeOf = (i) => { const b = this.blockOf[i]; return mats.facade?.[b >= 0 ? blocks[b].wall : map.borderWall] || mats.walls.corridor; };
    const roofOf = (i) => { const b = this.blockOf[i]; return mats[b >= 0 ? blocks[b].roof || 'roofTar' : map.borderTop || 'roofTar'] || mats.ceiling; };
    const sideTop = (i, nz) => (ZONES[nz].sky ? this.solidH[i] || ZONES[nz].h : ZONES[nz].h);
    const floorOf = (i, zn) => { const g = this.groundOf[i]; return mats[g >= 0 ? map.ground[g][4] : zn.floor]; };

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

    if (this.multi) { this._geoMulti(gb, mats, face, hface, wallMat, floorOf, tileOf, facadeOf, roofOf); return gb; }

    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const c = this.cell(x, z);
      const zi = this.zone[this.idx(x, z)];
      if (c === SOLID) {
        const i = this.idx(x, z), H = this.solidH[i];
        for (const [dx, dz] of dirs) {
          const nc = this.cell(x + dx, z + dz), nz = this.zoneOf(x + dx, z + dz);
          if (nc === AIR) {
            const m = ZONES[nz].sky ? facadeOf(i) : wallMat(nz);
            face(x, z, dx, dz, 0, sideTop(i, nz), m, tileOf(m, 2.4));
          } else if (nc === DOOR) face(x, z, dx, dz, 0, DOOR_H, mats.darkSteel, 1);
          else if (nc === WINDOW) face(x, z, dx, dz, SILL, HEAD, mats.painted.gray, 1);
          else if (H > 0 && this.inside(x + dx, z + dz)) {
            // a lower solid neighbour (block next to border, step in a roofline): close the gap
            const nh = this.solidH[this.idx(x + dx, z + dz)];
            if (nh < H) { const m = facadeOf(i); face(x, z, dx, dz, nh, H, m, tileOf(m, 2.4)); }
          }
        }
        if (H > 0) { const m = roofOf(i); hface(x, z, H, true, m, tileOf(m, 4)); }
      } else if (c === DOOR || c === WINDOW) {
        let top = 0;
        for (const [dx, dz] of dirs) if (this.cell(x + dx, z + dz) === AIR) top = Math.max(top, ZONES[this.zoneOf(x + dx, z + dz)].h);
        const lo = c === DOOR ? DOOR_H : HEAD;
        const i = this.idx(x, z), H = this.solidH[i] || (this.blockOf[i] >= 0 ? blocks[this.blockOf[i]].h : 0);
        for (const [dx, dz] of dirs) {
          const nc = this.cell(x + dx, z + dz), nz = this.zoneOf(x + dx, z + dz);
          if (nc === AIR) {
            const sky = ZONES[nz].sky, m = sky ? facadeOf(i) : wallMat(nz), t = tileOf(m, 2.4);
            face(x, z, dx, dz, lo, sky ? H || map.borderH || 3.2 : ZONES[nz].h, m, t);
            if (c === WINDOW) face(x, z, dx, dz, 0, SILL, m, t);
          }
        }
        hface(x, z, lo, false, c === DOOR ? mats.darkSteel : mats.painted.gray, 1);
        if (c === WINDOW) hface(x, z, SILL, true, mats.painted.gray, 1);
        if (c === DOOR) { const m = floorOf(i, ZONES[zi]); hface(x, z, 0, true, m, tileOf(m, 4)); }
        if (H > 0 && this.isSkyAdj(x, z)) { const m = roofOf(i); hface(x, z, H, true, m, tileOf(m, 4)); }
      } else if (c === AIR) {
        const zn = ZONES[zi], i = this.idx(x, z);
        const fm = floorOf(i, zn);
        hface(x, z, 0, true, fm, tileOf(fm, zn.floor === 'floorTile' ? 1.2 : zn.floor === 'floorDiamond' ? 1.0 : 4));
        if (!zn.sky) {
          hface(x, z, zn.h, false, mats.ceiling, 4);
          // an interior under a building block: the roof sits on top of it
          const b = this.blockOf[i];
          if (b >= 0) { const m = roofOf(i); hface(x, z, blocks[b].h, true, m, tileOf(m, 4)); }
        }
      }
    }
    return gb;
  }

  /**
   * Stacked-floor geometry. Every open cell draws, toward each neighbour, the parts of its own span
   * that no open span of the neighbouring column covers: walls, lintels over doors, window jambs,
   * slab edges and shaft walls all fall out of that one rule. Stair zones get treads and risers.
   */
  _geoMulti(gb, mats, face, hface, wallMat, floorOf, tileOf, facadeOf, roofOf) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], blocks = this.blocks;
    const rel = this.relief, low = (zn, f) => this.base[f] + (rel ? Math.min(0, zn.ramp.y0 || 0, zn.ramp.y1) : 0);
    const cover = (x, z) => {
      const out = [];
      if (rel && this.inside(x, z)) { const i = z * W + x, b = this.blockOf[i]; if (this.cells[i] === AIR ? ZONES[this.zone[i]].bare : b >= 0 && blocks[b].bare) return [[-100, SKY_TOP]]; }
      for (let f = 0; f < this.F; f++) {
        const s = this.span(x, z, f); if (!s) continue;
        const zn = ZONES[this.zoneOf(x, z, f)];
        out.push([this.cell(x, z, f) === AIR && (zn?.ramp || zn?.bare) ? (zn.ramp ? low(zn, f) : this.base[f]) : s[0], s[1]]);   // a stair column is closed by its own steps, a bare zone by its props
      }
      if (this.capY) { const c = this.capAt(x, z); if (c < Infinity) out.push([c, SKY_TOP]); }
      return out;
    };
    const minus = (lo, hi, cov) => {
      let parts = [[lo, hi]];
      for (const [a, b] of cov) {
        const next = [];
        for (const [p, q] of parts) {
          if (b <= p || a >= q) { next.push([p, q]); continue; }
          if (a > p) next.push([p, a]);
          if (b < q) next.push([b, q]);
        }
        parts = next;
      }
      return parts.filter(([p, q]) => q - p > 0.01);
    };
    for (let f = 0; f < this.F; f++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const c = this.cell(x, z, f);
      if (c !== AIR && c !== DOOR && c !== WINDOW) continue;
      const i = this.idx(x, z), zi = this.zoneOf(x, z, f), zn = ZONES[zi], s = this.span(x, z, f);
      const ramp = c === AIR && !!zn.ramp, hi = s[1], lo = ramp ? low(zn, f) : rel && c === AIR && zn.bare && zn.sky ? Math.min(s[0], this.base[f]) : s[0];   // under a landing or a plate on posts the walls go on down to the yard
      const wm = c === DOOR ? mats.darkSteel : c === WINDOW ? mats.painted.gray : wallMat(zi);
      const wt = c === AIR ? tileOf(wm, 2.4) : 1;
      for (const [dx, dz] of dirs) {
        let m = wm, t = wt;
        if (rel && zn.sky && c === AIR && this.inside(x + dx, z + dz)) {   // out in the open the neighbour's own side shows, not this zone's wall
          const j = (z + dz) * W + x + dx, n = this.cells[j] === AIR ? ZONES[this.zone[j]] : null;
          m = n?.sky ? mats[n.side] || facadeOf(j) : facadeOf(j); t = tileOf(m, 2.4);
        }
        for (const [y0, y1] of minus(lo, hi, cover(x + dx, z + dz))) face(x + dx, z + dz, -dx, -dz, y0, y1, m, t);
      }
      if (!ramp && !(zn.bare && c === AIR)) {   // bare: the props are the floor (a train standing on its track)
        const fm = c === WINDOW ? mats.painted.gray : floorOf(i, zn);
        hface(x, z, s[0], true, fm, c === WINDOW ? 1 : tileOf(fm, zn.floor === 'floorTile' ? 1.2 : zn.floor === 'floorDiamond' ? 1.0 : 4));
      }
      else if (rel && zn.sky) { const m = mats[this.groundOf[i] >= 0 ? this.map.ground[this.groundOf[i]][4] : zn.under || 'asphalt']; hface(x, z, 0, true, m, tileOf(m, 4)); }   // the yard under stairs, wagons and plates
      if (c === AIR && zn.sky) continue;
      const cm = c === DOOR ? mats.darkSteel : c === WINDOW ? mats.painted.gray : mats[zn.ceil] || mats.ceiling;
      hface(x, z, hi, false, cm, c === AIR ? tileOf(cm, 4) : 1);
    }
    // openSky: the outside of the building. Tops of the columns not under a sky zone, and the
    // facade each one shows a lower neighbour
    if (this.openSky) {
      const O = this.map.outside || {}, fac = mats.walls[O.wall] || mats.walls.corridor;
      const roof = mats[O.roof] || mats.ceiling, coping = mats[O.coping] || roof, top = this.base[this.F - 1];
      gb.forceStorey = this.F - 1;   // the outside is only ever seen from the roof
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        const c = this.capAt(x, z); if (c === Infinity) continue;
        const m = c > top && c < top + 1.5 ? coping : roof;
        if (c > this.groundY + 0.01) hface(x, z, c, true, m, tileOf(m, 4));   // the street itself belongs to the city backdrop
        for (const [dx, dz] of dirs) for (const [y0, y1] of minus(c, SKY_TOP, cover(x + dx, z + dz))) face(x + dx, z + dz, -dx, -dz, y0, y1, fac, tileOf(fac, 2.4));
      }
      gb.forceStorey = undefined;
    }
    // relief: roofs and wall tops, and the taller neighbours' sides above them
    if (rel) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const i = z * W + x, c = this.capY[i], b = this.blockOf[i]; if (c === Infinity) continue;
      if (b >= 0 && blocks[b].bare) {   // containers stand on the yard: it runs in under their edge
        if (!blocks[b].sea && dirs.some(([dx, dz]) => this.cell(x + dx, z + dz) !== SOLID)) { const m = mats[this.groundOf[i] >= 0 ? this.map.ground[this.groundOf[i]][4] : 'asphalt']; hface(x, z, 0, true, m, tileOf(m, 4)); }
        continue;
      }
      if (b < 0 && !this.solidH[i]) continue;   // deep inside the border: never seen
      if (!blocks[b]?.sea) { const m = roofOf(i); hface(x, z, c, true, m, tileOf(m, 4)); }
      for (const [dx, dz] of dirs) {
        if (!this.inside(x + dx, z + dz)) continue;
        const j = (z + dz) * W + x + dx; if (this.blockOf[j] < 0 && !this.solidH[j] && this.cells[j] === SOLID) continue;
        const zn = this.cells[j] === AIR ? ZONES[this.zone[j]] : null, m = zn?.side ? mats[zn.side] : blocks[b]?.sea ? mats[this.map.quayWall] || facadeOf(j) : facadeOf(j);
        for (const [y0, y1] of minus(c, SKY_TOP, cover(x + dx, z + dz))) face(x + dx, z + dz, -dx, -dz, y0, y1, m, tileOf(m, 2.4));
      }
    }
    for (const zn of ZONES) if (zn.ramp && !zn.bare) this._stairs(gb, zn, mats, floorOf, tileOf);
  }

  /** treads and risers for a ramp zone (collision stays the smooth ramp through the tread centres) */
  _stairs(gb, zn, mats, floorOf, tileOf) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const f = zn.f || 0, B = this.base[f], r = zn.ramp, X = r.axis === 'x';
    const y0 = B + (r.y0 || 0), y1 = B + r.y1, R = y1 - y0;
    const n = Math.max(1, Math.round(Math.abs(R) / 0.175)), run = (r.b - r.a) / n;
    const c0 = X ? zn.x0 : zn.z0, c1 = X ? zn.x1 : zn.z1;      // along the flight
    const w0 = X ? zn.z0 : zn.x0, w1 = X ? zn.z1 : zn.x1;      // across it
    const m = mats[zn.stairMat] || floorOf(this.idx(zn.x0, zn.z0), zn), t = tileOf(m, 1.2);
    // axis-aligned rectangles in flight coordinates (u along, w across)
    const top = (ua, ub, y) => {
      const u0 = Math.min(ua, ub), u1 = Math.max(ua, ub);
      if (u1 - u0 < 1e-3) return;
      if (X) gb.quad(V(u0, y, w1), V(u1, y, w1), V(u1, y, w0), V(u0, y, w0), V(0, 1, 0), m, t);
      else gb.quad(V(w0, y, u1), V(w1, y, u1), V(w1, y, u0), V(w0, y, u0), V(0, 1, 0), m, t);
    };
    const riser = (u, ya, yb, sgn) => {   // a vertical face across the flight at u, facing sgn along it
      if (yb - ya < 1e-3) return;
      if (X) { if (sgn > 0) gb.quad(V(u, ya, w1), V(u, ya, w0), V(u, yb, w0), V(u, yb, w1), V(1, 0, 0), m, t); else gb.quad(V(u, ya, w0), V(u, ya, w1), V(u, yb, w1), V(u, yb, w0), V(-1, 0, 0), m, t); }
      else if (sgn > 0) gb.quad(V(w0, ya, u), V(w1, ya, u), V(w1, yb, u), V(w0, yb, u), V(0, 0, 1), m, t);
      else gb.quad(V(w1, ya, u), V(w0, ya, u), V(w0, yb, u), V(w1, yb, u), V(0, 0, -1), m, t);
    };
    const side = (wSide, ua, ub, yb) => {   // the flight's open side: closes the step from the storey floor
      const u0 = Math.min(ua, ub), u1 = Math.max(ua, ub), out = wSide === w0 ? -1 : 1;
      const cx = X ? Math.floor((u0 + u1) / 2) : (out < 0 ? w0 - 1 : w1), cz = X ? (out < 0 ? w0 - 1 : w1) : Math.floor((u0 + u1) / 2);
      if (this.cell(cx, cz, f) === SOLID || yb - B < 1e-3) return;
      if (X) { if (out > 0) gb.quad(V(u0, B, wSide), V(u1, B, wSide), V(u1, yb, wSide), V(u0, yb, wSide), V(0, 0, 1), m, t); else gb.quad(V(u1, B, wSide), V(u0, B, wSide), V(u0, yb, wSide), V(u1, yb, wSide), V(0, 0, -1), m, t); }
      else if (out > 0) gb.quad(V(wSide, B, u1), V(wSide, B, u0), V(wSide, yb, u0), V(wSide, yb, u1), V(1, 0, 0), m, t);
      else gb.quad(V(wSide, B, u0), V(wSide, B, u1), V(wSide, yb, u1), V(wSide, yb, u0), V(-1, 0, 0), m, t);
    };
    const dir = Math.sign(r.b - r.a);
    // landings at either end of the flight inside the zone
    const uLo = dir > 0 ? c0 : c1, uHi = dir > 0 ? c1 : c0;
    top(uLo, r.a, y0); top(r.b, uHi, y1);
    for (const ws of [w0, w1]) { side(ws, uLo, r.a, y0); side(ws, r.b, uHi, y1); }
    let prevY = y0;
    if (r.smooth) {   // one fallen slab instead of steps
      const L = Math.abs(r.b - r.a), nl = V(X ? -dir * R : 0, L, X ? 0 : -dir * R).normalize(), at = (u, w) => { const y = y0 + R * (u - r.a) / (r.b - r.a); return X ? V(u, y, w) : V(w, y, u); }, lo = Math.min(r.a, r.b), hi = Math.max(r.a, r.b);
      if (X) gb.quad(at(lo, w1), at(hi, w1), at(hi, w0), at(lo, w0), nl, m, t); else gb.quad(at(hi, w0), at(hi, w1), at(lo, w1), at(lo, w0), nl, m, t);
    } else for (const { k, ua, ub, y: ya } of this.stairTreads(zn)) {
      top(ua, ub, ya);
      if (k > 0) riser(ua, Math.min(prevY, ya), Math.max(prevY, ya), R > 0 ? -dir : dir);
      for (const ws of [w0, w1]) side(ws, ua, ub, ya);
      prevY = ya;
    }
    // a flight that stands free in a room: close its back, under the top step
    const up = R > 0 ? dir : -dir, uTop = R > 0 ? uHi : uLo, wMid = Math.floor((w0 + w1) / 2), uOut = up > 0 ? uTop : uTop - 1;
    const back = this.span(X ? uOut : wMid, X ? wMid : uOut, f);
    if (back) riser(uTop, back[0], Math.max(y0, y1), up);
    void run; void n;
  }

  /** the treads of a ramp zone along its flight: {k, ua, ub (flight coordinate), y (world)} */
  stairTreads(zn) {
    const r = zn.ramp, B = this.base[zn.f || 0], y0 = B + (r.y0 || 0), R = B + r.y1 - y0;
    const n = Math.max(1, Math.round(Math.abs(R) / 0.175)), run = (r.b - r.a) / n, out = [];
    for (let k = 0; k <= n; k++) out.push({ k, ua: k === 0 ? r.a : r.a + (k - 0.5) * run, ub: k === n ? r.b : r.a + (k + 0.5) * run, y: y0 + (k * R) / n });
    return out;
  }

  // ------------------------------------------------------------------ colliders
  addBox(min, max, opts = {}) {
    const b = { min: min.clone(), max: max.clone(), kind: opts.kind || 'metal', nav: opts.nav !== false, solid: opts.solid !== false, noDecal: !!opts.noDecal, porous: opts.porous, id: this.boxes.length };
    if (opts.ground) this.hasGround = true;   // walkable surface props: zombies follow their height
    this.boxes.push(b);
    const x0 = Math.floor(min.x / 4), x1 = Math.floor(max.x / 4), z0 = Math.floor(min.z / 4), z1 = Math.floor(max.z / 4);
    for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
      const k = gx + ',' + gz;
      if (!this.boxGrid.has(k)) this.boxGrid.set(k, []);
      this.boxGrid.get(k).push(b);
    }
    return b;
  }

  removeBox(b) {
    b.solid = false; b.removed = true;
    for (const l of this.boxGrid.values()) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); }
  }

  /** seal / unseal an inclusive cell rectangle (runtime doors) */
  setSealed(x0, z0, x1, z1, on, f = 0) {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (this.inside(x, z)) this.sealed[this.idx(x, z, f)] = on ? 1 : 0;
    this.navVersion++;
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
      if (!b.nav) continue;
      if (!this.multi && (b.max.y < 0.45 || b.min.y > 1.6)) continue;
      const x0 = Math.floor(b.min.x), x1 = Math.floor(b.max.x - 1e-4), z0 = Math.floor(b.min.z), z1 = Math.floor(b.max.z - 1e-4);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        if (!this.inside(x, z)) continue;
        const ox = Math.min(b.max.x, x + 1) - Math.max(b.min.x, x);
        const oz = Math.min(b.max.z, z + 1) - Math.max(b.min.z, z);
        if (ox * oz <= 0.3) continue;
        if (!this.multi) { this.blocked[this.idx(x, z)] = 1; continue; }
        // stacked maps: block the cell on every storey the box stands in at body height
        for (let f = 0; f < this.F; f++) {
          const g = this.floorH(x + 0.5, z + 0.5, f);
          if (b.max.y - g >= 0.45 && b.min.y - g <= 1.6) this.blocked[this.idx(x, z, f)] = 1;
        }
      }
    }
    if (this.multi) this._finalizeFit();
  }

  /**
   * Stacked maps are furnished densely: props that each cover little of a cell can still close the gap
   * between them. A fine grid (FIT samples a metre) marks where a standing body fits; links between
   * cells no body can pass are shut, cells without room are blocked, and every cell gets a standing point
   * clear of its props.
   */
  _finalizeFit() {
    const S = FIT, FW = W * S, FD = D * S, R = 0.34, CORE = 0.2, n = FW * FD;   // fit: 1 a body fits, 2 it leans on something, 0 it is inside
    const fit = this.fit = new Uint8Array(this.F * n).fill(1);
    this.tight = new Uint8Array(this.F * this.WD); this.spot = new Float32Array(this.F * this.WD * 2).fill(0.5);
    const ramp = (x, z, f) => { const zi = this.zoneOf(x, z, f); return zi >= 0 && !!ZONES[zi].ramp; };
    const stamp = (f, x0, z0, x1, z1, test) => {
      const i0 = Math.max(0, Math.floor((x0 - R) * S)), i1 = Math.min(FW - 1, Math.ceil((x1 + R) * S)), j0 = Math.max(0, Math.floor((z0 - R) * S)), j1 = Math.min(FD - 1, Math.ceil((z1 + R) * S));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = (i + 0.5) / S, pz = (j + 0.5) / S, dx = px - Math.max(x0, Math.min(px, x1)), dz = pz - Math.max(z0, Math.min(pz, z1));
        const d2 = dx * dx + dz * dz, q = f * n + j * FW + i;
        if (d2 < R * R && fit[q] && (!test || test(Math.floor(px), Math.floor(pz)))) fit[q] = d2 < CORE * CORE ? 0 : 2;
      }
    };
    for (let f = 0; f < this.F; f++) {
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const c = this.cell(x, z, f); if (c === SOLID || c === WINDOW) stamp(f, x, z, x + 1, z + 1); }
      for (const b of this.boxes) {
        if (!b.solid || b.ground || (!this.relief && (b.max.y < this.base[f] || b.min.y > this.base[f] + 6))) continue;
        stamp(f, b.min.x, b.min.z, b.max.x, b.max.z, (x, z) => { if (ramp(x, z, f)) return false; const g = this.floorH(x + 0.5, z + 0.5, f); return b.max.y - g > 0.25 && b.min.y - g < 1.6; });
      }
    }
    const seen = new Int32Array(n).fill(-1), stack = []; let id = 0;
    for (let f = 0; f < this.F; f++) {
      const o = f * n; seen.fill(-1);
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        if (!this.walkable(x, z, f) || ramp(x, z, f)) continue;
        const c = f * this.WD + z * W + x; let best = 1e9, room = 0;
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
          if (fit[o + (z * S + j) * FW + x * S + i] !== 1) continue; room++;
          const u = (i + 0.5) / S, v = (j + 0.5) / S, d = (u - 0.5) ** 2 + (v - 0.5) ** 2;
          if (d < best) { best = d; this.spot[c * 2] = u; this.spot[c * 2 + 1] = v; }
        }
        if (room === S * S || best < 0.02) this.spot[c * 2] = this.spot[c * 2 + 1] = 0.5;
        if (!room) this.blocked[c] = 1;
      }
      // a link is open when a body can get from standing room in one cell to standing room in the next
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) for (let k = 0; k < 2; k++) {
        const nx = x + (k ? 0 : 1), nz = z + (k ? 1 : 0);
        if (this.relief) {   // stairs and ramps of a yard have rails or an edge along them: on and off at the ends only
          const a = this.zoneOf(x, z, f), b = this.zoneOf(nx, nz, f), r = ZONES[a]?.ramp || ZONES[b]?.ramp;
          if (r && a !== b && (r.axis === 'x') === !!k) { this.tight[f * this.WD + z * W + x] |= 1 << k; continue; }
        }
        if (!this.walkable(x, z, f) || !this.walkable(nx, nz, f) || ramp(x, z, f) || ramp(nx, nz, f)) continue;
        const i0 = Math.max(0, x * S - S / 2), i1 = Math.min(FW, (nx + 1) * S + S / 2), j0 = Math.max(0, z * S - S / 2), j1 = Math.min(FD, (nz + 1) * S + S / 2);
        let open = false; id++; stack.length = 0;
        for (let j = z * S; j < z * S + S; j++) for (let i = x * S; i < x * S + S; i++) if (fit[o + j * FW + i] === 1) { seen[j * FW + i] = id; stack.push(j * FW + i); }
        while (stack.length && !open) {
          const q = stack.pop(), i = q % FW, j = (q / FW) | 0;
          if (i >= nx * S && i < nx * S + S && j >= nz * S && j < nz * S + S) { open = true; break; }
          for (let e = 0; e < 4; e++) {
            const u = i + (e === 0) - (e === 1), v = j + (e === 2) - (e === 3), w = v * FW + u;
            if (u < i0 || v < j0 || u >= i1 || v >= j1 || seen[w] === id || fit[o + w] !== 1) continue;
            seen[w] = id; stack.push(w);
          }
        }
        if (!open || !this.straight(x, z, nx, nz, f)) this.tight[f * this.WD + z * W + x] |= 1 << k;
      }
      // pockets of a few cells that nothing can walk into (behind a bed, say) are not floor: whoever ends
      // up there is approached from the nearest cell outside
      const done = new Uint8Array(this.WD);
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        if (done[z * W + x] || !this.walkable(x, z, f)) continue;
        const comp = [[x, z]]; done[z * W + x] = 1; let stairs = false;
        for (let q = 0; q < comp.length; q++) {
          const [cx, cz] = comp[q];
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx, nz = cz + dz;
            if (!this.inside(nx, nz)) continue;
            if (ramp(nx, nz, f) || ramp(cx, cz, f)) stairs = true;
            if (done[nz * W + nx] || !this.walkable(nx, nz, f) || !this.passable(cx, cz, dx, dz, f)) continue;
            done[nz * W + nx] = 1; comp.push([nx, nz]);
          }
        }
        if (comp.length < 6 && !stairs) for (const [cx, cz] of comp) this.blocked[f * this.WD + cz * W + cx] = 1;
      }
    }
  }

  /** bodies walk from standing point to standing point in a straight line: nothing solid may be in it */
  straight(x, z, nx, nz, f = 0) {
    if (!this.fit) return true;
    const a = this.spotIn(x, z, f, _sa), b = this.spotIn(nx, nz, f, _sb), n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * FIT * 1.5);
    for (let i = 0; i <= n; i++) if (!this.fits(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, f)) return false;
    return true;
  }

  /** can a body step from a cell to its straight neighbour (dx, dz) on the same storey? */
  passable(x, z, dx, dz, f = 0) {
    if (!this.tight) return true;
    if (dx < 0 || dz < 0) { x += dx; z += dz; }
    return !(this.tight[f * this.WD + z * W + x] & (dx ? 1 : 2));
  }

  /** standing room at a point: 1 a body fits, 2 it would lean on something, 0 it would be inside (always 1 on single-storey maps) */
  fits(px, pz, f = 0) {
    if (!this.fit) return 1;
    const i = Math.floor(px * FIT), j = Math.floor(pz * FIT);
    return i >= 0 && j >= 0 && i < W * FIT && j < D * FIT ? this.fit[f * this.WD * FIT * FIT + j * W * FIT + i] : 0;
  }

  /** where to stand in a cell: its centre, or the nearest point clear of props */
  spotIn(x, z, f, out) { const c = (f * this.WD + z * W + x) * 2; out.x = x + (this.spot ? this.spot[c] : 0.5); out.z = z + (this.spot ? this.spot[c + 1] : 0.5); return out; }

  walkable(x, z, f = 0) {
    const c = this.cell(x, z, f), i = f * this.WD + z * W + x;
    return (c === AIR || c === DOOR) && !this.blocked[i] && !this.sealed[i];
  }

  /** is the cell part of a stair or ramp */
  isRamp(x, z, f = 0) { const zi = this.zoneOf(x, z, f); return zi >= 0 && !!ZONES[zi].ramp; }

  /** resolve a vertical cylinder against walls and props. Returns true if collided. */
  collide(pos, radius, height, stepUp = 0.4) {
    let hit = false;
    const cx = Math.floor(pos.x), cz = Math.floor(pos.z);
    if (this.multi) {
      // a column blocks unless one of its open spans holds the body (feet within a step of its floor)
      for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
        const qx = Math.max(x, Math.min(pos.x, x + 1)), qz = Math.max(z, Math.min(pos.z, z + 1));
        if ((qx - pos.x) ** 2 + (qz - pos.z) ** 2 >= radius * radius) continue;
        let open = false;
        for (let f = this.F - 1; f >= 0 && !open; f--) {
          const s = this.span(x, z, f, qx, qz);
          if (s && this.cells[this.idx(x, z, f)] !== WINDOW && pos.y >= s[0] - Math.max(stepUp, RAMP_TOL) && pos.y + Math.min(height, 0.9) <= s[1]) open = true;   // ceilings are handled by the mover, not as walls
        }
        if (!open && this._pushOut(pos, radius, x, z, x + 1, z + 1)) hit = true;
      }
    } else for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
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
    let g = this.multi ? this.floorH(x, z, this.floorAt(x, footY, z)) : 0;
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
    if (this.multi) return this._raycastMulti(o, d, maxT, opts);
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
    const hb = this.raycastBoxes(o, d, limit, opts);
    if (hb) best = hb;
    if (best) best.point = o.clone().addScaledVector(d, best.t);
    return best;
  }

  /** stacked-floor ray: grid DDA where each column is the open span holding the ray's height */
  _raycastMulti(o, d, maxT, opts = {}) {
    let best = null;
    let x = Math.floor(o.x), z = Math.floor(o.z);
    const sx = d.x > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
    const tdx = d.x !== 0 ? Math.abs(1 / d.x) : Infinity, tdz = d.z !== 0 ? Math.abs(1 / d.z) : Infinity;
    let tmx = d.x !== 0 ? ((sx > 0 ? x + 1 : x) - o.x) / d.x : Infinity;
    let tmz = d.z !== 0 ? ((sz > 0 ? z + 1 : z) - o.z) / d.z : Infinity;
    let t = 0, axis = -1;
    for (let it = 0; it < 600; it++) {
      const px = o.x + d.x * t, pz = o.z + d.z * t, y = o.y + d.y * t;
      // a point exactly on a cell edge: sample just inside the cell being entered
      const ix = Math.min(x + 1 - 1e-4, Math.max(x + 1e-4, px)), iz = Math.min(z + 1 - 1e-4, Math.max(z + 1e-4, pz));
      const s = this.spanAt(x, z, y, ix, iz);
      if (!s) {
        const n = new THREE.Vector3();
        if (axis === 0) n.x = -sx; else if (axis === 1) n.z = -sz; else n.y = 1;
        best = { t, normal: n, kind: this.relief ? this.kindAt(x, z) : 'concrete', world: true };
        break;
      }
      const f = s[2], hi = s[1], open = s[3], lo = s[0];
      const tNext = Math.min(tmx, tmz), tEnd = Math.min(tNext, maxT);
      // floor (flat or a ramp: height is linear inside a cell, so is the ray's clearance)
      const ex = Math.min(x + 1 - 1e-4, Math.max(x + 1e-4, o.x + d.x * tEnd)), ez = Math.min(z + 1 - 1e-4, Math.max(z + 1e-4, o.z + d.z * tEnd));
      const c0 = y - lo, c1 = o.y + d.y * tEnd - (open ? lo : this._spanLo(x, z, f, ex, ez));
      if (c1 < 0 && c0 >= -1e-4) {
        const tl = t + (tEnd - t) * (c0 / Math.max(1e-6, c0 - c1));
        best = { t: tl, normal: open ? new THREE.Vector3(0, 1, 0) : this._floorNormal(x, z, f), kind: this.relief && this.kindAt(x, z) !== 'concrete' ? this.kindAt(x, z) : 'floor', world: true }; break;
      }
      if (d.y > 0) {
        const th = (hi - o.y) / d.y;
        if (hi === SKY_TOP && th <= tEnd) break;   // off into the sky: nothing to hit
        if (th >= t && th <= tEnd) { best = { t: th, normal: new THREE.Vector3(0, -1, 0), kind: 'concrete', world: true }; break; }
      }
      if (tNext >= maxT) break;
      t = tNext;
      if (tmx < tmz) { x += sx; tmx += tdx; axis = 0; } else { z += sz; tmz += tdz; axis = 1; }
    }
    const limit = best ? best.t : maxT;
    const hb = this.raycastBoxes(o, d, limit, opts);
    if (hb) best = hb;
    if (best) best.point = o.clone().addScaledVector(d, best.t);
    return best;
  }
  _spanLo(x, z, f, px, pz) { const s = this.span(x, z, f, px, pz); return s ? s[0] : -1e9; }
  _floorNormal(x, z, f) {
    const zn = ZONES[this.zoneOf(x, z, f)], r = zn?.ramp;
    if (!r || this.cell(x, z, f) !== AIR) return new THREE.Vector3(0, 1, 0);
    const k = (r.y1 - (r.y0 || 0)) / (r.b - r.a);
    return r.axis === 'x' ? new THREE.Vector3(-k, 1, 0).normalize() : new THREE.Vector3(0, 1, -k).normalize();
  }

  /** opts.bullet: porous boxes (open frames: gurneys, chairs, railings) stop only that fraction of bullets */
  raycastBoxes(o, d, maxT, opts = {}) {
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
        if (opts.bullet && b.porous !== undefined && Math.random() >= b.porous) continue;
        const r = rayBox(o, d, b.min, b.max);
        if (r && r.t >= 0 && r.t < bestT) { bestT = r.t; best = { t: r.t, normal: r.n, kind: b.kind, world: true, box: b }; }
      }
    }
    return best;
  }

  /** 2D line of sight over the grid (eye height considered for windows) */
  los(ax, az, bx, bz, y = 1.5, ya = 0, yb = ya) {
    if (this.multi) return this.los3(ax, ya + y, az, bx, yb + y, bz);
    const dx = bx - ax, dz = bz - az, dist = Math.hypot(dx, dz);
    const n = Math.ceil(dist * 3);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = Math.floor(ax + dx * t), z = Math.floor(az + dz * t);
      const c = this.cell(x, z);
      if (c === SOLID || this.sealed[z * W + x]) return false;
      if (c === WINDOW && (y < SILL || y > HEAD)) return false;
    }
    return true;
  }

  /** 3D line of sight between world points over the cell grid (stacked floors; props ignored) */
  los3(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, dist = Math.hypot(dx, dy, dz);
    const n = Math.ceil(dist * 3);
    for (let i = 1; i < n; i++) {
      const t = i / n, px = ax + dx * t, py = ay + dy * t, pz = az + dz * t;
      const x = Math.floor(px), z = Math.floor(pz);
      const s = this.spanAt(x, z, py, px, pz);
      if (!s || (!s[3] && this.sealed[this.idx(x, z, s[2])])) return false;
    }
    return true;
  }

  /**
   * Which storeys can be seen from each zone (stacked maps): zone index -> bit mask of floors, bit 30
   * = open sky. Sight only changes storey through a zone that spans two of them (stair flights, an
   * atrium), so each zone is tested against those with sampled sight lines; zones that touch one
   * always count, and a zone that sees any part of one counts as seeing all of its storeys: the
   * sliver of upper wall visible through a far door is too thin for sampling to find. Sky the same
   * way: whoever sees a stair flight that sees the sky, sees the sky.
   */
  storeySight(rays = 260) {
    const seen = new Int32Array(ZONES.length), F = this.F, B = this.base;
    let s = 9781; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const top = (zn) => (zn.sky ? SKY_TOP : B[zn.f || 0] + zn.h);
    const near = (a, b) => a.x0 <= b.x1 + 1 && b.x0 <= a.x1 + 1 && a.z0 <= b.z1 + 1 && b.z0 <= a.z1 + 1;
    const pt = (zn, lo, hi) => { const x = zn.x0 + R() * (zn.x1 - zn.x0), z = zn.z0 + R() * (zn.z1 - zn.z0), y0 = Math.max(lo, B[zn.f || 0] + Level.lift(zn, x, z) + 0.1); return [x, y0 + R() * Math.max(0, hi - y0), z]; };
    const spans = ZONES.filter((zn) => !zn.sky && (zn.f || 0) < F - 1 && top(zn) > B[(zn.f || 0) + 1] + 0.05), skies = ZONES.filter((zn) => zn.sky);
    const look = (zn, tgt, lo, hi) => {
      const y = B[zn.f || 0];
      for (let i = 0; i < rays; i++) {
        const a = pt(zn, y, y + 0.1), b = pt(tgt, lo, hi); a[1] = y + Level.lift(zn, a[0], a[2]) + 0.2 + R() * 2;
        if (this.los3(a[0], a[1], a[2], b[0], b[1], b[2])) return true;
      }
      return false;
    };
    const via = ZONES.map(() => []);
    ZONES.forEach((zn, i) => {
      const f = zn.f || 0; let m = 1 << f;
      for (let g = f + 1; g < F && B[g] < top(zn); g++) m |= 1 << g;
      if (zn.sky) { m |= 1 << 30; for (const S of skies) m |= 1 << (S.f || 0); }   // a crater opens the storey under the street
      for (const P of spans) {
        const pf = P.f || 0; let pt1 = pf; while (pt1 + 1 < F && B[pt1 + 1] < top(P) - 0.05) pt1++;
        if (P !== zn && f >= pf && f <= pt1 && near(zn, P)) { for (let g = pf; g <= pt1; g++) m |= 1 << g; via[i].push(P); continue; }
        let all = 0; for (let g = pf; g <= pt1; g++) all |= 1 << g;
        if (P !== zn && look(zn, P, B[pf], top(P))) { m |= all; via[i].push(P); }
      }
      if (!zn.sky) for (const S of skies) if (!(m >> 30 & 1) && ((S.f === f && near(zn, S) && !zn.ramp) || look(zn, S, B[S.f], B[S.f] + 4))) m |= 1 << 30 | 1 << S.f;
      seen[i] = m;
    });
    const sky = seen.map((m) => (m >> 30 & 1 ? m & (1 << 30 | 1 << F - 1) : 0));
    ZONES.forEach((zn, i) => { for (const P of via[i]) seen[i] |= sky[ZONES.indexOf(P)]; });
    return seen;
  }
  /** the storey mask at a camera position (doorways join the rooms on both sides) */
  sightAt(seen, px, py, pz) {
    const f = this.floorAt(px, py, pz), x = Math.floor(px), z = Math.floor(pz), c = this.cell(x, z, f);
    let m = 0;
    if (c === AIR) m = seen[this.zoneOf(x, z, f)];
    else if (c === DOOR || c === WINDOW) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.cell(x + dx, z + dz, f) === AIR) m |= seen[this.zoneOf(x + dx, z + dz, f)];
    return m || -1;   // anywhere odd (a debug camera inside a slab): show everything
  }

  /** walk-line test (no windows, no blocked cells) on floor f */
  walkLine(ax, az, bx, bz, f = 0) {
    const dx = bx - ax, dz = bz - az, dist = Math.hypot(dx, dz);
    const n = Math.ceil(dist * 3);
    if (this.multi) {
      let h = this.floorH(ax, az, f);
      const m = n * 2;
      for (let i = 1; i <= m; i++) {
        const t = i / m, px = ax + dx * t, pz = az + dz * t;
        // it may start leaning on a prop (and slide off it) and end against one; in between a body has to fit
        if ((1 - t) * dist > 0.5) { const q = this.fits(px, pz, f); if (!q || q === 2 && t * dist > 0.5) return false; }
        if (i & 1) continue;
        if (!this.walkable(Math.floor(px), Math.floor(pz), f)) return false;
        const g = this.floorH(px, pz, f); if (Math.abs(g - h) > 0.4) return false; h = g;
      }
      return true;
    }
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (!this.walkable(Math.floor(ax + dx * t), Math.floor(az + dz * t))) return false;
    }
    return true;
  }
}

const _inv = new THREE.Vector3();
const _sp = [0, 0, 0, 0], _sa = { x: 0, z: 0 }, _sb = { x: 0, z: 0 };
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
