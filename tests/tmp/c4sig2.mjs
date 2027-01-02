// Chapter 4, step 13: the distress box, and the signal pistol from box to shot
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1])); page.on('console', (m) => { if (/model |mission/.test(m.text())) console.log(m.text()); });
await page.goto('http://127.0.0.1:5173/?map=pier9'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch4', false); g.input.locked = true; g.player.god = true; g.flashOn = false; const K = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.player.pos.set(99.2, 0, 132.2); g.mission = new K(g, g.chapter, 13, []); g.mission.start(); g.mission._horde = () => {}; g.player.yaw = Math.PI; g.player.pitch = -0.75; });
await page.waitForTimeout(1200); await page.screenshot({ path: 'test-shots/sig_box.png' });
const box = await page.evaluate(() => { const g = window.__game; g.player.pitch = 0.1; const M = g.mission, u = M.step.points[0]; window.__t = 0; M._use(u, M.step); return [M.i, M.complete]; }); console.log(box);
for (const [n, lim] of [['a', 1.0], ['b', 1.07], ['c', 1.35], ['d', 1.9]]) { await page.evaluate((lim) => { const W = window.__game.weapons, f = Object.getPrototypeOf(W)._signal; W._signal = function (dt) { return f.call(this, this.sig && this.sig.t + dt > lim ? 0 : dt); }; }, lim); await page.waitForTimeout(n === 'a' ? 1300 : n === 'b' ? 120 : 400); await page.screenshot({ path: `test-shots/sig_${n}.png` }); }
await page.evaluate(() => { delete window.__game.weapons._signal; });
await page.evaluate(() => { window.__game.player.pitch = 0.9; }); await page.waitForTimeout(1500); await page.screenshot({ path: 'test-shots/sig_sky.png' });
await page.waitForTimeout(1800); console.log(await page.evaluate(() => { const g = window.__game; return [g.mission.i, g.mission.clock, g.weapons.sig, document.querySelector('#radio, .radio')?.textContent?.slice(0, 80)]; })); await ctx.close();
