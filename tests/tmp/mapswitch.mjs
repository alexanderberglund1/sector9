// changing maps in the survival menu without a page load: times, memory, errors, and the same view in a
// switched-to map and a freshly loaded one.  ORDER=marrow,staldric,sector9,...  START=sector9  FRESH=1 (also load each map alone)
import { chromium } from 'playwright';
const E = process.env, order = (E.ORDER || 'marrow,staldric,sector9,marrow,staldric').split(',');
const ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message + (e.stack || '').split('\n').slice(1, 4).join(' ')));
page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(t)) errs.push(t.slice(0, 300)); if (/^(load:|map |game loaded)/.test(t)) console.log('   ', t); });
const menu = () => page.waitForFunction(() => window.__game?.state === 'menu' && !window.__game._switching, null, { timeout: 400000, polling: 100 });
const VIEW = { sector9: null, marrow: null, staldric: null };
const look = async (id, tag) => {   // a fixed view in a run
  const s = await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.freezeAI = true; g.flashOn = true; const i = g.renderer || g.pipeline.renderer; return { map: g.map.id, zs: g.zombies.active.length, y: g.player.pos.y.toFixed(2), fl: g.level.base.length }; });
  await page.waitForTimeout(2500); await page.screenshot({ path: `test-shots/ms_${id}_${tag}.png` });
  const f = await page.evaluate(() => new Promise((r) => { const t = []; let l = performance.now(); const k = () => { const n = performance.now(); t.push(n - l); l = n; t.length < 90 ? requestAnimationFrame(k) : r(t.sort((a, b) => a - b)[45].toFixed(1)); }; requestAnimationFrame(k); }));
  const m = await page.evaluate(() => { const g = window.__game, r = g.pipeline.renderer.info; return { geo: r.memory.geometries, tex: r.memory.textures, prog: r.programs.length, heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6), kept: [...g._maps.keys()] }; });
  console.log(id, tag, JSON.stringify(s), 'frame', f, JSON.stringify(m));
  await page.evaluate(() => { const g = window.__game; g.freezeAI = false; g.toMenu(); }); await page.waitForTimeout(600);
};
const url = (m) => 'http://127.0.0.1:5173/?map=' + m, first = E.START || 'sector9';
await page.goto(url(first)); await menu(); await page.waitForTimeout(2000);
await look(first, 'first');
await page.click('#btn-survival'); await page.waitForTimeout(500);
let n = 0; await page.evaluate(() => { window.__same = 1; });
for (const id of order) {
  const t0 = Date.now(); await page.click(`#map-row [data-map="${id}"]`);
  if (n < 2) { await page.waitForTimeout(700); await page.screenshot({ path: `test-shots/ms_${id}_busy${n}.png` }).catch(() => {}); }
  await menu(); console.log('->', id, ((Date.now() - t0) / 1000).toFixed(1), 's (with the fade)', page.url().split('/').pop());
  await page.waitForTimeout(3500); await page.screenshot({ path: `test-shots/ms_${id}_menu${n}.png` });
  await look(id, 'sw' + n); n++;
  await page.click('#btn-survival'); await page.waitForTimeout(400);
}
console.log('same page all along:', await page.evaluate(() => window.__same === 1));
if (E.FRESH) for (const id of ['marrow', 'staldric']) { await page.goto(url(id)); await menu(); await page.waitForTimeout(1500); await look(id, 'fresh'); }
console.log(errs.length ? [...new Set(errs)].slice(0, 10).join('\n') : 'no errors');
await ctx.close();
