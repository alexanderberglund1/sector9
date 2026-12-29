// Zombie close-ups: node tests/tmp/zlook.mjs prefix [types csv] [modes csv: face,body,death,back]
// SEED env picks the per-individual look.
import { chromium } from 'playwright';
const prefix = process.argv[2] || 'z_';
const types = (process.argv[3] || 'walker,runner,brute,crawler,screamer').split(',');
const modes = (process.argv[4] || 'face,body,death').split(',');
const seed = +(process.env.SEED || 1);
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|warning|GPU stall/.test(m.text())) console.log('[console]', m.text().slice(0, 600)); });
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/`);
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.weapons.inspect = { x: 0, y: -5, z: 0 }; });
if (process.env.BAY) await page.evaluate(() => { window.__bay = 1; });
await page.evaluate(async ([d, nf, fov, yo, po]) => { window.__dist = d; window.__noflash = nf; window.__yo = yo; window.__po = po; if (fov) { const m = await import('/src/core/settings.js'); m.settings.fov = fov; } }, [+(process.env.DIST || 0), !!process.env.NOFLASH, +(process.env.FOV || 0), +(process.env.YO || 0), +(process.env.PO || 0)]);
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.waitForTimeout(1500);
for (const t of types) for (const m of modes) {
  await page.evaluate(([t, m, seed]) => {
    const g = window.__game, P = g.player;
    g.zombies.clear();
    let s = seed * 9301 + 49297; const R = Math.random; Math.random = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const BAY = !!window.__bay; const zx = BAY ? 14 : 27.0, zz = BAY ? 19 : 27.5, cy = BAY ? 0 : -Math.PI / 2;
    const z = g.spawnZombie(t, zx, zz, {});
    Math.random = R;
    const yaw = (m === 'back' ? Math.PI : 0) + cy + (BAY ? 0 : 0) - (BAY ? Math.PI : 0) * 0;
    z.state = 'chase'; z.stateT = 9; z.yaw = yaw;
    const anim = z._animate.bind(z);
    if (m !== 'death') z.update = function (dt, ctx) { this.pos.set(zx, 0, zz); this.vel.set(0, 0, 0); this.yaw = yaw; this.mesh.position.copy(this.pos); this.mesh.rotation.y = yaw; anim(dt, 0, ctx); };
    else { z.update = function (dt, ctx) { if (!this.dead) this.damage(this.hp + 5, 'torso', this.pos.clone().setY(1.3), (BAY ? this.pos.clone().set(0, 0, -1) : this.pos.clone().set(1, 0, 0)), {}); this.constructor.prototype.update.call(this, dt, ctx); }; }
    window.__z = z;
    const H = (t === 'crawler' ? 0.55 : 1.66 * z.scale * z.assets.height);
    const dist = window.__dist && m !== "death" ? window.__dist * (m === "face" ? 0.5 : 1) : m === "face" ? 0.95 : m === "death" ? 2.6 : 3.1;
    if (BAY) P.pos.set(zx, 0, zz + dist); else P.pos.set(zx - dist, 0, zz); P.vel.set(0, 0, 0); P.yaw = cy;
    P.pitch = m === 'face' ? Math.atan2(H - 1.62, dist) : m === "death" ? -0.32 : Math.atan2(0.95 - 1.62, dist) * 0.5;
    g.flashOn = !window.__noflash;
    if (window.__yo) P.yaw += window.__yo; if (window.__po) P.pitch = window.__po;
    window.__pitch = P.pitch; window.__cy = P.yaw;
  }, [t, m, seed]);
  if (m === 'death' && process.env.SEQ) {
    for (const [i, ms] of [[0, 350], [1, 300], [2, 400], [3, 1500]]) { await page.waitForTimeout(ms); await page.evaluate(() => { const P = window.__game.player; P.yaw = window.__cy; P.pitch = window.__pitch; }); await page.screenshot({ path: `test-shots/${prefix}${t}_${m}_seq${i}.png` }); }
  }
  await page.waitForTimeout(m === 'death' ? (process.env.SEQ ? 100 : 2600) : 1300);
  await page.evaluate(() => { const P = window.__game.player; P.yaw = window.__cy; P.pitch = window.__pitch; });
  await page.waitForTimeout(100);
  const info = await page.evaluate(() => { const z = window.__z, P = window.__game.player; return [z.pos.x.toFixed(2), z.pos.z.toFixed(2), z.dead, z.mesh.visible, P.pos.x.toFixed(2), P.pos.z.toFixed(2)]; });
  await page.screenshot({ path: `test-shots/${prefix}${t}_${m}.png` });
  if (m === 'death' && process.env.CLOSE) {
    // close look at the settled corpse from two sides
    for (const [k, ang] of [[0, 0], [1, 1.9]]) {
      await page.evaluate((ang) => {
        const g = window.__game, P = g.player, z = window.__z; const h = z.b.hips.getWorldPosition(new (z.mesh.position.constructor)());
        const d = 1.7; P.pos.set(h.x + Math.sin(ang) * d, 0, h.z + Math.cos(ang) * d); P.vel.set(0, 0, 0);
        P.yaw = ang; P.pitch = -Math.atan2(1.5, d);
        window.__cy = P.yaw; window.__pitch = P.pitch;
      }, ang);
      await page.waitForTimeout(250);
      await page.screenshot({ path: `test-shots/${prefix}${t}_close${k}.png` });
    }
  }
  console.log(JSON.stringify(info));
  console.log('shot', t, m);
}
await ctx.close();
