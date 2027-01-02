// Map registry. Each map module exports a definition:
// { id, name, subtitle, W, D, zones, doors, windows, innerWalls, spawns, playerStart, corpses, dress(kit, lights, scene) }
// Maps are loaded lazily so a chapter only downloads its own code.
export const MAPS = {
  sector9: () => import('./sector9/index.js'),
  marrow: () => import('./marrow/index.js'),
  floortest: () => import('./floortest/index.js'),   // engine test (stacked floors), not in the menu
  staldric: () => import('./staldric/index.js'),     // Chapter 2
  metro: () => import('./metro/index.js'),           // Chapter 3
  pier9: () => import('./pier9/index.js'),           // Chapter 4
};

/** the firing range: only the dev server has it, a build leaves its code out altogether */
export const DEV_MAP = import.meta.env.DEV ? { id: 'range', name: 'FIRING RANGE' } : null;
if (import.meta.env.DEV) MAPS.range = () => import('./range/index.js');

/** static facts the menu shows without loading a map module */
export const MAP_INFO = [
  { id: 'sector9', name: 'SECTOR 9', sub: 'Research facility', tag: 'INDOOR · CLOSE QUARTERS' },
  { id: 'marrow', name: 'MARROW CREEK', sub: 'Quarantined town', tag: 'OUTDOOR · OPEN STREETS' },
  { id: 'staldric', name: 'ST. ALDRIC', sub: 'City hospital', tag: 'FOUR FLOORS · STAIRS AND ROOF' },
  { id: 'metro', name: 'HARBOUR STREET', sub: 'Subway station', tag: 'PLATFORM · TUNNELS · TRACK WORKERS' },
  { id: 'pier9', name: 'PIER 9', sub: 'Container harbor', tag: 'OPEN YARD · RAIN · THE DROWNED' },
];

export async function loadMap(id) {
  const f = MAPS[id] || MAPS.sector9;
  return (await f()).default;
}

/** map requested by the URL (?map=id), else default */
export function requestedMapId() {
  const m = new URLSearchParams(location.search).get('map');
  return m && MAPS[m] ? m : 'sector9';
}
