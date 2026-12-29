// pictures of Chapter 3's key moments. env ONLY=<name part>, Q
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) console.log(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/?map=metro' + (process.env.Q ? '&quality=' + process.env.Q : ''));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const F0 = -9.3, F1 = -4.65, P = F0 + 1.05, W = Math.PI / 2;
// name, step, [x, y, z, yaw, pitch], wait ms, code run after the step started
const V = [
  ['start', 0, [32.4, 0, 12.4, W, -0.05], 2500],
  ['office', 2, [19.0, F1, 41.6, 1.35, -0.06], 2500],
  ['desk', 2, [101.8, F0, 34.3, 0.25, -0.35], 1500],
  ['gate0', 2, [98, F0, 39.3, -W, 0], 1500],
  ['gate1', 2, [98, F0, 39.3, -W, 0], 4200, 'g.level.events.gate(true, false, g.audio)'],
  ['gate2', 2, [98, F0, 39.3, -W, 0], 9000, 'g.level.events.gate(true, false, g.audio)'],
  ['chains', 9, [38.2, P, 50.5, W, -0.35], 2600],
  ['key', 2, [25.2, F0, 33.9, 0.1, -0.45], 1500],
  ['breaker', 2, [101.8, F1, 25.0, 2.9, -0.05], 1500],
  ['crateS', 2, [107.5, F1, 23.0, -2.0, -0.3], 1500],
  ['crateP', 4, [73.5, P, 32.6, 0.55, -0.25], 1500],
  ['crateT', 9, [41.5, P, 50.4, 1.9, -0.25], 2600],
  ['crateT2', 9, [55, P, 50.5, W, -0.05], 2600],
  ['cabdesk', 3, [81.2, P, 38.4, -W, -0.1], 1500],
  ['clear', 7, [79.5, P, 50.5, W, -0.03], 3500],
  ['hollis', 8, [82.2, P, 50.6, -1.4, -0.05], 2500],
  ['valve', 9, [36.9, P, 50.6, 1.15, -0.1], 3000],
  ['climb', 9, [38.6, P, 50.5, W, -0.12], 2600, 'M.speed0=1; M._burst(M.step.points[0].burst)'],
  ['climb2', 9, [40.6, P, 50.5, W, -0.08], 5200, 'M._burst(M.step.points[0].burst)'],
  ['finale', 10, [77, P, 50.5, W, -0.04], 14000],
];
for (const [name, step, [x, y, z, yaw, pitch], wait, code] of V) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
  await page.evaluate(([step, x, y, z, yaw, pitch, code]) => {
    const g = window.__game; g.testMode = true; if (!g.mission) { g.startChapter('ch3', false); g.player.god = true; g.input.locked = true; }
    const C = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.radio.clear(); g.flashOn = true;
    g.player.pos.set(x, y, z); g.player.vel.set(0, 0, 0); g.player.yaw = yaw; g.player.pitch = pitch; g.mission = new C(g, g.chapter, step, []); g.mission.start();
    if (code) new Function('g', 'M', code)(g, g.mission);
  }, [step, x, y, z, yaw, pitch, code]);
  await page.waitForTimeout(wait); await page.screenshot({ path: `test-shots/k3_${name}.png` });
  console.log(name, JSON.stringify(await page.evaluate(() => { const g = window.__game, n = g.mission.npc; return [g.player.pos.toArray().map((v) => +v.toFixed(2)), n && [n.pos.x, n.pos.y, n.pos.z, n.hp].map((v) => +v.toFixed(2)), g.zombies.active.filter((q) => !q.dead && !q.decor).map((q) => q.type[0] + Math.round(q.pos.x)).join(' ')]; })));
}
await ctx.close();
