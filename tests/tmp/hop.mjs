// jump over a crawler; shotgun pellet spread pattern on a wall
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 999;
  const P = g.player, I = g.input; P.pos.set(40.5, 0, 27.5); P.yaw = Math.PI / 2; P.pitch = 0;   // facing -x along corridor
  await new Promise((r) => setTimeout(r, 300));
  const z = g.zombies.spawn('crawler', 38.0, 27.5, { yaw: 0, riseDur: 0.01 }); g.freezeAI = true;
  I.keys.add('KeyW'); let jumped = false;
  for (let i = 0; i < 120; i++) { await new Promise((r) => requestAnimationFrame(r)); if (!jumped && P.pos.x - z.pos.x < 1.1) { I.pressed.add('Space'); jumped = true; } }
  I.keys.clear(); g.freezeAI = false;
  return { playerX: +P.pos.x.toFixed(2), crawlerX: +z.pos.x.toFixed(2), over: P.pos.x < z.pos.x - 0.3 };
});
console.log('hop', JSON.stringify(r));
// shotgun: fire at a wall 7 m away, count fresh bullet-hole decals spread
await page.evaluate(async () => {
  const g = window.__game, P = g.player, W = g.weapons; g.zombies.clear();
  W.give('shotgun'); g.input.pressed.add('Digit3');
  P.pos.set(51, 0, 12); P.yaw = -Math.PI / 2; P.pitch = 0.05;   // storage hall, 7 m from the east wall
  await new Promise((r) => setTimeout(r, 1200));
  g.input.mouse.right = true; await new Promise((r) => setTimeout(r, 600));
  g.input.mouse.left = true; await new Promise((r) => setTimeout(r, 60)); g.input.mouse.left = false;
  await new Promise((r) => setTimeout(r, 400));
});
await page.screenshot({ path: 'test-shots/shotgun_spread.png' });
console.log('errors', errs.length, errs[0] || '');
await ctx.close();
