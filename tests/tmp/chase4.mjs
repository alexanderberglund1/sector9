// St. Aldric: runners from the morgue (basement) and the ambulance bay must reach a player on the roof
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));   // env GI: reuse one baked file while a layout changes
await page.goto('http://127.0.0.1:5173/?map=staldric&quality=low');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  g.player.pos.set(30.5, 9.3, 22.5); window.__z = [g.spawnZombie('runner', 45.5, 33.5, {}, -4.65), g.spawnZombie('runner', 10.5, 47.5, {}, 0)]; });
const t0 = Date.now(); let r;
while (Date.now() - t0 < 150000) {
  await page.waitForTimeout(2000);
  r = await page.evaluate(() => { const P = window.__game.player.pos; return window.__z.map((z) => ({ p: [+z.pos.x.toFixed(1), +z.pos.y.toFixed(2), +z.pos.z.toFixed(1)], d: +Math.hypot(z.pos.x - P.x, z.pos.y - P.y, z.pos.z - P.z).toFixed(1) })); });
  if (r.every((z) => z.d < 2.5)) break;
}
console.log(JSON.stringify({ secs: ((Date.now() - t0) / 1000).toFixed(0), r })); console.log(errs.length ? errs.join('\n') : 'no errors'); await ctx.close();
