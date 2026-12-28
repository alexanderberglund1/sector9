// cold load (no IndexedDB cache): time to menu, console errors, and whether shipped GI was used
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [], gi = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
page.on('response', (r) => { if (r.url().includes('/gi/')) gi.push(r.status() + ' ' + r.url().split('/').pop()); });
await page.goto('http://127.0.0.1:5173/' + (process.env.MAP ? '?map=' + process.env.MAP : ''), { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.evaluate(async () => { await new Promise((res) => { const r = indexedDB.deleteDatabase('sector9'); r.onsuccess = r.onerror = r.onblocked = () => res(); }); });
const t0 = Date.now();
await page.reload();
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 900000, polling: 200 });
console.log('menu after', ((Date.now() - t0) / 1000).toFixed(1), 's; gi:', gi.join(', ') || 'none');
console.log(errs.length ? errs.join('\n') : 'no console errors');
await ctx.close();
