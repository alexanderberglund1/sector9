// Outdoor map look test. usage: node tests/tmp/town.mjs '[{"name":"x","at":[x,z],"yaw":0,"pitch":0,"flash":0,"wait":1500}]' [prefix]
// env: MAP (default marrow), Q quality, HUD=1 keep hud
import { chromium } from 'playwright';
const shots = JSON.parse(process.argv[2] || '[]');
const prefix = process.argv[3] || 'town_';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => { errs.push(e.message); console.log('[pageerror]', e.message); });
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) { errs.push(m.text()); console.log('[console]', m.text().slice(0, 600)); } if (/\[mission\]|\[gi\]|warn/i.test(m.text()) && m.type() !== 'error') console.log('[log]', m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'marrow'}` + (process.env.Q ? '&quality=' + process.env.Q : '') + (process.env.GI ? '&gi=' + process.env.GI : ''));
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
console.log('menu after', ((Date.now() - t0) / 1000).toFixed(1), 's');
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; });
// PREVIEW=1: design-review lighting (bright moon + unshadowed fills) so geometry reads without GI
if (process.env.PREVIEW) await page.evaluate(() => { const w = window.__game.world; w.moon.intensity *= 5; for (const [x, y, z, k] of [[1, 0.6, 0.4, 0.9], [-0.6, 0.5, 1, 0.7], [0.2, -0.3, -1, 0.25]]) { const f = w.moon.clone(); f.castShadow = false; f.intensity = k * 1.2; f.color.setRGB(0.8, 0.85, 1); f.position.set(x * 100, y * 100, z * 100); f.target.position.set(0, 0, 0); w.scene.add(f); } });
// TUNE='{"moon":1.4,"maxE":1.9}': try lighting values at runtime (GI stays as baked)
if (process.env.TUNE) await page.evaluate((t) => { const w = window.__game.world, p = window.__game.pipeline.params; if (t.moon) w.moon.intensity *= t.moon; if (t.maxE) p.maxE = t.maxE; if (t.key) p.key = t.key; }, JSON.parse(process.env.TUNE));
if (!process.env.HUD) await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.waitForTimeout(1500);
for (const s of shots) {
  await page.evaluate((s) => {
    const g = window.__game, P = g.player;
    P.pos.set(s.at[0], s.y || 0, s.at[1]); P.vel.set(0, 0, 0); P.yaw = s.yaw || 0; P.pitch = s.pitch || 0;
    g.flashOn = !!s.flash;
    if (s.zombie) for (const z of s.zombie) g.spawnZombie(z[0], z[1], z[2], {});
  }, s);
  await page.waitForTimeout(s.wait || 2000);
  await page.evaluate((s) => { const P = window.__game.player; P.yaw = s.yaw || 0; P.pitch = s.pitch || 0; }, s);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `test-shots/${prefix}${s.name}.png` });
  const info = await page.evaluate(() => { const g = window.__game; const pl = g.pipeline, b = new Float32Array(4); pl.renderer.readRenderTargetPixels(pl.lumRT[pl.frame & 1], 0, 0, 1, 1, b); const p = pl.params; return { fps: +(g.fps || 0).toFixed?.(1), calls: pl.renderer.info.render.calls, tris: pl.renderer.info.render.triangles, lum: +b[0].toPrecision(3), expo: +Math.min(p.maxE, Math.max(p.minE, p.key / b[0])).toFixed(3) }; });
  console.log('shot', s.name, JSON.stringify(info));
}
console.log(errs.length ? 'ERRORS: ' + errs.length : 'no console errors');
await ctx.close();
