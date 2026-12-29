// the last seconds of Chapter 3: braking, the light, the end screen; and the survival map picker with the subway chosen. (test-shots/ar_*.png)
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) console.log(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/?map=metro');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const sh = (n) => page.screenshot({ path: `test-shots/ar_${n}.png` }), w = (ms) => page.waitForTimeout(ms);
await w(1500); await sh('0menu');
const b = await page.evaluate(() => [...document.querySelectorAll('#menu button')].filter((e) => e.offsetParent).map((e) => e.id + ':' + e.textContent.trim().slice(0, 30))); console.log(b.join(' | '));
await page.evaluate(() => { const e = [...document.querySelectorAll('#menu button')].find((x) => /SURVIVAL/i.test(x.textContent)); e?.click(); }); await w(900); await sh('0picker');
await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startChapter('ch3', false); g.player.god = true; g.input.locked = true;
  const C = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.radio.clear(); g.player.pos.set(77, -8.25, 50.5); g.player.yaw = -Math.PI / 2; g.mission = new C(g, g.chapter, 11, []); g.mission.start();
});
for (const [n, ms] of [['1', 700], ['2', 900], ['3', 900], ['4', 1200], ['5', 4000], ['6', 9500], ['7', 2500], ['8', 3000]]) { await w(ms); await sh(n); }
console.log(JSON.stringify(await page.evaluate(() => ({ state: window.__game.state, title: document.getElementById('go-title')?.textContent }))));
await ctx.close();
