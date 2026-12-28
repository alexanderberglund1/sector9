// does the zombie shadow proxy cast? render with the proxy on and off and diff
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.waves.prepT = 1e9; g.player.god = true; g.input.locked = true; g._bodyBlock = () => {};
  await new Promise((r) => setTimeout(r, 1500));
  const z = g.spawnZombie('brute', 14, 19, {}); z.state = 'chase'; z.stateT = 9; z.update = function (dt, ctx) { this.pos.set(14, 0, 19); this.vel.set(0, 0, 0); this.mesh.position.copy(this.pos); this._animate(dt, 0, ctx); };
  window.__z = z;
  // light from the side: player off to the left, looking past the zombie at the floor behind it
  const P = g.player; P.pos.set(12.2, 0, 21.2); P.yaw = -0.6; P.pitch = -0.45; g.flashOn = true;
});
await page.waitForTimeout(1200);
await page.screenshot({ path: 'test-shots/sd_on.png' });
await page.evaluate(() => { window.__z.shadow.visible = false; });
await page.waitForTimeout(600);
await page.screenshot({ path: 'test-shots/sd_off.png' });
await ctx.close();
