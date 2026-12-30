// The firing range: a developer map (dev server only, see maps/index.js; ?map=range or the title screen's FIRING RANGE).
// An armory with every gun on the wall, a 50 m lane with dummies, a board for shot patterns, and a pen for live infected.
// What happens in it (dummies, console, spawning) is range.js; this is the building.
import * as THREE from 'three';
import { Range } from './range.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ZONES = [
  { key: 'armory', name: 'ARMORY', x0: 1, z0: 1, x1: 13, z1: 21, h: 3.6, floor: 'floorConcrete', wall: 'office' },
  { key: 'lane', name: 'FIRING RANGE', x0: 14, z0: 1, x1: 70, z1: 21, h: 5.2, floor: 'floorConcrete', wall: 'storage' },
  { key: 'pen', name: 'HOLDING PEN', x0: 14, z0: 22, x1: 46, z1: 39, h: 5.2, floor: 'floorConcrete', wall: 'vault' },
];
/** where things stand; range.js reads these too */
export const LINE = 18.4;   // the firing line, x: distances count from here
export const DUMMIES = [[5, 4], [10, 7.5], [25, 11], [45, 14.5]];   // metres, z
/** a bright, clear picture: this is a place to look at things (range.js goes back to the game's own when the lights are off) */
export const GRADE = { key: 0.17, maxE: 3.2, density: 0.006, grain: 0.05 };
export const RACK = { x: 1.0, z0: 1.9, step: 1.82, rows: [1.92, 1.22], n: 10 };   // the gun wall

function dress(kit, lights) {
  const M = kit.M;
  const tube = (x, y, z, rot = 0) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    kit.box(x, y, z, 1.35, 0.09, 0.32, M.painted.white, { rot, col: false });
    for (const o of [-0.07, 0.07]) kit.tube(V(x - 0.62 * c + o * s, y - 0.025, z + 0.62 * s + o * c), V(x + 0.62 * c + o * s, y - 0.025, z - 0.62 * s + o * c), 0.022, lights.lampMat(x, z, 'fluoro', 'lampWhite', false), { seg: 8, cast: false });
    lights.add('fluoro', V(x, y - 0.12, z), { intensity: 150, range: 16 });
  };
  // ---- light: even and plain, so guns look the same every time
  for (const z of [4, 8.5, 13, 17.5]) { tube(3.6, 3.45, z, Math.PI / 2); tube(9.6, 3.45, z, Math.PI / 2); }
  for (let x = 17; x < 70; x += 6.5) for (const z of [5, 11, 17]) tube(x, 4.6, z);
  for (let x = 18; x < 46; x += 7) for (const z of [26.5, 34.5]) tube(x, 4.6, z);
  // ---- armory: a pegboard along the west wall (the guns come from range.js), two work benches, lockers
  const rl = RACK.step * RACK.n + 0.1;
  kit.box(RACK.x + 0.04, 0.86, RACK.z0 + rl / 2 - RACK.step / 2, 0.06, 1.62, rl, M.mattress, { kind: 'wood' });
  for (const y of [0.84, 1.62, 2.48]) kit.box(RACK.x + 0.07, y, RACK.z0 + rl / 2 - RACK.step / 2, 0.09, 0.05, rl, M.steel, { col: false });
  for (const z of [6, 14]) {
    kit.box(7, 0.82, z, 1.1, 0.07, 3.6, M.steel, { kind: 'metal' }); kit.box(7, 0.2, z, 0.95, 0.04, 3.4, M.darkSteel, { col: false });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box(7 + a * 0.48, 0, z + b * 1.7, 0.06, 0.82, 0.06, M.darkSteel, { col: false });
    kit.level.addBox(V(6.45, 0, z - 1.8), V(7.55, 0.84, z + 1.8), { kind: 'metal' });
  }
  for (const [z, c] of [[4.8, 'green'], [5.5, 'green'], [6.9, 'gray'], [13, 'green'], [14.4, 'gray'], [15.2, 'gray']]) { kit.box(6.95, 0.89, z, 0.34, 0.2, 0.5, M.painted[c], { rot: 0.1, col: false }); kit.box(6.95, 1.09, z, 0.36, 0.02, 0.52, M.darkSteel, { rot: 0.1, col: false }); }
  kit.locker(9.2, 20.55, Math.PI, 6, 'teal'); kit.locker(4.6, 20.55, Math.PI, 5, 'teal');
  kit.sign(1.05, 2.86, 10.2, Math.PI / 2, 'ARMORY  ·  TAKE WHAT YOU NEED', { pw: 3.4, ph: 0.4, w: 1360, h: 160 });
  // ---- the firing line: counters with ways through between them, dividers, a rubber mat to stand on
  for (const z of [4, 9, 13, 17.6]) {
    kit.box(LINE + 0.35, 0, z, 0.62, 0.98, 2.6, M.painted.gray, { kind: 'metal' }); kit.box(LINE + 0.32, 0.98, z, 0.78, 0.06, 2.72, M.rubber, { col: false });
    kit.box(LINE + 0.25, 1.04, z + 1.36, 0.9, 1.0, 0.05, M.darkSteel, { kind: 'metal' });
  }
  kit.box(LINE - 1.05, 0, 11, 1.5, 0.016, 19.2, M.rubber, { col: false, cast: false });
  // ---- distances: a line across the floor and a number on both walls
  for (const d of [5, 10, 15, 20, 25, 30, 35, 40, 45]) {
    const x = LINE + d, big = d % 10 === 0 || d === 5 || d === 25 || d === 45;
    kit.box(x, 0, 11, big ? 0.09 : 0.05, 0.008, 19.6, big ? M.painted.yellow : M.painted.white, { col: false, cast: false });
    if (big) { kit.sign(x, 2.3, 1.02, 0, `${d} M`, { pw: 1.3, ph: 0.6, w: 512, h: 236, size: 170 }); kit.sign(x, 2.3, 20.98, Math.PI, `${d} M`, { pw: 1.3, ph: 0.6, w: 512, h: 236, size: 170 }); }
  }
  // ---- backstop: stacked bags in front of steel plates that lean back
  for (let z = 2.2; z < 21; z += 2.05) kit.box(69, 0, z, 0.1, 4.2, 2.0, M.darkSteel, { rot: { x: 0, y: 0, z: 0.16 }, col: false });
  kit.level.addBox(V(68.75, 0, 1), V(70, 4.6, 21), { kind: 'metal' });
  kit.sandbags(67.6, 11, 19, Math.PI / 2, 6); kit.sandbags(67.0, 11, 19, Math.PI / 2, 3);
  // ---- pattern boards at 10 and 25 m: bare plywood, painted white where the shots go
  for (const [d, z] of [[10, 17.6], [25, 18.2]]) {
    const x = LINE + d;
    kit.box(x + 0.03, 0.35, z, 0.05, 2.1, 2.1, M.wood, { kind: 'wood' }); kit.box(x, 0.45, z, 0.02, 1.9, 1.9, M.plasticWhite, { kind: 'wood' });
    for (const s of [-1, 1]) { kit.box(x + 0.09, 0, z + s * 0.85, 0.07, 2.5, 0.07, M.darkSteel, { col: false }); kit.box(x + 0.1, 0, z + s * 0.85, 0.9, 0.05, 0.09, M.darkSteel, { col: false }); }
    kit.box(x - 0.012, 1.39, z, 0.004, 0.02, 0.26, M.painted.red, { col: false, cast: false }); kit.box(x - 0.012, 1.27, z, 0.004, 0.26, 0.02, M.painted.red, { col: false, cast: false });
  }
  // ---- the pen: cover to fight around, room to run
  kit.sign(16.5, 3.0, 20.98, Math.PI, 'HOLDING PEN', { pw: 2.4, ph: 0.45, w: 854, h: 160 });
  kit.crate(22, 28, 1.1, 0.2); kit.crate(23.1, 28.4, 0.9, -0.1); kit.crate(22.4, 28.1, 0.8, 0.5, 1.05);
  kit.crate(36, 33.5, 1.2, 0.1); kit.boxStack(30, 36.8, 0.05); kit.drum(29, 26, M.painted.blue); kit.drum(29.7, 26.3, M.painted.red); kit.drum(40.5, 27.2, M.painted.yellow);
  kit.sandbags(33, 29.5, 4, 0, 4); kit.pallet(41, 35.5, 0.3);
}

export default {
  id: 'range', name: 'FIRING RANGE', subtitle: 'DEVELOPER MAP — B OPENS THE CONSOLE',
  W: 72, D: 41,
  zones: ZONES,
  doors: [[13, 4, 13, 6], [13, 14, 13, 16], [15, 21, 18, 21]],
  windows: [[26, 21, 30, 21], [34, 21, 38, 21]],
  innerWalls: [],
  spawns: [[43.5, 24.5], [43.5, 30.5], [43.5, 36.5], [36.5, 24.5], [36.5, 37.5], [27.5, 33.5], [20.5, 36.5]],
  playerStart: [9.6, 0, 9.5], survivalStart: { pos: [9.6, 0, 9.8], yaw: Math.PI / 2 },
  corpses: [], clean: true, grade: GRADE,
  menuStage: { at: [30.5, 31.5], yaw: Math.PI / 2, type: 'walker' },
  dress, Range,
};
