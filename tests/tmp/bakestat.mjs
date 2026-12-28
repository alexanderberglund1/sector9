// clear the GI cache, reload (forcing a bake), print irradiance stats. env SAVE=1 writes public/gi/<key>.json
import { chromium } from 'playwright';
import fs from 'node:fs';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|warning|GPU stall/.test(m.text())) console.log('[console]', m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/');
await page.evaluate(async () => { await new Promise((res) => { const r = indexedDB.deleteDatabase('sector9'); r.onsuccess = r.onerror = r.onblocked = () => res(); }); });
const t0 = Date.now();
if (process.env.NOCOOKIE) await page.addInitScript(() => { window.__noCookie = 1; });
await page.route('**/gi/*.json', (r) => r.fulfill({ status: 404, body: '' })); // never use the shipped cache
await page.reload();
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 900000, polling: 500 });
const { key, data } = await page.evaluate(async () => {
  const w = window.__game.world; const key = w.gi.hashKey(w.lights.fixtures);
  const db = await new Promise((res, rej) => { const r = indexedDB.open('sector9'); r.onsuccess = () => res(r.result); r.onerror = rej; });
  const v = await new Promise((res) => { const t = db.transaction('kv').objectStore('kv').get(key); t.onsuccess = () => res(t.result); });
  return { key, data: v ? Array.from(v) : null };
});
if (!data) { console.log('no bake for', key); process.exit(1); }
const n = data.length / 13, A = [];
for (let i = 0; i < n; i++) if (data[i * 13 + 12] > 0.5) A.push((data[i * 13] + data[i * 13 + 1] + data[i * 13 + 2]) / 3);
A.sort((a, b) => a - b);
console.log(key, 'bake s', ((Date.now() - t0) / 1000).toFixed(0), 'probes', A.length, 'mean', (A.reduce((s, v) => s + v, 0) / A.length).toFixed(4), 'p10', A[A.length / 10 | 0].toFixed(4), 'p50', A[A.length / 2 | 0].toFixed(4));
if (process.env.SAVE) { fs.writeFileSync(`public/gi/${key}.json`, JSON.stringify(data.map((v) => +v.toPrecision(5)))); console.log('wrote', key); }
await ctx.close();
