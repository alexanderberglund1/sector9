import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.player.pos.set(11, 0, 45); });
await page.waitForTimeout(1500);
await page.evaluate(() => window.__game.world.lights.setZonePower('generator', 'red'));
await page.waitForTimeout(2500);
console.log(JSON.stringify(await page.evaluate(() => {
  const g = window.__game, G = g.world.gi, L = g.world.lights, zi = L.level.map.zones.findIndex((q) => q.key === 'generator');
  const fromH = (h) => { const e = (h >> 10) & 31, m = h & 1023; return e ? Math.pow(2, e - 15) * (1 + m / 1024) : Math.pow(2, -14) * m / 1024; };
  const sum = () => { const t = G._base, d = G.texture0.image.data; let b = [0, 0, 0], c = [0, 0, 0], n = 0;
    for (let i = 0; i < G.count; i++) { if (G._pZone[i] !== zi || !t[i * 13 + 12]) continue; n++; for (let k = 0; k < 3; k++) { b[k] += t[i * 13 + k]; c[k] += fromH(d[i * 4 + k]); } }
    return { n, base: b.map((v) => +(v / n).toFixed(4)), now: c.map((v) => +(v / n).toFixed(4)) }; };
  const red = sum(); L.setZonePower('generator', 'normal', { instant: true }); L.update(0.016, g.player.pos); G.applyPower(L); return { k: G._kAdd, red, normal: sum() };
})));
await ctx.close();
