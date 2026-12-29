// St. Aldric playtest: walk the planned route with real movement input (W + sprint, collision, stairs)
// in Survival with live waves, steering by a flow field of its own (so stairs are taken like a zombie
// would). Combat: god mode, and zombies on the same storey within 9 m with line of sight are dropped.
// Reports per leg: result, seconds, fps (min/avg), kills, stuck zombies; screenshots per leg.
// env Q (quality, default high); MAP, ROUTE json [[name, x, z, floor]] and START json [x, y, z] walk another map or half a
// route; XQ extra URL query; END seconds of the final check
import { chromium } from 'playwright';
const Q = process.env.Q || 'high';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));   // env GI: reuse one baked file while a layout changes
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'staldric'}&quality=${Q}${process.env.XQ || ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true;
  const L = g.level, FF = g.flow.constructor;
  window.__nav = new FF(L);
  window.__fight = () => {
    const P = g.player.pos; let n = 0;
    for (const z of g.zombies.active) {
      if (z.dead || z.decor || Math.abs(z.pos.y - P.y) > 1.9) continue;
      const d = Math.hypot(z.pos.x - P.x, z.pos.z - P.z);
      if (d < 9 && L.los3(P.x, P.y + 1.5, P.z, z.pos.x, z.pos.y + 1.4, z.pos.z)) { const dir = z.pos.clone().sub(P).setY(0).normalize(); z.damage(z.hp + 5, 'head', z.pos.clone().setY(z.pos.y + 1.5), dir, {}); n++; }
    }
    return n;
  };
  window.__fps = []; window.__fpsOn = true;
  let last = performance.now();
  const tick = (t) => { const dt = t - last; last = t; if (window.__fpsOn && dt > 0) window.__fps.push(1000 / dt); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
const sleep = (ms) => page.waitForTimeout(ms);

async function walkTo(tx, tz, f, r = 1.3, maxS = 90) {
  await page.evaluate(([tx, tz, f]) => { const L = window.__game.level; window.__nav.update(tx, tz, L.base[f] + 0.1); window.__fps.length = 0; }, [tx, tz, f]);
  const t0 = Date.now(); let last = null, stuckT = Date.now(), kills = 0;
  while (Date.now() - t0 < maxS * 1000) {
    const st = await page.evaluate(([tx, tz, f, r]) => {
      const g = window.__game, P = g.player, I = g.input, L = g.level;
      if (g.state !== 'playing') { I.keys.delete('KeyW'); return { state: g.state }; }
      const pf = L.floorAt(P.pos.x, P.pos.y, P.pos.z);
      if (pf === f && Math.hypot(P.pos.x - tx, P.pos.z - tz) < r) { I.keys.delete('KeyW'); I.keys.delete('ShiftLeft'); return { done: true, x: P.pos.x, y: P.pos.y, z: P.pos.z }; }
      const w = {}; window.__nav.waypoint(P.pos.x, P.pos.z, w, pf);
      let nx = w.x, nz = w.z;
      if (pf === f && L.walkLine(P.pos.x, P.pos.z, tx, tz, f)) { nx = tx; nz = tz; }
      P.yaw = Math.atan2(-(nx - P.pos.x), -(nz - P.pos.z)); P.pitch = -0.05;
      I.keys.add('KeyW'); I.keys.add('ShiftLeft');
      return { x: P.pos.x, y: P.pos.y, z: P.pos.z, pf };
    }, [tx, tz, f, r]);
    if (st.state) return { res: 'state:' + st.state };
    if (st.done) return { res: true, secs: (Date.now() - t0) / 1000, kills, at: [st.x, st.y, st.z].map((v) => +v.toFixed(2)) };
    if (last && Math.hypot(st.x - last[0], st.z - last[1], st.y - last[2]) > 0.3) { stuckT = Date.now(); last = [st.x, st.z, st.y]; } else if (!last) last = [st.x, st.z, st.y];
    if (Date.now() - stuckT > 5000) { await page.evaluate(() => window.__game.input.keys.delete('KeyW')); return { res: `stuck at ${st.x.toFixed(1)},${st.y.toFixed(2)},${st.z.toFixed(1)} f${st.pf}`, secs: (Date.now() - t0) / 1000 }; }
    kills += await page.evaluate(() => window.__fight());
    await sleep(120);
  }
  await page.evaluate(() => window.__game.input.keys.delete('KeyW'));
  return { res: 'timeout' };
}
const legStats = () => page.evaluate(() => {
  const g = window.__game, a = window.__fps.filter((v) => v < 1000).sort((x, y) => x - y), n = a.length;
  const avg = n ? a.reduce((s, v) => s + v, 0) / n : 0, p5 = n ? a[Math.floor(n * 0.05)] : 0;
  const live = g.zombies.active.filter((z) => !z.dead && !z.decor);
  return { fps: +avg.toFixed(0), fps5: +p5.toFixed(0), wave: g.waves.wave, alive: live.length, hp: g.player.hp };
});

const ROUTE = process.env.ROUTE ? JSON.parse(process.env.ROUTE) : [
  ['er', 24, 33, 1], ['lobby', 43, 32, 1], ['stairTop', 54.5, 28.3, 2], ['wardB', 46, 17, 2], ['wardA', 24, 17, 2],
  ['corridorWest', 4, 24, 2], ['records', 7, 34, 2], ['theatre1', 19, 37, 2], ['scrub', 25, 28.4, 2], ['theatre2', 29, 37, 2],
  ['serviceStairTop', 1.8, 17.5, 2], ['plant', 15, 36, 0], ['morgue', 41, 33, 0], ['roof', 27, 22, 3],
];
const out = [], PRE = process.env.PRE || 'sap';
if (process.env.START) await page.evaluate((p) => { window.__game.player.pos.fromArray(p); window.__game.player.vel.set(0, 0, 0); }, JSON.parse(process.env.START));
await sleep(3000);
for (const [name, x, z, f] of ROUTE) {
  const r = await walkTo(x, z, f);
  const s = await legStats();
  await page.screenshot({ path: `test-shots/${PRE}_${String(out.length).padStart(2, '0')}_${name}.png` });
  const row = { leg: name, ...r, ...s };
  console.log(JSON.stringify(row)); out.push(row);
  if (r.res !== true) break;
}
// zombie health check after the run: anyone alive that has not moved toward the player for a while
await page.evaluate(() => { window.__snap = window.__game.zombies.active.filter((z) => !z.dead && !z.decor).map((z) => [z, z.pos.x, z.pos.y, z.pos.z, window.__game.flow.distAt(z.pos.x, z.pos.z, window.__game.level.floorAt(z.pos.x, z.pos.y, z.pos.z))]); });
await sleep(+(process.env.END || 12) * 1000);
const stuck = await page.evaluate(() => {
  const g = window.__game, L = g.level;
  return window.__snap.filter(([z]) => !z.dead && z.active).map(([z, x, y, zz, d0]) => {
    const d1 = g.flow.distAt(z.pos.x, z.pos.z, L.floorAt(z.pos.x, z.pos.y, z.pos.z));
    return { type: z.type, from: [x, y, zz].map((v) => +v.toFixed(1)), to: [z.pos.x, z.pos.y, z.pos.z].map((v) => +v.toFixed(1)), d0: +d0.toFixed(1), d1: +d1.toFixed(1) };
  }).filter((q) => q.d0 > 4 && q.d1 > q.d0 - 3);
});
console.log('zombies not closing in over 12 s:', JSON.stringify(stuck));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
