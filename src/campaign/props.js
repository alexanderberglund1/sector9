// Campaign-only world objects, built with the same PropKit/GeoBuilder path and PBR
// materials as the map itself (world-projected UVs, GI-lit, shadow casting):
//  - Shutter: a lockdown roll-up door that seals a doorway for movement, nav, sight and sound
//  - pickup models: keycard, fuse cabinet, research drive, documents, supply case, wall keypad
import * as THREE from 'three';
import { GeoBuilder } from '../world/geobuilder.js';
import { DOOR_H } from '../world/level.js';
import { buildGunProp, weaponMaterials } from '../weapons/models.js';

const GUNCASE = 'revolver';

/** build kit geometry into its own group (so it can move / be removed) */
function group(kit, fn) {
  const saved = kit.gb; kit.gb = new GeoBuilder(1000);
  try { fn(kit, kit.M); } finally { /* restore even on error */ }
  const g = new THREE.Group(); kit.gb.build(g); kit.gb = saved;
  return g;
}
export const ownMat = (m) => { m.userData.own = true; return m; };
const lampMat = (r, g, b) => ownMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }));
const RED = [6, 0.35, 0.15], GREEN = [0.4, 6, 0.8];

// ------------------------------------------------------------------ shutter
export class Shutter {
  /** cells: [x0, z0, x1, z1] inclusive doorway cells (one row or one column of a wall) */
  constructor(world, id, cells, opts = {}) {
    this.id = id; this.world = world; this.level = world.level; this.cells = cells;
    const kit = world.kit, L = this.level;
    const [x0, z0, x1, z1] = cells;
    this.alongX = z0 === z1;                       // door spans x (wall runs along x)
    const cx = this.alongX ? (x0 + x1 + 1) / 2 : x0 + 0.5;
    const cz = this.alongX ? z0 + 0.5 : (z0 + z1 + 1) / 2;
    const f = this.f = opts.f || 0, Y = this.Y = L.multi ? L.base[f] : 0;   // the storey it stands on
    const span = this.alongX ? x1 - x0 + 1 : z1 - z0 + 1;
    const rot = this.alongX ? 0 : Math.PI / 2;
    const top = 2.18;                              // underside of the housing
    this.top = top;
    const P = (u, v) => this.alongX ? [cx + u, cz + v] : [cx + v, cz + u];   // u: along door, v: through wall
    // frame: guide rails, housing with hazard band, lintel trim
    this.frame = group(kit, (k, M) => {
      for (const s of [-1, 1]) {
        const [px, pz] = P(s * (span / 2 - 0.05), 0);
        k.box(px, Y, pz, 0.1, top, 0.2, M.darkSteel, { rot, col: false });
        const [qx, qz] = P(s * (span / 2 - 0.05), 0.12);
        k.box(qx, Y, qz, 0.06, top, 0.03, M.painted.yellow, { rot, col: false });
        const [rx, rz] = P(s * (span / 2 - 0.05), -0.12);
        k.box(rx, Y, rz, 0.06, top, 0.03, M.painted.yellow, { rot, col: false });
      }
      const [hx, hz] = P(0, 0);
      k.box(hx, Y + top, hz, span, DOOR_H - top, 0.5, M.painted.dark, { rot, col: false });
      for (const v of [-0.255, 0.255]) {
        const [bx, bz] = P(0, v);
        k.box(bx, Y + top + 0.06, bz, span - 0.1, 0.12, 0.01, M.hazard, { rot, col: false, tile: 0.8 });
      }
    });
    // curtain: interlocking slats + bottom bar with rubber seal
    this.curtain = group(kit, (k, M) => {
      const [sx, sz] = P(0, 0);
      // solid painted-steel slats with a darker interlock seam (reads as a heavy roll-up door)
      for (let y = 0.12; y < top - 0.02; y += 0.105) {
        k.box(sx, Y + y, sz, span - 0.12, 0.092, 0.045, M.painted.gray, { rot, col: false, tile: 2.5 });
        k.box(sx, Y + y + 0.088, sz, span - 0.13, 0.017, 0.062, M.darkSteel, { rot, col: false });
      }
      // stencilled warning plate + grime streak, both faces
      for (const v of [-0.026, 0.026]) {
        const [wx, wz] = P(0, v);
        k.box(wx, Y + 1.25, wz, 0.9, 0.3, 0.004, M.painted.yellow, { rot, col: false, cast: false });
        k.box(wx, Y + 1.31, wz, 0.82, 0.05, 0.006, M.darkSteel, { rot, col: false, cast: false });
        k.box(wx, Y + 1.39, wz, 0.82, 0.03, 0.006, M.darkSteel, { rot, col: false, cast: false });
      }
      k.box(sx, Y + 0.02, sz, span - 0.1, 0.11, 0.09, M.hazard, { rot, col: false, tile: 0.7 });
      k.box(sx, Y, sz, span - 0.12, 0.025, 0.07, M.rubber, { rot, col: false, cast: false });
    });
    // status lamps on both faces of the housing
    this.lampMat = lampMat(...RED);
    this.lamps = [];
    for (const v of [-0.262, 0.262]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), this.lampMat);
      const [lx, lz] = P(span / 2 - 0.25, v);
      m.position.set(lx, Y + top + 0.3, lz); m.rotation.y = rot;
      this.lamps.push(m);
    }
    this.root = new THREE.Group(); this.root.name = 'shutter:' + id;
    this.root.add(this.frame, this.curtain, ...this.lamps);
    world.scene.add(this.root);
    // collision + seal
    const half = 0.06;
    const mn = this.alongX ? new THREE.Vector3(x0, Y, cz - half) : new THREE.Vector3(cx - half, Y, z0);
    const mx = this.alongX ? new THREE.Vector3(x1 + 1, Y + DOOR_H, cz + half) : new THREE.Vector3(cx + half, Y + DOOR_H, z1 + 1);
    this.box = L.addBox(mn, mx, { kind: 'metal', nav: false });
    L.setSealed(x0, z0, x1, z1, true, f);
    this.open = false; this.k = 1; this.moving = false;
    this.center = new THREE.Vector3(cx, Y + 1.2, cz);
  }

  /** start rolling up; the doorway becomes passable once it clears head height */
  openUp() {
    if (this.open) return;
    this.open = true; this.moving = true;
    this.lampMat.color.setRGB(...GREEN);
  }

  update(dt) {
    if (!this.moving) return;
    this.k = Math.max(0.04, this.k - dt / 2.6);
    // roll up toward the housing: scale about the top edge
    this.curtain.scale.y = this.k;
    this.curtain.position.y = (this.Y + this.top) * (1 - this.k);
    if (this.k < 0.25 && this.box && !this.box.removed) {
      const [x0, z0, x1, z1] = this.cells;
      this.level.removeBox(this.box);
      this.level.setSealed(x0, z0, x1, z1, false, this.f);
    }
    if (this.k <= 0.04) this.moving = false;
  }

  dispose() {
    if (this.box && !this.box.removed) { const [x0, z0, x1, z1] = this.cells; this.level.removeBox(this.box); this.level.setSealed(x0, z0, x1, z1, false, this.f); }
    this.root.removeFromParent();
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.lampMat.dispose();
  }
}

// ------------------------------------------------------------------ sliding gate
/**
 * A heavy sliding gate across an opening in a perimeter wall: a steel-framed chain-link leaf on a
 * ground rail that rolls sideways behind the wall to open. Same interface as Shutter.
 * cells: [x0, z, x1, z] (a row along x); opts.slide = +1 | -1 (which way it rolls), opts.h
 */
export class Gate {
  constructor(world, id, cells, opts = {}) {
    this.id = id; this.world = world; this.level = world.level; this.cells = cells;
    const kit = world.kit, L = this.level;
    const [x0, z0, x1] = cells;
    const span = x1 - x0 + 1, cz = z0 + 0.15, h = opts.h || 2.4, dir = opts.slide || 1;
    this.span = span; this.dir = dir;
    // fixed: end posts and the ground rail the leaf rolls along
    this.frame = group(kit, (k, M) => {
      for (const x of [x0 - 0.1, x1 + 1.1]) k.box(x, 0, cz, 0.16, h + 0.25, 0.16, M.galvanized, { col: false });
      k.box(x0 + span / 2 + dir * span / 2, 0, cz, span * 2 + 0.4, 0.05, 0.12, M.darkSteel, { col: false, cast: false });
    });
    // the leaf: tube frame, braces, mesh, a coil of razor wire along the top and warning plates
    this.leaf = group(kit, (k, M) => {
      const mx = x0 + span / 2;
      for (const y of [0.12, h / 2, h - 0.05]) k.box(mx, y - 0.04, cz, span, 0.08, 0.08, M.galvanized, { col: false });
      for (let i = 0; i <= 6; i++) k.box(x0 + 0.04 + i * (span - 0.08) / 6, 0.08, cz, 0.08, h - 0.1, 0.08, M.galvanized, { col: false });
      for (let i = 0; i < 6; i++) {
        const xa = x0 + 0.04 + i * (span - 0.08) / 6, xb = xa + (span - 0.08) / 6, L2 = Math.hypot(xb - xa, h / 2 - 0.2), a = Math.atan2(h / 2 - 0.2, xb - xa);
        k.box((xa + xb) / 2, 0.15 + (h / 2 - 0.2) / 2 - 0.025, cz, L2, 0.05, 0.05, M.galvanized, { rot: { x: 0, y: 0, z: i % 2 ? -a : a }, col: false });
      }
      k.box(mx, 0.12, cz, span - 0.1, h - 0.2, 0.01, M.chainlink, { col: false, cast: false, tile: M.chainlink.userData.tile, uvo: 0 });
      for (let x = x0 + 0.2; x < x1 + 0.9; x += 0.22) k.box(x, h + 0.05, cz, 0.2, 0.2, 0.2, M.chainlink, { rot: { x: 0.8, y: 0, z: 0.4 }, col: false, cast: false, tile: 0.4 });
      for (const [fx, r] of [[-0.06, Math.PI], [0.06, 0]]) k.sign(mx, 1.4, cz + fx, r, 'MILITARY CHECKPOINT\nNO ENTRY — DEADLY FORCE AUTHORIZED', { bg: '#b01e17', fg: '#f4efe2', pw: 1.6, ph: 0.6, w: 768, h: 288, size: 58 });
      for (const wx of [x0 + 0.6, x1 + 0.4]) k.cyl(wx, 0.0, cz, 0.12, 0.08, M.darkSteel, { col: false, seg: 12 });
    });
    this.root = new THREE.Group(); this.root.name = 'gate:' + id;
    this.root.add(this.frame, this.leaf);
    world.scene.add(this.root);
    this.box = L.addBox(new THREE.Vector3(x0, 0, cz - 0.08), new THREE.Vector3(x1 + 1, h + 0.3, cz + 0.08), { kind: 'metal', nav: false });
    L.setSealed(x0, z0, x1, z0, true);
    this.open = false; this.k = 0; this.moving = false;
    this.center = new THREE.Vector3(x0 + span / 2, 1.2, cz);
  }

  openUp() { if (this.open) return; this.open = true; this.moving = true; }

  update(dt) {
    if (!this.moving) return;
    // a slow, heavy roll: eases in, then out
    this.k = Math.min(1, this.k + dt / 7);
    const e = this.k * this.k * (3 - 2 * this.k);
    this.leaf.position.x = this.dir * this.span * e;
    if (e > 0.3 && this.box && !this.box.removed) {
      const [x0, z0, x1] = this.cells;
      this.level.removeBox(this.box);
      this.level.setSealed(x0, z0, x1, z0, false);
    }
    if (this.k >= 1) this.moving = false;
  }

  dispose() {
    if (this.box && !this.box.removed) { const [x0, z0, x1] = this.cells; this.level.removeBox(this.box); this.level.setSealed(x0, z0, x1, z0, false); }
    this.root.removeFromParent();
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
}

// ------------------------------------------------------------------ pickups
// at = [x, y, z] (y = surface height); face = [nx, nz] direction the object faces (wall mounts)
export function buildPickup(world, kind, at, face = [0, -1]) {
  const kit = world.kit;
  const [x, y, z] = at;
  const yaw = Math.atan2(face[0], face[1]);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (u, v) => [x + u * c + v * s, z - u * s + v * c];   // u: sideways, v: outward from wall
  const strips = [];
  let accent = null, lying = null;                                             // small emissive part (status LED etc.)
  const g = group(kit, (k, M) => {
    switch (kind) {
      case 'keycard': {
        k.box(x, y, z, 0.086, 0.003, 0.054, M.plasticWhite, { rot: 0.4, col: false, cast: false });
        k.box(x - 0.02, y + 0.0031, z + 0.008, 0.03, 0.0008, 0.054, M.painted.red, { rot: 0.4, col: false, cast: false });
        accent = { size: [0.012, 0.001, 0.012], pos: [x + 0.025, y + 0.0035, z - 0.01], color: [3, 2.4, 0.4] };
        // lanyard
        k.box(x - 0.07, y, z - 0.03, 0.12, 0.002, 0.012, M.painted.blue, { rot: -0.3, col: false, cast: false });
        break;
      }
      case 'fuse': {
        // wall-mounted steel fuse cabinet, door hanging open, spare fuse cartridges inside
        const [bx, bz] = P(0, 0.09);
        k.box(bx, y - 0.32, bz, 0.5, 0.64, 0.18, M.painted.gray, { rot: yaw, col: false });
        const [ix, iz] = P(0, 0.181);
        k.box(ix, y - 0.28, iz, 0.42, 0.56, 0.005, M.darkSteel, { rot: yaw, col: false, cast: false });
        const [dx, dz] = P(-0.42, 0.33);
        k.box(dx, y - 0.32, dz, 0.02, 0.64, 0.48, M.painted.gray, { rot: yaw + 0.25, col: false });
        for (let i = 0; i < 3; i++) {
          const [fx, fz] = P(-0.12 + i * 0.12, 0.2);
          k.cyl(fx, y - 0.1, fz, 0.022, 0.13, i === 1 ? M.plasticWhite : M.cardboard, { rz: Math.PI / 2, ry: yaw, col: false, seg: 12 });
          const [hx, hz] = P(-0.12 + i * 0.12, 0.2);
          k.box(hx, y - 0.135, hz, 0.06, 0.012, 0.03, M.steel, { rot: yaw, col: false, cast: false });
        }
        const [wx, wz] = P(0, 0.19);
        k.box(wx, y + 0.1, wz, 0.3, 0.06, 0.01, M.hazard, { rot: yaw, col: false, cast: false, tile: 0.5 });
        accent = { size: [0.03, 0.03, 0.01], pos: [...(() => { const [ax, az] = P(0.17, 0.185); return [ax, y - 0.05, az]; })()], color: [4, 0.3, 0.1], yaw };
        break;
      }
      case 'drive': {
        k.box(x, y, z, 0.13, 0.028, 0.085, M.plasticBlack, { rot: 0.3, col: false, cast: false });
        k.box(x, y + 0.028, z, 0.1, 0.004, 0.06, M.painted.orange, { rot: 0.3, col: false, cast: false });
        accent = { size: [0.008, 0.006, 0.008], pos: [x + 0.055, y + 0.02, z + 0.02], color: [0.3, 2.5, 6] };
        break;
      }
      case 'case': {
        // yellow hard case of field screening kits, with a biohazard label and a carry handle
        k.box(x, y, z, 0.56, 0.2, 0.38, M.painted.yellow, { rot: yaw, col: false });
        k.box(x, y + 0.2, z, 0.58, 0.04, 0.4, M.painted.yellow, { rot: yaw, col: false });
        for (const u of [-0.17, 0.17]) { const [lx, lz] = P(u, 0.195); k.box(lx, y + 0.13, lz, 0.05, 0.07, 0.02, M.darkSteel, { rot: yaw, col: false, cast: false }); }
        const [hx, hz] = P(0, 0); k.box(hx, y + 0.245, hz, 0.2, 0.03, 0.04, M.plasticBlack, { rot: yaw, col: false, cast: false });
        const [tx, tz] = P(0, 0.196); k.box(tx, y + 0.04, tz, 0.16, 0.12, 0.004, M.painted.orange, { rot: yaw, col: false, cast: false });
        accent = { size: [0.012, 0.012, 0.004], pos: [tx, y + 0.18, tz], color: [6, 1.2, 0.2] };
        break;
      }
      case 'note': {
        // clipboard with paper sheets
        k.box(x, y, z, 0.24, 0.006, 0.33, M.woodDark, { rot: 0.2, col: false, cast: false });
        k.box(x, y + 0.006, z + 0.01, 0.21, 0.002, 0.29, M.plasticWhite, { rot: 0.2, col: false, cast: false });
        k.box(x - 0.01, y + 0.008, z + 0.02, 0.2, 0.002, 0.28, M.painted.cream, { rot: 0.27, col: false, cast: false });
        k.box(x - 0.025, y + 0.006, z - 0.15, 0.08, 0.018, 0.025, M.steel, { rot: 0.2, col: false, cast: false });
        break;
      }
      case 'cache': {
        // olive hard-shell supply case with latches and a strap
        k.box(x, y, z, 0.78, 0.24, 0.46, M.painted.green, { rot: yaw, col: false });
        k.box(x, y + 0.24, z, 0.8, 0.05, 0.48, M.painted.green, { rot: yaw, col: false });
        for (const u of [-0.24, 0.24]) { const [lx, lz] = P(u, 0.235); k.box(lx, y + 0.17, lz, 0.06, 0.08, 0.02, M.darkSteel, { rot: yaw, col: false, cast: false }); }
        const [hx, hz] = P(0, 0); k.box(hx, y + 0.29, hz, 0.22, 0.03, 0.05, M.plasticBlack, { rot: yaw, col: false, cast: false });
        const [tx, tz] = P(0, 0.236); k.box(tx, y + 0.05, tz, 0.36, 0.1, 0.004, M.painted.white, { rot: yaw, col: false, cast: false });
        // light strips: one under the lid at the front, one along each end of the lid, so it can be found across a dark room
        const [ax, az] = P(0, 0.238); accent = { size: [0.36, 0.02, 0.01], pos: [ax, y + 0.215, az], color: [0.5, 5.5, 1.2], yaw };
        for (const u of [-0.33, 0.33]) { const [ex, ez] = P(u, 0); strips.push([[0.022, 0.008, 0.34], [ex, y + 0.293, ez]]); }
        break;
      }
      case 'guncase': {
        // open pistol case: hinged lid, grey foam, the revolver in its cut-out, a box of .44
        k.box(x, y, z, 0.42, 0.06, 0.3, M.plasticBlack, { rot: yaw, col: false });
        k.box(x, y + 0.052, z, 0.38, 0.012, 0.26, M.painted.gray, { rot: yaw, col: false, cast: false });
        { const [lx, lz] = P(0, -0.2); k.box(lx, y + 0.02, lz, 0.42, 0.3, 0.05, M.plasticBlack, { rot: { x: -0.28, y: yaw, z: 0 }, col: false }); }
        const put = (u, v, h, w, hh, d, m, r = 0) => { const [px, pz] = P(u, v); k.box(px, y + h, pz, w, hh, d, m, { rot: yaw + r, col: false, cast: false }); };
        const gun = buildGunProp(GUNCASE, weaponMaterials(world.texgen));   // the same model the player will hold, on its right side
        if (gun) { const [px, pz] = P(0.075, -0.015); gun.rotation.set(0, yaw + Math.PI / 2, -Math.PI / 2, 'YXZ'); gun.position.set(px, y + 0.075, pz); lying = gun; }
        put(-0.06, 0.09, 0.062, 0.11, 0.035, 0.055, M.painted.red); put(-0.06, 0.09, 0.097, 0.09, 0.002, 0.03, M.painted.yellow);                                                 // ammunition
        break;
      }
      case 'recorder': {
        // a soldier's field recorder: rubber edges, a grille, a tape window, the lamp still blinking
        const put = (u, v, h, w, hh, d, m) => { const [px, pz] = P(u, v); k.box(px, y + h, pz, w, hh, d, m, { rot: yaw, col: false, cast: false }); };
        put(0, 0, 0, 0.082, 0.028, 0.146, M.plasticBlack); put(0, 0, 0.004, 0.088, 0.018, 0.13, M.painted.green); put(0, -0.034, 0.028, 0.06, 0.003, 0.046, M.darkSteel); for (let i = 0; i < 5; i++) put(0, -0.05 + i * 0.008, 0.031, 0.052, 0.0015, 0.003, M.plasticBlack);
        put(0, 0.018, 0.028, 0.056, 0.002, 0.032, M.screen); for (const u of [-0.022, 0, 0.022]) put(u, 0.052, 0.028, 0.014, 0.005, 0.012, M.steel); put(0.052, 0.03, 0.006, 0.02, 0.006, 0.09, M.fabric);
        const [ax, az] = P(0.028, -0.064); accent = { size: [0.008, 0.005, 0.008], pos: [ax, y + 0.03, az], color: [6, 0.5, 0.15], yaw }; break;
      }
      case 'lmg': {
        // the L-60 where it was last used: over the sandbags, barrel out, three loose links beside it
        const gun = buildGunProp('l60', weaponMaterials(world.texgen)); if (gun) { gun.rotation.set(0.05, yaw + Math.PI, 0.03, 'YXZ'); gun.position.set(x, y + 0.13, z); lying = gun; }
        for (const [u, v, r] of [[0.2, -0.05, 0.4], [0.26, 0.05, 1.3], [-0.22, 0.02, 2.2]]) { const [px, pz] = P(u, v); k.cyl(px, y + 0.008, pz, 0.006, 0.05, M.brass, { rz: Math.PI / 2, ry: r, col: false, seg: 10, cast: false }); }
        break;
      }
      case 'flare': {
        // the pier's distress box on its post: lid open, a flare pistol in the foam, two spare cartridges
        k.box(x, y - 0.98, z, 0.09, 0.98, 0.09, M.galvanized, { rot: yaw, col: false }); k.box(x, y - 0.98, z, 0.26, 0.02, 0.26, M.galvanized, { rot: yaw, col: false });
        const put = (u, v, h, w, hh, d, m, r = 0) => { const [px, pz] = P(u, v); k.box(px, y + h, pz, w, hh, d, m, { rot: yaw + r, col: false, cast: false }); };
        k.box(x, y, z, 0.46, 0.13, 0.32, M.painted.orange, { rot: yaw, col: false }); put(0, 0, 0.13, 0.42, 0.006, 0.28, M.plasticBlack); { const [lx, lz] = P(0, -0.19); k.box(lx, y + 0.11, lz, 0.46, 0.31, 0.05, M.painted.orange, { rot: { x: -0.25, y: yaw, z: 0 }, col: false }); } { const [lx, lz] = P(0, -0.155); k.box(lx, y + 0.19, lz, 0.3, 0.14, 0.004, M.plasticWhite, { rot: { x: -0.25, y: yaw, z: 0 }, col: false, cast: false }); }
        const sig = buildGunProp('flaregun', weaponMaterials(world.texgen));
        if (sig) { const [px, pz] = P(0.045, -0.02); sig.rotation.set(0, yaw - Math.PI / 2, Math.PI / 2, 'YXZ'); sig.position.set(px, y + 0.155, pz); lying = sig; }
        else { const [px, pz] = P(-0.04, -0.045); k.cyl(px, y + 0.155, pz, 0.021, 0.17, M.painted.orange, { rz: Math.PI / 2, ry: yaw, col: false, seg: 18 }); put(-0.125, -0.045, 0.134, 0.012, 0.046, 0.046, M.darkSteel); put(0.06, -0.03, 0.136, 0.06, 0.03, 0.05, M.plasticBlack); put(0.085, 0.03, 0.136, 0.042, 0.028, 0.11, M.plasticBlack, -0.25); put(0.03, 0.015, 0.136, 0.05, 0.008, 0.03, M.darkSteel); }
        for (const v of [0.05, 0.09]) { const [px, pz] = P(-0.1, v); k.cyl(px, y + 0.148, pz, 0.014, 0.075, M.painted.red, { rz: Math.PI / 2, ry: yaw, col: false, seg: 14 }); const [qx, qz] = P(-0.058, v); k.cyl(qx, y + 0.148, qz, 0.0155, 0.014, M.brass, { rz: Math.PI / 2, ry: yaw, col: false, seg: 14 }); }
        break;
      }
      case 'panel': {
        // wall keypad / card reader
        // conduit down from the ceiling run, back plate, armored card reader with keypad
        const [cx2, cz2] = P(0, 0.025);
        k.box(cx2, y + 0.25, cz2, 0.04, 1.3, 0.04, M.darkSteel, { rot: yaw, col: false });
        const [px, pz] = P(0, 0.01);
        k.box(px, y - 0.3, pz, 0.36, 0.6, 0.02, M.hazard, { rot: yaw, col: false, tile: 0.6 });
        const [bx, bz] = P(0, 0.05);
        k.box(bx, y - 0.24, bz, 0.26, 0.46, 0.07, M.painted.dark, { rot: yaw, col: false });
        const [sx, sz] = P(0, 0.086);
        k.box(sx, y + 0.08, sz, 0.18, 0.08, 0.004, M.screen, { rot: yaw, col: false, cast: false });
        const [rx, rz] = P(0, 0.09);
        k.box(rx, y - 0.02, rz, 0.16, 0.06, 0.012, M.plasticBlack, { rot: yaw, col: false, cast: false });
        for (let i = 0; i < 12; i++) { const [kx, kz] = P(-0.05 + (i % 3) * 0.05, 0.088); k.box(kx, y - 0.21 + Math.floor(i / 3) * 0.042, kz, 0.038, 0.03, 0.008, M.steel, { rot: yaw, col: false, cast: false }); }
        accent = { size: [0.14, 0.012, 0.012], pos: [...(() => { const [ax, az] = P(0, 0.096); return [ax, y + 0.03, az]; })()], color: [5, 0.3, 0.1], yaw };
        break;
      }
      default: break;            // 'console': existing map geometry, marker only
    }
  });
  for (const [size, pos] of strips) { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), lampMat(0.4, 4, 0.9)); m.position.set(...pos); m.rotation.y = yaw; g.add(m); }
  let accentMesh = null;
  if (accent) {
    accentMesh = new THREE.Mesh(new THREE.BoxGeometry(...accent.size), lampMat(...accent.color));
    accentMesh.position.set(...accent.pos); accentMesh.rotation.y = accent.yaw ?? 0;
    g.add(accentMesh);
  }
  if (lying) g.add(lying);
  world.scene.add(g);
  return { group: g, accent: accentMesh, lying };
}

export function disposeGroup(g) {
  g.removeFromParent();
  // only materials we created (shared map materials stay)
  g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material?.userData.own) o.material.dispose(); });
}
