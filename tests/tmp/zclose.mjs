// the sculpted walker in the game, close up: node zclose.mjs <prefix>  env: SEED, TYPE, PORT, OLD=1 (generated body), VIEWS
// lit two ways: by the room, and by the player's flashlight. bone = freeze pose time
import { chromium } from 'playwright';
const prefix = process.argv[2] || 'zc_', views = (process.env.VIEWS || 'face,face34,body,side,back,hit').split(',');
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1000, height: 800 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.on('console', (m) => { if (/error|zombie model|warn/i.test(m.type() + m.text()) && !/X4000|X3557|X3595|GPU stall/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 900)); });
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?${process.env.MAP ? 'map=' + process.env.MAP : ''}${process.env.OLD ? '&oldz' : ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(([type, seed]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.weapons.inspect = { x: 0, y: -5, z: 0 };
  g.zombies.clear(); let s = seed * 9301 + 49297; const R = Math.random; Math.random = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; const z = g.spawnZombie(type, 27, 27.5, {}); Math.random = R; window.__z = z; z.state = 'chase'; z.stateT = 9; z.headTilt = .12;
  const an = z._animate.bind(z); z.update = function (dt, c) { this.pos.set(27, 0, 27.5); this.vel.set(0, 0, 0); this.yaw = -Math.PI / 2; an(0, .0, { ...c, time: 3 }); this.mesh.rotation.y = this.yaw; };
}, [process.env.TYPE || 'walker', +(process.env.SEED || 1)]);
await page.waitForTimeout(900);
await page.evaluate(() => { const c = window.__game.camera, up = c.updateProjectionMatrix.bind(c); c.updateProjectionMatrix = () => { if (window.__fov) c.fov = window.__fov; up(); }; });
const V = { face: [0, .95, 1.66, 34], face34: [.7, .95, 1.68, 34], play: [.1, 2.2, 1.55, 78], body: [.15, 3.4, 1.35, 42], side: [1.3, 2.3, 1.4, 60], back: [3.1, 3.4, 1.35, 42], torso: [-.35, 1.7, 1.5, 50], hit: [.1, 1.25, 1.5, 38], far: [.1, 7, 1.5, 22], low: [.2, 1.7, .40, 46], lowside: [1.25, 1.9, .25, 52], lowback: [2.7, 2.4, .25, 50] };
// any extra script to run in the page first, for experiments
if (process.env.DO) await page.evaluate(process.env.DO);
for (const v of views) {
  if (v === 'hit') await page.evaluate(() => { const g = window.__game, z = window.__z, p = z.mesh.position; const T = z.mesh.position.constructor; for (const [b, y, dz, r] of [['chest', 1.33, .02, .035], ['chest', 1.2, -.05, .035], ['head', 1.72, .01, .025]]) z._addWound(new T(p.x - .1, y * z.scale, p.z + dz), b, r); });
  await page.evaluate(([a, d, y, f]) => { const g = window.__game, P = g.player, z = window.__z; const yaw = -Math.PI / 2 + a, s = z.scale; P.pos.set(27 + Math.sin(yaw) * d + (y > 1.4 ? -.12 : 0), 0, 27.5 + Math.cos(yaw) * d); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = Math.atan2(y * s - 1.62, d); g.flashOn = true; document.querySelector('canvas') && 0; window.__fov = f; window.__v = [P.yaw, P.pitch]; }, V[v]);
  await page.waitForTimeout(700); await page.evaluate(() => { const P = window.__game.player; [P.yaw, P.pitch] = window.__v; }); await page.waitForTimeout(120); await page.screenshot({ path: `test-shots/${prefix}${v}.png` });
}
console.log(await page.evaluate(() => { const g = window.__game, z = window.__z; return JSON.stringify({ tris: z.assets.lods.map((l) => l.index.count / 3), fps: Math.round(g.fps) }); }));
await ctx.close();
