import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/' + (process.argv[2] || ''));
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
console.log(await page.evaluate(() => { const w = window.__game.world; return w.gi.hashKey(w.lights.fixtures); }));
await ctx.close();
