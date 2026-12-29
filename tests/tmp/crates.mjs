// supply crates near and far: pictures of a chapter's caches from a walkable spot at several distances. env CH, IDS=a,b, PORT, BASE
import { chromium } from 'playwright';
const E = process.env, CH = E.CH || 'ch2', MAP = { ch0: 'sector9', ch1: 'marrow', ch2: 'staldric', ch3: 'metro' }[CH];
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`http://127.0.0.1:${E.PORT || 5173}/${E.BASE || ''}?map=${MAP}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate((c) => { const g = window.__game; g.testMode = true; g.startChapter(c, false); g.player.god = true; g.input.locked = true; g.freezeAI = true; }, CH); await page.waitForTimeout(5500);
const ids = await page.evaluate(() => window.__game.mission.pickups.filter((p) => p.kind !== 'intel').map((p) => p.id));
for (const id of ids.filter((i) => !E.IDS || E.IDS.split(',').includes(i))) for (const want of [3, 14]) {
  const at = await page.evaluate(([id, want]) => {
    const g = window.__game, L = g.level, p = g.mission.pickups.find((q) => q.id === id), f = p.f || 0, base = L.multi ? L.base[f] : 0; let best = null, bs = -1e9;
    for (let x = Math.floor(p.at[0] - want - 2); x < p.at[0] + want + 2; x++) for (let z = Math.floor(p.at[2] - want - 2); z < p.at[2] + want + 2; z++) {
      if (!L.walkable(x, z, f)) continue; const X = x + 0.5, Z = z + 0.5, y = L.multi ? L.floorH(X, Z, f) : 0, d = Math.hypot(X - p.at[0], Z - p.at[2]); if (d > want || d < 1.8) continue;
      if (!(L.multi ? L.los3(X, y + 1.6, Z, p.at[0] + (p.face?.[0] || 0) * 0.4, p.at[1] + 0.45, p.at[2] + (p.face?.[1] || 0) * 0.4) : L.los(X, Z, p.at[0], p.at[2], 0.6))) continue;
      const front = ((X - p.at[0]) * (p.face?.[0] || 0) + (Z - p.at[2]) * (p.face?.[1] || 0)) / d, s = d + front * 2; if (s > bs) { bs = s; best = [X, y, Z, d]; } }
    if (!best) return null; const P = g.player; P.pos.set(best[0], best[1], best[2]); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-(p.at[0] - best[0]), -(p.at[2] - best[2])) + 0.12; P.pitch = Math.atan2(p.at[1] - best[1] - 1.5, best[3]) + 0.06; void base; g.flashOn = want < 5; return +best[3].toFixed(1);
  }, [id, want]);
  await page.waitForTimeout(1300); if (at) await page.screenshot({ path: `test-shots/cr_${id}_${String(want).padStart(2, '0')}.png` }); console.log(id, at);
}
console.log(errs.length ? errs.join('\n') : 'no errors'); await ctx.close();
