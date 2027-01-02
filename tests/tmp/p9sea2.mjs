// the Drowned on Pier 9: they surface, climb out and reach you; jacket soak; pictures. env: PROFILE, GI, N, SHOTS=1
import { chromium } from 'playwright';
const E = process.env, ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
if (E.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: E.GI, contentType: 'application/json' }));
await page.goto('http://127.0.0.1:5173/?map=pier9&quality=high'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 250 });
const out = await page.evaluate(async (N) => {
  const g = window.__game, P = g.player, S = g.level.sea, sleep = (t) => new Promise((f) => setTimeout(f, t)); g.testMode = true; g.startRun('standard'); P.god = true; g.input.locked = true; g.waves.prepT = 1e9; document.querySelectorAll('#hud, .hud').forEach((e) => (e.style.opacity = 0));
  P.pos.set(101, 0, 116); P.yaw = -Math.PI / 2; P.pitch = -0.12; await sleep(400);
  const r = { sculpted: !!g.zombies.assets.drowned.sculpted, edges: S.edges().length, snd: {} }; const p0 = g.audio.play.bind(g.audio); g.audio.play = (n, ...q) => { if (/gurgle|zwade|splash|plunk/.test(n)) r.snd[n] = (r.snd[n] || 0) + 1; return p0(n, ...q); };
  const Z = g.fromSea(N, {}, { max: 40 }); r.n = Z.length; r.first = Z.slice(0, 3).map((z) => [z.pos.x, z.pos.y, z.pos.z, z.state].map((v) => v.toFixed ? +v.toFixed(1) : v)); r.seen = {}; r.lowY = 9; const t0 = performance.now(), arr = new Map(); let nan = 0;
  while (performance.now() - t0 < 38000 && arr.size < Z.length) { await sleep(50); for (const z of Z) { r.seen[z.state] = (r.seen[z.state] || 0) + 1; if (!isFinite(z.pos.x + z.pos.y + z.pos.z)) nan++; if (z.state === 'chase' || z.state === 'attack') r.lowY = Math.min(r.lowY, z.pos.y); if (!arr.has(z) && z.pos.distanceTo(P.pos) < 2) arr.set(z, +((performance.now() - t0) / 1000).toFixed(1)); } }
  r.arrived = arr.size; r.times = [...arr.values()]; r.nan = nan; r.lost = Z.filter((z) => !arr.has(z)).map((z) => [z.state, +z.pos.x.toFixed(1), +z.pos.y.toFixed(1), +z.pos.z.toFixed(1)]); g.zombies.clear();
  // killed while swimming, and while hanging on the edge: no errors, counted as dead
  const a = g.fromSea(1)[0]; await sleep(1500); a.damage(999, 'head', a.pos, a.lastHitDir, {}); const b = g.fromSea(1, {}, { max: 14 })[0]; for (let i = 0; i < 300 && b.state !== 'climb'; i++) await sleep(40); await sleep(900); const st = b.state; b.damage(999, 'head', b.pos, b.lastHitDir, {}); await sleep(2500); r.kills = [a.dead, st, b.dead, +b.pos.y.toFixed(1)]; g.zombies.clear();
  return r;
}, +(E.N || 8));
console.log(JSON.stringify(out));
if (E.SHOTS) for (const [i, d, t] of [[0, 3.2, 900], [1, 1.2, 900], [2, 0, 0]]) {
  await page.evaluate(async ([i, d]) => { const g = window.__game, P = g.player, S = g.level.sea; g.zombies.clear(); const e = S.edges().filter((q) => q.nx > 0.5 && q.x > 100 && Math.abs(q.z - 116) < 7).sort((a, b) => a.z - b.z); const mid = e[Math.floor(e.length / 2)];
    P.pos.set(mid.x - 1.2, 0, mid.z + 2.2); window.__L = [e[Math.floor(e.length / 2) - 2], mid, e[Math.floor(e.length / 2) + 2]].map((q, k) => g.spawnZombie('drowned', q.x + 6, q.z, { yaw: -Math.PI / 2, swim: { edge: q, d: i === 2 ? 0.9 + k * 0.2 : i === 1 ? 1.5 + k * 0.5 : 4 + k * 0.6, up: 6 } }, -4)); }, [i, d]);
  for (let k = 0; k < (i === 2 ? 5 : 1); k++) { await page.evaluate((k) => { const P = window.__game.player, z = __L[1]; const x = z.pos.x - P.pos.x, q = z.pos.z - P.pos.z; P.yaw = Math.atan2(-x, -q); P.pitch = Math.atan2(z.pos.y + 1.3 - P.pos.y - 1.65, Math.hypot(x, q)); }, k); await page.waitForTimeout(i === 2 ? 650 : 1000); await page.screenshot({ path: `test-shots/dr_${i}${k}.png` }); }
}
console.log(errs.length ? [...new Set(errs)].slice(0, 5).join('\n') : 'no errors'); await ctx.close();
