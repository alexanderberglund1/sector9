// St. Aldric horde: 40 zombies from every storey's spawns converge on a player standing in the 2F ward
// corridor (no shooting). Reports arrivals over time, fps, and anyone who never makes progress.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));   // env GI: reuse one baked file while a layout changes
await page.goto(`http://127.0.0.1:5173/?map=staldric&quality=${process.env.Q || 'high'}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  const P = g.player; P.pos.set(28.5, 4.65, 24); P.yaw = Math.PI / 2;
  const S = g.level.map.spawns, types = ['walker', 'walker', 'runner', 'walker', 'crawler', 'brute'];
  window.__h = [];
  for (let i = 0; i < 40; i++) { const [x, z, f] = S[i % S.length]; const zz = g.spawnZombie(types[i % types.length], x + (i % 3) * 0.4, z, {}, g.level.base[f]); window.__h.push([zz, f]); }
  window.__fps = []; let last = performance.now();
  const tick = (t) => { window.__fps.push(1000 / (t - last)); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
});
const rows = [];
for (let s = 10; s <= 90; s += 10) {
  await page.waitForTimeout(10000);
  const r = await page.evaluate(() => {
    const g = window.__game, P = g.player.pos, a = window.__fps.filter((v) => v < 1000).sort((x, y) => x - y); window.__fps.length = 0;
    const live = window.__h.filter(([z]) => z.active && !z.dead);
    const near = live.filter(([z]) => Math.abs(z.pos.y - P.y) < 1.9 && Math.hypot(z.pos.x - P.x, z.pos.z - P.z) < 4).length;
    const byF = [0, 0, 0, 0]; for (const [z] of live) byF[g.level.floorAt(z.pos.x, z.pos.y, z.pos.z)]++;
    return { P: [P.x, P.y, P.z].map((v) => +v.toFixed(1)), near, byFloor: byF, fps: +(a.reduce((s, v) => s + v, 0) / (a.length || 1)).toFixed(0), fps5: +(a[Math.floor(a.length * 0.05)] || 0).toFixed(0) };
  });
  console.log(JSON.stringify({ t: s, ...r })); rows.push(r);
}
const far = await page.evaluate(() => { const g = window.__game, P = g.player.pos; return window.__h.filter(([z]) => z.active && !z.dead && !(Math.abs(z.pos.y - P.y) < 1.9 && Math.hypot(z.pos.x - P.x, z.pos.z - P.z) < 6)).map(([z, f]) => ({ type: z.type, from: f, pos: [z.pos.x, z.pos.y, z.pos.z].map((v) => +v.toFixed(1)), state: z.state })); });
console.log('not arrived:', JSON.stringify(far));
const dbg = await page.evaluate(() => { const g = window.__game, L = g.level, P = g.player.pos;
  return window.__h.filter(([z]) => z.active && !z.dead && Math.hypot(z.pos.x - P.x, z.pos.z - P.z) > 8).slice(0, 6).map(([z]) => { const f = L.floorAt(z.pos.x, z.pos.y, z.pos.z), w = {}; g.flow.waypoint(z.pos.x, z.pos.z, w, f);
    return { pos: [z.pos.x, z.pos.y, z.pos.z].map((v) => +v.toFixed(2)), f, dist: +g.flow.distAt(z.pos.x, z.pos.z, f).toFixed(1), wp: [w.x, w.z, w.f], directOK: z.directOK, hasLOS: z.hasLOS, vel: [z.vel.x, z.vel.z].map((v) => +v.toFixed(2)), stuckT: +z.stuckT.toFixed(1), d2: +z.distToPlayer.toFixed(1) }; }); });
console.log('debug:', JSON.stringify(dbg, null, 0));
console.log(errs.length ? errs.join('\n') : 'no errors'); await ctx.close();
