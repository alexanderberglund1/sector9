// every finish on some guns, as you hold them and close up. args: guns (comma), finishes (comma, default all)
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0; page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1]); });
page.on('console', (m) => { if (m.type() === 'error' || /THREE.*(error|Error|INVALID)/.test(m.text())) { bad++; console.log('[console]', m.text().slice(0, 900)); } });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/?map=range'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 120000, polling: 200 });
const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), guns = (process.argv[2] || 'rifle').split(',');
const fins = process.argv[3] ? process.argv[3].split(',') : await ev(async () => (await import('/src/weapons/finishes.js')).FINISH_ORDER);
await ev((ks) => window.__game.weapons.need(ks), guns);
await ev(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.player.pos.set(24, 0, 9.5); g.player.yaw = -1.7; g.player.pitch = 0; });
await page.addStyleTag({ content: '#hud{display:none!important} canvas#none{}' });
for (const k of guns) { await ev((k) => window.__game.weapons.give(k), k); await wait(1500);
  for (const f of fins) { const ms = await ev(([k, f]) => { const W = window.__game.weapons, t = performance.now(); W.setLooks({ [k]: f }); return performance.now() - t; }, [k, f]); await wait(350); await page.screenshot({ path: `test-shots/fin_${k}_${f}.png`, clip: { x: 560, y: 300, width: 717, height: 420 } }); if (ms > 20) console.log(k, f, ms.toFixed(0) + ' ms'); } }
console.log(bad ? bad + ' errors' : 'no errors', guns.length * fins.length, 'pictures'); await ctx.close();
