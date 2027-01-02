// Campaign chapter 0 playthrough with a scripted bot (god mode): every objective type,
// checkpoints, retry, chapter completion. Screenshots in test-shots/camp_*.png
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|warning/.test(m.text())) errs.push('console: ' + m.text()); });
await page.goto('http://127.0.0.1:5173/?map=sector9');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
if (!process.env.RESUME) await page.evaluate(() => localStorage.removeItem('sector9.campaign.v1'));
await page.click('#btn-campaign');
await page.waitForTimeout(300);
await page.screenshot({ path: 'test-shots/camp_select.png' });
await page.evaluate(() => { window.__game.testMode = true; });
if (!process.env.RESUME) await page.click('.ch-card[data-id="ch0"]');
await page.click(process.env.RESUME ? '#btn-ch-resume' : '#btn-ch-start');
const G = (f, a) => page.evaluate(f, a);
await G(() => { const g = window.__game; g.input.locked = true; g.player.god = true; });
if (process.env.FROM) await G(([i, x, z]) => { const g = window.__game, K = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.player.pos.set(x, 0, z); g.mission = new K(g, g.chapter, i, []); g.mission.start(); }, process.env.FROM.split(',').map(Number));   // FROM=step,x,z
const st = () => G(() => { const g = window.__game, m = g.mission; return { step: m?.i, obj: m?.objective?.text, prog: m?.objective?.prog, alive: g.zombies.alive, state: g.state, pos: [+g.player.pos.x.toFixed(1), +g.player.pos.z.toFixed(1)], radio: document.querySelector('#radio.on .r-text')?.textContent?.slice(0, 50) || '' }; });
console.log('start', JSON.stringify(await st()));
await page.waitForTimeout(2500);
await page.screenshot({ path: 'test-shots/camp_start.png' });
// bot: walk toward the waypoint along the flow field toward a target, shooting zombies that are close
const botStep = async (ms) => G(async (ms) => {
  const g = window.__game, P = g.player, I = g.input;
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    await new Promise((r) => requestAnimationFrame(r));
    if (g.state !== 'playing' || !g.mission) break;
    const m = g.mission;
    let wp = m.waypoint;
    if (!wp && m.step?.type === 'interact' && !m.complete) { const np = m._nearestPoint(Infinity); if (np) wp = { x: np.at[0], z: np.at[2] }; }
    // shoot nearest visible zombie within 14 m
    let tz = null, bd = 14;
    for (const z of g.zombies.active) { if (z.dead || z.decor) continue; const d = z.pos.distanceTo(P.pos); if (d < bd && g.level.los(P.pos.x, P.pos.z, z.pos.x, z.pos.z, 1.2)) { bd = d; tz = z; } }
    I.keys.delete('KeyW'); I.keys.delete('KeyF'); I.mouse.left = false;
    if (tz) {
      const dx = tz.pos.x - P.pos.x, dz = tz.pos.z - P.pos.z, dy = (tz.pos.y + 1.4) - (P.pos.y + 1.6);
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      I.mouse.left = true;
      const W = g.weapons; if (W.ammo[W.cur].res < 30) W.ammo[W.cur].res = 90; if (W.ammo[W.cur].mag === 0) W.reload();
      if (tz.type === 'crawler') P.pitch = Math.atan2((tz.pos.y + 0.35) - (P.pos.y + 1.6), Math.hypot(dx, dz));
      continue;
    }
    if (m.usable) { I.keys.add('KeyF'); continue; }
    if (wp) {
      // move along the path: pick the neighbouring walkable cell that brings us closer (straight line if visible)
      let tx = wp.x, tz2 = wp.z;
      if (Math.hypot(wp.x - P.pos.x, wp.z - P.pos.z) > 1.2) {
        if (!g._botFlow || g._botFlowKey !== Math.floor(wp.x) + ',' + Math.floor(wp.z) + ',' + g.level.navVersion) {
          g._botFlow = new g.flow.constructor(g.level); g._botFlow.update(wp.x, wp.z); g._botFlowKey = Math.floor(wp.x) + ',' + Math.floor(wp.z) + ',' + g.level.navVersion;
        }
        const o = { x: 0, z: 0 };
        if (g._botFlow.waypoint(P.pos.x, P.pos.z, o)) { tx = o.x; tz2 = o.z; }
      }
      P.yaw = Math.atan2(-(tx - P.pos.x), -(tz2 - P.pos.z)); P.pitch = 0;
      I.keys.add('KeyW');
    }
  }
  I.keys.delete('KeyW'); I.keys.delete('KeyF'); I.mouse.left = false;
}, ms);
let lastStep = -1;
for (let k = 0; k < (+process.env.STEPS || 90); k++) {
  await botStep(4000);
  const s = await st();
  if (process.env.VERBOSE) console.log(k * 4, JSON.stringify(s), JSON.stringify(await G(() => { const m = window.__game.mission; const g = window.__game, P = g.player.pos; return { zs: g.zombies.active.filter((z) => !z.dead && !z.decor).map((z) => `${z.type[0]}${z.state || ''}@${z.pos.x.toFixed(1)},${z.pos.z.toFixed(1)} d${z.pos.distanceTo(P).toFixed(1)} los${+g.level.los(P.x, P.z, z.pos.x, z.pos.z, 1.2)}`).slice(0, 8), usable: m.usable?.label, wp: m.waypoint && [+m.waypoint.x.toFixed(1), +m.waypoint.z.toFixed(1)], used: m.step.points?.map((p) => +(p.prog || 0).toFixed(1)) }; })));
  if (s.step !== lastStep) { console.log(k * 4 + 's', JSON.stringify(s)); lastStep = s.step; await page.screenshot({ path: `test-shots/camp_step${s.step}.png` }); }
  if (s.state !== 'playing') { console.log('state', s.state); break; }
}
await page.waitForTimeout(3000);
const end = await G(() => ({ state: window.__game.state, title: document.getElementById('go-title').textContent, next: !document.getElementById('btn-next').classList.contains('hidden'), camp: JSON.parse(localStorage.getItem('sector9.campaign.v1')) }));
console.log('end', JSON.stringify({ ...end, camp: { done: end.camp?.done, cp: !!end.camp?.checkpoint } }));
await page.screenshot({ path: 'test-shots/camp_end.png' });
console.log('errors', errs.length, errs.slice(0, 3));
await ctx.close();
