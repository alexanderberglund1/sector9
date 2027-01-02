// Chapter 4 played from start to finish at Pier 9, with real movement input (a flow field of its own
// leads up and down the stairs). Zombies near the player are dropped (god mode stands in for aim). Screenshot per step.
// FIGHT=1: no god mode, fighter.js aims and shoots, looks for crates, retries from the checkpoint when it dies. DIFF=hardened
// env: FROM=step POS=x,z,f  UNTIL=step  Q  GI=<bake file>  PERF=1 (1920x1080 uncapped, perfrec.js)  CLASS=marksman  RIDE=1 (many pictures of the flight)
import { chromium } from 'playwright';
const E = process.env, PERF = !!E.PERF, Q = E.Q || '';
const ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: PERF ? { width: 1920, height: 1080 } : { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...(PERF ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' ')));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); if (/\[mission\]/.test(m.text())) console.log(m.text()); });
{ const t0 = Date.now(); page.on('framenavigated', (f) => console.log('NAV', ((Date.now() - t0) / 1000).toFixed(1), f.url())); page.on('crash', () => console.log('PAGE CRASH')); page.on('console', (m) => { if (/CONTEXT|context|map switch|map .*built/i.test(m.text())) console.log('!!', ((Date.now() - t0) / 1000).toFixed(1), m.text().slice(0, 200)); }); await page.addInitScript(() => { addEventListener('webglcontextlost', () => console.log('CONTEXT LOST'), true); addEventListener('beforeunload', () => { const g = window.__game, m = g?.mission; console.log('CONTEXT: LEAVING', g?.state, m?.i, 'hp', g?.player?.hp, new Error().stack); }); for (const k of ['error', 'unhandledrejection']) addEventListener(k, (e) => console.log('CONTEXT', k, e.message || e.reason?.stack)); }); }
if (E.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: E.GI, contentType: 'application/json' }));
if (E.CLASS) await page.addInitScript((c) => localStorage.setItem('sector9.classes.v1', JSON.stringify({ selected: c, xp: {}, talents: {} })), E.CLASS);
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/?map=pier9' + (Q ? '&quality=' + Q : ''));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
if (PERF) await page.addScriptTag({ path: new URL('./perfrec.js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') });
await page.evaluate(([from, pos]) => {
  const g = window.__game, L = g.level; g.testMode = true; g.startChapter('ch4', false); g.player.god = true; g.input.locked = true; g.flashOn = true; window.__nav = new g.flow.constructor(L);
  window.__fight = () => { const P = g.player.pos; for (const z of g.zombies.active) { if (z.dead || z.decor || z.state === 'lie' || Math.abs(z.pos.y - P.y) > 4) continue; const d = Math.hypot(z.pos.x - P.x, z.pos.z - P.z); if (d < 9 && L.los3(P.x, P.y + 1.5, P.z, z.pos.x, z.pos.y + 1.4, z.pos.z)) z.damage(z.hp + 5, 'head', z.pos.clone().setY(z.pos.y + 1.5), z.pos.clone().sub(P).setY(0).normalize(), {}); } };
  if (from) { const C = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); if (pos) g.player.pos.set(pos[0], L.floorH(pos[0], pos[1], pos[2] ?? 0), pos[1]); g.mission = new C(g, g.chapter, from, []); g.mission.start(); }
}, [+(E.FROM || 0), E.POS ? E.POS.split(',').map(Number) : null]);
if (E.DIFF === 'hardened') await page.evaluate(() => { const g = window.__game; g._cpDiff = 'hardened'; g.campaignDiff = { label: 'HARDENED', hpMul: 1.25, dmgMul: 1.3, speedMul: 1.05 }; g.saveCheckpoint(g.mission.i); });
const FIGHT = !!E.FIGHT; let deaths = 0;
if (FIGHT) { await page.evaluate((e) => { const g = window.__game; g.player.god = false; window.__fight = () => {}; window.__botErr = e; }, +(E.ERR || 0.022)); await page.addScriptTag({ path: new URL('./fighter.js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') }); }
const bot = (o) => FIGHT ? page.evaluate((o) => { Object.assign(window.__bot, o); }, o) : null;
const ammoLine = () => page.evaluate(() => { const g = window.__game, W = g.weapons, b = window.__bot; return { hp: Math.round(g.player.hp), ar: Math.round(g.player.armor), min: Math.round(b.stats.minHp), hurt: Math.round(b.stats.hurt), kills: g.stats?.kills, ammo: Object.keys(W.ammo).filter((k) => W.owned[k]).map((k) => k + ' ' + W.ammo[k].mag + '/' + W.ammo[k].res).join(', '), nade: W.grenadesN }; });
const sleep = (ms) => page.waitForTimeout(ms), shot = async (n) => { if (!PERF) await page.screenshot({ path: `test-shots/${E.TAG || "c4"}_${n}.png` }); };
const info = () => page.evaluate(() => { const g = window.__game, M = g.mission, s = M?.step; if (!s) return { done: M?.done, state: g.state }; const n = M.npc; return { i: M.i, obj: s.obj, type: s.type, state: g.state, hp: Math.round(g.player.hp), npc: n && [n.pos.x, n.pos.y, n.pos.z, Math.round(n.hp)].map((v) => +v.toFixed(1)) }; });
async function walkTo(tx, tz, f, r = 1.2, maxS = 90, stop = null) {
  await page.evaluate(([x, z, f]) => { const L = window.__game.level; window.__nav.update(x, z, L.base[f] + 0.1); }, [tx, tz, f]);
  const t0 = Date.now(); let last = null, stuckT = Date.now(), sideT = 0, renav = Date.now();
  const halt = () => page.evaluate(() => { if (window.__bot) window.__bot.goal = null; const I = window.__game.input; I.keys.delete('KeyW'); I.keys.delete('ShiftLeft'); });
  while (Date.now() - t0 < maxS * 1000) {
    if (Date.now() - renav > 4000) { renav = Date.now(); await page.evaluate(([x, z, f]) => { const L = window.__game.level; window.__nav.update(x, z, L.base[f] + 0.1); }, [tx, tz, f]); }   // doors open meanwhile
    const st = await page.evaluate(([tx, tz, f, r, side, stop]) => {
      const g = window.__game, P = g.player, I = g.input, L = g.level; if (g.state !== 'playing') return { state: g.state }; if (stop !== null && g.mission.i !== stop) return { done: true };
      const pf = L.floorAt(P.pos.x, P.pos.y, P.pos.z); if (pf === f && Math.hypot(P.pos.x - tx, P.pos.z - tz) < r) return { done: true };
      const w = {}; window.__nav.waypoint(P.pos.x, P.pos.z, w, pf); let nx = w.x, nz = w.z; if (pf === f && L.walkLine(P.pos.x, P.pos.z, tx, tz, f)) { nx = tx; nz = tz; }
      if (window.__bot) { const s = Math.sin(side), c = Math.cos(side), dx = nx - P.pos.x, dz = nz - P.pos.z; window.__bot.goal = { x: P.pos.x + dx * c + dz * s, z: P.pos.z + dz * c - dx * s, run: true }; return { x: P.pos.x, y: P.pos.y, z: P.pos.z, pf, busy: window.__bot.near < 9, d: window.__nav.distAt(P.pos.x, P.pos.z, pf) }; }
      P.yaw = Math.atan2(-(nx - P.pos.x), -(nz - P.pos.z)) + side; P.pitch = -0.05; I.keys.add('KeyW'); if (P.pos.y > L.base[0] + 1 || pf > 0) I.keys.add('ShiftLeft'); window.__fight();
      return { x: P.pos.x, y: P.pos.y, z: P.pos.z, pf, d: window.__nav.distAt(P.pos.x, P.pos.z, pf) };
    }, [tx, tz, f, r, sideT > Date.now() ? 1.1 : 0, stop]);
    if (st.state || st.done) { await halt(); return st.done ? true : 'state:' + st.state; }
    if (st.busy || !last || Math.hypot(st.x - last[0], st.z - last[1], st.y - last[2]) > 0.3) { stuckT = Date.now(); last = [st.x, st.z, st.y]; }
    if (Date.now() - stuckT > 2500 && sideT < Date.now() - 1500) sideT = Date.now() + 500;
    if (Date.now() - stuckT > 9000) { await halt(); return `stuck at ${st.x.toFixed(1)},${st.y.toFixed(2)},${st.z.toFixed(1)} f${st.pf} d ${st.d}`; }
    await sleep(110);
  }
  await halt(); return 'timeout';
}
/** the nearest unopened crate, when hurt or short of ammo and it is close enough */
async function restock() {
  if (!FIGHT) return;
  const c = await page.evaluate(() => { const g = window.__game, W = g.weapons, P = g.player.pos, L = g.level, sub = P.y < -5 && P.z > 47, a = W.ammo[W.cur], f = L.floorAt(P.x, P.y, P.z); const need = (a.res < W.def.maxReserve * 0.45) || g.player.hp < 60; if (!need) return null; let b = null, bd = 45; for (const p of g.mission.pickups) if (!p.used && p.kind === 'cache' && sub === (p.id === 'c3_ride' || p.id === 'c3_tail')) { const d = Math.hypot(p.at[0] - P.x, p.at[2] - P.z) + ((p.f ?? 0) !== f ? 15 : 0); if (d < bd) { bd = d; b = p; } } if (!b) return null; let q = null, qd = 9; for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) { const X = Math.floor(b.at[0]) + x + 0.5, Z = Math.floor(b.at[2]) + z + 0.5, d = Math.hypot(X - b.at[0], Z - b.at[2]); if (d < qd && L.walkable(X - 0.5, Z - 0.5, b.f ?? 0)) { qd = d; q = [X, Z]; } } return q && [b.id, ...q, b.f ?? 0, b.at]; });
  if (!c) return; const r = await walkTo(c[1], c[2], c[3], 0.7, 40); if (r !== true) { console.log('  crate', c[0], r); return; }
  await bot({ look: c[4], use: true }); let ok = false; for (let k = 0; k < 60 && !ok; k++) { await sleep(200); ok = await page.evaluate((id) => window.__game.state !== 'playing' || !!window.__game.mission.pickups.find((p) => p.id === id)?.used, c[0]); } await bot({ look: null, use: false }); console.log('  opened', c[0], ok, JSON.stringify(await ammoLine()));
}
const pad = (i) => String(i).padStart(2, '0'), until = +(E.UNTIL || 99);
let lastI = -1, guard = 0;
const t00 = Date.now();
while (guard++ < 80) {
  const s = await info();
  if (FIGHT && (s.state === 'dead' || s.state === 'dying' || (s.state !== 'playing' && s.state !== 'won'))) {
    console.log('  DIED in step', lastI, s.state, JSON.stringify(await ammoLine())); if (++deaths > +(E.LIVES || 6)) break; await shot('dead' + deaths); await sleep(4500);
    await page.evaluate(() => { const g = window.__game; g.startChapter('ch4', true); g.input.locked = true; window.__bot.goal = window.__bot.look = window.__bot.hold = null; window.__bot.use = false; window.__bot.stats.minHp = 100; }); await sleep(1500); lastI = -1; continue;
  }
  if (s.state !== 'playing') { console.log('state', s.state); break; } if (s.obj === undefined || s.done) { await sleep(400); continue; } if (s.i > until) break;
  if (s.i !== lastI) { await sleep(800); await shot(pad(s.i) + '_start'); lastI = s.i; }
  const t0 = Date.now(); let res = '?'; if (s.type !== 'cut') { await restock(); if (FIGHT && (await info()).i !== s.i) continue; }
  if (s.type === 'reach') {
    const t = await page.evaluate(() => { const g = window.__game, L = g.level, s = g.mission.step; if (s.at) return [s.at[0], s.at[1], s.f ?? 0, s.r * 0.7]; const z = L.map.zones.find((q) => q.key === s.zone); return [(z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2, z.f ?? 0, 2]; });
    res = await walkTo(t[0], t[1], t[2], t[3], 120, s.i);
  } else if (s.type === 'interact') {
    const p = await page.evaluate(() => { const g = window.__game, M = g.mission, p = M.step?.points ? M._nearestPoint(Infinity) : null; if (!p) return null; const f = p.f ?? 0, L = g.level; let b = null, bd = 9; for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) { const X = Math.floor(p.at[0]) + x + 0.5, Z = Math.floor(p.at[2]) + z + 0.5; if (!L.walkable(X - 0.5, Z - 0.5, f) || p.at[1] - L.floorH(X, Z, f) > 2) continue; const d = Math.hypot(X - p.at[0], Z - p.at[2]) + (p.face ? -0.3 * ((X - p.at[0]) * p.face[0] + (Z - p.at[2]) * p.face[1]) : 0); if (d < bd) { bd = d; b = [X, Z]; } } return b && [...b, f, p.at, p.label]; });
    if (!p) { await sleep(400); continue; }
    res = await walkTo(p[0], p[1], p[2], 0.55, 120);
    if (res === true) {
      await page.evaluate((a) => { const g = window.__game, P = g.player, e = P.eyePos ? P.eyePos(new P.pos.constructor()) : P.pos.clone().setY(P.pos.y + 1.62); P.yaw = Math.atan2(-(a[0] - P.pos.x), -(a[2] - P.pos.z)); P.pitch = Math.atan2(a[1] - (P.pos.y + 1.62), Math.hypot(a[0] - P.pos.x, a[2] - P.pos.z)); }, p[3]);
      await sleep(200); if (p[4] === "DRIVER'S KEY" && s.i === 3) { await page.evaluate(() => window.__game.input.keys.add('KeyW')); await sleep(500); await page.evaluate(() => window.__game.input.keys.delete('KeyW')); }
      await sleep(350); const near = await page.evaluate(() => { const M = window.__game.mission; return [!!M.usable, M.usable?.label]; }); await shot(pad(s.i) + '_at_' + (p[4] || '').replace(/\W/g, ''));
      await bot({ look: p[3], use: true }); await page.evaluate(() => window.__game.input.keys.add('KeyF')); const n0 = await page.evaluate(() => window.__game.mission.used); let ok = false;
      for (let k = 0; k < (FIGHT ? 400 : 40) && !ok; k++) { await sleep(150); ok = await page.evaluate(([i, n]) => { window.__fight(); const M = window.__game.mission; return M.i !== i || M.used > n || M.complete || window.__game.state !== 'playing'; }, [s.i, n0]); }
      await bot({ look: null, use: false });
      await page.evaluate(() => window.__game.input.keys.delete('KeyF')); res = ok ? true : 'not used ' + JSON.stringify([p, near]);
    }
  } else if (s.type === 'kill') {
    res = 'timeout';
    while (Date.now() - t0 < 150000) {
      const z = await page.evaluate(() => { const g = window.__game, L = g.level, z = g.mission.targets.find((q) => !q.dead); return z && [z.pos.x, z.pos.z, L.floorAt(z.pos.x, z.pos.y, z.pos.z)]; }); if ((await info()).i !== s.i) { res = true; break; } if (!z) { await sleep(400); continue; }
      const r = await walkTo(z[0], z[1], z[2], 5, 8, s.i); if (r !== true && r !== 'timeout') { res = r; break; }
    }
  } else if (s.type === 'escort') {
    const to = await page.evaluate(() => { const s = window.__game.mission.step; return [...s.to, s.f ?? 0]; }); res = 'timeout'; let k = 0;
    while (Date.now() - t0 < 240000) {
      const q = await info(); if (q.i !== s.i || q.state !== 'playing') { res = q.state === 'playing' ? true : q.state; break; }
      const nd = await page.evaluate(() => { const g = window.__game, n = g.mission.npc, P = g.player.pos; return Math.hypot(n.pos.x - P.x, n.pos.z - P.z, (n.pos.y - P.y) * 2); });
      if (nd > 5) { await page.evaluate(() => window.__fight()); await sleep(300); if (++k % 40 === 0) console.log('  waiting for her', JSON.stringify(q), nd.toFixed(1)); continue; }
      const r = await walkTo(to[0], to[1], to[2], 1.5, 1.3, s.i); if (r !== true && r !== 'timeout') { res = r; break; } if (r === true) await sleep(400);
      if (++k % 14 === 0) await shot(pad(s.i) + '_k' + pad(k));
    }
  } else if (s.type === 'ride') {
    for (let k = 0; ; k++) { const q = await info(); if (q.i !== s.i || q.state !== 'playing' || k > 80) break; await shot(pad(s.i) + '_t' + pad(k)); await sleep(E.RIDE ? 500 : 1500); } res = true;
  } else {
    if (s.type === 'hold') { const h = await page.evaluate(() => { const s = window.__game.mission.step; return [...s.at, s.r * 0.6]; }); await bot({ hold: h }); const a = await page.evaluate(() => { const s = window.__game.mission.step; return [...s.at, s.f ?? 0, s.r * 0.5]; }); await walkTo(...a, 60, s.i); }
    for (let k = 0; ; k++) { const q = await info(); if (q.i !== s.i || q.state !== 'playing' || Date.now() - t0 > 200000) break; await page.evaluate(([k, hold]) => { window.__fight(); const g = window.__game, H = g.mission.heli; if (hold && H && H.state !== 'away') { const P = g.player, a = H.pos; P.yaw = Math.atan2(-(a.x - P.pos.x), -(a.z - P.pos.z)); P.pitch = Math.atan2(a.y + 1.5 - P.pos.y - 1.6, Math.hypot(a.x - P.pos.x, a.z - P.pos.z)); } }, [k, s.type === 'hold']); if (FIGHT && s.type === 'hold' && k % 4 === 3) { const b = await page.evaluate(() => { const g = window.__game, s = g.mission.step, P = g.player.pos; return s?.at && (Math.hypot(P.x - s.at[0], P.z - s.at[1]) > s.r || (s.y != null && Math.abs(P.y - s.y) > 1.2)) ? [...s.at, s.f ?? 0, s.r * 0.5] : null; }); if (b) { console.log('  back to the place', await walkTo(...b, 25, s.i)); } } if (k % (s.type === 'cut' ? 5 : 30) === 4) await shot(pad(s.i) + '_h' + pad(k)); await sleep(500); }
    res = true;
  }
  await bot({ hold: null }); if (FIGHT) console.log('  ', JSON.stringify(await ammoLine()));
  const q = await info(); if (FIGHT && q.state !== 'playing' && q.state !== 'won') continue; console.log(JSON.stringify({ i: s.i, obj: s.obj, res, secs: +((Date.now() - t0) / 1000).toFixed(1), hp: q.hp, npc: q.npc, mem: await page.evaluate(() => { const r = window.__game.pipeline.renderer.info; return [Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6), r.memory.geometries, r.memory.textures, window.__game.zombies.active.length]; }) }));
  if (res !== true && !FIGHT) { await shot(pad(s.i) + '_FAIL'); break; }
  await sleep(400);
}
await sleep(3000); await shot('zz_end');
if (FIGHT) console.log('deaths', deaths, JSON.stringify(await ammoLine()));
console.log('END', Math.round((Date.now() - t00) / 1000) + ' s', JSON.stringify(await page.evaluate(() => ({ state: window.__game.state, title: document.getElementById('go-title')?.textContent, taken: window.__game.mission && [...window.__game.mission.taken] }))));
if (PERF) console.log(await page.evaluate(() => window.__perfReport()));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
