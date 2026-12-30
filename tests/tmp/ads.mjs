// sight pictures at full size, three moments apart (the alarm lamp turns). args: guns
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/' + (process.env.MAP ? '?map=' + process.env.MAP : ''));
await page.waitForFunction(() => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate() && window.__game.weapons.models.pdw.groups.lhand && window.__game.weapons.models.r203.groups.lhand, null, { timeout: 100000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; if (!location.search) g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.player.pitch = 0; });
await page.addStyleTag({ content: '#hud{display:none!important}' }); await page.waitForTimeout(1000);
await page.evaluate(() => { window.__game.input.mouse.right = true; });
for (const g of process.argv[2].split(',')) {
  await page.evaluate((k) => window.__game.weapons.give(k), g); await page.waitForTimeout(1300);
  for (let i = 0; i < 3; i++) { await page.screenshot({ path: `test-shots/ads_${g}_${i}.png`, clip: { x: 500, y: 250, width: 600, height: 400 } }); await page.waitForTimeout(330); }
}
await ctx.close();
