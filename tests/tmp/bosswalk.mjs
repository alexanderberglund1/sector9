// the boss walks to the player from every spawn point it can use. MAP=metro AT=x,z,f
import { chromium } from 'playwright';
const MAP = process.env.MAP || 'metro', AT = (process.env.AT || '').split(',').map(Number);
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0], errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/?map=' + MAP); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
await page.evaluate((a) => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; if (a.length === 3) g.player.pos.set(a[0], g.level.floorH(a[0], a[1], a[2]), a[1]); }, AT);
const S = await page.evaluate(() => window.__game.map.spawns.filter((s) => s[1] < 47 || window.__game.map.id !== 'metro'));
const T = process.env.ONLY ? S.filter((s) => process.env.ONLY.split(';').includes(s.join(','))) : S, TYPE = process.env.TYPE || 'boss';
for (const s of T) {
  const r = await page.evaluate(async ([s, type]) => { const g = window.__game, P = g.player; g.zombies.clear(); const z = g.spawnZombie(type, s[0], s[1], {}, g.level.floorH(s[0], s[1], s[2] || 0)); z.aggro = 4; const t0 = g.time; const home = P.pos.clone(); let near = 99; const log = []; let nl = 0; while (g.time - t0 < 110) { await new Promise((q) => setTimeout(q, 250)); P.pos.copy(home); if (g.time > nl) { nl = g.time + 3; log.push(`  ${(g.time - t0).toFixed(0)}s ${z.pos.toArray().map((v) => v.toFixed(1))} state ${z.state} wall ${!!z.hitWall} stuck ${(z.stuckT || 0).toFixed(1)} atk ${z.atk} dist ${g.flow.distAt(z.pos.x, z.pos.z, g.level.floorAt(z.pos.x, z.pos.y, z.pos.z))}`); } near = Math.hypot(z.pos.x - P.pos.x, z.pos.y - P.pos.y, z.pos.z - P.pos.z); if (near < 3.2) break; } return [+(g.time - t0).toFixed(1), +near.toFixed(1), z.pos.toArray().map((v) => +v.toFixed(1)), log]; }, [s, TYPE]); if (process.env.TRACE) console.log(r[3].join('\n'));
  console.log(r[1] < 3.4 ? 'ok  ' : 'BAD ', s.join(','), JSON.stringify(r.slice(0, 3)));
}
console.log(errs.length ? errs.join('\n') : 'no errors'); await ctx.close();
