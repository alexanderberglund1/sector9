// times every shader program link (blocking status query) during a cold load
import { firefox, chromium } from 'playwright';
const B = process.env.BROWSER || 'chromium';
const br = B === 'firefox' ? await firefox.launch({ headless: true }) : await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await br.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => {
  window.__pt = [];
  const P = WebGL2RenderingContext.prototype, gp = P.getProgramParameter, lk = P.linkProgram, ss = P.shaderSource, as = P.attachShader;
  const src = new WeakMap(), fr = new WeakMap(), vr = new WeakMap();
  P.shaderSource = function (sh, s) { src.set(sh, s); return ss.call(this, sh, s); };
  P.attachShader = function (pr, sh) { const s = src.get(sh) || ''; if (/gl_Position/.test(s)) vr.set(pr, s); else fr.set(pr, s); return as.call(this, pr, sh); };
  let cur = null;
  for (const m of Object.getOwnPropertyNames(P)) { const f = Object.getOwnPropertyDescriptor(P, m); if (!f || typeof f.value !== 'function' || /^(shaderSource|attachShader|getProgramParameter)$/.test(m)) continue;
    const o = f.value; P[m] = function (...a) { if (m === 'useProgram' || m === 'linkProgram' || m === 'getActiveUniform' || m === 'getUniformLocation') cur = a[0]; const t = performance.now(); const r = o.apply(this, a); const d = performance.now() - t;
      if (d > 20) { const s = (cur && fr.get(cur)) || ''; if (d > 3000) { window.__big = s; window.__bigv = vr.get(cur); } window.__pt.push([Math.round(d), m, (s.match(/#define SHADER_NAME (.*)/) || [])[1] || (s.match(/#define (USE_\w+|MAT \d+)/g) || []).slice(0, 5).join(' '), s.length]); }
      return r; }; }
  P.getProgramParameter = function (pr, p) { const t = performance.now(); const r = gp.call(this, pr, p); const d = performance.now() - t;
    if (p === this.LINK_STATUS && d > 5) { const s = fr.get(pr) || ''; const name = (s.match(/#define SHADER_NAME (.*)/) || [])[1] || (s.match(/#define (USE_\w+|MAT \d+)/g) || []).slice(0, 4).join(' '); window.__pt.push([Math.round(d), name, s.length]); }
    return r; };
});
await page.goto('http://127.0.0.1:5173/?map=' + (process.env.MAP || 'sector9'), { waitUntil: 'commit' });
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 900000, polling: 500 });
const pt = await page.evaluate(() => window.__pt);
require_fs: { const fs = await import('fs'); fs.writeFileSync('C:/Users/faide/AppData/Local/Temp/claude/s/028858481504/scratchpad/big.frag', await page.evaluate(() => window.__big || '')); fs.writeFileSync('C:/Users/faide/AppData/Local/Temp/claude/s/028858481504/scratchpad/big.vert', await page.evaluate(() => window.__bigv || '')); }
pt.sort((a, b) => b[0] - a[0]);
console.log('programs timed', pt.length, 'total ms', pt.reduce((a, b) => a + b[0], 0), 'programs', await page.evaluate(() => window.__game.pipeline.renderer?.info?.programs?.length));
for (const p of pt.slice(0, 25)) console.log(p.join('  '));
await br.close();
