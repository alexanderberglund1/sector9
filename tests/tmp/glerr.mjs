// WebGL messages on a map, each text once with its count and when it came. env: MAP, PROFILE, JS (run after the start)
import { chromium } from 'playwright';
const E = process.env, ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), seen = new Map(), t0 = Date.now(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { const t = m.text(); if (/X4000|X3557|X3595|Canvas2D|GPU stall/.test(t) || !/GL|error/i.test(t)) return; const k = t.slice(0, 260), v = seen.get(k) || [0, ((Date.now() - t0) / 1000).toFixed(1)]; v[0]++; seen.set(k, v); });
await page.goto(`http://127.0.0.1:${E.PORT || 5173}/?map=${E.MAP || 'pier9'}&quality=high`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 250 }); console.log('menu', ((Date.now() - t0) / 1000).toFixed(1));
await page.evaluate((js) => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; if (js) (0, eval)(js); }, E.JS || ''); await page.waitForTimeout(+(E.WAIT || 6000));
for (const [k, v] of seen) console.log(v[0] + 'x @' + v[1] + 's', k); console.log('done'); await ctx.close();
