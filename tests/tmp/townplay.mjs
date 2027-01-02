// Outdoor gameplay: a crowd chases the player across sidewalks (zombies must step up on kerbs),
// kills ragdoll onto kerbs, frame time under load. env: Q
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/?map=marrow' + (process.env.Q ? '&quality=' + process.env.Q : ''));
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; g.flashOn = true; });
await page.waitForTimeout(1500);
const r = await page.evaluate(async () => {
  const g = window.__game, P = g.player; const T = P.pos.constructor;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  P.pos.set(30, 0, 78.5); P.yaw = Math.PI;                       // on the north sidewalk, facing the road
  const types = ['walker', 'walker', 'runner', 'walker', 'crawler', 'brute', 'walker', 'runner'];
  for (let i = 0; i < 24; i++) g.spawnZombie(types[i % types.length], 10 + (i % 12) * 3.5, 85 + (i % 3) * 1.6, {});
  // frame times while the crowd crosses the kerb
  const ft = []; let last = performance.now();
  const yOn = [];
  for (let i = 0; i < 240; i++) {
    await new Promise((r) => requestAnimationFrame(r));
    const n = performance.now(); ft.push(n - last); last = n;
    if (i % 20 === 0) for (const z of g.zombies.active) if (!z.dead && z.pos.z < 80 && z.pos.z > 77.2) yOn.push(+z.pos.y.toFixed(3));
  }
  ft.sort((a, b) => a - b);
  const onWalk = g.zombies.active.filter((z) => !z.dead && z.pos.z > 77.2 && z.pos.z < 80);
  // kill everyone, some on the kerb edge
  let kills = 0;
  for (const z of g.zombies.active) { if (z.dead) continue; const dir = new T().subVectors(z.pos, P.pos).setY(0).normalize(); z.damage(z.hp + 5, ['head', 'torso', 'legs'][kills % 3], z.pos.clone().setY(1.2), dir, kills % 5 === 4 ? { explosive: true, force: 2 } : {}); kills++; }
  await sleep(6000);
  const bad = []; let rags = 0, asleep = 0;
  for (const z of g.zombies.active) {
    if (!z.rag) continue; rags++; if (z.rag.asleep) asleep++;
    const p = z.rag.p;
    for (let i = 0; i < p.length / 3; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], zz = p[i * 3 + 2];
      const ground = g.level.groundAt(x, zz, 0.05, y + 0.5, 0.6);
      if (!(y > ground - 0.12 && y < 4) || !isFinite(x)) { bad.push([z.type, i, +y.toFixed(2), ground]); break; }
    }
  }
  return { median: +ft[ft.length >> 1].toFixed(2), p95: +ft[Math.floor(ft.length * 0.95)].toFixed(2), worst: +ft[ft.length - 1].toFixed(2), onWalk: onWalk.length, yOn: yOn.slice(0, 12), kills, rags, asleep, bad: bad.slice(0, 8), calls: g.pipeline.renderer.info.render.calls };
});
console.log(JSON.stringify(r));
await page.screenshot({ path: 'test-shots/town_play.png' });
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
