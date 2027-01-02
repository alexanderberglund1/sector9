// severed limbs thrown all over a map: does any of them end up at a position that is not a number? env: PORT MAP
import { chromium } from 'playwright';
const E = process.env, ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${E.PORT || 5173}/?map=${E.MAP || 'pier9'}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
console.log(JSON.stringify(await page.evaluate(() => {
  const g = window.__game, L = g.level, V = g.player.pos.constructor, R = Math.random, K = g.zombies.limbs, bad = [], t0 = performance.now(); let n = 0, far = 0, gr = {}; const ga = L.groundAt;
  L.groundAt = function (...a) { const v = ga.apply(this, a); if (!Number.isFinite(v)) { gr[String(v)] ??= { n: 0, a: a.join() }; gr[String(v)].n++; } return v; };
  const mk = () => ({ p: [new V(), new V(), new V()], o: [new V(), new V(), new V()], v: [new V(), new V(), new V()], r: [0.07, 0.05, 0.06], L: [0, 0, 0], t: 0, acc: 0, still: 0, hits: 0 });
  while (performance.now() - t0 < 22000 && bad.length < 8) { n++; const s = mk(), x = R() * L.W, z = R() * L.D, y = L.floorH(x, z, 0) + 0.2 + R() * 2.4, a = new V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), b = new V(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
    s.p[0].set(x, y, z); s.p[1].copy(s.p[0]).addScaledVector(a, 0.4); s.p[2].copy(s.p[0]).addScaledVector(b, 0.1); for (let i = 0; i < 3; i++) { s.L[i] = s.p[i].distanceTo(s.p[(i + 1) % 3]); s.v[i].set((R() - 0.5) * 16, R() * 6, (R() - 0.5) * 16); } const st = JSON.stringify([s.p, s.v]);
    for (let k = 0; k < 200 && !s.asleep; k++) { s.t += 1 / 60; K._step(s, L, () => {}); if (!Number.isFinite(s.p[0].x + s.p[0].y + s.p[0].z + s.p[1].x + s.p[2].x)) { bad.push([k, st]); break; } } if (Math.abs(s.p[0].y) > 30) far++; }
  return { n, far, groundAt: gr, bad }; }), null, 1)); await ctx.close();
