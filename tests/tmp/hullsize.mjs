// outline of the helicopter model per metre of length, against its colliders
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); await page.goto('http://127.0.0.1:5173/?map=staldric'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
console.log(await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch2', false); const H = g.mission.heli, out = {};
  for (const m of H.root.children) { if (!m.isMesh || !m.geometry.index) continue; const mat = Object.entries(H.M).find(([, v]) => v === m.material)?.[0]; const p = m.geometry.attributes.position, ix = m.geometry.index;
    for (let t = 0; t < ix.count; t += 3) for (let k = 0; k < 3; k++) for (const u of [0, 0.5]) { const a = ix.getX(t + k), b = ix.getX(t + (k + 1) % 3), x = p.getX(a) * (1 - u) + p.getX(b) * u, y = p.getY(a) * (1 - u) + p.getY(b) * u, z = p.getZ(a) * (1 - u) + p.getZ(b) * u; if (y > 2.3 || y < 0) continue; const band = y < 0.45 ? 'low' : y < 1.0 ? 'mid' : 'head', key = Math.floor(z * 2) / 2; const o = out[key] ||= {}; const q = o[band] ||= [9, -9, '', '']; if (x < q[0]) { q[0] = +x.toFixed(2); q[2] = mat; } if (x > q[1]) { q[1] = +x.toFixed(2); q[3] = mat; } } }
  return Object.keys(out).map(Number).sort((a, b) => a - b).map((k) => k.toFixed(1) + '  ' + ['low', 'mid', 'head'].map((b) => b + ' ' + (out[k][b] ? out[k][b].join(' ') : '-')).join('   |  ')).join('\n'); }));
await ctx.close();
