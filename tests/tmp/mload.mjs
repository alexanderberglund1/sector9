import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n').slice(0, 4).join(' | ')));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto('http://127.0.0.1:5173/?map=marrow');
try { await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 90000, polling: 500 }); console.log('menu after', (Date.now() - t0) / 1000); }
catch { console.log('NO MENU', await page.evaluate(() => document.getElementById('loading')?.textContent || document.body.innerText.slice(0, 200))); }
await ctx.close();
