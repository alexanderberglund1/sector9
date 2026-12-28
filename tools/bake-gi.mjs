// Bake a map's global illumination and write it to public/gi/<key>.json, the file the game
// fetches before falling back to an in-browser bake.
//
//   npm run dev                         (in another terminal)
//   node tools/bake-gi.mjs <map>        e.g. sector9, marrow
//
// The bake runs in a throwaway browser profile, so no cached result from IndexedDB is reused.
// The key hashes the map's baked lights, prop colliders and (outdoors) sky and moon, so any
// lighting change gives a new file. Older files of the same map are listed, not deleted: remove
// them once nothing ships them.
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const map = process.argv[2] || 'sector9';
const url = process.env.URL || 'http://127.0.0.1:5173/';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gibake-'));
const ctx = await chromium.launchPersistentContext(dir, { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall|404/.test(m.text())) errors.push(m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto(`${url}?map=${map}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 900000, polling: 500 });
const { key, data, mapId } = await page.evaluate(async () => {
  const w = window.__game.world; const key = w.gi.hashKey(w.lights.fixtures);
  const db = await new Promise((res, rej) => { const r = indexedDB.open('sector9'); r.onsuccess = () => res(r.result); r.onerror = rej; });
  const v = await new Promise((res) => { const t = db.transaction('kv').objectStore('kv').get(key); t.onsuccess = () => res(t.result); t.onerror = () => res(null); });
  return { key, data: v ? Array.from(v) : null, mapId: w.map.id };
});
await ctx.close();
fs.rmSync(dir, { recursive: true, force: true });
if (mapId !== map) { console.error(`map "${map}" is not registered (loaded ${mapId})`); process.exit(1); }
if (errors.length) { console.error('errors during the bake:\n' + errors.join('\n')); process.exit(1); }
if (!data) {
  // nothing baked: the page found the shipped file for this key already
  console.log(`${map}: public/gi/${key}.json is already current`);
  process.exit(0);
}
const out = `public/gi/${key}.json`;
fs.mkdirSync('public/gi', { recursive: true });
fs.writeFileSync(out, JSON.stringify(data.map((v) => +v.toPrecision(5))));
console.log(`${map}: baked in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
