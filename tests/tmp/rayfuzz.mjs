// broken numbers in the level's maths: millions of rays and floor lookups, with exact axes, whole numbers and slopes among them. env: PORT
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=pier9`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
console.log(JSON.stringify(await page.evaluate(() => {
  const g = window.__game, L = g.level, V = g.player.pos.constructor, bad = {}, t0 = performance.now(); let n = 0; const note = (k, x) => { bad[k] ??= { n: 0, x: [] }; bad[k].n++; if (bad[k].x.length < 3) bad[k].x.push(x); }, R = Math.random, ok = (v) => v && Number.isFinite(v.x + v.y + v.z);
  const o = new V(), d = new V(), e = new V(); while (performance.now() - t0 < 25000) { for (let i = 0; i < 500; i++) { n++;
    o.set(R() * 150, 0.05 + R() * 9 - (R() < 0.1 ? 3 : 0), R() * 140); if (R() < 0.3) o.x = Math.round(o.x); if (R() < 0.3) o.z = Math.round(o.z); if (R() < 0.2) o.y = [0, 2.6, 5.2, 3, 1.1][R() * 5 | 0];
    d.set(R() - 0.5, R() - 0.5, R() - 0.5); const q = R(); if (q < 0.1) d.set(0, -1, 0); else if (q < 0.2) d.set(Math.sign(d.x), 0, 0); else if (q < 0.3) d.set(0, 0, Math.sign(d.z)); else if (q < 0.4) d.y = 0; else if (q < 0.45) d.x = 0; else if (q < 0.5) d.z = 0; if (!d.lengthSq()) continue; d.normalize();
    const h = L.raycast(o, d, 0.05 + R() * 40); if (h && !(Number.isFinite(h.t) && ok(h.normal) && (!h.point || ok(h.point)))) note('raycast', [o.toArray(), d.toArray(), h.t, h.normal?.toArray(), h.kind].join(' | '));
    const f = L.floorAt(o.x, o.y, o.z), y = L.floorH(o.x, o.z, f), r = L.restY(o.x, o.y, o.z); if (!Number.isFinite(y)) note('floorH', o.toArray().join()); if (!Number.isFinite(r)) note('restY', o.toArray().join() + ' ' + r); e.copy(o); L.collide(e, 0.35, 1.7); if (!ok(e)) note('collide', o.toArray().join()); } }
  return { n, bad }; }), null, 1)); await ctx.close();
