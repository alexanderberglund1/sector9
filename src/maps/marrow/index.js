// Marrow Creek: the township outside the Halvard complex (campaign chapter 1, "Quarantine Line").
// PHASE 1 TESTBED: one block of Main Street used to bring up the outdoor tech (sky, moon, fog,
// street lights, asphalt / sidewalk / brick / siding / lawn materials, outdoor GI). The real
// graybox layout replaces this in phase 2.
import { dressMarrow } from './dress.js';

// x0,z0 inclusive ; x1,z1 exclusive. Open-sky zones have no ceiling; h is only the ray ceiling.
const ZONES = [
  { key: 'main', name: 'MAIN STREET', x0: 1, z0: 1, x1: 63, z1: 47, h: 40, sky: true, floor: 'asphalt', wall: 'corridor' },
];

// building blocks: solid footprints with a facade and a roof (x1/z1 exclusive)
const BLOCKS = [
  // north side of Main St
  { x0: 3, z0: 2, x1: 19, z1: 14, h: 7.4, wall: 'brick', roof: 'roofTar' },           // Hollis Hardware
  { x0: 24, z0: 4, x1: 33, z1: 13, h: 5.6, wall: 'sidingBlue', roof: 'roofTar' },
  { x0: 38, z0: 2, x1: 54, z1: 14, h: 9.6, wall: 'brickDark', roof: 'roofTar' },     // Grange hall
  { x0: 56, z0: 6, x1: 62, z1: 13, h: 4.8, wall: 'sidingYellow', roof: 'roofTar' },
  // south side
  { x0: 6, z0: 34, x1: 16, z1: 43, h: 5.4, wall: 'sidingWhite', roof: 'roofTar' },
  { x0: 22, z0: 35, x1: 28, z1: 41, h: 3.4, wall: 'block', roof: 'roofTar' },          // garage
  { x0: 34, z0: 33, x1: 50, z1: 45, h: 6.6, wall: 'brickPainted', roof: 'roofTar' },
  { x0: 54, z0: 34, x1: 61, z1: 42, h: 5.0, wall: 'sidingRed', roof: 'roofTar' },
];

// ground surfacing over the zone floor (later entries win)
const GROUND = [
  [19, 1, 38, 15, 'lawn'],
  [54, 1, 63, 15, 'lawn'],
  [1, 31, 33, 47, 'lawn'],
  [51, 31, 63, 47, 'lawn'],
  [20, 1, 23, 15, 'asphaltDry'],   // driveway
];

const SPAWNS = [[2.5, 22.5], [61.5, 22.5], [21.5, 3.5], [35.5, 45.5], [61.5, 45.5], [2.5, 45.5], [36, 2.5]];
const CORPSES = [[18.5, 21.5, 'walker'], [33.5, 25.2, 'walker'], [46.5, 16.2, 'walker']];

export default {
  id: 'marrow',
  name: 'MARROW CREEK',
  subtitle: 'QUARANTINE LINE — 03:40',
  W: 64, D: 48,
  outdoor: true,
  zones: ZONES, doors: [], windows: [], innerWalls: [],
  blocks: BLOCKS, ground: GROUND,
  borderH: 3.0, borderWall: 'brickDark', borderTop: 'roofTar',
  atmosphere: {
    sky: { cover: 0.52 },
    moonColor: 0x92aee6, moonIntensity: 0.42, moonVol: 0.25,
    fog: { density: 0.014, color: [0.0019, 0.0017, 0.0017] },
    exposure: { key: 0.06 },
  },
  spawns: SPAWNS,
  playerStart: [8.5, 0, 22.5],
  corpses: CORPSES,
  dress: dressMarrow,
};
