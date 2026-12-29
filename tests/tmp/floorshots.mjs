// screenshots on ?map=floortest. env: VIEWS json [[name,x,y,z,yaw,pitch]] (yaw: forward = (-sin, -cos))
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));   // env GI: reuse one baked file while a layout changes
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=${process.env.MAP || 'floortest'}&quality=high${process.env.XQ || ""}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; document.querySelectorAll('#hud, .hud').forEach((e) => (e.style.opacity = 0)); });
const Q = Math.PI / 4;
const views = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [['ward', 9, 4.65, 12, 0, -0.12], ['er', 9, 0, 19, 0, -0.1], ['er2', 17, 0, 14, 0.91, -0.15], ['morgue', 13, -4.65, 11.6, 0, -0.1], ['lobby', 31, 0, 9, -0.71, -0.05], ['theatre', 32, 0, 21.5, -0.64, 0.05], ['stair', 30.5, 0, 14.5, Math.PI / 2, 0.2], ['gallery', 30, 4.65, 21.5, -0.78, -0.35], ['corridor', 21.6, 0, 8, -Math.PI / 2, -0.05]];
const FLASH = !!+(process.env.FLASH || 0);
for (const [n, x, y, z, yaw, pitch] of views) {
  await page.evaluate(([x, y, z, yaw, pitch, fl]) => { const g = window.__game, P = g.player; for (const q of g.zombies.active) if (!q.decor) q.pos.set(1, -50, 1); P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; g.flashOn = fl; }, [x, y, z, yaw, pitch, FLASH]);
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `test-shots/floors_${n}.png` });
}
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors');
await ctx.close();
