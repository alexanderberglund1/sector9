// Marrow Creek dressing: sidewalks with kerbs and gutters, road markings, sodium street lights,
// then yards, cars, fences, trees and landmarks. Coordinates follow the street plan in index.js.
import * as THREE from 'three';
import { TownKit } from '../../world/townprops.js';
import { furnishMarrow } from './interiors.js';

export function dressMarrow(kit, lights, scene) {
  const M = kit.M;
  const yellow = { mat: M.roadPaintYellow, w: 0.1 };

  // ---------------------------------------------------------------- sidewalks (kerb on the road edge)
  // Elm Street (road x 44-52, z 26-80)
  kit.sidewalk(41, 26, 44, 77, 'e');
  kit.sidewalk(52, 26, 55, 45, 'w');
  kit.sidewalk(52, 51, 55, 77, 'w');
  // Birch Lane (road z 45-51, x 52-124)
  kit.sidewalk(55, 42, 121, 45, 's');
  kit.sidewalk(55, 51, 121, 54, 'n');
  // Main Street (road z 80-92)
  kit.sidewalk(1, 77, 44, 80, 's');
  kit.sidewalk(52, 77, 124, 80, 's');
  kit.sidewalk(134, 77, 199, 80, 's');
  kit.sidewalk(1, 92, 124, 95, 'n');
  kit.sidewalk(134, 92, 140, 95, 'n');
  kit.sidewalk(186, 92, 199, 95, 'n');
  // Route 9 (road x 124-134)
  kit.sidewalk(121, 26, 124, 45, 'e');
  kit.sidewalk(121, 51, 124, 77, 'e');
  kit.sidewalk(121, 95, 124, 124, 'e');
  kit.sidewalk(134, 26, 137, 77, 'w');
  kit.sidewalk(134, 128, 137, 137, 'w');
  // Cedar Court (road z 127-133)
  kit.sidewalk(44, 124, 124, 127, 's');
  kit.sidewalk(44, 133, 124, 136, 'n');

  // ---------------------------------------------------------------- markings
  const dbl = (a, b, alongX) => {
    const o = alongX ? [[0, -0.06], [0, 0.06]] : [[-0.06, 0], [0.06, 0]];
    for (const [dx, dz] of o) kit.roadLine([a[0] + dx, a[1] + dz], [b[0] + dx, b[1] + dz], yellow);
  };
  dbl([1.5, 86], [43.5, 86], true); dbl([52.5, 86], [123.5, 86], true); dbl([134.5, 86], [198.5, 86], true);
  dbl([129, 26.5], [129, 79.5], false); dbl([129, 92.5], [129, 136.5], false);
  kit.roadLine([129, 139.5], [129, 158.5], { ...yellow, dash: 3, gap: 6 });
  kit.roadLine([48, 26.5], [48, 79.5], { ...yellow, dash: 3, gap: 6 });
  kit.roadLine([52.5, 48], [123.5, 48], { ...yellow, dash: 3, gap: 6 });
  kit.roadLine([44.5, 130], [123.5, 130], { ...yellow, dash: 3, gap: 6 });
  // Main Street edge lines and the crosswalks at the Route 9 junction and outside the diner
  kit.roadLine([1.5, 80.6], [123.5, 80.6]); kit.roadLine([134.5, 80.6], [198.5, 80.6]);
  kit.roadLine([1.5, 91.4], [123.5, 91.4]); kit.roadLine([134.5, 91.4], [198.5, 91.4]);
  const crosswalk = (x, z0, z1) => { for (let z = z0 + 0.6; z < z1 - 0.6; z += 1.5) kit.roadLine([x - 1.5, z], [x + 1.5, z], { w: 0.5 }); };
  crosswalk(119.5, 80, 92); crosswalk(138.5, 80, 92); crosswalk(81, 80, 92);
  // stop bars where the side streets meet Main Street and Route 9
  kit.roadLine([44.5, 79.2], [47.8, 79.2], { w: 0.4 });
  kit.roadLine([123.2, 48.2], [123.2, 50.6], { w: 0.4 });
  kit.roadLine([123.2, 130.2], [123.2, 132.6], { w: 0.4 });

  // ---------------------------------------------------------------- street lights
  // the town grid is failing: many heads are dead, a few keep cycling (dying HPS lamps)
  const street = (x, z, yaw, state) => {
    const zl = lights.lampMat(x, z, 'street', 'lensSodium');
    const own = state ? zl.clone() : null;
    if (own) own.userData = { ...zl.userData };
    const { pos, dir } = kit.streetLight(x, z, yaw, own || zl);
    lights.add('street', pos, { dir, off: state === 'dead', flicker: state === 'flicker' ? 1 : 0, emissive: own || undefined });
  };
  const N = Math.PI / 2, S = -Math.PI / 2, E = 0, Wd = Math.PI;   // arm direction (+z, -z, +x, -x)
  // Main Street
  for (const [x, st] of [[12], [34, 'dead'], [62], [90, 'flicker'], [116], [142, 'dead'], [170], [194, 'dead']]) street(x, 79.35, N, st);
  for (const [x, st] of [[23, 'dead'], [48], [76, 'dead'], [104], [152], [180, 'flicker']]) street(x, 92.65, S, st);
  // Elm Street, Birch Lane
  for (const [z, st] of [[32], [56, 'dead'], [72]]) street(43.35, z, E, st);
  for (const [x, st] of [[66, 'dead'], [90], [114, 'flicker']]) street(x, 44.35, N, st);
  // Route 9
  for (const [z, st] of [[36], [64, 'dead'], [104], [120, 'dead']]) street(123.35, z, E, st);
  for (const [z, st] of [[50, 'dead'], [132]]) street(134.65, z, Wd, st);
  // Cedar Court
  for (const [x, st] of [[54, 'dead'], [82], [110]]) street(x, 126.35, N, st);
  // perimeter service road (a lone working head outside the culvert)
  street(30, 18.6, N);

  // ================================================================ town dressing
  const T = new TownKit(kit), P = M.painted;
  const walk = (x0, z0, x1, z1) => kit.sidewalk(x0, z0, x1, z1, '', { h: 0.12 });

  // ---------------------------------------------------------------- Halvard perimeter
  // storm culvert: headwall and wing walls at the outfall, a bent grate at the Halvard end
  kit.box(22.5, 2.35, 19.12, 6.4, 0.75, 0.25, M.foundation, { col: false });
  kit.box(22.5, 3.0, 19.05, 7.2, 0.16, 0.5, M.foundation, { col: false });
  for (const k of [-1, 1]) {
    const x = 22.5 + k * 4.1;
    kit.box(x, 0, 20.3, 0.35, 2.2, 2.6, M.foundation, { rot: k * 0.45, kind: 'concrete' });
    kit.box(x + k * 0.5, 0, 21.8, 0.35, 1.2, 1.2, M.foundation, { rot: k * 0.45, kind: 'concrete' });
  }
  for (let x = 20.15; x < 25; x += 0.16) {
    const bent = x > 22.4 && x < 23.6;
    kit.box(x, 0, 3.08, 0.035, bent ? 1.3 : 2.35, 0.035, M.rusty, { col: false, rot: bent ? { x: 0.55, y: 0, z: 0 } : 0 });
  }
  for (const y of [0.3, 1.2, 2.2]) kit.box(22.5, y, 3.08, 4.9, 0.06, 0.05, M.rusty, { col: false });
  kit.box(22.5, 0.005, 12, 2.2, 0.02, 14, M.floorConcreteWet, { col: false, cast: false });   // trickle channel
  // chain-link security fence with barbed wire, the sealed Route 9 gate, a collapsed section
  T.chainlink([1, 17.5], [19, 17.5], { wire: true });
  T.chainlink([26, 17.5], [90, 17.5], { wire: true });
  T.chainlink([97, 17.5], [124, 17.5], { wire: true });
  T.chainlink([124, 17.5], [134, 17.5], { h: 2.2 });                 // the gate, chained shut
  for (const x of [124, 134]) kit.box(x, 0, 17.5, 0.2, 2.7, 0.2, M.galvanized);
  kit.box(129, 0.9, 17.42, 0.25, 0.3, 0.08, M.darkSteel, { col: false });
  T.chainlink([134, 17.5], [199, 17.5], { wire: true });
  // the collapsed section: panels flattened toward the town, posts bent
  kit.box(93.5, 0.05, 18.9, 7, 0.01, 2.4, M.chainlink, { rot: { x: -0.08, y: 0, z: 0 }, col: false, tile: M.chainlink.userData.tile, uvo: 0 });
  for (const x of [90.4, 93.5, 96.6]) kit.box(x, 0, 18.2, 0.07, 1.9, 0.07, M.galvanized, { rot: { x: 0.9 + (x % 2) * 0.2, y: 0, z: 0.1 }, col: false });
  kit.sign(60, 1.6, 17.44, Math.PI, 'HALVARD BIOSCIENCES\nRESTRICTED AREA', { bg: '#e8e4d8', fg: '#8a1712', pw: 1.4, ph: 0.6, w: 512, h: 220, size: 54 });
  kit.sign(160, 1.6, 17.44, Math.PI, 'NO TRESPASSING\nPROPERTY OF HALVARD', { bg: '#e8e4d8', fg: '#1a1a1a', pw: 1.4, ph: 0.6, w: 512, h: 220, size: 54 });
  // grounds inside the fence
  for (const [x, z] of [[8, 6], [13, 12], [33, 5], [41, 13], [52, 7], [94, 6], [104, 12], [115, 5], [152, 4], [166, 11], [178, 5], [190, 12], [196, 4]]) T.conifer(x, z, { h: 9 + (x % 5) });

  // ---------------------------------------------------------------- Elm Street
  T.picket([40.6, 28.5], [40.6, 39], { gaps: [[4.2, 6.4]] });
  T.picket([40.6, 45.5], [40.6, 57], { gaps: [[4.4, 6.6]] });
  walk(38.6, 33, 41, 34); walk(38.6, 50.4, 41, 51.6);
  T.mailbox(40.25, 35.3, 0, P.dark); T.mailbox(40.25, 52.4, 0, P.gray);
  T.tree(38.6, 30.4); T.tree(38.8, 55.2, { h: 4.8 });
  T.car(38.5, 41, 0, { paint: P.blue, seed: 3 });
  T.bin(37.2, 43.4, 0.1, M.painted.green); T.bin(38.0, 43.5, -0.05, M.plasticBlack, true);
  T.privacy([21, 28], [21, 37]); T.privacy([21, 47], [21, 56]);
  T.hedge(6, 41, 18, 42.2, 1.1);
  T.tree(12, 44.5, { h: 5 }); T.tree(3, 40); T.conifer(3.5, 58, { h: 10 });
  // east side
  walk(55, 32.4, 57.4, 33.6);
  T.mailbox(55.45, 35, Math.PI, P.red);
  T.tree(57.2, 29.2); T.tree(73.6, 33, { h: 5 });
  T.car(57.5, 39.3, Math.PI / 2, { kind: 'pickup', paint: P.red, seed: 5 });
  // utility poles behind the east sidewalk
  T.poleRun([[55.6, 27], [55.6, 55], [55.6, 75]], Math.PI / 2, { transformers: [1] });

  // ---------------------------------------------------------------- Birch Lane
  T.picket([73, 41.6], [86, 41.6], { gaps: [[7.2, 8.8]] });
  T.picket([91, 41.6], [120, 41.6], { gaps: [[5.2, 6.8], [21.2, 22.8]] });
  walk(80.2, 40.6, 81.8, 41.6); walk(96.2, 40.6, 97.8, 41.6); walk(112.2, 40.6, 113.8, 41.6);
  for (const [x, m] of [[83, P.gray], [99.4, P.dark], [115.5, P.green]]) T.mailbox(x, 41.2, Math.PI / 2, m);
  T.car(88.5, 39.5, Math.PI / 2, { paint: P.cream, seed: 8 });
  T.tree(75, 40.2, { h: 4.6 }); T.tree(104.5, 40, { h: 5.2 }); T.tree(119.4, 34);
  T.poleRun([[74, 41.2], [98, 41.2], [120.4, 41.2]], 0, { transformers: [2] });
  // south side
  T.car(88, 56.7, -Math.PI / 2 + 0.06, { kind: 'wagon', paint: P.green, seed: 11 });
  T.bin(90.4, 55, 0, M.plasticBlack); T.bin(107, 55.2, 0.3, P.green, true);
  T.tree(105.8, 61, { h: 4 }); T.hedge(91, 54.6, 95.4, 55.4, 0.9); T.hedge(97.6, 54.6, 102, 55.4, 0.9);
  T.privacy([86, 58], [86, 65]); T.privacy([104.5, 57.5], [104.5, 65]);

  // ---------------------------------------------------------------- St. Brendan's
  T.steeple(144, 35, 150, 41, 14, 9, M.roof.black);
  // graveyard south of the nave, behind a low wall
  const r = (s) => { const x = Math.sin(s * 91.7) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < 26; i++) {
    const gx = 152 + (i % 9) * 2.1 + (r(i) - 0.5) * 0.3, gz = 55.5 + Math.floor(i / 9) * 2.4 + (r(i + 7) - 0.5) * 0.3;
    const tall = r(i + 3) < 0.25;
    kit.box(gx, 0, gz, tall ? 0.36 : 0.62, tall ? 1.4 : 0.75 + r(i) * 0.3, 0.14, M.foundation, { rot: (r(i + 11) - 0.5) * 0.2, kind: 'concrete' });
    if (tall) kit.box(gx, 1.0, gz, 0.7, 0.12, 0.14, M.foundation, { rot: (r(i + 11) - 0.5) * 0.2, col: false });
  }
  kit.box(161, 0, 53.4, 22, 0.7, 0.35, M.facade.brickDark, { kind: 'concrete' });
  T.tree(141, 30, { h: 6, r: 0.32 }); T.tree(176, 54, { h: 5.5 }); T.conifer(176, 30, { h: 11 }); T.conifer(140, 58, { h: 9 });
  T.car(140, 47, 0.08, { paint: P.dark, seed: 21 });
  kit.sign(143.2, 1.3, 47.0, -Math.PI / 2, 'ST. BRENDAN\'S\nSUNDAY MASS 9 AM\nGOD IS OUR REFUGE', { bg: '#2b2420', fg: '#e8e0c8', pw: 1.8, ph: 1.1, w: 512, h: 320, size: 56 });
  kit.box(143.2, 0, 47.0, 0.12, 0.8, 1.9, M.woodDark, { col: false });
  T.picket([182.5, 28], [182.5, 63], { mat: M.trim.white, gaps: [[6, 8], [27, 29]] });

  // ---------------------------------------------------------------- Main Street
  // parked along the kerbs, abandoned mid-road, the police roadblock at the Route 9 junction
  T.car(19, 81.7, 0, { paint: P.gray, seed: 31 });
  T.car(64, 81.8, Math.PI, { kind: 'pickup', paint: P.blue, seed: 32 });
  T.car(100.5, 85.5, 0.55, { paint: P.white, seed: 33, doorOpen: 1 });
  T.car(150, 90.4, Math.PI, { kind: 'wagon', paint: P.yellow, seed: 34, broken: true });
  T.car(171, 81.6, 0, { paint: P.red, seed: 35, flat: true });
  T.car(115.8, 84.6, 1.2, { paint: P.white, police: true, seed: 36 });
  T.car(116.5, 89.6, -1.0, { paint: P.white, police: true, seed: 37, doorOpen: -1 });
  for (const [x, z, a] of [[119.2, 81.4, 1.57], [119.3, 87.2, 1.4], [113, 91.2, 0.2]]) {   // sawhorse barricades
    const c = Math.cos(a), s = Math.sin(a);
    kit.box(x, 0.85, z, 2.2, 0.22, 0.05, M.hazard, { rot: a, col: false });
    for (const k of [-0.9, 0.9]) kit.box(x + c * k, 0, z - s * k, 0.06, 0.85, 0.5, M.painted.white, { rot: a, col: false });
    T.colLine([x - c * 1.1, z + s * 1.1], [x + c * 1.1, z - s * 1.1], 1.0, 0.1, 'wood');
  }
  for (const x of [8, 52, 96, 160]) T.bin(x, 78.2, 0, M.plasticBlack);
  T.hydrant(46.5, 78.6); T.hydrant(86, 93.6); T.hydrant(140.5, 78.4);
  for (const x of [26.6, 74.4]) { kit.box(x, 0.15, 78.7, 1.6, 0.06, 0.45, M.woodDark, { col: false }); for (const k of [-0.7, 0.7]) kit.box(x + k, 0.15, 78.7, 0.06, 0.4, 0.42, M.darkSteel, { col: false }); kit.box(x, 0.55, 78.9, 1.6, 0.35, 0.05, M.woodDark, { col: false }); }

  // ---------------------------------------------------------------- gas station
  T.gasCanopy(142, 100, 160, 112, 'QUIK-STOP', P.red);
  T.priceSign(139.6, 96.6, 0, 'QUIK-STOP');
  T.car(148.5, 103.8, Math.PI / 2, { paint: P.green, seed: 41, doorOpen: 1 });
  T.car(163, 118, 0.3, { kind: 'pickup', paint: P.gray, seed: 42 });
  kit.box(164.4, 0, 112.5, 1.2, 1.9, 0.8, P.blue, { kind: 'metal' });   // ice chest / propane cage
  for (let i = 0; i < 3; i++) kit.cyl(163.1 + i * 0.5, 0, 112.5, 0.18, 0.9, M.painted.white, { seg: 12, col: false });
  T.bin(165, 106.5, 0, M.plasticBlack);
  // the fuel tanker parked across the south forecourt (its own group: chapter 1 blows it up)
  kit.marks = kit.marks || {};
  kit.marks.tanker = T.detached(scene, () => T.tanker(147.5, 120.5, 0, { cab: M.painted.red }));
  // the police station's backup generator in the alley behind it
  kit.marks.policeGen = T.generator(100.5, 110.75, 0);

  // ---------------------------------------------------------------- interiors
  furnishMarrow(kit);

  // ---------------------------------------------------------------- south side, Cedar Court, park
  T.car(62, 90.6, Math.PI, { paint: P.blue, seed: 51 });
  kit.box(52, 0, 94.1, 0.1, 2.9, 0.1, M.galvanized, { col: false });   // flag pole outside the post office
  kit.box(52.35, 2.3, 94.1, 0.6, 0.5, 0.01, P.red, { col: false, cast: false });
  T.picket([46, 123.6], [60, 123.6], { gaps: [[6, 8]] });
  T.picket([82, 123.6], [114, 123.6], { gaps: [[6, 8], [24, 26]] });
  walk(52.2, 122.6, 53.8, 123.6); walk(70.8, 122.6, 72.2, 123.6); walk(88.2, 122.6, 89.8, 123.6); walk(106.2, 122.6, 107.8, 123.6);
  T.car(62, 121.5, Math.PI / 2, { kind: 'wagon', paint: P.red, seed: 61 });
  for (const [x, m] of [[55, P.gray], [73.5, P.dark], [91, P.green], [109, P.gray]]) T.mailbox(x, 123.25, -Math.PI / 2, m);
  T.tree(47.2, 121.4); T.tree(81.5, 121.6, { h: 5 }); T.tree(99.5, 121, { h: 4.4 }); T.tree(114.5, 118);
  T.poleRun([[45, 123.3], [67, 123.3], [87, 123.3], [111, 123.3]], 0, { transformers: [1] });
  T.hedge(78, 112, 79.2, 120, 1.3);
  // Memorial Park: paths, a monument, benches, old trees
  walk(4, 115, 40, 117); walk(20, 97, 22, 135);
  kit.box(21, 0.12, 116, 2.4, 0.4, 2.4, M.foundation, { kind: 'concrete' });
  kit.box(21, 0.52, 116, 1.3, 0.5, 1.3, M.foundation);
  kit.box(21, 1.02, 116, 0.7, 3.6, 0.7, M.foundation);
  kit.sign(21, 1.6, 116.37, 0, 'IN MEMORY OF\nTHE MEN OF\nMARROW CREEK', { bg: '#7a786f', fg: '#2a2825', pw: 0.6, ph: 0.5, w: 256, h: 220, size: 34 });
  for (const [x, z] of [[8, 100], [32, 99], [12, 108], [30, 110], [6, 124], [16, 130], [34, 126], [38, 134], [26, 103]]) T.tree(x, z, { h: 5 + (x % 3), r: 0.28 });
  for (const [x, z] of [[4, 134], [10, 96.5], [39, 118], [3, 110]]) T.conifer(x, z, { h: 11 });
  for (const [x, z, a] of [[16, 113.8, 0], [26, 113.8, 0], [18.6, 106, Math.PI / 2], [23.4, 126, -Math.PI / 2]]) {
    const c = Math.cos(a), s = Math.sin(a);
    kit.box(x, 0.42, z, 1.8, 0.05, 0.5, M.woodDark, { rot: a, col: false });
    kit.box(x - s * 0.22, 0.6, z - c * 0.22, 1.8, 0.4, 0.05, M.woodDark, { rot: a, col: false });
    for (const k of [-0.75, 0.75]) kit.box(x + c * k, 0, z - s * k, 0.06, 0.45, 0.5, M.darkSteel, { rot: a, col: false });
    T.colLine([x - c * 0.9, z + s * 0.9], [x + c * 0.9, z - s * 0.9], 0.45, 0.25, 'wood');
  }

  // ---------------------------------------------------------------- Route 9: the evacuation jam
  for (const [x, z, a, o] of [
    [126.6, 98, -1.57, { paint: P.gray }], [131.4, 104, -1.62, { kind: 'pickup', paint: P.dark }],
    [126.4, 109, -1.5, { kind: 'wagon', paint: P.blue, doorOpen: -1 }], [131.6, 113.5, -1.57, { paint: P.cream, broken: true }],
    [126.8, 119, -1.4, { paint: P.red, doorOpen: 1 }], [131.2, 124, -1.66, { kind: 'pickup', paint: P.green }],
    [127.2, 129.5, -1.2, { paint: P.white, flat: true }], [131.5, 133.6, -1.57, { kind: 'wagon', paint: P.gray, broken: true }],
  ]) T.car(x, z, a, { seed: Math.floor(z), ...o });
  T.poleRun([[137.6, 28], [137.6, 52], [137.6, 74]], Math.PI / 2, { transformers: [0] });

  // ---------------------------------------------------------------- the quarantine line
  // wire mesh over the HESCO fill, cell seams every 1.07 m, razor wire on the town side
  for (const [x0, x1] of [[1, 123], [135, 199]]) {
    for (const [z, out] of [[137, -1], [139, 1]]) {
      kit.box((x0 + x1) / 2, 0, z + out * 0.012, x1 - x0, 2.4, 0.004, M.chainlink, { col: false, cast: false, tile: M.chainlink.userData.tile, uvo: 0 });
      for (let x = x0 + 0.02; x <= x1; x += 1.07) kit.box(x, 0, z + out * 0.02, 0.03, 2.42, 0.03, M.galvanized, { col: false, cast: false });
    }
    T.razorWire([x0 + 1, 136.35], [x1 - 1, 136.35]);
  }
  kit.sign(118, 1.5, 136.96, Math.PI, 'MILITARY QUARANTINE\nNO ENTRY BEYOND THIS POINT\nDEADLY FORCE AUTHORIZED', { bg: '#e6e2d2', fg: '#8a1510', pw: 2.2, ph: 1.0, w: 768, h: 350, size: 60 });
  kit.sign(140, 1.5, 136.96, Math.PI, 'CHECKPOINT 4\nSTOP  -  SHOW HANDS', { bg: '#e6e2d2', fg: '#1a1a1a', pw: 1.8, ph: 0.8, w: 640, h: 284, size: 64 });
  // gate: the barrier arm is up, a chicane of jersey barriers behind it
  kit.box(123.6, 0, 139.7, 0.3, 1.1, 0.3, M.painted.white, { kind: 'metal' });
  kit.box(124.9, 1.6, 139.7, 3.4, 0.14, 0.1, M.hazard, { rot: { x: 0, y: 0, z: 1.05 }, col: false });
  T.jersey(127, 142.5, 0); T.jersey(131.5, 146.5, 0); T.jersey(127, 150.5, 0);
  T.sandbags([120.5, 145], [123.6, 145]); T.sandbags([134.6, 145], [137.8, 145]);
  T.sandbags([109.5, 147], [109.5, 152], 4); T.sandbags([88, 143.5], [94, 143.5], 4);
  for (const [x, z] of [[112, 146], [158, 141.5]]) kit.box(x, 0, z, 1.0, 0.9, 0.6, M.painted.green, { kind: 'metal' });   // ammo crates
  {
    const a = T.lightTower(112.5, 141.6, 0, Math.PI / 2 + 0.25);
    lights.add('mast', a.pos, { dir: a.dir });
    const b = T.lightTower(146.5, 141.6, 0, Math.PI / 2 - 0.3);
    lights.add('mast', b.pos, { dir: b.dir });
  }

  // ---------------------------------------------------------------- the woods around town
  T.treeLine(-26, -26, -3, 186, 5);
  T.treeLine(203, -26, 226, 186, 5);
  T.treeLine(-3, -26, 203, -3, 5);
  T.treeLine(-3, 163, 203, 186, 5);
  return new THREE.Group();
}
