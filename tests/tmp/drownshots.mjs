// the Drowned in the game: standing close (front, side, back, face), and coming out of the sea. env: PROFILE, GI, ONLY=stand|sea
import { chromium } from 'playwright';
const E = process.env, only = E.ONLY || '', ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.on('console', (m) => { if (/error|zombie model/i.test(m.type() + m.text()) && !/X4000|X3557|X3595|GPU stall/.test(m.text())) console.log(m.text().slice(0, 300)); });
if (E.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: E.GI, contentType: 'application/json' }));
await page.goto('http://127.0.0.1:5173/?map=pier9&quality=high'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 250 }); await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(() => {
  const g = window.__game, P = g.player; g.testMode = true; g.startRun('standard'); g.input.locked = true; P.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.flashOn = false; g.world.storm.hold = true;
  window.put = (x, z, yaw) => { const q = g.spawnZombie('drowned', x, z, {}, 0); q.state = 'chase'; q.stateT = 9; q.yaw = yaw; q.groanT = 1e9; q.update = function (dt, c) { this.stateT += dt; this.yaw = yaw; this._animate(dt, 0, c); }; return q; };
  window.see = (x, y, z, yaw, pitch, gun) => { P.pos.set(x, y, z); P.vel.set(0, 0, 0); window.__hold = [yaw, pitch]; g.weapons.inspect = gun ? null : { x: 0, y: -5, z: 0 }; };
});
const shot = async (n, w = 900) => { await page.waitForTimeout(w); await page.evaluate(() => { [window.__game.player.yaw, window.__game.player.pitch] = window.__hold; }); await page.waitForTimeout(120); await page.screenshot({ path: `test-shots/dr_${n}.png` }); };
if (only !== 'sea') {
  await page.evaluate(() => { window.Z = [put(100.2, 110, Math.PI), put(101.5, 110.3, Math.PI * 0.5), put(102.8, 110, 0)]; see(101.5, 0, 106.9, Math.PI, -0.06); }); await shot('three', 1800);
  await page.evaluate(() => see(100.2, 0, 108.75, Math.PI, 0.02)); await shot('face'); await page.evaluate(() => see(100.9, 0, 108.3, Math.PI - 0.4, -0.25)); await shot('torso'); await page.evaluate(() => see(102.8, 0, 108.3, Math.PI, -0.12)); await shot('back');
}
if (only !== 'stand') {
  const back = await page.evaluate(() => { const g = window.__game, all = g.level.sea.edges().filter((q) => q.nx && !q.nz && q.z > 100 && q.z < 124 && q.x > 90), side = Math.sign(all[0].nx), e = all.filter((q) => Math.sign(q.nx) === side).sort((a, b) => a.z - b.z); window.EE = e; return [e.length, e[0], e.at(-1)]; }); console.log(JSON.stringify(back));
  for (const [n, d] of [['far', 3.2], ['near', 1.5]]) { await page.evaluate(([d]) => { const g = window.__game, i = EE.length >> 1; g.zombies.clear(); window.S = [-2, 0, 2].map((k, j) => { const q = EE[i + k]; return g.spawnZombie('drowned', q.x + q.nx * 5, q.z, { yaw: Math.atan2(-q.nx, 0), swim: { edge: q, d: d + 0.9 + j * 0.5, up: 9 } }, g.level.sea.y - 1.4); }); const q = EE[i]; see(q.x + q.nx * 0.1, 0, q.z + 2.2, 0, 0); const P = g.player, tx = q.x + q.nx * d, tz = q.z; window.__hold = [Math.atan2(-(tx - P.pos.x), -(tz - P.pos.z)), -0.62]; }, [d]); await shot('sea_' + n, 700); }
  await page.evaluate(() => { const q = EE[EE.length >> 1]; see(q.x - q.nx * 2.6, 0, q.z + 1.4, 0, 0, true); const P = window.__game.player; window.__hold = [Math.atan2(-(q.x - P.pos.x), -(q.z - P.pos.z)), -0.22]; }); for (let i = 0; i < 6; i++) await shot('climb' + i, 480);
}
await ctx.close(); console.log('done');
