import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile-zs', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log(e.message));
await page.goto('http://127.0.0.1:5173/?map=staldric&beds'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; }); await page.waitForTimeout(2500);
console.log(await page.evaluate(() => { const g = window.__game, P = g.player; return JSON.stringify({ at: P.pos.toArray(), walk: g.level.walkable(Math.floor(P.pos.x), Math.floor(P.pos.z), g.level.floorAt(P.pos.x, P.pos.y, P.pos.z)), lying: g.zombies.active.filter((z) => z.state === 'lie').length, hp: P.hp }); })); await page.screenshot({ path: 'test-shots/bedslink.png' }); await ctx.close();
