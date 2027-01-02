// Pier 9: everything that stands on the layout of index.js: containers, machines, the checkpoint, the
// fronts of the buildings, what is painted on the ground and what lies on the horizon.
import * as THREE from 'three';
import { PortKit } from '../../world/portprops.js';
import { PORT } from '../../world/portart.js';
import { rng } from '../../world/props.js';
import { MetroKit, CAR } from '../../world/metroprops.js';
import { TownKit } from '../../world/townprops.js';
import { Fire } from '../../world/fire.js';
import { Afloat, Tarp } from '../../world/storm.js';
import { C, OFFICE, TRACK, STACKS, TOPS, SEA } from './index.js';
import { horizon } from './horizon.js';
import { setPieces } from './events.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

export function dressPier9(kit, lights) {
  const M = kit.M, P = new PortKit(kit), K = new MetroKit(kit), T = new TownKit(kit), Z = kit.level.map.zones, zn = (k) => Z.find((q) => q.key === k);
  for (const [k, m] of Object.entries({ laminate: M.plasticCream, scrubs: M.fabric, plasticBlue: M.painted.blue, steel: M.galvanized, linen: M.fabric, ivBag: M.plasticCream, ivLine: M.plasticCream, coping: M.galvanized, hvac: M.port.cream, hvacDark: M.port.dark, finCoil: M.darkSteel })) M[k] ||= m;
  /** a sign from portart.js on a wall: w wide, +z of yaw is out; o.back: a steel plate behind it */
  const sign = (key, x, y, z, yaw, w, o = {}) => { const f = K.F(x, y, z, yaw), h = w * PORT[key][2] / PORT[key][1]; if (o.back !== false) f.box(0, 0, 0.015, w + 0.03, h + 0.03, 0.03, M.galvanized, { cast: false }); K.art(f, PORT[key], 0, 0, 0.034, w, { id: 'p_' + key }); };
  /** a navigation light: one flash of `on` seconds every `per`, on a battery of its own */
  const blink = (base, per, on, k = 1, at = per * 0.37) => { const m = base.clone(); m.name = 'blink'; kit.dynamic.push({ update(dt, t) { const q = (t + at) % per; m.emissiveIntensity = base.emissiveIntensity * k * (0.015 + (q < on ? Math.min(1, q / 0.12) * Math.min(1, (on - q) / 0.25) : 0)); } }); return m; };
  const paper = (key, x, y, z, yaw, w, tilt = 0.02) => K.art(K.F(x, y, z, yaw), PORT[key], 0, 0, 0.012, w, { id: 'p_' + key, rz: tilt });

  // ------------------------------------------------------------------ containers
  STACKS.forEach((s, i) => { if (!s.wreck) P.stack({ ...s, tanks: i % 4 === 1 ? 0.45 : 0 }); });
  for (const t of TOPS) if (!t.wreck) P.stack(t);
  // the boxes that came down across the lanes
  P.container(56.6, 0, 46.5, 0.03, 6.06, 'maroon'); P.container(54.9, 0.05, 46.3, -0.06, 6.06, 'gray', { roll: 0.14 }); P.plates(54, 44, 58, 49, C);
  P.container(72.9, 0, 46.3, -0.04, 6.06, 'orange'); P.container(71, 0, 46.6, 0.05, 6.06, 'navy', { roll: -0.06 }); P.plates(70, 44, 74, 49, C);
  P.container(87.3, 0, 46.6, 0.05, 6.06, 'blue'); P.container(89.1, 0.05, 46.3, -0.07, 6.06, 'green', { roll: 0.2 }); P.container(88.1, 2.62, 46.5, 0.3, 6.06, 'red', { roll: 0.07, pitch: 0.05 });
  P.container(72.8, 0, 69.5, 0.04, 6.06, 'cream'); P.container(70.95, 0, 69.5, -0.03, 6.06, 'red'); P.plates(70, 67, 74, 72, C);

  P.yardRamp(zn('ramp'));
  P.rail([74, 41], [77, 41], C); P.rail([74, 41], [74, 44], C);
  P.steelStair(zn('stairB')); P.steelStair(zn('stairD1')); P.steelStair(zn('stairD2'));
  P.rail([86, 69], [89, 69], C); P.rail([89, 69], [89, 70], C); P.rail([89, 72], [89, 74], C); P.rail([86, 74], [89, 74], C);
  // crane control: a console under a small roof, rails on the water side
  P.rail([74, 72], [78, 72], 2 * C); P.rail([78, 72], [78, 74], 2 * C); P.rail([78, 74], [81, 74], 2 * C);
  kit.box(79.5, 0, 73, 2.9, 2 * C - 0.08, 1.9, M.port.grey, { tile: 3 }); P.plates(78, 72, 81, 74, 2 * C); P.rail([86, 67], [86, 69], 2 * C);
  { const f = P.F(79.5, 0, 73.95, 0); for (const u of [-0.95, 0, 0.95]) { P.louvre(f, u, 1.0, 0.7, 0.9); f.box(u, 2.9, 0.01, 0.86, 2.2, 0.03, M.port.grey); f.box(u + 0.32, 2.9, 0.04, 0.03, 0.22, 0.03, M.stainless, { cast: false }); } sign('volts', 79.5, 4.5, 73.96, 0, 0.5); }
  P.prop('desk', 78, 2 * C, 70.9, 0, 0.95, 0.38, 1.1);
  for (const [x, z] of [[76.2, 69.6], [79.8, 69.6], [76.2, 71.5], [79.8, 71.5]]) { kit.box(x, 2 * C, z, 0.08, 2.5, 0.08, M.galvanized, { col: false }); kit.box(x, 2 * C, z, 0.24, 0.02, 0.24, M.galvanized, { col: false, cast: false }); }
  kit.box(78, 2 * C + 2.5, 70.5, 4.2, 0.08, 2.6, M.corrugated.gray, { rot: { x: 0.08, y: 0, z: 0 }, col: false, tile: 2.4 });
  for (const z of [69.6, 71.5]) kit.box(78, 2 * C + 2.38, z, 4.0, 0.1, 0.06, M.galvanized, { col: false });
  sign('crane', 78, 2 * C + 2.1, 69.57, PI, 1.5); kit.chair(77.2, 69.3, 0.4, true);

  // ------------------------------------------------------------------ rail terminal: the wrecked train
  const red = (x, y, z, top) => { lights.add('emergency', V(x, y, z), {}); const f = K.F(x, top, z); f.cyl(0, -0.03, 0, 0.11, 0.06, M.port.dark, { seg: 18 }); f.cyl(0, -0.12, 0, 0.075, 0.13, M.lampRed, { seg: 16, cast: false }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; f.tube(V(Math.cos(a) * 0.1, -0.05, Math.sin(a) * 0.1), V(Math.cos(a) * 0.085, -0.21, Math.sin(a) * 0.085), 0.005, M.galvanized, { seg: 5, cast: false }); } f.ring(0, -0.21, 0, 0.085, 0.005, M.galvanized, { rx: PI / 2, ry: 0 }); };
  red(12, 1.1, 10.4, 1.6); red(30.5, 1.1, 17, 1.6); K.tube(22, 1.6, 15, lights, { flicker: 1 }); K.tube(35.5, 3.2, 12.5, lights, {});
  terminal(kit, K, P, sign, paper);

  // ------------------------------------------------------------------ harbor gate: the army's checkpoint
  T.chainlink([50, 4.2], [60, 4.2], { wire: true });
  for (const [x, z, y] of [[52, 9.5, 0], [58, 9.5, 0], [48, 23, PI / 2], [64, 22, PI / 2], [54.6, 27.5, 0.3], [60.5, 18.5, 0.1], [47.5, 13.2, 0]]) T.jersey(x, z, y);
  T.sandbags([57, 21], [61, 21]); T.sandbags([57, 21], [57, 24]); T.sandbags([45, 17], [48.5, 17]);
  P.armyTruck(64, 26.6, PI / 2); P.armyTruck(44.5, 24.5, 0);
  // one of Reyes's trucks still burns: its smoke leans over the whole yard
  kit.dynamic.push(new Fire(kit.scene, lights, [[44.5, 1.72, 28.1, 0.55, 1.7], [44.9, 0.05, 29.3, 0.4, 0.8]], { smoke: 18, wind: [5, 3], dense: 0.75, puffs: 4, light: { pos: [44.6, 2.6, 29.6], intensity: 240, range: 15 } }));
  kit.crate(50.4, 27.6, 1.1, 0.2); kit.crate(51.5, 28.3, 0.9, 0.5); kit.boxStack(42, 15.5, 0, 0, 3);
  { const a = T.lightTower(69.5, 23.5, 0, 2.6); lights.add('mast', a.pos, { dir: a.dir }); }
  for (let i = 0; i < 5; i++) P.prop('hesco', 41.0 + i * 1.14, 0, 30.3, i * PI / 2, 0.56, 0.56, 1.4, { box: { kind: 'concrete' } });
  P.prop('barrier', 61.4, 0, 14, PI, 0.22, 0.22, 1.05); P.part(P.F(61.4, 0.96, 14, PI), 'boom', P._lm(0, 0, 0, 0, 0, 1.12)); sign('army', 47.5, 1.9, 9.02, 0, 2.0); sign('army', 63, 1.9, 9.02, 0, 2.0);
  // the yard's gate: a portal with its name, the leaves rolled back along the wall
  for (const x of [53.4, 60.6]) { kit.box(x, 0, 32, 0.5, 4.4, 0.5, M.port.yellow); const f = P.F(x, 0, 32); f.box(0, 0.5, 0, 0.56, 1.0, 0.56, M.hazard, { tile: 0.8 }); f.box(0, 0.04, 0, 0.8, 0.08, 0.8, M.galvanized); }
  kit.box(57, 4.4, 32, 8, 0.9, 0.4, M.port.yellow, { col: false }); for (const s of [-1, 1]) sign('yard', 57, 4.86, 32 + s * 0.21, s > 0 ? 0 : PI, 6.2, { back: false });
  for (const s of [-1, 1]) { const x = 57 + s * 6.4, f = P.F(x, 0, 30.86); for (const q of [-2, 0, 2]) f.box(q, 1.2, 0, 0.07, 2.3, 0.07, M.galvanized); for (const y of [0.15, 1.2, 2.32]) f.box(0, y, 0, 4.1, 0.07, 0.07, M.galvanized); for (let q = -1.9; q < 2; q += 0.16) f.box(q, 1.2, 0, 0.02, 2.2, 0.02, M.galvanized, { cast: false }); }
  sign('gate', 51.2, 1.9, 33.02, 0, 1.1); sign('boat', 62.3, 1.75, 33.03, 0, 0.62);
  // gatehouse: a window on the road, its door, a roof edge, the siren
  { const f = P.front([66, 12], [66, 18], 3.0, { pipes: [5.6] }); P.panes(f, 2.6, 1.0, 3, 0.9, 1.2, { broken: [1] }); P.steelDoor(f, 4.9, 0, M.painted.blue, 0.9); sign('gate', 65.96, 2.0, 12.55, -PI / 2, 0.6); }
  { const f = P.front([66, 18], [71, 18], 3.0); P.panes(f, 2.5, 1.0, 2, 1.0, 1.2); P.front([71, 12], [66, 12], 3.0, { posts: false }); } P.part(P.F(67, 3.08, 17, 0.4), 'siren');
  for (const [a, b] of [[[40, 9], [50, 9]], [[60, 9], [72, 9]], [[53, 31], [40, 31]], [[72, 31], [61, 31]], [[40, 33], [53, 33]], [[61, 33], [72, 33]], [[40, 45], [42, 45]]]) { P.wallFace(a, b, 3.4); P.wire(a, b, 3.5); }

  // ------------------------------------------------------------------ rail siding
  for (const q of Z) if (q.key === 'wagon') P.wagon(q.x0, q.z0, q.x1, q.z1);
  P.track([4, 27.5], [40, 27.5]); P.track([4, 36.5], [40, 36.5]);
  kit.crate(34, 31.4, 1.1, 0.3); kit.crate(8, 40, 1, 0.1); kit.drum(33, 40.6, M.painted.blue); kit.drum(33.8, 41, M.painted.green);
  for (const x of [20.1, 22.4, 24.6]) { kit.box(x, 1.1, 27.5, 1.7, 0.9, 1.7, M.woodDark); const f = P.F(x, 1.1, 27.5); for (const q of [-0.6, 0.6]) { f.box(q, 0.46, 0, 0.12, 0.94, 1.74, M.wood); f.box(q, 0.455, 0, 0.035, 0.955, 1.755, M.port.dark, { cast: false }); } }   // crated machine parts on the wagon
  for (let i = 0; i < 9; i++) { const k = i < 5 ? i : i - 4.5; P.F(28.4, 1.1, 27.5).cyl(0, 0.16 + (i < 5 ? 0 : 0.26), -0.62 + k * 0.31, 0.15, 3.6, M.rusty, { rz: PI / 2, seg: 14 }); }
  P.prop('buffer', 39.2, 0, 27.5, -PI / 2, 0, 0, 0); P.prop('buffer', 39.2, 0, 36.5, -PI / 2, 0, 0, 0);

  // ------------------------------------------------------------------ loose cover in the lanes and the avenue
  P.container(100, 0, 53, 0.35, 6.06, 'orange', { open: [2.5, 1.9] }); kit.level.addBox(V(98, 0, 50.2), V(102, 2.6, 55.8), { kind: 'metal' });
  P.container(46.5, 0, 53.5, PI / 2, 6.06, 'teal', { solid: true }); P.container(113, 0, 56.2, PI / 2, 6.06, 'white', { solid: true, bare: true });
  P.forklift(70, 54.5, 0.6); P.forklift(109, 52, -1.2); P.truck(82, 54.6, PI / 2, { load: 'green', cab: 1, lamp: lights.lampMat(82, 54.6, 'headlamp', 'lampWhite') }); lights.add('headlamp', V(87.7, 1.06, 54.6), { dir: V(1, -0.045, 0), added: true });
  P.spray(P.F(46.5, 0, 53.5, PI / 2), 5.97, 1, 0, 1.3, 4.4, 'NO MORE BOATS'); for (const [t, y] of [['THEY WALK OUT', 1.72], ['OF THE WATER', 1.02]]) P.spray(P.F(113, 0, 56.2, PI / 2), 5.97, -1, t[0] === 'O' ? 0.25 : -0.1, y, 4.6, t, '#8f1a12');
  for (const [x, z, y] of [[57, 51, 0.2], [92, 51, 1.3], [40, 62, 1.57], [104.5, 74.5, 0], [90, 78, 0.2], [72, 80, -0.1], [58, 90, 0.5], [80, 92, 0], [36, 90, 1.2]]) T.jersey(x, z, y);
  kit.crate(56.8, 36, 1.0, 0.3); kit.crate(72, 60.8, 1.1, 0.1); kit.pallet(88, 65, 0.3); kit.boxStack(104, 57, 0.2, 0, 3); kit.boxStack(56.2, 71, 0, 0, 3);
  for (const [x, z] of [[104, 51], [104.7, 51.3], [44, 76], [44.7, 75.6], [110, 80], [66, 92.5]]) kit.drum(x, z, M.painted.blue);

  // ------------------------------------------------------------------ substation
  T.chainlink([34, 46], [34, 58], { wire: true }); T.chainlink([34, 62], [34, 73], { wire: true }); T.chainlink([10, 73], [34, 73], { wire: true });
  for (const [x, z] of [[14, 62], [22, 62], [14, 68], [22, 68]]) P.prop('trafo', x, 0, z, 0, 1.3, 1.25, 2.45);
  for (const z of [62, 68]) {
    kit.box(18, 5.2, z, 14, 0.2, 0.2, M.galvanized, { col: false }); for (const x of [11, 25]) { kit.box(x, 0, z, 0.25, 5.4, 0.25, M.galvanized); for (const s of [-1, 1]) kit.tube(V(x, 4.4, z), V(x, 0.1, z + s * 1.1), 0.04, M.galvanized, { seg: 6 }); }
    P.prop('breaker', 18, 0, z, 0, 1.1, 0.12, 2.3);
    for (const u of [-0.66, 0, 0.66]) for (const x of [14, 22]) { P.part(P.F(x + u, 5.2, z + 0.32), 'insul', P._lm(0, 0, 0, 0, PI)); P.rope(V(x + u, 4.2, z + 0.32), V(x + u, 3.05, z + 0.32), 0, 0.012, M.port.copper, 2); P.rope(V(x + u, 4.2, z + 0.32), V(18 + u * 1.2, 3.18, z + (x < 18 ? -0.5 : 0.5)), 0.25, 0.012, M.port.copper, 6); }
  }
  P.rope(V(25, 5.3, 62), V(25, 5.3, 68), 0.3, 0.014, M.darkSteel, 8); P.rope(V(11, 5.3, 62), V(11, 4.3, 56), 0.2, 0.014, M.darkSteel, 6);
  for (const [x, z, y] of [[33.96, 50, -PI / 2], [34.04, 66, PI / 2], [34.04, 55.5, PI / 2], [18, 73.04, 0]]) sign('volts', x, 1.5, z, y, 0.55);
  for (let i = 0; i < 8; i++) K.prop('cabinet', 10.05 + i * 0.93, 0, 49.52, 0, 0.45, 0.45, 2.1); K.prop('battery', 9.55, 0, 52.9, PI / 2, 0.85, 0.45, 1.2); sign('volts', 17.9, 1.7, 49.04, 0, 0.5); K.cableTray(9.2, 18.8, 49.6, 2.75);
  { const f = P.front([20, 56], [20, 48], 4.2, { pipes: [7.6], gaps: [[3, 5]] }); P.louvre(f, 1.6, 2.9, 1.5, 0.8); P.louvre(f, 6.4, 2.9, 1.5, 0.8); sign('sub', 20.04, 3.5, 52, PI / 2, 1.9); P.front([8, 56], [20, 56], 4.2, { gaps: [[4, 6]], pipes: [0.5] }); P.front([20, 48], [8, 48], 4.2); P.front([8, 48], [8, 56], 4.2); }
  K.tube(14, 3.4, 52.5, lights, { flicker: 1 }); red(18, 3.0, 54, 3.4);

  // ------------------------------------------------------------------ crane workshop
  for (const [x, z, f] of [[130, 38, 0], [140, 38, 0], [130, 49, 1], [140, 49, 0]]) K.pendant(lights, x, 7.4, z, { drop: 0.4, intensity: 170, range: 18, flicker: f });
  for (const z of [36, 44, 51]) K.steelColumn(134.5, 0, z, 7.4);
  // overhead crane: runway beams on both walls, a bridge, the chain hoist over the engine
  for (const z of [32.3, 55.7]) { kit.box(135, 5.7, z, 20, 0.45, 0.3, M.port.dark, { col: false }); for (let x = 127; x < 145; x += 4) kit.box(x, 5.2, z, 0.3, 0.5, 0.5, M.port.dark, { col: false }); } kit.box(131, 6.15, 44, 0.45, 0.6, 23.2, M.port.yellow, { col: false }); for (const q of [-0.3, 0.3]) kit.box(131 + q, 6.15, 44, 0.16, 0.06, 23.2, M.port.yellow, { col: false });
  P.part(P.F(131, 6.13, 46.5), 'hoist'); P.prop('engine', 131, 0, 46.5, 0.2, 0.48, 0.7, 1.25);
  P.forklift(129, 43, 0.3); P.truck(140.5, 44, 0, { cab: 2 }); P.prop('bench', 143, 0, 32.5, 0, 1.1, 0.4, 0.95, { box: { kind: 'wood' } }); P.prop('press', 140.9, 0, 32.5, 0, 0.26, 0.34, 1.85); P.prop('tyres', 126.1, 0, 48.6, 0.4, 0.5, 0.5, 0.95); P.prop('tyres', 144.2, 0, 50.2, 1.4, 0.5, 0.5, 0.95); K.prop('reel', 144, 0, 38.5, 0.3, 0.5, 0.55, 1.1);
  kit.locker(128, 32.5, 0, 6); kit.rack(127, 133, 35.5, { h: 3.6 }); paper('roster', 138.6, 1.6, 32.02, 0, 0.7); sign('crane', 138.6, 3.3, 32.02, 0, 1.8); sign('load', 144.97, 2.2, 42, -PI / 2, 0.9);
  P.container(139, 0, 52.6, PI / 2, 6.06, 'gray', { solid: true });
  { const f = P.front([124, 49], [124, 57], 8.5, { gaps: [[1, 6]], pipes: [7.5] }); f.box(3.5, 2.95, 0.2, 5.5, 0.55, 0.42, M.port.grey); f.box(3.5, 2.66, 0.1, 5.1, 0.06, 0.1, M.hazard, { tile: 0.8 }); for (const u of [0.86, 6.14]) { f.box(u, 1.36, 0.08, 0.2, 2.72, 0.2, M.hazard, { tile: 0.8 }); f.cyl(u + (u < 3 ? -0.35 : 0.35), 0.5, 0.45, 0.09, 1.0, M.port.yellow, { seg: 16 }); } P.panes(f, 4, 5.9, 5, 1.2, 1.1, { broken: [3] }); sign('workshop', 123.96, 4.1, 52.5, -PI / 2, 3.8); }
  { const f = P.front([124, 57], [146, 57], 8.5, { gaps: [[10, 13]], pipes: [0.6, 21.4] }); P.panes(f, 5, 5.2, 6, 1.2, 1.3, { broken: [1, 4] }); P.panes(f, 17, 5.2, 6, 1.2, 1.3, { broken: [2] }); f.box(11.5, 2.7, 0.5, 3.6, 0.06, 1.0, M.galvanized, { rx: 0.1 }); }

  // ------------------------------------------------------------------ harbor office
  P.steelStair(zn('officeStair')); P.rail([112, 75], [114, 75], OFFICE); P.rail([112, 77], [114, 77], OFFICE);
  for (const [x, z] of [[119, 74], [125, 74], [119, 79.5], [125, 79.5]]) { const k = { 119: [1, 0], 125: [0, 1] }[x][z < 77 ? 0 : 1]; if (k) lights.add('fluoroWarm', V(x, OFFICE + 2.8, z), { intensity: 34 }); kit.box(x, OFFICE + 2.84, z, 1.24, 0.06, 0.28, M.plasticCream, { col: false }); kit.box(x, OFFICE + 2.825, z, 1.16, 0.03, 0.2, k ? lights.lampMat(x, z, 'fluoroWarm', 'lampWhite', false, OFFICE + 2) : M.plasticWhite, { col: false, cast: false }); }   // two of the four tubes are dead
  office(kit, K, P, sign, paper, lights);

  // ------------------------------------------------------------------ apron, pier, mole
  P.track([6, 82], [130, 82], 0.9); P.track([6, 97], [130, 97], 0.9);
  const own = (fn) => T.detached(kit.scene, fn).group, crane = P.crane(93, 109, 82, 97, 136, { trolley: 88, hook: 15, load: 'red', long: 'blue', detach: own });
  P.quay([26, 100], [96, 100], -1); P.quay([106, 100], [130, 100], -1); P.quay([4, 100], [14, 100], -1); P.quay([22, 100], [26, 100], -1, { from: 99 });
  P.quay([96, 100], [96, 126], -1); P.quay([106, 100], [106, 126], 1); P.quay([90, 126], [90, 136], -1); P.quay([112, 126], [112, 136], 1); P.quay([90, 136], [112, 136], -1); P.quay([90, 126], [96, 126], 1, { from: 99 }); P.quay([106, 126], [112, 126], 1, { from: 99 });
  P.quay([14, 100], [14, 124], -1, { from: 99 }); P.quay([22, 100], [22, 124], 1, { from: 99 }); P.quay([10, 124], [10, 134], -1); P.quay([26, 124], [26, 134], 1); P.quay([10, 134], [26, 134], -1); P.quay([10, 124], [14, 124], 1, { from: 99 }); P.quay([22, 124], [26, 124], 1, { from: 99 });
  // the harbor's floodlights: all on one breaker ('harbor'), out until the substation is back
  const WARM = 0xffb874, COLD = 0xd6e4ff, lens = (k) => lights.lampMat(0, 0, 'padflood', k, false, 0, 'harbor'), add = (p, dir, o = {}) => lights.add('padflood', p, { dir, color: WARM, intensity: 1100, circuit: 'harbor', added: true, volMul: 0.5, ...o });
  for (const [x, z, y] of [[32, 84, 0], [76, 78.6, 0], [112, 84, 0], [99, 128.5, PI], [20, 126, PI / 2]]) add(P.mast(x, z, 14, y, lens('lampSodium')), V(Math.sin(y) * 0.62, -1, Math.cos(y) * 0.62));
  for (const [x, y, z, yaw, ax, az, o] of [
    [96.5, 8.6, 97.55, 0, 99, 108, { c: 1, intensity: 800 }], [105.2, 8.6, 97.55, 0, 102.5, 113, { c: 1, intensity: 800 }], [101, 8.6, 81.45, PI, 101, 74, { c: 1, intensity: 700 }],
    [52, 4.9, 49.05, 0, 55, 54.5, {}], [92, 7.3, 49.05, 0, 90, 54.5, {}], [52, 7.4, 66.95, PI, 55, 61, {}], [92, 4.9, 63.05, 0, 91, 67, {}], [101.95, 7.3, 42, -PI / 2, 96, 42.5, {}],
    [123.9, 4.9, 50.6, -PI / 2, 116, 54, { intensity: 480 }], [113.95, 6.2, 81.5, -PI / 2, 108, 84, { c: 1, intensity: 480 }],
  ]) { const { c, ...q } = o, l = P.flood(x, y, z, yaw, V(ax, 0, az), lens(c ? 'lampCold' : 'lampSodium')); add(l.pos, l.dir, { intensity: 520, range: 22, color: c ? COLD : WARM, ...q }); }
  for (const s of [-1, 1]) sign('crane', 101, 9.5, s > 0 ? 97.52 : 81.48, s > 0 ? 0 : PI, 3.0, { back: false });
  kit.boxStack(99, 108, 0.1, 0, 2); kit.boxStack(104, 117, 0, 0, 3); kit.crate(98, 120, 1.1, 0.2); kit.crate(103.8, 106, 1, 0.4); kit.drum(97.6, 112, M.painted.green); T.jersey(101, 113, 0.1); T.sandbags([97.5, 103.5], [100.5, 103.5]);
  // the storm chain: from its winch over the edge and across the harbor mouth, a string of floats where it lies
  P.prop('winch', 22.5, 0, 129, 0, 1.0, 1.5, 1.35); P.chain(V(22.5, 1.2, 129.2), V(22.5, 0.36, 133.7), 0.25); P.chain(V(22.5, 0.36, 133.7), V(24.2, -1.75, 134.9), 0.05);
  const chain = own(() => {
  P.rope(V(24.2, -1.5, 134.9), V(91.5, -1.5, 136.6), 0.0, 0.07, M.rusty, 20); for (let i = 0; i < 17; i++) { const t = (i + 0.5) / 17, f = P.F(24.2 + 67.3 * t, -1.46, 134.9 + 1.7 * t, Math.sin(i * 7) * 0.4, 0, Math.sin(i * 5) * 0.2); f.cyl(0, 0, 0, 0.34, 1.1, i % 4 === 2 ? M.port.red : M.port.yellow, { rz: PI / 2, seg: 16 }); for (const q of [-0.56, 0.56]) f.cyl(q, 0, 0, 0.16, 0.08, M.port.dark, { rz: PI / 2, seg: 12 }); }
  });
  P.prop('beacon', 101, 0, 134.4, 0, 0.6, 0.6, 2.9); P.part(P.F(101, 0, 134.4), 'beaconlamp', null, { mats: { lamp: blink(M.lampSodium, 3.2, 0.9) } });
  { const f = P.front([14, 122], [18, 122], 3.2, { gaps: [[2.3, 3.5]] }); P.steelDoor(f, 2.9, 0, M.port.red, 0.95); P.panes(f, 1.1, 1.2, 2, 0.7, 0.9); P.front([14, 116], [14, 122], 3.2); P.front([18, 122], [18, 116], 3.2, { pipes: [0.5] }); P.panes(P.front([18, 116], [14, 116], 3.2), 2, 1.2, 3, 0.7, 0.9, { broken: [0] }); }
  P.truck(50, 93, PI / 2, { load: 'blue', cab: 0 }); P.truck(50, 86, PI / 2, { cab: 3 }); P.truck(86, 90, PI / 2, { load: 'tank', cab: 2 });
  // lines nobody cast off: some still run from a bollard into the water
  for (const [x, z, dx, dz] of [[39, 99.25, 1.6, 1.3], [57, 99.25, -2.2, 1.5], [75, 99.25, 2.6, 1.2], [96.75, 113, -1.2, 2], [105.25, 104, 1.3, 2.4], [25.25, 128, 1.4, -1]]) { const e = V(x + dx, -1.9, z + dz), k = V(x + (Math.abs(dx) > Math.abs(dz) && x > 90 ? dx * 0.7 : dx * 0.5), 0.3, z + (z > 99 && z < 100 ? 0.78 : dz * 0.3)); for (let i = 0; i < 2; i++) { P.rope(V(x, 0.34 + i * 0.05, z), k, 0.04, 0.035, M.ropeFibre, 4); } P.rope(k, e, 0.1, 0.035, M.ropeFibre, 6); }
  sign('water', 50.5, 1.9, 99.0, PI, 0.9); P.F(50.5, 0, 98.97).cyl(0, 1.1, 0, 0.03, 2.2, M.galvanized);

  fronts(kit, K, P, sign, paper);
  marks(kit, K);
  horizon(kit, T, P, blink);
  storm(kit, K, P, T, blink);
  // what the mission moves: crane, chain, flare, and the tug (?map=pier9&tug shows her alongside)
  setPieces(kit, { crane, chain, own, P, K, T, M });
}

/** the wrecked train in the sunken terminal */
function terminal(kit, K, P, sign, paper) {
  const M = kit.M;
  // the car left the rails and lies against the platform wall; its block is the whole wreck
  kit.level.addBox(V(6, TRACK, 6.2), V(27, TRACK + 3.3, 9.8), { kind: 'metal' });
  K.track(5, 32, TRACK, 8, 0);
  const W = new THREE.Matrix4().compose(V(9.7, TRACK - 0.1, 7.85), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.085, -0.018, -0.012, 'YXZ')), V(1, 1, 1));
  const put = (name, x = 0, y = 0, z = 0, yaw = 0, o = {}) => { const m = W.clone().multiply(P._lm(x, y, z, yaw, o.rx || 0, o.rz || 0)); for (const p of K.sets[name] || []) { const mat = M.metro[p.mat] || M.painted.gray; kit.gb.add(p.geo, m, mat, mat.userData.tile ?? 1.5, { cast: !/glass/.test(name) }); } };
  for (const n of ['shell', 'glass', 'rear', 'cab', 'cabglass', 'cabhead', 'cabtail']) put(n);
  const D = CAR.doorW / 2; CAR.doors.forEach((d, i) => { for (const s of [-1, 1]) for (const k of [-1, 1]) { const bent = s > 0 && i === 1 && k > 0; for (const p of ['leaf', 'leafglass']) put(p, d + k * D / 2 + (bent ? 0.25 : 0), CAR.floor, s * (1.35 - 0.055), s > 0 ? 0 : PI, bent ? { rz: 0.06, rx: 0.03 } : {}); } });
  // the roof of the tunnel came down behind it
  K.rubble(TRACK, [['pile', 7.3, 8.2, 0.6, 1.5], ['r4', 8.4, 9.0, 2.0, 1.1], ['r1', 6.6, 9.3, 0.7, 1.2], ['r2', 9.2, 9.7, 1.2, 1], ['r3', 10.6, 10.1, 2.4, 1], ['r3', 27.6, 9.2, 0.4, 1.1], ['r1', 6.0, 10.4, 2.9, 0.8]]);
  for (const [a, b] of [[V(6.2, -3.0, 9.6), V(8.9, 1.3, 6.9)], [V(7.9, -2.9, 9.9), V(6.3, 1.5, 7.6)]]) kit.ibeam?.(a, b, 0.3, 0.18, M.rusty);
  for (const x of [11, 19, 27]) K.steelColumn(x, TRACK, 14.5, 1.6);
  K.bench(8.4, TRACK, 17.6, PI); K.bench(23, TRACK, 18, PI); kit.level.addBox(V(5, 1.55, 6), V(5.01, 1.6, 6.01), { nav: false });
  for (const [p, x, z, y] of [['case1', 15.2, 16.9, 0.4], ['case2', 15.9, 17.4, 2.0], ['duffel', 24.6, 16.6, 1.0], ['case1', 30.2, 17.9, 2.6]]) K.put(p, x, TRACK, z, y);
  for (const x of [13, 21]) K.girder(x, 1.6, 6, 19);
  const s1 = (x, y, z, yaw, w) => sign('pier', x, y, z, yaw, w); s1(9, -0.6, 18.97, PI, 2.6); s1(20, -0.6, 18.97, PI, 2.6); for (const q of [-1, 1]) sign('pier', 15, 0.75, 14.5 + q * 0.05, q > 0 ? 0 : PI, 2.4); for (const q of [-0.9, 0.9]) kit.tube(V(15 + q, 0.95, 14.5), V(15 + q, 1.6, 14.5), 0.014, M.darkSteel, { seg: 6 }); sign('up', 31.96, 0.9, 16.6, -PI / 2, 1.5); paper('boat', 27.6, -1.5, 18.97, PI, 0.7); paper('boat', 28.5, -1.45, 18.97, PI, 0.7, -0.05); paper('halvard', 13.2, -1.5, 18.97, PI, 0.62, 0.04);
  K.pipeBank(5.2, 31.8, 18.1, 1.55, [[0.09, M.painted.green], [0.06, M.galvanized], [0.06, M.painted.red]], { dir: 1 });
  kit.debris(10, 10.5, 30, 18, 0, 'industrial');
  // the way out: canopy on brackets, the name over it
  kit.box(41.2, 2.75, 12.5, 2.6, 0.12, 4.4, M.port.dark, { col: false }); for (const z of [10.5, 12.5, 14.5]) { kit.tube(V(40.05, 2.1, z), V(42.3, 2.75, z), 0.04, M.port.dark, { seg: 8 }); kit.box(41.2, 2.66, z, 2.5, 0.1, 0.08, M.port.dark, { col: false }); }
  sign('pier', 40.04, 3.45, 12.5, PI / 2, 4.2);
}

/** the harbor office: radio, charts, a desk by the window to the sea */
function office(kit, K, P, sign, paper, lights) {
  const M = kit.M, Y = OFFICE;
  for (const [x, z, yaw] of [[119, 80.6, 0], [124, 80.6, 0], [122, 75, 0]]) { K.table(x, Y, z, yaw, 2.0, 0.8); }
  K.officeChair(119.11, Y, 79.34, -1.9); K.officeChair(124.6, Y, 79.4, -0.6, true); K.officeChair(121.4, Y, 74.0, 2.8);
  for (const [x, z, r] of [[118.5, 80.8, PI], [123.4, 80.8, PI + 0.2]]) kit.monitor(x, Y + 0.75, z, r, M.plasticBlack);
  // a battery lantern on the corner of the captain's desk: the tube over her is dead, and this is the light on her face
  { const x = 118.16, z = 80.36, f = K.F(x, Y + 0.765, z, 0.5), glow = lights.lampMat(x, z, 'flood', 'lampWhite', false, Y + 1);
    f.cyl(0, 0.03, 0, 0.066, 0.06, M.port.dark, { seg: 20 }); f.cyl(0, 0.066, 0, 0.058, 0.014, M.stainless, { seg: 20 }); f.cyl(0, 0.135, 0, 0.040, 0.125, glow, { seg: 18, cast: false }); f.cyl(0, 0.206, 0, 0.060, 0.018, M.port.dark, { seg: 20 }); f.cyl(0, 0.224, 0, 0.040, 0.022, M.port.dark, { seg: 18 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; f.cyl(Math.cos(a) * 0.053, 0.135, Math.sin(a) * 0.053, 0.0032, 0.135, M.stainless, { seg: 6, cast: false }); }
    f.box(-0.058, 0.262, 0, 0.006, 0.08, 0.010, M.stainless, { cast: false }); f.box(0.058, 0.262, 0, 0.006, 0.08, 0.010, M.stainless, { cast: false }); f.box(0, 0.302, 0, 0.122, 0.008, 0.014, M.port.dark, { cast: false });
    lights.add('flood', V(x + 0.05, Y + 0.765 + 0.17, z - 0.07), { dir: V(1, 0.16, -0.80), color: 0xffd9a6, intensity: 17, angle: 1.25, range: 9, added: true, volMul: 0.5 }); }
  // the radio, its handset and a lamp; the chart lies on the middle table
  { const f = K.F(124.5, Y + 0.75, 80.8, PI); f.rbox(0, 0.14, 0, 0.62, 0.28, 0.34, 0.02, M.port.dark); f.box(-0.12, 0.17, 0.172, 0.24, 0.1, 0.004, M.port.sign, { cast: false }); f.box(-0.12, 0.17, 0.175, 0.16, 0.04, 0.003, M.lampRed, { cast: false }); for (const q of [0.1, 0.18, 0.26]) f.cyl(q, 0.18, 0.18, 0.022, 0.03, M.stainless, { rx: PI / 2, seg: 14 }); for (let i = 0; i < 6; i++) f.box(0.18, 0.05 + i * 0.012, 0.172, 0.18, 0.004, 0.004, M.stainless, { cast: false }); f.rbox(0.48, 0.04, 0.1, 0.07, 0.07, 0.2, 0.02, M.plasticBlack); f.pipe([V(0.48, 0.05, 0.0), V(0.44, 0.02, -0.08), V(0.36, 0.03, -0.05), V(0.3, 0.06, 0)], 0.008, M.plasticBlack, { seg: 6 }); }
  K.art(K.F(122, Y + 0.757, 75, 0), PORT.chart, 0, 0, 0, 0.95, { id: 'p_chart', rx: -PI / 2 }); paper('chart', 128.97, Y + 1.65, 76.5, -PI / 2, 2.1, 0); paper('tides', 128.97, Y + 1.6, 78.2, -PI / 2, 0.45); paper('boat', 128.97, Y + 1.6, 79.0, -PI / 2, 0.5, -0.03); paper('halvard', 126.5, Y + 1.6, 71.02, 0, 0.5); paper('roster', 124.6, Y + 1.6, 71.02, 0, 0.7);
  K.fileShelf(127.6, Y, 71.5, 0, 2.2); K.staffLockers(117.0, Y, 71.05, 0, 3); K.phone(125.6, Y, 71.02, 0); K.clock(122, Y + 2.3, 71.02, 0); K.litter(116, 72, 128, 81, 0, Y, 16, 3); K.exitSign(115.06, Y + 2.35, 75.5, PI / 2, { wall: true });
  K.copier(128.4, Y, 73.8, -PI / 2); K.waterCooler(115.4, Y, 78.5, PI / 2); K.wasteBin?.(115.5, Y, 81.5, 0.3, { mat: M.port.grey }); K.firePoint?.(115.02, Y, 77.4, PI / 2); K.board(123, Y + 1.65, 71.03, 0, 'cork', 1.5); K.fileShelf(128.6, Y, 80.2, -PI / 2, 2.0);
  for (const [x, z, a] of [[128.55, 75.3, 0.1]]) kit.crate(x, z, 0.55, a, Y); K.put('duffel', 117.2, Y, 80.6, 0.8);
  // steel frames in the window openings, a few teeth of glass left in them
  for (const [x0, z0, x1, z1] of [[118, 82, 121, 83], [123, 82, 126, 83], [114, 79, 115, 81], [114, 72, 115, 74], [118, 70, 121, 71]]) { const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0, f = K.F((x0 + x1) / 2, Y + 1.0, (z0 + z1) / 2, X ? 0 : PI / 2), h = 1.2; for (let i = 0; i <= 3; i++) f.box((i / 3 - 0.5) * (L - 0.06), h / 2, 0, 0.05, h, 0.07, M.port.dark); for (const v of [0.02, h - 0.02]) f.box(0, v, 0, L, 0.05, 0.07, M.port.dark); f.box(0, -0.02, 0, L, 0.04, 1.06, M.galvanized); }
  // outside: the garage below, the name on the sea front
  for (const [x, d] of [[117.5, 0], [122, 1], [126.5, 0]]) K.shutter(x, 0, 83.0, 0, 3.4, 2.7, { dent: d });
  const S = P.front([114, 83], [130, 83], 7.0, { gaps: [[1.7, 5.3], [6.2, 9.8], [10.7, 14.3]], pipes: [0.4, 15.6] }); S.box(8, 3.25, 0.1, 16, 0.14, 0.2, M.port.dark); sign('office', 122, 6.35, 83.05, 0, 6.2);
  P.front([114, 70], [114, 83], 7.0, { pipes: [12.6] }); P.front([130, 70], [114, 70], 7.0, { pipes: [0.5, 9] }).box(8, 3.25, 0.06, 16, 0.14, 0.12, M.port.dark);
  K.ventilator(118, 7, 74, 0.8); K.gooseneck(126, 7, 73, 0.5); K.gooseneck(121, 7, 80, 2);
}

/** walls of the other buildings, and what hangs on them */
function fronts(kit, K, P, sign, paper) {
  const M = kit.M;
  // the long shed
  { const f = P.front([72, 31], [102, 31], 9.5, { gaps: [[4, 9], [16, 21]], pipes: [0.6, 12.5, 24.5] }); K.shutter(78.5, 0, 31.0, 0, 5, 4.6, { dent: 1 }); K.shutter(90.5, 0, 31.0, 0, 5, 4.6); P.panes(f, 12.5, 6.6, 5, 1.2, 1.2, { broken: [1] }); P.panes(f, 26, 6.6, 5, 1.2, 1.2, { broken: [4] }); P.steelDoor(f, 11.4, 0, M.painted.teal); sign('shed', 84.5, 5.9, 31.04, 0, 4.6); for (const u of [6.5, 18.5]) f.box(u, 5.3, 0.9, 6, 0.08, 1.8, M.corrugated.gray, { rx: 0.14, tile: 2.4 }); }
  { const f = P.front([72, 9], [72, 31], 9.5, { pipes: [0.6, 21.4], gaps: [[13, 17]] }); K.shutter(71.98, 0, 24, -PI / 2, 4, 4.2); P.panes(f, 15, 6.6, 6, 1.2, 1.2, { broken: [0, 3] }); void f; }
  P.front([72, 4], [146, 4], 9.5, { noFoot: true, posts: false });
  for (const x of [80, 92, 104, 116, 128, 140]) K.ventilator(x, 9.5, 17, 1.6);
  // terminal: pilasters, a stone band, blind arches
  { const f = P.front([4, 20], [40, 20], 6.2, { pipes: [9, 27], cap: M.slabDry, trim: M.slabDry }); for (let u = 0.3; u < 36.2; u += 4.45) f.box(u, 3.1, 0.06, 0.6, 6.0, 0.2, M.facade.concrete); for (let i = 0; i < 8; i++) { const u = 2.5 + i * 4.45; P.panes(f, u, 2.9, 2, 0.9, 1.7, { broken: i % 3 === 1 ? [0] : [] }); f.box(u, 4.75, 0.06, 2.3, 0.22, 0.18, M.slabDry); } }
  { const f = P.front([40, 20], [40, 9], 6.2, { gaps: [[6, 9]], cap: M.slabDry, trim: M.slabDry }); for (const u of [5.84, 9.16]) f.box(u, 1.25, 0.04, 0.3, 2.5, 0.16, M.slabDry); P.panes(f, 2.6, 2.4, 3, 0.9, 1.7); paper('boat', 40.03, 1.6, 15.9, PI / 2, 0.62); paper('boat', 40.03, 1.62, 16.7, PI / 2, 0.62, -0.04); }
  // pump house
  { const f = P.front([10, 98], [10, 73], 6.5, { pipes: [0.5, 12, 24.5] }); P.steelDoor(f, 4, 0, M.port.red, 1.8); for (const u of [8.5, 15.5, 21]) P.louvre(f, u, 1.5, 2.2, 1.4); P.panes(f, 8.5, 4, 4, 1.1, 1.1, { broken: [2] }); P.panes(f, 18, 4, 5, 1.1, 1.1); sign('pump', 10.04, 3.0, 94, PI / 2, 2.0); for (const [z, r] of [[88.6, 0.22], [85.4, 0.16]]) { const g = K.F(10, 0, z, PI / 2); g.pipe([V(0, 1.4, 0), V(0, 1.4, 0.5), V(0, 0.0, 0.5)], r, M.port.red, { seg: 18 }); g.cyl(0, 1.4, 0.06, r + 0.08, 0.06, M.port.red, { rx: PI / 2, seg: 18 }); g.cyl(0, 0.06, 0.5, r + 0.08, 0.06, M.port.red, { seg: 18 }); } }
  P.front([10, 73], [4, 73], 6.5); P.front([4, 98], [10, 98], 6.5);
  // cold store: loading doors with rubber cushions, the name high up
  { const f = P.front([130, 83], [130, 100], 9, { gaps: [[3.3, 6.7], [9.3, 12.7]], pipes: [0.5, 16.5] }); for (const u of [5, 11]) { K.shutter(129.98, 0, 83 + u, -PI / 2, 3, 3.3); for (const s of [-1, 1]) f.box(u + s * 1.75, 1.7, 0.2, 0.4, 3.4, 0.4, M.rubber); f.box(u, 3.75, 0.25, 3.9, 0.45, 0.5, M.rubber); } sign('cold', 129.95, 7.0, 91, -PI / 2, 5.4); }
  { const f = P.front([146, 62], [130, 62], 9, { pipes: [0.6, 15.4] }); P.steelDoor(f, 12, 0, M.painted.gray); sign('cold', 138, 6.6, 61.95, PI, 5.0); for (const u of [3, 6.5]) { f.box(u, 1.1, 0.7, 2.4, 2.0, 1.1, M.port.grey); P.louvre({ box: (x, y, z, w, h, d, m, o) => f.box(x, y, z + 1.25, w, h, d, m, o) }, u, 1.15, 2.1, 1.6); } kit.level.addBox(V(138.3, 0, 60.7), V(144.3, 2.1, 62), { kind: 'metal', nav: false }); }
  P.front([130, 62], [130, 70], 9, { pipes: [7.4] }); K.coolingTower?.(138, 9, 80, 0); for (const z of [68, 91]) K.ventilator(138, 9, z, 1.6);
  // wall along the substation
  P.wallFace([4, 45], [42, 45], 3.4); P.wallFace([42, 44], [4, 44], 3.4);
}

/** what is painted on the ground */
function marks(kit, K) {
  const M = kit.M, Yl = M.roadPaintYellow || M.roadPaintWhite, L = (a, b, o = {}) => kit.roadLine(a, b, { mat: Yl, w: 0.14, ...o });
  // kerb lines along the rows, the avenue's centre, walkways on the apron
  for (const [x0, x1] of [[42, 54], [58, 70], [74, 86], [90, 102]]) for (const z of [34.7, 40.3, 49.3, 57.7, 63.3, 66.7, 72.3]) if (!(z === 49.3 && x0 === 58)) L([x0, z], [x1, z]);
  kit.roadLine([44, 52.2], [100, 52.2], { dash: 3, gap: 4, w: 0.16 }); for (const x of [55.9, 72, 88]) for (const [a, b] of [[34, 40], [58, 66]]) kit.roadLine([x, a], [x, b], { dash: 1.5, gap: 1.5 });
  for (const z of [80.9, 98.2]) L([12, z], [128, z], { w: 0.2 }); for (let x = 30; x < 84; x += 7) if (x < 60 || x > 69) L([x, 84.2], [x, 90.5]);
  kit.roadLine([54, 11], [54, 30], { w: 0.14 }); kit.roadLine([57, 10], [57, 20], { dash: 1.5, gap: 1.5 }); kit.roadLine([50.5, 12.6], [60.5, 12.6], { w: 0.45 });
  const word = (key, text, x, z, w, d, yaw, col = '#d8d4c4', wear = 0.55) => K.paint('p9_' + key, x, 0.004, z, w, d, yaw, 512, (g, W, H) => { g.fillStyle = col; let s = H * 0.95; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${s}px Rajdhani, Arial Narrow, sans-serif`; s *= Math.min(1, W * 0.96 / g.measureText(text).width); g.font = `700 ${s}px Rajdhani, Arial Narrow, sans-serif`; g.fillText(text, W / 2, H * 0.54); }, wear);
  const arrow = (x, z, yaw) => K.paint('p9_arrow', x, 0.004, z, 1.1, 3.3, yaw, 128, (g, w, h) => { g.fillStyle = '#d8d4c4'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h * 0.36); g.lineTo(w * 0.64, h * 0.36); g.lineTo(w * 0.64, h); g.lineTo(w * 0.36, h); g.lineTo(w * 0.36, h * 0.36); g.lineTo(0, h * 0.36); g.fill(); }, 0.55);
  word('stop', 'STOP', 57, 14.6, 4.6, 2.0, PI); word('slow', 'SLOW', 57, 35.6, 3.2, 1.6, PI);
  for (const [x, z, y] of [[66, 51.4, -PI / 2], [95, 53.4, PI / 2], [60, 82.6, PI / 2], [80, 95.6, -PI / 2], [57, 24.5, PI], [88, 66, 0]]) arrow(x, z, y);
  word('keep', 'KEEP CLEAR', 101, 89.6, 7.5, 2.0, 0, '#c99a16', 0.5); word('keep2', 'KEEP CLEAR', 78.5, 33.2, 4.2, 1.0, 0, '#c99a16', 0.5); word('pier', 'PIER 9', 101, 101.8, 6.5, 2.2, PI, '#d8d4c4', 0.5);
  // a striped box under the crane
  K.paint('p9_hatch', 101, 0.002, 89.6, 13, 11, 0, 1024, (g, w, h) => { g.strokeStyle = '#c99a16'; g.lineWidth = 14; g.strokeRect(12, 12, w - 24, h - 24); g.save(); g.beginPath(); g.rect(12, 12, w - 24, h - 24); g.rect(200, 330, w - 400, h - 660); g.clip('evenodd'); g.lineWidth = 9; for (let i = -h; i < w; i += 78) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } g.restore(); }, 0.58);
  // letters of the rows, on blades that stand out from the corner boxes
  for (const [c, x, z, s] of [['A', 54, 35.3, 1], ['A', 90, 35.3, -1], ['B', 54, 48.7, 1], ['B', 90, 48.7, -1], ['C', 58, 58.3, -1], ['C', 90, 58.3, -1], ['C', 54, 62.7, 1], ['D', 54, 67.3, 1], ['D', 96, 67.3, -1]]) {
    const f = K.F(x + s * 0.5, 2.15, z); f.box(0, 0, 0, 0.72, 0.72, 0.03, M.port.yellow); f.box(-s * 0.42, 0, 0, 0.14, 0.5, 0.04, M.galvanized); K.art(f, PORT[c], 0, 0, 0.018, 0.7, { id: 'p_' + c }); K.art(f, PORT[c], 0, 0, -0.018, 0.7, { id: 'p_' + c, ry: PI });
  }
  // drains across the avenue and along the quay
  for (const [x, z, w, d] of [[56, 57.2, 0.4, 0.4], [73, 50.2, 0.4, 0.4], [90.5, 57.2, 0.4, 0.4], [44, 41.5, 0.4, 0.4], [88, 41.6, 0.4, 0.4], [60, 64.9, 0.4, 0.4]]) { const f = K.F(x, 0, z); f.box(0, 0.006, 0, w + 0.14, 0.012, d + 0.14, M.darkSteel, { cast: false }); for (let i = 0; i < 6; i++) f.box(-w / 2 + (i + 0.5) * w / 6, 0.014, 0, 0.03, 0.01, d, M.plasticBlack, { cast: false }); }
  { const f = K.F(60, 0, 93.9); f.box(0, 0.004, 0, 92, 0.008, 0.34, M.darkSteel, { cast: false }); for (let i = 0; i < 230; i++) f.box(-46 + i * 0.4, 0.011, 0, 0.2, 0.008, 0.26, M.galvanized, { cast: false }); }
}

/** what the weather does to the place: water off every edge, things adrift in the basin, loose canvas */
function storm(kit, K, P, T, blink) {
  const M = kit.M, L = kit.level, D = L.drips = [], ring = (x0, z0, x1, z1, y) => D.push([x0, y, z0, x1, z0, 0, -1], [x0, y, z1, x1, z1, 0, 1], [x0, y, z0, x0, z1, -1, 0], [x1, y, z0, x1, z1, 1, 0]);
  for (const s of STACKS) ring(s.x0, s.z0, s.x1, s.z1, (s.on || 0) + s.n * C); for (const t of TOPS) if (!t.wreck) ring(t.x0, t.z0, t.x1, t.z1, t.n * C);
  for (const b of L.map.blocks) if (b.roof) ring(b.x0, b.z0, b.x1, b.z1, b.h);
  for (const z of [82, 97]) D.push([93, 8.75, z, 109, z, 0, 0]); for (const x of [93, 109]) D.push([x, 8.95, 82, x, 97, 0, 0]);   // the crane's portal beams
  ring(75.9, 69.2, 80.1, 71.8, 2 * C + 2.45);
  const float = (x, z, fn, o) => { const r = T.detached(kit.scene, () => { fn(K.F(0, 0, 0, 0)); }), a = new Afloat(r.group, x, z, { sea: SEA.y, ...o }); r.group.name = 'afloat'; kit.dynamic.push(a); return a; };
  const pallet = (f) => { for (const u of [-0.5, 0, 0.5]) f.box(u, -0.02, 0, 0.1, 0.09, 1.2, M.woodDark); for (let i = 0; i < 6; i++) if (i !== 4) f.box(0, 0.04, -0.52 + i * 0.208, 1.2, 0.022, 0.13, M.wood, { cast: false }); };
  const drum = (mat) => (f) => { f.cyl(0, 0, 0, 0.29, 0.88, mat, { rz: PI / 2, seg: 20 }); for (const u of [-0.15, 0.15, -0.43, 0.43]) f.cyl(u, 0, 0, 0.302, 0.022, mat, { rz: PI / 2, seg: 20, cast: false }); };
  const hi = M.port.orange.clone(); hi.onBeforeCompile = M.port.orange.onBeforeCompile; hi.customProgramCacheKey = M.port.orange.customProgramCacheKey; hi.color.set(0xe8661c);
  const vest = (f) => { for (const s of [-1, 1]) { f.rbox(s * 0.13, 0.02, 0.05, 0.22, 0.11, 0.46, 0.04, hi); f.rbox(s * 0.12, 0.05, -0.27, 0.11, 0.10, 0.2, 0.035, hi); f.box(s * 0.13, 0.079, 0.02, 0.2, 0.004, 0.05, M.plasticWhite, { cast: false }); } f.box(0, 0.06, 0.12, 0.5, 0.05, 0.04, M.port.dark, { cast: false }); };
  const crate = (f) => { f.box(0, 0.05, 0, 0.9, 0.62, 0.7, M.woodDark); for (const s of [-1, 1]) for (const y of [-0.2, 0.3]) f.box(0, y, s * 0.36, 0.94, 0.09, 0.03, M.wood, { cast: false }); };
  const ball = (f) => { f.cyl(0, 0.02, 0, 0.26, 0.34, M.port.red, { seg: 18 }); f.cyl(0, 0.02, 0, 0.30, 0.16, M.port.red, { seg: 18 }); f.ring(0, 0.24, 0, 0.06, 0.012, M.galvanized); };
  for (const [x, z, fn, y, o] of [[78.4, 102.6, pallet, 0.02], [80.6, 106.5, vest, 0.02], [79.4, 119, drum(M.painted.blue), 0.04], [84, 112, crate, -0.18, { roll: 0.6 }], [108.6, 105, vest, 0.02, { yaw: 2 }], [110.8, 119.5, pallet, 0.02, { yaw: 1 }], [114, 109, drum(M.port.yellow), 0.0, { yaw: 1.1 }], [70, 104.5, vest, 0.02, { yaw: 0.6 }], [58, 102.3, pallet, 0.02, { yaw: 2.2 }], [46, 106, drum(M.painted.green), 0.04, { yaw: 0.4 }], [33, 103.8, crate, -0.2, { yaw: 0.9, roll: 0.6 }], [25.2, 112, ball, 0.0], [116.5, 122.5, ball, 0.0], [102, 139, vest, 0.02, { yaw: 1.4 }]]) float(x, z, fn, { y, yaw: 0.3, ...o });
  // two light buoys mark the gap the storm chain shuts; the red one carries the bell
  const buoy = (x, z, mat, lamp, per, bell) => { const a = float(x, z, (f) => {
    f.cyl(0, 0, 0, 1.0, 0.75, mat, { seg: 28 }); f.cyl(0, 0.4, 0, 1.04, 0.07, M.port.dark, { seg: 28 }); f.cyl(0, -0.36, 0, 1.03, 0.1, M.port.dark, { seg: 28 }); for (let i = 0; i < 4; i++) { const q = i * PI / 2 + 0.785, c = Math.cos(q), s = Math.sin(q); f.tube(V(c * 0.72, 0.4, s * 0.72), V(c * 0.24, 2.7, s * 0.24), 0.035, mat, { seg: 8 }); f.tube(V(c * 0.53, 1.3, s * 0.53), V(-s * 0.53, 1.3, c * 0.53), 0.025, mat, { seg: 6 }); f.tube(V(c * 0.36, 2.12, s * 0.36), V(-s * 0.36, 2.12, c * 0.36), 0.025, mat, { seg: 6 }); }
    f.cyl(0, 2.72, 0, 0.3, 0.05, mat, { seg: 18 }); f.cyl(0, 2.9, 0, 0.11, 0.26, lamp, { seg: 18, cast: false }); f.cyl(0, 3.05, 0, 0.14, 0.05, M.port.dark, { seg: 18 }); if (bell) { f.cyl(0, 1.62, 0, 0.17, 0.3, M.brass, { seg: 20 }); f.cyl(0, 1.45, 0, 0.23, 0.07, M.brass, { seg: 20 }); f.tube(V(0, 1.77, 0), V(0, 2.12, 0), 0.02, M.port.dark, { seg: 6 }); }
  }, { y: 0.05, roll: 1.5, drift: 0.5 }); return a; };
  const red = buoy(66, 128.5, M.port.red, blink(M.lampRed, 4, 0.6, 1.6), 4, true); buoy(47, 121, M.painted.green, blink(M.lampGreen, 4, 0.6, 3, 2.9), 4);
  let t = 5; red.extra = (dt) => { const st = kit.level.sea; if ((t -= dt) <= 0) { t = 5 + Math.random() * 7; st?.audio?.play('bell', { x: red.g.position.x, y: 0.4, z: red.g.position.z }, { vol: 0.5, ref: 9, occlude: false, verb: 1.2 }); } };
  // canvas that has come loose
  const cloth = (M.tarp ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(31); g.fillStyle = '#56603f'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { const a = r() * 6.28, x = r() * 512, y = r() * 512, l = 20 + r() * 90; g.strokeStyle = r() < 0.5 ? `rgba(20,24,14,${0.05 + r() * 0.1})` : `rgba(190,196,160,${0.03 + r() * 0.07})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 20, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512, R = 16 + r() * 60, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(28,24,14,${0.1 + r() * 0.2})`); q.addColorStop(1, 'rgba(28,24,14,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
    for (let i = 0; i < 512; i += 2) { g.fillStyle = i % 4 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.03)'; g.fillRect(i, 0, 1, 512); g.fillRect(0, i, 512, 1); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    const m = M.fabric.clone(); m.onBeforeCompile = M.fabric.onBeforeCompile; m.customProgramCacheKey = M.fabric.customProgramCacheKey; m.color.set(0xffffff); m.map = t; m.roughness = 0.82; m.side = THREE.DoubleSide; m.vertexColors = true; m.name = 'tarp'; return m;
  })());
  for (const [x, y, z, yaw, w, h, lift] of [[77.4, 2 * C + 0.02, 40.05, 0, 3.4, 2.5, 0.35], [79.86, 2 * C + 2.3, 70.55, PI / 2, 1.9, 1.7, 0.45], [47.8, 3 * C + 0.02, 66.95, PI, 2.8, 2.9, 0.3], [98.6, 2 * C, 72.05, 0, 3.0, 2.2, 0.35]]) kit.dynamic.push(new Tarp(kit.scene, P.F(x, y, z, yaw), w, h, cloth, { lift }));
}
