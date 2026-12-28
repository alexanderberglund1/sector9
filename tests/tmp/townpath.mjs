// long-range pathing on the big town map: runners from far spawns must reach a player inside the gas station
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text()); });
await page.goto('http://127.0.0.1:5173/?map=marrow');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; });
await page.waitForTimeout(1500);
const r = await page.evaluate(async () => {
  const g = window.__game, P = g.player;
  const goal = JSON.parse(new URLSearchParams(location.search).get('goal') || 'null') || [175.5, 104.5];
  P.pos.set(goal[0], 0, goal[1]); P.vel.set(0, 0, 0);
  const from = [[4.5, 8.5], [100.5, 14.5], [2.5, 44.5], [86.5, 28.5], [196.5, 45.5], [2.5, 86.5], [30.5, 130.5], [114.5, 135.5], [34, 52], [80, 59]];
  const zs = from.map(([x, z]) => g.spawnZombie('runner', x, z, {}));
  const t0 = performance.now(); const res = from.map(() => null); const minD = from.map(() => 1e9);
  const upd = [];
  while (performance.now() - t0 < 75000) {
    await new Promise((r) => setTimeout(r, 250));
    zs.forEach((z, i) => { if (!z || z.dead) return; P.pos.set(goal[0], 0, goal[1]); const d = Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z); minD[i] = Math.min(minD[i], d); if (d < 2.5 && res[i] == null) res[i] = +((performance.now() - t0) / 1000).toFixed(1); });
    if (res.every((v) => v != null)) break;
  }
  return { reached: res, minD: minD.map((v) => +v.toFixed(1)), pos: zs.map((z) => z && [+z.pos.x.toFixed(1), +z.pos.z.toFixed(1)]) };
});
console.log(JSON.stringify(r));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
