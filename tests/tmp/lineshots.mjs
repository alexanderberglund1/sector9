// the track worker and the burning wreck on ?map=metro, in pictures. env: GI (baked file), PROFILE, ONLY=zombie|fire
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), T0 = Date.now(), only = process.env.ONLY || '';
page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.on('console', (m) => { if (/error|zombie model|warn/i.test(m.type() + m.text()) && !/X4000|X3557|X3595|GPU stall/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 700)); });
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=metro&quality=high`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 }); console.log('loaded', (Date.now() - T0) / 1000);
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.flashOn = false;
  window.put = (x, z, o = {}) => { const q = g.spawnZombie(o.type || 'lineman', x, z, {}, -9.3); q.state = 'chase'; q.stateT = 9; q.yaw = o.yaw ?? Math.PI / 2; const an = q._animate.bind(q); if (o.hold !== false) q.update = function (dt, c) { if (this.dead) { this._updateDeath(dt, c); return; } this.pos.set(x, -9.3, z); this.vel.set(0, 0, 0); an(dt, o.v || 0, c); this.mesh.rotation.y = this.yaw; this.mesh.position.copy(this.pos); }; return q; };
  window.see = (x, y, z, yaw, pitch, gun) => { const P = g.player; P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; window.__hold = [yaw, pitch]; g.weapons.inspect = gun ? null : { x: 0, y: -5, z: 0 }; };
});
const shot = async (n, w = 1200) => { await page.waitForTimeout(w); await page.evaluate(() => { [window.__game.player.yaw, window.__game.player.pitch] = window.__hold; }); await page.waitForTimeout(100); await page.screenshot({ path: `test-shots/line_${n}.png` }); };
if (only !== 'fire') {
  await page.evaluate(() => { window.Z = [put(17, 26, { v: 1.2 }), put(12.5, 25.2, { v: 1.2 }), put(10, 27, { v: 1.2 })]; see(24, -9.3, 26.2, Math.PI / 2, 0.0, true); }); await shot('tunnel', 2200);
  await page.evaluate(() => { const g = window.__game, f = g.flashlight ?? null; see(18.35, -9.3, 26.25, Math.PI / 2 - 0.1, 0.07); }); await shot('face');
  await page.evaluate(() => { see(20.6, -9.3, 26.4, Math.PI / 2, -0.08); }); await shot('body');
  await page.evaluate(() => { see(14.4, -9.3, 27.0, Math.PI / 2 + Math.PI, -0.05); }); await shot('back');
  console.log(JSON.stringify(await page.evaluate(() => { const g = window.__game; return { lamp: Z.map((z) => [z.lamp.level, z.lamp.pos.toArray().map((v) => +v.toFixed(2)), z.lamp.dir.toArray().map((v) => +v.toFixed(2)), z.assets.lods === z.assets.alt?.[1]]), beams: g.world.capBeams.slots.map((s) => [s.f.intensity, !!s.f.slot, s.k]), fps: g.fps }; })));
}
if (only !== 'zombie') {
  await page.evaluate(() => { window.__game.zombies.clear(); see(43, 0, 13.5, 0.68, 0.0, true); }); await shot('fireE', 2500);
  await page.evaluate(() => see(41.6, 0, 9.4, 1.15, -0.02)); await shot('fireNear', 900);
  await page.evaluate(() => see(20, 0, 5.4, -1.62, 0.08, true)); await shot('street', 900);
  await page.evaluate(() => see(16.5, -4.65, 10.5, -1.57, 0.35, true)); await shot('pit', 900);
}
console.log('done', (Date.now() - T0) / 1000); await ctx.close();
