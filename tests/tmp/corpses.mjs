// placed bodies must lie on the floor: prints the height of each one's highest body part after settling. env MAP, TRY=json [[x,z,type,f]] tests other spots, N falls each
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'staldric'}&quality=low`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 400000, polling: 300 });
const r = await page.evaluate(async ([t, N]) => {
  const g = window.__game, L = g.level, out = []; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9;
  const v = g.player.pos.clone(), spots = t || g.map.corpses;
  const top = (z) => { let m = -9; for (const k in z.b) { z.b[k].getWorldPosition(v); m = Math.max(m, v.y); } return m; };
  for (const [x, z, type, f = 0] of spots) {
    const y = L.multi ? L.floorH(x, z, f) : 0, hs = [];
    for (let i = 0; i < N; i++) { const c = g.zombies.corpse(type, x, z, i * 6.283 / N, i % 2 ? 'back' : 'forward', y); await new Promise((r) => setTimeout(r, 250)); c.mesh.updateMatrixWorld(true); hs.push(+(top(c) - y).toFixed(2)); g.zombies.release(c); }
    out.push([x, z, f, L.walkable(Math.floor(x), Math.floor(z), f), Math.max(...hs), hs.join(' ')]);
  }
  return out;
}, [process.env.TRY ? JSON.parse(process.env.TRY) : null, +(process.env.N || 6)]);
for (const q of r) console.log(q[4] > 0.55 ? 'BAD ' : 'ok  ', q.join('  '));
await ctx.close();
