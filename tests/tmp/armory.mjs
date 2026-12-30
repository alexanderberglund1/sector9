// the Armory: guns in finishes, locked ones, the service record. args: WxH
import { chromium } from 'playwright';
const [w, h] = (process.argv[2] || '1280x720').split('x').map(Number), tag = w;
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: w, height: h }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0; page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 4).join(' <- ')); });
page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|X4000|X3557|X3595/.test(m.text())) { bad++; console.log('[console]', m.text().slice(0, 600)); } });
const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), shot = (n) => page.screenshot({ path: `test-shots/ar_${n}_${tag}.png` });
await page.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('sector9.record.v1', JSON.stringify({ got: { ch0: 1, ch1: 1, wave5: 1, clean: 1, maps: 1 }, n: { kills: 640, heads: 210, wave: 7, streak: 6, limbs: 90 }, ch: { ch0: 1, ch1: 1 }, intel: {}, win: {}, looks: { smg: 'sand' }, fresh: ['clean'], seeded: true })); } });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 200 }); await wait(1500); await shot('menu');
await page.click('#btn-armory'); await wait(500); await shot('record'); await page.click('[data-tab=finishes]');
for (const [g, f] of [['rifle', 'woodland'], ['shotgun', 'hardened'], ['pistol', 'nickel'], ['am50', 'zero'], ['md7', 'tiger']]) { await page.click(`[data-gun=${g}]`); await page.click(`[data-fin=${f}]`); await wait(1700); await shot(g); }
console.log('worn (locked ones must not be there):', await ev(() => JSON.stringify(JSON.parse(localStorage.getItem('sector9.record.v1')).looks)));
await page.click('[data-gun=rifle]'); await page.click('[data-fin=field]'); await page.click('[data-all]'); console.log('all guns:', await ev(() => Object.keys(window.__game.weapons.looks).length)); await page.mouse.move(w * 0.6, h * 0.4); await page.mouse.down(); await page.mouse.move(w * 0.8, h * 0.5, { steps: 5 }); await wait(400); await shot('turned'); await page.mouse.up();
await page.keyboard.press('Escape'); await wait(900); await shot('back'); console.log('hands back', await ev(() => { const A = window.__game.armory.arms; return A.filter((o) => o.visible).length + ' of ' + A.length; }), 'menu', await ev(() => !document.getElementById('menu').classList.contains('hidden')));
await ev(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; }); await wait(1500); await shot('play'); console.log(bad ? bad + ' errors' : 'no errors'); await ctx.close();
