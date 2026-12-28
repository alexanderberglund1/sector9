// Engine test map for stacked floors (not in the menu; ?map=floortest). Three storeys 4.65 m
// apart: a basement under an office under a ward, a stair from the basement up into the ground
// hall, a second stair from the ground floor to the ward, and a double-height atrium overlooked
// by a railed gallery that a bridge joins to the ward.
import * as THREE from 'three';
import { HospitalKit } from '../../world/hospitalprops.js';

const F0 = -4.65, F1 = 0, F2 = 4.65, H = 3.2, TALL = 4.65 + H;
const ZONES = [
  // basement: morgue
  { key: 'base0', name: 'MORGUE', f: 0, x0: 1, z0: 1, x1: 21, z1: 13, h: H, floor: 'vinylWet', wall: 'hospTile', ceil: 'dropCeiling' },
  { key: 'stairDown', name: 'BASEMENT STAIR', f: 0, x0: 21, z0: 1, x1: 29, z1: 4, h: TALL, floor: 'vinylGray', wall: 'hospPlant', ramp: { axis: 'x', a: 21, b: 29, y0: 0, y1: 4.65 } },
  // ground: emergency bay, corridor, lobby
  { key: 'office1', name: 'EMERGENCY', f: 1, x0: 1, z0: 1, x1: 20, z1: 23, h: H, floor: 'vinylBlue', wall: 'hospER', ceil: 'dropCeiling' },
  { key: 'corr1', name: 'CORRIDOR', f: 1, x0: 21, z0: 6, x1: 29, z1: 10, h: H, floor: 'vinylGray', wall: 'hospCorr', ceil: 'dropCeiling' },
  { key: 'hall1', name: 'LOBBY', f: 1, x0: 29, z0: 1, x1: 39, z1: 12, h: H, floor: 'vinylSand', wall: 'hospLobby', ceil: 'dropCeiling' },
  { key: 'arcade1', name: 'ARCADE', f: 1, x0: 29, z0: 12, x1: 31, z1: 23, h: H, floor: 'vinylSand', wall: 'hospLobby', ceil: 'dropCeiling' },
  { key: 'atrium', name: 'ATRIUM', f: 1, x0: 31, z0: 12, x1: 39, z1: 23, h: TALL, floor: 'vinylOR', wall: 'hospTileGreen' },
  { key: 'stairUp', name: 'STAIR', f: 1, x0: 21, z0: 13, x1: 29, z1: 16, h: TALL, floor: 'vinylGray', wall: 'hospCorr', ramp: { axis: 'x', a: 29, b: 21, y0: 0, y1: 4.65 } },
  // upper: ward
  { key: 'ward2', name: 'WARD', f: 2, x0: 1, z0: 1, x1: 21, z1: 23, h: H, floor: 'vinylGreen', wall: 'hospWard', ceil: 'dropCeiling' },
  { key: 'bridge2', name: 'BRIDGE', f: 2, x0: 21, z0: 18, x1: 29, z1: 21, h: H, floor: 'vinylGray', wall: 'hospCorr', ceil: 'dropCeiling' },
  { key: 'gallery2', name: 'GALLERY', f: 2, x0: 29, z0: 12, x1: 31, z1: 23, h: H, floor: 'vinylSand', wall: 'hospLobby', ceil: 'dropCeiling' },
];
const DOORS = [[20, 7, 20, 8, 1], [3, 17, 4, 17, 2], [17, 17, 18, 17, 2]];
const WINDOWS = [[20, 6, 20, 6, 1], [12, 19, 12, 20, 2]];
// ward south: the MRI suite (scanner room west, control room east, wired-glass window between)
const INNER = [[1, 17, 20, 17, 2], [12, 18, 12, 22, 2]];

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function dress(kit, lights) {
  const M = kit.M, K = new HospitalKit(kit), FY = [F0, F1, F2];
  const ceil = (f) => FY[f] + H;
  // lights: troffers on a 3 m grid in the drop-ceiling rooms; tall rooms get pendants
  for (const zn of ZONES) {
    const top = FY[zn.f] + zn.h;
    if (zn.ceil) {
      for (let x = zn.x0 + 1.5; x < zn.x1 - 0.5; x += 3) for (let z = zn.z0 + 1.5; z < zn.z1 - 0.5; z += 3) {
        if (kit.level.cell(Math.floor(x), Math.floor(z), zn.f) !== 1) continue;   // inside a partition
        const i = Math.round(x * 3 + z);
        K.troffer(lights, x, top, z, 0, { flicker: i % 11 === 0 ? 1 : 0, off: i % 13 === 0 });
      }
    } else if (zn.ramp) {
      // stairs: a wall fitting over each end of the flight
      for (const u of [zn.ramp.a, zn.ramp.b]) { const p = zn.ramp.axis === 'x' ? V(u, 0, (zn.z0 + zn.z1) / 2) : V((zn.x0 + zn.x1) / 2, 0, u); lights.add('fluoro', V(p.x, top - 0.3, p.z), { intensity: 45 }); }
    } else for (let x = zn.x0 + 2; x < zn.x1 - 1; x += 4) for (let z = zn.z0 + 2; z < zn.z1 - 1; z += 4) lights.add('fluoro', V(x, top - 0.12, z), {});
  }
  // ---- morgue (basement)
  K.morgueCabinet(10.5, F0, 3.4, 0, 3, 3, { open: [[1, 0]] });
  K.morgueCabinet(16.6, F0, 3.4, 0, 3, 3, { open: [[2, 1]], empty: true });
  K.autopsyTable(11, F0, 8.5, Math.PI / 2, { body: true });
  K.autopsyTable(16, F0, 8.5, Math.PI / 2, { blood: true });
  K.gurney(4, F0, 9, 0.3, { bag: true, railsDown: true });
  K.gurney(6.5, F0, 6, 1.2, { tipped: true });
  K.hangingTile(14.3, ceil(0), 6.3, 0.2);
  K.missingTile(5.3, ceil(0), 11.1);
  // ---- emergency (ground)
  K.nurseStation(9, F1, 11.5, 0, 3.6);
  K.crashCart(14.5, F1, 9, -0.4, { open: 2 });
  K.gurney(4, F1, 4, 0.1, { sheet: true });
  K.gurney(16.5, F1, 4.5, -0.25);
  K.wheelchair(13, F1, 14.5, 2.4);
  K.wheelchair(6, F1, 15.5, 0.8, { tipped: true });
  K.waitingSeats(9, F1, 21.4, Math.PI, 5, { missing: [3] });
  K.ivPole(12, F1, 4);
  for (const [x, open] of [[2.5, 0.15], [7.5, 0.6], [12.5, 0]]) K.curtain([x, 1.05], [x, 6.5], F1, ceil(1), { open, mat: M.curtain.green });
  K.curtain([2.5, 6.5], [7.5, 6.5], F1, ceil(1), { open: 0.5, mat: M.curtain.green });
  K.hangSign(9, F1 + 2.55, 17.5, 0, 'EMERGENCY  ›  TRIAGE', ceil(1));
  K.floorLine([[19.4, 7.5], [9, 7.5], [9, 9.6]], F1, 'blue');
  K.floorLine([[19.4, 7.75], [5, 7.75], [5, 3]], F1, 'red', 0.08);
  K.bumperRail([1.05, 14], [1.05, 22.9], F1, [1, 0]);
  K.hangingTile(4.3, ceil(1), 18.3, 1.1, { dir: -1 });
  // ---- corridor and lobby
  K.bumperRail([21, 6.03], [28.95, 6.03], F1, [0, 1]);
  K.bumperRail([21, 9.97], [28.95, 9.97], F1, [0, -1]);
  K.wallSign(28.99, F1 + 1.7, 8, -Math.PI / 2, 'LOBBY · STAIRS ›', { w: 0.9 });
  K.vending(37.5, F1, 2.0, 0, { lit: true, lights });
  K.vending(36.4, F1, 2.0, 0, { broken: true, body: M.painted.blue });
  K.waitingSeats(34, F1, 8.5, 0, 4);
  K.waitingSeats(34, F1, 10.2, Math.PI, 4, { mat: M.padGreen });
  K.hangSign(34, F1 + 2.55, 6, Math.PI / 2, 'WARDS 2F  ·  MORGUE B1', ceil(1), { w: 1.8 });
  // ---- theatre corner in the atrium
  K.orTable(35, F1, 17.5, 0);
  K.orLamp(35, F1 + TALL - 3.5, 17.5, 0.3);
  K.crashCart(37.4, F1, 15, Math.PI / 2);
  K.ivPole(33.3, F1, 16.2);
  // ---- stairs
  for (const zn of ZONES) if (zn.ramp) K.stairDress(zn);
  // ---- ward (upper)
  for (const [i, x] of [[0, 2.9], [1, 6.9], [2, 10.9], [3, 14.9]]) {
    K.bed(x, F2, 2.25, 0, { sheet: i === 1 ? 'messy' : i === 3 ? 'stripped' : 'made', body: i === 2, blood: i === 1, rails: i === 0 ? 'up' : 'half', seed: i * 7 + 3 });
    if (i < 3) K.curtain([x + 2, 1.05], [x + 2, 4.9], F2, ceil(2), { open: [0.1, 0.55, 0][i], mat: M.curtain.blue });
  }
  K.curtain([4.9, 4.9], [8.9, 4.9], F2, ceil(2), { open: 0.7, mat: M.curtain.blue });
  // MRI suite
  K.mri(4.0, F2, 20.5, Math.PI / 2, { ceilY: ceil(2) });
  K.windowPane(12, 19, 12, 20, F2);
  K.controlDesk(13.6, F2, 19.9, -Math.PI / 2, 2.2, { deadOne: 1 });
  K.wallSign(6.3, F2 + 1.6, 16.99, Math.PI, 'MAGNET ALWAYS ON', { w: 1.0, bg: '#c9a01e', fg: '#1a1a1a' });
  K.wallSign(2.2, F2 + 1.75, 16.99, Math.PI, 'MRI 2', { w: 0.5 });
  K.wallSign(16.2, F2 + 1.75, 16.99, Math.PI, 'MRI CONTROL', { w: 0.8 });
  K.wheelchair(9, F2, 12, 1.1);
  K.ivPole(12.5, F2, 8);
  K.officeChair(15, F2, 15, 2.2, true);
  K.hangingTile(10.3, ceil(2), 10.3, 0.4);
  K.missingTile(16.3, ceil(2), 7.3);
  K.bumperRail([1.05, 6], [1.05, 22.9], F2, [1, 0]);
  // gallery over the atrium
  K.railing([31.0, 12.05], [31.0, 22.95], F2, { glass: true });
  // a few crates to read the floors
  for (const [x, z, f] of [[33, 4, 1], [25, 19.5, 2]]) kit.box(x, FY[f], z, 1.1, 0.9, 1.1, M.painted.gray);
}

export default {
  id: 'floortest',
  name: 'FLOOR TEST',
  subtitle: 'ENGINE TEST — STACKED FLOORS',
  W: 40, D: 24,
  floorY: [F0, F1, F2],
  set: 'hospital',
  zones: ZONES, doors: DOORS, windows: WINDOWS, innerWalls: INNER,
  spawns: [[3.5, 3.5, 0], [10.5, 11.5, 0], [3.5, 21.5, 2], [15.5, 8.5, 2], [37.5, 21.5, 1], [3.5, 21.5, 1]],
  playerStart: [35.5, 0, 5.5],
  corpses: [[6.5, 8.5, 'walker', 0], [9.5, 6.5, 'walker', 1], [12.6, 6.2, 'walker', 2], [16.5, 12.5, 'crawler', 2]],
  dress,
};
