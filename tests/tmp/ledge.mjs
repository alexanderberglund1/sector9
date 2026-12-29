// metro: can the infected get at a player over a ledge, down off one, into the train and through its cars?
// Each case places the player, spawns a few types and times how long each takes to come within 2 m.
// env TRACE=1 prints the way each one took. CASES (comma list of names, default all), XQ (extra URL query), SHOT=1 pictures of the climb
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push(e.message));
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));
await page.goto(`http://127.0.0.1:5173/?map=metro&quality=medium${process.env.XQ || ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 200000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; });
const F0 = -9.3, P = F0 + 1.05, T = ['walker', 'runner', 'crawler', 'brute', 'riot', 'screamer'];
const row = (x, z, dx, y) => T.map((t, i) => [t, x + i * dx, z, y]);
// name, player [x, y, z, yaw], zombies, seconds
const CASES = {
  up: [[60, P, 30, 0], row(56, 25.5, 1.3, F0), 14],
  down: [[60, F0, 25.5, Math.PI], row(56, 29.6, 1.3, P), 14],
  rear: [[45, P, 38.5, Math.PI / 2], row(31, 39, 0.7, F0), 18],
  doors: [[52, P, 38.5, Math.PI], row(56, 29.6, 1.3, P), 14],
  cars: [[80, P, 50.5, Math.PI / 2], row(37, 50.5, 1.4, P), 40],
  brutes: [[52, P, 38.5, Math.PI], [['brute', 56, 29.6, P], ['brute', 62.5, 34, P]], 25],
  pose: [[60, P, 31.2, 0], T.slice(0, 5).map((t, i) => [t, 58 + i, 25.6, F0]), 7],
};
for (const name of (process.env.CASES || Object.keys(CASES).join()).split(',')) {
  const [p, zs, secs] = CASES[name];
  p[5] = !!process.env.TRACE;
  await page.evaluate(([p, zs]) => {
    const g = window.__game, P = g.player; for (const z of [...g.zombies.active]) if (!z.decor) g.zombies.release(z);
    P.pos.set(p[0], p[1], p[2]); P.vel.set(0, 0, 0); P.yaw = p[3]; P.pitch = -0.2; g.flashOn = true; document.querySelectorAll('#hud, .hud').forEach((e) => (e.style.opacity = 0));
    window.__zs = zs.map(([t, x, z, y]) => { const q = g.spawnZombie(t, x, z, {}, y) || g.zombies.active[g.zombies.active.length - 1]; return { z: q, t, hit: null, climbs: 0, was: '' }; }); window.__p = p; window.__trace = p[5];
  }, [p, zs]);
  const t0 = Date.now(); let shots = 0;
  while (Date.now() - t0 < secs * 1000) {
    const s = await page.evaluate((t) => {
      const g = window.__game, P = g.player, p = window.__p; P.pos.set(p[0], p[1], p[2]); P.vel.set(0, 0, 0); let c = 0;
      for (const o of window.__zs) { const z = o.z; if (z.state === 'climb' && o.was !== 'climb') o.climbs++; if (z.state === 'climb') c++; o.was = z.state; if (window.__trace && t - (o.tt ?? -1) > 0.7) { o.tt = t; (o.log ||= []).push(`${t.toFixed(1)}:${z.pos.x.toFixed(1)},${z.pos.z.toFixed(1)},${(z.pos.y + 9.3).toFixed(1)}>${z.waypoint.x.toFixed(1)},${z.waypoint.z.toFixed(1)}${z.state === 'chase' ? '' : z.state}`); } if (o.hit === null && Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z) < 2 && Math.abs(z.pos.y - P.pos.y) < 0.6) o.hit = t; }
      return { c, done: window.__zs.every((o) => o.hit !== null) };
    }, (Date.now() - t0) / 1000);
    if (process.env.SHOT && s.c && shots < 6) await page.waitForTimeout(170), await page.screenshot({ path: `test-shots/ledge_${name}${shots++}.png` });
    if (s.done) break; await page.waitForTimeout(60);
  }
  const r = await page.evaluate(() => window.__zs.map((o) => `${o.t} ${o.hit === null ? `NOT THERE (${o.z.pos.toArray().map((v) => v.toFixed(1))} ${o.z.state})` : o.hit.toFixed(1) + ' s'}${o.climbs ? ` ${o.climbs} climb` : ''}`));
  if (process.env.TRACE) console.log((await page.evaluate(() => window.__zs.map((o) => o.t + ' ' + o.log?.join(' ')))).join('\n'));
  console.log(name.padEnd(6), r.join(' · '));
}
console.log(errs.length ? errs.slice(0, 6).join('\n') : 'no errors');
await ctx.close();
