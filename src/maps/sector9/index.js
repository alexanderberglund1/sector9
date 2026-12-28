// Sector 9 research facility: the survival map and campaign chapter 0.
import { dressLevel } from './dress.js';

// x0,z0 inclusive ; x1,z1 exclusive
const ZONES = [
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

const SPAWNS = [
  [3.5, 2.5], [14.5, 2.5], [26.5, 2.5], [3.5, 23.5],
  [56.5, 3.5], [45.5, 23.5], [31.5, 2.5],
  [69.5, 3.5], [69.5, 23.5],
  [2.5, 53.5], [15.5, 53.5], [2.5, 31.5],
  [29.5, 53.5], [19.5, 53.5],
  [55.5, 53.5], [33.5, 53.5], [55.5, 31.5],
  [69.5, 53.5], [69.5, 31.5],
  [2.5, 27.5], [69.5, 27.5],
];

// environmental corpses [x, z, type]
const CORPSES = [[7.5, 18.5, 'walker'], [21.5, 6.5, 'walker'], [37, 12.5, 'walker'], [52.5, 20.5, 'walker'], [10.5, 27.8, 'walker'], [40.5, 28.2, 'walker'],
  [22.5, 33.5, 'walker'], [36.5, 47.5, 'walker'], [63.5, 40.5, 'walker'], [8.5, 46.5, 'crawler'], [25.5, 49.5, 'walker'], [50.5, 35.5, 'walker']];

export default {
  id: 'sector9',
  name: 'SECTOR 9',
  subtitle: 'CONTAINMENT FAILURE — SURVIVE',
  W: 72, D: 56,
  zones: ZONES, doors: DOORS, windows: WINDOWS, innerWalls: INNER_WALLS,
  spawns: SPAWNS,
  playerStart: [24.5, 0, 27.5],
  corpses: CORPSES,
  dress: dressLevel,
};
