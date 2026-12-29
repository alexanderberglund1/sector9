// any stacked map: per-floor ASCII plan, reachability from the player start, level warnings, spawn validity.
// env MAP (default staldric). Plan legend: # solid  . air  / ramp  D door  W window  (space) void
import { chromium } from 'playwright';
const MAP = process.env.MAP || 'staldric';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [], warns = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') warns.push(m.text()); });
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));   // env GI: reuse one baked file while a layout changes
await page.goto(`http://127.0.0.1:5173/?map=${MAP}&quality=low${process.env.XQ || ""}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const r = await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  const L = g.level, P = g.player.pos;
  g.flow.update(P.x, P.z, P.y);
  const F = g.flow, plans = [], reach = [], walk = [], lost = [];
  for (let f = 0; f < L.F; f++) {
    let rows = [], rc = 0, wc = 0;
    for (let z = 0; z < L.D; z++) {
      let row = '';
      for (let x = 0; x < L.W; x++) {
        const c = L.cell(x, z, f), zi = L.zoneOf(x, z, f), zn = zi >= 0 ? L.map.zones[zi] : null;
        row += c === 0 ? '#' : c === 2 ? 'D' : c === 3 ? 'W' : c === 4 ? ' ' : zn?.ramp ? '/' : '.';
        if (L.walkable(x, z, f) && !L.map.islands?.includes(zn?.key)) { wc++; if (isFinite(F.distAt(x + 0.5, z + 0.5, f))) rc++; else if (lost.length < 30) lost.push([x, z, f, zn?.key]); }
      }
      rows.push(row);
    }
    plans.push(rows.join('\n')); reach.push(rc); walk.push(wc);
  }
  const spawns = L.map.spawns.map(([x, z, f]) => [x, z, f, L.walkable(Math.floor(x), Math.floor(z), f), isFinite(F.distAt(x, z, f))]).filter((s) => !s[3] || !s[4]);
  return { F: L.F, plans, reach, walk, lost, badSpawns: spawns, start: [P.x, P.y, P.z] };
});
r.plans.forEach((p, f) => console.log(`---- floor ${f}\n${p}`));
console.log(JSON.stringify({ reach: r.reach, walk: r.walk, lost: r.lost, badSpawns: r.badSpawns, start: r.start }));
console.log('warnings:', warns.filter((w) => !/GPU stall|WebGL|ReadPixels/.test(w)).slice(0, 12));
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors');
await ctx.close();
