// uncapped frame-time benchmark over fixed views. env: MAP, Q (quality), VIEWS json [[name,x,z,yaw,pitch]], N frames, CROWD
import { chromium } from 'playwright';
const MAP = process.env.MAP || 'marrow';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1600, height: 900 },
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`http://127.0.0.1:5173/?map=${MAP}` + (process.env.Q ? '&quality=' + process.env.Q : '') + (process.env.URLQ || ''));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const DEF = { marrow: [['main_w', 30, 79, 1.57, -0.05], ['main_e', 118, 80, -1.57, -0.05], ['elm', 35, 45, 0, -0.05], ['route9', 129, 60, 3.14, -0.05], ['gas', 150, 110, 0.8, -0.05], ['gate', 129, 132, 3.14, -0.02], ['park', 8, 100, -2.3, -0.1], ['diner_in', 0, 0, 0, 0]],
  sector9: [['spawn', 0, 0, 0, 0], ['hall', 27.5, 20.5, 1.57, 0], ['lab', 50, 40, 0, 0]] };
let views = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : DEF[MAP];
const res = await page.evaluate(async ([views, N, crowd, pre]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; g.flashOn = true;
  if (pre) (new Function('g', pre))(g);
  const R = g.pipeline.renderer, gl = R.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const SM = R.shadowMap, sr = SM.render.bind(SM); let shCalls = 0, shMs = 0;
  SM.render = (...a) => { const c0 = R.info.render.calls, t = performance.now(); sr(...a); shMs += performance.now() - t; shCalls += R.info.render.calls - c0; };
  const raf = () => new Promise((r) => requestAnimationFrame(r)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = [];
  if (!views.length || views[0][1] === 0) { const s = g.map.playerStart || [g.player.pos.x, 0, g.player.pos.z]; views[0] = [views[0][0], s[0], s[2], g.player.yaw, 0]; }
  for (const [name, x, z, yaw, pitch] of views) {
    const P = g.player; P.pos.set(x, 0, z); P.yaw = yaw; P.pitch = pitch;
    for (const q of g.zombies.active) if (!q.dead) q.pos.set(1, 0, 1);
    if (crowd) for (let i = 0; i < 16; i++) g.spawnZombie(['walker', 'runner', 'brute'][i % 3], x - Math.sin(yaw) * (8 + i % 4 * 2) + (i % 5 - 2) * 1.5, z - Math.cos(yaw) * (8 + i % 4 * 2), {});
    await sleep(1200);
    for (let i = 0; i < 20; i++) await raf();
    let q = null, gpu = 0, gn = 0, calls = 0, tris = 0; shCalls = 0; shMs = 0;
    const ft = []; let last = performance.now(), cpu = 0;
    const cpuWrap = g._render.bind(g); 
    for (let i = 0; i < N; i++) {
      if (ext && !q) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
      await raf();
      if (ext && q) { gl.endQuery(ext.TIME_ELAPSED_EXT); const qq = q; q = null; setTimeout(() => { if (gl.getQueryParameter(qq, gl.QUERY_RESULT_AVAILABLE)) { gpu += gl.getQueryParameter(qq, gl.QUERY_RESULT) / 1e6; gn++; } }, 50); }
      const n = performance.now(); ft.push(n - last); last = n;
      calls += R.info.render.calls; tris += R.info.render.triangles;
    }
    await sleep(200);
    ft.sort((a, b) => a - b);
    out.push({ name, ms: +(ft.reduce((a, b) => a + b, 0) / N).toFixed(2), p95: +ft[Math.floor(N * 0.95)].toFixed(2), gpu: gn ? +(gpu / gn).toFixed(2) : null, calls: Math.round(calls / N), shadowCalls: Math.round(shCalls / N), shadowCpuMs: +(shMs / N).toFixed(2), tris: Math.round(tris / N / 1000) + 'k' });
    if (crowd) for (const q of g.zombies.active) if (!q.dead && !q.decor) q.damage(q.hp + 9, 'torso', q.pos, q.pos.clone().normalize(), {});
  }
  return { ext: !!ext, out };
}, [views, +(process.env.N || 150), !!process.env.CROWD, process.env.PRE || '']);
console.log('timer ext', res.ext);
for (const o of res.out) console.log(JSON.stringify(o));
console.log(errs.length ? errs.slice(0, 5).join('\n') : 'no errors');
await ctx.close();
