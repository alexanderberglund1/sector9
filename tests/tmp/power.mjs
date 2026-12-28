// zone power states: screenshots per mode from a fixed view, luma stats, GI re-tint timing
// usage: node power.mjs zone x z yaw [modes]   (flashlight off, HUD hidden)
import { chromium } from 'playwright';
import fs from 'node:fs';
const [zone = 'generator', X = '8.5', Z = '33', YAW = '3.14', MODES = 'normal,dark,red,flicker,off'] = process.argv.slice(2);
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(([x, z, yaw, FL, PI]) => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {};
  const P = g.player; P.pos.set(x, 0, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = PI; g.flashOn = !!+FL; }, [+X, +Z, +YAW, process.env.FLASH || 0, +(process.env.PITCH || 0.05)]);
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.waitForTimeout(2500);
const luma = async (buf) => page.evaluate(async (b64) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0, r = 0, dark = 0; const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; r += d[i] - d[i + 2]; if (l < 14) dark++; }
  return `${(s / n).toFixed(0)}/${(dark / n * 100).toFixed(0)}% r-b ${(r / n).toFixed(0)}`;
}, buf.toString('base64'));
for (const mode of MODES.split(',')) {
  const t = await page.evaluate(([zone, mode]) => { const g = window.__game, L = g.world.lights; L.setZonePower(zone, mode);
    const t0 = performance.now(); g.world.gi.applyPower(L); return (performance.now() - t0).toFixed(2); }, [zone, mode]);
  await page.waitForTimeout(3200);
  const buf = await page.screenshot({ type: 'png' });
  fs.writeFileSync(`test-shots/pw_${zone}_${mode}${process.env.FLASH ? '_f' : ''}.png`, buf);
  const st = await page.evaluate(() => { const L = window.__game.world.lights; return { pool: L.pool.filter((l) => l.userData.fixture).length, vol: L.volFixtures.length }; });
  console.log(mode.padEnd(8), await luma(buf), `applyPower ${t} ms`, JSON.stringify(st));
}
// transition frames: normal -> dark -> normal
await page.evaluate((zone) => window.__game.world.lights.setZonePower(zone, 'normal', { instant: true }), zone);
await page.waitForTimeout(2500);
if (process.env.SEQ) {
  await page.evaluate((zone) => window.__game.world.lights.setZonePower(zone, 'dark'), zone);
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(70); fs.writeFileSync(`test-shots/pw_seq_down${i}.png`, await page.screenshot()); }
  await page.waitForTimeout(2500);
  await page.evaluate((zone) => window.__game.world.lights.setZonePower(zone, 'normal'), zone);
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(160); fs.writeFileSync(`test-shots/pw_seq_up${i}.png`, await page.screenshot()); }
}
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
