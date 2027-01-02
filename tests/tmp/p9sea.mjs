// Pier 9: bullets, a grenade and a blast reach the sea: counts splashes, sounds and takes two pictures
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=pier9&quality=high'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 250 });
await page.evaluate(() => { const g = window.__game, P = g.player, S = g.level.sea; g.testMode = true; g.startRun('standard'); P.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  P.pos.set(101, g.level.floorH(101, 135), 135); P.yaw = Math.PI; P.pitch = -0.22; window.__n = { splash: 0, blast: 0, snd: {} };
  const a = S.fx.splash.bind(S.fx); S.fx.splash = (...q) => { __n.splash++; return a(...q); }; const b = S.fx.waterBlast.bind(S.fx); S.fx.waterBlast = (...q) => { __n.blast++; return b(...q); };
  const p = S.audio.play.bind(S.audio); S.audio.play = (n, ...q) => { if (/splash|plunk/.test(n)) __n.snd[n] = (__n.snd[n] || 0) + 1; return p(n, ...q); }; });
await page.waitForTimeout(1500); const where = await page.evaluate(() => { const g = window.__game, P = g.player; return [P.pos.x, P.pos.y, P.pos.z, g.level.sea.y].map((v) => +v.toFixed(2)); });
await page.evaluate(() => { window.__game.input.down?.add?.('Mouse0'); }); await page.mouse.move(640, 360); await page.mouse.down(); await page.waitForTimeout(700); await page.screenshot({ path: 'test-shots/p9_seashot.png' }); await page.mouse.up(); await page.evaluate(() => window.__game.input.down?.delete?.('Mouse0'));
const shots = await page.evaluate(() => JSON.parse(JSON.stringify(__n)));
await page.evaluate(() => { const g = window.__game; g.player.pitch = 0.15; g.weapons.grenadesN = 2; g.weapons.throwGrenade(); }); await page.waitForTimeout(6000); const nade = await page.evaluate(() => JSON.parse(JSON.stringify(__n)));
await page.evaluate(() => { const g = window.__game, P = g.player; P.pitch = -0.1; const v = P.pos.clone(); v.z += 9; v.y = g.level.sea.y; g.weapons.explode(v); }); await page.waitForTimeout(220); await page.screenshot({ path: 'test-shots/p9_seablast.png' });
console.log(JSON.stringify({ where, shots, nade, blast: await page.evaluate(() => __n) })); console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await ctx.close();
