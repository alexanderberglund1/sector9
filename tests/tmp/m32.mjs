// the six-shot launcher with real keys. args: poses (pictures ar_m32_*) or work (numbers and drum positions)
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1]); });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/willReadFrequently|X4000|X3557|X3595|GPU stall|preload|AudioContext/.test(m.text())) { bad++; console.log('[console]', m.text().slice(0, 200)); } });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/');
await page.waitForFunction(() => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate(), null, { timeout: 120000, polling: 300 });
await page.waitForFunction(() => window.__game.weapons.models.m32?.groups.lhand, null, { timeout: 60000 });
const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), shot = (n) => page.screenshot({ path: `test-shots/ar_m32_${n}.png` });
await ev(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.player.pitch = 0; g.weapons.give('m32'); });
await page.addStyleTag({ content: 'canvas{filter:brightness(1.7)}' }); await wait(1500);
const S = () => ev(() => { const W = window.__game.weapons, a = W.ammo.m32, G = W.models.m32.groups; let r = ''; for (let i = 0; i < 6; i++) r += G['r' + i].visible ? 'o' : '.'; return { cur: W.cur, st: W.state, mag: a.mag, res: a.res, shown: r, drum: +(W.drumA ?? 0).toFixed(2), flying: W.rounds.length }; });
const say = async (n) => console.log(n.padEnd(16), JSON.stringify(await S()));
await say('fresh');
await page.addStyleTag({ content: process.argv[2] === 'work' ? 'x{}' : '#hud{display:none!important}' });
if (process.argv[2] === 'try') {   // POSES='[{x,y,z,rx,ry,rz},...]': the loading pose, each at two moments
  await ev(() => { const g = window.__game, W = g.weapons; W.ammo.m32.mag = 2; W.reload(); }); await wait(600);
  let n = 0; for (const p of JSON.parse(process.env.POSES)) { n++; for (const k of [.3, .62]) { await ev(([p, k]) => { const g = window.__game, W = g.weapons; Object.assign(W.models.m32.gatePose, p); g.timeScale = 0.0001; W.gateK = 1; W.state = 'reload'; W.reloadDur = W.def.shellTime; W.t = k * W.reloadDur; }, [p, k]); await wait(300); await shot('try' + n + (k < .5 ? 'a' : 'b')); } }
} else if (process.argv[2] === 'poses') {
  await shot('hip');
  await ev(() => { window.__game.input.mouse.right = true; }); await wait(900); await shot('ads'); await ev(() => { window.__game.input.mouse.right = false; }); await wait(600);
  await ev(() => { const g = window.__game, W = g.weapons; W.ammo.m32.mag = 2; W.reload(); }); await wait(500);
  for (const k of [.1, .3, .45, .6, .72, .9]) { await ev((k) => { const g = window.__game, W = g.weapons; g.timeScale = 0.0001; W.state = 'reload'; W.reloadDur = W.def.shellTime; W.t = k * W.reloadDur; }, k); await wait(250); await shot('load' + Math.round(k * 100)); }
} else {
  const fire = async () => { await page.mouse.down(); await wait(60); await page.mouse.up(); };
  for (let i = 0; i < 6; i++) { await fire(); await wait(640); await say('shot ' + (i + 1)); }
  for (let i = 0; i < 9; i++) { await wait(700); await say('loading'); }
  await page.keyboard.press('KeyR'); await wait(300); await say('R when full');
  await ev(() => { window.__game.weapons.ammo.m32.mag = 3; }); await page.keyboard.press('KeyR'); await wait(1100); await say('reload from 3'); await fire(); await wait(250); await say('interrupted');
}
console.log('errors', bad); await ctx.close();
