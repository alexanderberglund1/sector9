import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; });
await page.addStyleTag({ content: '#hud{display:none!important}' });
for (const w of (process.argv[2] || 'pistol,rifle,shotgun').split(',')) {
  await page.evaluate((w) => { const g = window.__game, P = g.player; if (!g.weapons.owned[w]) g.weapons.give(w); else g.weapons.switchTo(w); P.pos.set(24.5, 0, 27.5); P.yaw = -1.5708; P.pitch = 0; }, w);
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const W = window.__game.weapons; W.ammo[W.cur].mag = Math.min(W.ammo[W.cur].mag, 1); W.ammo[W.cur].res = 99; if (W.def.pump) { W.state = 'action'; W.t = 0; W._snd = {}; } else W.reload(); });
  for (const t of [250, 600, 1100]) { await page.waitForTimeout(t === 250 ? 250 : t - (t === 600 ? 250 : 600)); await page.screenshot({ path: `test-shots/rl_${w}_${t}.png` }); }
}
await ctx.close();
