// a chosen finish must be compiled behind the loading screen: shader count in the menu and in a run, and the slowest frame when the gun is drawn
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0], ev = (f, a) => page.evaluate(f, a); let bad = 0; page.on('pageerror', (e) => { bad++; console.log(e.message); });
for (const looks of [{}, { smg: 'woodland', pistol: 'woodland' }]) {
  await page.goto('http://127.0.0.1:5173/favicon.ico'); await ev((l) => { localStorage.clear(); localStorage.setItem('sector9.record.v1', JSON.stringify({ got: { ch1: 1 }, n: {}, ch: { ch1: 1 }, intel: {}, win: {}, looks: l, fresh: [], seeded: true })); }, looks);
  await page.goto('http://127.0.0.1:5173/'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { polling: 200, timeout: 60000 }); await page.waitForTimeout(1500);
  console.log(JSON.stringify(looks), await ev(async () => { const g = window.__game, n = () => g.pipeline.renderer.info.programs.length, a = n(); g.testMode = true; g.startRun('standard'); g.input.locked = true; let worst = 0, last = performance.now(); for (let i = 0; i < 120; i++) { await new Promise(requestAnimationFrame); const t = performance.now(); if (i > 1) worst = Math.max(worst, t - last); last = t; } return `shaders in menu ${a}, in the run ${n()}, slowest frame ${worst.toFixed(0)} ms, on the gun ${JSON.stringify(g.weapons.looks)}`; }));
}
console.log(bad ? 'errors' : 'no errors'); await ctx.close();
