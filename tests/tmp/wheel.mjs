// the revolver: hip, aim, shot by shot, and the whole reload frame by frame (test-shots/wh_*.png). env MAP
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|warning|GPU stall/.test(m.text())) { bad++; console.log('[console]', m.text().slice(0, 400)); } });
await page.goto('http://127.0.0.1:5173/' + (process.env.MAP ? '?map=' + process.env.MAP : ''));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 400000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.weapons.give('revolver'); g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.player.pitch = 0; });
await page.addStyleTag({ content: '#hud{display:none!important}' }); await page.waitForTimeout(1500);
await page.evaluate(() => { const g = window.__game, W = g.weapons; const L = new W.vmMuzzleLight.constructor(0xfff4e8, 5, 3, 2); L.layers.set(1); g.scene.add(L); setInterval(() => { const c = g.camera.position; L.position.set(c.x - .1, c.y + .4, c.z + .3); }, 30); }); await page.waitForTimeout(500);
const shot = (n) => page.screenshot({ path: `test-shots/wh_${n}.png` });
await shot('hip');
await page.evaluate(() => { window.__game.input.mouse.right = true; }); await page.waitForTimeout(700); await shot('ads'); await page.evaluate(() => { window.__game.input.mouse.right = false; }); await page.waitForTimeout(500);
await page.evaluate(() => { const W = window.__game.weapons; W._fire(window.__game.player); }); await page.waitForTimeout(60); await shot('fire0'); await page.waitForTimeout(120); await shot('fire1'); await page.waitForTimeout(400);
console.log('mag after a shot', await page.evaluate(() => window.__game.weapons.ammo.revolver.mag));
for (const k of [0.06, 0.14, 0.2, 0.28, 0.33, 0.42, 0.48, 0.54, 0.6, 0.68, 0.75, 0.82, 0.88, 0.95]) {
  await page.evaluate((k) => { const g = window.__game, W = g.weapons; g.timeScale = 0.0001; W.state = 'reload'; W.reloadDur = W.def.reload; W._snd = W._snd || {}; if (k < 0.1) W._snd = {}; W.t = k * W.reloadDur; }, k);
  await page.waitForTimeout(150); await shot('r' + Math.round(k * 100).toString().padStart(2, '0'));
}
await page.evaluate(() => { window.__game.timeScale = 1; }); await page.waitForTimeout(900);
console.log(JSON.stringify(await page.evaluate(() => { const W = window.__game.weapons; return { ammo: W.ammo.revolver, state: W.state }; })), bad ? 'ERRORS ' + bad : 'no errors'); await ctx.close();
