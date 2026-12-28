import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
console.log(JSON.stringify(await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startChapter('ch0', false); g.player.god = true; g.input.locked = true; g.freezeAI = true;
  const Mission = g.mission.constructor; const base = g.chapter;
  const ch = { ...base, pickups: [], npcs: { pvt: { name: 'P', variant: 'soldier', hp: 200, look: {} } }, steps: [{ obj: 'E', type: 'escort', npc: 'pvt', npcAt: [6, 12], path: [[14, 12]] }] };
  g.mission.dispose(); g.chapter = ch; g.mission = new Mission(g, ch, 0, []); g.mission.start();
  const n = g.escort; const r = [[n.pos.x, n.vel.x, n.yaw, n.scale, n.radius]];
  const zc = g._zombieCtx(); zc.escort = n; zc.zombies = g.zombies.active;
  for (let i = 0; i < 3; i++) { n.update(1 / 60, zc); r.push([n.pos.x, n.vel.x, n.yaw, n.look_, n.fear, n.distToPlayer]); }
  return r;
})));
await ctx.close();
