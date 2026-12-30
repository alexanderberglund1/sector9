// can a supply crate be reached on foot and opened with F? args: chapter step crate-id x,z,f (start). Walks with real input
import { chromium } from 'playwright';
const [ch = 'ch3', step = '4', id = 'c3_plat2', pos = '84,40,0'] = process.argv.slice(2), MAP = { ch1: 'marrow', ch2: 'staldric', ch3: 'metro' }[ch], [x, z, f] = pos.split(',').map(Number);
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 600 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/?map=' + MAP); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
console.log(await page.evaluate(async ([ch, step, id, x, z, f]) => {
  const g = window.__game; g.testMode = true; g.startChapter(ch, false); g.input.locked = true; g.player.god = true; const L = g.level, P = g.player, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < +step; i++) { g.mission._next ? g.mission._next() : g.mission.next?.(); } await wait(1500); for (const q of g.zombies.active) if (!q.decor) q.hp = 0; const c = g.mission.pickups.find((p) => p.id === id); if (!c) return 'no crate ' + id; g.zombies.clear(); P.pos.set(x, L.base ? L.base[f] : 0, z); await wait(300); const W = g.weapons; for (const k in W.ammo) { W.ammo[k].res = 0; W.ammo[k].mag = 0; }
  const nav = new g.flow.constructor(L); const fx = c.face || [0, 1], cf = c.f ?? 0; let best = null; for (let r = 0.7; r < 2.2 && !best; r += 0.2) for (let a = 0; a < 24; a++) { const X = c.at[0] + Math.cos(a * 0.2618) * r, Z = c.at[2] + Math.sin(a * 0.2618) * r; if (L.free ? L.free(X, Z, 0.35, cf) : true) { best = [X, Z]; break; } }
  nav.update(best[0], best[1], L.base[cf] + 0.1); const t0 = performance.now(), w = {}; let d = 0; while (performance.now() - t0 < 45000) { g.zombies.clear(); const pf = L.floorAt(P.pos.x, P.pos.y, P.pos.z); d = Math.hypot(P.pos.x - c.at[0], P.pos.z - c.at[2]); if (d < 1.5) break; nav.waypoint(P.pos.x, P.pos.z, w, pf); P.yaw = Math.atan2(-(w.x - P.pos.x), -(w.z - P.pos.z)); g.input.keys.add('KeyW'); await wait(60); }
  g.input.keys.clear(); P.yaw = Math.atan2(-(c.at[0] - P.pos.x), -(c.at[2] - P.pos.z)); P.pitch = -0.6; await wait(300); g.input.keys.add('KeyF'); for (let i = 0; i < 40 && !c.used; i++) await wait(150); g.input.keys.clear(); return `${id}: walked to ${d.toFixed(2)} m in ${((performance.now() - t0) / 1000).toFixed(1)} s, opened ${!!c.used}, ammo now ${JSON.stringify(W.ammo[W.cur])}`;
}, [ch, +step, id, x, z, f]));
await ctx.close();
