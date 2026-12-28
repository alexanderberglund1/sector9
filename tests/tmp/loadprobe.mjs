// load a map and dump errors + game state after a while. env: MAP, SECS
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile-probe', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'))); page.on('console', (m) => { if (m.type() !== 'debug') errs.push(m.type() + ' ' + m.text()); });
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'floortest'}&quality=high`);
await page.waitForTimeout(+(process.env.SECS || 40) * 1000);
console.log(await page.evaluate(() => ({ state: window.__game?.state, label: document.querySelector('#load-label, .load-label')?.textContent })));
console.log(errs.slice(0, 30).join('\n'));
await ctx.close();
