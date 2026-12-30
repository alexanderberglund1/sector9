// any gun with a magazine: hip, aim, fire, reload pictures (ar_gp_*), then real mouse and keys. args: <gun>; env PARTS=choke,hot
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1]); });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/willReadFrequently|X4000|X3557|X3595|GPU stall|preload|AudioContext/.test(m.text())) { bad++; console.log('[console]', m.text().slice(0, 200)); } });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/');
await page.waitForFunction(() => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate(), null, { timeout: 120000, polling: 300 });
await page.waitForFunction((k) => window.__game.weapons.models[k]?.groups.lhand, process.argv[2], { timeout: 60000 });
const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), shot = (n) => page.screenshot({ path: `test-shots/ar_gp_${process.argv[2]}_${n}.png` });
await ev(([k, parts]) => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.player.pitch = 0; g.weapons.give(k); window.__pt = parts; }, [process.argv[2], process.env.PARTS || '']);
await page.addStyleTag({ content: 'canvas{filter:brightness(1.7)}' }); await wait(1500);
const S = (n) => ev(() => { const W = window.__game.weapons, a = W.ammo[W.cur]; return { cur: W.cur, st: W.state, mag: a.mag, res: a.res, shots: window.__game.stats.shots }; }).then((r) => console.log(n.padEnd(14), JSON.stringify(r)));
await S('fresh'); await page.mouse.down(); await wait(1000); await page.mouse.up(); await S('held 1 s'); await wait(400);
await page.keyboard.press('KeyR'); await wait(1200); await S('reloading'); await wait(2400); await S('reloaded');
await ev(() => { const W = window.__game.weapons; W.ammo[W.cur].mag = 0; }); await page.keyboard.press('KeyR'); await wait(3700); await S('from empty');
await page.addStyleTag({ content: '#hud{display:none!important}' }); await wait(300); await shot('hip');
await ev(() => { window.__game.input.mouse.right = true; }); await wait(900); await shot('ads'); await ev(() => { window.__game.input.mouse.right = false; }); await wait(500);
if (process.env.PARTS) { await ev(() => { const W = window.__game.weapons; W.setParts?.({ [W.cur]: { own: window.__pt.split(','), on: Object.fromEntries(window.__pt.split(',').map((p) => [{ choke: 'muzzle', sup: 'muzzle', comp: 'muzzle', dot: 'sight', ext: 'feed', saddle: 'feed' }[p] || 'ammo', p])) } }); }); await wait(400); await shot('parts'); }
await ev(() => { const W = window.__game.weapons; W.ammo[W.cur].mag = 2; W.reload(); }); await wait(300);
for (const k of [.15, .3, .45, .6, .8]) { await ev((k) => { const g = window.__game, W = g.weapons; g.timeScale = 0.0001; W.state = 'reload'; W._snd = { out: 1, in: 1 }; W.t = k * W.reloadDur; }, k); await wait(250); await shot('r' + Math.round(k * 100)); }
console.log('errors', bad); await ctx.close();
