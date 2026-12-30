// how much the late guns' files cost while a player is already in a run, and the number keys / wheel over owned guns
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 50 });
const r = await page.evaluate(async () => {
  const g = window.__game, W = g.weapons; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9;
  for (let i = 0; i < 60; i++) { if (W.models.lever.groups.lhand) break; await new Promise((r) => setTimeout(r, 200)); } await new Promise((r) => setTimeout(r, 1500));
  const gaps = []; let last = performance.now(), on = true; const tick = () => { const n = performance.now(); gaps.push(n - last); last = n; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  await new Promise((r) => setTimeout(r, 1500)); const calm = Math.max(...gaps.slice(5)); gaps.length = 0;
  await W.loadLate(); await new Promise((r) => setTimeout(r, 300)); on = false; const load = gaps.slice().sort((a, b) => b - a).slice(0, 6).map(Math.round);
  // first look at each gun: does drawing it compile anything?
  const firsts = {}; for (const k of ['ak', 'pdw', 'dbarrel', 'lever', 'launcher']) { let l = performance.now(), m = 0, run = true; const f = () => { const n = performance.now(); m = Math.max(m, n - l); l = n; if (run) requestAnimationFrame(f); }; requestAnimationFrame(f); W.give(k); await new Promise((r) => setTimeout(r, 800)); run = false; firsts[k] = Math.round(m); }
  return { calm: Math.round(calm), load, firsts };
}); console.log(JSON.stringify(r));
const cur = () => page.evaluate(() => window.__game.weapons.cur); const got = [];
for (let i = 1; i <= 7; i++) { await page.keyboard.press('Digit' + i); await page.waitForTimeout(750); got.push(i + ':' + await cur()); } console.log(got.join(' '));
await page.mouse.move(600, 300); await page.mouse.wheel(0, 100); await page.waitForTimeout(700); console.log('wheel', await cur());
await ctx.close();
