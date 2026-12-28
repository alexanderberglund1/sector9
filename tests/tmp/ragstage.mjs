import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.waves.prepT = 1e9; g.player.god = true;
  await new Promise((r) => setTimeout(r, 1000));
  const m = await import('/src/zombies/ragdoll.js'); m.Ragdoll.noHinge = true;
  const z = g.spawnZombie('brute', 14, 19, {}); z.state = 'chase'; z.stateT = 9; z.yaw = 0;
  await new Promise((r) => setTimeout(r, 500));
  z.damage(z.hp + 5, 'torso', z.pos.clone().setY(1.3), z.pos.clone().set(0, 0, -1), {});
  const R = z.rag; const lvl = { collide() { return false; }, groundAt() { return 0; } };
  const stats = { solve: 0, solveWho: '', col: 0 };
  const os = R._solve.bind(R), oc = R._collide.bind(R);
  R._solve = function (a, b, L, k) { const pa = [this.p[a*3], this.p[a*3+1], this.p[a*3+2]]; os(a, b, L, k); const d = Math.hypot(this.p[a*3]-pa[0], this.p[a*3+1]-pa[1], this.p[a*3+2]-pa[2]); if (d > stats.solve) { stats.solve = d; stats.solveWho = a + '-' + b + ' L' + L.toFixed(3) + ' k' + k; } };
  R._collide = function (l) { const c = this.p.slice(); oc(l); let mx = 0; for (let i = 0; i < c.length; i++) mx = Math.max(mx, Math.abs(c[i] - this.p[i])); stats.col = Math.max(stats.col, mx); };
  const out = [];
  for (let s = 0; s < 200; s++) { stats.solve = 0; stats.col = 0; R.step(1 / 90, lvl); if (stats.solve > 0.05 || stats.col > 0.05) out.push([s, stats.solve.toFixed(3), stats.solveWho, stats.col.toFixed(3)]); }
  return { out: out.slice(0, 25), links: R.links.length, w: Array.from(R.w).map(v => +v.toFixed(2)) };
});
console.log(JSON.stringify(r));
await ctx.close();
