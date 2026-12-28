// St. Aldric Hospital (Chapter 2) — GRAYBOX, phase 3. Not in the campaign or menu yet: ?map=staldric
// Four storeys, 4.65 m floor to floor (one GI probe row set per storey):
//   F0 basement: service tunnel, plant room (flooded in phase 4), morgue
//   F1 ground:   ambulance bay (start) → ER waiting / ER → ground corridor → admin, lobby + atrium, grand stair
//   F2 wards:    ward corridor (the long fight), wards A and B, records, OR suite, gallery over the atrium
//   F3 roof:     stair penthouse → roof plant / helipad access (open-sky roof comes with the outdoor pass)
// The service core (x 1..13, z 15..21) is a switchback stair stacked basement → roof: down from the OR
// to the plant room, and the final climb from the morgue to the roof.
// Route: bay → ER → grand stair → wards → records → OR → service stair down → plant → morgue → service stair up → roof.
import * as THREE from 'three';
import { HospitalKit } from '../../world/hospitalprops.js';

const F0 = -4.65, F1 = 0, F2 = 4.65, F3 = 9.3, H = 3.2, TALL = 4.65 + H;
const FY = [F0, F1, F2, F3];

const hosp = (o) => ({ h: H, ceil: 'dropCeiling', ...o });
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
  hosp({ key: 'roof', name: 'ROOF PLANT', f: 3, x0: 14, z0: 13, x1: 41, z1: 31, h: 4.2, floor: 'floorConcrete', wall: 'hospPlant', ceil: undefined }),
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
  [38.5, 29.5, 3],
];
const CORPSES = [[12.5, 46.5, 'walker', 1], [24.5, 33.5, 'walker', 1], [44.5, 24.5, 'walker', 1], [30.5, 23.5, 'walker', 2],
  [20.5, 17.5, 'walker', 2], [8.5, 33.5, 'walker', 2], [40.5, 32.5, 'walker', 0], [16.5, 30.5, 'crawler', 0]];

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function dress(kit, lights) {
  const M = kit.M, K = new HospitalKit(kit), L = kit.level;
  const ceil = (f) => FY[f] + H;
  const air = (x, z, f) => L.cell(Math.floor(x), Math.floor(z), f) === 1;
  // ---- light: troffers on a 3 m grid under drop ceilings, cage lamps in service spaces, pendants in tall rooms
  for (const zn of ZONES) {
    const top = FY[zn.f] + zn.h;
    if (zn.ramp) {
      for (const u of [zn.ramp.a, zn.ramp.b]) { const p = zn.ramp.axis === 'x' ? V(u, 0, (zn.z0 + zn.z1) / 2) : V((zn.x0 + zn.x1) / 2, 0, u); lights.add('fluoro', V(p.x, FY[zn.f] + (u === zn.ramp.b ? 4.65 : 0) + 2.9, p.z), { intensity: 40 }); }
      continue;
    }
    const tall = zn.h > H + 0.5;
    const step = zn.ceil ? 3 : 4;
    for (let x = zn.x0 + step / 2; x < zn.x1 - 0.4; x += step) for (let z = zn.z0 + step / 2; z < zn.z1 - 0.4; z += step) {
      if (!air(x, z, zn.f)) continue;
      // per-fixture hash (a linear index on a 3 m grid repeats whole rows): ~7% dead, ~8% flickering
      const hh = Math.sin(x * 12.9898 + z * 78.233 + zn.f * 37.719) * 43758.5453, u = hh - Math.floor(hh);
      const off = u < 0.07, flicker = !off && u < 0.15 ? 1 : 0;
      if (zn.ceil) K.troffer(lights, x, top, z, 0, { flicker, off });
      else lights.add(tall ? 'fluoro' : 'cage', V(x, top - (tall ? 0.6 : 0.15), z), { flicker, intensity: tall ? 110 : undefined });
    }
  }
  // ---- stairs
  for (const zn of ZONES) if (zn.ramp) K.stairDress(zn);
  // ---- F1: ambulance bay, ER, lobby
  K.hangSign(9, F1 + 2.6, 40.5, Math.PI, 'EMERGENCY  ·  ENTRANCE', ceil(1) + 1, { w: 2.0 });
  K.gurney(6, F1, 45, 0.3); K.gurney(14, F1, 47, 1.9, { tipped: true });
  K.wheelchair(3.5, F1, 43, 2.2, { tipped: true });
  K.waitingSeats(2.2, F1, 31, Math.PI / 2, 5);
  K.vending(11.6, F1, 28.2, Math.PI, { lit: true, lights });
  K.nurseStation(24, F1, 31, 0, 4.2);
  for (const [i, x] of [[0, 17], [1, 21], [2, 25], [3, 29]]) {
    K.bed(x, F1, 37.4, Math.PI, { sheet: ['messy', 'made', 'stripped', 'messy'][i], rails: 'down', blood: i === 0, seed: 40 + i });
    if (i < 3) K.curtain([x + 2, 35.5], [x + 2, 39.9], F1, ceil(1), { open: [0.2, 0.6, 0.1][i], mat: M.curtain.green });
  }
  K.crashCart(32.5, F1, 28.5, -Math.PI / 2, { open: true });
  K.nurseStation(42, F1, 30.2, 0, 4.0, { label: 'RECEPTION' });
  // admitting: clerks' desks along the north wall, records shelving behind the door
  for (const x of [17.5, 22.5, 27.5]) K.controlDesk(x, F1, 15.4, 0, 1.6, { deadOne: x === 22.5 ? 1 : -1 });
  K.fileShelf(31.5, F1, 19.2, 0, 2.4, { seed: 5 });
  K.hangSign(41, F1 + 2.55, 26.6, 0, 'WARDS  ·  OR  2F', ceil(1), { w: 1.8 });
  K.floorLine([[15, 24], [33, 24], [41, 24], [41, 30]], F1, 'blue');
  K.bumperRail([1.05, 22.2], [33.8, 22.2], F1, [0, 1]);
  for (let i = 0; i < 3; i++) K.waitingSeats(38 + i * 4, F1, 44, 0, 4);
  // ---- F2: wards, records, OR, gallery
  for (const [x0, x1] of [[14, 34], [35, 57]]) for (let x = x0 + 2.2, i = 0; x < x1 - 1.5; x += 4, i++) {
    K.bed(x, F2, 14.35, 0, { sheet: ['made', 'messy', 'stripped'][i % 3], body: i % 4 === 2, blood: i % 5 === 1, rails: i % 2 ? 'half' : 'up', seed: x0 * 3 + i });
    if (x + 4 < x1 - 1.5) K.curtain([x + 2, 13.05], [x + 2, 17.2], F2, ceil(2), { open: (i * 0.37) % 1, mat: M.curtain.blue });
  }
  K.bumperRail([1.05, 22.2], [56.9, 22.2], F2, [0, 1]);
  K.bumperRail([1.05, 25.8], [56.9, 25.8], F2, [0, -1]);
  K.floorLine([[2, 24], [56, 24]], F2, 'green');
  K.wheelchair(28, F2, 24.6, 1.4); K.gurney(40, F2, 23.4, Math.PI / 2 + 0.2); K.ivPole(12, F2, 23); K.officeChair(48, F2, 24.8, 2.4, true);
  K.hangingTile(22.3, ceil(2), 23.3, 0.5); K.missingTile(37.3, ceil(2), 24.3); K.hangingTile(50.3, ceil(2), 22.3, -0.4);
  // OR suite: scrub sinks and glazed doors in the scrub room, two theatres
  for (const x of [16.5, 30.5]) {
    kit.box(x, F2, 27.35, 2.4, 0.78, 0.6, M.stainless);                        // trough cabinet
    kit.box(x, F2 + 0.78, 27.62, 2.4, 0.08, 0.06, M.stainless); kit.box(x, F2 + 0.78, 27.08, 2.4, 0.08, 0.06, M.stainless);   // rims
    kit.box(x, F2 + 0.86, 27.07, 2.4, 0.5, 0.06, M.stainless);                 // splashback
    for (const k of [-0.7, 0, 0.7]) {                                          // knee-operated taps: gooseneck spouts
      const fx = K.F(x + k, F2, 27.1);
      fx.pipe([V(0, 1.0, 0), V(0, 1.18, 0), V(0, 1.22, 0.12), V(0, 1.1, 0.22)], 0.012, M.chrome, { cast: false });
    }
  }
  for (const w of WINDOWS) if (!(w[2] === 30 || w[1] === 30)) K.windowPane(w[0], w[1], w[2], w[3], FY[w[4]]);
  K.windowPane(21, 30, 22, 30, F2); K.windowPane(31, 30, 32, 30, F2);
  K.crashCart(25.5, F2, 28.4, 0, { open: true });
  for (const [i, x] of [[0, 19], [1, 29]]) {
    K.orTable(x, F2, 36, 0); K.orLamp(x, ceil(2), 36, 0.3 + i * 0.5);
    lights.add('cold', V(x, ceil(2) - 0.9, 36), { intensity: 60, flicker: i });
    K.ivPole(x + 1.4, F2, 35);
  }
  K.gurney(22, F2, 38.5, 0.3, { tipped: true });
  K.wallSign(20.5, F2 + 2.4, 29.99, Math.PI, 'THEATRE 1', { w: 0.7 });
  K.wallSign(29.5, F2 + 2.4, 29.99, Math.PI, 'THEATRE 2', { w: 0.7 });
  K.railing([35.05, 37.95], [51.95, 37.95], F2, { glass: true });
  K.railing([51.95, 30.05], [51.95, 37.95], F2, { glass: true });
  K.hangSign(28, F2 + 2.55, 25.4, Math.PI, 'OR  ·  RECORDS  ·  STAIR B', ceil(2), { w: 2.0 });
  // records: two banks of shelving either side of a central aisle, the clerk's desk at the back
  for (const z of [29.6, 32.1, 34.6, 37.1]) for (const x of [3.2, 9.3]) K.fileShelf(x, F2, z, 0, 2.4, { seed: x * 7 + z, spill: z === 34.6 ? 6 : 2 });
  K.controlDesk(9.3, F2, 39.6, Math.PI, 1.8, { deadOne: 0, chair: true });
  // ward corridor: abandoned beds and carts the fight flows around
  K.bed(34, F2, 24, 1.25, { sheet: 'stripped', rails: 'down', pole: false, seed: 91 });
  K.linenCart(17, F2, 23.1, 0.25); K.linenCart(44.5, F2, 24.9, 1.9, { tipped: true }); K.linenCart(8.5, F2, 24.8, -0.3);
  K.crashCart(51, F2, 23.0, 0.4, { open: true });
  // ---- F0: plant, morgue
  // plant room: four boilers in two rows, pumps on plinths, pipe runs under the slab, drums (it floods in phase 4)
  for (const [x, z] of [[5, 33], [11, 33], [5, 41], [11, 41]]) K.boiler(x, F0, z, 0, { ceilY: ceil(0), mat: x > 8 ? M.painted.gray : M.painted.teal });
  // work lamps in the aisle between the boiler rows so the tanks read in the gloom
  for (const x of [5, 11]) lights.add('cage', V(x, ceil(0) - 0.5, 37), { intensity: 55, flicker: x === 11 ? 1 : 0 });
  for (const [x, z] of [[19, 31], [22, 31], [25, 31], [19, 41], [22, 41]]) K.pump(x, F0, z, Math.PI / 2);
  for (const z of [30.2, 43.6]) kit.pipeRun(V(1.6, F0 + 2.75, z), V(28.4, F0 + 2.75, z), 0.14, M.painted.green, 3);
  kit.pipeRun(V(1.6, F0 + 2.95, 37), V(28.4, F0 + 2.95, 37), 0.09, M.rusty || M.darkSteel, 3);
  for (const [x, z, t] of [[26.5, 44.5, false], [27.3, 44.2, false], [26.9, 45.3, true]]) kit.drum(x, z, M.painted.yellow, { y: F0, tipped: t, rot: 1 });
  K.morgueCabinet(36, F0, 27.6, 0, 4, 3, { open: [[1, 0], [3, 2]] });
  K.morgueCabinet(44, F0, 27.6, 0, 4, 3, { open: [[0, 1]], empty: true });
  K.autopsyTable(38, F0, 34, Math.PI / 2); K.autopsyTable(45, F0, 34, Math.PI / 2);
  K.gurney(49, F0, 38.5, 0.4);
  // ---- F3 roof
  for (const [x, z] of [[20, 18], [26, 18], [32, 24]]) kit.box(x, F3, z, 2.8, 2.2, 2.0, M.painted.gray);
}

export default {
  id: 'staldric',
  name: 'ST. ALDRIC',
  subtitle: 'GRAYBOX — CHAPTER 2',
  W: 58, D: 53,
  floorY: FY,
  set: 'hospital',
  zones: ZONES, doors: DOORS, windows: WINDOWS, innerWalls: INNER,
  spawns: SPAWNS,
  playerStart: [10.5, 0, 48.5],
  corpses: CORPSES,
  dress,
};
