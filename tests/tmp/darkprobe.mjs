// Darkness survey without the flashlight: per zone, 4 views from inside toward each corner.
// prints mean luma (0-255), % near-black pixels (<14) after eye adaptation. env SAVE=prefix to keep shots
import { chromium } from 'playwright';
import fs from 'node:fs';
const only = process.argv[2] ? process.argv[2].split(',') : null;
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/${process.env.MAP ? '?map=' + process.env.MAP : ''}`);
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.weapons.inspect = { x: 0, y: -5, z: 0 }; });
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.waitForTimeout(1500);
const [PI, PN] = (process.env.PART || '0/1').split('/').map(Number);   // PART=0/3: every third zone, to run in parallel
const zones = (await page.evaluate(() => window.__game.level.map.zones.map((z) => ({ key: z.key, x0: z.x0, z0: z.z0, x1: z.x1, z1: z.z1, y: window.__game.level.base[z.f || 0] + (z.ramp ? 0 : z.lift || 0), ramp: !!z.ramp })))).filter((z, i) => i % PN === PI);
const rows = [];
for (const zn of zones) {
  if ((only && !only.includes(zn.key)) || zn.ramp) continue;
  const cx = (zn.x0 + zn.x1) / 2, cz = (zn.z0 + zn.z1) / 2;
  const views = [[zn.x0 + 1, zn.z0 + 1], [zn.x1 - 1, zn.z0 + 1], [zn.x0 + 1, zn.z1 - 1], [zn.x1 - 1, zn.z1 - 1]];
  const res = [];
  for (let vi = 0; vi < views.length; vi++) {
    const [tx, tz] = views[vi];
    // stand 40% of the way from the centre toward the corner, look at it
    await page.evaluate(([px, pz, tx, tz, py]) => {
      const g = window.__game, P = g.player; P.pos.set(px, py, pz); P.vel.set(0, 0, 0);
      P.yaw = Math.atan2(-(tx - px), -(tz - pz)); P.pitch = -0.12; g.flashOn = false;
    }, [cx + (tx - cx) * 0.4, cz + (tz - cz) * 0.4, tx, tz, zn.y]);
    await page.waitForTimeout(2600);
    const buf = await page.screenshot({ type: 'png' });
    if (process.env.SAVE) fs.writeFileSync(`test-shots/${process.env.SAVE}${zn.key}_${vi}.png`, buf);
    const st = await page.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0, dark = 0; const n = d.length / 4;
      for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; if (l < 14) dark++; }
      return [s / n, dark / n * 100];
    }, buf.toString('base64'));
    res.push(st);
  }
  const line = `${zn.key.padEnd(10)} ` + res.map(([m, d]) => `${m.toFixed(0).padStart(3)}/${d.toFixed(0).padStart(2)}%`).join('  ');
  console.log(line); rows.push(line);
}
await ctx.close();
