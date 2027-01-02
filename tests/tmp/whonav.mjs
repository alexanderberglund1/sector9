// what makes the page reload itself: every navigation, warning and lost context with its time
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1);
page.on('framenavigated', (f) => console.log(T(), 'NAV', f.url())); page.on('crash', () => console.log(T(), 'CRASH')); page.on('pageerror', (e) => console.log(T(), 'ERR', e.message)); page.on('console', (m) => { if (!/X4000|X3557|X3595|GPU stall/.test(m.text())) console.log(T(), m.type(), m.text().slice(0, 200)); });
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=pier9`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 }); console.log(T(), 'menu');
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch4', false); g.input.locked = true; g.player.god = true; document.querySelector('canvas').addEventListener('webglcontextlost', () => console.log('CONTEXT LOST')); });
for (let i = 0; i < 9; i++) { await page.waitForTimeout(5000); console.log(T(), await page.evaluate(() => [window.__game.state, window.__game.fps | 0, document.visibilityState]).catch((e) => e.message.slice(0, 60))); } await ctx.close();
