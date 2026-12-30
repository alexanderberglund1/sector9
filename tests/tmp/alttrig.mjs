// the second trigger of the R-203 (launcher) and the MD-7 (needle), with real keys. args: poses (pictures ar_r203x_*, ar_md7x_*) or work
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
const shot = (n) => page.screenshot({ path: `test-shots/ar_${n}.png` });
const ev = (f, a) => page.evaluate(f, a);
if (process.argv[2] === 'poses') for (const [gun, st, KS] of [['r203', 'tube', [.05, .14, .24, .36, .46, .54, .6, .68, .76, .84, .92]], ['md7', 'inject', [.1, .2, .3, .36, .45, .55, .65, .75, .85]]].filter((r) => !process.argv[3] || r[0] === process.argv[3])) {
  await ev((k) => { const g = window.__game; g.timeScale = 1; g.weapons.state = 'ready'; g.weapons.give(k); }, gun); await page.waitForTimeout(1000);
  for (const k of KS) { await ev(([k, st]) => { const g = window.__game, W = g.weapons; g.timeScale = 0.0001; W.state = st; W.serum0 = 1; W.serum = 1; W._snd = { a: 1, b: 1, open: 1, in: 1, shut: 1, case: 1, ammo: 1 }; W.t = k * (st === 'tube' ? W.def.tube.load : 1.5); }, [k, st]); await page.waitForTimeout(130); await shot(gun + 'x_' + String(Math.round(k * 100)).padStart(2, '0')); }
} else {
  const S = () => ev(() => { const g = window.__game, W = g.weapons, a = W.ammo[W.cur]; return JSON.stringify({ st: W.state, ...a, serum: +W.serum.toFixed(2), hp: Math.round(g.player.hp), xp: JSON.stringify((g.mods || {}).level), alt: document.getElementById('ammo-alt').textContent, msg: document.getElementById('center-msg')?.textContent, rounds: W.rounds.length, r3d: [W.model.groups.tube?.position.z, W.model.groups.fluid?.scale.z] }); });
  await page.addStyleTag({ content: '#hud{display:block!important}' });
  await ev(() => { window.__game.player.god = false; window.__game.weapons.give('r203'); }); await page.waitForTimeout(1000); console.log('r203 fresh ', await S());
  await page.keyboard.press('KeyX'); await page.waitForTimeout(60); console.log('X: fired  ', await S()); await shot('hud_r203');
  await page.waitForTimeout(200); await page.keyboard.press('KeyX'); await page.waitForTimeout(150); console.log('X: loading', await S()); await page.waitForTimeout(2700); console.log('loaded    ', await S());
  await page.keyboard.press('KeyX'); await page.waitForTimeout(3000); console.log('auto load ', await S()); await page.waitForTimeout(2800); console.log('done      ', await S());
  await ev(() => { const a = window.__game.weapons.ammo.r203; a.tube = 0; a.tres = 0; }); await page.keyboard.press('KeyX'); await page.waitForTimeout(100); console.log('empty tube', await S());
  await ev(() => { const g = window.__game; g.weapons.state = 'ready'; g.weapons.give('md7'); }); await page.waitForTimeout(1000); await page.keyboard.press('KeyX'); await page.waitForTimeout(200); console.log('md7 at full health', await S());
  await ev(() => { window.__game.player.hp = 40; }); await page.keyboard.press('KeyX'); await page.waitForTimeout(1800); console.log('injected  ', await S()); await shot('hud_md7');
  await page.keyboard.press('KeyX'); await page.waitForTimeout(200); console.log('no serum  ', await S());
  await ev(() => { const g = window.__game, P = g.player; for (let i = 0; i < 3; i++) g.spawnZombie('walker', P.pos.x + 5 + i, P.pos.z); g.player.god = true; }); await page.waitForTimeout(300);
  for (let i = 0; i < 40; i++) { await ev(() => { const g = window.__game, P = g.player, W = g.weapons, z = g.zombies.inRadius(P.pos, 20).find((z) => !z.dead); if (!z) return; P.yaw = Math.atan2(P.pos.x - z.pos.x, P.pos.z - z.pos.z); P.pitch = -0.05; if (W.state === 'ready' && W.ammo.md7.mag) W._fire(P); }); await page.waitForTimeout(80); } console.log('after hits', await S());
}
console.log(bad ? 'ERRORS ' + bad : 'no errors'); await ctx.close();
