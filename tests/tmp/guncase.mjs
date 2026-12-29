// Chapter 2's gun case: how it looks and what each class gets from it. CLASS=marksman|breacher
import { chromium } from 'playwright';
const cls = process.env.CLASS || 'marksman';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.addInitScript((c) => { localStorage.setItem('sector9.classes.v1', JSON.stringify({ selected: c, xp: {}, talents: {} })); }, cls);
await page.goto('http://127.0.0.1:5173/?map=staldric'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
const at = await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch2', false); g.player.god = true; g.input.locked = true; g.freezeAI = true; g.flashOn = true;
  const p = g.mission.pickups.find((q) => q.kind === 'guncase' || q.def?.kind === 'guncase'), L = g.level, f = p.f ?? 0; let best = null;
  for (let a = 0; a < 6.28; a += 0.2) for (const r of [1.1, 1.4]) { const x = p.at.x ?? p.at[0], z = p.at.z ?? p.at[2], X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (!best && L.walkable(Math.floor(X), Math.floor(Z), f)) best = [X, Z, x, z]; }
  g.player.pos.set(best[0], L.floorH(best[0], best[1], f), best[1]); const e = g.player.pos.y + 1.62, y = p.at.y ?? p.at[1]; g.player.yaw = Math.atan2(-(best[2] - best[0]), -(best[3] - best[1])); g.player.pitch = Math.atan2(y - e, Math.hypot(best[2] - best[0], best[3] - best[1])); return { best, y, f, owned: g.weapons.owned.revolver }; });
await page.waitForTimeout(2500); console.log(JSON.stringify(at), 'prompt:', await page.textContent('#interact-prompt')); await page.screenshot({ path: `test-shots/gc_${cls}_a.png` });
await page.evaluate(() => window.__game.input.keys.add('KeyF')); await page.waitForTimeout(2200); await page.evaluate(() => window.__game.input.keys.delete('KeyF'));
console.log(await page.evaluate(() => { const W = window.__game.weapons; return JSON.stringify({ cur: W.cur, owned: Object.keys(W.owned).filter((k) => W.owned[k]), ammo: W.ammo.revolver }); })); await page.waitForTimeout(1200); await page.screenshot({ path: `test-shots/gc_${cls}_b.png` });
await ctx.close();
