import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/?map=' + (process.env.MAP || 'marrow'));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('survival'); g.player.god = true; g.input.locked = true; });
await page.waitForTimeout(1500);
const info = await page.evaluate(() => {
  const g = window.__game, P = g.player, f = new P.pos.constructor(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  const at = P.pos.clone().addScaledVector(f, 9); at.y = 1;
  g.weapons.explode(at, false, { R: 5, DM: 0.1, noCluster: true });
  return { add: g.fx.add.p.length, lit: g.fx.lit.p.length, vis: g.fx.add.mesh.visible, parent: !!g.fx.add.mesh.parent, layers: g.fx.add.mesh.layers.mask, ord: g.fx.add.mesh.renderOrder };
});
console.log(JSON.stringify(info));
for (const ms of [60, 200, 500]) { await page.waitForTimeout(ms); await page.screenshot({ path: `test-shots/ap_${ms}.png` }); }
console.log(await page.evaluate(() => ({ add: window.__game.fx.add.p.length, inst: window.__game.fx.add.g.instanceCount })));
await ctx.close();
