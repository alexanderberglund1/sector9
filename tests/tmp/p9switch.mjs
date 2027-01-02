// into the rain and out again without a page load: the next map must be dry, unfogged and the same as freshly loaded
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const page = ctx.pages()[0] || await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=sector9&quality=high'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 250 });
const look = (shot) => page.evaluate(async () => { const g = window.__game; await new Promise((f) => setTimeout(f, 800)); const p = g.pipeline.params, i = g.pipeline.renderer.info; return { map: g.map.id, par: [p.key, p.maxE, p.density, p.far, p.keepDepth, +p.farCol.r.toFixed(3)], rain: !!g.world.rain, sea: !!g.world.sea, bed: !!g.audio._rainV, geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6) }; });
console.log(JSON.stringify(await look()));
for (const id of ['pier9', 'sector9', 'pier9', 'sector9']) { await page.evaluate((id) => window.__game._toMap(id), id); console.log(JSON.stringify(await look())); }
console.log(errs.length ? [...new Set(errs)].slice(0, 5).join('\n') : 'no errors'); await ctx.close();
