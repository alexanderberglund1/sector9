// St. Aldric Hospital: Chapter 2, and a survival map of its own (?map=staldric)
// Four storeys, 4.65 m floor to floor (one GI probe row set per storey):
//   F0 basement: service tunnel, plant room (flooded in phase 4), morgue
//   F1 ground:   ambulance bay (start) → ER waiting / ER → ground corridor → admin, lobby + atrium, grand stair
//   F2 wards:    ward corridor (the long fight), wards A and B, records, OR suite, gallery over the atrium
//   F3 roof:     open sky: stair penthouse → plant yard, helipad, triage camp, atrium skylight (roof.js)
// The service core (x 1..13, z 15..21) is a switchback stair stacked basement → roof: down from the OR
// to the plant room, and the final climb from the morgue to the roof.
// Route: bay → ER → grand stair → wards → records → OR → service stair down → plant → morgue → service stair up → roof.
import { WardKit } from '../../world/wardprops.js';
import { dressInterior } from './interior.js';
import { dressRoof } from './roof.js';

const F0 = -4.65, F1 = 0, F2 = 4.65, F3 = 9.3, H = 3.2, TALL = 4.65 + H;
const FY = [F0, F1, F2, F3];

const hosp = (o) => ({ h: H, ceil: 'dropCeiling', ...o });
const roof = (o) => ({ f: 3, h: 30, sky: true, floor: 'roofTar', wall: 'hospFacade', ...o });
const ZONES = [
  // ---- F0 basement
  hosp({ key: 'coreB', name: 'SERVICE STAIR', f: 0, x0: 1, z0: 15, x1: 3, z1: 21, floor: 'floorConcrete', wall: 'hospPlant', ceil: undefined }),
  { key: 'flightB', name: 'SERVICE STAIR', f: 0, x0: 3, z0: 15, x1: 11, z1: 17, h: TALL, floor: 'floorConcrete', wall: 'hospPlant', ramp: { axis: 'x', a: 3, b: 11, y0: 0, y1: 4.65 } },
  hosp({ key: 'tunnel', name: 'SERVICE TUNNEL', f: 0, x0: 1, z0: 22, x1: 52, z1: 26, floor: 'floorConcrete', wall: 'hospPlant', ceil: undefined }),
  hosp({ key: 'plant', name: 'PLANT ROOM', f: 0, x0: 1, z0: 27, x1: 30, z1: 47, floor: 'floorConcreteWet', wall: 'hospPlant', ceil: undefined }),
  hosp({ key: 'morgue', name: 'MORGUE', f: 0, x0: 31, z0: 27, x1: 52, z1: 41, floor: 'vinylWet', wall: 'hospTile' }),
  // ---- F1 ground
  hosp({ key: 'bay', name: 'AMBULANCE BAY', f: 1, x0: 1, z0: 41, x1: 20, z1: 52, h: 4.2, floor: 'floorConcrete', wall: 'hospPlant', ceil: undefined }),
  hosp({ key: 'erWait', name: 'ER WAITING', f: 1, x0: 1, z0: 27, x1: 13, z1: 40, floor: 'vinylSand', wall: 'hospLobby' }),
  hosp({ key: 'er', name: 'EMERGENCY', f: 1, x0: 14, z0: 27, x1: 34, z1: 40, floor: 'vinylBlue', wall: 'hospER' }),
  hosp({ key: 'corrG', name: 'GROUND CORRIDOR', f: 1, x0: 1, z0: 22, x1: 57, z1: 26, floor: 'vinylGray', wall: 'hospCorr' }),
  hosp({ key: 'admin', name: 'ADMITTING', f: 1, x0: 14, z0: 13, x1: 34, z1: 21, floor: 'vinylGray', wall: 'hospOffice' }),
  hosp({ key: 'coreG', name: 'SERVICE STAIR', f: 1, x0: 11, z0: 15, x1: 13, z1: 21, floor: 'floorConcrete', wall: 'hospPlant', ceil: undefined }),
  { key: 'flightG', name: 'SERVICE STAIR', f: 1, x0: 3, z0: 18, x1: 11, z1: 20, h: TALL, floor: 'floorConcrete', wall: 'hospPlant', ramp: { axis: 'x', a: 11, b: 3, y0: 0, y1: 4.65 } },
  hosp({ key: 'lobbyN', name: 'LOBBY', f: 1, x0: 35, z0: 27, x1: 52, z1: 38, floor: 'vinylSand', wall: 'hospLobby' }),
  { key: 'atrium', name: 'ATRIUM', f: 1, x0: 35, z0: 38, x1: 57, z1: 49, h: TALL, floor: 'vinylSand', wall: 'hospLobby' },
  { key: 'stairA', name: 'MAIN STAIR', f: 1, x0: 52, z0: 30, x1: 57, z1: 38, h: TALL, floor: 'vinylGray', wall: 'hospLobby', ramp: { axis: 'z', a: 38, b: 30, y0: 0, y1: 4.65 } },
  // ---- F2 wards
  hosp({ key: 'coreW', name: 'SERVICE STAIR', f: 2, x0: 1, z0: 15, x1: 3, z1: 21, floor: 'floorConcrete', wall: 'hospPlant', ceil: undefined }),
  { key: 'flightW', name: 'SERVICE STAIR', f: 2, x0: 3, z0: 15, x1: 11, z1: 17, h: TALL, floor: 'floorConcrete', wall: 'hospPlant', ramp: { axis: 'x', a: 3, b: 11, y0: 0, y1: 4.65 } },
  hosp({ key: 'wardCorr', name: 'WARD CORRIDOR', f: 2, x0: 1, z0: 22, x1: 57, z1: 26, floor: 'vinylGreen', wall: 'hospCorr' }),
  hosp({ key: 'wardA', name: 'WARD A', f: 2, x0: 14, z0: 13, x1: 34, z1: 21, floor: 'vinylGreen', wall: 'hospWard' }),
  hosp({ key: 'wardB', name: 'WARD B', f: 2, x0: 35, z0: 13, x1: 57, z1: 21, floor: 'vinylGreen', wall: 'hospWard' }),
  hosp({ key: 'records', name: 'RECORDS', f: 2, x0: 1, z0: 27, x1: 13, z1: 41, floor: 'vinylGray', wall: 'hospOffice' }),
  hosp({ key: 'or', name: 'OR SUITE', f: 2, x0: 14, z0: 27, x1: 34, z1: 41, floor: 'vinylOR', wall: 'hospTileGreen' }),
  hosp({ key: 'gallery', name: 'GALLERY', f: 2, x0: 35, z0: 27, x1: 52, z1: 38, floor: 'vinylSand', wall: 'hospLobby' }),
  hosp({ key: 'landing', name: 'MAIN STAIR', f: 2, x0: 52, z0: 27, x1: 57, z1: 30, floor: 'vinylGray', wall: 'hospLobby' }),
  // ---- F3 roof
  hosp({ key: 'coreR', name: 'ROOF STAIR', f: 3, x0: 11, z0: 15, x1: 13, z1: 21, floor: 'floorConcrete', wall: 'hospPlant', ceil: undefined }),
  roof({ key: 'roofN', name: 'ROOF PLANT', x0: 14, z0: 13, x1: 57, z1: 23 }),
  roof({ key: 'pad', name: 'HELIPAD', x0: 14, z0: 23, x1: 36, z1: 41, floor: 'roofDeck' }),
  roof({ key: 'roofW', name: 'ROOF', x0: 1, z0: 22, x1: 14, z1: 41 }),
  roof({ key: 'roofE', name: 'ROOF', x0: 36, z0: 23, x1: 57, z1: 49 }),
];
// [x0, z0, x1, z1, floor]
const DOORS = [
  [1, 21, 2, 21, 0], [10, 26, 11, 26, 0], [30, 35, 30, 36, 0], [40, 26, 41, 26, 0],                                  // basement
  [8, 40, 10, 40, 1], [16, 40, 18, 40, 1], [13, 32, 13, 33, 1], [6, 26, 7, 26, 1], [24, 26, 25, 26, 1],              // ground: bay, ER
  [34, 32, 34, 33, 1], [40, 26, 42, 26, 1], [20, 21, 21, 21, 1], [13, 16, 13, 17, 1],                                // lobby, admin, core
  [1, 21, 2, 21, 2], [20, 21, 21, 21, 2], [30, 21, 31, 21, 2], [45, 21, 46, 21, 2], [52, 21, 53, 21, 2],             // ward corridor north
  [6, 26, 7, 26, 2], [13, 32, 13, 33, 2], [24, 26, 25, 26, 2], [18, 30, 19, 30, 2], [27, 30, 28, 30, 2], [43, 26, 45, 26, 2], [53, 26, 55, 26, 2],             // ward corridor south
  [13, 17, 13, 18, 3],                                                                                                // roof
];
const WINDOWS = [[13, 36, 13, 37, 1], [20, 26, 21, 26, 1], [17, 26, 18, 26, 2], [21, 30, 22, 30, 2], [31, 30, 32, 30, 2]];
// OR suite: a scrub room along the corridor side (z 27..29), theatre 1 and theatre 2 behind it
const INNER = [[14, 30, 33, 30, 2], [24, 31, 24, 40, 2]];

const SPAWNS = [
  [3.5, 50.5, 1], [18.5, 49.5, 1], [6.5, 37.5, 1], [32.5, 38.5, 1], [55.5, 24.5, 1], [45.5, 47.5, 1], [32.5, 14.5, 1],
  [2.5, 23.5, 2], [55.5, 23.5, 2], [16.5, 19.5, 2], [55.5, 14.5, 2], [2.5, 39.5, 2], [32.5, 39.5, 2],
  [2.5, 45.5, 0], [28.5, 28.5, 0], [50.5, 39.5, 0], [50.5, 23.5, 0],
  [55.5, 14.5, 3], [55.5, 47.5, 3], [2.5, 39.5, 3], [37.5, 47.5, 3], [15.5, 14.5, 3],
];
const CORPSES = [[16.4, 44.6, 'walker', 1], [24.5, 33.5, 'walker', 1], [44.5, 24.5, 'walker', 1], [30.5, 23.5, 'walker', 2],
  [20.5, 17.5, 'walker', 2], [8.5, 33.5, 'walker', 2], [40.5, 32.5, 'walker', 0], [16.5, 30.5, 'crawler', 0]];

function dress(kit, lights) {
  dressInterior(new WardKit(kit), lights, { ZONES, DOORS, WINDOWS, FY, H });
  dressRoof(kit, lights, F3);
}

export default {
  id: 'staldric',
  name: 'ST. ALDRIC',
  subtitle: 'NOBODY IS DISCHARGED',
  W: 58, D: 53,
  floorY: FY,
  set: 'hospital',
  zones: ZONES, doors: DOORS, windows: WINDOWS, innerWalls: INNER,
  water: { f: 0, y: F0 + 0.52 },     // the basement is flooded to the thigh
  // what hums and drips where: [sound, x, y, z, volume, reference distance]
  ambience: [['machine', 19.4, F0 + 1.3, 36, 0.85, 4], ['machine', 8, F0 + 1, 37, 0.3, 3], ['hum', 24, 3, 24, 0.07, 2], ['hum', 47, 3, 36, 0.08, 2], ['hum', 24, F0 + 9.3 + 2.8, 24, 0.07, 2], ['drips', 26, F0 + 1, 24, 0.45, 3], ['drips', 42, F0 + 1, 34, 0.4, 3], ['drips', 9, F0 + 1, 37, 0.4, 3], ['machine', 24, 10.5, 15.6, 0.3, 4]],
  spawns: SPAWNS,
  waveTypes: [['patient', 1, 0.45, 0.04, 0.35, 'CHECK THE BEDS']],
  playerStart: [10.5, 0, 48.5],
  survivalStart: { pos: [44.5, 0, 33.5], yaw: Math.PI },
  menuStage: { at: [33.5, 24.5], yaw: Math.PI / 2, type: 'patient', maxE: 0.62 },
  // the stair and lift machine house stands 3.5 m over the roof
  caps: [[0, 12, 14, 22, 12.8]],
  outside: { wall: 'hospFacade', roof: 'roofTar', coping: 'coping' },
  atmosphere: {
    // above the street haze: a clearer moon than Marrow's, and a whole city's glow on the cloud base
    sky: { cover: 0.54, zenith: [0.01, 0.014, 0.028], horizon: [0.034, 0.031, 0.038], glow: [0.125, 0.062, 0.026], cloudLit: [0.07, 0.05, 0.038] },
    moonColor: 0x9db6ea, moonIntensity: 2.1, moonVol: 0.07, moonShadowR: 34,
    fog: { density: 0.014, color: [0.0021, 0.0018, 0.0017] },
    exposure: { key: 0.066, maxE: 2.4 },
  },
  corpses: CORPSES,
  dress,
};
