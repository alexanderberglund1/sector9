// do they walk to the player? several types from several spots of the west tunnels, on ?map=metro
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/?map=metro&quality=low'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
const r = await page.evaluate(async () => {
  const g = window.__game, sleep = (ms) => new Promise((q) => setTimeout(q, ms)), out = [];
  g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.zombies.clear();
  const P = g.player; const go = async (px, py, pz, list, t) => { P.pos.set(px, py, pz); P.vel.set(0, 0, 0); await sleep(300); const zs = list.map(([k, x, z, y]) => { const q = g.spawnZombie(k, x, z, {}, y); return [q, q.pos.distanceTo(P.pos)]; }); await sleep(t); for (const [q, d] of zs) out.push([q.type, +d.toFixed(1), '->', +q.pos.distanceTo(P.pos).toFixed(1), q.state, 'v', q.speedBase.toFixed(2), 'player', P.pos.toArray().map((v) => +v.toFixed(1)), 'at', q.pos.toArray().map((v) => +v.toFixed(1))].join(' ')); g.zombies.clear(); };
  await go(24, -9.3, 26, [['lineman', 9, 26, -9.3], ['walker', 10, 25.4, -9.3], ['lineman', 11, 39, -9.3]], 6000);
  await go(54, -8.2, 32.5, [['lineman', 36, 32.5, -8.2], ['walker', 66, 31, -8.2], ['lineman', 70, 30.5, -8.2]], 6000);
  return out;
});
console.log(r.join('\n')); await ctx.close();
