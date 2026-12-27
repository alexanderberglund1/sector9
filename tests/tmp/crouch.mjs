import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 999; });
const eye = () => page.evaluate(() => +window.__game.camera.position.y.toFixed(2));
const results = [];
for (const [x, z] of [[24.5, 27.5], [12.5, 13.8], [38, 45]]) {   // corridor, bay, lab
  await page.evaluate(([x, z]) => { const P = window.__game.player; P.pos.set(x, 0, z); P.vel.set(0, 0, 0); }, [x, z]);
  await page.evaluate(() => window.__game.input.keys.add('ControlLeft')); await page.waitForTimeout(600); const low = await eye();
  await page.evaluate(() => window.__game.input.keys.delete('ControlLeft')); await page.waitForTimeout(600); const high = await eye();
  await page.evaluate(() => window.__game.input.keys.add('KeyC')); await page.waitForTimeout(500);
  await page.evaluate(() => window.__game.input.keys.delete('KeyC')); await page.waitForTimeout(600); const high2 = await eye();
  results.push({ x, z, low, high, high2 });
}
console.log(JSON.stringify(results), 'errors:', errs.length, errs[0] || '');
await ctx.close();
