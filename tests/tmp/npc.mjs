// survivor NPC look: close-ups of the human variants (env: V=survivorF|survivorM, DIST, YO, PO)
import { chromium } from 'playwright';
import fs from 'node:fs';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.addInitScript(([f, sp]) => { window.__FL = f; window.__SPD = sp; }, [process.env.FLASH || 0, process.env.SPD || 1.45]);
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const V = process.env.V || 'soldier', DIST = +(process.env.DIST || 1.6), YO = +(process.env.YO || 0), PO = +(process.env.PO || 0), MODE = process.env.MODE || 'idle';
const t = await page.evaluate(async ([V, DIST, YO, PO, MODE]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {};
  const { Survivor } = await import('/src/campaign/survivor.js');
  const t0 = performance.now();
  const look = { skin: [0.2, 0.13, 0.09], shirt: [0.12, 0.13, 0.085], pants: [0.12, 0.13, 0.085], gear: [0.085, 0.09, 0.065], shoe: [0.05, 0.045, 0.04], cloth: 5, seed: 40, camo: true, gloves: true, hood: true };
  const n = new Survivor(V, look, { name: 'TEST', gunMat: g.world.mats.darkSteel });
  const dt = performance.now() - t0;
  n.spawn(14, 19, { yaw: 0, mode: MODE === 'walk' ? 'follow' : 'hold' });
  g.scene.add(n.mesh); g.escort = n; window.__npc = n;
  const P = g.player; P.pos.set(14 + Math.sin(YO) * DIST, 0, 19 + Math.cos(YO) * DIST); P.vel.set(0, 0, 0);
  P.yaw = YO; P.pitch = PO; g.flashOn = !!+(window.__FL || 0);
  if (MODE === 'walk') { P.pos.set(14, 0, 23.2); P.yaw = 0; n.pos.set(9.5, 0, 19); n.mode = 'path'; n.path = [[19, 19]]; n.opts.walk = +(window.__SPD || 1.45); }
  return dt.toFixed(0);
}, [V, DIST, YO, PO, MODE]);
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.waitForTimeout(MODE === 'walk' ? 600 : 2500);
if (MODE === 'walk') {
  await page.waitForTimeout(1600); for (let i = 0; i < 4; i++) { await page.waitForTimeout(220); fs.writeFileSync(`test-shots/npc_walk${i}.png`, await page.screenshot()); }
} else fs.writeFileSync(`test-shots/npc_${V}_${DIST}_${YO}.png`, await page.screenshot());
console.log('build ms', t, errs.length ? errs.slice(0, 8).join('\n') : 'no console errors');
await ctx.close();
