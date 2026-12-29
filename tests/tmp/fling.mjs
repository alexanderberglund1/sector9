// is the player ever thrown by a crowd spawned on top of him? logs every frame that moves him more than 0.6 m. env MAP, VIEWS json [[name,x,z,yaw,y]], TYPES
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 480, height: 270 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'metro'}&quality=low`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
const r = await page.evaluate(async ([views, types]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; const P = g.player, out = [], raf = () => new Promise((q) => requestAnimationFrame(q));
  for (const [name, x, z, yaw, y] of views) {
    P.pos.set(x, y, z); P.vel?.set(0, 0, 0); P.yaw = yaw; const log = [];
    for (const q of g.zombies.active) if (!q.dead) q.damage(q.hp + 9, 'torso', q.pos, q.pos.clone().normalize(), {});
    for (let i = 0; i < 16; i++) g.spawnZombie(types[i % types.length], x - Math.sin(yaw) * (8 + i % 4 * 2) + (i % 5 - 2) * 1.5, z - Math.cos(yaw) * (8 + i % 4 * 2), {}, y);
    let l = P.pos.clone(), far = 0; const t0 = performance.now();
    while (performance.now() - t0 < 7000) { await raf(); const d = P.pos.distanceTo(l); far = Math.max(far, Math.hypot(P.pos.x - x, P.pos.z - z)); if (d > 0.6 && log.length < 8) log.push([Math.round(performance.now() - t0), l.toArray().map((v) => +v.toFixed(2)), P.pos.toArray().map((v) => +v.toFixed(2)), P.vel?.toArray().map((v) => +v.toFixed(1)), g.zombies.active.filter((q) => !q.dead && q.pos.distanceTo(l) < 2).map((q) => q.type || q.def?.name)]); l.copy(P.pos); }
    out.push({ name, far: +far.toFixed(2), log, bad: g.zombies.active.filter((q) => !q.dead && !(Math.abs(q.pos.x) < 200)).length });
  }
  return out;
}, [JSON.parse(process.env.VIEWS), (process.env.TYPES || 'walker,runner,brute').split(',')]);
for (const o of r) { console.log(o.name, 'farthest', o.far, 'zombies out of the map', o.bad); for (const q of o.log) console.log('  ', JSON.stringify(q)); }
await ctx.close();
