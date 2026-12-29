// St. Aldric interiors: what the three indoor storeys hold. Coordinates are world metres (cell i spans
// [i, i + 1]); walk lines, doors and spawns stay clear (tests/tmp/mapfloors.mjs checks them).
// The story the rooms tell: the first fever patients were all Halvard staff, sent here and booked as
// influenza. The ER ran out of beds, the dead filled the tunnel, Ward B was sealed with people inside,
// and whoever was left went up to the roof.
import * as THREE from 'three';
import { InteriorKit } from '../../world/interiors.js';

const PI = Math.PI, E = PI / 2, W = -PI / 2;   // yaw: 0 faces +z (props on a north wall), PI -z, E +x, W -x
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// share of dead and flickering lamps per zone: the power is failing on purpose, room by room
const POWER = {
  wardB: [0.92, 0.05], tunnel: [0.42, 0.25], morgue: [0.62, 0.14], records: [0.5, 0.12], er: [0.22, 0.14], gallery: [0.4, 0.1], atrium: [0.3, 0.1], wardCorr: [0.28, 0.14],
  admin: [0.4, 0.1], erWait: [0.34, 0.14], lobbyN: [0.34, 0.08], or: [0.45, 0.1], corrG: [0.24, 0.1], bay: [0.2, 0.2], plant: [0.2, 0.12], wardA: [0.2, 0.12],
};
const hash = (x, z, f) => { const h = Math.sin(x * 12.9898 + z * 78.233 + f * 37.719) * 43758.5453; return h - Math.floor(h); };

export function dressInterior(K, lights, { ZONES, DOORS, WINDOWS, FY, H }) {
  const kit = K.kit, M = K.M, L = kit.level, [F0, F1, F2] = FY, I = new InteriorKit(kit);
  const ceil = (f) => FY[f] + H, air = (x, z, f) => L.cell(Math.floor(x), Math.floor(z), f) === 1;

  // ---------------------------------------------------------------- lamps: every light has a fitting
  for (const zn of ZONES) {
    if (zn.sky) continue;
    const top = FY[zn.f] + zn.h;
    if (zn.ramp) {
      const { a, b, axis } = zn.ramp, d = Math.sign(b - a);
      for (const [u, y] of [[a + d * 0.8, 2.5], [b - d * 0.8, 4.65 + 2.45]]) axis === 'x' ? K.batten(lights, u, FY[zn.f] + y, zn.z0, 0) : K.batten(lights, zn.x1, FY[zn.f] + y, u, W);
      continue;
    }
    const tall = zn.h > H + 1.5, step = zn.ceil ? 3 : 4, [dead, flick] = POWER[zn.key] || [0.05, 0.08];
    for (let x = zn.x0 + step / 2; x < zn.x1 - 0.4; x += step) for (let z = zn.z0 + step / 2; z < zn.z1 - 0.4; z += step) {
      if (!air(x, z, zn.f)) continue;
      const u = hash(x, z, zn.f), off = u < dead, flicker = !off && u < dead + flick ? 1 : 0;
      if (zn.ceil) K.troffer(lights, x, top, z, 0, { flicker, off });
      else if (tall) K.pendant(lights, x, top, z, { flicker, off });
      else K.cageLamp(lights, x, top, z, { flicker, off });
    }
    // extract grilles between the lamps
    if (zn.ceil) for (let x = zn.x0 + 4.5; x < zn.x1 - 1; x += 9) { const z = zn.z0 + 2.9; if (air(x + 0.6, z, zn.f)) K.vent(x + 0.6, top, z); }
  }
  for (const zn of ZONES) if (zn.ramp) K.stairDress(zn);

  // ---------------------------------------------------------------- doors and glazing
  const NAMES = { '1,21,0': 'STAIR B', '10,26,0': 'PLANT ROOM', '40,26,0': 'MORTUARY', '8,40,1': 'WAITING', '16,40,1': 'TRAUMA', '6,26,1': 'ER WAITING', '24,26,1': 'EMERGENCY', '40,26,1': 'LOBBY', '20,21,1': 'ADMITTING', '1,21,2': 'STAIR B', '20,21,2': 'WARD A', '30,21,2': 'WARD A', '45,21,2': 'WARD B', '52,21,2': 'WARD B', '6,26,2': 'RECORDS', '24,26,2': 'THEATRES', '43,26,2': 'GALLERY', '53,26,2': 'MAIN STAIR' };
  for (const d of DOORS) {
    if (d[4] === 3) continue;
    const key = `${d[0]},${d[1]},${d[4]}`, steel = d[4] === 0 && d[0] !== 40 || d[1] === 21 && d[0] === 1 || d[0] === 13 && d[1] === 16;
    const colour = { 0: null, 1: M.painted.blue, 2: null }[d[4]];
    K.door(d, FY[d[4]], { kind: steel ? 'steel' : 'ward', mat: steel ? undefined : d[4] === 2 && d[0] > 40 && d[1] === 21 ? M.laminateDark : colour || undefined, name: NAMES[key], nameSide: d[1] === 21 ? 1 : d[1] === 26 ? -1 : d[1] === 40 ? 1 : 0, into: d[1] === 21 ? -1 : 1, lean: key === '45,21,2' ? 1 : undefined });
  }
  for (const w of WINDOWS) K.windowPane(w[0], w[1], w[2], w[3], FY[w[4]]);
  for (const [z, x0, x1, n, f] of [[22, 1.05, 56.9, 1, 1], [26, 1.05, 56.9, -1, 1], [22, 1.05, 56.9, 1, 2], [26, 1.05, 56.9, -1, 2]]) K.railRun(z, x0, x1, FY[f], n, DOORS, f);

  // ================================================================ F1: ambulance bay
  K.ambulance(4.4, F1, 46.3, PI, lights);
  for (const [x, w] of [[5.2, 5.4], [14.6, 5.4]]) K.shutter(x, F1, 52, PI, w, 3.5, { dent: x > 10 });
  { const f = K.F(17.5, F1 + 3.0, 41, 0); f.rbox(0, 0, 0.08, 2.5, 0.62, 0.16, 0.02, M.steel); K.art(f, 'lightbox', 0, 0, 0.163, 2.36, { h: 0.52 }); lights.add('emergency', V(17.5, F1 + 2.6, 41.5), { dir: V(0, -0.8, 0.7), intensity: 16, range: 7 }); }
  K.hangSign(9.5, F1 + 2.95, 42.4, 0, 'WALK-IN PATIENTS', ceil(1) + 1, { w: 1.8 });
  K.gurney(7.9, F1, 43.2, 0.5, { sheet: true }); K.gurney(14, F1, 47, 1.9, { tipped: true });
  K.wheelchair(18.9, F1, 42.6, 0.3); K.wheelchair(13.2, F1, 42.5, 2.2, { tipped: true });
  K.cylinders(20, F1, 45.0, W, 6, { gone: [1, 4] }); K.wasteBin(19.5, F1, 47.3, W); K.wasteBin(19.4, F1, 51.2, W, { open: true });
  K.sandbags([11.4, 44.0], [13.6, 44.0], F1, 5); K.sandbags([9.0, 50.9], [12.2, 50.9], F1, 4);
  K.flare(8.9, F1, 47.0, 0.7, lights); K.vitals(9.2, F1, 43.0, 0.3, { art: null }); K.ivPole(7.2, F1, 42.4);
  K.firePoint(12.0, F1, 41, 0); K.phone(14.6, F1, 41, 0, { off: true }); K.poster(1, F1 + 1.6, 43.0, E, 'masks', 0.6);
  K.litter(7, 42, 19, 51, 1, F1, 34, 3);

  // ---------------------------------------------------------------- ER waiting
  K.hangSign(9.5, F1 + 2.6, 38.4, PI, 'WAIT HERE TO BE CALLED', ceil(1), { w: 2.0 });
  K.waitingSeats(1.42, F1, 30.6, E, 5); K.waitingSeats(9.6, F1, 31.3, 0, 4); K.waitingSeats(9.6, F1, 30.6, PI, 4, { missing: [2] });
  K.vending(11.9, F1, 27.45, 0, { lit: true, lights }); K.vending(10.9, F1, 27.45, 0, { broken: true, body: M.painted.red });
  K.nurseStation(11.5, F1, 36.7, W, 2.9, { label: 'TRIAGE' });
  K.tv(1, F1 + 2.25, 34.3, E, lights); K.waterCooler(1.35, F1, 33.0, E); K.planter(1.6, F1, 27.7, 0.7, 0.7, { trees: [[0, 0, 0.42]], h: 0.46 });
  // the children's corner
  { const y = F1; K.table(2.7, y, 38.6, 0, 0.9, 0.6, { h: 0.45, top: M.plasticYellow }); const f = K.F(2.7, y, 38.6); for (let i = 0; i < 9; i++) f.rbox(-0.3 + (i % 5) * 0.14, 0.49 + (i > 6 ? 0.06 : 0), -0.12 + (i * 7 % 4) * 0.08, 0.055, 0.055, 0.055, 0.006, [M.plasticRed, M.plasticBlue, M.painted.green][i % 3], { ry: i, cast: false });
    for (const [x, z, m] of [[2.0, 38.5, M.plasticRed], [3.4, 38.8, M.plasticBlue]]) { const q = K.F(x, y, z, x); q.rbox(0, 0.26, 0, 0.28, 0.04, 0.28, 0.012, m); q.rbox(0, 0.4, -0.13, 0.28, 0.26, 0.03, 0.012, m); for (const a of [-1, 1]) for (const b of [-1, 1]) q.cyl(a * 0.11, 0.12, b * 0.11, 0.012, 0.24, M.steel, { seg: 6 }); }
    const t = K.F(1.45, y, 37.5, 1.2); t.rbox(0, 0.14, 0, 0.16, 0.2, 0.12, 0.05, M.burlap); t.rbox(0, 0.3, 0.01, 0.13, 0.13, 0.12, 0.05, M.burlap); for (const s of [-1, 1]) { t.rbox(s * 0.055, 0.365, 0, 0.045, 0.045, 0.03, 0.014, M.burlap); t.rbox(s * 0.1, 0.16, 0.03, 0.05, 0.13, 0.05, 0.02, M.burlap, { rz: s * 0.6 }); t.rbox(s * 0.05, 0.05, 0.1, 0.06, 0.06, 0.15, 0.025, M.burlap); } }
  K.poster(1, F1 + 1.6, 28.6, E, 'visiting', 0.6); K.poster(4.2, F1 + 1.6, 27, 0, 'booster', 0.55); K.board(3.6, F1 + 1.6, 40, PI, 'cork', 1.5); K.poster(13, F1 + 1.6, 30.2, W, 'hygiene', 0.5);
  K.exitSign(9.5, F1 + 2.9, 40, PI, { wall: true }); K.twinFlood(7, F1 + 2.92, 27, 0, lights); K.gel(5.5, F1, 27, 0); K.clock(13, F1 + 2.35, 34.7, W);
  K.chair(4.6, F1, 34.6, 2.0, { tipped: true }); K.wheelchair(5.4, F1, 28.6, 0.4); K.litter(2, 28, 11, 39, 1, F1, 30, 5);

  // ---------------------------------------------------------------- emergency
  K.nurseStation(24, F1, 31, 0, 4.2);
  for (const [i, x] of [21.4, 25.2, 29.0].entries()) {
    K.bed(x, F1, 38.35, PI, { sheet: ['messy', 'stripped', 'messy'][i], rails: 'down', blood: i !== 1, seed: 40 + i }); K.headwall(x, F1, 40, PI, i + 1, { lit: i === 0, monitor: ['vitals', '', 'vitals'][i] });
    K.locker(x - 0.95, F1, 39.65, PI, { open: i === 1 }); K.vitals(x + 0.95, F1, 38.9, PI + 0.4, { art: i === 1 ? null : 'vitals' });
  }
  for (const [x, o] of [[19.6, 0.15], [23.3, 0.55], [27.1, 0.1], [30.9, 0.7]]) K.curtain([x, 35.5], [x, 39.9], F1, ceil(1), { open: o, mat: M.curtain.green });
  // resuscitation: a stretcher under the procedure lamp, everything pulled out around it
  K.gurney(17.9, F1, 30.8, E, { sheet: true }); K.orLamp(17.9, ceil(1), 30.8, 0.4); lights.add('cold', V(17.9, ceil(1) - 1.1, 30.8), { intensity: 55 });
  K.instruments(18.4, F1, 31.9, 0.1, { mess: true, blood: true }); K.vitals(16.4, F1, 30.2, 0.9); K.kickBucket(17.2, F1, 31.9); K.ivPole(19.3, F1, 30.2); K.stool(16.9, F1, 32.3, { tipped: true, yaw: 1 }); K.anaesthesia(15.6, F1, 28.6, 0.6);
  K.board(14, F1 + 1.65, 30.4, E, 'erBoard', 1.9, { tray: true }); K.xrayBox(18.4, F1, 27, 0, lights); K.firePoint(22.6, F1, 27, 0); K.copier(28.0, F1, 27.45, 0); K.basin(30.4, F1, 27, 0); K.sharps(29.2, F1, 27, 0);
  K.crashCart(33.2, F1, 28.4, W, { open: 2 }); K.rack(34, F1, 30.4, W, 1.5); K.medCabinet(34, F1, 35.6, W, { open: true }); K.rack(34, F1, 37.2, W, 1.5);
  K.wasteBin(32.0, F1, 39.5, PI, { open: true }); K.linenCart(27.4, F1, 34.4, 0.6, { tipped: true }); K.chair(20.2, F1, 34.9, 2.4);
  K.exitSign(17.5, F1 + 2.9, 40, PI, { wall: true }); K.twinFlood(33, F1 + 2.9, 27, 0, lights, { aim: -1 }); K.hangingTile(27.3, ceil(1), 33.3, 0.4); K.missingTile(21.3, ceil(1), 34.3);
  K.scrawl(14, F1 + 1.75, 35.0, E, 'handSmear', 0.36); K.litter(15, 28, 33, 39, 1, F1, 60, 7);

  // ---------------------------------------------------------------- ground corridor: the overflow
  K.floorLine([[15, 24], [33, 24], [41, 24], [41, 30]], F1, 'blue');
  K.hangSign(38.6, F1 + 2.55, 24, E, 'LOBBY  ·  WARDS  ·  OR 2F', ceil(1), { w: 2.0 }); K.hangSign(22.8, F1 + 2.55, 24, E, 'EMERGENCY  ·  ADMITTING', ceil(1), { w: 2.0 });
  for (const [i, x] of [31.2, 33.4, 35.6, 37.8, 46.6, 48.8].entries()) K.bagged(x, F1, 22.62, E + Math.sin(i * 4) * 0.06, i % 3 !== 1);
  K.gurney(27.0, F1, 22.75, E, { bag: true }); K.gurney(51.6, F1, 25.2, E + 0.12, { sheet: true }); K.wheelchair(16.4, F1, 25.2, 2.7); K.ivPole(28.5, F1, 22.6); K.chair(9.4, F1, 22.6, 0.1); K.chair(10.1, F1, 22.6, -0.1);
  K.board(28.6, F1 + 1.62, 22, 0, 'missing', 2.2); K.board(12.2, F1 + 1.62, 22, 0, 'cork', 1.4); K.poster(17.4, F1 + 1.6, 22, 0, 'booster', 0.55); K.poster(36.6, F1 + 1.6, 26, PI, 'visiting', 0.6); K.poster(30.6, F1 + 1.6, 26, PI, 'masks', 0.6); K.poster(52.4, F1 + 1.6, 22, 0, 'firePlan', 0.6);
  K.firePoint(23.4, F1, 22, 0); K.firePoint(47.5, F1, 26, PI, { gone: true }); K.phone(44.8, F1, 26, PI, { off: true }); K.gel(26.9, F1, 26, PI); K.gel(8.8, F1, 26, PI); K.clock(33, F1 + 2.4, 26, PI);
  K.scrawl(1, F1 + 1.75, 24, E, 'quiet', 2.0); K.redLamp(57, F1 + 2.35, 24, W, lights); K.exitSign(4.6, F1 + 2.75, 24, E, { ceil: ceil(1) }); K.linenCart(55.2, F1, 22.8, 0.2);
  K.hangingTile(43.3, ceil(1), 24.3, 0.9); K.missingTile(19.3, ceil(1), 23.3); K.litter(3, 22.5, 56, 25.6, 1, F1, 70, 9);

  // ---------------------------------------------------------------- admitting
  for (const x of [17.5, 22.5, 27.5]) K.controlDesk(x, F1, 15.4, 0, 1.6, { deadOne: x === 22.5 ? 1 : -1 });
  K.nurseStation(25.4, F1, 18.4, 0, 5.0, { label: 'ADMITTING', seed: 6 }); K.fileShelf(31.8, F1, 19.3, 0, 2.4, { seed: 5, spill: 8 });
  for (const [x, o] of [[19.6, 0], [20.1, 1], [20.6, 0], [24.8, 0], [25.3, 0], [29.6, 1]]) I.fileCabinet(x, 13.32, 0, !!o);
  K.copier(33.45, F1, 17.2, W); K.waterCooler(14.35, F1, 19.9, E); for (const [i, x] of [24.4, 25.2, 26.0, 28.2].entries()) K.chair(x, F1, 20.6, PI, { tipped: i === 3 });
  K.board(14, F1 + 1.6, 14.6, E, 'cork', 1.4); K.clock(23.5, F1 + 2.35, 13, 0); K.poster(16.0, F1 + 1.65, 13, 0, 'booster', 0.55); K.poster(29.0, F1 + 1.6, 21, PI, 'visiting', 0.6); K.poster(17.4, F1 + 1.6, 21, PI, 'hygiene', 0.5);
  { const f = K.F(27.6, F1 + 1.85, 13, 0); f.rbox(0, 0, 0.02, 0.86, 1.08, 0.04, 0.01, M.woodDark); K.art(f, 'founder', 0, 0, 0.042, 0.74); }
  K.twinFlood(21, F1 + 2.92, 21, PI, lights); K.planter(33.5, F1, 20.5, 0.7, 0.7, { trees: [[0, 0, 0.4]], h: 0.46 }); K.litter(15, 14, 33, 20.6, 1, F1, 60, 11); K.hangingTile(18.3, ceil(1), 17.3, 0.2);

  // ---------------------------------------------------------------- lobby and atrium
  K.nurseStation(42, F1, 30.6, 0, 4.0, { label: 'RECEPTION' });
  for (const x of [38, 47]) K.column(x, F1, 37.4, H); 
  for (const [i, x] of [38.4, 42.6, 51.0].entries()) K.waitingSeats(x, F1, 44.6, i === 2 ? 0.12 : 0, 4, { missing: i === 1 ? [1] : [] });
  K.planter(45.6, F1, 41.3, 4.4, 1.5, { trees: [[-1.3, 0, 1.05], [0.9, 0.1, 1.2]] });
  K.totem(37.4, F1, 39.8, 0.5); K.kiosk(55.9, F1, 45.8, W); K.entrance(46, F1, 49, PI, 7.2); K.letters(46, F1 + 4.7, 49, PI, 'ST. ALDRIC GENERAL', 0.52, { gone: [15], droop: 6 });
  for (const x of [38.2, 43.5, 48.8]) K.hangBanner(x, F2 - 0.2, 38.02, 0, 0.8);
  K.sandbags([43.2, 47.2], [44.6, 47.2], F1, 5); K.sandbags([47.4, 47.2], [49.4, 47.2], F1, 5); K.gurney(41.2, F1, 47.6, 1.2, { tipped: true }); K.wheelchair(50.4, F1, 40.2, 2.4);
  K.board(35, F1 + 1.7, 42.0, E, 'missing', 2.4); K.board(35, F1 + 1.65, 34.4, E, 'cork', 1.6); K.waterCooler(35.35, F1, 36.6, E); for (const [i, x] of [48.2, 49.0, 49.8].entries()) K.wheelchair(x, F1, 27.8, PI + i * 0.05);
  { const f = K.F(46.6, F1 + 1.7, 27, 0); f.rbox(0, 0, 0.012, 1.26, 0.9, 0.024, 0.01, M.woodDark); K.art(f, 'donors', 0, 0, 0.026, 1.14); }
  K.planter(51.2, F1, 31.0, 0.8, 2.2, { trees: [[0, -0.5, 0.6], [0, 0.5, 0.7]] }); K.poster(36.6, F1 + 1.6, 27, 0, 'booster', 0.6); K.gel(38.6, F1, 27, 0); K.exitSign(41.5, F1 + 2.92, 27, 0, { wall: true });
  K.twinFlood(35, F1 + 3.6, 46.4, E, lights, { range: 13 }); K.chair(37.0, F1, 47.6, 0.9, { tipped: true }); K.litter(36, 28, 51, 37, 1, F1, 36, 13); K.litter(36, 38.5, 56, 48, 1, F1, 60, 14);

  // ================================================================ F2: ward corridor
  K.floorLine([[2, 24], [56, 24]], F2, 'green');
  K.wheelchair(28, F2, 24.9, 1.4); K.gurney(40, F2, 23.0, E + 0.1); K.ivPole(12, F2, 22.7); K.officeChair(48, F2, 24.8, 2.4, true);
  K.bed(34, F2, 24, 1.25, { sheet: 'stripped', rails: 'down', pole: false, seed: 91 }); K.restraints(34, F2, 24, 1.25);
  K.linenCart(17, F2, 23.1, 0.25); K.linenCart(42.0, F2, 25.2, 1.9, { tipped: true }); K.linenCart(8.9, F2, 25.2, -0.3); K.crashCart(51.0, F2, 22.7, 0.3, { open: 3 });
  K.hangSign(28, F2 + 2.55, 24, E, 'THEATRES  ·  RECORDS  ·  STAIR B', ceil(2), { w: 2.2 }); K.hangSign(41, F2 + 2.55, 24, E, 'WARD B  ·  GALLERY', ceil(2), { w: 1.8 });
  K.exitSign(4.2, F2 + 2.75, 24, E, { ceil: ceil(2) }); K.exitSign(52.4, F2 + 2.75, 24, E, { ceil: ceil(2) });
  K.board(28.2, F2 + 1.62, 26, PI, 'cork', 1.6); K.poster(13.4, F2 + 1.6, 22, 0, 'firePlan', 0.7); K.poster(23.9, F2 + 1.6, 22, 0, 'visiting', 0.6); K.poster(35.6, F2 + 1.6, 22, 0, 'hygiene', 0.5); K.poster(43.8, F2 + 1.6, 22, 0, 'masks', 0.62); K.poster(12.0, F2 + 1.6, 26, PI, 'booster', 0.55); K.poster(49.6, F2 + 1.6, 26, PI, 'visiting', 0.6);
  K.firePoint(26.2, F2, 22, 0); K.firePoint(48.6, F2, 26, PI, { gone: true }); K.phone(38.4, F2, 26, PI); K.clock(36.4, F2 + 2.4, 26, PI); for (const x of [19.3, 29.3, 44.3]) K.gel(x - 0.45, F2, 22, 0);
  K.scrawl(48.9, F2 + 1.75, 22, 0, 'noGo', 1.9); K.scrawl(1, F2 + 1.8, 24, E, 'exitUp', 1.8); K.scrawl(32.9, F2 + 1.55, 22, 0, 'handSmear', 0.34); K.redLamp(57, F2 + 2.35, 24, W, lights);
  K.chair(14.2, F2, 25.4, PI); K.chair(15.0, F2, 25.4, PI + 0.2); K.locker(37.4, F2, 25.6, PI, { fallen: false, open: true }); K.vitals(30.2, F2, 25.4, PI);
  K.hangingTile(22.3, ceil(2), 23.3, 0.5); K.missingTile(37.3, ceil(2), 24.3); K.hangingTile(50.3, ceil(2), 22.3, -0.4); K.litter(3, 22.5, 56, 25.6, 2, F2, 80, 17);

  // ---------------------------------------------------------------- ward A: evacuated in a hurry
  for (const [i, x] of [16.2, 20.2, 24.2, 28.2, 32.2].entries()) {
    const n = i + 1;
    K.bed(x, F2, 14.35, 0, { sheet: ['made', 'messy', 'stripped', 'messy', 'messy'][i], body: i === 3, blood: i === 1 || i === 4, rails: i % 2 ? 'half' : 'up', pole: i !== 2, seed: 42 + i }); K.headwall(x, F2, 13, 0, n, { lit: i === 0 || i === 3, monitor: ['vitals', '', 'vitals', 'vitals', ''][i] });
    K.locker(x + 0.95, F2, 13.35, 0, { open: i === 1, flowers: i === 0 || i === 3, fallen: i === 4 }); if (i !== 2) K.overbed(x + (i === 1 ? 1.1 : 0.2), F2, i === 1 ? 16.4 : 14.9, i === 1 ? 0.7 : 0, { bare: i === 3 });
    if (i < 4) K.curtain([x + 2, 13.05], [x + 2, 17.2], F2, ceil(2), { open: [0.1, 0.62, 0.3, 0.8][i], mat: M.curtain.blue }); if (i % 2 === 0) K.chair(x - 1.15, F2, 15.2, 0.7 + i * 0.2, { tipped: i === 4 });
  }
  K.restraints(24.2, F2, 14.35, 0); K.restraints(32.2, F2, 14.35, 0); K.scrawl(26.2, F2 + 2.35, 13, 0, 'tally', 0.8); K.scrawl(14, F2 + 1.8, 17.6, E, 'sick', 3.4);
  K.basin(15.5, F2, 21, PI); K.board(18.0, F2 + 1.62, 21, PI, 'wardBoard', 1.6, { tray: true }); K.medCabinet(24.2, F2, 21, PI, { open: true }); K.rack(25.8, F2, 21, PI, 1.5); K.sharps(23.2, F2, 21, PI); K.poster(27.6, F2 + 1.6, 21, PI, 'visiting', 0.6);
  K.wheelchair(33.1, F2, 19.4, 2.2); K.vitals(21.6, F2, 15.4, 0.5); K.linenCart(28.4, F2, 19.9, 0.1); K.poster(34, F2 + 1.6, 18.2, W, 'booster', 0.55); K.twinFlood(21, F2 + 2.92, 21, PI, lights);
  K.hangingTile(26.3, ceil(2), 18.3, 1.2); K.litter(15, 15.5, 33.5, 20.6, 2, F2, 46, 19);

  // ---------------------------------------------------------------- ward B: isolation. No mains light; it was sealed from outside
  for (const [i, x] of [37.2, 41.2, 45.2, 49.2, 53.2].entries()) {
    K.bed(x, F2, 14.35, i === 3 ? 0.25 : 0, { sheet: ['stripped', 'messy', 'messy', 'stripped', 'messy'][i], body: false, blood: true, rails: 'up', pole: i < 3, seed: 105 + i }); K.headwall(x, F2, 13, 0, i + 6, { monitor: i === 1 ? 'vitalsLive' : '' }); K.restraints(x, F2, 14.35, i === 3 ? 0.25 : 0);
    if (i !== 1) K.locker(x + 0.95, F2, 13.35, 0, { open: i === 2, fallen: i === 3 });
    if (i === 2 || i === 3) K.curtain([x + 2, 13.05], [x + 2, 17.2], F2, ceil(2), { open: i === 2 ? 0.45 : 0.85, mat: M.curtain.blue });
  }
  for (const [a, b, t] of [[[39.5, 13.1], [39.5, 17.1], 0], [[39.5, 17.1], [43.0, 17.1], 0.5], [[43.0, 13.1], [43.0, 17.1], 0.12]]) K.poly(a, b, F2, ceil(2), { torn: t });   // a tent round bed 7: its patient is still on the monitor
  K.vitals(42.3, F2, 14.0, -0.4, { art: 'vitalsLive' }); lights.add('cold', V(41.9, F2 + 1.75, 14.2), { dir: V(-0.3, -0.6, 0.7), intensity: 7, range: 5, angle: 1.3 });
  K.art(K.F(41.25, F2 + 1.7, 17.17, 0), 'biohazard', -1.2, 0, 0, 0.42); K.board(38.6, F2 + 1.6, 21, PI, 'wardBoard', 1.5);
  K.rack(50.2, F2, 21, PI, 1.8, { art: 'halvardCrate' }); K.cylinders(41.2, F2, 21, PI, 5, { gone: [2] }); for (const [x, z, o] of [[42.9, 20.4, { open: true }], [43.7, 20.5, {}], [36.0, 19.9, { tipped: true }]]) K.wasteBin(x, F2, z, PI, o);
  // the barricade they built against the west doors, shoved aside since
  K.bed(48.5, F2, 18.7, 1.35, { sheet: 'stripped', rails: 'down', pole: false, seed: 141 }); K.locker(47.6, F2, 20.4, 0.5, { fallen: true }); K.chair(50.4, F2, 19.6, 1.1, { tipped: true }); K.gurney(43.4, F2, 18.5, 0.5, { tipped: true });
  K.twinFlood(46, F2 + 2.92, 21, PI, lights, { intensity: 46, range: 12 }); K.redLamp(57, F2 + 2.35, 17.2, W, lights, { intensity: 30, range: 12 }); K.redLamp(35, F2 + 2.35, 18.6, E, lights, { intensity: 24 });
  K.scrawl(57, F2 + 1.7, 19.2, W, 'handSmear', 0.4); K.scrawl(47.2, F2 + 2.2, 13, 0, 'tally', 0.9); K.missingTile(45.3, ceil(2), 16.3); K.hangingTile(51.3, ceil(2), 18.3, 0.8); K.missingTile(38.3, ceil(2), 19.3); K.litter(36, 15.5, 56.5, 20.6, 2, F2, 70, 23);

  // ---------------------------------------------------------------- records: somebody worked it out here
  for (const z of [29.6, 32.1, 34.6, 37.1]) for (const x of [3.2, 9.3]) K.fileShelf(x, F2, z, 0, 2.4, { seed: x * 7 + z, spill: z === 34.6 ? 6 : 2 });
  K.controlDesk(9.6, F2, 39.7, PI, 1.8, { deadOne: 0, chair: false }); K.board(5.4, F2 + 1.62, 41, PI, 'evidence', 2.3); K.table(5.4, F2, 40.35, 0, 1.7, 0.7); K.officeChair(5.2, F2, 39.3, 0.3);
  { const f = K.F(5.4, F2, 40.35, PI); for (let i = 0; i < 14; i++) f.box(-0.65 + (i * 0.37 % 1.3), 0.765 + i * 0.0015, -0.2 + (i * 0.23 % 0.42), 0.21, 0.002, 0.297, M.paper, { ry: i * 1.3, cast: false }); for (let i = 0; i < 6; i++) f.box(-0.62, 0.79 + i * 0.045, 0.02, 0.26, 0.04, 0.32, [M.painted.blue, M.cardboard, M.painted.red][i % 3], { ry: (i % 3 - 1) * 0.12 }); f.cyl(0.2, 0.81, -0.1, 0.04, 0.09, M.plasticWhite, { seg: 14 });
    f.cyl(0.6, 0.77, 0.12, 0.08, 0.02, M.darkSteel, { seg: 20 }); f.pipe([V(0.6, 0.78, 0.12), V(0.68, 1.08, 0.16), V(0.5, 1.26, 0.06)], 0.009, M.darkSteel); f.cyl(0.47, 1.23, 0.04, 0.075, 0.1, M.painted.green, { rz: 0.5, seg: 18 }); f.cyl(0.455, 1.185, 0.035, 0.05, 0.01, M.lampWhite, { rz: 0.5, seg: 14, cast: false });
    lights.add('fluoroWarm', f.world(0.42, 1.12, -0.05), { dir: f.world(-0.1, 0.9, 0.3).sub(f.world(0.42, 1.5, -0.05)), intensity: 16, range: 5, angle: 1.25 }); }
  { const f = K.F(11.9, F2, 37.2, 0.05); f.rbox(0, 0.06, 0, 0.74, 0.1, 1.9, 0.045, M.curtain.green); f.rbox(0, 0.15, -0.72, 0.5, 0.1, 0.32, 0.045, M.linen); f.rbox(0.05, 0.13, 0.35, 0.7, 0.06, 1.0, 0.028, M.curtain.sand, { ry: 0.1 }); for (let i = 0; i < 4; i++) f.cyl(-0.55 + (i % 2) * 0.09, 0.055, -0.4 + i * 0.1, 0.036, 0.11, i % 2 ? M.steel : M.painted.red, { seg: 14 }); }   // a bedroll and empty tins
  K.poster(1, F2 + 1.6, 28.4, E, 'firePlan', 0.6); K.clock(13, F2 + 2.35, 30.5, W); K.twinFlood(7, F2 + 2.92, 27, 0, lights, { intensity: 26 }); K.litter(2, 28, 12.5, 40, 2, F2, 60, 29); K.hangingTile(6.3, ceil(2), 35.3, 0.3);

  // ---------------------------------------------------------------- operating suite
  K.scrubSink(15.4, F2, 27, 0, 3, { gown: true }); K.scrubSink(30.5, F2, 27, 0, 3);
  K.crashCart(26.9, F2, 27.5, 0, { open: 2 }); K.staffLockers(21.3, F2, 27, 0, 4, { open: [1, 3], mat: M.painted.green }); K.board(14, F2 + 1.62, 28.6, E, 'orBoard', 1.4); K.poster(34, F2 + 1.6, 28.6, W, 'hygiene', 0.5);
  for (const [i, x] of [[0, 19], [1, 29]]) {
    K.orTable(x, F2, 36, 0); K.orLamp(x, ceil(2), 36, 0.3 + i * 0.5); lights.add('cold', V(x, ceil(2) - 0.9, 36), { intensity: 60, flicker: i });
    K.anaesthesia(x + 1.5, F2, 33.9, W + 0.5 + i * 0.2, { art: i ? 'vitals' : 'vitalsLive' }); K.instruments(x - 1.35, F2, 36.6, E + 0.1, { mess: true, blood: true }); K.instruments(x - 1.2, F2, 38.4, 0.2, { mess: i === 1 }); K.kickBucket(x + 0.75, F2, 37.2); K.stool(x - 0.9, F2, 35.0, { tipped: i === 0, yaw: 2 }); K.ivPole(x + 0.9, F2, 34.8);
  }
  K.F(19, F2, 36).box(0.05, 0.945, 0.15, 0.34, 0.004, 0.6, M.blood, { cast: false }); K.F(29, F2, 36).box(0, 0.945, 0.1, 0.4, 0.004, 0.8, M.blood, { ry: 0.2, cast: false }); K.restraints(29, F2 + 0.19, 35.9, 0);
  K.gurney(22, F2, 38.7, 0.3, { tipped: true }); K.xrayBox(14, F2, 35.5, E, lights); K.xrayBox(34, F2, 35.0, W); K.rack(16.2, F2, 41, PI, 1.6); K.medCabinet(18.4, F2, 41, PI); K.medCabinet(28.2, F2, 41, PI, { open: true }); K.rack(30.2, F2, 41, PI, 1.6, { art: 'halvardCrate' }); K.wasteBin(22.9, F2, 40.3, PI, { open: true }); K.clock(20.6, F2 + 2.4, 41, PI); K.clock(26.2, F2 + 2.4, 41, PI);
  K.plate(K.F(18.0, F2 + 2.4, 30, PI), 'THEATRE 1', -1.9, 0, 0.012, 0.6, { h: 0.16 }); K.plate(K.F(28.0, F2 + 2.4, 30, PI), 'THEATRE 2', -1.9, 0, 0.012, 0.6, { h: 0.16 });
  K.scrawl(25, F2 + 1.6, 33.6, E, 'handSmear', 0.4); K.twinFlood(25, F2 + 2.92, 27, 0, lights, { intensity: 24 }); K.litter(15, 31, 23.6, 40, 2, F2, 26, 31); K.litter(25.4, 31, 33.4, 40, 2, F2, 26, 32);

  // ---------------------------------------------------------------- gallery: the last watch post
  K.railing([35.05, 37.95], [51.95, 37.95], F2, { glass: true }); K.railing([51.95, 30.05], [51.95, 37.95], F2, { glass: true });
  K.planter(43.4, F2, 32.6, 3.6, 1.0, { trees: [[-1.1, 0, 0.62], [0.9, 0, 0.7]] }); K.waitingSeats(39.2, F2, 34.4, 0, 4); K.waitingSeats(47.4, F2, 34.6, -0.08, 4, { missing: [3] }); K.vending(35.5, F2, 29.2, E, { broken: true, body: M.painted.blue }); K.vending(35.5, F2, 30.2, E, {});
  K.sandbags([48.6, 36.7], [50.8, 36.7], F2, 6); kit.crate(49.9, 35.6, 0.6, 0.3, F2); kit.boxStack(51.1, 28.6, 0.1, F2, 3); K.chair(48.8, F2, 35.6, 0.2); K.table(40.0, F2, 28.0, 0, 1.4, 0.7); K.chair(39.4, F2, 28.9, PI); K.chair(40.8, F2, 29.0, PI - 0.4, { tipped: true });
  { const f = K.F(35, F2 + 1.85, 34.6, E); f.rbox(0, 0, 0.02, 1.0, 1.24, 0.04, 0.01, M.woodDark); K.art(f, 'founder', 0, 0, 0.042, 0.88, { h: 1.12 }); } K.board(38.0, F2 + 1.62, 27, 0, 'missing', 1.9); K.poster(48.0, F2 + 1.6, 27, 0, 'booster', 0.6); K.firePoint(49.2, F2, 27, 0); K.twinFlood(44.5, F2 + 2.92, 27, 0, lights); K.exitSign(47.0, F2 + 2.75, 29.6, E, { ceil: ceil(2) }); K.litter(36, 28, 51, 37, 2, F2, 36, 37);

  // ================================================================ F0: service tunnel
  const slab = ceil(0);
  K.pipeBank(1.1, 51.9, 22.06, slab, [[0.12, M.painted.green, 0.38], [0.085, M.painted.red, 0.36], [0.06, M.galvanized, 0.34], [0.06, M.painted.blue, 0.34]]); K.cableTray(1.1, 51.9, 25.62, slab - 0.42);
  K.switchboard(14.4, F0, 22, 0, { open: true, dead: true }); K.tug(27.4, F0, 25.2, W, 2); K.cylinders(33.4, F0, 22, 0, 6, { gone: [3] });
  for (const [x, z, y, o] of [[45.0, 22.5, 0, {}], [45.8, 22.5, 0.1, { open: true }], [46.9, 22.9, 0.6, { tipped: true }]]) K.wasteBin(x, F0, z, y, o);
  for (const [i, x] of [43.2, 45.4, 47.6, 49.8].entries()) K.bagged(x, F0, 25.35, E + Math.sin(i * 7) * 0.08, i === 2); K.gurney(38.2, F0, 25.3, E, { bag: true }); K.gurney(36.0, F0, 22.8, E + 0.3, { bag: true }); K.linenCart(7.2, F0, 22.8, 0.2); K.linenCart(8.6, F0, 22.9, -0.1);
  K.plate(K.F(39.0, F0 + 1.9, 26, PI), 'MORTUARY  >', 0, 0, 0.012, 1.0, { h: 0.24, bg: '#22313f', fg: '#e6e3d6' }); K.plate(K.F(13.2, F0 + 1.9, 26, PI), 'PLANT  >', 0, 0, 0.012, 0.9, { h: 0.24, bg: '#22313f', fg: '#e6e3d6' }); K.plate(K.F(5.0, F0 + 1.9, 22, 0), '<  STAIR B', 0, 0, 0.012, 0.9, { h: 0.24, bg: '#22313f', fg: '#e6e3d6' });
  K.redLamp(1, F0 + 2.2, 24, E, lights); K.redLamp(52, F0 + 2.2, 24, W, lights); K.redLamp(24.0, F0 + 2.2, 26, PI, lights, { intensity: 22 }); K.twinFlood(41, F0 + 2.62 + 0.02, 22, 0, lights, { intensity: 24 });
  K.scrawl(18.6, F0 + 1.55, 26, PI, 'handSmear', 0.4); K.scrawl(31.0, F0 + 1.7, 26, PI, 'quiet', 1.8); K.firePoint(11.9 + 8, F0, 22, 0); K.phone(30.6, F0, 22, 0, { off: true }); K.floorLine([[2, 24], [51, 24]], F0, 'yellow', 0.08); K.litter(3, 22.6, 51, 25.4, 0, F0, 46, 41);

  // ---------------------------------------------------------------- plant room (floods in phase 4)
  for (const [x, z] of [[5, 33], [11, 33], [5, 41], [11, 41]]) K.boiler(x, F0, z, 0, { ceilY: slab, mat: x > 8 ? M.painted.gray : M.painted.teal });
  for (const [x, z] of [[19, 31], [22, 31], [25, 31], [19, 41], [22, 41]]) K.pump(x, F0, z, E);
  K.genset(19.4, F0, 36.0, 0, { ceilY: slab, lights });
  for (const z of [30.2, 43.6]) kit.pipeRun(V(1.6, F0 + 2.75, z), V(28.4, F0 + 2.75, z), 0.14, M.painted.green, 3);
  kit.pipeRun(V(1.6, F0 + 2.95, 37), V(28.4, F0 + 2.95, 37), 0.09, M.rusty || M.darkSteel, 3);
  for (const [x, z, t] of [[26.5, 44.5, false], [27.3, 44.2, false], [26.9, 45.3, true]]) kit.drum(x, z, M.painted.yellow, { y: F0, tipped: t, rot: 1 });
  K.switchboard(30, F0, 40.4, W); K.staffLockers(16.4, F0, 47, PI, 5, { open: [2] }); K.table(20.6, F0, 46.5, 0, 1.9, 0.75, { bench: true }); K.firePoint(23.0, F0, 47, PI); K.cylinders(1, F0, 37.0, E, 4); K.redLamp(30, F0 + 2.2, 33.2, W, lights); K.plate(K.F(26.0, F0 + 1.8, 27, 0), 'EAR PROTECTION', 0, 0, 0.012, 0.8, { h: 0.2, bg: '#c79a1c', fg: '#17150e' });

  // ---------------------------------------------------------------- mortuary
  K.morgueCabinet(36, F0, 28.0, 0, 4, 3, { depth: 1.0, open: [[1, 0], [3, 2]] }); K.morgueCabinet(44, F0, 28.0, 0, 4, 3, { depth: 1.0, open: [[0, 1]], empty: true });
  for (const [i, x] of [38, 45].entries()) { K.autopsyTable(x, F0, 34, E, { body: i === 0, blood: i === 1 }); K.orLamp(x, slab, 34, 0.8 + i); lights.add('cold', V(x, slab - 0.95, 34), { intensity: 52, flicker: i }); K.instruments(x + 0.2, F0, 35.3, 0.05, { mess: i === 1, blood: true }); K.kickBucket(x - 0.9, F0, 35.1); K.stool(x + 1.3, F0, 32.9); }
  K.steelBench(43.6, F0, 41, PI, 5.2, { sinks: [-1.7, 0.9], scale: -0.4, jars: 5 }); K.board(31, F0 + 1.65, 32.6, E, 'morgueBoard', 1.6, { tray: true }); K.xrayBox(52, F0, 35.4, W, lights); K.staffLockers(52, F0, 31.2, W, 4, { open: [0], mat: M.painted.gray }); K.rack(48.6, F0, 41, PI, 1.6);
  for (let i = 0; i < 6; i++) K.bagged(32.2 + i * 0.86, F0, 39.7 + Math.sin(i * 5) * 0.08, Math.sin(i * 3) * 0.06, i === 3); K.bagged(32.4, F0, 37.7, E - 0.1); K.gurney(50.4, F0, 37.0, 0.3, { bag: true }); K.gurney(48.7, F0, 30.4, 0.15, { sheet: true }); K.gurney(34.4, F0, 34.0, 0.1, { bag: true });
  K.wasteBin(47.4, F0, 40.3, PI, { open: true, nav: false }); K.basin(50.4, F0, 27, 0); K.exitSign(41, F0 + 2.92, 27, 0, { wall: true }); K.redLamp(31, F0 + 2.35, 38.2, E, lights, { intensity: 22 }); K.clock(40.4, F0 + 2.4, 41, PI); K.missingTile(41.3, slab, 37.3); K.litter(32, 30.5, 51, 40, 0, F0, 34, 43);
}
