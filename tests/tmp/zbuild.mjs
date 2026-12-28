import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => { const m = await import('/src/zombies/body.js'); const out = {};
  for (const t of ['walker', 'brute', 'boss']) { const t0 = performance.now(); const a = m.buildZombieGeometry(t); out[t] = [(performance.now() - t0) | 0, a.lods.map(l => l.index.count / 3 | 0)]; }
  return out; });
console.log(JSON.stringify(r));
await ctx.close();
