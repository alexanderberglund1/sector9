// Survival map picker: switch Sector 9 -> Marrow Creek from the menu, play wave 1-2 there, check Continue keeps the map.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => { errs.push(e.message); console.log('[pageerror]', e.message); });
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) { errs.push(m.text()); console.log('[console]', m.text().slice(0, 400)); } });
const menu = () => page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' });
await menu();
await page.evaluate(() => localStorage.removeItem('sector9.run.v1'));
await page.evaluate(() => window.__game._refreshMenu());
console.log('loaded', await page.evaluate(() => window.__game.map.id));
await page.screenshot({ path: 'test-shots/survmap_menu_s9.png' });
await page.click('#btn-survival'); await page.waitForTimeout(400);
await Promise.all([page.waitForURL(/map=marrow/, { timeout: 30000 }), page.click('#map-row button[data-map=marrow]')]);
await menu();
await page.waitForFunction(() => !window.__game._switching); console.log('panel still open', await page.evaluate(() => !document.getElementById('survival-panel').classList.contains('hidden')));
console.log('after pick', await page.evaluate(() => window.__game.map.id), page.url());
await page.screenshot({ path: 'test-shots/survmap_menu_marrow.png' });
await page.evaluate(() => { window.__game.testMode = true; });
await page.click('#btn-play');
await page.waitForTimeout(500);
const st = await page.evaluate(() => { const g = window.__game, P = g.player; g.input.locked = true; P.god = true; return { state: g.state, phase: g.waves.phase, pos: [P.pos.x, P.pos.z], yaw: P.yaw, cell: g.level.cellAt ? g.level.cellAt(P.pos.x, P.pos.z) : null }; });
console.log('started', JSON.stringify(st));
await page.waitForTimeout(3000);
await page.screenshot({ path: 'test-shots/survmap_start.png' });
// run waves 1 and 2: let zombies come, then clear them, measure time-to-reach
for (let w = 1; w <= 2; w++) {
  await page.evaluate(() => { window.__game.waves.prepT = 0.1; });
  await page.waitForFunction((w) => window.__game.waves.wave === w && window.__game.waves.phase === 'combat', w, { timeout: 20000 });
  const t0 = Date.now(); let reached = false;
  while (Date.now() - t0 < 60000) {
    await page.waitForTimeout(1000);
    const r = await page.evaluate(() => { const g = window.__game, P = g.player; let near = 1e9; for (const z of g.zombies.active) if (!z.dead && !z.decor) near = Math.min(near, Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z)); return { near, alive: g.zombies.alive, q: g.waves.queue.length, fps: g.fps }; });
    if (r.near < 2.5 && !reached) { reached = true; console.log(`wave ${w}: first zombie reached player after ${((Date.now() - t0) / 1000).toFixed(0)} s, alive ${r.alive}, queue ${r.q}, fps ${r.fps?.toFixed?.(0)}`); await page.screenshot({ path: `test-shots/survmap_w${w}.png` }); }
    if (reached || Date.now() - t0 > 40000) await page.evaluate(() => { const g = window.__game; for (const z of [...g.zombies.active]) if (!z.dead && !z.decor) z.damage(9999, 'head', z.pos.clone(), z.pos.clone().set(0, 0, 1)); });
    const ph = await page.evaluate(() => window.__game.waves.phase);
    if (ph === 'prep') { console.log(`wave ${w} cleared, reached=${reached}`); break; }
  }
}
const run = await page.evaluate(() => JSON.parse(localStorage.getItem('sector9.run.v1') || 'null'));
console.log('saved run map', run?.map, 'wave', run?.wave);
// back to menu on Sector 9 and continue: should reload into Marrow
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded' });
await menu();
console.log('continue label', await page.textContent('#btn-continue'));
await page.evaluate(() => { window.__game.testMode = true; });
await page.click('#btn-continue');   // goes straight into the run, on its own map
await page.waitForFunction(() => window.__game.state === 'playing', null, { timeout: 200000 });
await page.waitForTimeout(800);
console.log('resumed', JSON.stringify(await page.evaluate(() => { const g = window.__game, P = g.player; return { map: g.map.id, wave: g.waves.wave, phase: g.waves.phase, pos: [+P.pos.x.toFixed(1), +P.pos.z.toFixed(1)] }; })));
await page.evaluate(() => localStorage.removeItem('sector9.run.v1'));
console.log(errs.length ? 'ERRORS: ' + errs.length : 'no console errors');
await ctx.close();
