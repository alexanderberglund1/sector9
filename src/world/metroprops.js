// Subway kit (Chapter 3, Under the City): the train, the track, tunnel lining and station furniture.
// The models are built in Blender (tools/blender/metrocar.py, metroset.py) and merged into the rooms like every
// other prop. A car is 17 m long and 2.9 m wide, floor 1.05 m over the trackbed, level with the platform; the map
// gives it a strip of raised cells to stand on (bare: the model is its floor). Without the files plain boxes stand in.
import * as THREE from 'three';
import { WardKit } from './wardprops.js';
import { TownKit } from './townprops.js';
import { modelFile } from '../weapons/modelfile.js';
import { METRO, CARDS } from './metroart.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), ONE = V(1, 1, 1);

export const CAR = { L: 17, H: 2.35, floor: 1.05, doors: [3.5, 8.5, 13.5], doorW: 1.5, cab: 15.2 };
const HW = 1.44, T = 0.1, GW = 0.8;   // half width, wall, half width of the gangway between cars: a brute has to fit
const CLEAR = new Set(['glass', 'lamp', 'lampR', 'headlamp', 'taillamp']);

export class MetroKit extends WardKit {
  constructor(kit) {
    super(kit);
    this.sets = {};
    for (const f of ['metrocar', 'metroset']) for (const m of modelFile(f) || []) (this.sets[m.part] ||= []).push(m);
  }
  get town() { return this._town ||= new TownKit(this.kit); }

  /** axis-aligned box by its corners; o.col false = no collider */
  slab(x0, y0, z0, x1, y1, z1, mat, o = {}) { this.kit.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, o); }
  /** collider only, by its corners; without the model it is drawn too */
  solid(x0, y0, z0, x1, y1, z1, o = {}) {
    this.level.addBox(V(x0, y0, z0), V(x1, y1, z1), { kind: 'metal', ...o });
    if (!this.sets.shell && !o.porous) this.slab(x0, y0, z0, x1, y1, z1, this.M.painted.gray, { col: false });
  }
  /** a Blender part at (x, y, z). o: yaw, rx, rz, s (scale), mats: { name: material } replaces some of its materials */
  put(name, x, y, z, yaw = 0, o = {}) {
    const m = new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, yaw, o.rz || 0, 'YXZ')), o.s ? V(o.s, o.s, o.s) : ONE);
    for (const p of this.sets[name] || []) { const mat = o.mats?.[p.mat] || this.M.metro[p.mat] || this.M.painted.gray; this.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, { cast: o.cast !== false && !CLEAR.has(p.mat) }); }
  }
  /** a drawing from metroart.js, w wide, centred, facing +z of the yaw */
  print(x, y, z, yaw, key, w, o = {}) { this.art(this.F(x, y, z, yaw), METRO[key], 0, 0, 0, w, { id: 'm_' + key, ...o }); }

  // ------------------------------------------------------------------ the train
  /**
   * One car, running along x from x0. y: trackbed. z: centre line. o.open: side (-1 north, 1 south) whose doors
   * stand open; o.cab: driver's cab at the +x end; o.rear / o.front: false closes that gangway; o.dead: no light
   * of its own; o.lamps: where its light sources sit along the car; o.no: car number
   */
  car(x0, y, z, lights, o = {}) {
    const M = this.M, Y = y + CAR.floor, H = CAR.H, L = CAR.L, D = CAR.doorW / 2, A = (a) => x0 + a;
    this.put('shell', x0, y, z); this.put('glass', x0, y, z); this.put('rear', x0, y, z);
    const lit = { headlamp: M.lampWhite };
    if (o.cab) { for (const p of ['cab', 'cabglass', 'cabtail']) this.put(p, x0, y, z); this.put('cabhead', x0, y, z, 0, { mats: o.dead ? null : lit }); } else this.put('front', x0, y, z);
    for (const s of [-1, 1]) {
      const zo = z + s * HW, zi = z + s * (HW - T), z0 = Math.min(zo, zi), z1 = Math.max(zo, zi), cuts = [0, ...CAR.doors.flatMap((d) => [d - D, d + D]), L];
      for (let i = 0; i < cuts.length; i += 2) {
        const a = A(cuts[i]), b = A(cuts[i + 1]);
        this.solid(a, Y, z0, b, Y + 0.92, z1);
        this.solid(a, Y + 0.92, z0, b, Y + 1.78, z1, { porous: 0.12, noDecal: true });   // window band: rounds pass, bodies don't
        this.solid(a, Y + 1.78, z0, b, Y + H, z1);
        if (i < cuts.length - 2) { const p = i ? a + 0.1 : A(0.36), a0 = Math.min(zi - s * 0.47, zi), a1 = Math.max(zi - s * 0.47, zi); this.solid(p, Y, a0, b - 0.1, Y + 0.44, a1, { noDecal: true }); }   // bench
      }
      for (const d of CAR.doors) {
        const open = o.open === s;
        // leaves: shut, or slid into the wall with their edges showing
        for (const k of [-1, 1]) for (const p of ['leaf', 'leafglass']) this.put(p, A(d + k * (open ? D + 0.30 : D / 2)), Y, z + s * (HW - 0.055), s > 0 ? 0 : PI);
        if (!open) this.solid(A(d - D), Y, z0, A(d + D), Y + 2.0, z1); else this.solid(A(d - D), Y + 2.0, z0, A(d + D), Y + H, z1);
        this.print(A(d), Y + 2.16, z + s * (HW - 0.243), s > 0 ? PI : 0, 'map', 2.0);
      }
      // car cards in the cove, turned a little to the floor
      [[0.36, 2.65], [4.35, 7.65], [9.35, 12.65]].forEach(([a, b], i) => [[a + 0.12, (a + b) / 2 - 0.05], [(a + b) / 2 + 0.05, b - 0.12]].forEach(([p, q], j) => {
        const f = this.F(A((p + q) / 2), Y + 2.03, z + s * (HW - 0.143), s > 0 ? PI : 0), key = CARDS[(i * 2 + j + (s > 0 ? 1 : 0) + Math.round(x0 / 17)) % CARDS.length], w = q - p - 0.03;
        this.art(f, METRO[key], 0, 0, 0.004, w, { id: 'm_' + key, h: 0.27, rx: 0.30 });
      }));
      if (o.no) for (const a of [1.2, 14.75]) this.art(this.F(A(a), Y + 0.73, zo + s * 0.0075, s > 0 ? 0 : PI), ['print', 128, 40, (g, w, h) => { g.fillStyle = '#1d5240'; g.fillRect(-6, -6, w + 12, h + 12); g.font = '700 38px Rajdhani, Arial, sans-serif'; g.fillStyle = '#e4dcc4'; g.textAlign = 'center'; g.fillText(String(o.no), w / 2, 33); }], 0, 0, 0, 0.36, { id: 'no' + o.no, h: 0.11 });
    }
    // roof; ends: a wall either side of the gangway, the bellows, or the shut door
    this.solid(A(0), Y + H, z - HW, A(L), Y + H + 0.2, z + HW, { nav: false });
    const end = (x, open, d) => {
      for (const s of [-1, 1]) { this.solid(A(x) - 0.05, Y, Math.min(z + s * GW, z + s * (HW - T)), A(x) + 0.05, Y + H, Math.max(z + s * GW, z + s * (HW - T))); if (d) this.solid(Math.min(A(x), A(x + d * 0.17)), Y, Math.min(z + s * GW, z + s * (GW + 0.12)), Math.max(A(x), A(x + d * 0.17)), Y + 2.1, Math.max(z + s * GW, z + s * (GW + 0.12))); }
      this.solid(A(x) - 0.05, Y + 2.0, z - GW, A(x) + 0.05, Y + H, z + GW);
      if (!open) { this.solid(A(x) - 0.03, Y, z - GW, A(x) + 0.03, Y + 2.0, z + GW); for (const p of ['shut', 'shutglass']) this.put(p, A(x) - 0.17, y, z); }
    };
    end(0.17, o.rear !== false, -1);
    if (!o.cab) end(L - 0.17, o.front !== false, 1);
    else {
      end(CAR.cab, true, 0);
      this.solid(A(L - 0.12), Y, z - HW + T, A(L + 0.05), Y + 1.08, z + HW - T); this.solid(A(L - 0.12), Y + 1.94, z - HW + T, A(L + 0.05), Y + H, z + HW - T);
      this.solid(A(L - 0.12), Y + 1.08, z - HW, A(L), Y + 1.94, z + HW, { porous: 0.1, noDecal: true });
      this.solid(A(L - 0.68), Y, z - HW + T, A(L - 0.12), Y + 0.95, z + HW - T); this.solid(A(L - 1.36), Y, z + 0.22, A(L - 0.88), Y + 1.0, z + 0.68, { noDecal: true });
      this.print(A(L + 0.0625), Y + 2.205, z, PI / 2, o.dead ? 'destOff' : 'dest', 1.08);
    }
    // two rows of tubes in the ceiling troughs
    for (const s of [-1, 1]) for (let c = 1.2; c < 14.8; c += 1.5) this.slab(A(c - 0.7), Y + H - 0.014, z + s * 0.62 - 0.08, A(c + 0.7), Y + H - 0.004, z + s * 0.62 + 0.08, o.dead ? M.lampOff : lights.lampMat(A(c), z, 'fluoro', 'lampWhite', false, Y + 1), { col: false, cast: false });
    if (!o.dead) for (const c of o.lamps || [3.5, 8.5, 13.5]) { const f = lights.add('fluoro', V(A(c), Y + H - 0.08, z), { intensity: 26, range: 8 }); if (f.companion) { f.companion.pos.y = Y + 1.25; f.companion.intensity = 15; } }   // the light it throws upward starts in the cabin, not above the roof
  }

  // ------------------------------------------------------------------ track and tunnel
  /** ballasted track along x between x0 and x1; third: side (-1, 1) of the covered third rail, 0 = none */
  track(x0, x1, y, z, third = 1) {
    const M = this.M, n = Math.max(1, Math.round((x1 - x0) / 3)), k = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const c = x0 + (i + 0.5) * k;
      this._run('track', c, y, z, k / 3, 0); if (third) this._run('third', c, y, z + third * 1.42, k / 3, third > 0 ? 0 : PI);
    }
    // the ballast shoulder: a low bank, its flanks running down to the wet concrete
    const w = 1.36, h = 0.05, e = 0.16, q = (p, nrm) => this.gb.quad(...p, nrm, M.ballast, 1.6, { cast: false });
    for (let a = x0; a < x1 - 1e-3; a += 6) {
      const b = Math.min(x1, a + 6);
      q([V(a, y + h, z + w), V(b, y + h, z + w), V(b, y + h, z - w), V(a, y + h, z - w)], V(0, 1, 0));
      q([V(a, y + 0.002, z + w + e), V(b, y + 0.002, z + w + e), V(b, y + h, z + w), V(a, y + h, z + w)], V(0, 0.95, 0.3).normalize());
      q([V(a, y + h, z - w), V(b, y + h, z - w), V(b, y + 0.002, z - w - e), V(a, y + 0.002, z - w - e)], V(0, 0.95, -0.3).normalize());
    }
  }
  /** a 3 m part stretched a little along x so a run comes out even */
  _run(name, x, y, z, k, yaw) {
    const m = new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(0, yaw, 0)), V(k, 1, 1));
    for (const p of this.sets[name] || []) { const mat = this.M.metro[p.mat]; this.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, { cast: false }); }
  }

  /**
   * turns the top corners of a square tunnel into a vault: a quarter-round of lining from wall to ceiling along x.
   * sides: walls to round, [[z, inward normal]]; r: radius; ribs: spacing of the raised rings (0 = none)
   */
  vault(x0, x1, y, top, sides, o = {}) {
    const r = o.r ?? 1.25, N = 8, mat = o.mat || this.M.walls.lining, tile = 2.4;
    for (const [zw, n] of sides) {
      const at = (k, inset = 0) => { const a = k / N * PI / 2, R = r - inset, c = Math.cos(a), s = Math.sin(a); return [top - r + s * R, zw + n * (r - c * R), -s, n * c]; };   // y, z, normal y, normal z
      const strip = (a, b, inset, cap) => {
        const pos = [], nrm = [], uv = [], idx = [];
        for (let k = 0; k <= N; k++) { const [yy, zz, ny, nz] = at(k, inset); for (const x of [a, b]) { pos.push(x, yy, zz); nrm.push(0, ny, nz); uv.push(x / tile, (yy + (k / N) * r * 0.57) / tile); } }
        const quad = (p, q, s, t) => (n > 0 ? idx.push(p, q, s, p, s, t) : idx.push(p, s, q, p, t, s));
        for (let k = 0; k < N; k++) { const i = k * 2; quad(i, i + 1, i + 3, i + 2); }
        // end faces: a fan to the square corner (the vault), or a band (a rib)
        if (cap) for (const [x, d] of [[a, -1], [b, 1]]) {
          const j = pos.length / 3;
          for (let k = 0; k <= N; k++) { const [yy, zz] = at(k, inset), [y2, z2] = cap === 2 ? at(k, 0) : [top, zw]; pos.push(x, yy, zz, x, y2, z2); nrm.push(d, 0, 0, d, 0, 0); uv.push(zz / tile, yy / tile, z2 / tile, y2 / tile); }
          for (let k = 0; k < N; k++) { const i = j + k * 2, t = [[i, i + 1, i + 3], [i, i + 3, i + 2]]; for (const [p, q, s] of t) (d * n > 0 ? idx.push(p, s, q) : idx.push(p, q, s)); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        this.gb.add(g, new THREE.Matrix4(), mat, tile, { keepUV: true, cast: false });
      };
      const step = 8, m = Math.max(1, Math.round((x1 - x0) / step)); for (let i = 0; i < m; i++) strip(x0 + (x1 - x0) * i / m, x0 + (x1 - x0) * (i + 1) / m, 0, m === 1 ? 1 : 0);
      if (m > 1) { strip(x0, x0 + 0.02, 0, 1); strip(x1 - 0.02, x1, 0, 1); }
      if (o.ribs) for (let x = x0 + o.ribs / 2; x < x1 - 0.3; x += o.ribs) { strip(x - 0.16, x + 0.16, 0.09, 2); const a = zw, b = zw + n * 0.09; this.slab(x - 0.16, y, Math.min(a, b), x + 0.16, top - r, Math.max(a, b), mat, { col: false, cast: false, tile }); }
    }
  }
  /** cables on brackets along a tunnel wall; n: wall normal along z */
  wallCables(x0, x1, y, z, n, o = {}) {
    const M = this.M, f = this.F(x0, y, z), L = x1 - x0, seg = o.seg || 1.5;
    for (let x = seg / 2; x < L; x += seg) { f.box(x, 0, n * 0.02, 0.05, 0.62, 0.04, M.darkSteel, { cast: false }); for (const v of [-0.24, -0.08, 0.08, 0.24]) f.box(x, v, n * 0.10, 0.04, 0.02, 0.14, M.darkSteel, { cast: false }); }
    [[-0.24, 0.036, M.rubber], [-0.08, 0.036, M.rubber], [0.08, 0.026, M.plasticBlack], [0.24, 0.020, M.painted.orange]].forEach(([v, r, m], i) => {
      const pts = []; for (let k = 0; k <= Math.round(L / seg) * 2; k++) pts.push(V(Math.min(L, k * seg / 2), v + r + 0.01 - (k % 2 ? 0 : 0.035 + 0.012 * Math.sin(k * 1.7 + i)), n * (0.12 + 0.01 * Math.sin(k + i))));
      f.pipe(pts, r, m, { cast: false, seg: 7 });
    });
  }
  /** caged bulkhead on a wall; yaw: the way it faces. o.off: dead */
  bulk(x, y, z, yaw, lights, o = {}) {
    const t = o.red ? 'emergency' : 'cage';
    this.put('bulkhead', x, y, z, yaw); const n = V(Math.sin(yaw), 0, Math.cos(yaw)), p = V(x, y, z).addScaledVector(n, 0.3);
    this.put('bulkheadlamp', x, y, z, yaw, { mats: { lamp: o.off ? this.M.lampOff : lights.lampMat(p.x, p.z, t, o.red ? 'lampRed' : 'lampWhite', false, y) } });
    if (!o.off) lights.add(t, p, { dir: V(n.x * 0.6, -0.8, n.z * 0.6), intensity: o.intensity ?? (o.red ? 26 : 40), range: o.range ?? 11 });
  }
  /** batten under a ceiling, long along x (or z with o.z); o.drop hangs it on rods; o.off: dead; o.flicker: 1 stutters now and then, 2 dying */
  tube(x, top, z, lights, o = {}) {
    const y = top - (o.drop || 0), yaw = o.z ? PI / 2 : 0, n = o.n || 1; let own = null;
    if (o.flicker) { const b = lights.lampMat(x, z, 'fluoro', 'lampWhite', false, y - 0.3); own = b.clone(); own.userData = { ...b.userData }; }   // its glow follows its own light
    for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 1.58, px = o.z ? x : x + k, pz = o.z ? z + k : z; this.put('tube', px, y, pz, yaw); this.put('tubelamp', px, y, pz, yaw, { mats: { lamp: o.off ? this.M.lampOff : own || lights.lampMat(px, pz, 'fluoro', 'lampWhite', false, y - 0.3) } }); if (o.drop) for (const e of [-0.55, 0.55]) this.kit.cyl(o.z ? px : px + e, y, o.z ? pz + e : pz, 0.008, o.drop, this.M.darkSteel, { seg: 6, col: false, cast: false }); }
    if (!o.off) lights.add('fluoro', V(x, y - 0.12, z), own ? { ...o, emissive: own } : o);
  }
  /** torn cables hanging from (x, top, z), one end still live */
  tornCables(x, top, z, len, lights, seed = 1) {
    const M = this.M, r = (k) => Math.sin(seed * 12.9 + k * 78.2) * 0.5;
    for (let i = 0; i < 4; i++) { const L = len * (0.55 + 0.15 * i), a = r(i) * 0.5, b = r(i + 9) * 0.5, pts = []; for (let k = 0; k <= 7; k++) { const t = k / 7; pts.push(V(x + (i - 1.5) * 0.07 + a * t * t + 0.05 * Math.sin(t * 5 + i), top - L * t, z + b * t * t + 0.05 * Math.cos(t * 4 + i * 2))); } this.F(0, 0, 0).pipe(pts, 0.013 + 0.004 * (i % 2), i === 1 ? M.painted.red : M.rubber, { cast: false, seg: 6 }); if (i === 3) this.spark = pts[7]; }
    const f = lights.add('spark', this.spark.clone(), { intensity: 60, range: 9 }); f.sparks = true; return f;
  }

  // ------------------------------------------------------------------ station
  /** riveted steel column from y to top on a concrete foot; o.cap false leaves out the brackets; o.yaw */
  steelColumn(x, y, z, top, o = {}) {
    const yaw = o.yaw || 0; this.put('colbase', x, y, z, yaw); const a = y + 0.3, n = Math.max(1, Math.round(top - a)), k = (top - a) / n;
    const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) for (const p of this.sets.shaft || []) this.gb.add(p.geo, m.compose(V(x, a + i * k, z), _q.setFromEuler(_e.set(0, yaw, 0)), V(1, k, 1)), this.M.metro[p.mat], 1.5);
    if (o.cap !== false) this.put('colcap', x, top, z, yaw);
    this.level.addBox(V(x - 0.24, y, z - 0.24), V(x + 0.24, top, z + 0.24), { kind: 'metal' });
  }
  /** ceiling girder along z: flanges, web, stiffeners */
  girder(x, top, z0, z1, h = 0.5) {
    const G = this.M.metro.green; this.slab(x - 0.17, top - 0.03, z0, x + 0.17, top, z1, G, { col: false }); this.slab(x - 0.17, top - h, z0, x + 0.17, top - h + 0.035, z1, G, { col: false }); this.slab(x - 0.014, top - h, z0, x + 0.014, top, z1, G, { col: false });
    for (let z = z0 + 0.7; z < z1; z += 1.4) this.slab(x - 0.15, top - h + 0.03, z - 0.01, x + 0.15, top - 0.03, z + 0.01, G, { col: false, cast: false });
  }
  /** platform edge along x: stone nosing over the track, warning strip. n: towards the track (-1 / 1) */
  edge(x0, x1, y, z, n) {
    const M = this.M, S = (a, b, y0, y1, m, o) => this.slab(x0, y0, Math.min(z + n * a, z + n * b), x1, y1, Math.max(z + n * a, z + n * b), m, { col: false, cast: false, ...o });
    S(-0.32, 0.05, y - 0.13, y + 0.004, M.castConcrete, { tile: 3 }); S(-0.95, -0.35, y, y + 0.008, M.tactile, { tile: 0.5, uvo: 0 });
    S(0, 0.012, y - CAR.floor, y - 0.13, M.castConcrete, { tile: 3 });
  }
  prop(name, x, y, z, yaw, hx, hz, h, o = {}) { this.put(name, x, y, z, yaw, o); this.col(x, y, z, yaw, hx, hz, h, o.kind || 'metal', { decal: true, ...o }); }
  /** gate along x, its bay on the +z side; shut: the arms are up, the bay is closed */
  turnstile(x, y, z, shut) { this.prop('turnstile', x, y, z, 0, 0.75, 0.16, 1.0); if (!shut) return; this.put('arms', x, y, z); this.level.addBox(V(x - 0.25, y, z + 0.1), V(x + 0.25, y + 0.95, z + 0.85), { kind: 'metal', noDecal: true, porous: 0.5 }); }
  bench(x, y, z, yaw) { this.prop('bench', x, y, z, yaw, 1.0, 0.27, 0.46); }
  stand(x, y, z, yaw) { this.put('stand', x, y, z, yaw); this.col(x, y, z, yaw, 1.42, 1.1, 2.36, 'metal', { decal: true }); this.art(this.F(x, y, z, yaw), METRO.adCoffee, 0, 2.155, 1.102, 1.0, { id: 'm_adCoffee', h: 0.17 }); }
  clock(x, top, z, yaw, lights) { this.put('clock', x, top, z, yaw); this.put('clockface', x, top, z, yaw, { mats: { lamp: this.M.plasticCream } }); void lights; }
  /** a street window: stone sill and lintel, a sash, dark glass; lit: someone left the light on */
  streetWindow(x, y, z, yaw, w = 1.15, h = 1.7, lit = false) {
    const M = this.M, f = this.F(x, y, z, yaw), fr = M.metro.dark;
    f.box(0, 0, 0.012, w, h, 0.02, lit ? M.winLit : M.carGlass, { cast: false }); f.box(0, -h / 2 - 0.07, 0.09, w + 0.3, 0.14, 0.2, M.castConcrete); f.box(0, h / 2 + 0.11, 0.05, w + 0.3, 0.22, 0.12, M.castConcrete);
    for (const s of [-1, 1]) f.box(s * (w / 2 - 0.03), 0, 0.045, 0.06, h, 0.07, fr, { cast: false }); for (const v of [-h / 2 + 0.03, 0.02, h / 2 - 0.03]) f.box(0, v, 0.045, w, 0.06, 0.07, fr, { cast: false }); f.box(0, h / 4, 0.035, 0.035, h / 2, 0.04, fr, { cast: false });
  }
  /** a shop at street level, w wide: stall riser, piers, fascia with its name, shutter down or broken glass over a dark room */
  shopFront(x, y, z, yaw, w, name, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), c = o.mat || M.metro.green;
    for (const s of [-1, 1]) f.box(s * (w / 2 - 0.12), 1.45, 0.08, 0.24, 2.9, 0.16, c); f.box(0, 3.12, 0.12, w + 0.1, 0.5, 0.24, c); f.box(0, 3.41, 0.17, w + 0.24, 0.08, 0.36, M.metro.dark); this.plate(f, name, 0, 3.12, 0.244, w - 0.4, { h: 0.36, bg: o.bg || '#1d3a30', fg: '#d8ceb0', pw: 512, ph: 58 });
    if (o.shut) { const p = f.world(0, 0, 0.02); this.shutter(p.x, p.y, p.z, yaw, w - 0.5, 2.75, { dent: o.dent }); return; }
    f.box(0, 0.3, 0.1, w - 0.48, 0.6, 0.1, c); f.box(0, 1.72, 0.03, w - 0.48, 2.3, 0.02, M.carGlass, { cast: false }); for (let i = 0; i <= 3; i++) f.box((i / 3 - 0.5) * (w - 0.52), 1.72, 0.08, 0.05, 2.3, 0.06, M.metro.dark, { cast: false }); f.box(0, 2.25, 0.08, w - 0.48, 0.05, 0.06, M.metro.dark, { cast: false });
    if (o.boards) for (let i = 0; i < 5; i++) f.box(0.1 * Math.sin(i * 5), 0.95 + i * 0.36, 0.13, w - 0.5, 0.2, 0.025, M.wood, { rz: 0.05 * Math.sin(i * 9.1) });
  }
  /** framed poster on a wall */
  bill(x, y, z, yaw, key, w = 0.95) { const f = this.F(x, y, z, yaw), h = w * METRO[key][2] / METRO[key][1], M = this.M; f.box(0, 0, 0.012, w + 0.08, h + 0.08, 0.024, M.metro.steel, { cast: false }); this.art(f, METRO[key], 0, 0, 0.026, w, { id: 'm_' + key }); }
  /** broken slab pieces: [[part, x, z, yaw, scale, rx, rz]] on height y; col: which ones block */
  rubble(y, list) { for (const [p, x, z, yaw = 0, s = 1, rx = 0, rz = 0, solid = 0] of list) { this.put(p, x, y, z, yaw, { s, rx, rz, mats: { concrete: this.M.brokenConcrete } }); if (solid) this.col(x, y, z, yaw, solid, solid * 0.8, p === 'pile' ? 0.7 * s : 0.5 * s, 'concrete', { decal: true }); } }
}
