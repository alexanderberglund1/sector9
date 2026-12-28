// same views with different URL flags: Q="&nohlod&noproxy" TAG=old
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.addInitScript(() => { let s = 777; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/?map=' + (process.env.MAP || 'marrow') + (process.env.Q || ''));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.addStyleTag({ content: '#hud,#center-msg{display:none!important}' });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; g.flashOn = false; });
const views = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [['mainW', 12, 79, -1.57, -0.04], ['route9', 129, 40, 3.14, -0.04], ['gas', 140, 100, 2.3, -0.08], ['elm', 20, 45, -1.9, -0.06], ['church', 150, 30, -0.6, 0.02]];
for (const [n, x, z, yaw, pitch] of views) {
  await page.evaluate(([x, z, yaw, pitch]) => { const g = window.__game, P = g.player; P.pos.set(x, 0, z); P.yaw = yaw; P.pitch = pitch; g.time = 50; }, [x, z, yaw, pitch]);
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const p = window.__game.pipeline.params; p.maxE = 10; p.key = 0.2; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-shots/ab_${process.env.TAG || 'x'}_${n}.png` });
}
await ctx.close();
