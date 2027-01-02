// Pier 9: the container harbor (campaign chapter 4, "Saltwater"). One storey with relief (level.js):
// container tops are ground at their own height, so the way over the stacks is simply part of the map.
//
// x = east, z = south, 1 cell = 1 m. The route:
//   NW  x 4-40   z 4-20    the rail terminal: the wrecked train below, a stair up into the rain
//   N   x 40-72  z 4-34    the army checkpoint at the harbor gate
//   W   x 4-40   z 20-44   rail siding with flat wagons (a way round the checkpoint)
//   mid x 40-112 z 34-71   the container yard: rows A to D. Row B is shut at ground level: up the army's
//                          ramp, over the tops, down the stair into the central avenue
//   W   x 4-34   z 48-72   substation          E  x 124-146 z 32-56  workshop (crane key)
//   SE  x 106-128 z 70-82  harbor office (upstairs)
//   S   x 4-130  z 71-100  the apron with the gantry crane; crane control on top of row D
//   sea z 100+             the pier (x 96-106), the west mole with the storm chain's winch (x 14-22)
import { dressPier9 } from './dress.js';

export const C = 2.6;          // a container's height: the unit everything here is stacked in
export const OFFICE = 3.0, TRACK = -3.1;
export const SEA = { z: 100, y: -1.5 };

const zones = [], blocks = [], doors = [], windows = [], innerWalls = [], ground = [];
// open-sky ground; zones listed later win where they overlap
const Z = (key, name, x0, z0, x1, z1, o = {}) => zones.push({ key, name, x0, z0, x1, z1, h: 40, sky: true, floor: 'asphalt', wall: 'corridor', ...o });
const R = (key, name, x0, z0, x1, z1, h, o = {}) => zones.push({ key, name, x0, z0, x1, z1, h, floor: 'shopFloor', wall: 'metroPlant', ...o });
const G = (x0, z0, x1, z1, mat) => ground.push([x0, z0, x1, z1, mat]);
/** containers stacked `n` high, seen and shot but not walked on. Listed for dress.js, which draws them */
export const STACKS = [], TOPS = [];
const stack = (x0, z0, x1, z1, n, o = {}) => { blocks.push({ x0, z0, x1, z1, h: n * C, bare: true, kind: 'metal' }); STACKS.push({ x0, z0, x1, z1, n, ...o }); };
/** containers you can stand on, `n` high: ground at n * C */
const top = (key, x0, z0, x1, z1, n = 1, o = {}) => { Z(key, 'CONTAINER YARD', x0, z0, x1, z1, { lift: n * C, bare: true, kind: 'metal', floor: 'floorDiamond', ...o }); if (!o.plain) TOPS.push({ x0, z0, x1, z1, n, ...o }); };
const house = (x0, z0, x1, z1, h, wall, o = {}) => blocks.push({ x0, z0, x1, z1, h, wall, roof: 'roofTar', ...o });

// ------------------------------------------------------------------ ground
Z('yard', 'CONTAINER YARD', 4, 4, 146, 100);
Z('checkpoint', 'HARBOR GATE', 40, 4, 72, 31);
Z('siding', 'RAIL SIDING', 4, 20, 40, 44);
Z('avenue', 'CENTRAL AVENUE', 34, 48, 124, 57);
Z('west', 'WEST YARD', 4, 45, 42, 78);
Z('court', 'EAST COURT', 102, 48, 130, 70);
Z('apron', 'PIER 9 APRON', 4, 78, 130, 100, { floor: 'slab' });
Z('pier', 'PIER 9', 96, 100, 106, 132, { floor: 'slab' });
Z('pierhead', 'PIER HEAD', 90, 126, 112, 136, { floor: 'slab' });
Z('mole', 'WEST MOLE', 14, 100, 22, 128, { floor: 'slab' });
Z('molehead', 'STORM CHAIN WINCH', 10, 124, 26, 134, { floor: 'slab' });

// ------------------------------------------------------------------ the harbor bed: bodies stop at the quay, shots go out over the water
for (const [x0, z0, x1, z1] of [[0, 100, 150, 140]]) blocks.push({ x0, z0, x1, z1, h: -6, sea: true });

// ------------------------------------------------------------------ rail terminal (under an embankment hall)
house(4, 4, 40, 20, 6.2, 'brickDark', { key: 'terminal' });
R('platform', 'PIER 9 TERMINAL', 5, 6, 32, 19, 1.6, { lift: TRACK, wall: 'metroTile', floor: 'floorConcrete' });
R('tstair', 'PIER 9 TERMINAL', 32, 10, 39, 15, 3.2, { wall: 'metroTile', ramp: { axis: 'x', a: 32, b: 38, y0: TRACK, y1: 0 } });
doors.push([39, 11, 39, 13]);

// ------------------------------------------------------------------ harbor gate
house(72, 4, 146, 31, 9.5, 'sidingSlate');                 // the long shed along the north side
house(40, 4, 50, 9, 3.4, 'concrete'); house(60, 4, 72, 9, 3.4, 'concrete');   // flood wall either side of the road
house(66, 12, 71, 18, 3.0, 'sidingTan');                   // gatehouse
house(40, 31, 53, 33, 3.4, 'concrete'); house(61, 31, 72, 33, 3.4, 'concrete');   // inner wall; the gate at x 53-61

// ------------------------------------------------------------------ rail siding: flat wagons stand 1.1 m high
for (const [x0, x1] of [[5, 17], [19, 31]]) Z('wagon', 'RAIL SIDING', x0, 26, x1, 29, { lift: 1.1, bare: true, kind: 'metal', floor: 'floorDiamond' });
Z('wagon', 'RAIL SIDING', 12, 35, 24, 38, { lift: 1.1, bare: true, kind: 'metal', floor: 'floorDiamond' });
stack(5, 26, 11, 29, 1.423, { on: 1.1 });                   // one wagon still carries its box
house(4, 44, 42, 45, 3.4, 'concrete');

// ------------------------------------------------------------------ the yard. Row A
stack(42, 35, 54, 40, 2);
top('rowA', 58, 35, 70, 40);
stack(74, 35, 86, 40, 2);
stack(90, 35, 102, 40, 3);
// the army's ramp up in the lane between A and B
top('rampTop', 74, 41, 77, 44, 1);
Z('ramp', 'CONTAINER YARD', 77, 41, 84, 44, { bare: true, kind: 'metal', floor: 'floorDiamond', ramp: { axis: 'x', a: 84, b: 77, y0: 0, y1: C, smooth: true } });
// row B: shut from wall to wall
house(40, 45, 42, 49, 3.4, 'concrete'); stack(42, 44, 54, 49, 2);
top('fallenB1', 54, 44, 58, 49, 1, { wreck: 1 });
top('rowB', 58, 44, 70, 49);
top('bridge', 70, 44, 74, 49, 1, { wreck: 2 });
top('rowB', 74, 44, 86, 49);
stack(86, 44, 90, 49, 1.62, { wreck: 3 });
stack(90, 44, 102, 49, 3);
stack(102, 31, 124, 49, 3, { along: 'z' });
// the stair down into the avenue
Z('stairB', 'CONTAINER YARD', 62, 49, 64, 54, { bare: true, kind: 'metal', floor: 'floorDiamond', ramp: { axis: 'z', a: 54, b: 49, y0: 0, y1: C } });
// row C
top('rowC', 42, 58, 54, 63);
stack(58, 58, 70, 63, 2);
top('rowC', 74, 58, 86, 63);
stack(90, 58, 102, 63, 2);
// row D: the crane's control stand on top, reached by stairs from the east or over the low stacks from the west
stack(42, 67, 54, 72, 3);
top('rowD', 58, 67, 70, 72);
top('fallenD', 70, 67, 74, 72, 1, { wreck: 1 });
top('control', 74, 67, 86, 72, 2, { name2: 'CRANE CONTROL' });
top('landing', 86, 69, 89, 72);
Z('stairD1', 'CRANE CONTROL', 89, 70, 94, 72, { bare: true, kind: 'metal', floor: 'floorDiamond', ramp: { axis: 'x', a: 94, b: 89, y0: 0, y1: C } });
Z('stairD2', 'CRANE CONTROL', 81, 72, 86, 74, { bare: true, kind: 'metal', floor: 'floorDiamond', ramp: { axis: 'x', a: 86, b: 81, y0: C, y1: 2 * C } });
top('landing2', 86, 72, 89, 74);
top('control', 78, 72, 81, 74, 2, { plain: 1, name2: 'CRANE CONTROL' });   // the head of the upper stair, on the crane's switchgear housing
stack(96, 67, 106, 72, 2);

// ------------------------------------------------------------------ west yard: substation
house(8, 48, 20, 56, 4.2, 'block', { key: 'switch' });
R('switchroom', 'SUBSTATION', 9, 49, 19, 55, 3.4, { wall: 'metroPlant' });
doors.push([19, 51, 19, 52], [12, 55, 13, 55]);
house(4, 73, 10, 98, 6.5, 'sidingSlate');                  // pump house
stack(26, 76, 38, 81, 2);

// ------------------------------------------------------------------ east: workshop
house(124, 31, 146, 57, 8.5, 'sidingGray', { key: 'workshop' });
R('workshop', 'CRANE WORKSHOP', 125, 32, 145, 56, 7.4, {});
doors.push([124, 50, 124, 54], [134, 56, 136, 56]);
house(130, 62, 146, 100, 9, 'sidingSlate');                // cold store
// harbor office: a garage below, the office on top of it, an outside stair
house(114, 70, 130, 83, 7.0, 'sidingCream', { key: 'office' });
R('office', 'HARBOR OFFICE', 115, 71, 129, 82, OFFICE + 2.9, { lift: OFFICE, floor: 'floorTile', wall: 'harborOffice' });
Z('officeStair', 'HARBOR OFFICE', 106, 75, 112, 77, { bare: true, kind: 'metal', floor: 'floorDiamond', ramp: { axis: 'x', a: 106, b: 112, y0: 0, y1: OFFICE } });
Z('officeLanding', 'HARBOR OFFICE', 112, 75, 114, 77, { lift: OFFICE, bare: true, kind: 'metal', floor: 'floorDiamond' });
doors.push([114, 75, 114, 76]);
windows.push([118, 82, 120, 82], [123, 82, 125, 82], [114, 79, 114, 80], [114, 72, 114, 73], [118, 70, 120, 70]);

// ------------------------------------------------------------------ apron: single boxes as cover, the last stacks
stack(46, 78, 52, 81, 1); stack(112, 88, 118, 91, 1); stack(118, 86, 124, 91, 2);
top('single', 62, 86, 68, 89); top('single', 88, 84, 94, 87);
house(14, 116, 18, 122, 3.2, 'concrete');                  // winch house on the mole

G(4, 20, 40, 44, 'ballast'); G(5, 97, 130, 100, 'slab');

// where the infected come from: [x, z]
const SPAWNS = [
  [53, 6], [57, 6], [55, 11], [6, 23], [6, 32], [6, 41], [34, 42], [28, 40],                    // the road, the siding
  [41.5, 34], [56, 42], [72, 34], [88, 42], [88, 33.5], [100.5, 42], [64, 37], [56, 37], [72, 42],      // north rows
  [36, 46.5], [40, 55], [6, 47], [22, 46.5], [6, 70], [24, 71], [36, 73], [12, 71],                    // west
  [56, 60], [72, 59], [88, 61], [104, 64], [112, 50], [122, 50], [108, 60], [122, 65], [127, 59],       // avenue and court
  [56, 69], [48, 65], [64, 65], [78, 65], [94, 65], [64, 69], [48, 60], [80, 60],                       // south rows
  [14, 80], [13, 96], [30, 86], [40, 75], [58, 76], [70, 76], [110, 73], [128, 86], [126, 97], [115, 94], [44, 97],   // apron
  [18, 104], [18, 124],                                                                                  // mole
  [133, 40], [136, 34], [128, 54], [6.5, 13], [30, 7],                                                   // indoors
];

export default {
  id: 'pier9',
  name: 'PIER 9',
  subtitle: 'CONTAINER YARD — 11:20',
  W: 150, D: 140,
  chunk: 24,
  outdoor: true, relief: true, port: true,
  models: ['portbox', 'portset', 'metrocar', 'metroset', 'tug'],
  climb: C + 0.1, drop: 2 * C + 0.1,
  zones, doors, windows, innerWalls, blocks, ground,
  borderH: 3.4, borderWall: 'concrete', borderTop: 'foundation', quayWall: 'quay',
  rain: 1, sea: SEA, storm: { every: [16, 42] }, circuits: ['harbor'], viewFar: 420,
  ambience: [['fire', 44.5, 1.6, 28.4, 0.65, 3.5], ['hum', 14, 3, 52, 0.08, 2], ['hum', 18, 2, 65, 0.07, 3], ['machine', 142, 1.2, 33, 0.3, 3], ['hum', 135, 6, 44, 0.08, 3], ['drips', 20, TRACK + 1, 12, 0.5, 3], ['drips', 126, 1, 40, 0.35, 3]],
  atmosphere: {
    sky: { cover: 0.16, stars: 0, moonR: 0.0001, moonColor: [0, 0, 0], zenith: [0.3, 0.335, 0.365], horizon: [0.46, 0.5, 0.53], glow: [0, 0, 0], cloudLit: [0.36, 0.395, 0.425] },
    moonColor: 0xc8d4e0, moonIntensity: 0.34, moonVol: 0.1,
    fog: { density: 0.02, color: [0.05, 0.056, 0.062], far: 0.0085 },
    exposure: { key: 0.21, maxE: 4.2 },
  },
  spawns: SPAWNS,
  playerStart: [30.5, TRACK, 12.5],
  waveTypes: [['drowned', 1, 0.45, 0.04, 0.35, 'SOMETHING IN THE WATER']],
  survivalStart: { pos: [57, 0, 27], yaw: Math.PI },
  menuStage: { at: [103, 126], yaw: 0.1, type: 'drowned', maxE: 4, key: 0.1, cam: [2.7, 0.5, 1.0], tilt: 1.6, rimH: 4.9 },   // out on the pier, under the crane
  corpses: [[50, 20, 'walker'], [59, 28, 'runner'], [56, 41.5, 'walker'], [80, 53, 'walker'], [46, 52, 'walker'], [66, 76, 'runner'], [100, 92, 'walker'], [14, 64, 'walker'], [118, 60, 'walker'], [101, 118, 'walker']],
  dress: dressPier9,
};
