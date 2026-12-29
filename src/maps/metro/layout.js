// Harbour Street's plan: zones, doors and windows on three storeys (see index.js).
import { CAR } from '../../world/metroprops.js';

const F0 = -9.3, F1 = -4.65, F2 = 0, P = CAR.floor;
export const FY = [F0, F1, F2], LOW = 4.2, HALL = 4.65 + LOW;
export const RIDE = 12, TRAIN = { x0: 35, x1: 86, z: 38.5, cars: 3 };

const zone = (base) => (key, x0, z0, x1, z1, o = {}) => ({ key, x0, z0, x1, z1, ...base, ...o });
const track = zone({ name: 'TRACKS', f: 0, h: LOW, floor: 'floorConcreteWet', wall: 'metroTile' });
const tunnel = zone({ name: 'TUNNEL', f: 0, h: LOW, floor: 'floorConcreteWet', wall: 'lining', ceil: 'lining' });
const plat = zone({ name: 'PLATFORM', f: 0, h: LOW, lift: P, floor: 'terrazzo', wall: 'metroTile' });
const car = zone({ name: 'TRAIN', f: 0, h: LOW, lift: P, floor: 'vinylGray', wall: 'metroTile', bare: true });
const room0 = zone({ f: 0, h: LOW, floor: 'floorConcrete', wall: 'metroPlant' });
const serv = zone({ name: 'SERVICE TUNNEL', f: 1, h: 3.2, floor: 'floorConcrete', wall: 'metroPlant' });
const hall = zone({ name: 'TICKET HALL', f: 1, h: LOW, floor: 'terrazzo', wall: 'metroHall' });
const street = zone({ name: 'HARBOUR STREET', f: 2, h: 30, sky: true, floor: 'asphalt', wall: 'hospFacade' });
const T = { h: HALL };
const notch = (key, x0, z0, x1, z1, axis, a, b, o) => plat(key, x0, z0, x1, z1, { lift: 0, stairMat: 'castConcrete', ramp: { axis, a, b, y0: 0, y1: P }, ...o });

export const ZONES = [
  // ---- F0 west: crossover cavern, workshop, crew room between the two running tunnels
  tunnel('cross', 2, 24, 8, 41, { name: 'CROSSOVER' }),
  tunnel('tun1W', 8, 24, 30, 28, { name: 'TUNNEL 1 WEST' }), tunnel('tun2W', 8, 37, 30, 41, { name: 'TUNNEL 2 WEST' }),
  room0('shop', 9, 29, 17, 36, { name: 'WORKSHOP' }), room0('crew', 18, 29, 29, 36, { name: 'CREW ROOM' }),
  // ---- F0 station, track 1 (empty)
  track('trk1a', 30, 24, 48, 28), track('trk1b', 48, 24, 68, 28, T), track('trk1c', 68, 24, 71, 28), track('trk1d', 71, 24, 92, 28, T),
  // platform: low under the ticket hall and the footbridge, tall between them; steps down to the tracks at both ends
  plat('platA', 30, 28, 31, 37), plat('platB', 31, 31, 34, 34), plat('platC', 34, 28, 38, 37), plat('platD', 38, 28, 46, 31), plat('platE', 38, 34, 46, 37), plat('platF', 46, 28, 48, 37),
  plat('platG', 48, 28, 68, 37, T), plat('platH', 68, 28, 71, 37), plat('platI', 71, 28, 80, 37, T), plat('platJ', 80, 31, 83, 37, T), plat('platK', 83, 28, 84, 37, T),
  plat('platL', 84, 28, 92, 31, T), plat('platM', 84, 34, 89, 37, T), plat('platN', 89, 34, 92, 35, T),
  notch('stepNW', 31, 28, 34, 31, 'z', 28, 31), notch('stepSW', 31, 34, 34, 37, 'z', 37, 34),
  notch('stepNE', 80, 28, 83, 31, 'z', 28, 31, T), notch('stepSE', 89, 35, 92, 37, 'x', 92, 89, T),
  // stairs up: to the ticket hall (west) and to the east gallery
  { key: 'stairW', name: 'STAIR', f: 0, x0: 38, z0: 31, x1: 46, z1: 34, h: HALL, floor: 'floorConcrete', wall: 'metroTile', ramp: { axis: 'x', a: 46, b: 38, y0: P, y1: 4.65 } },
  { key: 'stairE', name: 'STAIR', f: 0, x0: 84, z0: 31, x1: 92, z1: 34, h: HALL, floor: 'floorConcrete', wall: 'metroTile', ramp: { axis: 'x', a: 84, b: 92, y0: P, y1: 4.65 } },
  // track 2: the train's strip of raised cells, a walkable gap on its far side
  track('trk2a', 30, 37, 35, 41), track('gapA', 35, 40, 48, 41), track('gapB', 48, 40, 68, 41, T), track('gapC', 68, 40, 71, 41), track('gapD', 71, 40, 86, 41, T), track('trk2e', 86, 37, 92, 41, T),
  car('carA', 35, 37, 48, 40), car('carB', 48, 37, 68, 40, T), car('carC', 68, 37, 71, 40), car('carD', 71, 37, 86, 40, T),
  // ---- F0 east: tunnel 1 (caved in), tunnel 2 up to the floodgate, its control room and a back stair
  tunnel('tun1E', 92, 24, 104, 28, { name: 'TUNNEL 1 EAST' }), tunnel('tun2E', 92, 37, 107, 41, { name: 'RIVER TUNNEL' }),
  room0('ctrlA', 93, 29, 97, 36, { name: 'FLOODGATE CONTROL' }), room0('ctrlB', 97, 32, 107, 36, { name: 'FLOODGATE CONTROL' }),
  { key: 'stairS', name: 'BACK STAIR', f: 0, x0: 97, z0: 29, x1: 105, z1: 31, h: HALL, floor: 'floorConcrete', wall: 'metroPlant', ramp: { axis: 'x', a: 97, b: 105, y0: 0, y1: 4.65 } },
  // ---- F0 the ride: same train, RIDE metres south
  tunnel('rideW', 1, 47, 35, 54, { name: 'RIVER TUNNEL' }), tunnel('rideN', 35, 47, 86, 49, { name: 'RIVER TUNNEL' }), tunnel('rideS', 35, 52, 86, 54, { name: 'RIVER TUNNEL' }), tunnel('rideE', 86, 47, 111, 54, { name: 'RIVER TUNNEL' }),
  car('rideCar', 35, 49, 86, 52),

  // ---- F1 under the street: the crater floor, service tunnels, plant rooms
  serv('pit', 14, 7, 19, 14, { name: 'CRATER', h: 30, sky: true, floor: 'brokenConcrete', wall: 'earth' }),
  serv('slab', 19, 8, 29, 13, { name: 'CRATER', wall: 'earth', h: 30, sky: true, ramp: { axis: 'x', a: 19, b: 29, y0: 0, y1: 4.65, smooth: true }, stairMat: 'asphalt' }),
  serv('servW', 10, 4, 13, 38), serv('cable', 1, 4, 9, 14, { name: 'CABLE ROOM' }), serv('fans', 1, 15, 9, 26, { name: 'FAN ROOM' }), serv('store', 1, 27, 9, 38, { name: 'TRACK STORE' }),
  serv('pipes', 14, 16, 34, 19, { name: 'PIPE GALLERY' }), serv('elec', 35, 4, 47, 20, { name: 'SWITCH ROOM' }),
  // ---- F1 ticket hall, galleries over the platform, footbridge
  hall('hallW', 14, 21, 30, 44), hall('hallA', 30, 21, 38, 44, { name: 'CONCOURSE' }), hall('hallB', 38, 21, 46, 31, { name: 'CONCOURSE' }), hall('hallC', 38, 34, 46, 44, { name: 'CONCOURSE' }), hall('hallD', 46, 21, 48, 44, { name: 'CONCOURSE' }),
  hall('galN', 48, 21, 92, 24, { name: 'NORTH GALLERY' }), hall('galS', 48, 41, 71, 44, { name: 'SOUTH GALLERY' }), hall('bridge', 68, 24, 71, 41, { name: 'FOOTBRIDGE' }), hall('galE', 92, 21, 96, 44, { name: 'EAST GALLERY' }),
  // ---- F1 east: traction power
  serv('sub', 97, 18, 111, 28, { name: 'TRACTION SUBSTATION', h: LOW }), serv('coreE', 105, 29, 111, 31, { name: 'BACK STAIR' }), serv('batt', 97, 32, 111, 44, { name: 'BATTERY ROOM' }),

  // ---- F2 the street round the crater
  street('stW', 4, 2, 14, 19), street('stN1', 14, 2, 19, 7), street('stS1', 14, 14, 19, 19), street('stN2', 19, 2, 29, 8), street('stS2', 19, 13, 29, 19), street('stE', 29, 2, 44, 19),
];
// [x0, z0, x1, z1, floor]
export const DOORS = [
  [8, 32, 8, 33, 0], [12, 28, 13, 28, 0], [17, 32, 17, 33, 0], [23, 36, 24, 36, 0],            // workshop, crew room
  [94, 28, 95, 28, 0], [101, 36, 102, 36, 0],                                                  // floodgate control
  [13, 10, 13, 11, 1], [9, 8, 9, 9, 1], [9, 20, 9, 21, 1], [9, 32, 9, 33, 1], [13, 17, 13, 18, 1], [34, 17, 34, 18, 1],   // service tunnels
  [13, 33, 13, 34, 1], [40, 20, 41, 20, 1], [20, 40, 20, 41, 1],                               // into the ticket hall, its office
  [96, 23, 96, 24, 1], [96, 37, 96, 38, 1], [108, 28, 109, 28, 1], [108, 31, 109, 31, 1],      // substation, battery room
];
export const WINDOWS = [[15, 37, 18, 37, 1], [96, 33, 96, 35, 1]];
export const INNER = [[14, 37, 20, 37, 1], [20, 38, 20, 43, 1]];
