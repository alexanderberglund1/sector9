// Full chapter playthrough driven like a player: walk a grid path to each objective with real
// movement input (W + sprint, collision, doors), hold F on the objective point, fight off the
// hordes (zombies near the player are dropped every second: god mode stands in for aim).
// Screenshot with HUD at every step. env: Q (quality), CH (chapter id), PICK=1 also take pickups
import { chromium } from 'playwright';
const Q = process.env.Q || '';
// PERF=1: uncapped 1920x1080, records every frame (perfrec.js): slow frames and what happened in them, frame time per step
const PERF = !!process.env.PERF;
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: PERF ? { width: +(process.env.W || 1920), height: +(process.env.H || 1080) } : { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...(PERF ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); if (/\[mission\]/.test(m.text())) console.log(m.text()); });
const MAPQ = (process.env.CH || 'ch0') === 'ch1' ? 'map=marrow' : '';
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?` + [Q ? 'quality=' + Q : '', MAPQ].filter(Boolean).join('&'));
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
if (process.env.CLS) console.log('class', await page.evaluate(async (c) => { const pk = await import('/src/game/perks.js'); pk.progress.selected = c; window.__game.applyMods(); return pk.progress.selected + ', starts with ' + window.__game.mods.extraStart; }, process.env.CLS));
if (PERF) await page.addScriptTag({ path: new URL('./perfrec.js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') });
await page.evaluate(([ch, surv]) => {
  const g = window.__game; g.testMode = true; if (surv) { g.startRun('standard'); g.waves.wave = 3; g.waves.prepT = 0; } else g.startChapter(ch, false); g.player.god = true; g.input.locked = true; g.flashOn = true;
  const L = g.level;
  // BFS over walkable cells (8-neighbour, no corner cutting) -> list of cell centres
  window.__path = (sx, sz, tx, tz) => {
    const W = L.W, D = L.D, start = Math.floor(sz) * W + Math.floor(sx);
    let goal = -1, gd = 1e9;
    for (let r = 0; r <= 3 && goal < 0; r++) for (let z = Math.floor(tz) - r; z <= Math.floor(tz) + r; z++) for (let x = Math.floor(tx) - r; x <= Math.floor(tx) + r; x++) {
      if (!L.walkable(x, z)) continue; const d = Math.hypot(x + 0.5 - tx, z + 0.5 - tz); if (d < gd) { gd = d; goal = z * W + x; }
    }
    if (goal < 0) return null;
    const prev = new Int32Array(W * D).fill(-2); prev[start] = -1; const q = [start];
    for (let h = 0; h < q.length; h++) {
      const c = q[h]; if (c === goal) break; const x = c % W, z = (c / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, nz = z + dz; if (!L.walkable(nx, nz)) continue;
        if (dx && dz && (!L.walkable(x + dx, z) || !L.walkable(x, z + dz))) continue;
        const n = nz * W + nx; if (prev[n] !== -2) continue; prev[n] = c; q.push(n);
      }
    }
    if (prev[goal] === -2) return null;
    const out = []; for (let c = goal; c !== -1; c = prev[c]) out.push([c % W + 0.5, ((c / W) | 0) + 0.5]);
    return out.reverse();
  };
  // simulated combat: drop live zombies within 9 m with line of sight (counts as player kills)
  window.__fight = () => {
    const P = g.player.pos; let n = 0;
    for (const z of g.zombies.active) {
      if (z.dead || z.decor) continue;
      const d = Math.hypot(z.pos.x - P.x, z.pos.z - P.z);
      if (d < 9 && L.los(P.x, P.z, z.pos.x, z.pos.z, 1.5)) { const dir = z.pos.clone().sub(P).setY(0).normalize(); z.damage(z.hp + 5, 'head', z.pos.clone().setY(1.5), dir, {}); n++; }
    }
    return n;
  };
}, [process.env.CH || 'ch0', !!process.env.SURV]);
const sleep = (ms) => page.waitForTimeout(ms);
// FROM=step POS=x,z: restart the mission at a later step (as a checkpoint resume would)
if (process.env.FROM) {
  await sleep(1500);
  await page.evaluate(([from, pos]) => {
    const g = window.__game, C = g.mission.constructor;
    g.mission.dispose(); g.zombies.clear();
    if (pos) g.player.pos.set(pos[0], 0, pos[1]);
    g.mission = new C(g, g.chapter, from, []); g.mission.start();
  }, [+process.env.FROM, process.env.POS ? process.env.POS.split(',').map(Number) : null]);
}
const log = [];
// walk to a world point; returns true when within r
async function walkTo(tx, tz, r = 1.2, maxS = 60) {
  let path = null;
  for (let k = 0; k < 8 && !path; k++) {   // a shutter may still be rolling up
    path = await page.evaluate(([tx, tz]) => { const P = window.__game.player.pos; return window.__path(P.x, P.z, tx, tz); }, [tx, tz]);
    if (!path) await sleep(1000);
  }
  if (!path) return 'nopath';
  let i = 0; const t0 = Date.now(); let last = null, stuckT = Date.now();
  while (Date.now() - t0 < maxS * 1000) {
    const st = await page.evaluate(([path, i, tx, tz, r]) => {
      const g = window.__game, P = g.player, I = g.input;
      if (g.state !== 'playing') { I.keys.delete('KeyW'); return { state: g.state }; }
      const dT = Math.hypot(P.pos.x - tx, P.pos.z - tz);
      if (dT < r) { I.keys.delete('KeyW'); I.keys.delete('ShiftLeft'); return { done: true, i }; }
      // advance along the path; aim at the next node (or the target on the last stretch)
      while (i < path.length - 1 && Math.hypot(P.pos.x - path[i][0], P.pos.z - path[i][1]) < 0.6) i++;
      const [nx, nz] = i >= path.length - 1 ? [tx, tz] : path[i];
      P.yaw = Math.atan2(-(nx - P.pos.x), -(nz - P.pos.z)); P.pitch = -0.05;
      I.keys.add('KeyW'); I.keys.add('ShiftLeft');
      return { i, x: P.pos.x, z: P.pos.z };
    }, [path, i, tx, tz, r]);
    if (st.state) return 'state:' + st.state;
    if (st.done) return true;
    i = st.i;
    if (last && Math.hypot(st.x - last[0], st.z - last[1]) > 0.3) { stuckT = Date.now(); last = [st.x, st.z]; } else if (!last) last = [st.x, st.z];
    if (Date.now() - stuckT > 4000) { await page.evaluate(() => { const I = window.__game.input; I.keys.delete('KeyW'); }); return `stuck at ${st.x.toFixed(1)},${st.z.toFixed(1)}`; }
    await page.evaluate(() => window.__fight());
    await sleep(120);
  }
  await page.evaluate(() => window.__game.input.keys.delete('KeyW'));
  return 'timeout';
}
async function holdF(maxS = 8) {
  await page.evaluate(() => window.__game.input.keys.add('KeyF'));
  const t0 = Date.now(); let used = false;
  while (Date.now() - t0 < maxS * 1000) { await sleep(150); await page.evaluate(() => window.__fight()); const u = await page.evaluate(() => !window.__game.mission.usable); if (u) { used = true; break; } }
  await page.evaluate(() => window.__game.input.keys.delete('KeyF'));
  return used;
}
// SURV=<seconds>: the same bot in Survival (from wave 4) on this chapter's map, for comparison
if (process.env.SURV) {
  const t0 = Date.now(), spots = await page.evaluate(() => window.__game.level.map.spawns.map((s) => [s[0], s[1]]));
  for (let k = 0; Date.now() - t0 < process.env.SURV * 1000; k++) { const s = spots[(k * 5) % spots.length]; await walkTo(s[0], s[1], 1.5, 20); await page.evaluate(() => { const w = window.__game.waves; if (w.phase === 'prep') w.prepT = 0; }); }
  console.log(await page.evaluate(() => window.__perfReport())); await ctx.close(); process.exit(0);
}
const stepInfo = () => page.evaluate(() => { const g = window.__game, M = g.mission; if (!M || !M.step) return { done: M?.done, state: g.state }; const wp = M.waypoint; return { i: M.i, obj: M.step.obj, type: M.step.type, wp: wp && [wp.x, wp.z], label: M.waypointLabel, state: g.state, hp: g.player.hp, cp: !!g.campaignCheckpoint }; });
const shot = async (name) => { if (PERF) return; await page.screenshot({ path: `test-shots/pt_${Q || 'def'}_${name}.png` }); };

let guard = 0, lastI = -1;
while (guard++ < 60) {
  const s = await stepInfo();
  if (s.state !== 'playing') { log.push({ end: s.state }); break; }
  if (s.done || s.obj === undefined) { await sleep(500); continue; }
  if (s.i !== lastI) { await sleep(700); await shot(`${String(s.i).padStart(2, '0')}_start`); lastI = s.i; }
  const t0 = Date.now(); let res = null;
  if (s.type === 'reach' || s.type === 'interact') {
    // interact: walk to each unused point in turn (the waypoint locks onto the nearest one)
    const tgt = await page.evaluate(() => { const M = window.__game.mission, s = M.step; if (s.type === 'reach') return s.at ? [s.at[0], s.at[1], (s.r || 2) * 0.6] : null; const p = M._nearestPoint(Infinity); return p ? [p.at[0], p.at[2], 1.2] : null; });
    if (!tgt && s.type === 'interact') { await sleep(500); continue; }
    if (!tgt) {   // reach a zone: walk to its centre
      const c = await page.evaluate(() => { const g = window.__game, s = g.mission.step, z = g.level.map.zones.find((q) => q.key === s.zone); return [(z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2]; });
      res = await walkTo(c[0], c[1], 3);
    } else {
      res = await walkTo(tgt[0], tgt[1], tgt[2]);
      if (s.type === 'interact' && res === true) { await shot(`${String(s.i).padStart(2, '0')}_at`); res = (await holdF()) ? 'used' : 'notused'; }
    }
  } else if (s.type === 'survive' || s.type === 'hold') {
    const t = Date.now(); while (Date.now() - t < 100000) { const ss = await stepInfo(); if (ss.i !== s.i || ss.state !== 'playing') break; await page.evaluate(() => window.__fight()); await sleep(500); }
    res = 'survived';
  } else if (s.type === 'kill') {
    // walk toward the target and drop it when in range
    const t = Date.now();
    while (Date.now() - t < 60000) {
      const ss = await stepInfo(); if (ss.i !== s.i || ss.state !== 'playing') break;
      if (ss.wp) await walkTo(ss.wp[0], ss.wp[1], 7, 6);
      await shot(`${String(s.i).padStart(2, '0')}_target`);
      await page.evaluate(() => { const M = window.__game.mission; for (const z of M.targets) if (!z.dead) { const P = window.__game.player.pos; z.damage(z.hp + 5, 'head', z.pos.clone().setY(1.6), z.pos.clone().sub(P).setY(0).normalize(), {}); } window.__fight(); });
      await sleep(800);
    }
    res = 'killed';
  } else if (s.type === 'escort') {
    // walk toward the goal in short legs, waiting whenever the survivor falls behind
    const to = await page.evaluate(() => window.__game.mission.step.to);
    const t = Date.now(); res = 'timeout';
    while (Date.now() - t < 150000) {
      const ss = await stepInfo(); if (ss.i !== s.i || ss.state !== 'playing') { res = true; break; }
      const nd = await page.evaluate(() => { const M = window.__game.mission, n = M.npcs[M.step.npc], P = window.__game.player.pos; return Math.hypot(n.pos.x - P.x, n.pos.z - P.z); });
      if (nd > 4.5) { await page.evaluate(() => window.__fight()); await sleep(400); continue; }
      const r = await walkTo(to[0], to[1], 1.5, 1.2);
      if (r !== 'timeout' && r !== true) { res = r; break; }
      if (r === true) { await page.evaluate(() => window.__fight()); await sleep(500); }
    }
  } else if (s.type === 'shoot') {
    // back off to ~13 m, aim at the target, fire for real
    const tg = await page.evaluate(() => window.__game.mission.step.target.at);
    const back = await page.evaluate((tg) => { const P = window.__game.player.pos, dx = P.x - tg[0], dz = P.z - tg[2], d = Math.hypot(dx, dz) || 1; return [tg[0] + dx / d * 13, tg[2] + dz / d * 13]; }, tg);
    await walkTo(back[0], back[1], 1.5, 20);
    await page.evaluate(() => window.__fight());
    await page.evaluate((tg) => { const g = window.__game, P = g.player, e = g.camera.position; P.yaw = Math.atan2(-(tg[0] - e.x), -(tg[2] - e.z)); P.pitch = Math.atan2(tg[1] - e.y, Math.hypot(tg[0] - e.x, tg[2] - e.z)); }, tg);
    await sleep(300); await shot(`${String(s.i).padStart(2, '0')}_aim`);
    const t = Date.now(); res = 'missed';
    while (Date.now() - t < 6000) {
      await page.evaluate(() => { const m = window.__game.input.mouse; m.left = true; m.leftPressed = true; });
      await sleep(120);
      await page.evaluate(() => { const m = window.__game.input.mouse; m.left = false; });
      await sleep(200);
      const ss = await stepInfo(); if (ss.i !== s.i) { res = 'shot'; break; }
    }
    for (const k of [300, 900, 2000]) { await sleep(k); await shot(`${String(s.i).padStart(2, '0')}_blast${k}`); }
  } else { await sleep(1000); res = 'waited'; }
  const after = await stepInfo();
  log.push({ i: s.i, obj: s.obj, type: s.type, res, secs: +((Date.now() - t0) / 1000).toFixed(1), hp: after.hp });
  console.log(JSON.stringify(log[log.length - 1]));
  if (res !== true && res !== 'used' && res !== 'survived' && res !== 'killed' && res !== 'waited' && res !== 'shot') { await shot(`${String(s.i).padStart(2, '0')}_FAIL`); break; }
  await sleep(400);
}
await sleep(4000);
const end = await page.evaluate(() => ({ state: window.__game.state, title: document.getElementById('go-title')?.textContent, sub: document.getElementById('go-sub')?.textContent, stats: window.__game.stats }));
console.log('END', JSON.stringify(end));
await shot('zz_end');
if (PERF) console.log(await page.evaluate(() => window.__perfReport()));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
