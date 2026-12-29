// The roof of St. Aldric. The evacuation was staged here: a triage camp west of the helipad, bodies
// along the parapet, flares still burning round the deck. The plant yard fills the north side; the
// atrium skylight glows on the south-east roof. The chapter's last hold is fought here, so props
// leave two loops: round the helipad, and through the plant past the skylight.
import * as THREE from 'three';
import { RoofKit } from '../../world/roofprops.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

export function dressRoof(kit, lights, Y) {
  const K = new RoofKit(kit), M = kit.M;
  K.flashing(Y);

  // ---- stair house: lamp and sign over the door, louvres, a ladder to its roof and the mast on top
  kit.box(14.09, Y + 2.72, 18, 0.2, 0.06, 2.6, M.coping, { col: false });
  lights.add('cage', V(14.35, Y + 2.95, 18), { dir: V(0.35, -1, 0), intensity: 46, range: 11 });
  kit.box(14.14, Y + 2.95, 18, 0.26, 0.16, 0.2, M.darkSteel, { col: false }); kit.box(14.3, Y + 2.9, 18, 0.2, 0.05, 0.16, M.lampWhite, { col: false, cast: false });
  K.wallSign(14.01, Y + 2.1, 15.7, PI / 2, 'STAIR B', { w: 0.8 });
  for (const z of [13.6, 19.9]) { const f = K.F(14.02, Y + 1.6, z, PI / 2); f.box(0, 0, 0, 1.1, 1.0, 0.05, M.hvacDark); for (let i = 0; i < 9; i++) f.box(0, -0.42 + i * 0.105, 0.045, 1.0, 0.012, 0.09, M.galvanized, { rx: 0.7, cast: false }); }
  { const f = K.F(6.5, Y, 22.14, 0); for (const s of [-1, 1]) f.tube(V(s * 0.21, 0.2, 0), V(s * 0.21, 4.4, 0), 0.02, M.galvanized); for (let i = 0; i < 14; i++) f.tube(V(-0.21, 0.4 + i * 0.28, 0), V(0.21, 0.4 + i * 0.28, 0), 0.012, M.galvanized, { seg: 6, cast: false }); }
  K.mast(4.5, Y + 3.5, 18.5, 9.5, lights);
  K.ventilator(10, Y + 3.5, 15.5, 1.2); K.ventilator(10, Y + 3.5, 19.5, 1.0);

  // ---- plant yard (north)
  K.rtu(20.5, Y, 15.6, 0, { rpm: 210 }); K.rtu(27.6, Y, 15.6, PI, { mat: M.hvac });
  K.coolingTower(35, Y, 16.2, 0, { rpm: 95 }); K.coolingTower(40.4, Y, 16.2, 0);
  K.rtu(48.4, Y, 15.8, 0, { L: 4.4 }); K.rtu(53.8, Y, 19.8, PI / 2);
  K.duct([[23.0, 15.6], [25.1, 15.6]], Y, 0.6, 0.9, 0.7, { drop: false });
  K.duct([[45.0, 20.6, 1], [50.6, 20.6]], Y, 0.55, 0.9, 0.6);
  K.pipeRack([31.6, 19.4], [43.8, 19.4], Y, [[0.09, M.painted.green], [0.09, M.painted.blue], [0.04, M.painted.yellow]]);
  for (const [x, z, s] of [[17.2, 20.9, 1], [31, 14.3, 0.9], [44.3, 14.4, 1.1]]) K.ventilator(x, Y, z, s);
  K.stacks(24.2, Y, 20.6, 4); K.stacks(56, Y, 25.5, 3, PI / 2); K.gooseneck(30.3, Y, 21.6, 0.4); K.gooseneck(46.5, Y, 23.4, 2.6);
  K.floodTower(43.6, Y, 24.6, 2.5, [36, 21], lights, { intensity: 260, range: 20, H: 4.4 });

  // ---- helipad
  K.helipad(25.2, Y, 32, 8, 0, lights);
  K.windsock(35.2, Y, 40.1);
  K.floodTower(16.0, Y, 24.4, -0.7, [25, 32], lights, { intensity: 560, range: 27 });
  K.floodTower(34.6, Y, 24.3, 0.8, [26, 32], lights, { mains: true });   // comes on with the pad's own circuit
  K.switchPost(35.6, Y, 36.6, -Math.PI / 2, 'HELIPAD LIGHTS');
  for (const [x, z, a] of [[19.6, 37.8, 0.4], [30.9, 37.5, 2.1], [31.2, 26.6, 4.0]]) K.flare(x, Y, z, a, lights);
  K.gurney(22.4, Y, 33.6, 1.1, { sheet: true }); K.gurney(28.9, Y, 29.4, 2.5, { tipped: true });
  K.wheelchair(20.6, Y, 27.4, 0.7, { tipped: true }); K.ivPole(23.6, Y, 34.6, { seed: 3 });

  // ---- triage camp (west): cots under the tank, supplies, the dead along the parapet
  K.waterTank(3.6, Y, 25.0);
  for (const [x, z, a, o] of [[8.2, 25.0, 0.08, { sheet: true }], [10.2, 25.2, -0.1, { bag: true }], [12.2, 24.9, 0.05, {}]]) K.gurney(x, Y, z, a, o);
  K.ivPole(9.2, Y, 24.2, { seed: 11 }); K.ivPole(11.2, Y, 24.4, { seed: 21 });
  K.crashCart(6.6, Y, 28.0, 0.5, { open: 2 });
  kit.boxStack(12.6, 28.4, 0.2, Y, 3); kit.crate(11.2, 28.9, 0.8, 0.5, Y); kit.crate(3.0, 29.4, 0.9, 0.1, Y);
  for (let i = 0; i < 6; i++) K.bagged(1.62 + (i % 2) * 0.1, Y, 30.6 + i * 0.98, PI / 2 + Math.sin(i * 5) * 0.12, i % 3 === 1);
  K.paint('help', 8.6, Y, 34.4, 8.4, 6.2, 0, 1024, (g, w, h) => {
    // rolled on with house paint: uneven strokes, the count struck through and corrected
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#dcdad0';
    const st = (pts, lw = 50) => { for (let k = 0; k < 3; k++) { g.lineWidth = lw * (1 - k * 0.12); g.beginPath(); pts.forEach(([x, y], i) => { const q = Math.sin(i * 9.1 + k * 4.7 + x) * 6; g[i ? 'lineTo' : 'moveTo'](x * w + q, y * h + q * 0.6); }); g.stroke(); } };
    st([[0.06, 0.08], [0.065, 0.55]]); st([[0.22, 0.07], [0.215, 0.56]]); st([[0.06, 0.31], [0.22, 0.3]]);
    st([[0.44, 0.08], [0.31, 0.085], [0.315, 0.55], [0.45, 0.54]]); st([[0.315, 0.31], [0.42, 0.3]]);
    st([[0.55, 0.07], [0.555, 0.55], [0.69, 0.54]]);
    st([[0.79, 0.56], [0.785, 0.08], [0.91, 0.09], [0.95, 0.19], [0.9, 0.31], [0.79, 0.32]]);
    st([[0.16, 0.7], [0.1, 0.84], [0.24, 0.84]], 30); st([[0.2, 0.74], [0.2, 0.94]], 30);
    st([[0.29, 0.72], [0.37, 0.71], [0.33, 0.8], [0.38, 0.87], [0.33, 0.94], [0.28, 0.92]], 30);
    st([[0.05, 0.92], [0.43, 0.74]], 22);
    st([[0.53, 0.73], [0.59, 0.7], [0.6, 0.78], [0.52, 0.93], [0.62, 0.93]], 32);
    g.fillStyle = '#dcdad0'; g.font = `700 ${h * 0.19}px Rajdhani, Arial Narrow, sans-serif`; g.textBaseline = 'middle'; g.fillText('ALIVE', w * 0.68, h * 0.83);
  }, 0.4);
  lights.add('flood', V(1.35, Y + 1.9, 28.6), { dir: V(1, -0.55, 0.35), intensity: 60, range: 14 });
  { const f = K.F(1.12, Y + 1.5, 28.6, PI / 2); f.box(0, 0, 0, 0.3, 0.8, 0.1, M.galvanized); f.rbox(0, 0.3, 0.1, 0.42, 0.16, 0.16, 0.03, M.plasticCream); for (const k of [-0.12, 0.12]) f.cyl(k, 0.42, 0.18, 0.07, 0.08, M.lampWhite, { rx: PI / 2, seg: 14, cast: false }); }
  K.sandbags([14.8, 21.6], [17.6, 21.6], Y); K.sandbags([12.6, 38.6], [12.6, 40.4], Y, 4);

  // working lamps on the plant and parapets: every fighting space keeps one light and its shadows
  K.bulkhead(33.4, Y + 2.65, 17.8, 0, 1, lights); K.bulkhead(50.6, Y + 1.7, 15.2, 1, 0, lights, { flicker: 1, intensity: 38 });
  K.bulkhead(8.6, Y + 2.7, 22.02, 0, 1, lights); K.bulkhead(42.55, Y + 1.7, 31.2, 1, 0, lights);
  K.bulkhead(56.98, Y + 0.8, 34.5, -1, 0, lights, { intensity: 36 }); K.bulkhead(38.5, Y + 0.8, 48.98, 0, -1, lights, { intensity: 36 });

  // ---- south-east roof: atrium skylight, a stranded air handler, vents
  K.skylight(41, 39.6, 53, 45.4, Y, { broken: 0.1 });
  K.rtu(41.5, Y, 31.6, PI / 2); K.rtu(52.5, Y, 32.5, 0, { rpm: 160 });
  K.duct([[41.5, 34.2], [41.5, 36.6, 1]], Y, 0.6, 0.9, 0.7);
  K.pipeRack([45.4, 28.2], [56.2, 28.2], Y, [[0.07, M.painted.gray], [0.05, M.painted.red], [0.03, M.galvanized]]);
  K.ventilator(47, Y, 34.6, 1.1); K.ventilator(38.2, Y, 44.6, 1); K.ventilator(55.4, Y, 37.8, 0.9); K.stacks(38.4, Y, 28.0, 3, 0.4); K.gooseneck(47.2, Y, 47.9, PI);
  lights.add('emergency', V(56.8, Y + 1.7, 42.5), { dir: V(-1, -0.5, 0), intensity: 22, range: 11 });
  kit.box(56.94, Y + 1.6, 42.5, 0.1, 0.22, 0.34, M.darkSteel, { col: false }); kit.box(56.87, Y + 1.64, 42.5, 0.06, 0.14, 0.26, M.lampRed, { col: false, cast: false });
  K.gurney(45.2, Y, 47.2, 1.4, { bag: true }); K.bagged(55.8, Y, 45.2, 0.2, true); K.bagged(55.6, Y, 47.0, -0.15);
  // the low roof over the ambulance bay, seen over the south parapet
  kit.gb.forceStorey = 3;
  K.rtu(8, 4.5, 47.5, 0); K.ventilator(15, 4.5, 46, 1.1); K.stacks(4, 4.5, 50, 3);
  kit.gb.forceStorey = undefined;
}
