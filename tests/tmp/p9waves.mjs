// Pier 9 played like Survival: starts at survivalStart, waves come in by themselves, a bot walks between places and shoots what is near. Errors, kills, stuck infected, frame times. env: SECS, PROFILE, WAVE
import { chromium } from 'playwright';
const SECS = +(process.env.SECS || 50);
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=pier9&quality=high'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 250 });
const r = await page.evaluate(async ([SECS, WAVE]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; const P = g.player, start = [+P.pos.x.toFixed(1), +P.pos.y.toFixed(1), +P.pos.z.toFixed(1)]; if (WAVE) g.waves.wave = WAVE - 1; g.waves.prepT = 1;
  const stops = [[57, 27], [64, 46.5], [60, 56], [78, 69], [70, 92], [101, 118]], t0 = performance.now(), T = () => (performance.now() - t0) / 1000; let kills = 0, seen = 0, most = 0, near = 0, slow = 0, n = 0, last = 0, lk = 0, cur = 0;
  while (T() < SECS) { await new Promise((f) => requestAnimationFrame(f)); const t = T(); n++; if (t - last > 0.0335) slow++; last = t; const i = Math.min(stops.length - 1, Math.floor(t / SECS * stops.length)); if (i !== cur || n === 1) { cur = i; const [x, z] = stops[i]; if (n > 1) P.pos.set(x, g.level.floorH(x, z), z); }
    const A = g.zombies.active.filter((q) => !q.dead && !q.decor); most = Math.max(most, A.length); if (g.waves.prepT > 2) g.waves.prepT = 1;
    if (t - lk > 0.25) { lk = t; const q = A.filter((q) => q.state !== 'climb').sort((a, b) => a.pos.distanceToSquared(P.pos) - b.pos.distanceToSquared(P.pos))[0]; if (q && q.pos.distanceTo(P.pos) < 5) { near++; g._dmg ? 0 : q.damage(q.hp + 1, 'torso', q.pos.clone(), q.pos.clone().sub(P.pos).normalize(), {}).killed && kills++; } } }
  const A = g.zombies.active.filter((q) => !q.dead && !q.decor); return { start, wave: g.waves.wave, most, kills, left: A.length, nan: A.filter((q) => !isFinite(q.pos.x + q.pos.y + q.pos.z)).length, fps: Math.round(n / T()), slow, audio: !!g.audio.buffers?.rain || g.audio.ready };
}, [SECS, +(process.env.WAVE || 5)]);
console.log(JSON.stringify(r)); await page.screenshot({ path: 'test-shots/p9_waves.png' }); console.log(errs.length ? [...new Set(errs)].slice(0, 5).join('\n') : 'no errors'); await ctx.close();
