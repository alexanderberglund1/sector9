// Marrow Creek interiors: what the enterable buildings hold. Coordinates are world metres (cell
// i spans [i, i + 1]); every layout keeps doors, windows and the walk lines between them clear.
import { InteriorKit } from '../../world/interiors.js';

export function furnishMarrow(kit) {
  const I = new InteriorKit(kit), M = kit.M, U = M.uph;
  const PI = Math.PI, E = PI / 2, W = -PI / 2;   // yaw: 0 faces south (+z), PI north, E east, W west

  // ---------------------------------------------------------------- 14 Elm Street (x 25-35, z 47-55)
  // north room: living room; south room: kitchen and dining, back door to the yard
  I.rug(27.4, 49.0, 0, 3.0, 2.2, M.carpet.red);
  I.sofa(27.4, 50.45, PI, U.green, 2.2);
  I.coffeeTable(27.4, 49.0, 0);
  I.armchair(25.6, 48.2, E + 0.3, U.beige);
  I.tvStand(27.2, 47.3, 0, true);
  I.bookshelf(33.5, 47.2, 0);
  I.woodChair(31.6, 49.6, 1.1, true);
  I.counterRun(27.0, 54.65, PI, 2.4, { sink: -0.4, stove: 0.8 });
  I.fridge(28.75, 54.6, PI, true);
  I.diningTable(32.0, 53.3, 0, 1.4, 0.85, 4, 0.4);

  // ---------------------------------------------------------------- 9 Elm Street (x 61-70, z 29-37)
  // west room: living room off the front door; east room: bedroom
  I.rug(63.0, 31.6, 0, 2.6, 1.8, M.carpet.beige);
  I.sofa(63.0, 29.5, 0, U.brown, 2.0);
  I.coffeeTable(63.0, 31.2, 0, 1.0, 0.55);
  I.tvStand(63.0, 36.7, PI, true);
  I.armchair(61.6, 35.6, E + 0.4, U.red);
  I.bed(68.2, 30.1, 0, 1.4, U.blue);
  I.dresser(68.0, 36.65, PI, 1.0);
  I.woodChair(66.6, 32.8, -0.4);

  // ---------------------------------------------------------------- 31 Birch Lane (x 75-84, z 58-64), one open room
  I.rug(77.8, 60.8, E, 2.4, 2.0, M.carpet.green);
  I.sofa(75.5, 60.8, E, U.gray, 2.0);
  I.coffeeTable(77.0, 60.8, E, 1.0, 0.55);
  I.armchair(77.6, 63.3, PI, U.brown);
  I.counterRun(81.4, 63.65, PI, 3.0, { sink: 0.4, stove: -0.9 });
  I.fridge(83.45, 63.6, PI);
  I.diningTable(81.2, 60.6, 0, 1.4, 0.85, 4, 0.5);
  I.bookshelf(83.65, 58.9, W, 0.9, 1.7);

  // ---------------------------------------------------------------- Corner Market (x 29-40, z 67-76)
  I.counter(30.6, 74.3, PI, 2.4, { drawerOpen: true });
  I.gondola(34.0, 70.6, E, 4.0, 1.5, 0.45);
  I.gondola(37.2, 70.6, E, 4.0, 1.5, 0.35);
  I.coolers(31.0, 67.4, 0, 3);
  I.wallShelf(39.75, 73.6, W, 2.6, 1.9, 0.4);

  // ---------------------------------------------------------------- Ray's Diner (kitchen z 67-69, dining z 70-76)
  I.counter(79.0, 70.62, 0, 6.0, { front: M.vinylRed, top: M.laminate, registerAt: 2.5 });
  for (let x = 76.5; x <= 81.6; x += 1.0) I.stool(x, 71.45, x === 78.5 || x === 80.5);
  I.booth(76.9, 74.88, E, M.vinylRed);
  I.booth(84.6, 74.88, E, M.vinylRed);
  I.booth(84.6, 71.9, E, M.vinylRed);
  I.woodChair(82.6, 72.6, 2.2, true);
  I.counterRun(79.3, 67.35, 0, 4.4, { sink: -1.3, stove: 0.9, top: M.steel, front: M.steel });
  I.fridge(85.9, 67.4, 0, true);

  // ---------------------------------------------------------------- Marrow Pharmacy (front z 71-76, dispensary z 67-70)
  I.counter(95.4, 72.25, 0, 3.4, { front: M.laminate, top: M.laminateDark });
  I.gondola(99.6, 73.6, E, 3.0, 1.4, 0.3);
  I.gondola(102.6, 73.6, E, 3.0, 1.4, 0.25);
  I.wallShelf(91.25, 73.6, E, 4.0, 1.9, 0.3);
  I.wallShelf(95.8, 67.25, 0, 5.0, 2.0, 0.25);
  I.wallShelf(100.8, 67.25, 0, 3.6, 2.0, 0.35);
  I.fileCabinet(92.0, 69.35, PI, true);

  // ---------------------------------------------------------------- Marrow Creek Police (west x 87-98, east x 99-117, z 97-109)
  // east: lobby counter, bullpen, lockers; the armory walled off in the south-east corner (index.js)
  I.counter(101.5, 100.6, PI, 3.2, { front: M.laminateDark, top: M.laminate, register: false });
  for (const [x, z, a] of [[106.5, 100.8, 0], [106.5, 104.6, PI], [110.5, 100.8, 0.15]]) { I.officeDesk(x, z, a); kit.monitor(x - 0.3, 0.76, z - 0.1 * Math.cos(a), a + PI); kit.chair(x + 0.1, z - 0.75 * Math.cos(a), a + PI, a === 0.15); }
  kit.locker(108.5, 108.4, PI, 5, 'blue');
  I.fileCabinet(116.4, 98.6, W); I.fileCabinet(116.4, 99.2, W, true);
  I.fileCabinet(99.6, 107.9, E);
  // west: records and the holding cells (bars at x 92.5, cots behind)
  I.bars(92.5, 101.0, 92.5, 104.95, 2.6, 1.5, true);
  I.bars(92.5, 104.95, 92.5, 108.9, 2.6, 1.5, false);
  I.bars(87.0, 104.95, 92.5, 104.95, 2.6, null);
  I.cot(88.0, 102.9, 0); I.cot(88.0, 107.0, 0);
  I.officeDesk(95.0, 98.6, PI);
  I.fileCabinet(97.4, 103.0, W); I.fileCabinet(97.4, 103.6, W, true); I.fileCabinet(97.4, 104.2, W);
  // the armory (x 112-117, z 104-109)
  I.gunRack(114.5, 108.55, PI, 0.75);
  I.gunRack(116.55, 105.6, W, 0.85);
  kit.crate(113.0, 105.0, 0.8, 0.2); kit.crate(113.1, 105.0, 0.55, 0.5, 0.76);

  // ---------------------------------------------------------------- Quik-Stop (x 167-183, z 99-109)
  I.counter(170.0, 107.2, PI, 3.0, { drawerOpen: true });
  I.gondola(175.0, 102.6, E, 4.0, 1.4, 0.4);
  I.gondola(178.5, 102.6, E, 4.0, 1.4, 0.3);
  I.coolers(182.6, 103.6, W, 4);
  I.wallShelf(174.0, 99.25, 0, 3.0, 1.8, 0.35);
  I.wallShelf(181.0, 108.75, PI, 2.4, 1.8, 0.5);

  // ---------------------------------------------------------------- St. Brendan's (x 151-171, z 37-51), the aisle on z 43-45
  for (let x = 153.2; x < 166; x += 1.35) {
    const b = x > 160 && x < 162;
    I.pew(x, 40.6, E, 3.8, b);
    I.pew(x, 47.4, E, 3.8, false);
  }
  kit.box(168.6, 0, 44.0, 0.9, 1.0, 2.2, M.woodDark, { kind: 'wood' });                       // altar
  kit.box(168.6, 1.0, 44.0, 1.0, 0.02, 2.3, M.paper, { col: false, cast: false });            // altar cloth
  kit.box(167.2, 0, 41.2, 0.5, 1.1, 0.45, M.woodDark, { kind: 'wood', rot: 0.3 });            // lectern
  for (const z of [42.9, 45.1]) kit.cyl(168.6, 1.02, z, 0.04, 0.32, M.enamel, { col: false, seg: 10 });   // candles

  // ---------------------------------------------------------------- 6 Cedar Court (x 67-76, z 113-119), one room
  I.bed(74.6, 114.1, 0, 1.4, U.red);
  I.dresser(71.9, 113.3, 0, 1.0);
  I.sofa(67.5, 116.2, E, U.beige, 2.0);
  I.coffeeTable(69.0, 116.2, E, 0.9, 0.5);
  I.counterRun(73.5, 118.6, PI, 2.0, { sink: 0.3, uppers: false });
}
