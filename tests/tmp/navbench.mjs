// flow-field cost on a town-sized open grid (node, no browser)
import { Level } from '../../src/world/level.js';
import { FlowField } from '../../src/game/nav.js';
const W = +(process.env.W || 200), D = +(process.env.D || 160);
const blocks = [];
for (let z = 6; z < D - 10; z += 22) for (let x = 6; x < W - 10; x += 26) blocks.push({ x0: x, z0: z, x1: x + 14, z1: z + 12, h: 6, wall: 'brick' });
const map = { W, D, zones: [{ key: 'town', name: 'T', x0: 1, z0: 1, x1: W - 1, z1: D - 1, h: 40, sky: true, floor: 'asphalt' }], doors: [], windows: [], blocks };
const L = new Level(map); L.finalizeNav();
const F = new FlowField(L);
let walk = 0; for (let i = 0; i < W * D; i++) if (L.walkable(i % W, (i / W) | 0)) walk++;
const t0 = performance.now(); let n = 0;
for (let k = 0; k < 60; k++) { F.update(3.5 + k * 0.9 + 0.01, 4.5); n++; }
const ms = (performance.now() - t0) / n;
console.log(JSON.stringify({ W, D, walkable: walk, msPerUpdate: +ms.toFixed(2) }));
