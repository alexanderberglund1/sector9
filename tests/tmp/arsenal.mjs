// a gun from the survival arsenal: hip, aim, shots, the action and the whole reload (test-shots/ar_<gun>_*.png). args: gun list; env MAP, KS (reload moments), ONLY=hip,ads
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1]); }); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/willReadFrequently|X4000|X3557|X3595|GPU stall|preload|AudioContext/.test(m.text())) { bad++; console.log('[console]', m.text().slice(0, 300)); } });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/' + (process.env.MAP ? '?map=' + process.env.MAP : ''));
await page.waitForFunction(() => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate(), null, { timeout: 400000, polling: 300 });
await page.waitForFunction(() => ['ak', 'pdw', 'dbarrel', 'lever', 'launcher', 'md7', 'r203'].every((k) => window.__game.weapons.models[k].groups.lhand), null, { timeout: 60000 }); console.log('late guns are in');
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; if (!location.search) g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.player.pitch = 0; });
await page.addStyleTag({ content: '#hud{display:none!important} canvas{filter:brightness(1.9)}' }); await page.waitForTimeout(1200);
await page.evaluate(() => { const g = window.__game, W = g.weapons; const L = new W.vmMuzzleLight.constructor(0xfff4e8, +(new URLSearchParams(location.search).get('l') || 1.6), 3, 2); L.layers.set(1); g.scene.add(L); setInterval(() => { const c = g.camera.position; L.position.set(c.x - .1, c.y + .4, c.z + .3); }, 30); });
if (process.env.POSE) await page.evaluate((p) => { window.__pose = p; }, JSON.parse(process.env.POSE));
for (const gun of (process.argv[2] || 'ak').split(',')) {
  const shot = (n) => page.screenshot({ path: `test-shots/ar_${gun}_${n}.png` }), only = process.env.ONLY?.split(',');
  await page.evaluate((k) => { const W = window.__game.weapons; W.give(k); }, gun); await page.waitForTimeout(900);
  console.log(gun, 'cur', await page.evaluate(() => window.__game.weapons.cur)); await shot('00hip');
  await page.evaluate(() => { window.__game.input.mouse.right = true; }); await page.waitForTimeout(700); await shot('01ads'); await page.evaluate(() => { window.__game.input.mouse.right = false; }); await page.waitForTimeout(450);
  if (only) continue;
  if (!process.env.NOFIRE) { await page.evaluate(() => { const g = window.__game; g.weapons._fire(g.player); }); await page.waitForTimeout(40); await shot('02fire'); }
  for (const [i, k] of [0.2, 0.42, 0.7].entries()) { const act = await page.evaluate((k) => { const g = window.__game, W = g.weapons, d = W.def.lever; if (!d) return false; g.timeScale = 0.0001; W._snd = { a: 1, b: 1 }; W.state = 'action'; W.t = k * d; return true; }, k); if (act) { await page.waitForTimeout(120); await shot('03act' + i); } }
  await page.evaluate(() => { const g = window.__game, W = g.weapons; g.timeScale = 1; if (W.def.lever) W.t = 9; }); await page.waitForTimeout(500);
  await page.evaluate(() => { const g = window.__game, W = g.weapons; W.ammo[W.cur].mag = 0; W.state = 'ready'; if (window.__pose) Object.assign(W.model?.gatePose || W.models[W.cur].gatePose || {}, window.__pose); W.reload(); }); await page.waitForTimeout(60);
  const st = await page.evaluate(() => window.__game.weapons.state); console.log('  reload state', st);
  for (const k of (process.env.KS || '.05,.14,.24,.34,.42,.5,.56,.62,.7,.78,.84,.92').split(',').map(Number)) {
    await page.evaluate((k) => { const g = window.__game, W = g.weapons; g.timeScale = 0.0001; W.state = 'reload'; W.t = k * W.reloadDur; W.gateK = 1; }, k); await page.waitForTimeout(110); await shot('r' + Math.round(k * 100).toString().padStart(2, '0'));
  }
  await page.evaluate(() => { window.__game.timeScale = 1; }); await page.waitForTimeout(2500);
  console.log('  after', JSON.stringify(await page.evaluate(() => { const W = window.__game.weapons; return { ammo: W.ammo[W.cur], state: W.state }; })));
}
console.log(bad ? 'ERRORS ' + bad : 'no errors'); await ctx.close();
