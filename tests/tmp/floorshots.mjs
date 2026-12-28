// screenshots on ?map=floortest. env: VIEWS json [[name,x,y,z,yaw,pitch]] (yaw: forward = (-sin, -cos))
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'floortest'}&quality=high`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; document.querySelectorAll('#hud, .hud').forEach((e) => (e.style.opacity = 0)); });
const Q = Math.PI / 4;
const views = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [['gallery', 30, 4.65, 22, -Q, -0.35], ['atrium', 37.5, 0, 22.5, Q, 0.45], ['under_gallery', 37, 0, 13, Q * 3, 0.1], ['base_up', 19.5, -4.65, 2.5, -Math.PI / 2, 0.35], ['ward', 3, 4.65, 3, -Q * 3, 0]];
for (const [n, x, y, z, yaw, pitch] of views) {
  await page.evaluate(([x, y, z, yaw, pitch]) => { const g = window.__game, P = g.player; for (const q of g.zombies.active) q.pos.set(1, -50, 1); P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; g.flashOn = !!+(process?.env?.FLASH ?? 1); }, [x, y, z, yaw, pitch]).catch(async () => {
    await page.evaluate(([x, y, z, yaw, pitch]) => { const g = window.__game, P = g.player; P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; g.flashOn = true; }, [x, y, z, yaw, pitch]);
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `test-shots/floors_${n}.png` });
}
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors');
await ctx.close();
