import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 999; g.weapons.give('rifle'); const P = g.player; P.pos.set(20.5, 0, 27.5); P.yaw = -Math.PI / 2; });
await page.evaluate(() => window.__game.input.pressed.add('Digit4'));
await page.waitForTimeout(900);
await page.evaluate(() => { window.__game.input.mouse.right = true; });
await page.waitForTimeout(700);
await page.evaluate(() => { window.__game.input.mouse.left = true; });
let best = 0;
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(37);
  const mi = await page.evaluate(() => window.__game.weapons.muzzleI);
  if (mi > best) { best = mi; await page.screenshot({ path: 'test-shots/muzzleglow.png' }); }
}
console.log('peak muzzleI captured', best.toFixed(1));
await ctx.close();
