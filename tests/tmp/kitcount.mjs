// triangles and vertices each hospital prop method adds to a map (self cost, heaviest first). env MAP
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (/hospital|art sheet|KIT/.test(m.text())) console.log(m.text()); });
await page.route('**/interior.js*', async (r) => { const q = await r.fetch(); let t = await q.text(); t = t.replace(/export function dressInterior\(K, lights,/, `export function dressInterior(K, lights, o) {
  const C = new Map(), add = K.kit.gb.constructor.prototype.add; let stack = [], tot = 0; K.kit.gb.constructor.prototype.add = function (g, ...a) { const v = g.attributes.position.count, t = (g.index ? g.index.count : v) / 3, k = stack[0] || 'inline'; const c = C.get(k) || [0, 0, 0]; c[0] += v; c[1] += t; C.set(k, c); return add.call(this, g, ...a); };
  let P = Object.getPrototypeOf(K); const names = new Set(); while (P && P !== Object.prototype) { Object.getOwnPropertyNames(P).forEach((n) => names.add(n)); P = Object.getPrototypeOf(P); }
  for (const n of names) if (typeof K[n] === 'function' && !['constructor', 'F', 'col', '_at', 'colLine', 'yawOf'].includes(n)) { const f = K[n].bind(K); K[n] = (...a) => { stack.push(n); if (stack.length === 1) { const c = C.get(n) || [0, 0, 0]; c[2]++; C.set(n, c); } try { return f(...a); } finally { stack.pop(); } }; }
  const r = _dress(K, lights, o); const L = [...C].sort((a, b) => b[1][0] - a[1][0]); console.log('KIT total verts ' + L.reduce((s, x) => s + x[1][0], 0) + ' tris ' + L.reduce((s, x) => s + x[1][1], 0)); console.log('KIT ' + L.slice(0, 30).map(([k, c]) => k + ' x' + c[2] + ' ' + (c[0] / 1000 | 0) + 'k/' + (c[1] / 1000 | 0) + 'k').join(', ')); K.kit.gb.constructor.prototype.add = add; return r; }
function _dress(K, lights,`); await r.fulfill({ response: q, body: t }); });
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'staldric'}&quality=low`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 500 }).catch((e) => console.log('load failed:', e.message.split('\n')[0]));
console.log(await page.evaluate(() => (performance.memory.usedJSHeapSize / 1e6 | 0) + ' MB heap').catch(() => 'gone')); await ctx.close();
