import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => { const g = window.__game; g.testMode = true; g.startRun('standard'); await new Promise(r => setTimeout(r, 1500));
  const out = {}; for (const [k, m] of Object.entries(g.weapons.models)) { let t = 0, n = 0; m.groups.body.traverse(o => { if (o.isMesh) { n++; t += o.geometry.attributes.position.count / 3; } }); out[k] = [n, Math.round(t)]; }
  let t = 0; g.weapons.throwHand.traverse(o => { if (o.isMesh) t += o.geometry.attributes.position.count / 3; }); out.throwHand = Math.round(t);
  const f = await new Promise(res => { let n = 0; const t0 = performance.now(); const s = () => { if (++n === 60) res(60000 / (performance.now() - t0)); else requestAnimationFrame(s); }; requestAnimationFrame(s); });
  out.fps = f.toFixed(1); return out; });
console.log(JSON.stringify(r));
await ctx.close();
