// interior tour: for every furnished zone, stand in a corner looking at its centre (flashlight on), screenshot
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=marrow');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('survival'); g.player.god = true; g.waves.stop?.(); g.flashOn = true; g.input.locked = true; });
const keys = (process.env.ZONES || 'h_elm2,h_elm1,h_birch,corner,diner,pharmacy,police,armory,gas_in,church_in,h_cedar').split(',');
const views = process.env.VIEWS ? JSON.parse((await import('fs')).readFileSync(process.env.VIEWS, 'utf8')) : null;
if (process.env.LIT) await page.evaluate(() => { const p = window.__game.pipeline.params; p.maxE = 14; p.key = 0.22; });
const list = views || [];
if (!views) for (const k of keys) {
  const z = await page.evaluate((k) => window.__game.level.map.zones.find((q) => q.key === k), k);
  if (!z) { console.log('no zone', k); continue; }
  const cx = (z.x0 + z.x1) / 2, cz = (z.z0 + z.z1) / 2;
  // two opposite corners
  list.push([k + '_a', z.x0 + 0.7, z.z0 + 0.7, cx, cz], [k + '_b', z.x1 - 0.7, z.z1 - 0.7, cx, cz]);
}
for (const [name, x, zz, tx, tz] of list) {
  await page.evaluate(([x, z, tx, tz]) => {
    const g = window.__game, P = g.player; P.pos.set(x, 0, z); P.vel?.set(0, 0, 0);
    P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = -0.22;
    for (const q of g.zombies.active) if (!q.dead) q.pos.set(1, 0, 1);
  }, [x, zz, tx, tz]);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `test-shots/it_${name}.png` });
}
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors');
await ctx.close();
