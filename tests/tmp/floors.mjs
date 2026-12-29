// stacked-floor engine test on ?map=floortest: spans, nav links, player on stairs, zombies chasing
// across floors, ray casts through slabs and shafts, screenshots. env: SHOTS=1 for screenshots
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 },
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/toNonIndexed/.test(m.text())) errs.push(m.text()); });
await page.goto('http://127.0.0.1:5173/?map=floortest&quality=high');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const r = await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  const L = g.level, P = g.player, F = g.flow, out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  out.floors = L.F; out.links = (F._buildMask(), F.links);
  out.floorAt = { base: L.floorAt(5, -4.65, 5), office: L.floorAt(5, 0, 5), ward: L.floorAt(5, 4.65, 5), stairMid: L.floorAt(25, 2.3, 14.5), stairMidH: +L.floorH(25, 14.5, 1).toFixed(3), shaftTop: L.floorAt(22, 4.6, 2.5) };
  // reachability from the hall, per floor
  F.update(35.5, 5.5, 0);
  const reach = [0, 0, 0], walk = [0, 0, 0];
  for (let f = 0; f < L.F; f++) for (let z = 0; z < L.D; z++) for (let x = 0; x < L.W; x++) if (L.walkable(x, z, f)) { walk[f]++; if (isFinite(F.distAt(x + 0.5, z + 0.5, f))) reach[f]++; }
  out.reach = reach; out.walk = walk;
  // rays: down onto the ward floor, up into the basement ceiling, down the atrium from the gallery
  const V = (x, y, z) => ({ x, y, z, clone() { return V(x, y, z); }, addScaledVector(d, t) { return V(x + d.x * t, y + d.y * t, z + d.z * t); } });
  const T = window.THREE_ || null;
  const ray = (o, d, m = 50) => { const h = L.raycast(new o.constructor(o.x, o.y, o.z), d, m); return h ? +h.point.y.toFixed(3) : null; };
  const Vec = P.pos.constructor;
  out.rays = {
    wardFloor: ray(new Vec(5, 6, 5), new Vec(0, -1, 0)),
    officeCeil: ray(new Vec(5, 1, 5), new Vec(0, 1, 0)),
    baseCeil: ray(new Vec(5, -3, 5), new Vec(0, 1, 0)),
    atriumFromGallery: ray(new Vec(33, 6, 18), new Vec(0, -1, 0)),
    stairFromTop: ray(new Vec(25, 7, 14.5), new Vec(0, -1, 0)),
    shaftUp: ray(new Vec(25, 1, 2.5), new Vec(0, 1, 0)),
  };
  out.los = { wardToOfficeSame: L.los(5, 5, 5, 15, 1.5, 4.65, 0), galleryToAtrium: L.los(30, 18, 36, 18, 1.5, 4.65, 0), sameFloor: L.los(5, 5, 15, 15, 1.5, 4.65, 4.65) };
  // player walks up the stair (hold W facing -x) from the arcade
  const hold = async (code, ms) => { g.input.keys.add(code); await sleep(ms); g.input.keys.delete(code); };
  P.pos.set(30.2, 0, 14.5); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; P.pitch = 0;   // forward = -x
  await sleep(300);
  await hold('KeyW', 2600);
  await sleep(300);
  out.climb = { x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2), floor: L.floorAt(P.pos.x, P.pos.y, P.pos.z) };
  // and down the basement stair: start in the hall at the stair top, face -x
  P.pos.set(30, 0, 2.5); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2;
  await sleep(300); await hold('KeyW', 2600); await sleep(400);
  out.descend = { x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), floor: L.floorAt(P.pos.x, P.pos.y, P.pos.z) };
  // zombies: player in the ward (floor 2), runners spawned in the basement must climb two stairs
  P.pos.set(6, 4.65, 18); P.vel.set(0, 0, 0);
  await sleep(500);
  const zs = [g.spawnZombie('runner', 4, 4, {}, -4.65), g.spawnZombie('walker', 37, 20, {}, 0)];
  const t0 = performance.now(); const track = [];
  while (performance.now() - t0 < 40000) {
    await sleep(1000);
    track.push(zs.map((z) => [+z.pos.x.toFixed(1), +z.pos.y.toFixed(2), +z.pos.z.toFixed(1)]));
    if (zs.every((z) => Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z) < 2.5 && Math.abs(z.pos.y - P.pos.y) < 0.3)) break;
  }
  out.chaseSecs = +((performance.now() - t0) / 1000).toFixed(1);
  out.chase = zs.map((z) => ({ type: z.type, pos: [+z.pos.x.toFixed(1), +z.pos.y.toFixed(2), +z.pos.z.toFixed(1)], d: +Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z).toFixed(1) }));
  out.track = track.filter((_, i) => i % 4 === 0);
  return out;
});
console.log(JSON.stringify(r, null, 1));
if (process.env.SHOTS) {
  const views = [['stair_bottom', 31, 0, 14.5, Math.PI / 2, 0.15], ['stair_top', 20, 4.65, 14.5, -Math.PI / 2, -0.35], ['gallery', 30, 4.65, 22, Math.PI * 0.75, -0.3], ['atrium', 37, 0, 22.5, Math.PI * 0.85, 0.35],
    ['basement', 4, -4.65, 11, -Math.PI * 0.7, 0], ['base_stair', 19, -4.65, 2.5, -Math.PI / 2, 0.3], ['office', 3, 0, 3, -Math.PI * 0.75, 0], ['bridge', 21.5, 4.65, 19.5, -Math.PI / 2, -0.05]];
  for (const [n, x, y, z, yaw, pitch] of views) {
    await page.evaluate(([x, y, z, yaw, pitch]) => { const g = window.__game, P = g.player; for (const q of g.zombies.active) q.pos.set(1, -50, 1); P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; g.flashOn = true; }, [x, y, z, yaw, pitch]);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `test-shots/floors_${n}.png` });
  }
}
console.log(errs.length ? errs.slice(0, 12).join('\n') : 'no errors');
await ctx.close();
