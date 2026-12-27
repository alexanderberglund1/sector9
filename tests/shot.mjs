// Visual smoke test: boots the page, waits for the world, captures views.
// usage: node tests/shot.mjs [quality] [viewsJSON]
import { chromium } from 'playwright';
import fs from 'node:fs';

const quality = process.argv[2] || 'high';
const views = process.argv[3] ? JSON.parse(process.argv[3]) : [
  ['corridor', 24.5, 1.65, 27.5, -Math.PI / 2, 0],
  ['bay', 14, 1.7, 22, 0, 0.05],
  ['storage', 31.5, 1.7, 11, -Math.PI / 2, 0],
  ['lab', 38, 1.7, 45, Math.PI, 0],
  ['gen', 10, 1.7, 33, Math.PI, 0.1],
];
fs.mkdirSync('test-shots', { recursive: true });
const browser = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = browser.pages()[0] || await browser.newPage();
const logs = [];
page.on('console', (m) => { const t = `[${m.type()}] ${m.text()}`; logs.push(t); if (m.type() !== 'debug') console.log(t.slice(0, 600)); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5173/?quality=${quality}`);
const t0 = Date.now();
await page.waitForFunction(() => window.__dbg && window.__dbg.ready, null, { timeout: 400000, polling: 500 });
console.log('ready after', (Date.now() - t0) / 1000, 's');
const gl = await page.evaluate(() => { const r = window.__dbg.pipeline.renderer; const g = r.getContext(); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
console.log('GPU:', gl);
for (const [name, x, y, z, yaw, pitch] of views) {
  await page.evaluate(([x, y, z, yaw, pitch]) => window.__dbg.look(x, y, z, yaw, pitch), [x, y, z, yaw, pitch]);
  await page.waitForTimeout(1800);
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t = performance.now(); const f = () => { if (++n === 30) res(30000 / (performance.now() - t)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  await page.screenshot({ path: `test-shots/${name}.png` });
  console.log(name, 'fps', fps.toFixed(1));
}
await browser.close();
