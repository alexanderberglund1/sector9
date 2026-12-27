import { chromium } from 'playwright';
console.log('start');
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/?quality=high');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 0.1; });
for (let i = 0; i < 10; i++) {
  await page.waitForTimeout(2500);
  console.log(await page.evaluate(() => { const g = window.__game; return g.state+' '+g.waves.phase+' w'+g.waves.wave+' q'+g.waves.queue.length+' a'+g.zombies.active.length+' t'+g.time.toFixed(1)+' :: '+g.zombies.active.filter(z=>!z.decor).map(z => `${z.type[0]}:${z.state}:${z.pos.x.toFixed(1)},${z.pos.z.toFixed(1)} fd=${g.flow.distAt(z.pos.x,z.pos.z).toFixed(0)}`).join(' | '); }));
}
await ctx.close();
