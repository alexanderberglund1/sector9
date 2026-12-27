import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/?quality=high');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
console.log(await page.evaluate(() => {
  const g = window.__game, L = g.level, F = g.flow;
  F.goal = [-1, -1]; F.update(24.5, 27.5);
  const i = (x, z) => z * 72 + x;
  return JSON.stringify({ w21: L.walkable(21, 27), w22: L.walkable(22, 27), d21: F.dist[i(21, 27)], d22: F.dist[i(22, 27)], wc21: F.wallCost[i(21, 27)], wc22: F.wallCost[i(22,27)], c21: L.cell(21,27), max: Math.max(...Array.from(F.dist).filter(isFinite)) });
}));
await ctx.close();
