// tanker blast: resume ch1 at the shoot step, watch from the side, capture a time series
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=marrow');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
const V = (process.env.V || '146,140').split(',').map(Number);
await page.evaluate((V) => {
  const g = window.__game; g.testMode = true; g.startChapter('ch1', false); g.player.god = true; g.input.locked = true;
  const C = g.mission.constructor; g.mission.dispose(); g.zombies.clear();
  g.mission = new C(g, g.chapter, 9, []); g.mission.start();
  g.mission.step.horde = null;
  const P = g.player; P.pos.set(V[0], 0, V[1]); const tx = 154, tz = 120.5; P.yaw = Math.atan2(-(tx - V[0]), -(tz - V[1])); P.pitch = 0.02;
}, V);
await page.waitForTimeout(2500);
await page.screenshot({ path: 'test-shots/bl_00.png' });
await page.evaluate(() => { const g = window.__game, t = g.mission.step.target.at; g.mission.onImpact({ x: t[0], y: t[1], z: t[2] }); });
const t0 = Date.now();
for (const ms of [80, 200, 400, 700, 1200, 2500, 5000, 10000]) { const w = ms - (Date.now() - t0); if (w > 0) await page.waitForTimeout(w); await page.screenshot({ path: `test-shots/bl_${String(ms).padStart(5, '0')}.png` }); }
console.log(await page.evaluate(() => ({ hp: window.__game.player.hp, state: window.__game.state, step: window.__game.mission.i })));
console.log(errs.length ? errs.slice(0, 6).join('\n') : 'no errors');
await ctx.close();
