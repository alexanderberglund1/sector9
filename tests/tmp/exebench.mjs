// smoothness of the desktop build against a real browser window: a moving camera tour with zombies, frame by frame.
// env: ON=exe|chrome, CAP=0 (uncapped), Q (quality), MAP. Runs in a visible 1600x900 window.
import { chromium, _electron } from 'playwright';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), ON = process.env.ON || 'exe', CAP = process.env.CAP !== '0', MAP = process.env.MAP || 'staldric', Q = process.env.Q || 'high';
let page, close; const errs = [], T0 = Date.now();
if (ON === 'exe') {
  const app = await _electron.launch({ executablePath: path.join(root, 'dist-desktop/Sector 9-win32-x64/Sector 9.exe'), args: ['--windowed', `--user-data-dir=${path.resolve('exe-profile')}`, ...(CAP ? [] : ['--uncapped'])] });
  page = await app.firstWindow(); await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setFullScreen(false); w.unmaximize(); w.setContentSize(1600, 859); }); close = () => app.close();
} else {
  const ctx = await chromium.launchPersistentContext('chrome-profile', { channel: 'chrome', headless: false, viewport: null, args: ['--window-size=1616,1010', ...(CAP ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])] });
  page = ctx.pages()[0]; close = () => ctx.close();
}
page.on('pageerror', (e) => errs.push(e.message)); page.on('response', (r) => { if (r.status() === 404) console.log('404', r.url()); }); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto((ON === 'exe' ? 'game://sector9/index.html' : 'http://127.0.0.1:5173/') + `?map=${MAP}&quality=${Q}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 200 });
const load = (Date.now() - T0) / 1000;
if (process.env.SHOT) { await page.waitForTimeout(5000); await page.screenshot({ path: process.env.SHOT }); }
const r = await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  const raf = () => new Promise((r) => requestAnimationFrame(r)), out = [];
  const LEGS = g.map.id === 'staldric' ? [['bay+ER', 10, 0, 40, 20, 0, 33], ['corridor', 6, 0, 24, 50, 0, 24], ['atrium', 38, 0, 46, 50, 0, 40], ['wardA', 16, 4.65, 19.5, 33, 4.65, 19.5], ['gallery', 37, 4.65, 30, 50, 4.65, 36], ['morgue', 33, -4.65, 37, 50, -4.65, 32], ['roof', 16, 9.3, 38, 34, 9.3, 28]] : [['main', 30, 0, 79, 100, 0, 80]];
  const all = [];
  for (const [name, x0, y, z0, x1, , z1] of LEGS) {
    for (const z of g.zombies.active) if (!z.dead) z.pos.set(1, -50, 1);
    const P = g.player, a = Math.atan2(-(x1 - x0), -(z1 - z0)), ft = []; P.pos.set(x0, y, z0); P.vel.set(0, 0, 0); P.yaw = a;
    for (let i = 0; i < 16; i++) g.spawnZombie(['walker', 'runner', 'walker', 'brute'][i % 4], x0 + (x1 - x0) * (0.4 + (i % 5) * 0.12), z0 + (z1 - z0) * (0.4 + (i % 5) * 0.12) + (i % 3 - 1) * 0.8, {}, y);
    const t0 = performance.now(); let last = await raf(); 
    while (performance.now() - t0 < 5000) { const k = (performance.now() - t0) / 5000; P.pos.x = x0 + (x1 - x0) * k; P.pos.z = z0 + (z1 - z0) * k; P.yaw = a + Math.sin(k * 12.6) * 1.2; const n = await raf(); ft.push(n - last); last = n; }
    ft.shift(); all.push(...ft); const s = [...ft].sort((a, b) => a - b), q = (p) => +s[Math.floor(s.length * p)].toFixed(1);
    out.push(`${name.padEnd(9)} avg ${(1000 * ft.length / ft.reduce((a, b) => a + b, 0)).toFixed(0).padStart(4)} fps  median ${q(.5)}  p99 ${q(.99)}  worst ${s.at(-1).toFixed(1)} ms  over 25 ms: ${ft.filter((v) => v > 25).length}`);
  }
  const gl = g.pipeline.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info');
  const s = [...all].sort((a, b) => a - b);
  return { out, sum: `ALL avg ${(1000 * all.length / all.reduce((a, b) => a + b, 0)).toFixed(0)} fps, p99 ${s[Math.floor(s.length * .99)].toFixed(1)}, p99.9 ${s[Math.floor(s.length * .999)].toFixed(1)}, worst ${s.at(-1).toFixed(1)} ms, over 25 ms: ${all.filter((v) => v > 25).length}/${all.length}`, gpu: gl.getParameter(e.UNMASKED_RENDERER_WEBGL), size: [innerWidth, innerHeight, devicePixelRatio], ua: navigator.userAgent.match(/(Chrome|Electron)\/[\d.]+/g) };
});
console.log(`${ON} ${CAP ? 'vsync' : 'uncapped'}: ready in ${load.toFixed(1)} s, ${r.size}, ${r.ua}, ${r.gpu}`); r.out.forEach((l) => console.log(l)); console.log(r.sum); console.log(errs.length ? errs.slice(0, 5).join('\n') : 'no errors');
await close();
