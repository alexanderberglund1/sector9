// grass: stats, then views over the densest lawns (night with flashlight, and LIT for detail)
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/?map=marrow');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
const info = await page.evaluate(() => { const G = window.__game.world.grass; return G ? { chunks: G.chunks.length, count: G.count, top: G.chunks.map((c) => [c.count, +c.boundingSphere.center.x.toFixed(1), +c.boundingSphere.center.z.toFixed(1)]).sort((a, b) => b[0] - a[0]).slice(0, 6) } : null; });
console.log('grass', JSON.stringify(info));
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('survival'); g.player.god = true; g.waves.prepT = 1e9; g.flashOn = true; g.input.locked = true; });
const views = process.env.V ? JSON.parse(process.env.V) : info.top.slice(0, 4).map(([, x, z], i) => [`g${i}`, x - 5, z - 5, x + 3, z + 3]);
for (const lit of process.env.LITONLY ? [1] : [0, 1]) {
  if (lit) await page.evaluate(() => { const p = window.__game.pipeline.params; p.maxE = 14; p.key = 0.22; });
  for (const [name, x, zz, tx, tz, pitch] of views) {
    await page.evaluate(([x, z, tx, tz, pitch]) => {
      const g = window.__game, P = g.player; P.pos.set(x, 0, z); P.vel?.set(0, 0, 0);
      P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = pitch ?? -0.3;
      for (const q of g.zombies.active) if (!q.dead) q.pos.set(1, 0, 1);
    }, [x, zz, tx, tz, pitch]);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `test-shots/gr_${name}_${lit ? 'lit' : 'night'}.png` });
  }
}
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors');
await ctx.close();
