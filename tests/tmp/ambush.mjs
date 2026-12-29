// the Patient's bed ambush on St. Aldric: node ambush.mjs <prefix>  env PROFILE
// 1 lies still while the player is far   2 wakes when close, gets off the bed onto free floor, lunges and hits
// 3 wakes on a shot nearby   4 can be shot while lying   5 a wave can be cleared with sleepers left
import { chromium } from 'playwright';
const px = process.argv[2] || 'amb_';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; let bad = 0;
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=staldric');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const check = (n, ok, info) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, info === undefined ? '' : JSON.stringify(info)); };
await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.zombies.clear();
  window.__beds = g.level.beds; window.__place = (b, d, side = 0) => { // stand d metres off the foot end, looking at the bed
    const L = g.level, P = g.player; let best = null;
    for (let a = 0; a < 64; a++) { const t = b.yaw + side + (a % 2 ? -1 : 1) * a * 0.05, x = b.x + Math.sin(t) * d, z = b.z + Math.cos(t) * d; if (L.walkable(Math.floor(x), Math.floor(z), L.floorAt(b.x, b.y + 0.1, b.z)) && L.los(x, z, b.x, b.z, 1.5, b.y, b.y)) { best = [x, z]; break; } }
    if (!best) return null; P.pos.set(best[0], b.y, best[1]); P.vel?.set?.(0, 0, 0); P.yaw = Math.atan2(-(b.x - best[0]), -(b.z - best[1])); P.pitch = -Math.atan2(1.62 - 0.85, d); return best; };
  window.__lay = (b) => { g.zombies.clear(); const z = g.spawnZombie('patient', b.x, b.z, { ambush: { bed: b, back: b.back, floorY: b.y } }, b.top); z.yaw = b.yaw; window.__z = z; return z; };
});
const shot = (n) => page.screenshot({ path: `test-shots/${px}${n}.png` });
const beds = await page.evaluate(() => window.__beds.map((b) => [b.x, b.y, b.z, +b.yaw.toFixed(2), b.back].join(' '))); console.log(beds.length, 'beds');
await page.addStyleTag({ content: '#hud{display:none!important}' });
// every bed: get off onto walkable floor, then reach the player
const res = await page.evaluate(() => window.__beds.map((b, i) => { const g = window.__game, L = g.level; const at = window.__place(b, 3.4); if (!at) return [i, 'no view']; const z = window.__lay(b); z.ambush.go = true; const c = g._zombieCtx(); c.time = 1; c.noise = 0; let t = 0; while (z.state !== 'chase' && t < 3) { z.update(1 / 60, c); t += 1 / 60; } const f = L.floorAt(b.x, b.y + .1, b.z); const ok = L.walkable(Math.floor(z.pos.x), Math.floor(z.pos.z), f) && Math.abs(z.pos.y - b.y) < .1; let hit = 0; const near = () => Math.hypot(z.pos.x - g.player.pos.x, z.pos.z - g.player.pos.z); while (near() > 1.2 && t < 9) { c.neighbors = () => []; z.update(1 / 60, c); t += 1 / 60; } return [i, ok, +t.toFixed(2), +near().toFixed(2)]; }));
check('every bed: off onto free floor and at the player', res.every((r) => r[1] === true && r[3] <= 1.25), res);
const pick = res.filter((r) => r[1] === true).map((r) => r[0]); const B = +(process.env.BED ?? pick[Math.min(5, pick.length - 1)]);
await page.evaluate((i) => { window.__place(window.__beds[i], 4.2); window.__lay(window.__beds[i]); }, B); await page.waitForTimeout(1600);
check('lies still at 4.2 m', await page.evaluate(() => window.__z.state === 'lie' && window.__game.zombies.alive === 0)); await shot('1lie');
await page.evaluate((i) => { const b = window.__beds[i]; window.__place(b, 2.0, 1.1); window.__z.ambush.r = 0; window.__game.player.pitch = -.5; }, B); await page.waitForTimeout(500); await shot('2near');
// frames of the jump, time stepped
await page.evaluate((i) => { window.__place(window.__beds[i], 2.9, .45); window.__z.ambush.r = 3.1; }, B);
await page.waitForFunction(() => window.__z.state === 'wake', null, { timeout: 4000, polling: 10 }).catch(() => check('wakes when close', false));
for (const [n, t] of [['3sit', .27], ['4off', .58], ['5lunge', .95]]) { await page.evaluate((t) => { const g = window.__game, z = window.__z; const u = z.update.__o || z.update.bind(z); window.__upd = u; const c = g._zombieCtx(); c.time = 5; c.noise = 0; c.neighbors = () => []; z.update = () => {}; z.update.__o = u; window.__zt = window.__zt || z.stateT; while (window.__zt < t) { u(1 / 60, c); window.__zt += 1 / 60; } z._place?.(); }, t); await page.waitForTimeout(120); await shot(n); }
await page.evaluate(() => { delete window.__z.update; }); await page.waitForTimeout(900);
check('up and hunting', await page.evaluate(() => window.__z.state === 'chase' && window.__game.zombies.alive === 1));
await page.evaluate((i) => { window.__place(window.__beds[i], 6.5); window.__lay(window.__beds[i]); }, B); await page.waitForTimeout(300); await page.evaluate(() => { window.__game._onShot(); }); await page.waitForTimeout(2200);
check('a shot wakes it', await page.evaluate(() => window.__z.state !== 'lie'));
const sh = await page.evaluate((i) => { const g = window.__game, b = window.__beds[i]; window.__place(b, 4.2); const z = window.__lay(b); const c = g._zombieCtx(); c.time = 1; z.update(1 / 60, c); z.mesh.updateMatrixWorld(true); const V = z.pos.constructor, out = {}; for (const n of ['head', 'chest', 'shinL']) { const p = new V().setFromMatrixPosition(z.b[n].matrixWorld), o = p.clone().add(new V(.3, 1.6, .3)), d = p.clone().sub(o).normalize(); g.zombies.frame++; const h = g.zombies.raycast(o, d, 9); out[n] = h ? h.zone : null; } z.damage(999, 'head', null, new V(0, -1, 0), {}); return out; }, B);
check('hit boxes while lying', sh.head === 'head' && sh.chest === 'torso' && sh.shinL === 'legs', sh); await page.waitForTimeout(1500); await shot('6dead');
await page.evaluate(() => { const g = window.__game; g.zombies.clear(); g.player.pos.set(10.5, 0, 48.5); g.waves.prepT = 0; }); await page.waitForTimeout(700);
check('a wave fills some beds', await page.evaluate(() => window.__game.zombies.active.filter((z) => z.state === 'lie').length >= 2));
await page.evaluate(() => { const g = window.__game; g.waves.queue.length = 0; for (const z of g.zombies.active) if (z.state !== 'lie') z.damage(9999, 'torso', null, z.pos.clone().set(1, 0, 0), {}); }); await page.waitForTimeout(700);
check('sleepers do not hold up a wave', await page.evaluate(() => window.__game.waves.phase === 'prep'));
check('no errors', !errs.length, errs.slice(0, 4)); console.log(bad ? bad + ' FAILED' : 'all passed'); await ctx.close();
