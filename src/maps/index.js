// Map registry. Each map module exports a definition:
// { id, name, subtitle, W, D, zones, doors, windows, innerWalls, spawns, playerStart, corpses, dress(kit, lights, scene) }
// Maps are loaded lazily so a chapter only downloads its own code.
export const MAPS = {
  sector9: () => import('./sector9/index.js'),
  marrow: () => import('./marrow/index.js'),
};

export async function loadMap(id) {
  const f = MAPS[id] || MAPS.sector9;
  return (await f()).default;
}

/** map requested by the URL (?map=id), else default */
export function requestedMapId() {
  const m = new URLSearchParams(location.search).get('map');
  return m && MAPS[m] ? m : 'sector9';
}
