// Survival on a map: waves 1-3 and the boss wave come, reach the player, can be cleared; the terminal opens. MAP=metro
import { chromium } from 'playwright';
const MAP = process.env.MAP || 'metro';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/?map=' + MAP); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; }); await page.waitForTimeout(2500); await page.screenshot({ path: 'test-shots/ms_start.png' });
const T = await page.evaluate(() => { const g = window.__game, t = g.level.terminal || g.level.shop || g.world.terminal; const P = g.player.pos; return { keys: Object.keys(g.level).filter((k) => /term|shop/i.test(k)), t: t?.pos || t?.at || null, P: P.toArray() }; }); console.log('terminal', JSON.stringify(T));
for (const w of [1, 2, 3, 10]) {
  await page.evaluate((w) => { const g = window.__game, W = g.waves; if (w === 10) W.wave = 9; W.prepT = 0.1; }, w);
  let first = null; const t0 = Date.now(), types = new Set();
  while (Date.now() - t0 < 45000) { await page.waitForTimeout(500); const s = await page.evaluate(() => { const g = window.__game, P = g.player.pos; let m = 99; for (const z of g.zombies.active) if (!z.dead && !z.decor) m = Math.min(m, Math.hypot(z.pos.x - P.x, z.pos.y - P.y, z.pos.z - P.z)); return [m, g.waves.wave, g.waves.phase, g.zombies.active.filter((z) => !z.dead && !z.decor).map((z) => z.type)]; }); s[3].forEach((t) => types.add(t)); if (first === null && s[0] < 2) first = (Date.now() - t0) / 1000; if (first !== null && Date.now() - t0 > 20000) break; }
  await page.screenshot({ path: `test-shots/ms_w${w}.png` });
  const alive = await page.evaluate(async () => { const g = window.__game; for (let k = 0; k < 120 && g.waves.phase !== 'prep' && g.state === 'playing'; k++) { for (const z of [...g.zombies.active]) if (!z.dead && !z.decor) z.damage(1e5, 'chest', z.pos.clone(), z.pos.clone().setLength(1), {}); await new Promise((r) => setTimeout(r, 400)); } return [g.waves.wave, g.waves.phase, g.state]; });
  console.log('wave', w, 'reached after', first, [...types].join(','), JSON.stringify(alive));
}
console.log(errs.length ? errs.slice(0, 6).join('\n') : 'no errors'); await ctx.close();
