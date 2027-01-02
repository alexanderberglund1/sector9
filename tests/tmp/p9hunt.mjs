// Pier 9: one infected from every spawn point hunts a player who stands still at a hard place. Who arrives, who is stuck where.
// env: AT='x,z', SECS, GI, XQ, PROFILE
import { chromium } from 'playwright';
const [ax, az] = (process.env.AT || '64,46.5').split(',').map(Number), SECS = +(process.env.SECS || 55);
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 480, height: 270 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));
await page.goto(`http://127.0.0.1:5173/?map=pier9&quality=low${process.env.XQ || ''}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 250 });
const r = await page.evaluate(async ([ax, az, SECS]) => {
  const g = window.__game, L = g.level; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  const P = g.player; P.pos.set(ax, L.floorH(ax, az), az); await new Promise((f) => setTimeout(f, 300));
  const sp = L.map.spawns, zs = sp.map(([x, z], i) => { const q = g.spawnZombie('runner', x, z, {}, L.floorH(x, z)); if (q) { q.__s = [x, z]; q.__last = [x, z, 0]; } return q; }).filter(Boolean);
  const t0 = performance.now(), T = () => (performance.now() - t0) / 1000; let tall = 0, low = 0, fast = 0, worst = 0, fr = 0, maxDt = 0, lt = T();
  while (T() < SECS) {
    await new Promise((f) => requestAnimationFrame(f)); fr++; const t = T(); maxDt = Math.max(maxDt, t - lt); lt = t; P.pos.set(ax, L.floorH(ax, az), az);
    let left = 0;
    for (const q of zs) {
      if (q.__at || q.dead) continue; left++;
      if (q.state === 'climb' && q.climb !== q.__c) { q.__c = q.climb; q.climb.tall ? tall++ : low++; }
      if (q.fallV > 0) { if (!q.__f) { q.__f = 1; fast++; } worst = Math.max(worst, q.fallV); } else q.__f = 0;
      const d = Math.hypot(q.pos.x - ax, q.pos.z - az); if (d < 2.6 && Math.abs(q.pos.y - P.pos.y) < 1) { q.__at = +t.toFixed(1); continue; }
      if (Math.hypot(q.pos.x - q.__last[0], q.pos.z - q.__last[1]) > 1) q.__last = [q.pos.x, q.pos.z, t];
      const f = L.floorH(q.pos.x, q.pos.z); if (q.pos.y < f - 0.6 && q.state !== 'climb') q.__under = (q.__under || 0) + 1;
    }
    if (!left) break;
  }
  const t = T();
  return { at: [ax, az], n: zs.length, spawns: sp.length, arrived: zs.filter((q) => q.__at).length, slowest: Math.max(0, ...zs.map((q) => q.__at || 0)), secs: +t.toFixed(0), fps: Math.round(fr / t), climbs: [low, tall], falls: fast, fallV: +worst.toFixed(1), under: zs.filter((q) => q.__under > 3).length,
    missing: zs.filter((q) => !q.__at).map((q) => ({ from: q.__s, now: [+q.pos.x.toFixed(1), +q.pos.y.toFixed(1), +q.pos.z.toFixed(1)], st: q.state, still: +(t - q.__last[2]).toFixed(0), dead: q.dead || undefined })) };
}, [ax, az, SECS]);
console.log(JSON.stringify(r)); console.log(errs.length ? [...new Set(errs)].slice(0, 4).join('\n') : 'no errors'); await ctx.close();
