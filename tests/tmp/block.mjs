import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
for (const type of ['none', 'walker', 'brute', 'crawler']) {
  const r = await page.evaluate(async (type) => {
    const g = window.__game; g.testMode = true; if (g.state !== 'playing') g.startRun('standard'); g.input.locked = true; g.player.god = true;
    g.waves.phase = 'prep'; g.waves.prepT = 999; g.zombies.clear();
    const P = g.player; P.pos.set(24.5, P.pos.y, 27.5); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0;
    const z = type === 'none' ? { pos: { x: 24.5, z: -99 }, radius: 0 } : g.zombies.spawn(type, 24.5, 26.6, { yaw: 0, riseDur: 0.01 });
    g.freezeAI = true;
    g.input.keys.add('KeyW'); g.input.keys.add('ShiftLeft');
    let minD = 9;
    await new Promise((r) => setTimeout(r, 300)); for (let i = 0; i < 120; i++) { await new Promise((r) => requestAnimationFrame(r)); minD = Math.min(minD, Math.hypot(P.pos.x - z.pos.x, P.pos.z - z.pos.z)); }
    g.input.keys.clear(); g.freezeAI = false;
    return { type, minD: +minD.toFixed(3), playerZ: +P.pos.z.toFixed(2), zombieZ: +z.pos.z.toFixed(2), r: z.radius };
  }, type);
  console.log(JSON.stringify(r));
}
console.log('errors', errs.length, errs[0] || '');
await ctx.close();
