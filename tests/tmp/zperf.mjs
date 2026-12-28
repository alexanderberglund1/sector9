// frame time with a crowd of zombies around the player: node tests/tmp/zperf.mjs [count]
import { chromium } from 'playwright';
const n = +(process.argv[2] || 24);
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/'); await page.evaluate((v) => { window.__nos = v; }, !!process.env.NOSHADOW);
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const t0 = await page.evaluate(() => performance.now());
const r = await page.evaluate(async (n) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.waves.prepT = 1e9; g.player.god = true; g.input.locked = true;
  await new Promise((r) => setTimeout(r, 1500));
  const P = g.player; P.pos.set(14, 0, 24); P.yaw = 0; P.pitch = -0.05; g.flashOn = true;
  const types = ['walker', 'walker', 'runner', 'brute', 'screamer', 'crawler'];
  for (let i = 0; i < n; i++) { const z = g.spawnZombie(types[i % types.length], 11 + (i % 6) * 1.2, 15 + Math.floor(i / 6) * 1.4, {}); z.state = 'chase'; z.stateT = 9; z.update = function (dt, ctx) { this.vel.set(0, 0, 0); this._animate(dt, 0.6, ctx); }; }
  await new Promise((r) => setTimeout(r, 1500));
  if (window.__nos) for (const z of g.zombies.active) z.mesh.castShadow = false;
  await new Promise((r) => setTimeout(r, 300));
  const lods = g.zombies.active.map((z) => z.lod).join('');
  const ft = []; let last = performance.now();
  await new Promise((res) => { const f = () => { const t = performance.now(); ft.push(t - last); last = t; if (ft.length < 240) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
  ft.sort((a, b) => a - b);
  const info = g.pipeline.renderer.info.render;
  return { lods, med: ft[120].toFixed(1), p95: ft[228].toFixed(1), tris: info.triangles, calls: info.calls };
}, n);
console.log(JSON.stringify(r));
await ctx.close();
