// class screen with the arsenal list, and a 40 mm round in flight
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack.split('\n').slice(1,5).join(' <- ')));
await page.goto('http://127.0.0.1:5173/'); await page.waitForFunction(() => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate() && window.__game.weapons.models.launcher.groups.lhand, null, { timeout: 100000, polling: 300 });
await page.evaluate(async () => { const P = (await import('/src/game/perks.js')).progress; P.xp = { marksman: 700, enforcer: 2000 }; }); await page.waitForTimeout(500);
await page.evaluate(() => { const b = document.getElementById('btn-class') || [...document.querySelectorAll('button')].find((e) => /CLASS/.test(e.textContent)); b.click(); }); await page.waitForTimeout(700);
for (const [i, [w, h]] of [[1280, 720], [1920, 1080]].entries()) { await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => { [...document.querySelectorAll('.cls-card')].find((e) => /MARKSMAN/.test(e.textContent))?.click(); }); await page.waitForTimeout(600); await page.screenshot({ path: `test-shots/cls_${i}.png` }); console.log(w, await page.evaluate(() => { const e = document.getElementById('cls-stats'), r = e.getBoundingClientRect(); return JSON.stringify({ top: r.top, bottom: r.bottom, scroll: e.scrollHeight - e.clientHeight, apply: document.getElementById('cls-apply').getBoundingClientRect().top }); })); }
await page.setViewportSize({ width: 1280, height: 720 });
await page.evaluate(() => { document.getElementById('btn-cls-back').click(); const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.player.pitch = 0; g.weapons.give('launcher'); }); await page.waitForTimeout(1500);
await page.evaluate(() => { const g = window.__game; g.weapons.state = 'ready'; g.timeScale = 0.04; g.weapons._fire(g.player); });
for (let i = 0; i < 4; i++) { await page.waitForTimeout([350, 500, 700, 900][i]); await page.screenshot({ path: `test-shots/fly_${i}.png`, clip: { x: 340, y: 160, width: 600, height: 400 } }); }
await ctx.close();
