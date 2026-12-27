import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 999; g.weapons.give('shotgun'); const P = g.player; P.pos.set(30.5, 0, 27.5); P.yaw = Math.PI / 2; P.pitch = 0.1; });
await page.waitForTimeout(800);
// fire shotgun then immediately throw during pump action
await page.evaluate(() => { const m = window.__game.input.mouse; m.left = true; m.leftPressed = true; });
await page.waitForTimeout(50);
await page.evaluate(() => { window.__game.input.mouse.left = false; window.__game.input.pressed.add('KeyG'); window.__game.timeScale = 0.2; });
let i = 0; for (const ms of [500, 500, 500, 500]) { await page.waitForTimeout(ms); await page.screenshot({ path: `test-shots/nade_${i++}.png` }); }
await page.evaluate(() => { window.__game.timeScale = 0; });
console.log(await page.evaluate(() => ({ st: window.__game.weapons.state, n: window.__game.weapons.grenadesN, live: window.__game.weapons.grenades.length })));
await page.waitForTimeout(800);
console.log(await page.evaluate(() => ({ st: window.__game.weapons.state, n: window.__game.weapons.grenadesN, live: window.__game.weapons.grenades.length })));
await page.waitForTimeout(2000);
console.log(await page.evaluate(() => ({ st: window.__game.weapons.state, live: window.__game.weapons.grenades.length })));
await ctx.close();
