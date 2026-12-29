// finds the first moment a zombie's position or velocity stops being a number. env MAP, VIEWS json [[name,x,z,yaw,y]], TYPES
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 480, height: 270 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'metro'}&quality=low`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
const r = await page.evaluate(async ([views, types]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; const P = g.player, out = [], raf = () => new Promise((q) => requestAnimationFrame(q));
  const f3 = (v) => [v.x, v.y, v.z].map((n) => +(+n).toFixed(3)), bad = (v) => !(isFinite(v.x) && isFinite(v.y) && isFinite(v.z));
  for (const [name, x, z, yaw, y] of views) {
    P.pos.set(x, y, z); P.yaw = yaw;
    for (const q of g.zombies.active) if (!q.dead) q.damage(q.hp + 9, 'torso', q.pos, q.pos.clone().normalize(), {});
    const tr = [];
    for (let i = 0; i < 16; i++) {
      const q = g.spawnZombie(types[i % types.length], x - Math.sin(yaw) * (8 + i % 4 * 2) + (i % 5 - 2) * 1.5, z - Math.cos(yaw) * (8 + i % 4 * 2), {}, y); if (!q) continue;
      const t = { type: q.type, spawn: f3(q.pos), hist: [], first: null }; tr.push(t);
      const up = q.update.bind(q); q.update = (dt, ...a) => { const b = [f3(q.pos), f3(q.vel), q.state, +dt.toFixed(4)]; const was = bad(q.pos) || bad(q.vel); const r = up(dt, ...a); if (!t.first) { t.hist.push(b); if (t.hist.length > 3) t.hist.shift(); if (was) t.first = 'outside update'; else if (bad(q.pos) || bad(q.vel)) t.first = 'in update: pos ' + [q.pos.x, q.pos.y, q.pos.z] + ' vel ' + [q.vel.x, q.vel.y, q.vel.z]; } return r; };
    }
    const t0 = performance.now(); while (performance.now() - t0 < 7000) await raf();
    out.push({ name, bad: tr.filter((t) => t.first), n: tr.length });
  }
  return out;
}, [JSON.parse(process.env.VIEWS), (process.env.TYPES || 'walker,runner,brute').split(',')]);
for (const o of r) { console.log(o.name, o.bad.length + '/' + o.n); for (const t of o.bad.slice(0, 5)) console.log('  ', t.type, JSON.stringify(t.spawn), t.first, JSON.stringify(t.hist)); }
await ctx.close();
