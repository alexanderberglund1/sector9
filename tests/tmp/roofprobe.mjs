// one page load, several lighting variants on the same roof view: mean luma (sRGB) of the lower half.
// env MAP, POS [x,y,z,yaw,pitch], SHOT=1 to keep pictures (test-shots/probe_<variant>.png)
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const MAP = process.env.MAP || 'staldric', POS = JSON.parse(process.env.POS || '[38,9.3,38,-2.2,-0.25]');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roofp-'));   // own profile: runs beside other tests
const ctx = await chromium.launchPersistentContext(dir, { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5173/?map=${MAP}&quality=high${process.env.GI ? '&gi=' + process.env.GI : ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(([x, y, z, yaw, pitch]) => { const g = window.__game, P = g.player; g.testMode = true; g.startRun('standard'); P.god = true; g.input.locked = true; g.waves.prepT = 1e9; g.flashOn = false; g.weapons.inspect = { x: 0, y: -5, z: 0 }; P.pos.set(x, y, z); P.yaw = yaw; P.pitch = pitch; }, POS);
const info = await page.evaluate(() => { const g = window.__game, w = g.world, L = g.level, gi = w.gi, P = g.player.pos, b = gi._base; const ix = Math.round((P.x - gi.origin.x) / 2), iz = Math.round((P.z - gi.origin.z) / 2), out = []; for (let iy = 0; iy < gi.ny; iy++) { const o = (ix + iy * gi.nx + iz * gi.nx * gi.ny) * 13; out.push([+(gi.origin.y + iy * 1.55).toFixed(2), ...[0, 1, 2, 12].map((k) => +b[o + k].toFixed(4))]); } return { probes: out, moon: w.moon && { I: w.moon.intensity, dir: w.sky.moonDir.toArray() } }; });
console.log(JSON.stringify(info.moon)); for (const p of info.probes) console.log(p.join('\t'));
const V = { base: '', moon0: 'w.moon.intensity=0', moon6: 'w.moon.intensity=6', noShadow: 'w.moon.intensity=6;w.moon.shadow.intensity=0', gi5: 'w.moon.shadow.intensity=1;w.moon.intensity=0.6;S.giStrength.value=5', gi0: 'S.giStrength.value=0' };
for (const [n, js] of Object.entries(V)) {
  await page.evaluate(async (js) => { const g = window.__game, w = g.world; const S = (await import('/src/render/materials.js')).SHARED; if (js) new Function('w', 'S', js)(w, S); }, js);
  await page.waitForTimeout(1200);
  const buf = await page.screenshot(); if (process.env.SHOT) fs.writeFileSync(`test-shots/probe_${n}.png`, buf);
  const l = await page.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, i.height * 0.6 | 0, i.width, i.height * 0.4 | 0).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; return s / (d.length / 4); }, buf.toString('base64'));
  console.log(n.padEnd(9), l.toFixed(1));
}
await ctx.close(); fs.rmSync(dir, { recursive: true, force: true });
