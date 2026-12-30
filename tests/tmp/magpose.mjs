// try reload poses for a magazine gun: node magpose.mjs <gun> '[{x,y,z,rx,ry,rz}, ...]' ; one row per pose, KS moments (test-shots/mp_<pose>_<moment>.png)
import { chromium } from 'playwright';
const [gun, list] = [process.argv[2], JSON.parse(process.argv[3])], KS = (process.env.KS || '.24,.4,.56,.76').split(',').map(Number);
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/'); await page.waitForFunction((k) => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate() && window.__game.weapons.models[k].groups.lhand, gun, { timeout: 100000, polling: 300 });
await page.evaluate((k) => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.player.pitch = 0; const W = g.weapons; W.give(k); const L = new W.vmMuzzleLight.constructor(0xfff4e8, 1.6, 3, 2); L.layers.set(1); g.scene.add(L); setInterval(() => { const c = g.camera.position; L.position.set(c.x - .1, c.y + .4, c.z + .3); }, 30); }, gun);
await page.addStyleTag({ content: '#hud{display:none!important} canvas{filter:brightness(2.2)}' }); await page.waitForTimeout(1300);
for (const [i, p] of list.entries()) {
  await page.evaluate((p) => { const g = window.__game, W = g.weapons; g.timeScale = 1; W.models[W.cur].magPose = p; W.ammo[W.cur].mag = 0; W.state = 'ready'; W.reload(); }, p); await page.waitForTimeout(80);
  for (const [j, k] of KS.entries()) { await page.evaluate((k) => { const g = window.__game, W = g.weapons; g.timeScale = 0.0001; W.state = 'reload'; W.t = k * W.reloadDur; }, k); await page.waitForTimeout(130); await page.screenshot({ path: `test-shots/mp_${i}_${j}.png`, clip: { x: 260, y: 140, width: 600, height: 400 } }); }
}
await ctx.close();
