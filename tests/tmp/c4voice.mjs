// does every spoken line of chapter 4 have its recording, and does the game really play them?
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = ctx.pages()[0] || await ctx.newPage(), got = []; page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.on('response', (r) => { if (/\/voice\//.test(r.url())) got.push(r.status() + ' ' + r.url().split('/').pop()); });
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=pier9`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch4', false); g.input.locked = true; g.player.god = true; });
await page.waitForTimeout(9000); await page.evaluate(() => { const g = window.__game, K = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.mission = new K(g, g.chapter, 14, []); g.mission.start(); window.__game.radio.say([['RUNA', g.chapter.steps[13].done[0][1]]]); });
await page.waitForTimeout(9000); console.log(got.length, [...new Set(got.map((s) => s.slice(0, 3)))].join(), got.join(' ').slice(0, 900)); await ctx.close();
