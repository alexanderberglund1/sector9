import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/?quality=high');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
console.log(await page.evaluate(() => {
  const g = window.__game, L = g.level, F = g.flow;
  F.goal = [-1, -1]; F.update(24.5, 27.5);
  let rows = [];
  for (let z = 0; z < 56; z++) { let r = ''; for (let x = 0; x < 72; x++) { const c = L.cell(x, z); const d = F.dist[z * 72 + x]; r += isFinite(d) ? '.' : L.walkable(x, z) ? 'U' : c === 0 ? '#' : (L.blocked[z * 72 + x] ? 'b' : 'x'); } rows.push(r); }
  return rows.join('\n');
}));
await ctx.close();
