// Hand-placed dressing of the facility: props, fixtures, signage, story beats.
import * as THREE from 'three';
import { GeoBuilder } from '../../world/geobuilder.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function dressLevel(kit, lights, scene) {
  const M = kit.M, L = kit.level, r = kit.r;

  // ---------------------------------------------------------------- fixture helper
  const lamp = (type, x, y, z, o = {}) => {
    const sep = o.flicker || o.off || o.rotating || type === 'spark';
    const LM = (key) => lights.lampMat(x, z, type, key, !!o.standby);   // this zone's circuit: tubes go dark with their zone's power
    const saved = kit.gb; let group = null;
    if (sep) kit.gb = new GeoBuilder(1000);
    const zn = L.zoneData(x, z); const ceil = zn ? zn.h : 4;
    let lightPos = V(x, y - 0.12, z), dir = o.dir || V(0, -1, 0);
    if (type === 'fluoro' || type === 'fluoroWarm' || type === 'cold') {
      const rot = o.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
      kit.box(x, y, z, 1.35, 0.09, 0.32, M.painted.white, { rot, col: false });
      for (const off of [-0.07, 0.07]) {
        const mat = o.off ? M.lampOff : (type === 'cold' ? LM('lampCold') : LM('lampWhite'));
        kit.tube(V(x - 0.62 * c + off * s, y - 0.025, z + 0.62 * s + off * c), V(x + 0.62 * c + off * s, y - 0.025, z - 0.62 * s + off * c), 0.022, mat, { seg: 8, cast: false });
      }
      if (ceil - y > 0.25) for (const k of [-0.5, 0.5]) kit.box(x + k * c, y + 0.09, z - k * s, 0.012, ceil - y - 0.09, 0.012, M.darkSteel, { col: false, cast: false });
    } else if (type === 'sodium') {
      kit.cyl(x, y + 0.25, z, 0.16, 0.28, M.painted.gray, { col: false });
      kit.cyl(x, y, z, 0.36, 0.26, M.steel, { col: false, seg: 18 });
      kit.cyl(x, y - 0.01, z, 0.3, 0.02, o.off ? M.lampOff : LM('lampSodium'), { col: false, cast: false, seg: 18 });
      kit.box(x, y + 0.5, z, 0.02, ceil - y - 0.5, 0.02, M.darkSteel, { col: false });
    } else if (type === 'cage') {
      kit.cyl(x, y, z, 0.07, 0.12, o.off ? M.lampOff : LM('lampWhite'), { col: false, cast: false, seg: 10 });
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; kit.box(x + Math.cos(a) * 0.1, y - 0.02, z + Math.sin(a) * 0.1, 0.012, 0.2, 0.012, M.darkSteel, { col: false, cast: false }); }
      kit.cyl(x, y + 0.14, z, 0.16, 0.05, M.painted.green, { col: false, seg: 14 });
      if (!o.noRod && ceil - y > 0.3) kit.box(x, y + 0.19, z, 0.015, ceil - y - 0.19, 0.015, M.darkSteel, { col: false });
    } else if (type === 'emergency') {
      // wall-mounted: dir points away from wall
      const rot = Math.atan2(dir.x, dir.z);
      kit.box(x - dir.x * 0.05, y - 0.08, z - dir.z * 0.05, 0.32, 0.16, 0.1, M.darkSteel, { rot, col: false });
      kit.box(x, y - 0.06, z, 0.26, 0.11, 0.06, o.off ? M.lampOff : LM('lampRed'), { rot, col: false, cast: false });
      lightPos = V(x + dir.x * 0.15, y - 0.1, z + dir.z * 0.15);
      dir = V(dir.x, -0.9, dir.z);
    } else if (type === 'flood') {
      // battery emergency unit: a boxy housing on the wall with two adjustable heads aimed at the floor
      const rot = Math.atan2(dir.x, dir.z);
      const px = -dir.z, pz = dir.x; // along the wall
      kit.box(x - dir.x * 0.06, y, z - dir.z * 0.06, 0.34, 0.14, 0.09, M.painted.white, { rot, col: false });
      kit.box(x - dir.x * 0.012, y - 0.02, z - dir.z * 0.012, 0.05, 0.03, 0.01, LM('lampRed'), { rot, col: false, cast: false }); // charge LED
      for (const k of [-1, 1]) {
        const hx = x + px * k * 0.11 + dir.x * 0.03, hz = z + pz * k * 0.11 + dir.z * 0.03;
        kit.box(hx, y + 0.1, hz, 0.012, 0.07, 0.012, M.darkSteel, { col: false, cast: false });
        kit.box(hx + dir.x * 0.02, y + 0.15, hz + dir.z * 0.02, 0.085, 0.065, 0.085, M.painted.white, { rot, col: false });
        kit.box(hx + dir.x * 0.064, y + 0.14, hz + dir.z * 0.064, 0.06, 0.045, 0.008, o.off ? M.lampOff : LM('lampWhite'), { rot, col: false, cast: false });
      }
      lightPos = V(x + dir.x * 0.2, y + 0.1, z + dir.z * 0.2);
      dir = V(dir.x, -1.15, dir.z);
    } else if (type === 'beacon') {
      kit.cyl(x, y - 0.12, z, 0.1, 0.08, M.darkSteel, { col: false });
      kit.cyl(x, y - 0.04, z, 0.08, 0.16, LM('lampSodium'), { col: false, cast: false, seg: 12 });
      lightPos = V(x, y + 0.02, z);
    } else if (type === 'tank') {
      lightPos = V(x, y, z);
    }
    if (sep) {
      group = new THREE.Group();
      kit.gb.build(group);
      if (type === 'beacon') {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.12), M.steel);
        sp.position.set(x, y + 0.02, z); sp.castShadow = false; group.add(sp); group.userData.spinner = sp;
      }
      scene.add(group); kit.gb = saved; saved.vis?.trackGroup(group);
    }
    return lights.add(type, lightPos, { ...o, dir, mesh: group });
  };

  const sign = (x, y, z, rot, text, o = {}) => kit.sign(x, y, z, rot, text, o);

  // ================================================================ LOADING BAY (1..28, 1..24, h9)
  // roll-up dock doors on north wall
  for (const [x0, x1, open] of [[10.6, 15.0, 0.9], [19.6, 24.0, 0]]) {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    kit.box(cx, 0, 1.06, w + 0.5, 4.9, 0.12, M.painted.yellow, { col: false });
    for (let y = open; y < 4.6; y += 0.22) kit.box(cx, y, 1.14, w, 0.2, 0.05, M.corrugated.gray, { col: false, rot: { x: 0.03, y: 0, z: 0 } });
    if (open > 0) kit.box(cx, 0, 1.08, w, open, 0.02, M.rubber, { col: false, cast: false });
    kit.box(cx, 4.6, 1.2, w + 0.4, 0.45, 0.3, M.darkSteel, { col: false });
    kit.box(cx, 0, 1.4, w + 0.6, 0.12, 0.5, M.hazard, { col: false, tile: 1 });
  }
  // dock bumpers
  for (const x of [10.4, 15.2, 19.4, 24.2]) kit.box(x, 0.3, 1.25, 0.25, 0.6, 0.3, M.rubber, { col: false });
  kit.truck(12.8, 6.6, Math.PI);           // backed into the open dock door
  kit.container(4.2, 15.5, 0, 'red', 0, true);
  kit.container(4.2, 15.5, 0, 'blue', 2.6, false);
  kit.container(25.5, 15.2, 0, 'green', 0, false);
  kit.container(18, 20.7, Math.PI / 2, 'orange', 0, false);
  kit.forklift(19.5, 11.5, 0.6);
  for (const [x, z] of [[8.5, 8.5], [8.5, 16.5], [20.5, 8.5], [14.5, 16.5]]) {
    kit.box(x, 0, z, 0.7, 9, 0.7, M.walls.bay, { tile: 2.4, kind: 'concrete' });
    kit.box(x, 0, z, 0.74, 1.2, 0.74, M.hazard, { col: false, tile: 1.2 });
  }
  kit.boxStack(3, 4, 0.1); kit.boxStack(4.4, 4.2, -0.05, 0, 3); kit.boxStack(3.2, 5.6, 0.3, 0, 2);
  kit.boxStack(26.5, 3.2, 0.0); kit.boxStack(26.6, 5.0, 0.2, 0, 5); kit.crate(24.6, 3.4, 1.1, 0.3);
  kit.crate(17, 3.2, 1.2, 0.1); kit.crate(17.1, 3.2, 1.0, 0.5, 1.15); kit.crate(18.4, 3.6, 0.9, -0.2);
  kit.pallet(22.4, 9.8, 0.4); kit.pallet(23.2, 11.4, -0.3); kit.crate(23.2, 11.4, 0.9, 0.2, 0.13);
  for (const [x, z, t] of [[2.6, 21.4, 0], [3.3, 22.2, 0], [2.5, 23.0, 0], [4.2, 22.9, 1], [11.5, 17.6, 0], [12.3, 17.3, 0], [26.2, 22.5, 0], [27.1, 22.8, 1]])
    kit.drum(x, z, r() < 0.5 ? M.painted.blue : M.painted.red, { tipped: t, rot: r() * 6 });
  // dock sand-bag line facing the corridor doors (defensive position)
  kit.sandbags(21.0, 22.6, 3.2, 0, 3);
  // overhead trusses
  for (const z of [5, 10, 15, 20]) kit.ibeam(V(1, 8.7, z), V(29, 8.7, z), 0.4, 0.22);
  for (const x of [8.5, 20.5]) kit.ibeam(V(x, 8.3, 1), V(x, 8.3, 25), 0.3, 0.18);
  kit.pipeRun(V(1.4, 7.6, 2), V(1.4, 7.6, 24.6), 0.16, M.painted.green, 3);
  kit.pipeRun(V(1.8, 7.9, 2), V(1.8, 7.9, 24.6), 0.1, M.rusty, 3);
  kit.debris(2, 2, 28, 24, 90);
  sign(12.8, 5.6, 1.14, 0, 'DOCK 02', { pw: 1.6, ph: 0.5, bg: '#c9a21c', fg: '#111', size: 90 });
  sign(21.8, 5.6, 1.14, 0, 'DOCK 03', { pw: 1.6, ph: 0.5, bg: '#c9a21c', fg: '#111', size: 90 });
  sign(14, 6.5, 24.9, Math.PI, 'SECTOR 9 — RECEIVING', { pw: 4.2, ph: 0.6, bg: '#1d2420', fg: '#d8d4c4', size: 70, w: 1024 });
  // bay lights (sodium high bays)
  const bayL = [[6, 6], [14, 6], [22, 6], [6, 13.5], [14, 13], [22, 13.5], [6, 21], [14, 21.5], [22, 21]];
  bayL.forEach(([x, z], i) => lamp('sodium', x, 7.6, z, { flicker: i === 6 ? 2 : i === 4 ? 1 : 0, off: i === 2 }));
  lamp('emergency', 6.5, 3.1, 24.88, { dir: V(0, 0, -1), pulse: true });
  lamp('emergency', 21.0, 3.1, 24.88, { dir: V(0, 0, -1) });
  lamp('emergency', 28.88, 3.1, 10, { dir: V(-1, 0, 0) });
  lamp('beacon', 9.9, 5.2, 1.3, { rotating: true });

  // ================================================================ STORAGE HALL (30..57, 1..24, h7.5)
  for (const z of [4.2, 8.6, 13.0, 17.4, 21.6]) {
    kit.rack(33.5, 42.8, z);
    if (z === 13.0) {
      // collapsed section: tilted uprights + spilled goods
      for (let i = 0; i < 4; i++) kit.box(45 + i * 2.6, 0, z, 0.09, 5, 0.09, M.painted.blue, { rot: { x: 0.0, y: 0, z: 0.5 + i * 0.05 }, col: false });
      kit.box(48.5, 1.4, z, 9, 0.12, 0.08, M.painted.orange, { rot: { x: 0, y: 0, z: 0.25 }, col: false });
      for (let i = 0; i < 14; i++) kit.box(45 + r() * 9, 0, z - 1.5 + r() * 3, 0.5, 0.38, 0.46, M.cardboard, { rot: { x: r() * 0.4, y: r() * 6, z: r() < 0.3 ? 1.57 : 0 }, col: false });
      L.addBox(V(45, 0, z - 0.8), V(54, 1.2, z + 0.8), { kind: 'metal' });
    } else kit.rack(45.2, 54.5, z);
  }
  kit.forklift(55.3, 11.0, -1.4);
  kit.boxStack(31.5, 23.2, 0.1); kit.boxStack(33.0, 23.4, -0.2, 0, 2); kit.crate(56.2, 23.1, 1.1, 0.2);
  kit.drum(56.5, 2.6, M.painted.yellow); kit.drum(55.9, 2.2, M.painted.yellow); kit.drum(56.8, 3.3, M.painted.yellow, { tipped: true, rot: 1 });
  kit.pallet(44, 6.4, 0); kit.pallet(44.2, 19.6, 0.5);
  kit.debris(30.5, 1.5, 57.5, 24.5, 70);
  for (const z of [3, 11, 19]) kit.ibeam(V(30, 7.3, z), V(58, 7.3, z), 0.35, 0.2);
  sign(43, 3.4, 24.88, Math.PI, 'AISLE  A–E', { pw: 1.6, ph: 0.42, bg: '#2b4f7a', fg: '#e8e8e0', size: 80 });
  const stL = [];
  for (const z of [6.4, 10.8, 15.2, 19.5]) for (const x of [37.5, 44, 50.5]) stL.push([x, z]);
  stL.forEach(([x, z], i) => lamp('fluoro', x, 6.6, z, { rot: Math.PI / 2 * 0, flicker: i === 4 || i === 9 ? 1 : i === 7 ? 2 : 0, off: i === 11 }));
  lamp('emergency', 30.12, 3.1, 19.5, { dir: V(1, 0, 0), pulse: true });
  lamp('flood', 30.12, 2.6, 4.5, { dir: V(1, 0, 0) });
  lamp('emergency', 42.5, 3.1, 24.88, { dir: V(0, 0, -1) });

  // ================================================================ PUMP ROOM (59..70, 1..24, h5, wet)
  for (const z of [5.5, 12, 18.5]) {
    kit.box(62.2, 0, z, 3.2, 0.35, 1.8, M.painted.dark, { kind: 'metal' });
    kit.cyl(61.0, 0.35, z, 0.75, 2.4, M.painted.teal, { rz: Math.PI / 2, col: false, seg: 22 });
    kit.cyl(63.6, 0.8, z, 0.45, 0.8, M.painted.teal, { rz: Math.PI / 2, col: false });
    kit.cyl(64.1, 0.4, z, 0.35, 0.6, M.darkSteel, { col: false });
    kit.tube(V(62, 1.5, z), V(62, 4.6, z), 0.18, M.rusty, { seg: 14 });
    kit.tube(V(62, 4.4, z), V(70.5, 4.4, z), 0.18, M.rusty, { seg: 14 });
    kit.cyl(62, 2.6, z, 0.26, 0.12, M.darkSteel, { col: false });
    L.addBox(V(60.4, 0, z - 0.9), V(64.6, 2.0, z + 0.9), { kind: 'metal' });
  }
  for (const z of [4.2, 14.5]) {
    kit.cyl(68.4, 0, z, 1.5, 3.9, M.painted.cream, { seg: 26 });
    kit.cyl(68.4, 3.9, z, 1.4, 0.15, M.rusty, { col: false, seg: 26 });
    for (let k = 0; k < 6; k++) kit.box(68.4 - 1.55, 0.3 + k * 0.6, z, 0.06, 0.04, 0.4, M.darkSteel, { col: false });
  }
  kit.pipeRun(V(59.4, 4.0, 1.5), V(59.4, 4.0, 24.5), 0.12, M.painted.green, 3);
  kit.pipeRun(V(70.4, 3.4, 1.5), V(70.4, 3.4, 24.5), 0.2, M.rusty, 3);
  kit.debris(59.5, 1.5, 70.5, 24.5, 35);
  lamp('cage', 66, 4.5, 3, {}); lamp('cage', 66, 4.5, 9.5, { flicker: 1 }); lamp('cage', 66, 4.5, 16, {}); lamp('cage', 66, 4.5, 22, { flicker: 2 });
  lamp('emergency', 59.12, 3.0, 9, { dir: V(1, 0, 0), pulse: true });
  lamp('flood', 59.12, 2.55, 22.5, { dir: V(1, 0, 0) }); lamp('flood', 64.5, 2.55, 1.12, { dir: V(0, 0, 1), flicker: 1 });
  sign(65.5, 2.9, 24.88, Math.PI, 'PUMP STATION 4', { pw: 1.8, ph: 0.42, bg: '#8a2017', fg: '#eee', size: 70 });

  // ================================================================ SERVICE CORRIDOR (1..70, 26..28, h3.6)
  kit.pipeRun(V(1, 3.25, 26.3), V(71, 3.25, 26.3), 0.11, M.painted.green, 3);
  kit.pipeRun(V(1, 3.32, 26.62), V(71, 3.32, 26.62), 0.07, M.rusty, 3);
  kit.pipeRun(V(1, 3.1, 28.75), V(71, 3.1, 28.75), 0.09, M.painted.red, 3);
  kit.box(36, 3.35, 28.45, 70, 0.04, 0.4, M.darkSteel, { col: false });            // cable tray
  for (let x = 2; x < 71; x += 0.8) kit.box(x, 3.39, 28.45, 0.4, 0.05, 0.35, M.rubber, { col: false, cast: false });
  kit.sandbags(21.7, 26.35, 3.4, 0, 3);
  kit.sandbags(26.4, 26.35, 2.4, 0, 2);
  kit.gurney(45.5, 27.2, 1.3, true);
  kit.gurney(58.5, 28.2, 1.57);
  kit.crate(33.4, 26.55, 0.8, 0.3); kit.drum(68.5, 26.5, M.painted.red, {}); kit.drum(2.3, 28.4, M.painted.yellow, { tipped: true, rot: 0.4 });
  kit.debris(1.5, 26.2, 70.5, 28.8, 110);
  // supply terminal (trader)
  kit.box(12.6, 0, 26.25, 1.3, 1.25, 0.5, M.painted.dark, { kind: 'metal' });
  kit.box(12.6, 1.25, 26.1, 1.2, 0.75, 0.2, M.painted.dark, { col: false, rot: { x: 0.25, y: 0, z: 0 } });
  kit.box(12.6, 1.32, 26.24, 1.0, 0.55, 0.02, M.screen, { col: false, cast: false, rot: { x: 0.25, y: 0, z: 0 } });
  sign(12.6, 2.45, 26.03, 0, 'SUPPLY TERMINAL', { pw: 1.4, ph: 0.32, bg: '#0f1a12', fg: '#7dff9a', size: 66, glow: 1.4 });
  // fire extinguishers
  for (const x of [17.3, 39.6, 61.2]) { kit.cyl(x, 0.9, 26.13, 0.08, 0.5, M.painted.red, { col: false, seg: 12 }); kit.box(x, 1.4, 26.1, 0.04, 0.08, 0.06, M.darkSteel, { col: false }); }
  // signs above doors
  sign(7.5, 2.95, 28.98, Math.PI, 'GENERATORS', { bg: '#c9a21c' });
  sign(23.5, 2.95, 28.98, Math.PI, 'SECURITY', { bg: '#d9d4c4' });
  sign(36.5, 2.95, 28.98, Math.PI, 'LAB B  — WEST', { bg: '#e6e6e0', fg: '#8a2017' });
  sign(50.5, 2.95, 28.98, Math.PI, 'LAB B  — EAST', { bg: '#e6e6e0', fg: '#8a2017' });
  sign(63.5, 2.95, 28.98, Math.PI, 'SPECIMEN VAULT', { bg: '#2b4f7a', fg: '#e8e8e0' });
  sign(6.5, 2.95, 26.02, 0, 'LOADING BAY', { bg: '#c9a21c' });
  sign(42.5, 2.95, 26.02, 0, 'STORAGE', { bg: '#d9d4c4' });
  sign(65.5, 2.95, 26.02, 0, 'PUMP ROOM', { bg: '#d9d4c4' });
  for (let i = 0; i < 14; i++) {
    const x = 3.5 + i * 5;
    lamp('fluoro', x, 3.5, 27.5, { flicker: [2, 6, 11].includes(i) ? 1 : [4, 9].includes(i) ? 2 : 0, off: i === 12 });
  }
  lamp('emergency', 15, 2.9, 26.12, { dir: V(0, 0, 1), pulse: true });
  lamp('emergency', 44, 2.9, 28.88, { dir: V(0, 0, -1) });
  lamp('emergency', 70.88, 2.9, 27.5, { dir: V(-1, 0, 0), pulse: true });
  lamp('beacon', 30.2, 3.35, 27.5, { rotating: true });

  // ================================================================ GENERATOR HALL (1..16, 30..54, h6.5)
  for (const z0 of [34, 44.5]) {
    kit.box(5.5, 0, z0 + 3, 5.2, 0.3, 6.4, M.painted.dark, { kind: 'metal' });
    kit.box(5.5, 0.3, z0 + 1.6, 4.6, 2.3, 3.0, M.painted.yellow, { col: false, tile: 2 });
    kit.cyl(5.5, 0.3, z0 + 4.6, 1.15, 3.2, M.painted.yellow, { rx: Math.PI / 2, col: false, seg: 24 });
    for (let k = 0; k < 9; k++) kit.box(5.5, 0.5 + k * 0.22, z0 + 0.08, 4.0, 0.06, 0.06, M.darkSteel, { col: false });
    kit.box(8.15, 0.6, z0 + 2.5, 0.5, 1.4, 0.9, M.painted.gray, { col: false });
    kit.box(8.41, 1.0, z0 + 2.5, 0.02, 0.4, 0.5, M.screen, { col: false, cast: false });
    kit.tube(V(4.5, 2.6, z0 + 1.2), V(4.5, 6.5, z0 + 1.2), 0.22, M.rusty, { seg: 16 });
    kit.tube(V(6.5, 2.6, z0 + 4.5), V(6.5, 5.6, z0 + 4.5), 0.14, M.darkSteel, { seg: 12 });
    kit.tube(V(6.5, 5.6, z0 + 4.5), V(1.2, 5.6, z0 + 4.5), 0.14, M.darkSteel, { seg: 12 });
    L.addBox(V(2.9, 0, z0 - 0.2), V(8.6, 2.9, z0 + 6.2), { kind: 'metal' });
  }
  for (const z of [36.5, 41.2]) {
    kit.cyl(13.6, 0, z, 1.25, 4.2, M.rusty, { seg: 26 });
    kit.cyl(13.6, 4.2, z, 1.0, 0.4, M.rusty, { col: false, seg: 26 });
    kit.tube(V(13.6, 4.6, z), V(13.6, 6.5, z), 0.2, M.rusty);
    kit.cyl(12.3, 1.2, z, 0.35, 0.1, M.painted.red, { rz: Math.PI / 2, col: false, seg: 14 });
  }
  // catwalk overhead along east side
  kit.box(12.5, 3.6, 42, 3.0, 0.08, 23, M.rusty, { col: false, tile: 1 });
  for (const z of [31, 36, 42, 48, 53]) for (const x of [11.1, 13.9]) kit.box(x, 0, z, 0.14, 3.6, 0.14, M.painted.yellow, { kind: 'metal' });
  for (const x of [11.05, 13.95]) { kit.box(x, 4.6, 42, 0.05, 0.05, 23, M.painted.yellow, { col: false }); kit.box(x, 4.1, 42, 0.04, 0.04, 23, M.painted.yellow, { col: false }); }
  for (let z = 31; z <= 53; z += 1.5) for (const x of [11.05, 13.95]) kit.box(x, 3.68, z, 0.04, 0.95, 0.04, M.painted.yellow, { col: false });
  // electrical panels (sparking)
  for (let i = 0; i < 4; i++) {
    const z = 49.5 + i * 1.2;
    kit.box(16.75, 0.1, z, 0.45, 2.1, 1.05, M.painted.gray, { kind: 'metal' });
    kit.box(16.5, 1.2, z, 0.04, 0.7, 0.8, M.darkSteel, { col: false });
    if (i === 2) kit.box(16.1, 0.2, z + 0.35, 0.04, 1.8, 0.9, M.painted.gray, { rot: 0.9, col: false });
  }
  const spark = lamp('spark', 16.2, 1.6, 51.9, { dir: V(-1, -0.2, 0) });
  spark.sparkPos = V(16.3, 1.5, 51.9);
  kit.box(10.5, 0, 52.2, 2.2, 0.95, 0.8, M.painted.gray, { kind: 'metal' });
  kit.monitor(10.0, 0.95, 52.1, Math.PI, M.screen); kit.monitor(11.0, 0.95, 52.1, Math.PI);
  // wall fan housing (west wall) — the blades are animated
  kit.box(1.12, 3.2, 42, 0.25, 2.6, 2.6, M.darkSteel, { col: false });
  const fan = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.1, 0.32).translate(0, 0.58, 0), M.rusty);
    b.rotation.x = i * Math.PI * 2 / 5; b.castShadow = true; fan.add(b);
  }
  fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14).rotateZ(Math.PI / 2), M.darkSteel));
  fan.position.set(1.32, 4.5, 42); scene.add(fan);
  kit.dynamic.push({ obj: fan, update: (dt) => { fan.rotation.x += dt * 2.2; } });
  kit.debris(1.5, 30.5, 16.5, 54.5, 70);
  sign(8.0, 3.3, 30.02, 0, 'DANGER — HIGH VOLTAGE', { pw: 2.0, ph: 0.4, bg: '#c9a21c', fg: '#111', size: 62, w: 768 });
  [[5.5, 32.5, 0], [11, 37.5, 1], [5.5, 42, 0], [12.5, 46, 2], [5.5, 52.5, 0], [11.5, 52, 0]].forEach(([x, z, f]) => lamp('cage', x, 5.9, z, { flicker: f }));
  lamp('beacon', 2.2, 4.6, 31.0, { rotating: true });
  lamp('emergency', 16.88, 2.8, 46.5, { dir: V(-1, 0, 0), pulse: true });
  lamp('flood', 16.88, 2.7, 32.5, { dir: V(-1, 0, 0) }); lamp('flood', 1.12, 2.7, 52.5, { dir: V(1, 0, 0) });
  // standby emergency fittings: dark on mains, they take over when the hall's power fails
  lamp('emergency', 16.88, 3.0, 40, { dir: V(-1, 0, 0), standby: true, intensity: 60, range: 13 });
  lamp('emergency', 8.5, 3.0, 54.88, { dir: V(0, 0, -1), standby: true, intensity: 60, range: 13 });
  lamp('emergency', 1.12, 3.0, 36.5, { dir: V(1, 0, 0), standby: true, intensity: 60, range: 13 });
  lamp('emergency', 4.5, 3.0, 30.12, { dir: V(0, 0, 1), standby: true, intensity: 60, range: 13 });
  // work lights slung under the catwalk: the deck shades the east aisle from the high cages
  [[33.5, 0], [39, 2], [44.5, 0], [50.5, 1]].forEach(([z, f]) => lamp('cage', 12.5, 3.42, z, { flicker: f, intensity: 26, range: 8, noRod: true }));

  // ================================================================ SECURITY OFFICE (18..28, 30..38, h3.2)
  kit.desk(21, 33, 0); kit.desk(25.5, 33, 0); kit.desk(22.5, 36.6, Math.PI);
  kit.monitor(20.7, 0.76, 32.85, 0); kit.monitor(21.4, 0.76, 32.85, 0.2); kit.monitor(25.5, 0.76, 32.85, 0); kit.monitor(22.6, 0.76, 36.75, Math.PI);
  kit.chair(21, 32.2, 0); kit.chair(25.4, 31.9, 0.6, true); kit.chair(22.5, 37.5, Math.PI);
  // CCTV wall
  for (let i = 0; i < 6; i++) kit.monitor(24 + (i % 3) * 0.56, 1.25 + Math.floor(i / 3) * 0.4, 38.85, Math.PI, i === 4 ? M.lampOff : M.screen);
  kit.box(24.5, 0, 38.6, 2.0, 1.1, 0.5, M.painted.gray, { kind: 'metal' });
  for (let i = 0; i < 4; i++) kit.box(18.3, 0, 31 + i * 0.55, 0.6, 1.35, 0.5, M.painted.gray, { kind: 'metal' });
  kit.box(28.6, 0.0, 34, 0.5, 2.0, 1.6, M.painted.green, { kind: 'metal' }); // gun locker
  // overturned table barricade at the windows
  kit.box(20.0, 0, 30.35, 1.8, 0.75, 0.06, M.woodDark, { col: false });
  L.addBox(V(19.0, 0, 30.0), V(21.0, 0.8, 30.6), { kind: 'wood' });
  kit.debris(18.5, 30.5, 28.5, 38.5, 40);
  lamp('fluoroWarm', 21.5, 3.15, 33.5, { flicker: 1 }); lamp('fluoroWarm', 26, 3.15, 35.5, {});

  // ================================================================ LOCKERS & DECON (18..30, 40..54, h3.2)
  kit.locker(23.5, 40.3, 0, 12, 'teal');
  kit.locker(23.5, 44.5, 0, 9, 'teal'); kit.locker(23.5, 45.0, Math.PI, 9, 'blue');
  kit.box(23.5, 0, 42.4, 4, 0.45, 0.4, M.woodDark, { kind: 'wood' });
  kit.box(23.5, 0, 47.2, 4, 0.45, 0.4, M.woodDark, { kind: 'wood' });
  // shower stalls
  for (let i = 0; i < 4; i++) {
    const x = 19.6 + i * 1.6;
    kit.box(x, 0, 52.6, 0.08, 2.2, 2.6, M.wallTile, { tile: 1.2, kind: 'concrete' });
    kit.tube(V(x + 0.8, 2.3, 53.95), V(x + 0.8, 2.3, 53.6), 0.02, M.steel, { seg: 8 });
    kit.cyl(x + 0.8, 2.22, 53.55, 0.07, 0.06, M.steel, { col: false, seg: 10 });
  }
  kit.box(26.0, 0, 52.6, 0.08, 2.2, 2.6, M.wallTile, { tile: 1.2, kind: 'concrete' });
  kit.debris(18.5, 40.5, 30.5, 54.5, 40, 'lab');
  sign(24, 2.4, 39.98 + 0.03, 0, 'DECONTAMINATION', { pw: 1.8, ph: 0.34, bg: '#e8e6dc', fg: '#2b4f7a', size: 64 });
  lamp('fluoro', 21.5, 3.15, 43, { rot: Math.PI / 2 }); lamp('fluoro', 27, 3.15, 48.5, { rot: Math.PI / 2, flicker: 2 }); lamp('cold', 22.5, 3.15, 51.5, {}); lamp('fluoro', 28.5, 3.15, 42.5, { rot: Math.PI / 2, off: true });

  // ================================================================ RESEARCH LAB B (32..56, 30..54, h3.8)
  kit.labBench(37.5, 33.6, 6, 0); kit.labBench(37.5, 38.6, 6, Math.PI);
  kit.labBench(40.8, 42.8, 4, 0);
  kit.box(32.45, 0, 36, 0.8, 2.0, 2.4, M.plasticWhite, { kind: 'metal' }); // specimen fridge
  kit.box(32.86, 0.3, 35.3, 0.02, 1.6, 0.9, M.glass, { col: false, cast: false });
  // glass partition panes along x = 44 windows
  for (const [z0, z1] of [[31, 35], [39, 43]]) {
    kit.box(44.5, 1.0, (z0 + z1) / 2, 0.03, 1.2, z1 - z0, M.glass, { col: false, cast: false });
    for (let z = z0; z <= z1; z += 1) kit.box(44.5, 1.0, z, 0.06, 1.2, 0.05, M.painted.white, { col: false });
  }
  // specimen tanks
  [[47.5, 31.8], [50.5, 31.8], [53.5, 31.8], [55.6, 35.5]].forEach(([x, z], i) => {
    const broken = i === 3;
    kit.cyl(x, 0, z, 0.72, 0.45, M.darkSteel, { seg: 24 });
    kit.cyl(x, 3.0, z, 0.72, 0.8, M.darkSteel, { seg: 24, col: false });
    if (!broken) {
      kit.cyl(x, 0.45, z, 0.62, 2.55, M.glassTank, { col: false, cast: false, seg: 28 });
      kit.cyl(x, 0.46, z, 0.58, 2.3, M.liquidGreen, { col: false, cast: false, seg: 24 });
      lamp('tank', x, 2.9, z, { dir: V(0, -1, 0), flicker: i === 1 ? 1 : 0 });
    } else {
      for (let k = 0; k < 7; k++) { const a = k * 0.9; kit.box(x + Math.cos(a) * 0.62, 0.45, z + Math.sin(a) * 0.62, 0.25, 0.25 + r() * 0.6, 0.02, M.glassTank, { rot: -a + 1.57, col: false, cast: false }); }
      kit.debris(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 10, 'lab');
    }
    for (let k = 0; k < 3; k++) kit.tube(V(x + 0.3 * (k - 1), 3.8, z), V(x + 0.3 * (k - 1), 3.6, z), 0.04, M.steel, { seg: 6 });
  });
  // operating table + surgical lamp
  kit.box(50, 0, 39, 0.8, 0.85, 2.0, M.steel, { kind: 'metal' });
  kit.box(50, 0.85, 39, 0.7, 0.08, 1.9, M.mattress, { col: false });
  kit.tube(V(50, 3.8, 39), V(50, 2.6, 39), 0.03, M.steel, { seg: 8 });
  kit.cyl(50, 2.3, 39, 0.4, 0.3, M.plasticWhite, { col: false, seg: 18 });
  lamp('cold', 50, 2.28, 39, { angle: 0.7, intensity: 90 });
  kit.box(52, 0, 40.5, 0.6, 1.0, 0.5, M.steel, { kind: 'metal' });
  // south wing: quarantine gurneys, barrels, shelving
  kit.gurney(35, 47, 0.1); kit.gurney(37.4, 47.2, -0.1); kit.gurney(39.8, 46.6, 0.3, true); kit.gurney(48, 52.5, 1.57);
  for (const [x, z] of [[54.6, 52.8], [55.4, 52.2], [54.8, 51.6], [33, 53.6], [33.8, 53.8]]) kit.drum(x, z, M.painted.yellow, {});
  kit.drum(53.5, 51.2, M.painted.yellow, { tipped: true, rot: 2.2 });
  for (const z of [45.5, 48.5]) { kit.box(56.5, 0, z, 0.5, 2.0, 2.0, M.steel, { kind: 'metal' }); for (let k = 0; k < 4; k++) kit.box(56.5, 0.3 + k * 0.5, z, 0.5, 0.03, 2.0, M.steel, { col: false }); }
  kit.box(46, 0, 47.5, 1.8, 0.9, 0.9, M.painted.white, { rot: 0.3, kind: 'metal' });
  // hanging plastic quarantine curtain strips
  for (let x = 41; x < 47; x += 0.32) kit.box(x, 0.4, 44.6, 0.3, 3.3, 0.01, M.glassTank, { col: false, cast: false, rot: (r() - 0.5) * 0.3 });
  kit.debris(32.5, 30.5, 56.5, 54.5, 110, 'lab');
  sign(50.5, 3.0, 30.02, 0, '⚠ BIOHAZARD LEVEL 4', { pw: 2.2, ph: 0.42, bg: '#c9a21c', fg: '#111', size: 62, w: 768 });
  sign(38, 2.6, 30.02, 0, 'NO UNAUTHORIZED ENTRY', { pw: 2.0, ph: 0.34, bg: '#e6e6e0', fg: '#8a2017', size: 56, w: 768 });
  [[35, 32], [40, 36], [35.5, 41], [48, 35.5], [54, 39.5], [37, 47.5], [45, 50.5], [52, 47], [40, 52.5]].forEach(([x, z], i) =>
    lamp('cold', x, 3.75, z, { flicker: i === 2 || i === 7 ? 1 : i === 5 ? 2 : 0, off: i === 8 }));
  lamp('emergency', 32.12, 2.8, 49.5, { dir: V(1, 0, 0), pulse: true });
  lamp('flood', 18.12, 2.35, 41.5, { dir: V(1, 0, 0) });
  lamp('emergency', 56.88, 2.8, 42.5, { dir: V(-1, 0, 0) });
  lamp('beacon', 44.5, 3.6, 44.4, { rotating: true });

  // ================================================================ SPECIMEN VAULT (58..70, 30..54, h4.5)
  for (let z = 33; z <= 52; z += 3.2) for (const x of [59.6, 69.4]) {
    kit.box(x, 0, z, 1.4, 0.7, 2.4, M.darkSteel, { kind: 'metal' });
    kit.cyl(x, 1.25, z - 1.2, 0.55, 2.4, M.painted.white, { rx: Math.PI / 2, col: false, seg: 22 });
    kit.box(x, 1.55, z, 0.7, 0.18, 1.4, (z * 7 | 0) % 4 === 0 ? M.lampOff : M.liquidBlue, { col: false, cast: false });
  }
  // breached containment cylinder (centrepiece)
  kit.cyl(64.5, 0, 44, 2.0, 0.5, M.darkSteel, { seg: 32 });
  for (let k = 0; k < 10; k++) {
    const a = k * 0.628; if (k === 3 || k === 4) continue;
    kit.box(64.5 + Math.cos(a) * 1.75, 0.5, 44 + Math.sin(a) * 1.75, 0.35, 1.2 + r() * 2.2, 0.06, k % 2 ? M.glassTank : M.steel, { rot: -a + 1.57, col: false, cast: k % 2 === 0 });
  }
  kit.cyl(64.5, 3.9, 44, 2.0, 0.6, M.darkSteel, { seg: 32, col: false });
  for (let k = 0; k < 6; k++) kit.tube(V(64.5 + Math.cos(k) * 1.5, 4.5, 44 + Math.sin(k) * 1.5), V(64.5 + Math.cos(k) * 1.7, 4.0, 44 + Math.sin(k) * 1.7), 0.08, M.rusty, { seg: 8 });
  L.addBox(V(62.6, 0, 42.1), V(66.4, 0.5, 45.9), { kind: 'metal' });
  kit.debris(58.5, 30.5, 70.5, 54.5, 60);
  sign(64.5, 3.4, 30.02, 0, 'CONTAINMENT — SUBJECT 09', { pw: 2.4, ph: 0.38, bg: '#2b4f7a', fg: '#e8e8e0', size: 58, w: 1024 });
  [[61.5, 34], [67.5, 39.5], [61.5, 47], [67.5, 52]].forEach(([x, z], i) => lamp('cold', x, 4.4, z, { flicker: i === 2 ? 1 : 0, rot: Math.PI / 2 }));
  lamp('tank', 64.5, 3.8, 44, { color: 0x58b6ff, intensity: 30, flicker: 1 });
  lamp('emergency', 58.12, 2.9, 38, { dir: V(1, 0, 0), pulse: true });
  lamp('flood', 58.12, 2.6, 52.5, { dir: V(1, 0, 0) }); lamp('flood', 70.88, 2.6, 32.5, { dir: V(-1, 0, 0), flicker: 1 });
}
