import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const xp = await page.evaluate(async () => {
  const g = window.__game; const { progress } = await import('/src/game/perks.js');
  progress.selected = 'vanguard'; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 999;
  const snap = () => ({ vanguard: Math.round(progress.xp.vanguard || 0), marksman: Math.round(progress.xp.marksman || 0) });
  const before = snap();
  const z = g.zombies.spawn('walker', 30, 27.5, { riseDur: 0.01 });
  g._onHits([{ zombie: z, dmg: 200, killed: true, weapon: 'pistol', head: false }]);
  const afterPistol = snap();
  g._onHits([{ zombie: z, dmg: 200, killed: true, weapon: 'rifle', head: false }]);
  const afterRifle = snap();
  return { before, afterPistol, afterRifle };
});
console.log('xp', JSON.stringify(xp));
// pin: chapter 0, step 3 (generator A), stand right next to the console
await page.evaluate(() => { const g = window.__game; g.startChapter('ch0', false); g.input.locked = true; g.player.god = true; g.freezeAI = true; const m = g.mission; m._clearMarkers(); m.i = 2; m._next(); g.zombies.clear(); g.radio.clear(); const P = g.player; P.pos.set(9.6, 0, 37.6); P.yaw = Math.atan2(-(8.45 - 9.6), -(36.5 - 37.6)); P.pitch = -0.35; });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'test-shots/pin_close.png' });
const info = await page.evaluate(async () => { const g = window.__game, m = g.mission; g.input.keys.add('KeyF'); await new Promise((r) => setTimeout(r, 2900)); g.input.keys.delete('KeyF'); await new Promise((r) => setTimeout(r, 300)); return { used: m.used, label: m.waypointLabel, wpHidden: document.getElementById('waypoint').classList.contains('hidden'), text: document.getElementById('wp-dist').textContent }; });
console.log('after use', JSON.stringify(info));
await page.screenshot({ path: 'test-shots/pin_next.png' });
console.log('errors', errs.length, errs[0] || '');
await ctx.close();
