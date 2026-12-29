// hands during sprint, gun bash and reload, frame by frame. env WEAPONS=csv; writes test-shots/hp_<gun>.png frames
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/?map=staldric&quality=high');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 400000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; });
await page.addStyleTag({ content: '#hud{display:none!important}' });
const place = () => page.evaluate(() => { const P = window.__game.player; P.pos.set(18, 0, 24); P.vel.set(0, 0, 0); P.yaw = -1.57; P.pitch = 0; });
const key = (k, on) => page.evaluate(([k, on]) => window.__game.input.keys[on ? 'add' : 'delete'](k), [k, on]);
for (const w of (process.env.WEAPONS || 'smg').split(',')) {
  await page.evaluate((w) => { const g = window.__game; if (!g.weapons.owned[w]) g.weapons.give(w); else g.weapons.switchTo(w); }, w);
  await place(); await page.waitForTimeout(1300);
  await key('KeyW', 1); await key('ShiftLeft', 1); await page.waitForTimeout(900); await page.screenshot({ path: `test-shots/hp_${w}_sprint.png` }); await key('KeyW', 0); await key('ShiftLeft', 0);
  await place(); await page.waitForTimeout(900);
  await page.evaluate(() => { const g = window.__game, W = g.weapons; (W.melee || W.startMelee || W.bash)?.call(W); }); 
  for (let i = 0; i < 4; i++) { await page.evaluate((s) => { window.__game.timeScale = s; }, 1); await page.screenshot({ path: `test-shots/hp_${w}_melee${i}.png` }); }
}
await ctx.close();
