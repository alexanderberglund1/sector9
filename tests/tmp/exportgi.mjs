import { chromium } from 'playwright';
import fs from 'node:fs';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const { key, data } = await page.evaluate(async () => {
  const w = window.__game.world; const key = w.gi.hashKey(w.lights.fixtures);
  const db = await new Promise((res, rej) => { const r = indexedDB.open('sector9'); r.onsuccess = () => res(r.result); r.onerror = rej; });
  const v = await new Promise((res) => { const t = db.transaction('kv').objectStore('kv').get(key); t.onsuccess = () => res(t.result); });
  return { key, data: v ? Array.from(v) : null };
});
if (!data) { console.log('no cache for', key); process.exit(1); }
fs.mkdirSync('public/gi', { recursive: true });
fs.writeFileSync(process.env.OUT || `public/gi/${key}.json`, JSON.stringify(data.map((v) => +v.toPrecision(5))));
console.log('wrote', key, data.length);
await ctx.close();
