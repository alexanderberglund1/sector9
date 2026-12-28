// Engine test map for stacked floors (not in the menu; ?map=floortest). Three storeys 4.65 m
// apart: a basement under an office under a ward, a stair from the basement up into the ground
// hall, a second stair from the ground floor to the ward, and a double-height atrium overlooked
// by a railed gallery that a bridge joins to the ward.
import * as THREE from 'three';

const F0 = -4.65, F1 = 0, F2 = 4.65, H = 3.2, TALL = 4.65 + H;
const ZONES = [
  // basement
  { key: 'base0', name: 'BASEMENT', f: 0, x0: 1, z0: 1, x1: 21, z1: 13, h: H, floor: 'floorConcreteWet', wall: 'pump' },
  { key: 'stairDown', name: 'BASEMENT STAIR', f: 0, x0: 21, z0: 1, x1: 29, z1: 4, h: TALL, floor: 'floorConcrete', wall: 'corridor', ramp: { axis: 'x', a: 21, b: 29, y0: 0, y1: 4.65 } },
  // ground
  { key: 'office1', name: 'OFFICE', f: 1, x0: 1, z0: 1, x1: 20, z1: 23, h: H, floor: 'floorConcrete', wall: 'office' },
  { key: 'corr1', name: 'CORRIDOR', f: 1, x0: 21, z0: 6, x1: 29, z1: 10, h: H, floor: 'floorConcrete', wall: 'corridor' },
  { key: 'hall1', name: 'HALL', f: 1, x0: 29, z0: 1, x1: 39, z1: 12, h: H, floor: 'floorTile', wall: 'lab' },
  { key: 'arcade1', name: 'ARCADE', f: 1, x0: 29, z0: 12, x1: 31, z1: 23, h: H, floor: 'floorTile', wall: 'lab' },
  { key: 'atrium', name: 'ATRIUM', f: 1, x0: 31, z0: 12, x1: 39, z1: 23, h: TALL, floor: 'floorTile', wall: 'storage' },
  { key: 'stairUp', name: 'STAIR', f: 1, x0: 21, z0: 13, x1: 29, z1: 16, h: TALL, floor: 'floorConcrete', wall: 'corridor', ramp: { axis: 'x', a: 29, b: 21, y0: 0, y1: 4.65 } },
  // upper
  { key: 'ward2', name: 'WARD', f: 2, x0: 1, z0: 1, x1: 21, z1: 23, h: H, floor: 'floorTile', wall: 'locker' },
  { key: 'bridge2', name: 'BRIDGE', f: 2, x0: 21, z0: 18, x1: 29, z1: 21, h: H, floor: 'floorConcrete', wall: 'corridor' },
  { key: 'gallery2', name: 'GALLERY', f: 2, x0: 29, z0: 12, x1: 31, z1: 23, h: H, floor: 'floorTile', wall: 'storage' },
];
const DOORS = [[20, 7, 20, 8, 1]];
const WINDOWS = [[20, 6, 20, 6, 1]];

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function dress(kit, lights) {
  const M = kit.M;
  // gallery rail over the atrium, and the open sides of the stair tops
  kit.box(31.04, F2, 17.5, 0.08, 1.05, 11, M.darkSteel);
  const lamp = (x, y, z) => lights.add('fluoro', V(x, y - 0.12, z), {});
  for (const zn of ZONES) {
    const base = [F0, F1, F2][zn.f], y = base + zn.h;
    for (let x = zn.x0 + 3; x < zn.x1; x += 6) for (let z = zn.z0 + 2; z < zn.z1; z += 6) lamp(x, y, z + 0.5);
  }
  // a few crates per storey to read the floors (and test props on upper floors)
  for (const [x, z, f] of [[6, 6, 0], [12, 9, 0], [8, 15, 1], [33, 4, 1], [10, 10, 2], [25, 19.5, 2]]) kit.box(x, [F0, F1, F2][f], z, 1.1, 0.9, 1.1, M.painted.gray);
}

export default {
  id: 'floortest',
  name: 'FLOOR TEST',
  subtitle: 'ENGINE TEST — STACKED FLOORS',
  W: 40, D: 24,
  floorY: [F0, F1, F2],
  zones: ZONES, doors: DOORS, windows: WINDOWS, innerWalls: [],
  spawns: [[3.5, 3.5, 0], [10.5, 11.5, 0], [3.5, 21.5, 2], [15.5, 3.5, 2], [37.5, 21.5, 1], [3.5, 21.5, 1]],
  playerStart: [35.5, 0, 5.5],
  corpses: [],
  dress,
};
