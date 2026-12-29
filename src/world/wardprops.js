// Second hospital kit (St. Aldric): doors and frames, bed headwalls, bedside furniture, wall
// equipment, boards and posters, isolation tents, theatre and mortuary equipment, tunnel services,
// public-hall pieces, visible lamp fittings and the ambulance. Same rules as HospitalKit: a local
// frame per prop (+z faces the room, y up from the floor), merged into the static chunks.
import * as THREE from 'three';
import { RoofKit } from './roofprops.js';
import { GeoBuilder } from './geobuilder.js';
import { ART, artSheets, label } from './wardart.js';
import { rng } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const G = {};
const geo = (k, f) => G[k] || (G[k] = f());
const DOOR_H = 2.6;

export class WardKit extends RoofKit {
  // ------------------------------------------------------------------ pictures
  /** a drawing from wardart.js on a plane of width w (height follows), centred at the local point of frame f, facing +z */
  art(f, key, x, y, z, w, o = {}) {
    const [sheet, pw, ph, draw] = typeof key === 'string' ? ART[key] : key, S = artSheets(this.M)[sheet];
    const id = typeof key === 'string' ? key : o.id, r = S.put(id, pw, ph, draw), h = o.h || w * ph / pw;
    const g = geo('art_' + sheet + id, () => { const p = new THREE.PlaneGeometry(1, 1), u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) ? r.u1 : r.u0, u.getY(i) ? r.v1 : r.v0); return p; });
    this.gb.add(g, new THREE.Matrix4().multiplyMatrices(f.m, f._lm(x, y, z, w, h, 1, o.rx, o.ry, o.rz)), S.mat, 1, { keepUV: true, cast: false });
    return h;
  }
  plate(f, s, x, y, z, w, o = {}) { const h = o.h || w / 4, k = 256 / w; this.art(f, label(s, { ph: Math.round(h * k), ...o }), x, y, z, w, { id: 'lb_' + s + (o.bg || ''), h, ry: o.ry }); }
  /** poster or notice on a wall, thumb-tacked: a hair off the wall and slightly crooked */
  poster(x, y, z, yaw, key, w, o = {}) { const f = this.F(x, y, z, yaw), a = o.tilt ?? Math.sin(x * 7.3 + z * 3.1) * 0.025; this.art(f, key, 0, 0, 0.012, w, { rz: a }); }
  /** framed board: whiteboard, cork, evidence wall */
  board(x, y, z, yaw, key, w, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), h = w * ART[key][2] / ART[key][1], m = o.frame || M.steel;
    f.box(0, 0, 0.012, w, h, 0.02, M.plasticBlack, { cast: false }); this.art(f, key, 0, 0, 0.024, w);
    for (const s of [-1, 1]) { f.box(s * (w / 2 + 0.012), 0, 0.018, 0.03, h + 0.05, 0.034, m); f.box(0, s * (h / 2 + 0.012), 0.018, w + 0.05, 0.03, 0.034, m); }
    if (o.tray) { f.box(0, -h / 2 - 0.03, 0.05, w * 0.7, 0.012, 0.08, m); for (let i = 0; i < 3; i++) f.cyl(-0.2 + i * 0.16, -h / 2 - 0.016, 0.05, 0.009, 0.12, [M.plasticRed, M.plasticBlue, M.plasticBlack][i], { rz: PI / 2, seg: 8, cast: false }); f.rbox(0.32, -h / 2 - 0.008, 0.05, 0.13, 0.035, 0.05, 0.01, M.plasticBlack, { cast: false }); }
  }
  /** writing on a wall */
  scrawl(x, y, z, yaw, key, w) { this.art(this.F(x, y, z, yaw), key, 0, 0, 0.008, w); }

  // ------------------------------------------------------------------ doors
  /**
   * dress a door run [x0, z0, x1, z1, f] of the map: painted steel frame and architraves, a glazed
   * transom, the leaves folded back into the depth of the wall. o.kind: ward | steel | none;
   * o.into: +1 / -1, the side the leaves swing to; o.name: plate text; o.lean: leaf index torn off one hinge
   */
  door(d, y, o = {}) {
    const M = this.M, alongX = d[1] === d[3], w = alongX ? d[2] - d[0] + 1 : d[3] - d[1] + 1, kind = o.kind || 'ward', steel = kind === 'steel';
    const f = this.F((d[0] + d[2] + 1) / 2, y, (d[1] + d[3] + 1) / 2, alongX ? 0 : PI / 2), fm = steel ? M.painted.gray : M.painted.cream, dir = o.into || 1;
    for (const s of [-1, 1]) {
      f.box(s * (w / 2 - 0.015), DOOR_H / 2, 0, 0.03, DOOR_H, 1.04, fm); f.box(s * (w / 2 - 0.04), 1.15, -dir * 0.3, 0.03, 2.3, 0.05, fm);
      for (const z of [-1, 1]) f.rbox(s * (w / 2 + 0.035), DOOR_H / 2 + 0.03, z * 0.512, 0.11, DOOR_H + 0.1, 0.03, 0.008, fm);
      for (const z of [-1, 1]) f.box(s * (w / 2 + 0.035), 0.09, z * 0.53, 0.115, 0.18, 0.012, M.stainless, { cast: false });
    }
    f.box(0, DOOR_H - 0.015, 0, w, 0.03, 1.04, fm); for (const z of [-1, 1]) f.rbox(0, DOOR_H + 0.035, z * 0.512, w + 0.18, 0.11, 0.03, 0.008, fm);
    f.box(0, 2.3, -dir * 0.3, w, 0.07, 0.09, fm); f.box(0, 2.45, -dir * 0.3, w - 0.06, 0.24, 0.012, M.glassWired, { cast: false, tile: 0.25 });
    for (let i = 1; i < w; i++) f.box(-w / 2 + i, 2.45, -dir * 0.3, 0.04, 0.26, 0.05, fm);
    f.box(0, 0.004, 0, w, 0.008, 0.16, M.stainless, { cast: false });
    if (kind === 'none') return f;
    const lw = Math.min(w / 2 - 0.04, 1.42), skin = steel ? (o.mat || M.painted.teal) : (o.mat || M.laminate);
    for (const s of [-1, 1]) {
      const torn = o.lean === (s > 0 ? 1 : 0), hx = s * (w / 2 - 0.085), hz = -dir * 0.27;
      // leaf frame: origin on the hinge line, x along the leaf away from it, z out of its inner face
      const c = f.world(hx, torn ? -0.02 : 0, hz), q = this.F(c.x, c.y, c.z, f.yaw + (dir > 0 ? -PI / 2 : PI / 2) + (dir > 0 ? -s : s) * (torn ? -0.12 : 0.02), torn ? 0.05 : 0), k = dir > 0 ? s : -s;   // k: which way the clear opening lies
      q.rbox(lw / 2, 1.12, 0, lw, 2.22, 0.045, 0.006, skin);
      for (const side of [-1, 1]) {
        const z = side * 0.0245;
        q.box(lw / 2, 0.2, z, lw - 0.05, 0.34, 0.004, M.stainless, { cast: false });
        if (steel) { q.box(lw / 2, 1.75, z, 0.5, 0.42, 0.006, M.painted.gray, { cast: false }); for (let i = 0; i < 6; i++) q.box(lw / 2, 1.6 + i * 0.06, z + side * 0.006, 0.44, 0.03, 0.008, M.darkSteel, { rx: side * 0.5, cast: false }); }
        else { q.box(lw / 2 + lw * 0.16, 1.5, z, 0.3, 0.72, 0.008, M.plasticBlack, { cast: false }); q.box(lw / 2 + lw * 0.16, 1.5, z + side * 0.005, 0.24, 0.66, 0.003, M.glassWired, { cast: false, tile: 0.25 }); }
        q.box(lw - 0.1, 1.08, z, 0.09, 0.32, 0.004, M.stainless, { cast: false });
        q.pipe([V(lw - 0.1, 0.96, z), V(lw - 0.1, 0.96, z + side * 0.045), V(lw - 0.1, 1.2, z + side * 0.045), V(lw - 0.1, 1.2, z)], 0.009, M.chrome, { cast: false });
      }
      for (const hy of [0.25, 1.12, 2.0]) q.cyl(-0.006, hy, k * 0.02, 0.012, 0.11, M.steel, { seg: 8, cast: false });
      if (!torn) { q.rbox(0.2, 2.16, k * 0.05, 0.26, 0.06, 0.06, 0.01, M.steel); q.pipe([V(0.28, 2.18, k * 0.07), V(0.1, 2.2, k * 0.2), V(-0.02, 2.24, k * 0.05)], 0.008, M.steel, { cast: false }); }
    }
    if (o.name) for (const z of o.nameSide ? [o.nameSide] : [-1, 1]) this.plate(f, o.name, z * (w / 2 + 0.5), 1.62, z * 0.506, 0.62, { h: 0.15, bar: '#5f7660', ry: z < 0 ? PI : 0 });
    return f;
  }
  /** crash rail along an x-run of wall at height of the ward corridors, broken at every door in the list */
  railRun(z, x0, x1, y, n, doors, f) {
    const gaps = doors.filter((d) => d[4] === f && d[1] === d[3] && d[1] === (n > 0 ? z - 1 : z)).map((d) => [d[0] - 0.14, d[2] + 1.14]).sort((a, b) => a[0] - b[0]); let x = x0;
    for (const [a, b] of [...gaps, [x1, x1]]) { if (a - x > 0.3) this.bumperRail([x, z + n * 0.04], [a, z + n * 0.04], y, [0, n]); x = Math.max(x, b); }
  }

  // ------------------------------------------------------------------ bed space
  /** medical supply unit behind a bed: gas outlets, sockets, reading lamp, call handset, monitor arm, bed card. o.lit: lamp on; o.monitor: art key or null */
  headwall(x, y, z, yaw, n, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    f.rbox(0, 1.42, 0.035, 1.9, 0.26, 0.07, 0.015, M.plasticCream); f.box(0, 1.56, 0.05, 1.9, 0.02, 0.1, M.stainless); f.box(0, 1.285, 0.04, 1.9, 0.016, 0.085, M.stainless);
    this.art(f, 'outlets', -0.22, 1.42, 0.072, 1.05);
    f.rbox(0.62, 1.42, 0.085, 0.3, 0.16, 0.03, 0.01, M.plasticWhite, { cast: false });
    f.pipe([V(0.62, 1.36, 0.1), V(0.6, 1.0, 0.13), V(0.42, 0.86, 0.2), V(0.36, 0.92, 0.3)], 0.006, M.plasticBlack, { cast: false, seg: 5 }); f.rbox(0.36, 0.93, 0.32, 0.05, 0.035, 0.13, 0.012, M.plasticRed, { cast: false });
    // suction jar and flowmeter hanging from the rail
    f.cyl(-0.8, 1.18, 0.11, 0.055, 0.17, M.ivBag, { seg: 14, cast: false }); f.cyl(-0.8, 1.275, 0.11, 0.058, 0.025, M.plasticBlue, { seg: 14, cast: false }); f.cyl(-0.64, 1.33, 0.1, 0.014, 0.16, M.ivBag, { seg: 8, cast: false }); f.cyl(-0.64, 1.23, 0.1, 0.02, 0.05, M.plasticWhite, { seg: 10, cast: false });
    // reading lamp on a wall arm
    f.pipe([V(0.25, 1.95, 0.02), V(0.25, 1.95, 0.22), V(0.12, 1.98, 0.42)], 0.012, M.plasticCream); f.cyl(0.12, 1.95, 0.45, 0.075, 0.06, M.plasticCream, { seg: 16, rx: 0.35 }); f.cyl(0.12, 1.918, 0.438, 0.06, 0.006, o.lit ? M.lampWhite : M.lampOff, { seg: 16, rx: 0.35, cast: false });
    if (o.monitor !== null) { f.pipe([V(-0.62, 1.86, 0.02), V(-0.62, 1.86, 0.2)], 0.022, M.steel); f.rbox(-0.62, 1.88, 0.26, 0.38, 0.3, 0.11, 0.02, M.plasticCream, { rx: 0.12 }); if (o.monitor) this.art(f, o.monitor, -0.62, 1.892, 0.322, 0.29, { rx: 0.12 }); else f.box(-0.62, 1.892, 0.32, 0.29, 0.21, 0.006, M.lampOff, { rx: 0.12, cast: false }); for (const k of [0, 1, 2]) f.pipe([V(-0.72 + k * 0.05, 1.74, 0.26), V(-0.6 + k * 0.05, 1.2 - k * 0.1, 0.3), V(-0.35, 0.95, 0.34 + k * 0.03)], 0.004, [M.plasticBlack, M.plasticBlue, M.plasticRed][k], { cast: false, seg: 5 }); }
    if (n) { f.rbox(0, 1.76, 0.012, 0.3, 0.2, 0.02, 0.006, M.plasticWhite, { cast: false }); this.plate(f, 'BED ' + n, 0, 1.76, 0.024, 0.27, { h: 0.13 }); }
  }
  /** bedside locker with a jug, cup, tissues. o.open: the drawer hangs out; o.fallen: on its face */
  locker(x, y, z, yaw, o = {}) {
    const M = this.M, r = rng(Math.floor(x * 71 + z * 37)), f = o.fallen ? this.F(x, y + 0.24, z, yaw, PI / 2) : this.F(x, y, z, yaw);
    f.rbox(0, 0.42, 0, 0.46, 0.68, 0.44, 0.012, M.laminate); f.rbox(0, 0.78, 0, 0.5, 0.035, 0.48, 0.012, M.plasticCream);
    for (const s of [-1, 1]) for (const k of [-1, 1]) f.cyl(s * 0.18, 0.04, k * 0.17, 0.035, 0.03, M.rubber, { rz: PI / 2, seg: 10 });
    const dz = o.open ? 0.2 : 0; f.rbox(0, 0.67, 0.225 + dz, 0.42, 0.13, 0.018, 0.005, M.laminateDark); f.box(0, 0.67, 0.24 + dz, 0.14, 0.014, 0.018, M.chrome, { cast: false }); if (dz) { f.box(0, 0.63, 0.12 + dz / 2, 0.38, 0.02, dz + 0.18, M.laminate); for (const s of [-1, 1]) f.box(s * 0.185, 0.67, 0.12 + dz / 2, 0.012, 0.1, dz + 0.18, M.laminate, { cast: false }); }
    f.rbox(0, 0.35, 0.225, 0.42, 0.46, 0.018, 0.005, M.laminateDark); f.box(0.16, 0.4, 0.24, 0.014, 0.12, 0.018, M.chrome, { cast: false });
    if (o.fallen) { this.col(x, y, z + 0.0, yaw, 0.26, 0.4, 0.5, 'wood', { nav: false }); return; }
    f.cyl(-0.12, 0.87, -0.06, 0.05, 0.15, M.ivBag, { seg: 14, cast: false }); f.cyl(-0.12, 0.84, -0.06, 0.044, 0.08, M.ivLine, { seg: 12, cast: false }); f.cyl(-0.12, 0.95, -0.06, 0.052, 0.015, M.plasticBlue, { seg: 14, cast: false });
    f.cyl(0.02, 0.83, 0.06, 0.03, 0.07, M.plasticWhite, { seg: 12, cast: false }); f.rbox(0.13, 0.83, -0.08, 0.13, 0.07, 0.2, 0.01, M.painted.teal, { ry: r() * 0.6, cast: false }); f.box(0.13, 0.875, -0.08, 0.07, 0.04, 0.03, M.linen, { rx: 0.3, cast: false });
    if (o.flowers) { f.cyl(-0.02, 0.87, -0.14, 0.04, 0.14, M.glass, { seg: 12, cast: false }); for (let i = 0; i < 7; i++) { const a = i * 0.9, q = 0.1 + r() * 0.08; f.pipe([V(-0.02, 0.86, -0.14), V(-0.02 + Math.cos(a) * q * 0.5, 1.08, -0.14 + Math.sin(a) * q * 0.5), V(-0.02 + Math.cos(a) * q * 1.3, 1.0 + r() * 0.06, -0.14 + Math.sin(a) * q * 1.3)], 0.004, M.painted.green, { cast: false, seg: 4 }); f.rbox(-0.02 + Math.cos(a) * q * 1.3, 0.99 + r() * 0.05, -0.14 + Math.sin(a) * q * 1.3, 0.035, 0.03, 0.035, 0.012, M.woodDark, { cast: false }); } }
    this.col(x, y, z, yaw, 0.25, 0.25, 0.8, 'wood', { nav: false, decal: true });
  }
  /** C-frame overbed table with a meal tray */
  overbed(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    f.rbox(0, 0.05, 0, 0.62, 0.05, 0.05, 0.012, M.steel); for (const k of [-1, 1]) { f.rbox(k * 0.3, 0.05, 0, 0.05, 0.05, 0.4, 0.012, M.steel); for (const s of [-1, 1]) f.cyl(k * 0.3, 0.025, s * 0.18, 0.025, 0.03, M.rubber, { rz: PI / 2, seg: 8 }); }
    f.rbox(-0.3, 0.48, 0, 0.05, 0.86, 0.07, 0.012, M.steel); f.rbox(0.06, 0.93, 0, 0.8, 0.03, 0.42, 0.012, M.laminate);
    if (!o.bare) { f.rbox(0.08, 0.955, 0, 0.42, 0.018, 0.3, 0.008, M.plasticBlue, { cast: false }); f.cyl(0.02, 0.972, 0, 0.1, 0.018, M.plasticWhite, { seg: 20, cast: false }); f.cyl(0.21, 0.995, -0.07, 0.03, 0.07, M.plasticWhite, { seg: 12, cast: false }); f.rbox(0.03, 0.987, 0.01, 0.09, 0.02, 0.07, 0.008, M.woodDark, { cast: false }); f.box(0.17, 0.968, 0.06, 0.014, 0.004, 0.16, M.chrome, { ry: 0.3, cast: false }); }
    this.col(x, y, z, yaw, 0.4, 0.2, 0.95, 'metal', { nav: false });
  }
  /** padded visitor chair with wooden arms */
  chair(x, y, z, yaw, o = {}) {
    const M = this.M, f = o.tipped ? this.F(x, y + 0.3, z, yaw, -1.5) : this.F(x, y, z, yaw), m = o.mat || M.vinylPad;
    f.rbox(0, 0.42, 0, 0.5, 0.1, 0.48, 0.03, m); f.rbox(0, 0.76, -0.25, 0.5, 0.5, 0.08, 0.03, m, { rx: -0.14 });
    for (const s of [-1, 1]) { f.box(s * 0.28, 0.3, 0.2, 0.035, 0.6, 0.04, M.wood); f.box(s * 0.28, 0.48, -0.27, 0.035, 0.96, 0.04, M.wood, { rx: -0.1 }); f.rbox(s * 0.28, 0.62, -0.03, 0.05, 0.03, 0.52, 0.01, M.wood); }
    this.col(x, y, z, yaw, 0.3, 0.32, o.tipped ? 0.6 : 0.95, 'wood', { nav: false });
  }
  /** patient monitor on a roll stand */
  vitals(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; f.tube(V(0, 0.08, 0), V(Math.cos(a) * 0.26, 0.06, Math.sin(a) * 0.26), 0.016, M.steel); f.cyl(Math.cos(a) * 0.26, 0.026, Math.sin(a) * 0.26, 0.026, 0.03, M.rubber, { seg: 8 }); }
    f.cyl(0, 0.62, 0, 0.018, 1.1, M.steel, { seg: 10 }); f.rbox(0, 1.3, 0, 0.36, 0.3, 0.14, 0.025, M.plasticCream, { rx: 0.1 });
    if (o.art !== null) this.art(f, o.art || 'vitals', 0, 1.31, 0.078, 0.28, { rx: 0.1 }); else f.box(0, 1.31, 0.075, 0.28, 0.21, 0.004, M.lampOff, { rx: 0.1, cast: false });
    f.pipe([V(-0.1, 1.45, 0), V(-0.1, 1.5, 0), V(0.1, 1.5, 0), V(0.1, 1.45, 0)], 0.012, M.plasticBlack); f.ring(0, 0.95, 0.05, 0.08, 0.008, M.plasticBlack, { ry: 0, cast: false }); f.rbox(0, 0.72, 0.02, 0.26, 0.16, 0.2, 0.02, M.steel);
    f.pipe([V(0.12, 1.18, 0.06), V(0.24, 0.8, 0.14), V(0.3, 0.3, 0.24), V(0.46, 0.012, 0.36)], 0.005, M.plasticBlack, { cast: false, seg: 5 });
    this.level.addBox(V(x - 0.14, y, z - 0.14), V(x + 0.14, y + 1.45, z + 0.14), { kind: 'metal', nav: false, noDecal: true, porous: 0.3 });
  }
  /** leather restraints left buckled on a bed's rails */
  restraints(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); for (const lz of [-0.3, 0.55]) { f.rbox(0, 0.755, lz, 0.98, 0.012, 0.055, 0.005, M.woodDark, { cast: false }); f.box(0.1, 0.764, lz, 0.05, 0.008, 0.07, M.chrome, { cast: false }); for (const s of [-1, 1]) f.ring(s * 0.34, 0.775, lz, 0.045, 0.012, M.woodDark, { ry: 0, rx: PI / 2, cast: false }); } }

  // ------------------------------------------------------------------ on the walls
  /** hand-wash station: basin, elbow taps, splashback, soap and towel dispensers, bin */
  /** surgeons' scrub sink: a wall-hung steel trough with one bay per person, knee pads, elbow taps, brush and soap boxes */
  scrubSink(x, y, z, yaw, bays = 3, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), w = bays * 0.8, S = M.stainless;
    f.box(0, 1.22, 0.012, w, 0.86, 0.02, S, { tile: 1.6 }); f.rbox(0, 1.66, 0.03, w + 0.02, 0.03, 0.06, 0.008, S);
    // the trough: back, sloped floor, leaning apron, end cheeks, a rolled rim
    f.box(0, 0.8, 0.3, w - 0.04, 0.02, 0.5, S, { rx: 0.12 }); f.box(0, 0.9, 0.565, w, 0.34, 0.022, S, { rx: 0.2, tile: 1.6 }); f.pipe([V(-w / 2, 1.07, 0.6), V(w / 2, 1.07, 0.6)], 0.016, M.chrome);
    for (const s of [-1, 1]) { f.box(s * (w / 2 - 0.01), 0.9, 0.29, 0.02, 0.36, 0.58, S); f.pipe([V(s * w / 2, 1.07, 0.6), V(s * w / 2, 1.1, 0.03)], 0.014, M.chrome); f.pipe([V(s * (w / 2 - 0.12), 0.36, 0.03), V(s * (w / 2 - 0.12), 0.74, 0.5)], 0.018, M.steel); f.box(s * (w / 2 - 0.12), 0.55, 0.02, 0.05, 0.5, 0.03, M.steel); }
    f.box(0, 0.7, 0.29, w - 0.1, 0.12, 0.42, M.darkSteel);
    for (let i = 0; i < bays; i++) {
      const cx = (i - (bays - 1) / 2) * 0.8;
      f.cyl(cx, 1.3, 0.04, 0.035, 0.03, M.chrome, { rx: PI / 2, seg: 16 }); f.pipe([V(cx, 1.3, 0.04), V(cx, 1.36, 0.1), V(cx, 1.4, 0.18), V(cx, 1.38, 0.26), V(cx, 1.29, 0.3)], 0.013, M.chrome); f.cyl(cx, 1.275, 0.302, 0.02, 0.035, M.chrome, { rx: -0.3, seg: 12 });
      for (const s of [-1, 1]) { f.cyl(cx + s * 0.13, 1.24, 0.05, 0.02, 0.06, M.chrome, { rx: PI / 2, seg: 12 }); f.rbox(cx + s * 0.13, 1.23, 0.17, 0.026, 0.014, 0.22, 0.006, M.chrome, { rx: 0.15 }); f.cyl(cx + s * 0.13, 1.255, 0.05, 0.012, 0.004, s < 0 ? M.plasticRed : M.plasticBlue, { rx: PI / 2, seg: 10, cast: false }); }
      f.cyl(cx, 0.815, 0.3, 0.035, 0.006, M.darkSteel, { seg: 16, cast: false }); f.pipe([V(cx, 0.64, 0.29), V(cx, 0.45, 0.29), V(cx, 0.4, 0.22), V(cx, 0.46, 0.15), V(cx, 0.46, 0.02)], 0.022, M.chrome);
      f.rbox(cx, 0.66, 0.53, 0.3, 0.16, 0.035, 0.014, M.rubber); f.pipe([V(cx, 0.66, 0.5), V(cx, 0.66, 0.36)], 0.014, M.steel);
      if (i < bays - 1) { f.rbox(cx + 0.4, 1.46, 0.07, 0.11, 0.2, 0.09, 0.02, M.plasticWhite); f.rbox(cx + 0.4, 1.35, 0.1, 0.05, 0.02, 0.09, 0.006, M.plasticBlue); f.rbox(cx + 0.4, 1.2, 0.06, 0.13, 0.1, 0.08, 0.012, S); for (let k = 0; k < 3; k++) f.rbox(cx + 0.365 + k * 0.035, 1.255, 0.06, 0.028, 0.05, 0.06, 0.008, k === 1 ? M.plasticBlue : M.plasticCream, { cast: false }); }
    }
    if (o.gown) { f.rbox(w / 2 - 0.5, 1.085, 0.59, 0.5, 0.03, 0.12, 0.014, M.curtain.green); f.rbox(w / 2 - 0.5, 0.86, 0.645, 0.48, 0.46, 0.03, 0.014, M.curtain.green, { rx: 0.06 }); }
    const c = f.world(0, 0, 0.3); this.col(c.x, y, c.z, yaw, w / 2, 0.31, 1.1, 'metal');
  }
  basin(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    f.box(0, 1.15, 0.008, 0.95, 0.62, 0.014, M.stainless, { cast: false }); f.rbox(0, 0.84, 0.24, 0.58, 0.16, 0.44, 0.06, M.plasticWhite); f.rbox(0, 0.912, 0.25, 0.44, 0.03, 0.3, 0.012, M.plasticCream, { cast: false }); f.cyl(0, 0.928, 0.25, 0.024, 0.004, M.darkSteel, { seg: 12, cast: false });
    f.pipe([V(0, 1.0, 0.015), V(0, 1.02, 0.1), V(0, 1.1, 0.17), V(0, 1.02, 0.24)], 0.013, M.chrome); for (const s of [-1, 1]) { f.cyl(s * 0.11, 1.02, 0.05, 0.018, 0.07, M.chrome, { rx: PI / 2, seg: 10 }); f.rbox(s * 0.15, 1.02, 0.1, 0.13, 0.014, 0.022, 0.006, M.chrome); }
    f.pipe([V(0, 0.78, 0.22), V(0, 0.55, 0.22), V(0, 0.48, 0.12), V(0, 0.48, 0)], 0.02, M.chrome);
    f.rbox(-0.28, 1.36, 0.06, 0.11, 0.22, 0.1, 0.02, M.plasticWhite); f.box(-0.28, 1.27, 0.115, 0.06, 0.03, 0.004, M.plasticBlue, { cast: false }); f.rbox(0.22, 1.45, 0.07, 0.3, 0.34, 0.13, 0.02, M.plasticWhite); f.box(0.22, 1.26, 0.09, 0.2, 0.06, 0.004, M.paper, { rx: 0.2, cast: false });
    if (o.bin !== false) { f.cyl(0.55, 0.3, 0.22, 0.15, 0.58, M.stainless, { seg: 18 }); f.cyl(0.55, 0.6, 0.22, 0.155, 0.03, o.binMat || M.plasticBlack, { seg: 18 }); }
    if (o.poster !== false) this.art(f, 'hygiene', -0.72, 1.5, 0.012, 0.36);
    this.col(...f.world(0, 0, 0.25).toArray().map((v, i) => (i === 1 ? y : v)), yaw, 0.3, 0.24, 0.95, 'metal', { nav: false, decal: true });
  }
  gel(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 1.3, 0.05, 0.12, 0.26, 0.1, 0.02, M.plasticWhite); f.box(0, 1.33, 0.102, 0.07, 0.1, 0.003, M.plasticBlue, { cast: false }); f.rbox(0, 1.1, 0.06, 0.13, 0.012, 0.12, 0.005, M.plasticCream, { cast: false }); }
  /** fire point: extinguisher on a bracket, sign, call point */
  firePoint(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    if (!o.gone) { f.cyl(0, 0.62, 0.12, 0.085, 0.5, M.plasticRed, { seg: 18 }); f.cyl(0, 0.895, 0.12, 0.05, 0.05, M.plasticRed, { seg: 14 }); f.cyl(0, 0.94, 0.12, 0.022, 0.06, M.darkSteel, { seg: 10 }); f.rbox(0.03, 0.985, 0.12, 0.16, 0.02, 0.03, 0.006, M.darkSteel); f.pipe([V(0.03, 0.94, 0.13), V(0.13, 0.86, 0.15), V(0.12, 0.55, 0.16)], 0.011, M.rubber, { cast: false }); f.box(0, 0.66, 0.206, 0.1, 0.16, 0.004, M.paper, { cast: false }); }
    f.box(0, 0.8, 0.02, 0.1, 0.08, 0.05, M.darkSteel); this.plate(f, 'FIRE', 0, 1.5, 0.01, 0.26, { h: 0.12, bg: '#9a1f1a', fg: '#ece6d8' }); f.rbox(0.28, 1.32, 0.025, 0.11, 0.11, 0.045, 0.01, M.plasticRed); f.box(0.28, 1.32, 0.049, 0.06, 0.05, 0.003, M.plasticWhite, { cast: false });
  }
  clock(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); f.cyl(0, 0, 0.02, 0.165, 0.04, M.plasticBlack, { rx: PI / 2, seg: 30 }); const S = artSheets(M).print, r = S.put('clock', ...ART.clock.slice(1)); const g = geo('clockface', () => { const c = new THREE.CircleGeometry(0.152, 30), u = c.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, r.u0 + (r.u1 - r.u0) * u.getX(i), r.v0 + (r.v1 - r.v0) * u.getY(i)); return c; }); this.gb.add(g, new THREE.Matrix4().multiplyMatrices(f.m, f._lm(0, 0, 0.042, 1, 1, 1)), S.mat, 1, { keepUV: true, cast: false }); }
  phone(x, y, z, yaw, o = {}) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 1.42, 0.035, 0.16, 0.24, 0.07, 0.015, M.plasticCream); for (let i = 0; i < 12; i++) f.box(0.02 + (i % 3) * 0.026, 1.45 - Math.floor(i / 3) * 0.028, 0.072, 0.018, 0.018, 0.004, M.plasticBlack, { cast: false }); if (o.off) { f.pipe([V(-0.05, 1.32, 0.04), V(-0.08, 0.95, 0.07), V(-0.03, 0.62, 0.05), V(-0.06, 0.58, 0.06)], 0.006, M.plasticBlack, { cast: false, seg: 5 }); f.rbox(-0.06, 0.5, 0.06, 0.045, 0.2, 0.04, 0.015, M.plasticCream); } else f.rbox(-0.05, 1.42, 0.09, 0.045, 0.21, 0.04, 0.015, M.plasticCream); }
  sharps(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 1.15, 0.08, 0.2, 0.26, 0.14, 0.02, M.plasticYellow); f.rbox(0, 1.29, 0.08, 0.21, 0.04, 0.15, 0.01, M.plasticRed); f.box(0, 1.15, 0.152, 0.12, 0.1, 0.003, M.paper, { cast: false }); for (let i = 0; i < 3; i++) f.rbox(0, 1.44 + i * 0.105, 0.055, 0.25, 0.09, 0.09, 0.01, [M.plasticBlue, M.plasticWhite, M.painted.teal][i]); }
  /** glazed medicine cabinet: shelves of bottles and boxes. o.open: doors swung, half looted */
  medCabinet(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), r = rng(Math.floor(x * 61 + z * 23)), W = 0.95, H = 1.95, D = 0.42;
    f.box(0, H / 2, 0.015, W, H, 0.03, M.painted.white); for (const s of [-1, 1]) f.box(s * (W / 2 - 0.012), H / 2, D / 2, 0.024, H, D, M.painted.white); for (const v of [0.05, 0.78, H - 0.012]) f.box(0, v, D / 2, W, 0.024, D, M.painted.white);
    for (const s of [-1, 1]) { f.box(s * W / 4, 0.42, D - 0.01, W / 2 - 0.012, 0.7, 0.02, M.painted.white); f.box(s * 0.05, 0.46, D + 0.01, 0.012, 0.12, 0.016, M.chrome, { cast: false }); }
    for (let k = 0; k < 4; k++) { const sy = 0.82 + k * 0.28; if (k) f.box(0, sy - 0.01, D / 2, W - 0.05, 0.01, D - 0.06, M.glass, { cast: false }); for (let lx = -W / 2 + 0.07; lx < W / 2 - 0.07;) { const w = 0.05 + r() * 0.06; if (r() < (o.open ? 0.6 : 0.2)) { lx += w; continue; } if (r() < 0.5) { f.cyl(lx + w / 2, sy + 0.05, 0.2 + r() * 0.1, w * 0.42, 0.1, [M.plasticWhite, M.brass || M.plasticYellow, M.painted.blue][Math.floor(r() * 3)], { seg: 10, cast: false }); f.cyl(lx + w / 2, sy + 0.11, 0.2, w * 0.3, 0.02, M.plasticWhite, { seg: 10, cast: false }); } else f.box(lx + w / 2, sy + 0.06, 0.2 + r() * 0.08, w, 0.09 + r() * 0.06, 0.1, [M.plasticWhite, M.painted.teal, M.painted.cream, M.painted.red][Math.floor(r() * 4)], { cast: false, rz: r() < 0.1 ? 0.35 : 0 }); lx += w + 0.012; } }
    for (const s of [-1, 1]) { const a = o.open ? s * 1.9 : 0, dw = W / 2 - 0.01, hx = s * (W / 2 - 0.01), cx = hx - s * Math.cos(a) * dw / 2, cz = D + Math.abs(Math.sin(a)) * dw / 2; f.box(cx, 1.36, cz, dw - 0.05, 1.06, 0.006, M.glass, { ry: a, cast: false }); for (const v of [0.82, 1.91]) f.box(cx, v, cz, dw, 0.045, 0.02, M.painted.white, { ry: a }); f.box(hx, 1.36, D, 0.03, 1.12, 0.02, M.painted.white); f.box(hx - s * Math.cos(a) * dw, 1.36, D + Math.abs(Math.sin(a)) * dw, 0.03, 1.12, 0.02, M.painted.white, { ry: a }); }
    this.col(...this._at(f, 0, D / 2, y), yaw, W / 2, D / 2, H, 'metal', { decal: true, nav: false });
  }
  _at(f, x, z, y) { const p = f.world(x, 0, z); return [p.x, y, p.z]; }
  /** chrome wire racking with boxes, linen and bins (len along x, back at z 0) */
  rack(x, y, z, yaw, len = 1.5, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), r = rng(Math.floor(x * 43 + z * 67)), D = 0.5, H = 1.85, art = o.art;
    for (const s of [-1, 1]) for (const k of [0.03, D - 0.03]) f.cyl(s * (len / 2 - 0.02), H / 2, k, 0.013, H, M.chrome, { seg: 8 });
    for (let k = 0; k < 4; k++) { const sy = 0.18 + k * 0.52; for (const q of [0.03, D - 0.03]) f.box(0, sy, q, len, 0.02, 0.014, M.chrome); for (let i = 0; i < 6; i++) f.box(0, sy + 0.008, 0.06 + i * 0.075, len, 0.005, 0.005, M.chrome, { cast: false });
      for (let lx = -len / 2 + 0.06; lx < len / 2 - 0.2;) { const w = 0.22 + r() * 0.2, u = r(); if (lx + w > len / 2 - 0.04) break; if (u < 0.15) { lx += w; continue; } const h = 0.16 + r() * 0.2; if (u < 0.45) f.box(lx + w / 2, sy + 0.012 + h / 2, D / 2, w, h, 0.34 + r() * 0.06, M.cardboard, { ry: (r() - 0.5) * 0.15 }); else if (u < 0.7) for (let q = 0; q < 4; q++) f.rbox(lx + w / 2, sy + 0.04 + q * 0.055, D / 2, w, 0.05, 0.34, 0.02, q % 2 ? M.linen : M.scrubs, { cast: q === 3 }); else f.rbox(lx + w / 2, sy + 0.1, D / 2, w, 0.17, 0.36, 0.015, [M.plasticBlue, M.plasticWhite, M.plasticYellow][Math.floor(r() * 3)]); if (art && u < 0.45 && w > 0.28) this.art(f, art, lx + w / 2, sy + 0.012 + h / 2, D / 2 + 0.215, Math.min(w - 0.03, h * 1.9)); lx += w + 0.03; } }
    this.col(...this._at(f, 0, D / 2, y), yaw, len / 2, D / 2, H, 'metal', { porous: 0.5 });
  }
  /** row of steel lockers. o.open: indices with the door ajar */
  staffLockers(x, y, z, yaw, n = 4, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), w = 0.32, D = 0.45, H = 1.8, m = o.mat || M.painted.teal, op = new Set(o.open || []);
    f.box(0, 0.05, D / 2, n * w, 0.1, D - 0.04, M.darkSteel); f.box(0, H / 2 + 0.1, 0.01, n * w, H, 0.02, m); f.box(0, H + 0.09, D / 2, n * w, 0.02, D, m); for (let i = 0; i <= n; i++) f.box(-n * w / 2 + i * w, H / 2 + 0.1, D / 2, 0.014, H, D, m);
    for (let i = 0; i < n; i++) { const cx = -n * w / 2 + (i + 0.5) * w, a = op.has(i) ? 1.5 : 0, hx = cx - w / 2 + 0.012; if (a) { f.box(cx, H / 2 + 0.1, 0.03, w - 0.03, H, 0.004, M.plasticBlack, { cast: false }); f.box(cx, 1.55, D / 2, w - 0.03, 0.012, D - 0.05, m); f.rbox(cx, 1.15, 0.12, 0.2, 0.62, 0.08, 0.03, M.scrubs); } const c = f.world(hx, 0, D), q = this.F(c.x, y, c.z, yaw - a); q.box(w / 2 - 0.012, H / 2 + 0.1, 0, w - 0.02, H - 0.03, 0.018, m); for (let k = 0; k < 4; k++) q.box(w / 2, 1.62 + k * 0.045, 0.011, 0.16, 0.012, 0.004, M.plasticBlack, { cast: false }); q.box(w - 0.06, 1.05, 0.02, 0.024, 0.1, 0.022, M.chrome, { cast: false }); }
    this.col(...this._at(f, 0, D / 2, y), yaw, n * w / 2, D / 2, H + 0.1, 'metal', { decal: true });
  }

  // ------------------------------------------------------------------ lit things
  /** box sign hung from the ceiling or on a wall (o.wall), glowing on both faces */
  exitSign(x, y, z, yaw, o = {}) { const M = this.M, f = this.F(x, y, z, yaw), D = o.wall ? 0.05 : 0; f.rbox(0, 0, D, 0.46, 0.2, 0.08, 0.012, M.plasticWhite); this.art(f, 'exit', 0, 0, D + 0.043, 0.42, { h: 0.157 }); if (!o.wall) { this.art(f, 'exit', 0, 0, -0.043, 0.42, { h: 0.157, ry: PI }); for (const s of [-1, 1]) f.cyl(s * 0.15, (o.ceil - y) / 2 + 0.05, 0, 0.006, o.ceil - y - 0.1, M.chrome, { seg: 6, cast: false }); } }
  /** lit film viewer with a chest series */
  xrayBox(x, y, z, yaw, lights) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 1.6, 0.05, 1.0, 0.72, 0.1, 0.015, M.plasticCream); this.art(f, 'xray', 0, 1.6, 0.102, 0.92); if (lights) lights.add('cold', f.world(0, 1.6, 0.25), { dir: f.world(0, 1.3, 1).sub(f.world(0, 1.6, 0.25)), intensity: 7, range: 4.5, angle: 1.3 }); }
  tv(x, y, z, yaw, lights) { const M = this.M, f = this.F(x, y, z, yaw); f.box(0, 0.05, 0.08, 0.2, 0.2, 0.16, M.darkSteel); f.rbox(0, 0, 0.2, 1.06, 0.66, 0.07, 0.015, M.plasticBlack, { rx: 0.14 }); this.art(f, 'tv', 0, 0, 0.2375, 0.98, { rx: 0.14, h: 0.565 }); if (lights) lights.add('cold', f.world(0, -0.05, 0.4), { dir: f.world(0, -0.8, 1.4).sub(f.world(0, 0, 0.4)), intensity: 6, range: 5, angle: 1.3 }); }
  /** battery twin-head emergency light above a door */
  twinFlood(x, y, z, yaw, lights, o = {}) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 0, 0.06, 0.36, 0.17, 0.11, 0.015, M.plasticCream); f.box(0.1, -0.03, 0.117, 0.02, 0.02, 0.004, M.lampRed, { cast: false }); for (const s of [-1, 1]) { f.cyl(s * 0.12, 0.13, 0.07, 0.055, 0.08, M.plasticCream, { rx: PI / 2 + 0.4, seg: 16 }); f.cyl(s * 0.12, 0.112, 0.112, 0.046, 0.008, M.lampWhite, { rx: PI / 2 + 0.4, seg: 16, cast: false }); } lights.add('flood', f.world(0, 0.08, 0.25), { dir: f.world(o.aim || 0, -0.75, 1.25).sub(f.world(0, 0.08, 0.25)), intensity: o.intensity ?? 40, range: o.range ?? 11 }); }
  /** red bulkhead */
  redLamp(x, y, z, yaw, lights, o = {}) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 0, 0.03, 0.26, 0.16, 0.06, 0.02, M.darkSteel); f.rbox(0, 0, 0.085, 0.2, 0.11, 0.07, 0.03, M.lampRed, { cast: false }); for (const k of [-0.05, 0.05]) f.pipe([V(k, 0.08, 0.04), V(k, 0.07, 0.14), V(k, -0.07, 0.14), V(k, -0.08, 0.04)], 0.005, M.steel, { cast: false, seg: 5 }); lights.add('emergency', f.world(0, 0, 0.24), { dir: f.world(0, -0.7, 1.1).sub(f.world(0, 0, 0.24)), intensity: o.intensity ?? 26, range: o.range ?? 10 }); }
  /** build a lamp whose glow must follow its own light (flickering or dead) as a separate mesh */
  _lamp(lights, type, pos, o, build) {
    const sep = o.flicker || o.off, saved = this.kit.gb; let mesh; if (sep) this.kit.gb = new GeoBuilder(1000);
    build(o.off ? this.M.lampOff : lights.lampMat(pos.x, pos.z, type, 'lampWhite', false, pos.y - 0.3));
    if (sep) { mesh = new THREE.Group(); this.kit.gb.build(mesh); this.kit.scene.add(mesh); this.kit.gb = saved; saved.vis?.trackGroup(mesh); }
    return lights.add(type, pos, { ...o, mesh });
  }
  /** round caged bulkhead under a slab */
  cageLamp(lights, x, top, z, o = {}) { const M = this.M; this._lamp(lights, 'cage', V(x, top - 0.24, z), o, (lit) => { const f = this.F(x, top, z); f.cyl(0, -0.03, 0, 0.15, 0.06, M.darkSteel, { seg: 20 }); f.cyl(0, -0.1, 0, 0.1, 0.1, lit, { seg: 18, cast: false }); for (let i = 0; i < 4; i++) { const a = i * PI / 4, c = Math.cos(a) * 0.125, s = Math.sin(a) * 0.125; f.pipe([V(c, -0.05, s), V(c, -0.16, s), V(-c, -0.16, -s), V(-c, -0.05, -s)], 0.005, M.steel, { cast: false, seg: 5 }); } f.ring(0, -0.11, 0, 0.127, 0.005, M.steel, { rx: PI / 2, ry: 0, cast: false }); }); }
  /** drum pendant on a rod for the tall halls */
  pendant(lights, x, top, z, o = {}) { const M = this.M, drop = o.drop ?? 1.5, R = o.r ?? 0.42; this._lamp(lights, 'fluoro', V(x, top - drop - 0.2, z), { intensity: 110, ...o }, (lit) => { const f = this.F(x, top, z); f.cyl(0, -0.02, 0, 0.09, 0.04, M.steel, { seg: 16 }); f.cyl(0, -drop / 2, 0, 0.008, drop, M.darkSteel, { seg: 6, cast: false }); f.cyl(0, -drop, 0, R, 0.2, M.painted.cream, { seg: 36 }); f.cyl(0, -drop + 0.105, 0, R + 0.012, 0.018, M.brass || M.steel, { seg: 36, cast: false }); f.cyl(0, -drop - 0.092, 0, R + 0.012, 0.018, M.brass || M.steel, { seg: 36, cast: false }); f.cyl(0, -drop - 0.103, 0, R - 0.03, 0.008, lit, { seg: 36, cast: false }); }); }
  /** wall batten: a tube in a wire guard (stairs) */
  batten(lights, x, y, z, yaw, o = {}) { const M = this.M, p = this.F(x, y, z, yaw).world(0, -0.05, 0.3); this._lamp(lights, 'fluoro', p, { intensity: 40, ...o }, (lit) => { const f = this.F(x, y, z, yaw); f.rbox(0, 0, 0.035, 1.25, 0.11, 0.07, 0.012, M.painted.white); f.cyl(0, 0, 0.095, 0.02, 1.16, lit, { rz: PI / 2, seg: 10, cast: false }); for (let i = 0; i < 6; i++) f.pipe([V(-0.5 + i * 0.2, 0.06, 0.03), V(-0.5 + i * 0.2, 0.05, 0.14), V(-0.5 + i * 0.2, -0.05, 0.14), V(-0.5 + i * 0.2, -0.06, 0.03)], 0.003, M.steel, { cast: false, seg: 4 }); }); }

  // ------------------------------------------------------------------ isolation, theatres, mortuary
  /** clear polythene hung from the ceiling between two points, taped to the floor. o.torn: 0..1 pulled aside */
  poly(a, b, y, ceilY, o = {}) {
    const M = this.M; M.polySheet ||= (() => { const m = M.glass.clone(); m.color.setHex(0xb8c4c0); m.opacity = 0.3; m.roughness = 0.28; m.onBeforeCompile = M.glass.onBeforeCompile; m.customProgramCacheKey = M.glass.customProgramCacheKey; return m; })();
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, N = Math.ceil(L / 0.12), R = 7, pos = [], uv = [], idx = [], torn = o.torn || 0;
    for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) { const t = i / N, v = j / R, fall = 1 - v, pull = torn * v * v * t, s = (t - pull) * L, w = Math.sin(t * L * 5.1 + a[0]) * 0.035 * v + Math.sin(t * L * 13 + v * 3) * 0.015 * v; pos.push(a[0] + ux * s - uz * w, y + 0.02 + (ceilY - y - 0.04) * fall, a[1] + uz * s + ux * w); uv.push(t * L, v * 3); }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); this.gb.add(g, new THREE.Matrix4(), M.polySheet, 1, { cast: false });
    const f = this.F(a[0], ceilY, a[1], Math.atan2(-dz, dx)); f.box(L / 2, -0.02, 0, L, 0.04, 0.05, M.plasticYellow, { cast: false }); if (!torn) f.box(L / 2, y - ceilY + 0.004, 0, L, 0.006, 0.1, M.plasticYellow, { cast: false });
  }
  /** anaesthesia machine: gas block, ventilator bellows, monitor, vaporisers, breathing hoses */
  anaesthesia(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw);
    f.rbox(0, 0.42, 0, 0.7, 0.62, 0.56, 0.025, M.plasticCream); for (let i = 0; i < 3; i++) { f.box(0, 0.24 + i * 0.19, 0.282, 0.6, 0.006, 0.006, M.plasticBlack, { cast: false }); f.box(0, 0.33 + i * 0.19, 0.29, 0.24, 0.016, 0.02, M.chrome, { cast: false }); }
    for (const s of [-1, 1]) for (const k of [-1, 1]) f.cyl(s * 0.28, 0.06, k * 0.22, 0.06, 0.05, M.rubber, { rz: PI / 2, seg: 12 });
    f.rbox(0, 0.86, 0.04, 0.78, 0.04, 0.6, 0.012, M.stainless); f.rbox(0, 1.22, -0.16, 0.7, 0.68, 0.22, 0.025, M.plasticCream); this.art(f, o.art || 'vitals', -0.14, 1.38, -0.047, 0.32); for (let i = 0; i < 5; i++) f.cyl(0.14 + i * 0.045, 1.42, -0.04, 0.012, 0.22, M.ivBag, { seg: 8, cast: false }); for (let i = 0; i < 3; i++) f.cyl(0.14 + i * 0.08, 1.24, -0.035, 0.02, 0.03, [M.plasticBlue, M.plasticWhite, M.plasticBlack][i], { rx: PI / 2, seg: 12, cast: false });
    for (const [i, m] of [M.plasticYellow, M.painted.blue].entries()) { f.rbox(-0.2 + i * 0.15, 1.04, 0.0, 0.11, 0.2, 0.13, 0.02, m); f.cyl(-0.2 + i * 0.15, 1.16, 0.0, 0.045, 0.05, M.plasticBlack, { seg: 16 }); }
    f.cyl(0.24, 1.02, 0.12, 0.08, 0.26, M.ivBag, { seg: 18, cast: false }); for (let i = 0; i < 6; i++) f.cyl(0.24, 0.92 + i * 0.026, 0.12, 0.062, 0.014, M.rubber, { seg: 18, cast: false });
    for (const k of [0, 1]) f.pipe([V(0.34, 0.95 + k * 0.05, 0.2), V(0.55, 0.72, 0.34 + k * 0.08), V(0.8, 0.8, 0.42 + k * 0.05), V(0.96, 1.02, 0.44)], 0.02, k ? M.plasticBlue : M.ivBag, { cast: false, seg: 8 });
    for (const [i, m] of [M.painted.green, M.painted.blue].entries()) { f.cyl(-0.18 + i * 0.3, 0.72, -0.36, 0.085, 1.05, m, { seg: 16 }); f.cyl(-0.18 + i * 0.3, 1.28, -0.36, 0.035, 0.08, M.steel, { seg: 10 }); }
    this.col(x, y, z, yaw, 0.4, 0.42, 1.55, 'metal', { decal: true });
  }
  /** Mayo stand / instrument trolley with a draped tray */
  instruments(x, y, z, yaw, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), r = rng(Math.floor(x * 19 + z * 83));
    for (const s of [-1, 1]) for (const k of [-1, 1]) { f.cyl(s * 0.36, 0.46, k * 0.2, 0.012, 0.86, M.chrome, { seg: 8 }); f.cyl(s * 0.36, 0.03, k * 0.2, 0.03, 0.025, M.rubber, { rz: PI / 2, seg: 10 }); }
    for (const v of [0.25, 0.88]) f.box(0, v, 0, 0.8, 0.018, 0.48, M.stainless); f.box(0, 0.893, 0, 0.72, 0.006, 0.42, M.scrubs, { cast: false });
    for (let i = 0; i < 11; i++) { const lx = -0.3 + i * 0.058, l = 0.14 + r() * 0.08; f.box(lx, 0.9, 0.02, 0.009, 0.006, l, M.chrome, { ry: (r() - 0.5) * (o.mess ? 1.6 : 0.12), cast: false }); if (i % 2) for (const s of [-1, 1]) f.ring(lx + s * 0.012, 0.9, 0.02 + l / 2, 0.012, 0.0025, M.chrome, { rx: PI / 2, ry: 0, cast: false }); }
    f.rbox(0.28, 0.92, -0.13, 0.14, 0.05, 0.1, 0.02, M.stainless); f.box(-0.18, 0.266, 0, 0.3, 0.012, 0.3, M.linen, { cast: false }); if (o.blood) f.box(-0.05, 0.898, 0.03, 0.22, 0.003, 0.16, M.blood, { ry: 0.5, cast: false });
    this.col(x, y, z, yaw, 0.4, 0.26, 0.92, 'metal', { nav: false });
  }
  kickBucket(x, y, z) { const M = this.M, f = this.F(x, y, z); f.cyl(0, 0.2, 0, 0.16, 0.26, M.stainless, { seg: 20 }); f.cyl(0, 0.325, 0, 0.145, 0.01, M.blood, { seg: 18, cast: false }); f.ring(0, 0.08, 0, 0.2, 0.014, M.chrome, { rx: PI / 2, ry: 0 }); f.rbox(0.03, 0.335, 0.02, 0.14, 0.04, 0.1, 0.02, M.linen, { cast: false }); }
  stool(x, y, z, o = {}) { const M = this.M, f = o.tipped ? this.F(x, y + 0.2, z, o.yaw || 0, 1.5) : this.F(x, y, z); for (let i = 0; i < 5; i++) { const a = i * 1.2566; f.tube(V(0, 0.08, 0), V(Math.cos(a) * 0.24, 0.05, Math.sin(a) * 0.24), 0.014, M.chrome); f.cyl(Math.cos(a) * 0.24, 0.025, Math.sin(a) * 0.24, 0.024, 0.025, M.rubber, { seg: 8 }); } f.cyl(0, 0.3, 0, 0.022, 0.42, M.chrome, { seg: 10 }); f.cyl(0, 0.54, 0, 0.18, 0.07, M.vinylPad, { seg: 24 }); }
  /** stainless bench with sinks, a scale and jars (len along x, back at z 0) */
  steelBench(x, y, z, yaw, len = 3, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), D = 0.68, r = rng(Math.floor(x * 11 + z * 5));
    f.rbox(0, 0.89, D / 2, len, 0.05, D, 0.012, M.stainless, { tile: 1.2 }); f.box(0, 1.12, 0.015, len, 0.42, 0.02, M.stainless); f.box(0, 0.3, D / 2, len - 0.1, 0.025, D - 0.12, M.stainless);
    for (const s of [-1, 1]) for (const k of [0.07, D - 0.07]) f.cyl(s * (len / 2 - 0.06), 0.44, k, 0.02, 0.86, M.stainless, { seg: 10 });
    for (const sx of o.sinks || [-len / 4]) { f.box(sx, 0.918, D / 2 + 0.02, 0.56, 0.006, 0.42, M.darkSteel, { cast: false }); for (const s of [-1, 1]) { f.box(sx + s * 0.29, 0.922, D / 2 + 0.02, 0.02, 0.014, 0.46, M.stainless, { cast: false }); f.box(sx, 0.922, D / 2 + 0.02 + s * 0.22, 0.6, 0.014, 0.02, M.stainless, { cast: false }); } f.rbox(sx, 0.72, D / 2 + 0.02, 0.56, 0.32, 0.42, 0.03, M.stainless); f.pipe([V(sx, 0.92, 0.06), V(sx, 1.28, 0.06), V(sx, 1.34, 0.16), V(sx, 1.28, 0.26)], 0.014, M.chrome); for (const s of [-1, 1]) f.rbox(sx + s * 0.13, 0.96, 0.07, 0.1, 0.018, 0.025, 0.008, M.chrome, { cast: false }); }
    if (o.scale) { const sx = o.scale; f.pipe([V(sx, 1.33, 0.03), V(sx, 1.72, 0.03), V(sx, 1.72, 0.32)], 0.016, M.steel); f.cyl(sx, 1.58, 0.32, 0.13, 0.05, M.plasticWhite, { rx: PI / 2, seg: 26 }); f.box(sx, 1.6, 0.348, 0.008, 0.1, 0.004, M.plasticRed, { rz: -0.7, cast: false }); for (const s of [-1, 1]) f.tube(V(sx, 1.45, 0.32), V(sx + s * 0.13, 1.24, 0.32), 0.004, M.chrome, { cast: false }); f.cyl(sx, 1.215, 0.32, 0.16, 0.05, M.stainless, { seg: 24 }); }
    for (let i = 0; i < (o.jars || 0); i++) { const jx = len / 2 - 0.18 - i * 0.19; f.cyl(jx, 1.02, 0.18 + r() * 0.12, 0.06, 0.2, M.glass, { seg: 16, cast: false }); f.cyl(jx, 0.99, 0.18, 0.052, 0.13, M.ivLine, { seg: 14, cast: false }); f.rbox(jx, 0.98, 0.2, 0.05, 0.07, 0.05, 0.02, i % 2 ? M.blood : M.burlap, { cast: false }); f.cyl(jx, 1.13, 0.2, 0.062, 0.02, M.plasticBlack, { seg: 16, cast: false }); }
    f.rbox(len / 4, 0.94, D / 2, 0.32, 0.05, 0.22, 0.02, M.stainless, { cast: false }); for (let i = 0; i < 4; i++) f.box(len / 4 - 0.1 + i * 0.06, 0.968, D / 2, 0.012, 0.006, 0.17, M.chrome, { ry: (r() - 0.5) * 0.5, cast: false });
    this.col(...this._at(f, 0, D / 2, y), yaw, len / 2, D / 2, 0.95, 'metal', { decal: true });
  }

  // ------------------------------------------------------------------ service tunnel
  /** pipes side by side under a slab along x: spec [[radius, material, drop]]; hangers every 2.4 m, valves and flow bands */
  pipeBank(x0, x1, z, top, spec, o = {}) {
    const M = this.M, L = x1 - x0, f = this.F(x0, top, z), dir = o.dir || 1; let zz = 0;
    const at = spec.map(([r]) => { zz += r + 0.05; const c = zz; zz += r + 0.03; return c * dir; });
    spec.forEach(([r, m, drop], i) => { const v = -(drop ?? 0.34); f.cyl(L / 2, v, at[i], r, L, m, { rz: PI / 2, seg: 18 }); for (let x = 2.3 + i * 0.7; x < L - 0.5; x += 7.3) f.cyl(x, v, at[i], r + 0.012, 0.05, M.steel, { rz: PI / 2, seg: 18, cast: false }); for (let x = 1.2 + i * 0.4; x < L; x += 9.6) f.cyl(x, v, at[i], r + 0.004, 0.26, [M.plasticYellow, M.plasticRed, M.plasticBlue, M.painted.green][i % 4], { rz: PI / 2, seg: 18, cast: false });
      if (r > 0.06) for (let x = 6.4 + i * 3.1; x < L - 1; x += 14.5) { f.cyl(x, v, at[i], r + 0.045, 0.16, M.darkSteel, { rz: PI / 2, seg: 18 }); f.cyl(x, v - r - 0.1, at[i], 0.015, 0.16, M.steel, { seg: 8 }); f.ring(x, v - r - 0.18, at[i], 0.11, 0.012, M.plasticRed, { rx: PI / 2, ry: 0 }); f.box(x, v - r - 0.18, at[i], 0.2, 0.01, 0.018, M.plasticRed, { cast: false }); } });
    for (let x = 0.8; x < L; x += 2.4) { const d = Math.max(...spec.map(([r, , q]) => (q ?? 0.34) + r)) + 0.02; f.box(x, -d, zz * dir / 2, 0.045, 0.03, zz + 0.06, M.galvanized || M.steel); for (const e of [0.0, zz]) f.cyl(x, -d / 2, e * dir, 0.007, d, M.steel, { seg: 6, cast: false }); }
  }
  /** ladder cable tray along x with bundled cables */
  cableTray(x0, x1, z, y) { const M = this.M, L = x1 - x0, f = this.F(x0, y, z); for (const s of [-1, 1]) f.box(L / 2, 0.03, s * 0.16, L, 0.07, 0.012, M.galvanized || M.steel); for (let x = 0.2; x < L; x += 0.4) f.box(x, 0, 0, 0.03, 0.012, 0.32, M.galvanized || M.steel, { cast: false }); [[-0.09, 0.024, M.plasticBlack], [-0.03, 0.018, M.plasticBlack], [0.02, 0.02, M.painted.orange], [0.07, 0.015, M.plasticBlue], [0.11, 0.02, M.plasticBlack]].forEach(([q, r, m], i) => { let p = V(0, r + 0.01, q); const pts = [p]; for (let x = 3; x < L; x += 3) pts.push(V(x, r + 0.01, q + Math.sin(x * 1.3 + i) * 0.02)); pts.push(V(L, r + 0.01, q)); f.pipe(pts, r, m, { cast: false, seg: 7 }); }); for (let x = 1; x < L; x += 3) f.cyl(x, 0.24, 0.15, 0.006, 0.42, M.steel, { seg: 6, cast: false }); }
  /** oxygen cylinders chained to a wall rack (n across x, back at z 0) */
  cylinders(x, y, z, yaw, n = 5, o = {}) { const M = this.M, f = this.F(x, y, z, yaw), L = n * 0.28; for (const v of [0.45, 1.05]) f.box(0, v, 0.03, L, 0.05, 0.05, M.darkSteel); for (let i = 0; i < n; i++) { if ((o.gone || []).includes(i)) continue; const cx = -L / 2 + 0.14 + i * 0.28, m = i % 3 === 2 ? M.painted.gray : M.painted.green; f.cyl(cx, 0.7, 0.17, 0.115, 1.36, m, { seg: 20 }); f.cyl(cx, 1.42, 0.17, 0.075, 0.1, m, { seg: 18 }); f.cyl(cx, 1.5, 0.17, 0.035, 0.09, M.steel, { seg: 10 }); f.rbox(cx, 1.56, 0.17, 0.12, 0.03, 0.03, 0.008, M.steel); f.box(cx, 0.95, 0.286, 0.09, 0.12, 0.003, M.paper, { cast: false }); } for (const v of [0.47, 1.07]) f.pipe([V(-L / 2, v, 0.05), V(-L / 2 + 0.03, v - 0.03, 0.29), V(0, v - 0.05, 0.3), V(L / 2 - 0.03, v - 0.03, 0.29), V(L / 2, v, 0.05)], 0.007, M.steel, { cast: false, seg: 5 }); this.col(...this._at(f, 0, 0.16, y), yaw, L / 2, 0.16, 1.55, 'metal', { decal: true }); }
  /** wheeled clinical waste bin. o.open: overfull, lid thrown back */
  wasteBin(x, y, z, yaw, o = {}) { const M = this.M, f = o.tipped ? this.F(x, y + 0.3, z, yaw, 1.5) : this.F(x, y, z, yaw), m = o.mat || M.plasticYellow; f.rbox(0, 0.6, 0, 0.58, 0.92, 0.68, 0.05, m); f.rbox(0, 1.05, 0, 0.64, 0.05, 0.76, 0.02, m); for (const s of [-1, 1]) f.cyl(s * 0.26, 0.1, -0.28, 0.1, 0.05, M.rubber, { rz: PI / 2, seg: 16 }); if (o.open) { f.rbox(0, 1.22, -0.42, 0.62, 0.05, 0.7, 0.02, m, { rx: 1.75 }); f.rbox(0.05, 1.12, 0.06, 0.46, 0.22, 0.5, 0.09, M.plasticRed); f.rbox(-0.12, 1.22, 0.12, 0.26, 0.16, 0.3, 0.07, M.rubber); } else f.rbox(0, 1.095, 0.02, 0.62, 0.05, 0.74, 0.02, m); this.art(f, 'biohazard', 0, 0.68, 0.343, 0.26); this.col(x, y, z, yaw, 0.32, 0.38, o.tipped ? 0.7 : 1.1, 'metal', { decal: true, nav: o.nav }); }
  /** electric tug with a string of linen trolleys, long axis z, the tug at -z */
  tug(x, y, z, yaw, n = 2) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 0.42, 0, 0.86, 0.44, 1.3, 0.05, M.plasticYellow); f.rbox(0, 0.72, 0.42, 0.8, 0.18, 0.4, 0.05, M.plasticBlack); f.rbox(0, 0.95, 0.62, 0.7, 0.5, 0.08, 0.03, M.plasticBlack); f.rbox(0, 0.78, -0.5, 0.8, 0.34, 0.24, 0.04, M.plasticYellow); f.cyl(0, 1.02, -0.36, 0.02, 0.34, M.darkSteel, { rx: 0.5, seg: 8 }); f.ring(0, 1.16, -0.28, 0.17, 0.016, M.rubber, { ry: 0, rx: 1.0 }); for (const s of [-1, 1]) { for (const k of [-0.42, 0.42]) f.cyl(s * 0.38, 0.18, k, 0.18, 0.12, M.rubber, { rz: PI / 2, seg: 18 }); f.cyl(s * 0.26, 0.6, -0.655, 0.06, 0.03, M.lampOff, { rx: PI / 2, seg: 14, cast: false }); } f.box(0, 0.3, -0.66, 0.84, 0.1, 0.03, M.hazard); this.col(x, y, z, yaw, 0.45, 0.68, 1.2, 'metal', { decal: true }); for (let i = 0; i < n; i++) { const c = f.world(0, 0, 1.45 + i * 1.25); f.tube(V(0, 0.2, 0.65 + i * 1.25), V(0, 0.2, 1.05 + i * 1.25), 0.02, M.darkSteel); this.linenCart(c.x, y, c.z, yaw + (i ? 0.08 : 0)); } }
  /** electrical switchboard: three cabinets, one open and burnt (back at z 0) */
  switchboard(x, y, z, yaw, o = {}) { const M = this.M, f = this.F(x, y, z, yaw); for (let i = 0; i < 3; i++) { const cx = (i - 1) * 0.72; f.rbox(cx, 1.0, 0.17, 0.7, 1.9, 0.34, 0.012, M.painted.gray); f.box(cx, 0.05, 0.17, 0.7, 0.1, 0.3, M.darkSteel); if (i === 1 && o.open) { f.box(cx, 1.1, 0.342, 0.6, 1.5, 0.004, M.plasticBlack, { cast: false }); for (let k = 0; k < 18; k++) f.box(cx - 0.2 + (k % 6) * 0.08, 0.7 + Math.floor(k / 6) * 0.3, 0.352, 0.06, 0.13, 0.03, k % 5 ? M.plasticWhite : M.plasticBlack, { cast: false }); for (let k = 0; k < 5; k++) f.pipe([V(cx - 0.22 + k * 0.1, 1.7, 0.35), V(cx - 0.2 + k * 0.09, 1.52, 0.4), V(cx - 0.18 + k * 0.08, 1.36, 0.36)], 0.006, [M.plasticRed, M.plasticBlack, M.plasticBlue, M.plasticYellow, M.painted.green][k], { cast: false, seg: 5 }); f.box(cx + 0.35 + 0.06, 1.1, 0.34 + 0.32, 0.62, 1.55, 0.02, M.painted.gray, { ry: -1.35 }); } else { f.box(cx, 1.1, 0.345, 0.6, 1.56, 0.012, M.painted.gray); f.box(cx + 0.24, 1.1, 0.36, 0.03, 0.14, 0.03, M.chrome, { cast: false }); for (let k = 0; k < 3; k++) f.cyl(cx - 0.16 + k * 0.13, 1.66, 0.358, 0.022, 0.02, k ? M.lampOff : (o.dead ? M.lampOff : M.lampGreen), { rx: PI / 2, seg: 12, cast: false }); f.cyl(cx - 0.05, 1.42, 0.356, 0.07, 0.014, M.plasticWhite, { rx: PI / 2, seg: 20, cast: false }); } } this.plate(f, 'DANGER  415 V', -0.72, 0.8, 0.354, 0.4, { h: 0.12, bg: '#c79a1c', fg: '#17150e' }); this.col(...this._at(f, 0, 0.18, y), yaw, 1.08, 0.18, 1.95, 'metal', { decal: true }); }

  // ------------------------------------------------------------------ public halls
  /** round column from floor to ceiling with a stone base and a brass collar */
  column(x, y, z, h, r = 0.27) { const M = this.M, f = this.F(x, y, z); f.cyl(0, h / 2, 0, r, h, M.painted.cream, { seg: 32, tile: 2 }); f.cyl(0, 0.09, 0, r + 0.05, 0.18, M.painted.dark, { seg: 32 }); f.cyl(0, 1.12, 0, r + 0.008, 0.05, M.steel, { seg: 32, cast: false }); f.cyl(0, h - 0.06, 0, r + 0.06, 0.12, M.painted.cream, { seg: 32 }); this.level.addBox(V(x - r, y, z - r), V(x + r, y + h, z + r), { kind: 'concrete' }); }
  /** built-in planter with a dead ornamental tree. w x d metres */
  planter(x, y, z, w, d, o = {}) {
    const M = this.M, f = this.F(x, y, z, o.yaw || 0), r = rng(Math.floor(x * 29 + z * 97 + y)), H = o.h ?? 0.52;
    for (const s of [-1, 1]) { f.rbox(s * (w / 2 - 0.05), H / 2, 0, 0.1, H, d, 0.02, M.painted.cream); f.rbox(0, H / 2, s * (d / 2 - 0.05), w, H, 0.1, 0.02, M.painted.cream); } f.box(0, H - 0.09, 0, w - 0.16, 0.05, d - 0.16, M.burlap, { tile: 0.5 }); f.box(0, 0.04, 0, w - 0.06, 0.08, d - 0.06, M.painted.dark);
    for (let i = 0; i < w * d * 9; i++) f.box((r() - 0.5) * (w - 0.3), H - 0.055, (r() - 0.5) * (d - 0.3), 0.05 + r() * 0.05, 0.006, 0.04, r() < 0.6 ? M.woodDark : M.wood, { ry: r() * 6, rx: r() * 0.4, cast: false });
    const limb = (p, v, l, q, n) => { const e = p.clone().addScaledVector(v, l); f.tube(p, e, q, M.woodDark, { seg: n > 2 ? 9 : 5, cast: n > 1 }); if (n <= 0) { for (let i = 0; i < 2; i++) f.box(e.x + (r() - 0.5) * 0.08, e.y - 0.05, e.z + (r() - 0.5) * 0.08, 0.05, 0.07, 0.004, M.wood, { ry: r() * 6, rx: r(), cast: false }); return; } const k = n > 2 ? 3 : 2; for (let i = 0; i < k; i++) limb(e, v.clone().add(V((r() - 0.5) * 1.3, 0.12 + r() * 0.25, (r() - 0.5) * 1.3)).normalize(), l * (0.62 + r() * 0.2), q * 0.62, n - 1); };
    for (const [tx, tz, l] of o.trees || [[0, 0, 0.9]]) limb(V(tx, H - 0.1, tz), V((r() - 0.5) * 0.2, 1, (r() - 0.5) * 0.2).normalize(), l, 0.055 * l + 0.012, 4);
    this.col(x, y, z, o.yaw || 0, w / 2, d / 2, H, 'concrete', { decal: true });
  }
  /** free-standing directory totem */
  totem(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 1.05, 0, 1.04, 2.06, 0.16, 0.02, M.painted.dark); f.box(0, 0.03, 0, 1.2, 0.06, 0.42, M.stainless); this.art(f, 'directory', 0, 1.2, 0.083, 0.96, { h: 1.42 }); this.art(f, 'directory', 0, 1.2, -0.083, 0.96, { h: 1.42, ry: PI }); this.col(x, y, z, yaw, 0.55, 0.14, 2.06, 'metal', { decal: true }); }
  /** raised metal lettering on a wall, letters h metres high */
  letters(x, y, z, yaw, s, h, o = {}) {
    const F5 = { S: ['01111', '10000', '01110', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100'], '.': ['0', '0', '0', '0', '1'], A: ['01110', '10001', '11111', '10001', '10001'], L: ['1000', '1000', '1000', '1000', '1111'], D: ['11110', '10001', '10001', '10001', '11110'], R: ['11110', '10001', '11110', '10010', '10001'], I: ['1', '1', '1', '1', '1'], C: ['01111', '10000', '10000', '10000', '01111'], ' ': ['00', '00', '00', '00', '00'], G: ['01111', '10000', '10011', '10001', '01111'], E: ['1111', '1000', '1110', '1000', '1111'], N: ['10001', '11001', '10101', '10011', '10001'], H: ['10001', '10001', '11111', '10001', '10001'], O: ['01110', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '11110', '10000', '10000'] };
    const M = this.M, f = this.F(x, y, z, yaw), u = h / 5, W = [...s].reduce((a, c) => a + (F5[c][0].length + 1) * u, -u); let cx = -W / 2; const t = u * 0.62;
    [...s].forEach((c, i) => { const g = F5[c], gone = (o.gone || []).includes(i), droop = i === o.droop; if (!gone) { const ox = cx, L = f.world(ox, 0, 0), q = droop ? new f.constructor(this.kit.gb, L.x, L.y - 0.1, L.z, yaw) : f, bx = droop ? 0 : ox; const on = (a, b) => g[b]?.[a] === '1'; for (let b = 0; b < 5; b++) for (let a = 0; a < g[0].length; a++) if (on(a, b)) { const px = bx + (a + 0.5) * u, py = (4.5 - b) * u, k = droop ? 0.16 : 0; const put = (X, Y, w, hh, rz = 0) => q.box(X * Math.cos(k) + Y * Math.sin(k) * (droop ? 1 : 0), Y * Math.cos(k) - X * Math.sin(k), 0.05, w, hh, 0.06, M.painted.cream, { rz: rz - k }); put(px, py, t, t); if (on(a + 1, b)) put(px + u / 2, py, u, t); if (on(a, b + 1)) put(px, py - u / 2, t, u); if (on(a + 1, b + 1) && !on(a + 1, b) && !on(a, b + 1)) put(px + u / 2, py - u / 2, u * 1.35, t * 0.92, -PI / 4); if (on(a - 1, b + 1) && !on(a - 1, b) && !on(a, b + 1)) put(px - u / 2, py - u / 2, u * 1.35, t * 0.92, PI / 4); } } cx += (g[0].length + 1) * u; });
  }
  /** the locked main entrance, set against a wall: aluminium door screen, papered glass, planks and seats piled up. w metres wide */
  entrance(x, y, z, yaw, w = 6) {
    const M = this.M, f = this.F(x, y, z, yaw), H = 2.9, n = Math.round(w / 1.2), r = rng(77);
    f.box(0, H / 2, 0.02, w, H, 0.02, M.plasticBlack, { cast: false }); f.rbox(0, H + 0.1, 0.12, w + 0.2, 0.24, 0.26, 0.02, M.steel); for (let i = 0; i <= n; i++) f.box(-w / 2 + i * w / n, H / 2, 0.1, 0.07, H, 0.12, M.steel); for (const v of [0.05, 1.05, 2.25]) f.box(0, v, 0.1, w, v > 1 ? 0.06 : 0.1, 0.1, M.steel);
    for (let i = 0; i < n; i++) { const cx = -w / 2 + (i + 0.5) * w / n; f.box(cx, H / 2, 0.09, w / n - 0.06, H - 0.1, 0.008, M.glass, { cast: false }); for (let k = 0; k < 5; k++) if (r() < 0.8) f.box(cx + (r() - 0.5) * 0.5, 0.5 + r() * 1.6, 0.075, 0.42, 0.56, 0.002, M.paper, { rz: (r() - 0.5) * 0.25, cast: false }); if (i === n / 2 - 1 || i === n / 2) f.pipe([V(cx + (i < n / 2 ? 0.42 : -0.42), 0.9, 0.17), V(cx + (i < n / 2 ? 0.42 : -0.42), 0.9, 0.22), V(cx + (i < n / 2 ? 0.42 : -0.42), 1.25, 0.22), V(cx + (i < n / 2 ? 0.42 : -0.42), 1.25, 0.17)], 0.014, M.chrome); }
    f.pipe([V(-0.2, 1.05, 0.23), V(-0.1, 0.92, 0.25), V(0.1, 0.92, 0.25), V(0.2, 1.05, 0.23), V(0, 1.12, 0.25), V(-0.2, 1.05, 0.23)], 0.016, M.darkSteel); f.rbox(0, 0.86, 0.26, 0.07, 0.09, 0.035, 0.01, M.brass || M.steel);
    for (const [px, py, l, a] of [[-0.9, 1.5, 3.4, 0.07], [1.1, 1.75, 3.1, -0.1], [0.2, 0.62, 3.8, 0.03], [-1.6, 2.2, 2.2, -0.16]]) f.box(px, py, 0.2, l, 0.19, 0.035, M.wood, { rz: a });
    this.col(...this._at(f, 0, 0.13, y), yaw, w / 2, 0.14, H, 'metal', { decal: true });
  }
  /** coffee kiosk: counter, awning on posts, machine, cups, menu */
  kiosk(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); f.box(0, 0.5, 0.35, 2.4, 1.0, 0.06, M.wood); f.rbox(0, 1.03, 0.2, 2.6, 0.05, 0.62, 0.012, M.laminateDark); for (const s of [-1, 1]) { f.box(s * 1.18, 0.5, -0.05, 0.05, 1.0, 0.8, M.wood); f.cyl(s * 1.2, 1.35, 0.4, 0.022, 2.7, M.steel, { seg: 10 }); f.cyl(s * 1.2, 1.35, -0.75, 0.022, 2.7, M.steel, { seg: 10 }); } for (let i = 0; i < 10; i++) f.box(-1.17 + i * 0.26, 2.62, -0.1, 0.258, 0.02, 1.5, i % 2 ? M.linen : M.curtain.green, { rx: 0.18 }); for (let i = 0; i < 10; i++) f.box(-1.17 + i * 0.26, 2.4, 0.64, 0.258, 0.2, 0.012, i % 2 ? M.linen : M.curtain.green); f.rbox(-0.55, 1.29, 0.05, 0.75, 0.46, 0.44, 0.03, M.stainless); for (const k of [-0.2, 0.2]) { f.cyl(-0.55 + k, 1.2, 0.3, 0.035, 0.05, M.chrome, { seg: 12 }); f.box(-0.55 + k, 1.17, 0.38, 0.025, 0.02, 0.16, M.plasticBlack); } f.box(-0.55, 1.42, 0.275, 0.3, 0.04, 0.004, M.lampOff, { cast: false }); for (let i = 0; i < 4; i++) f.cyl(0.15 + i * 0.1, 1.05 + 0.09 + (i % 2) * 0.05, 0.12, 0.04, 0.18 + (i % 2) * 0.1, M.paper, { seg: 14, cast: false }); f.rbox(0.85, 1.17, 0.1, 0.36, 0.24, 0.34, 0.02, M.plasticBlack); f.box(0, 0.62, 0.386, 1.3, 0.36, 0.01, M.plasticBlack, { cast: false }); this.plate(f, 'COFFEE  ·  NEWS', 0, 0.62, 0.395, 1.2, { h: 0.28, bg: '#22313f', fg: '#c8b27a' }); this.col(...this._at(f, 0, 0.1, y), yaw, 1.3, 0.45, 1.05, 'wood', { decal: true }); }
  /** cloth banner hanging from a railing */
  hangBanner(x, y, z, yaw, w = 0.9) { const M = this.M, f = this.F(x, y, z, yaw), h = w * 2.8; f.cyl(0, 0, 0.03, 0.016, w + 0.12, M.steel, { rz: PI / 2, seg: 8 }); f.box(0, -h / 2, 0.026, w, h, 0.004, M.curtain.blue, { cast: false }); this.art(f, 'banner', 0, -h / 2, 0.032, w, { h }); }

  /** plain table: steel legs, laminate top. o.bench: a workbench with a vice and tools */
  table(x, y, z, yaw, w = 1.4, d = 0.7, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), h = o.h || 0.75;
    f.rbox(0, h - 0.018, 0, w, 0.036, d, 0.012, o.top || (o.bench ? M.wood : M.laminate)); for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(a * (w / 2 - 0.05), (h - 0.03) / 2, b * (d / 2 - 0.05), 0.04, h - 0.03, 0.04, M.darkSteel); for (const b of [-1, 1]) f.box(0, h - 0.06, b * (d / 2 - 0.05), w - 0.1, 0.04, 0.03, M.darkSteel);
    if (o.bench) { f.box(0, 0.22, 0, w - 0.1, 0.025, d - 0.1, M.darkSteel); f.rbox(-w / 2 + 0.22, h + 0.09, d / 2 - 0.12, 0.13, 0.15, 0.24, 0.015, M.painted.blue); f.cyl(-w / 2 + 0.22, h + 0.08, d / 2 + 0.06, 0.012, 0.18, M.steel, { rx: PI / 2, seg: 8 }); f.rbox(0.3, h + 0.09, -0.08, 0.46, 0.18, 0.22, 0.015, M.plasticRed); f.pipe([V(0.14, h + 0.18, -0.08), V(0.14, h + 0.23, -0.08), V(0.46, h + 0.23, -0.08), V(0.46, h + 0.18, -0.08)], 0.01, M.steel); for (let i = 0; i < 4; i++) f.box(-0.25 + i * 0.09, h + 0.008, 0.12, 0.02, 0.012, 0.24, M.steel, { ry: (i * 7 % 5 - 2) * 0.15, cast: false }); f.rbox(-0.3, 0.33, 0, 0.4, 0.2, 0.3, 0.015, M.cardboard); }
    this.col(x, y, z, yaw, w / 2, d / 2, h, 'wood', { decal: true, nav: h > 0.5 });
  }
  /** roller shutter set against a wall: slats, guides, hood, hazard edge. o.dent: hit from outside */
  shutter(x, y, z, yaw, w, h, o = {}) {
    const M = this.M, f = this.F(x, y, z, yaw), n = Math.round(h / 0.11);
    for (let i = 0; i < n; i++) { const v = (i + 0.5) * h / n, bulge = o.dent ? Math.exp(-(((v - 1.1) / 0.7) ** 2)) * 0.16 : 0; if (!bulge) { f.cyl(0, v, 0.03, 0.06, w - 0.1, M.painted.gray, { rz: PI / 2, seg: 8, tile: 2 }); continue; }
      const seg = 7; for (let k = 0; k < seg; k++) { const a = -w / 2 + 0.05 + k * (w - 0.1) / seg, b = a + (w - 0.1) / seg, q = (u) => 0.03 + bulge * Math.exp(-(((u - 0.4) / 0.9) ** 2)); f.tube(V(a, v, q(a)), V(b, v, q(b)), 0.06, M.painted.gray, { seg: 8 }); } }
    for (const s of [-1, 1]) f.box(s * w / 2, h / 2, 0.08, 0.12, h, 0.18, M.darkSteel); f.rbox(0, h + 0.16, 0.18, w + 0.3, 0.36, 0.36, 0.03, M.painted.gray); f.box(0, 0.07, 0.07, w - 0.1, 0.13, 0.1, M.hazard, { tile: 0.8 }); f.rbox(w / 2 + 0.3, 1.35, 0.05, 0.16, 0.28, 0.09, 0.015, M.painted.yellow); for (const k of [-1, 0, 1]) f.cyl(w / 2 + 0.3, 1.35 + k * 0.08, 0.1, 0.022, 0.02, [M.plasticRed, M.plasticBlack, M.painted.green][k + 1], { rx: PI / 2, seg: 12, cast: false });
  }

  // ------------------------------------------------------------------ small stuff
  /** scatter medical litter in a rectangle: gloves, wrappers, bandage rolls, vials, syringes, papers, trays. Cells must be open */
  litter(x0, z0, x1, z1, fl, y, n, seed = 1) {
    const M = this.M, L = this.level, r = rng(Math.floor(seed * 977 + x0 * 13 + z0 * 7));
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (L.cell(Math.floor(x), Math.floor(z), fl) !== 1) continue;
      const f = this.F(x, y, z, r() * 6.28), k = r(), n0 = { cast: false };
      if (k < 0.3) f.box(0, 0.003 + i * 0.0002, 0, 0.21, 0.002, 0.297, M.paper, n0);
      else if (k < 0.45) { f.rbox(0, 0.012, 0, 0.09, 0.02, 0.11, 0.009, M.plasticBlue, n0); for (let q = 0; q < 4; q++) f.rbox(-0.033 + q * 0.022, 0.009, 0.085, 0.017, 0.014, 0.075, 0.006, M.plasticBlue, { ry: (r() - 0.5) * 0.5, cast: false }); f.rbox(0.06, 0.009, 0.02, 0.018, 0.014, 0.065, 0.006, M.plasticBlue, { ry: 0.8, cast: false }); }
      else if (k < 0.58) { f.cyl(0, 0.03, 0, 0.03, 0.075, M.linen, { rz: PI / 2, seg: 14 }); f.box(0, 0.003, 0.2, 0.07, 0.002, 0.4, M.linen, n0); }
      else if (k < 0.72) { f.cyl(0, 0.008, 0, 0.007, 0.08, M.ivBag, { rz: PI / 2, seg: 8, cast: false }); f.cyl(-0.05, 0.008, 0, 0.0015, 0.04, M.chrome, { rz: PI / 2, seg: 5, cast: false }); f.cyl(0.055, 0.008, 0, 0.004, 0.04, M.plasticWhite, { rz: PI / 2, seg: 6, cast: false }); f.cyl(0.076, 0.008, 0, 0.009, 0.003, M.plasticWhite, { rz: PI / 2, seg: 8, cast: false }); }
      else if (k < 0.82) for (let q = 0; q < 3; q++) f.cyl(q * 0.05 - 0.03, 0.016, q * 0.03, 0.013, 0.045, q % 2 ? M.plasticWhite : M.ivBag, { rz: PI / 2, ry: q, seg: 8, cast: false });
      else if (k < 0.9) { f.rbox(0, 0.012, 0, 0.3, 0.018, 0.2, 0.008, M.stainless, n0); f.box(0, 0.026, 0, 0.012, 0.004, 0.15, M.chrome, { ry: 0.6, cast: false }); }
      else { f.rbox(0, 0.035, 0, 0.1, 0.06, 0.26, 0.025, M.plasticBlack); f.box(0, 0.006, 0, 0.095, 0.012, 0.27, M.rubber, n0); }
    }
  }
  /** extract grille / air vent in a drop ceiling, and sprinkler heads */
  vent(x, top, z) { const M = this.M, f = this.F(x, top, z); f.box(0, -0.008, 0, 0.58, 0.016, 0.58, M.painted.white, { cast: false }); f.box(0, -0.018, 0, 0.48, 0.004, 0.48, M.plasticBlack, { cast: false }); for (let i = 0; i < 7; i++) f.box(0, -0.022, -0.2 + i * 0.066, 0.48, 0.004, 0.034, M.painted.white, { rx: 0.5, cast: false }); }
  /** cooler, copier, shredder: office machines in one call */
  copier(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 0.52, 0, 0.72, 0.96, 0.66, 0.03, M.plasticCream); f.rbox(0, 1.06, -0.02, 0.74, 0.09, 0.62, 0.025, M.plasticWhite, { rx: -0.06 }); f.rbox(0.2, 1.05, 0.32, 0.3, 0.04, 0.14, 0.012, M.plasticBlack, { rx: 0.5 }); f.box(0.14, 1.075, 0.32, 0.12, 0.004, 0.07, M.screen, { rx: 0.5, cast: false }); for (let i = 0; i < 3; i++) { f.box(0, 0.18 + i * 0.19, 0.333, 0.64, 0.006, 0.006, M.plasticBlack, { cast: false }); f.box(0, 0.27 + i * 0.19, 0.336, 0.22, 0.03, 0.01, M.plasticBlack, { cast: false }); } f.rbox(-0.47, 0.82, 0, 0.28, 0.025, 0.44, 0.01, M.plasticCream, { rz: -0.25 }); for (let i = 0; i < 5; i++) f.box(-0.46, 0.845 + i * 0.003, 0.02, 0.21, 0.002, 0.297, M.paper, { ry: i * 0.12, rz: -0.25, cast: false }); this.col(x, y, z, yaw, 0.38, 0.35, 1.1, 'metal', { decal: true }); }
  waterCooler(x, y, z, yaw) { const M = this.M, f = this.F(x, y, z, yaw); f.rbox(0, 0.5, 0, 0.32, 0.98, 0.32, 0.025, M.plasticWhite); f.rbox(0, 0.86, 0.165, 0.22, 0.2, 0.01, 0.004, M.plasticBlack, { cast: false }); for (const s of [-1, 1]) f.rbox(s * 0.05, 0.88, 0.19, 0.03, 0.05, 0.05, 0.008, s < 0 ? M.plasticRed : M.plasticBlue, { cast: false }); f.cyl(0, 1.2, 0, 0.13, 0.34, M.ivBag, { seg: 22, cast: false }); f.cyl(0, 1.06, 0, 0.12, 0.06, M.ivLine, { seg: 20, cast: false }); f.cyl(0.2, 0.7, 0.05, 0.034, 0.36, M.plasticWhite, { seg: 12 }); this.col(x, y, z, yaw, 0.18, 0.18, 1.35, 'metal', { nav: false }); }

  // ------------------------------------------------------------------ the ambulance
  /** box ambulance, rear doors open towards +z, cab at -z. 6.1 x 2.15 m */
  ambulance(x, y, z, yaw, lights) {
    const M = this.M, f = this.F(x, y, z, yaw), body = M.painted.white, W = 2.15, fl = 0.72, H = 1.98, z0 = -0.75, z1 = 3.05, zc = (z0 + z1) / 2, L = z1 - z0;
    // cab: extruded side profile (z, y)
    const cab = geo('ambcab', () => { const s = new THREE.Shape([[-3.02, 0.5], [-3.06, 0.86], [-2.96, 1.14], [-2.05, 1.32], [-1.42, 2.14], [-0.7, 2.2], [-0.7, 0.5]].map(([a, b]) => new THREE.Vector2(a, b))); const g = new THREE.ExtrudeGeometry(s, { depth: 1.84, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4 }); g.translate(0, 0, -0.92); g.rotateY(-PI / 2); return g; });
    f.put(cab, body, new THREE.Matrix4());
    const glassAt = (a, b, w, m = M.carGlass || M.plasticBlack) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]); f.box(0, (a[1] + b[1]) / 2 + Math.cos(t) * 0.075, (a[0] + b[0]) / 2 - Math.sin(t) * 0.075, w, 0.012, d * 0.86, m, { rx: -t, cast: false }); };
    glassAt([-2.05, 1.32], [-1.42, 2.14], 1.66);
    for (const s of [-1, 1]) { const sx = s * 0.995; f.put(geo('ambwin' + s, () => { const g = new THREE.ShapeGeometry(new THREE.Shape([[-1.86, 1.36], [-1.38, 1.98], [-0.98, 2.02], [-0.98, 1.36]].map(([a, b]) => new THREE.Vector2(a, b)))); g.rotateY(-PI / 2); if (s > 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); } return g; }), M.plasticBlack, f._lm(sx, 0, 0, 1, 1, 1), false); for (const zz of [-1.95, -0.9]) f.box(sx, 1.0, zz, 0.008, 0.9, 0.012, M.plasticBlack, { cast: false }); f.rbox(sx, 1.16, -1.06, 0.03, 0.03, 0.14, 0.01, M.plasticBlack, { cast: false }); f.rbox(s * 1.2, 1.5, -1.86, 0.2, 0.32, 0.08, 0.03, M.plasticBlack); f.tube(V(s * 0.98, 1.4, -1.82), V(s * 1.12, 1.48, -1.86), 0.014, M.plasticBlack); f.rbox(s * 0.72, 0.95, -3.09, 0.34, 0.2, 0.05, 0.02, M.plasticWhite, { cast: false }); f.cyl(s * 0.72, 0.95, -3.118, 0.07, 0.008, M.chrome, { rx: PI / 2, seg: 18, cast: false }); f.rbox(s * 0.95, 0.95, -3.06, 0.1, 0.18, 0.05, 0.02, M.painted.orange, { cast: false }); }
    f.rbox(0, 0.58, -3.12, 2.04, 0.26, 0.16, 0.04, M.plasticBlack); f.box(0, 0.93, -3.125, 0.86, 0.22, 0.012, M.plasticBlack, { cast: false }); for (let i = 0; i < 4; i++) f.box(0, 0.86 + i * 0.05, -3.133, 0.84, 0.014, 0.012, M.steel, { cast: false }); f.box(0, 0.58, -3.205, 0.46, 0.11, 0.004, M.paper, { cast: false });
    // box body as a shell, so the open rear shows the treatment bay
    f.rbox(0, fl + H, zc, W, 0.09, L, 0.04, body); f.box(0, fl - 0.03, zc, W, 0.1, L, M.painted.gray); f.box(0, fl + H / 2, z0 + 0.03, W, H, 0.06, body); for (const s of [-1, 1]) { f.rbox(s * (W / 2 - 0.03), fl + H / 2, zc, 0.07, H + 0.06, L, 0.025, body); const a = f.world(s * (W / 2 + 0.007), 0, 0), q = this.F(a.x, y, a.z, yaw + s * PI / 2); this.art(q, 'livery', s * -zc, 1.62, 0, 3.4, { h: 0.85 }); f.rbox(s * (W / 2 + 0.012), 2.36, zc, 0.03, 0.12, 0.34, 0.01, M.plasticRed, { cast: false }); f.box(s * (W / 2 + 0.006), 0.86, zc, 0.01, 0.2, L - 0.1, M.painted.orange, { cast: false }); }
    f.box(0, fl + 0.024, zc, W - 0.14, 0.008, L - 0.1, M.floorDiamond, { cast: false, tile: 1 }); f.box(0, fl + H / 2, z0 + 0.066, W - 0.14, H - 0.1, 0.01, M.plasticCream, { cast: false });
    // inside: bench, cupboards, stretcher rails, a strip light still on
    f.rbox(-0.72, fl + 0.24, zc, 0.52, 0.46, L - 0.6, 0.02, M.plasticCream); f.rbox(-0.72, fl + 0.51, zc, 0.52, 0.09, L - 0.62, 0.03, M.vinylPad); f.rbox(0.82, fl + 1.42, zc, 0.34, 0.6, L - 0.3, 0.02, M.plasticCream); for (let i = 0; i < 4; i++) f.box(0.644, fl + 1.42, z0 + 0.55 + i * 0.86, 0.006, 0.5, 0.76, M.glass, { cast: false }); f.rbox(0.86, fl + 0.5, zc - 0.5, 0.26, 0.95, 2.2, 0.02, M.plasticCream); for (const k of [0.1, 0.44]) f.box(k, fl + 0.045, zc + 0.3, 0.04, 0.035, 2.6, M.chrome, { cast: false }); f.box(0, fl + H - 0.055, zc, 0.22, 0.02, 2.4, M.lampCold, { cast: false }); f.pipe([V(0.3, fl + H - 0.06, zc + 0.6), V(0.3, fl + H - 0.3, zc + 0.6)], 0.008, M.chrome, { cast: false }); f.rbox(0.3, fl + H - 0.42, zc + 0.6, 0.13, 0.24, 0.03, 0.012, M.ivBag, { cast: false }); f.box(-0.1, fl + 0.031, 2.1, 0.5, 0.003, 0.9, M.blood, { ry: 0.3, cast: false });
    // rear doors swung wide, step, lamps, wheels
    for (const s of [-1, 1]) { const c = f.world(s * (W / 2 - 0.02), 0, z1), q = this.F(c.x, y, c.z, yaw + (s > 0 ? -1 : 1) * -1.95 * 1); q.rbox(-s * 0.52, fl + H / 2 - 0.02, 0, 1.02, H - 0.08, 0.05, 0.015, body); q.box(-s * 0.52, fl + 1.42, 0, 0.62, 0.62, 0.056, M.plasticBlack, { cast: false }); q.box(-s * 0.94, fl + 0.72, 0, 0.05, 0.3, 0.09, M.chrome, { cast: false }); for (const v of [0.35, 0.55]) q.box(-s * 0.52, fl + v, 0, 0.98, 0.1, 0.054, v < 0.5 ? M.painted.orange : M.plasticYellow, { cast: false }); f.rbox(s * 0.94, 0.62, z1 + 0.02, 0.16, 0.12, 0.05, 0.015, M.plasticRed, { cast: false }); for (const zz of [-2.2, 2.0]) { f.cyl(s * 0.98, 0.4, zz, 0.47, 0.05, M.plasticBlack, { rz: PI / 2, seg: 26, cast: false }); f.cyl(s * 0.93, 0.38, zz, 0.38, 0.26, M.rubber, { rz: PI / 2, seg: 28 }); f.cyl(s * 1.045, 0.38, zz, 0.23, 0.05, M.steel, { rz: PI / 2, seg: 22 }); f.cyl(s * 1.07, 0.38, zz, 0.07, 0.03, M.darkSteel, { rz: PI / 2, seg: 14, cast: false }); } }
    f.box(0, 0.48, zc, 1.5, 0.3, L + 0.2, M.darkSteel); f.rbox(0, 0.44, z1 + 0.2, 1.9, 0.06, 0.36, 0.015, M.floorDiamond, { tile: 1 }); f.rbox(0, 2.31, -1.05, 1.5, 0.16, 0.3, 0.05, M.plasticBlack); for (const s of [-1, 1]) f.rbox(s * 0.48, 2.33, -1.05, 0.46, 0.13, 0.27, 0.05, s < 0 ? M.lampRed : M.plasticBlue, { cast: false });
    lights.add('emergency', f.world(-0.48, 2.62, -1.05), { dir: f.world(-1.0, 2.2, -2.6).sub(f.world(-0.48, 2.62, -1.05)), intensity: 40, range: 12, flicker: 2 });
    lights.add('cold', f.world(0, fl + H - 0.2, 2.7), { dir: f.world(0, 0.2, 4.6).sub(f.world(0, fl + H - 0.2, 2.7)), intensity: 34, range: 8, angle: 1.1 });
    this.col(...this._at(f, 0, 0, y), yaw, W / 2, 3.15, fl + H, 'metal', { decal: true });
  }
}
