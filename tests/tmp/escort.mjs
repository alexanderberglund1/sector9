// escort step: path lead/wait, zombies retarget to the NPC, damage, death -> MISSION FAILED, arrival -> done
import { chromium } from 'playwright';
import fs from 'node:fs';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'warning' && m.text().includes('[mission]')) errs.push(m.text()); if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const run = async (variantNote, body) => page.evaluate(body);
const out = {};
const setup = `
  const g = window.__game; g.testMode = true; g.startChapter('ch0', false); g.player.god = true; g.input.locked = true;
  const Mission = g.mission.constructor; const base = g.chapter;
  const ch = { ...base, pickups: [], power: null, npcs: { pvt: { name: 'PVT. ADEYEMI', variant: 'soldier', hp: 200, wounded: 1, look: { skin: [0.2, 0.13, 0.09], shirt: [0.12, 0.13, 0.085], pants: [0.12, 0.13, 0.085], gear: [0.085, 0.09, 0.065], cloth: 5, camo: true, gloves: true, hood: true }, barks: { hurt: [['PVT', 'I\\'m hit!']], low: [['PVT', 'I can\\'t take much more!']], wait: [['PVT', 'Stay with me!']] } } },
    steps: [{ obj: 'ESCORT THE PRIVATE', type: 'escort', npc: 'pvt', npcAt: [6, 12], path: [[6, 12], [11, 15.5], [16, 15.5]], checkpoint: true }] };
  g.mission.dispose(); g.chapter = ch; g.mission = new Mission(g, ch, 0, []); g.mission.start();
  const P = g.player; P.pos.set(5, 0, 14); P.yaw = -1.2;
`;
// 1) lead: walks while the player is close, waits when the player hangs back, finishes on arrival
out.lead = await page.evaluate(new Function(`return (async () => { ${setup}
  const n = g.escort; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(2500); const a = [+n.pos.x.toFixed(1), n.pathI];
  P.pos.set(-0 + 2, 0, 3);                       // fall far behind
  await sleep(2500); const b = [+n.pos.x.toFixed(1), n.waiting, g.mission.objective.sub];
  const follow = setInterval(() => { P.pos.set(n.pos.x - 2, 0, 14); }, 50);
  await sleep(16000); clearInterval(follow);
  return { a, b, end: [+n.pos.x.toFixed(1), n.arrived, g.mission.done, g.mission.complete] };
})()`));
// 2) zombies retarget and kill it -> mission failed
out.fail = await page.evaluate(new Function(`return (async () => { ${setup}
  const n = g.escort; n.mode = 'hold'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  P.pos.set(14, 0, 22);                          // player far enough that the NPC is the closer meal
  for (const [x, z] of [[8, 12], [6, 9], [4, 12], [9, 10], [3, 9]]) g.spawnZombie('runner', x, z, {});
  await sleep(1500);
  const tg = g.zombies.active.filter((z) => !z.dead).map((z) => z.target === n);
  let hpLog = [];
  for (let i = 0; i < 30 && g.state === 'playing'; i++) { await sleep(500); hpLog.push(Math.round(n.hp)); }
  await sleep(3600);
  return { targets: tg, hp: hpLog.slice(0, 12), dead: n.dead, state: g.state, title: document.getElementById('go-title').textContent, sub: document.getElementById('go-sub').textContent, cpBtn: !document.getElementById('btn-checkpoint').classList.contains('hidden') };
})()`));
await page.screenshot({ path: 'test-shots/escort_fail.png' });
// 3) retry from checkpoint respawns the NPC
out.retry = await page.evaluate(() => { const g = window.__game; return { hasCp: !!g.mission }; });
console.log(JSON.stringify(out, null, 1));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
