// the track worker's rules on ?map=metro: the hard hat takes the first round to the head and the lamp breaks with it; a body
// shot leaves the lamp; a dead one's lamp goes out; only two lamps get a real beam; he finds his way to the player. env: GI, PROFILE
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));
await page.goto('http://127.0.0.1:5173/?map=metro'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
const r = await page.evaluate(async () => {
  const g = window.__game, sleep = (ms) => new Promise((q) => setTimeout(q, ms)), out = {}, F0 = -9.3, W = () => g.weapons;
  g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.zombies.clear();
  const P = g.player, V = (x, y, z) => P.pos.clone().set(x, y, z), at = (x, z, yaw) => { P.pos.set(x, F0, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; };
  at(24, 26, Math.PI / 2);
  const still = (x, z) => { const q = g.spawnZombie('lineman', x, z, {}, F0); q.state = 'chase'; q.stateT = 9; q.yaw = Math.PI / 2; q.update = function (dt, c) { if (this.dead) { this._updateDeath(dt, c); return; } this.vel.set(0, 0, 0); this._animate(dt, 0, c); this.mesh.rotation.y = this.yaw; this.mesh.position.copy(this.pos); }; return q; };
  const fire = (q, y, gun) => { const t = q.b.head.getWorldPosition(V(0, 0, 0)); const to = y === 'head' ? t.setY(t.y + 0.1) : V(q.pos.x, q.pos.y + y, q.pos.z), o = V(q.pos.x + 5, to.y, q.pos.z), hp = q.hp, m = new Map(); W()._ray(o, to.clone().sub(o).normalize(), W().defs[gun], o.clone(), false, m); return [[...m.values()][0]?.zone, Math.round(hp - q.hp), q.dead, q.hatOn, +q.lamp.broken]; };
  out.sculpted = !!g.zombies.assets.lineman.sculpted;
  const a = still(17, 26); await sleep(400); out.body = fire(a, 1.2, 'pistol'); await sleep(150); out.lampAfterBody = +a.lamp.level.toFixed(2);
  out.head1 = fire(a, 'head', 'pistol'); await sleep(250); out.lampAfterHead = +a.lamp.level.toFixed(2); out.head2 = fire(a, 'head', 'pistol');
  const b = still(14, 25.2), c = still(12, 27), d = still(10, 26); await sleep(1500);
  const sl = g.world.capBeams.slots; out.beams = sl.map((s) => [s.lamp === b.lamp ? 'b' : s.lamp === c.lamp ? 'c' : s.lamp === d.lamp ? 'd' : s.lamp === a.lamp ? 'a' : '-', Math.round(s.f.intensity)]);
  b._die('torso', V(-1, 0, 0), {}); await sleep(900); const lv = []; for (let i = 0; i < 20; i++) { lv.push(b.lamp.level > 0.4 ? 1 : 0); await sleep(60); } out.dying = lv.join(''); await sleep(2400); out.deadLamp = +b.lamp.level.toFixed(2); await sleep(600); out.beamsAfter = sl.map((s) => [s.lamp === c.lamp ? 'c' : s.lamp === d.lamp ? 'd' : '?', Math.round(s.f.intensity)]);
  // the sniper still kills through the hat; the walk to the player
  const e = still(17, 26); await sleep(300); out.sniper = fire(e, 'head', 'sniper');
  g.zombies.clear(); await sleep(700); out.beamsNone = sl.map((s) => [!!s.lamp, Math.round(s.f.intensity), s.f.off]);
  const w = g.spawnZombie('lineman', 9, 26, {}, F0); delete w.update; const d0 = w.pos.distanceTo(P.pos); await sleep(7000); out.walk = [+d0.toFixed(1), +w.pos.distanceTo(P.pos).toFixed(1)]; g.zombies.clear();
  // a wave: how many of each
  const { mix } = await import('/src/game/waves.js').catch(() => ({})); void mix; g.waves.prepT = 0; await sleep(1500); const q = {}; for (const t of [...g.waves.queue, ...g.zombies.active.map((z) => z.type)]) q[t.type || t] = (q[t.type || t] || 0) + 1; out.wave1 = q; out.fps = Math.round(g.fps);
  return out;
});
console.log(Object.entries(r).map(([k, v]) => k + ' ' + JSON.stringify(v)).join('\n')); console.log(errs.length ? errs.slice(0, 5).join('\n') : 'no errors'); await ctx.close();
