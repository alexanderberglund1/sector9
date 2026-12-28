// Screenshot views in a survival run with no zombies.
// usage: node tests/tmp/look.mjs '[{"name":"x","at":[x,z],"yaw":0,"pitch":0,"crouch":0,"wait":1500,"ads":0,"flash":1}]' [prefix]
import { chromium } from 'playwright';
const shots = JSON.parse(process.argv[2] || '[]');
const prefix = process.argv[3] || '';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|warning|GPU stall/.test(m.text())) console.log('[console]', m.text().slice(0, 400)); });
await page.goto('http://127.0.0.1:5173/' + (process.env.Q ? '?quality=' + process.env.Q : ''));
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; });
if (!process.env.HUD) await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.waitForTimeout(1500);
for (const s of shots) {
  await page.evaluate((s) => {
    const g = window.__game, P = g.player;
    if (s.weapon) { if (!g.weapons.owned[s.weapon]) g.weapons.give(s.weapon); else g.weapons.switchTo(s.weapon); }
    P.pos.set(s.at[0], s.y || 0, s.at[1]); P.vel.set(0, 0, 0); P.yaw = s.yaw || 0; P.pitch = s.pitch || 0;
    g.flashOn = s.flash !== 0;
    if (s.wall) { // walk forward until the wall ahead is s.wall metres from the eye
      const T = window.__THREE || null; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      const o = g.camera.position.clone().set(P.pos.x, 1.6, P.pos.z), d = o.clone().set(fx, 0, fz);
      const h = g.level.raycast(o, d, 40); if (h) { P.pos.x += fx * (h.t - s.wall); P.pos.z += fz * (h.t - s.wall); }
    }
    if (s.crouch) P.crouching = true; else P.crouching = false;
    g.input.mouse.right = !!s.ads;
    if (s.zombie) { for (const z of s.zombie) g.spawnZombie(z[0], z[1], z[2], {}); }
  }, s);
  await page.waitForTimeout(s.wait || 2000);
  await page.evaluate((s) => { const P = window.__game.player; P.yaw = s.yaw || 0; P.pitch = s.pitch || 0; }, s);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `test-shots/${prefix}${s.name}.png` });
  console.log('shot', s.name);
}
await ctx.close();
