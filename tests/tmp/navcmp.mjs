import { Level } from '../../src/world/level.js';
import { FlowField } from '../../src/game/nav.js';
import { FlowField as Old } from './nav_old.mjs';
import s9 from '../../src/maps/sector9/index.js';
const kit = null;
const check = (map, goals, name) => {
  const L = new Level(map); L.finalizeNav();
  const A = new FlowField(L), B = new Old(L);
  let maxDiff = 0, mism = 0, wpDiff = 0;
  const o1 = {}, o2 = {};
  for (const [x, z] of goals) {
    A.update(x, z); B.update(x, z);
    for (let i = 0; i < A.dist.length; i++) { const a = A.dist[i], b = B.dist[i]; if (a === b) continue; if (!isFinite(a) || !isFinite(b)) mism++; else maxDiff = Math.max(maxDiff, Math.abs(a - b)); }
    for (let k = 0; k < 300; k++) { const px = 1 + Math.random() * (map.W - 2), pz = 1 + Math.random() * (map.D - 2); A.waypoint(px, pz, o1); B.waypoint(px, pz, o2); if (o1.x !== o2.x || o1.z !== o2.z) wpDiff++; }
  }
  // runtime door seal changes the field too
  L.setSealed(7, 29, 8, 29, true); A.update(goals[0][0] + 0.5, goals[0][1]); B.update(goals[0][0] + 0.5, goals[0][1]);
  for (let i = 0; i < A.dist.length; i++) if (A.dist[i] !== B.dist[i]) mism++;
  console.log(name, JSON.stringify({ maxDiff, mism, wpDiff }));
};
check(s9, [[24.5, 27.5], [8, 40], [60, 12], [40, 45], [3, 3]], 'sector9');
const W = 200, D = 160, blocks = [];
for (let z = 6; z < D - 10; z += 22) for (let x = 6; x < W - 10; x += 26) blocks.push({ x0: x, z0: z, x1: x + 14, z1: z + 12, h: 6, wall: 'brick' });
check({ W, D, zones: [{ key: 'town', name: 'T', x0: 1, z0: 1, x1: W - 1, z1: D - 1, h: 40, sky: true, floor: 'asphalt' }], doors: [], windows: [], blocks }, [[3.5, 4.5], [100, 80], [190, 150]], 'town');
