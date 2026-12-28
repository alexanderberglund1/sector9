import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => {
  const g = window.__game; g.testMode = true;
  const { chapterById } = await import('/src/campaign/chapters.js');
  const ch = chapterById('ch0');
  g.startChapter('ch0', false);
  const L = g.level, out = [];
  // with all doors open, flow from player start: which cells are reachable
  for (const d of Object.values(g.mission.doors)) { d.openUp(); d.update(5); }
  const F = new g.flow.constructor(L); F.update(24.5, 27.5);
  const items = [...ch.steps.flatMap((s) => (s.points || []).map((p) => ({ ...p, step: s.obj }))), ...ch.pickups];
  for (const p of items) {
    let best = 99;
    for (let z = Math.floor(p.at[2]) - 3; z <= Math.floor(p.at[2]) + 3; z++) for (let x = Math.floor(p.at[0]) - 3; x <= Math.floor(p.at[0]) + 3; x++) {
      if (!L.walkable(x, z) || !isFinite(F.distAt(x + 0.5, z + 0.5))) continue;
      // closest point of the cell to the item (player can stand anywhere in a free cell, minus radius)
      const cx = Math.max(x + 0.32, Math.min(x + 0.68, p.at[0])), cz = Math.max(z + 0.32, Math.min(z + 0.68, p.at[2]));
      best = Math.min(best, Math.hypot(cx - p.at[0], cz - p.at[2]));
    }
    const zone = L.zoneData(p.at[0] - (p.face?.[0] || 0) * 0.5, p.at[2] - (p.face?.[1] || 0) * 0.5)?.key;
    out.push(`${best < 1.5 ? 'OK ' : 'BAD'} ${best.toFixed(2)}m  ${p.label}  zone=${zone}${p.zone && p.zone !== zone ? ' (expected ' + p.zone + ')' : ''}`);
  }
  // shutters: are door cells sealed initially? reopen state test done above
  return out;
});
console.log(r.join('\n'));
console.log('errors', errs.length, errs[0] || '');
await ctx.close();
