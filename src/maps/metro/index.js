// Line 4, Harbour Street station: Chapter 3 "Under the City" (?map=metro). Dressed in dress.js, planned in layout.js, played in campaign/ch3.js.
// Three storeys, 4.65 m floor to floor:
//   F2 street:   the crater where Dustoff Two came down (open sky). Its slab is the way in.
//   F1 upper:    service tunnels under the street → ticket hall → galleries over the platform →
//                traction substation and battery room at the east end
//   F0 tracks:   island platform (1.05 m over the trackbed) between two tracks, running tunnels, the
//                crossover and crew rooms (west), floodgate control (east)
// Track 2 (south) holds the train. The three things it needs lie at three ends of the map: the driver's
// key (crew room, west), traction power (substation, upper east), the river floodgate (lower east).
// The ride is a second copy of the train, RIDE metres south in a tunnel of its own that moves past it:
// the train never leaves its cells, so collision, pathing and baked light all keep working.
import { CAR } from '../../world/metroprops.js';
import { dress } from './dress.js';
import { FY, RIDE, TRAIN, ZONES, DOORS, WINDOWS, INNER } from './layout.js';

const [F0, F1] = FY, P = CAR.floor;

const SPAWNS = [
  [6.5, 4.5, 2], [42.5, 16.5, 2], [2.5, 5.5, 1], [7.5, 24.5, 1], [2.5, 36.5, 1], [45.5, 5.5, 1], [15.5, 42.5, 1], [28.5, 22.5, 1],
  [110.0, 19.5, 1], [109.5, 42.5, 1], [94.5, 42.5, 1], [69.5, 42.5, 1],
  [3.5, 26.5, 0], [3.5, 39.5, 0], [10.5, 30.5, 0], [27.5, 30.5, 0], [99.5, 25.5, 0], [105.5, 39.0, 0], [105.5, 33.5, 0], [58.5, 25.5, 0], [90.5, 40.0, 0],
];
const RIDE_SPAWNS = [[36.5, 50.5, 0], [38.5, 50.5, 0], [40.5, 50.5, 0]];   // the ride is cut off from the station: only one of the two lists is ever within reach
const CORPSES = [[25.5, 34.5, 'walker', 1], [60.5, 31.5, 'walker', 0], [75.5, 34.5, 'walker', 0], [11.5, 14.5, 'walker', 1], [100.5, 24.5, 'walker', 1], [21.5, 31.5, 'walker', 0]];

// ?map=metro&ride starts survival on the moving train (developer shortcut while there is no mission)
const RIDING = typeof location !== 'undefined' && new URLSearchParams(location.search).has('ride');

export default {
  id: 'metro',
  name: 'HARBOUR STREET',
  subtitle: 'LINE 4 · SUBWAY STATION',
  W: 112, D: 56,
  floorY: FY,
  keep: { zone: 'ride', x0: TRAIN.x0 + 0.55 },   // nobody steps off the moving train
  climb: 1.2,                          // the infected climb the platform edge
  islands: ['rideW', 'rideN', 'rideS', 'rideE', 'rideCar'],   // cut off from the station on purpose
  set: 'hospital', metro: true,
  models: ['metrocar', 'metroset', 'heli'],
  zones: ZONES, doors: DOORS, windows: WINDOWS, innerWalls: INNER,
  spawns: [...SPAWNS, ...RIDE_SPAWNS],
  playerStart: RIDING ? [76.5, F0 + P, TRAIN.z + RIDE] : [31.5, 0, 12.5],
  survivalStart: { pos: RIDING ? [76.5, F0 + P, TRAIN.z + RIDE] : [54.5, F0 + P, 32.5], yaw: RIDING ? Math.PI / 2 : -Math.PI / 2 },
  menuStage: { at: [66, 29.5], yaw: Math.PI / 2, type: 'walker', f: 0 },
  caps: [[0, 0, 48, 2, 15], [0, 0, 4, 21, 12], [44, 0, 48, 21, 13], [0, 19, 48, 22, 11]],   // the fronts along Harbour Street
  outside: { wall: 'hospFacade', roof: 'roofTar', coping: 'coping' },
  atmosphere: {
    // first grey light through smoke
    sky: { cover: 0.7, zenith: [0.12, 0.14, 0.18], horizon: [0.3, 0.26, 0.24], glow: [0.3, 0.15, 0.07], cloudLit: [0.26, 0.24, 0.23] },
    moonColor: 0xaebbd6, moonIntensity: 4.4, moonVol: 0.05, moonShadowR: 30,
    fog: { density: 0.022, color: [0.004, 0.0036, 0.0036] },
    exposure: { key: 0.07, maxE: 2.4 },
  },
  waveTypes: [['lineman', 1, 0.4, 0.03, 0.3, 'NIGHT SHIFT']],
  ambience: [['fire', 38.6, 0.8, 8, 0.7, 4], ['machine', 104.5, F1 + 1.2, 20.7, 0.4, 3], ['hum', 104.5, F1 + 1.5, 27, 0.10, 2], ['hum', 41, F1 + 2, 9, 0.08, 2], ['machine', 2.5, F1 + 1.4, 21, 0.3, 3], ['hum', 60, F0 + 3, 32, 0.07, 3], ['drips', 97, F0 + 1, 39, 0.5, 3], ['drips', 12, F0 + 1, 26, 0.45, 3], ['drips', 24, F1 + 1, 17.5, 0.3, 3]],
  corpses: CORPSES,
  dress,
};
