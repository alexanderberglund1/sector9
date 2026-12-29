// nav steps a body cannot take: every link between walkable cells is flooded on a 0.1 m grid with a real
// collision radius. env: MAP, R (0.36), GI. Prints the cells of each broken link and the props beside it.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 320, height: 180 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'staldric'}&quality=low${process.env.XQ || ""}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const r = await page.evaluate((R) => {
  const L = window.__game.level, S = 10, out = [], F = L.F || 1;
  const free = (x, z, f, y) => {
    for (const b of L.boxesNear(x, z, R + 0.5)) {
      if (!b.solid || y + 1.6 <= b.min.y || y >= b.max.y - 0.25) continue;
      const qx = Math.max(b.min.x, Math.min(x, b.max.x)), qz = Math.max(b.min.z, Math.min(z, b.max.z));
      if ((x - qx) ** 2 + (z - qz) ** 2 < R * R) return false;
    }
    for (let cz = Math.floor(z - R); cz <= Math.floor(z + R); cz++) for (let cx = Math.floor(x - R); cx <= Math.floor(x + R); cx++) {
      const c = L.cell(cx, cz, f); if (c === 1 || c === 2 || c === 4) continue;
      const qx = Math.max(cx, Math.min(x, cx + 1)), qz = Math.max(cz, Math.min(z, cz + 1));
      if ((x - qx) ** 2 + (z - qz) ** 2 < R * R) return false;
    }
    return true;
  };
  let links = 0, shut = 0;
  for (let f = 0; f < F; f++) for (let z = 0; z < L.D; z++) for (let x = 0; x < L.W; x++) {
    if (!L.walkable(x, z, f) || L.zoneData(x + 0.5, z + 0.5, L.multi ? L.base[f] : 0)?.ramp) continue;
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      if (!L.walkable(x + dx, z + dz, f)) continue; links++; if (!L.passable(x, z, dx, dz, f)) { shut++; continue; }
      if (![...L.boxesNear(x + 0.5 + dx / 2, z + 0.5 + dz / 2, 1.5)].length) continue;
      const M = 0.5, w = (1 + dx + 2 * M) * S, h = (1 + dz + 2 * M) * S, y = L.multi ? L.floorH(x + 0.5, z + 0.5, f) : 0;
      const at = (i, j) => [x - M + (i + 0.5) / S, z - M + (j + 0.5) / S], seen = new Uint8Array(w * h), ok = new Uint8Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [px, pz] = at(i, j); ok[j * w + i] = free(px, pz, f, y) ? 1 : 0; }
      const inA = (i, j) => { const [px, pz] = at(i, j); return Math.floor(px) === x && Math.floor(pz) === z; }, inB = (i, j) => { const [px, pz] = at(i, j); return Math.floor(px) === x + dx && Math.floor(pz) === z + dz; };
      const q = []; let a = 0, b = 0, hit = false;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (ok[j * w + i]) { if (inA(i, j)) { a++; seen[j * w + i] = 1; q.push([i, j]); } else if (inB(i, j)) b++; }
      while (q.length && !hit) { const [i, j] = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= w || v >= h || !ok[v * w + u] || seen[v * w + u]) continue; seen[v * w + u] = 1; if (inB(u, v)) { hit = true; break; } q.push([u, v]); } }
      if (!hit) out.push([f, x, z, dx ? 'E' : 'S', a, b, L.zoneData(x + 0.5, z + 0.5, L.multi ? L.base[f] : 0)?.key]);
    }
  }
  const F0 = window.__game.flow, s = L.map.playerStart; F0.update(s[0], s[2], s[1]); const lost = []; for (let f = 0; f < F; f++) for (let z = 0; z < L.D; z++) for (let x = 0; x < L.W; x++) if (L.walkable(x, z, f) && !L.map.islands?.includes(L.map.zones[L.zoneOf(x, z, f)]?.key) && !isFinite(F0.distAt(x + 0.5, z + 0.5, f))) lost.push([f, x, z, L.zoneData(x + 0.5, z + 0.5, L.multi ? L.base[f] : 0)?.key].join(',')); const bad = L.map.spawns.filter(([x, z, f = 0]) => !L.walkable(Math.floor(x), Math.floor(z), f) || !isFinite(F0.distAt(x, z, f))); let t = null; if (L._finalizeFit) { t = performance.now(); if (L.multi) L._finalizeFit(); t = performance.now() - t; } return { links, shut, out, lost, bad, ms: t };
}, +(process.env.R || 0.36));
const by = {}; for (const o of r.out) (by[o[6]] ||= []).push(`${o[1]},${o[2]}${o[3]}(${o[4]}/${o[5]})`);
console.log(`${r.links} links, ${r.shut} shut by nav, ${r.out.length} still blocked for a body; ${r.lost.length} cells cut off: ${r.lost.slice(0, 40).join(' ')}; bad spawns ${JSON.stringify(r.bad)}; clearance grid ${r.ms?.toFixed(0)} ms`); for (const k in by) console.log(k.padEnd(9), by[k].join(' '));
await ctx.close();
