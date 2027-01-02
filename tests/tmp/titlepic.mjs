// the title screen of a map, and the survival panel in a low window. env: MAP PORT TAG WAIT; STAGE='{"at":[..],"yaw":..}' tries another stage
import { chromium } from 'playwright';
const E = process.env, ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${E.PORT || 5173}/?map=${E.MAP || 'pier9'}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
const list = E.STAGE ? JSON.parse(E.STAGE) : [null]; let i = 0;
for (const s of Array.isArray(list) ? list : [list]) { if (s) await page.evaluate((s) => { const q = window.__game.stage; q.leave(); q._stage = s; }, s); await page.waitForTimeout(+(E.WAIT || 5000)); await page.screenshot({ path: `test-shots/title_${E.TAG || 'a'}_${i++}.png` }); }
if (E.LOW) for (const [w, h] of [[1366, 625], [1280, 560]]) { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => { const b = [...document.querySelectorAll('#menu button')].find((b) => /^SURVIVAL/.test(b.textContent.trim())); if (!document.querySelector('#btn-play').offsetParent) b.click(); }); await page.waitForTimeout(900); await page.screenshot({ path: `test-shots/low_${h}.png` }); console.log(h, await page.evaluate(() => { const r = document.querySelector('#btn-play').getBoundingClientRect(); return `start button ${Math.round(r.top)}..${Math.round(r.bottom)}`; })); }
await ctx.close();
