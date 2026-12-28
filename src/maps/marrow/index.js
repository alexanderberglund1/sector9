// Marrow Creek: the township outside the Halvard complex (campaign chapter 1, "Quarantine Line").
// Blocks carry a style that the building kit (world/buildings.js) turns into houses, shops, the
// church and the checkpoint; dress.js places the street props and interiors.js the furniture.
//
// The route runs north to south (x = east, z = south, 1 cell = 1 m):
//   z   0-26  Halvard perimeter: drainage culvert (start), security fence, service road
//   z  26-64  Elm Street and Birch Lane: houses with yards, three of them enterable
//   z  64-95  Main Street: shops (corner store, diner, pharmacy enterable)
//   z  95-137 the south side: park, post office, police station, gas station, Cedar Court
//   z 137-159 the army quarantine line across Route 9: barrier wall, gate, towers, compound
import { dressMarrow } from './dress.js';

const zones = [], blocks = [], doors = [], windows = [], innerWalls = [], ground = [];
// open-sky area; zones listed later win where they overlap
const Z = (key, name, x0, z0, x1, z1, o = {}) => zones.push({ key, name, x0, z0, x1, z1, h: 40, sky: true, floor: 'lawn', wall: 'corridor', ...o });
const G = (x0, z0, x1, z1, mat) => ground.push([x0, z0, x1, z1, mat]);

/**
 * A building (x1/z1 exclusive). Without rooms it is a solid block with a facade. With rooms it is
 * an enterable shell: 1 m outer walls around a roofed interior zone.
 *   door: side of the front door (n/s/e/w), 2 cells, centred unless doorAt is given
 *   back: side of a second exit     split: 'x' | 'z' adds a partition with a doorway
 *   win:  [[side, coord], ...] 2-cell window openings
 */
function building(x0, z0, x1, z1, o) {
  blocks.push({ x0, z0, x1, z1, h: o.h, wall: o.wall, roof: o.roof || 'roofTar', style: o.style });
  if (!o.rooms) return;
  zones.push({ key: o.key, name: o.name, x0: x0 + 1, z0: z0 + 1, x1: x1 - 1, z1: z1 - 1, h: o.ih ?? 2.7, floor: o.floor || 'wood', wall: o.paint || 'office' });
  const cx = Math.floor((x0 + x1) / 2) - 1, cz = Math.floor((z0 + z1) / 2) - 1;
  const opening = (list, side, a) => {
    if (side === 'n') list.push([a, z0, a + 1, z0]);
    if (side === 's') list.push([a, z1 - 1, a + 1, z1 - 1]);
    if (side === 'w') list.push([x0, a, x0, a + 1]);
    if (side === 'e') list.push([x1 - 1, a, x1 - 1, a + 1]);
  };
  const along = (side) => (side === 'n' || side === 's' ? cx : cz);
  opening(doors, o.door, o.doorAt ?? along(o.door));
  if (o.back) opening(doors, o.back, o.backAt ?? along(o.back) + 2);
  if (o.split === 'x') {          // partition at constant x, doorway near the front
    const px = cx + 1 + (o.splitOff || 0);
    innerWalls.push([px, z0 + 1, px, z1 - 2]);
    const dz = o.door === 'n' ? z0 + 2 : z1 - 4;
    doors.push([px, dz, px, dz + 1]);
  } else if (o.split === 'z') {   // partition at constant z
    const pz = cz + 1 + (o.splitOff || 0);
    innerWalls.push([x0 + 1, pz, x1 - 2, pz]);
    const dx = o.door === 'w' ? x0 + 2 : x1 - 4;
    doors.push([dx, pz, dx + 1, pz]);
  }
  for (const [side, a] of o.win || []) opening(windows, side, a);
}

// ------------------------------------------------------------------ areas
Z('outskirts', 'MARROW CREEK', 1, 1, 199, 159);
Z('perimeter', 'HALVARD PERIMETER', 1, 1, 199, 26);
Z('elm', 'ELM STREET', 1, 26, 70, 64);
Z('birch', 'BIRCH LANE', 70, 26, 121, 64);
Z('route9', 'ROUTE 9', 121, 26, 137, 137);
Z('church', 'ST. BRENDAN\'S', 137, 26, 199, 64);
Z('main', 'MAIN STREET', 1, 64, 121, 95);
Z('main_e', 'MAIN STREET', 137, 64, 199, 95);
Z('park', 'MEMORIAL PARK', 1, 95, 42, 137);
Z('cedar', 'CEDAR COURT', 42, 95, 121, 137);
Z('gas', 'GAS STATION', 137, 95, 199, 137);
Z('checkpoint', 'QUARANTINE CHECKPOINT', 1, 137, 199, 159);
// the storm culvert under the perimeter berm: the player comes out of Halvard through it
zones.push({ key: 'culvert', name: 'STORM CULVERT', x0: 20, z0: 3, x1: 25, z1: 19, h: 2.4, floor: 'floorConcreteWet', wall: 'pump' });

// ------------------------------------------------------------------ Halvard perimeter (north)
building(19, 2, 26, 19, { h: 3.0, wall: 'concrete', roof: 'lawn' });   // berm over the culvert
// the security fence along z 17.5 is a chain-link prop (dress.js), with a collapsed section at x 90-97
building(138, 8, 146, 14, { h: 3.0, wall: 'cabin', style: { kind: 'cabin', front: 's', sign: 'SECURITY' } });   // gatehouse
building(60, 4, 84, 12, { h: 8, wall: 'brickDark', style: { kind: 'shop', front: 's', storefront: false, sign: 'HALVARD BIOSCIENCES   ANNEX C', signOnWall: true, signBg: '#1c2a33', signFg: '#d8e2e6', upper: 7 } });

// ------------------------------------------------------------------ houses
// house(x0, z0, x1, z1, wall, eave height, style, building options). Eaves over 4.4 m are two storeys.
// front: the side facing the street. roof: gable (ridge parallel to the front unless ridge says) or hip.
const house = (x0, z0, x1, z1, wall, h, style, o = {}) => building(x0, z0, x1, z1, { h, wall, style: { kind: 'house', ...style }, ...o });

// Elm Street (x 44-52): west side faces east, yards 5 m deep
house(24, 29, 36, 38, 'sidingWhite', 5.4, { front: 'e', shutters: 'black', porch: 'entry', chimney: 'end', roofColor: 'black' });
house(24, 46, 36, 56, 'sidingBlue', 5.6, { front: 'e', roof: 'hip', porch: 'full', chimney: 'ridge' },
  { rooms: true, key: 'h_elm2', name: '14 ELM STREET', paint: 'home', door: 'e', back: 'w', split: 'z', win: [['e', 47], ['e', 53], ['n', 29], ['s', 31], ['w', 48]] });
house(6, 30, 18, 39, 'brickDark', 5.2, { front: 'n', roof: 'hip', chimney: 'ridge', roofColor: 'brown', shutters: 'white', trim: 'cream' });
house(6, 46, 18, 55, 'sidingGreen', 3.4, { front: 'n', ridge: 'z', porch: 'full', roofColor: 'black', trim: 'cream' });
building(2, 30, 5, 34, { h: 2.4, wall: 'sidingGray', style: { kind: 'house', front: 's', roofColor: 'gray', pitch: 0.4 } });   // shed
// east side faces west
house(60, 28, 71, 38, 'sidingRed', 3.4, { front: 'w', ridge: 'x', porch: 'full', trim: 'cream', chimney: 'end' },
  { rooms: true, key: 'h_elm1', name: '9 ELM STREET', paint: 'homeBlue', door: 'w', back: 'e', split: 'x', win: [['w', 29], ['w', 35], ['n', 62], ['s', 66], ['e', 30]] });

// Birch Lane (z 45-51): north side faces south, south side faces north
house(76, 29, 86, 38, 'sidingYellow', 3.2, { front: 's', roof: 'hip', porch: 'entry', shutters: 'green', roofColor: 'brown' });
house(92, 29, 102, 38, 'sidingWhite', 5.4, { front: 's', shutters: 'black', porch: 'entry', chimney: 'end', roofColor: 'black' });
house(108, 29, 118, 38, 'sidingGreen', 3.4, { front: 's', ridge: 'z', porch: 'full', trim: 'cream' });
house(74, 57, 85, 65, 'sidingSlate', 3.4, { front: 'n', pitch: 0.78, porch: 'entry', roofColor: 'black', chimney: 'ridge' },
  { rooms: true, key: 'h_birch', name: '31 BIRCH LANE', paint: 'homeGreen', door: 'n', win: [['n', 75], ['n', 82], ['s', 77], ['e', 60], ['w', 60]] });
house(91, 57, 102, 65, 'sidingRed', 3.2, { front: 'n', roof: 'hip', shutters: 'white', chimney: 'ridge' });
house(108, 57, 118, 65, 'sidingGray', 5.2, { front: 'n', shutters: 'black', porch: 'entry', roofColor: 'brown', chimney: 'end' });

// ------------------------------------------------------------------ St. Brendan's (east of Route 9)
building(150, 36, 172, 52, { h: 6.4, wall: 'brickDark', style: { kind: 'church', front: 'w' }, rooms: true, key: 'church_in', name: 'ST. BRENDAN\'S', door: 'w', ih: 5.6, floor: 'floorTile', paint: 'church', win: [['n', 154], ['n', 160], ['n', 166], ['s', 154], ['s', 160], ['s', 166]] });
building(144, 35, 150, 41, { h: 14, wall: 'brickDark', roof: 'roofTar' });   // bell tower (steeple in dress.js)
house(172, 38, 180, 46, 'brickDark', 4.6, { front: 'w', roof: 'hip', chimney: 'ridge', trim: 'cream', roofColor: 'black' });   // rectory
house(186, 30, 196, 40, 'sidingGreen', 5.2, { front: 'w', porch: 'entry', shutters: 'black' });
house(186, 50, 196, 60, 'sidingCream', 3.4, { front: 'w', ridge: 'x', porch: 'full', roofColor: 'red' });

// ------------------------------------------------------------------ Main Street
// shop(x0, z0, x1, z1, wall, height, style, building options): storefront, sign band, awning,
// upper windows, cornice and parapet. Enterable shops glaze their front with real (smashed) windows.
const shop = (x0, z0, x1, z1, wall, h, style, o = {}) => building(x0, z0, x1, z1, { h, wall, style: { kind: 'shop', ...style }, ...o });

// north side, fronts face south onto the street (sidewalk z 77-80)
shop(4, 66, 26, 77, 'block', 6.0, { front: 's', sign: 'DALE\'S AUTO REPAIR', signBg: '#c9c2a8', signFg: '#7a1712', bays: [5, 9], doorAt: 15, band: 'red' });
shop(28, 66, 41, 77, 'brickPainted', 5.2, { front: 's', sign: 'CORNER MARKET', signBg: '#1f3a2a', signFg: '#e2dcc4', awning: 'green', kick: 'green' },
  { rooms: true, key: 'corner', name: 'CORNER MARKET', paint: 'shop', door: 's', back: 'n', win: [['s', 29], ['s', 31], ['s', 35], ['s', 37], ['e', 70]] });
shop(56, 66, 72, 77, 'brick', 7.4, { front: 's', sign: 'HOLLIS HARDWARE', signBg: '#e0d8bd', signFg: '#5a1a14', awning: 'red', ghost: { side: 'w', text: 'HOLLIS\nHARDWARE & FEED' } });
shop(74, 66, 88, 77, 'sidingWhite', 5.0, { front: 's', sign: 'RAY\'S DINER', signBg: '#8c1c17', signFg: '#f0e6cf', kick: 'red', band: 'red' },
  { rooms: true, key: 'diner', name: 'RAY\'S DINER', paint: 'diner', door: 's', back: 'n', split: 'z', splitOff: -2, win: [['s', 76], ['s', 78], ['s', 82], ['s', 84], ['e', 72]] });
shop(90, 66, 106, 77, 'brickPainted', 6.6, { front: 's', sign: 'MARROW PHARMACY', signBg: '#eae6da', signFg: '#1d4f3a', awning: 'blue' },
  { rooms: true, key: 'pharmacy', name: 'PHARMACY', paint: 'clinic', door: 's', split: 'z', splitOff: -1, win: [['s', 92], ['s', 94], ['s', 100], ['s', 102]] });
shop(108, 66, 120, 77, 'brickDark', 8.2, { front: 's', storefront: false, sign: 'GRANGE HALL  No. 48', signOnWall: true, signBg: '#4a3a2a', signFg: '#d8cfb2', upper: 3 });
shop(138, 66, 154, 77, 'brick', 9.0, { front: 's', storefront: false, sign: 'MARROW SAVINGS & LOAN', signOnWall: true, signBg: '#c9c3ae', signFg: '#23201b', upper: 4 });
shop(158, 66, 178, 77, 'sidingBlue', 6.2, { front: 's', sign: 'NORTHWOOD BAIT & TACKLE', signBg: '#d9cfa8', signFg: '#1d3456', awning: 'tan' });
shop(182, 66, 196, 77, 'block', 4.8, { front: 's', sign: 'SPIN CITY LAUNDROMAT', signBg: '#2a5d8a', signFg: '#f2f0e6' });

// south side, fronts face north (sidewalk z 92-95)
shop(44, 96, 60, 107, 'brick', 6.6, { front: 'n', storefront: false, sign: 'POST OFFICE   MARROW CREEK', signOnWall: true, signBg: '#20324a', signFg: '#e6e2d4', upper: 4 });
shop(64, 96, 80, 105, 'sidingGreen', 5.0, { front: 'n', sign: 'KESSLER INSURANCE', signBg: '#e8e4d8', signFg: '#24402c', awning: 'black' });
shop(86, 96, 118, 110, 'brickPainted', 7.0, { front: 'n', storefront: false, sign: 'MARROW CREEK POLICE DEPT.', signOnWall: true, signBg: '#14213a', signFg: '#e9e6da', upper: 8 },
  { rooms: true, key: 'police', name: 'MARROW CREEK POLICE', paint: 'station', door: 'n', back: 's', split: 'x', splitOff: -4, floor: 'floorTile', ih: 3.0, win: [['n', 90], ['n', 108], ['n', 113], ['e', 101]] });
// the station armory, walled off in the south-east corner; its door (x 111, z 105-106) is a lockdown shutter in chapter 1
innerWalls.push([111, 103, 116, 103], [111, 104, 111, 108]);
doors.push([111, 105, 111, 106]);
zones.push({ key: 'armory', name: 'ARMORY', x0: 112, z0: 104, x1: 117, z1: 109, h: 3.0, floor: 'floorTile', wall: 'station' });
// gas station store (the canopy and pumps are props in dress.js)
shop(166, 98, 184, 110, 'block', 4.6, { front: 'w', sign: 'QUIK-STOP', signBg: '#b5231b', signFg: '#f6f2e6', band: 'red', kick: 'red' },
  { rooms: true, key: 'gas_in', name: 'QUIK-STOP', door: 'w', floor: 'floorTile', paint: 'shop', ih: 3.0, win: [['w', 99], ['w', 101], ['w', 105], ['w', 107], ['n', 170], ['n', 178]] });
shop(186, 112, 196, 120, 'block', 3.6, { front: 'w', sign: 'CAR WASH', signBg: '#1d4f86', signFg: '#f2f0e6', bays: [4] });

// ------------------------------------------------------------------ Cedar Court (z 127-133), houses face south
house(48, 112, 58, 120, 'sidingWhite', 3.2, { front: 's', roof: 'hip', porch: 'entry', shutters: 'blue' });
house(66, 112, 77, 120, 'sidingTan', 5.2, { front: 's', porch: 'full', roofColor: 'black', chimney: 'end' },
  { rooms: true, key: 'h_cedar', name: '6 CEDAR COURT', paint: 'homeRose', door: 's', win: [['s', 67], ['s', 74], ['n', 69], ['e', 115], ['w', 115]] });
house(84, 112, 94, 120, 'sidingCream', 5.4, { front: 's', shutters: 'red', porch: 'entry' });
house(102, 112, 112, 120, 'brick', 3.2, { front: 's', roof: 'hip', roofColor: 'brown', chimney: 'ridge' });

// ------------------------------------------------------------------ quarantine line (south)
// HESCO bastions with the Route 9 gate (x 123-135), watchtowers either side, the compound behind
building(1, 137, 123, 139, { h: 2.4, wall: 'hesco', roof: 'hescoTop' });
building(135, 137, 199, 139, { h: 2.4, wall: 'hesco', roof: 'hescoTop' });
building(117, 140, 120, 143, { h: 2.4, wall: 'hesco', roof: 'hescoTop', style: { kind: 'watchtower', front: 'n' } });
building(138, 140, 141, 143, { h: 2.4, wall: 'hesco', roof: 'hescoTop', style: { kind: 'watchtower', front: 'n' } });
building(96, 146, 108, 153, { h: 2.8, wall: 'cabin', style: { kind: 'cabin', front: 'n', sign: 'FORWARD COMMAND' } });
building(146, 145, 156, 152, { h: 2.0, wall: 'canvasWhite', style: { kind: 'tent', front: 'w', cross: true } });
building(60, 146, 70, 152, { h: 1.8, wall: 'canvasOlive', style: { kind: 'tent', front: 'n' } });
building(76, 146, 86, 152, { h: 1.8, wall: 'canvasOlive', style: { kind: 'tent', front: 'n' } });

// ------------------------------------------------------------------ ground surfacing (later wins)
G(1, 19, 199, 26, 'asphaltDry');          // perimeter service road
G(124, 1, 134, 19, 'asphaltDry');         // Route 9 north of the fence (to Halvard)
G(44, 26, 52, 80, 'asphalt');             // Elm Street
G(52, 45, 124, 51, 'asphalt');            // Birch Lane
G(1, 80, 199, 92, 'asphalt');             // Main Street
G(124, 26, 134, 160, 'asphalt');          // Route 9
G(137, 95, 186, 128, 'asphaltDry');       // gas station forecourt
G(44, 127, 124, 133, 'asphalt');          // Cedar Court
G(1, 139, 199, 159, 'asphaltDry');        // checkpoint hard standing
G(36, 39, 41, 43, 'asphaltDry');          // driveways
G(55, 38, 60, 42, 'asphaltDry');
G(86, 38, 91, 42, 'asphaltDry');
G(86, 54, 90, 58, 'asphaltDry');
G(59, 120, 65, 124, 'asphaltDry');

const SPAWNS = [
  // perimeter grounds and the fence line
  [4.5, 8.5], [40.5, 8.5], [100.5, 14.5], [160.5, 6.5], [195.5, 12.5],
  // residential yards
  [2.5, 44.5], [23.5, 61.5], [86.5, 28.5], [103.5, 27.5], [119.5, 58.5], [196.5, 45.5], [182.5, 61.5],
  // Main Street ends, back lots
  [2.5, 86.5], [196.5, 86.5], [64.5, 64.5], [180.5, 64.5],
  // south side
  [8.5, 100.5], [30.5, 130.5], [62.5, 110.5], [120.5, 100.5], [192.5, 100.5], [196.5, 130.5], [44.5, 135.5], [114.5, 135.5],
];
const CORPSES = [[47.5, 40.5, 'walker'], [60.5, 85.5, 'walker'], [96.5, 89.5, 'walker'], [128.5, 70.5, 'walker'], [150.5, 104.5, 'walker'], [126.5, 126.5, 'walker'], [31.5, 54.5, 'walker']];

export default {
  id: 'marrow',
  name: 'MARROW CREEK',
  subtitle: 'QUARANTINE LINE — 03:40',
  W: 200, D: 160,
  chunk: 24,
  outdoor: true,
  zones, doors, windows, innerWalls, blocks, ground,
  borderH: 3.4, borderWall: 'hedge', borderTop: 'needles',
  atmosphere: {
    sky: { cover: 0.52 },
    moonColor: 0x92aee6, moonIntensity: 0.6, moonVol: 0.22,
    fog: { density: 0.014, color: [0.0019, 0.0017, 0.0017] },
    exposure: { key: 0.06, maxE: 2.0 },   // a moonlit town reads darker than the lit facility: let the eye adapt further
  },
  spawns: SPAWNS,
  playerStart: [22.5, 0, 5.5],
  // survival specimens on top of the standard mix: [type, first wave, weight, growth per wave, max growth, intro label]
  waveTypes: [['riot', 3, 0.07, 0.012, 0.08, 'RIOT UNITS — FLANK THE SHIELDS']],
  // survival drops the player at the crossroads in the middle of town, looking down Main Street
  survivalStart: { pos: [129.5, 0, 80.5], yaw: Math.PI / 2 },
  // title screen: a figure on Main Street, the barricade and the dead streetlights behind it
  menuStage: { at: [125.5, 80.5], yaw: Math.PI / 2, type: 'walker', maxE: 0.85 },
  corpses: CORPSES,
  dress: dressMarrow,
};
