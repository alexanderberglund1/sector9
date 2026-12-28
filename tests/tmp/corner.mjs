import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const [x, z] = (process.argv[2] || '16.7,54.7').split(',').map(Number);
const r = await page.evaluate(async ([x, z]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 999;
  g.player.pos.set(x, 0, z);
  for (const [sx, sz] of [[9.5, 31.5], [12.5, 44], [4, 52]]) g.spawnZombie('walker', sx, sz, {});
  const hist = [];
  for (let i = 0; i < 25; i++) { await new Promise((r) => setTimeout(r, 1000)); hist.push(g.zombies.active.filter((q) => !q.dead && !q.decor).map((q) => q.pos.distanceTo(g.player.pos).toFixed(1) + (q.state || '')[0]).join(' ')); }
  return { pl: [g.player.pos.x.toFixed(2), g.player.pos.z.toFixed(2)], walk: g.level.walkable(Math.floor(x), Math.floor(z)), dmg: g.stats.dmgTaken, hist: hist.filter((_, i) => i % 4 === 0) };
}, [x, z]);
console.log(JSON.stringify(r, null, 1));
await ctx.close();
