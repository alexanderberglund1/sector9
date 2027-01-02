// Pier 9's light: the same views without and with harbor power, a flash of lightning, and the cost of switching. env: PROFILE, GI, VIEWS, OFF=0 (skip dark)
import { chromium } from 'playwright';
const E = process.env, ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
if (E.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: E.GI, contentType: 'application/json' }));
await page.goto('http://127.0.0.1:5173/?map=pier9&quality=high'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 250 });
console.log(JSON.stringify(await page.evaluate(async () => { const g = window.__game, L = g.world.lights, G = g.world.gi, r = {}; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; g.world.storm.hold = true; document.querySelectorAll('#hud, .hud, #hint, .banner').forEach((e) => (e.style.opacity = 0)); g.weapons.hidden = true;
  let t = performance.now(); G._pIdx = null; G.warmPower(L); r.prepMs = Math.round(performance.now() - t); t = performance.now(); for (let i = 0; i < 5; i++) G.applyPower(L); r.applyMs = +((performance.now() - t) / 5).toFixed(1); r.added = L.fixtures.filter((f) => f.added).length; return r; })));
const V = JSON.parse(E.VIEWS || '[["gate",57,16,3.14,0.03],["avenue",106,54,1.571,0.04],["pier",101,121,0,0.06],["apron",62,95,-1.0,0.08]]');
for (const m of E.OFF === '0' ? ['on'] : ['off', 'on']) {
  await page.evaluate((m) => window.__game.world.lights.setZonePower('harbor', m === 'on' ? 'normal' : 'dark', { instant: true }), m);
  for (const [n, x, z, yaw, pitch, y] of V) { await page.evaluate(([x, y, z, yaw, pitch]) => { const g = window.__game, P = g.player; P.pos.set(x, y ?? g.level.floorH(x, z), z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; }, [x, y, z, yaw, pitch]); await page.waitForTimeout(900); await page.screenshot({ path: `test-shots/p9_${m}_${n}.png` });
    if (m === 'on' && n === (E.BOLT || V[V.length - 1][0])) { await page.evaluate(([yaw]) => { const g = window.__game, s = g.world.storm; s.strike(0.8, yaw + Math.PI + 0.25, true); const u = s.update.bind(s); let t = 0; s.update = (dt, a, b) => { u(t < 0.05 ? dt : 0, a, b); t += dt; }; }, [yaw]); await page.waitForTimeout(250); await page.screenshot({ path: 'test-shots/p9_bolt.png' }); } }
}
console.log(errs.length ? [...new Set(errs)].slice(0, 5).join('\n') : 'no errors'); await ctx.close();
