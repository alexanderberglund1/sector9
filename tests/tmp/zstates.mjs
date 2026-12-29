// the modelled zombie in every state: node zstates.mjs <prefix>  pictures: lods (0..3 side by side), hurt (real shots, no arm, no head), dead (ragdolls after 4 s), crowd (12 at play distance). env TYPE, OLD=1, VIEWS, PORT
import { chromium } from 'playwright';
const prefix = process.argv[2] || 'zs_', type = process.env.TYPE || 'walker', views = (process.env.VIEWS || 'lods,hurt,dead,crowd').split(',');
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile-zs', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let errs = 0;
page.on('pageerror', (e) => { errs++; console.log('[pageerror]', e.message); }); page.on('console', (m) => { if (m.type() === 'error' || /zombie model/.test(m.text())) { errs++; console.log('[' + m.type() + ']', m.text().slice(0, 700)); } });
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?${process.env.OLD ? 'oldz' : ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.weapons.inspect = { x: 0, y: -5, z: 0 }; g.flash.map = null; const c = g.camera, up = c.updateProjectionMatrix.bind(c); c.updateProjectionMatrix = () => { if (window.__fov) c.fov = window.__fov; up(); }; });
for (const v of views) {
  console.log(v, await page.evaluate(async ([v, type]) => {
    const g = window.__game, P = g.player, wait = (ms) => new Promise((r) => setTimeout(r, ms)), T = P.pos.constructor, X = 27, Z = 27.5, out = [];
    g.zombies.clear(); P.pos.set(X - (v === 'crowd' ? 4.4 : 3), 0, Z); P.vel.set(0, 0, 0); P.yaw = -Math.PI / 2; P.pitch = v === 'dead' ? -.42 : v === 'crowd' ? -.08 : -.2; window.__hold = [P.yaw, P.pitch]; window.__fov = { lods: 38, hurt: 38, dead: 48, crowd: 44 }[v];
    const spots = v === 'crowd' ? Array.from({ length: 12 }, (_, i) => [(i % 4 - 1.5) * .62 + (i >> 2) * .2, (i >> 2) * 1.1]) : [-.95, -.35, .25, .8].map((q) => [q, 0]), L = [];
    for (const [dz, dx] of spots) { const z = g.spawnZombie(type, X + dx, Z + dz, {}); z.state = 'chase'; z.stateT = 9; L.push(z); const an = z._animate.bind(z), t0 = Math.random() * 5; const up = z.update.bind(z); z.update = function (dt, c) { if (this.dead) return up(dt, c); this.pos.set(X + dx, 0, Z + dz); this.vel.set(0, 0, 0); this.yaw = -Math.PI / 2; an(dt, v === 'crowd' ? 1 : 0, { ...c, time: c.time }); this.mesh.rotation.y = this.yaw; }; }
    if (v === 'lods') L.forEach((z, i) => { Object.defineProperty(z, 'lod', { get: () => i, set() {}, configurable: true }); z.mesh.geometry = z.assets.lods[i]; const m = z.mesh, geo = z.assets.lods[i]; Object.defineProperty(m, 'geometry', { get: () => geo, set() {}, configurable: true }); out.push(geo.index.count / 3); });
    await wait(700);
    const shoot = (z, y, dz) => { const o = new T(P.pos.x, 1.6, P.pos.z), d = new T(z.pos.x, y * z.scale, z.pos.z + dz).sub(o).normalize(), h = g.zombies.raycast(o, d, 20, { corpses: true }); if (!h) { out.push('miss'); return; } z.damage(1, h.zone, h.point, d, { bone: h.bone }); out.push(h.zone); };
    if (v === 'hurt') { shoot(L[0], 1.3, .02); shoot(L[0], 1.08, .06); shoot(L[0], 1.72, .03); L[1].dismember('L'); L[1].dismember('R'); L[2].dismember('head'); shoot(L[3], 1.35, .1); shoot(L[3], .7, .1); shoot(L[3], 1.1, 0); }
    if (v === 'dead') { L.forEach((z, i) => { z.hp = 1; z.damage(500, i === 1 ? 'head' : 'torso', new T(z.pos.x - .1, 1.3, z.pos.z), new T(i % 2 ? 1 : -.6, 0, .3).normalize(), { bone: 'chest' }); }); await wait(6000); }
    await wait(500); [P.yaw, P.pitch] = window.__hold; await wait(150); return JSON.stringify(out) + ' fps ' + Math.round(g.fps);
  }, [v, type]));
  await page.screenshot({ path: `test-shots/${prefix}${v}.png` });
}
console.log('errors', errs); await ctx.close();
