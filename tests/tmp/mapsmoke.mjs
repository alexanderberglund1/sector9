// every map in survival for 20 s with a fighting bot, and chapter 1 started, kept going and retried. env: PORT
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
for (const map of (process.env.MAPS || 'sector9,marrow,staldric,metro,pier9').split(',')) {
  await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=${map}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
  await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard', null); g.input.locked = true; }); await page.addScriptTag({ path: 'tests/tmp/fighter.js' });
  await page.evaluate(() => { const g = window.__game; window.__survival = true; g.player.god = true; g.waves.prepT = 0.2; }); await page.waitForTimeout(22000); await page.screenshot({ path: `test-shots/smoke_${map}.png` });
  console.log(map, JSON.stringify(await page.evaluate(() => { const g = window.__game; return { state: g.state, wave: g.waves.wave, kills: g.stats.kills, alive: g.zombies.alive, still: g.still, fps: g.fps | 0 }; })));
  continue;
  await page.evaluate(() => { const g = window.__game; g.startChapter('ch1', false); g.input.locked = true; g.player.god = true; }); await page.waitForTimeout(5000); await page.screenshot({ path: 'test-shots/smoke_ch1.png' });
  for (let i = 0; i < 20; i++) { const r = await page.evaluate((i) => { const g = window.__game, K = g.mission.constructor; if (i >= g.chapter.steps.length) return null; g.mission.dispose(); g.zombies.clear(); g.mission = new K(g, g.chapter, i, []); g.mission.start(); return g.chapter.steps[i].obj; }, i); if (!r) break; await page.waitForTimeout(1200); const s = await page.evaluate(() => { const M = window.__game.mission; return [M.i, M.npc?.mode, M.npc && Math.round(M.npc.hp)]; }); console.log('  ch1', i, r, JSON.stringify(s)); }
  await page.evaluate(() => window.__game.startChapter('ch1', true)); await page.waitForTimeout(1500); console.log('  retry', await page.evaluate(() => [window.__game.state, window.__game.mission.i]));
}
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await ctx.close();
