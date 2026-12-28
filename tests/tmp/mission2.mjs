// campaign systems: ch0 power beat (live + checkpoint resume), hold-area step
import { chromium } from 'playwright';
import fs from 'node:fs';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const wait = (ms) => page.waitForTimeout(ms);
const out = {};
// 1) live: start ch0, skip to RESTART GENERATOR B, use the point
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch0', false); g.player.god = true; g.input.locked = true; });
await wait(800);
out.live = await page.evaluate(async () => {
  const g = window.__game, M = g.mission; window.__M = M.constructor;
  while (M.step && !/GENERATOR B$/.test(M.step.obj)) M._next();
  const p = M.step.points[0];
  const before = g.world.lights.zonePower('generator');
  M._use(p, M.step);
  await new Promise((r) => setTimeout(r, 1500));
  return { step: M.step.obj, before, after: g.world.lights.zonePower('generator') };
});
// 2) jump on to INSTALL and use it: power back
out.restore = await page.evaluate(async () => {
  const g = window.__game, M = g.mission;
  while (M.step && !/^INSTALL/.test(M.step.obj)) M._next();
  const p = M.step.points[0]; M._use(p, M.step);
  await new Promise((r) => setTimeout(r, 1800));
  return g.world.lights.zonePower('generator');
});
// 3) resume from the FIND REPLACEMENT FUSES checkpoint: hall must be red, instantly
out.resume = await page.evaluate(async () => {
  const g = window.__game;
  // mimic startChapter from a checkpoint at that step
  const ch = g.chapter, i = ch.steps.findIndex((s) => /^FIND REPLACEMENT/.test(s.obj));
  const Mission = window.__M;
  g.mission.dispose(); g.mission = new Mission(g, ch, i, []); g.mission.start();
  const L = g.world.lights; const zi = L.level.map.zones.findIndex((q) => q.key === 'generator');
  return { mode: L.zonePower('generator'), t: L.zoneMode.get(zi)?.t };
});
// 4) back to menu: everything normal again
out.menu = await page.evaluate(() => { const g = window.__game; g.toMenu(); return { size: g.world.lights.zoneMode.size }; });
// 5) hold step on a synthetic chapter
await page.evaluate(() => {
  const g = window.__game; const ch0 = g.chapter;
  const test = { ...ch0, id: 'ch0', steps: [{ obj: 'HOLD THE LOADING DOCK', type: 'hold', at: [14, 12], r: 3.2, time: 6, contest: true, drain: 0.5 }], pickups: [] };
  g.startRun('campaign'); g.chapter = test;
  const Mission = window.__MissionCtor || null;
});
const shooter = (async () => { for (let i = 0; i < 400; i++) { await wait(100); if (await page.evaluate(() => window.__shot === 1).catch(() => false)) { await page.screenshot({ path: 'test-shots/hold_in.png' }); await page.evaluate(() => { window.__shot = 0; }); break; } } })();
out.hold = await page.evaluate(async () => {
  const g = window.__game;
  const Mission = window.__M;
  const ch = g.chapter;
  if (g.mission) g.mission.dispose();
  g.player.god = true; g.input.locked = true; g.testMode = true;
  g.mission = new Mission(g, ch, 0, []); g.mission.start();
  const P = g.player.pos; P.set(14, 0, 20); g.player.yaw = 0; g.player.pitch = -0.62;
  const log = [];
  const snap = () => { const o = g.mission.objective; if (!o) { log.push(['null', g.mission.i, g.mission.done, g.state, g.mission.ch.steps.length]); return; } log.push([o.prog, o.sub, o.warn, +g.mission.holdT.toFixed(1)]); };
  await new Promise((r) => setTimeout(r, 1200)); snap();          // outside
  P.set(14, 0, 14.6); g.player.yaw = 0;
  await new Promise((r) => setTimeout(r, 2500)); snap();          // inside
  window.__shot = 1; await new Promise((r) => { const f = () => window.__shot ? setTimeout(f, 50) : r(); f(); });
  P.set(14, 0, 20);
  await new Promise((r) => setTimeout(r, 1500)); snap();          // outside, draining
  P.set(14, 0, 14.5);
  await new Promise((r) => setTimeout(r, 6000)); snap();          // done
  return { log, done: g.mission.done || g.mission.complete };
});
console.log(JSON.stringify(out, null, 1));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
