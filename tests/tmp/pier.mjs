// Pier 9 in one load: pictures of any views plus checks. env: VIEWS json [[name,x,z,yaw,pitch,y?]] (y default: ground there + 0), CHECK=1, GI=file, XQ, PROFILE, Q, HORDE='x,z,n'
import { chromium } from 'playwright';
const MAP = process.env.MAP || 'pier9', t0 = Date.now(), lap = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', s);
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile2', { headless: true, viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || /level\]|THREE/.test(m.text())) errs.push(m.text().slice(0, 400)); });
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));
await page.goto(`http://127.0.0.1:5173/?map=${MAP}&quality=${process.env.Q || 'high'}${process.env.XQ || ''}`);
// stops at once when the page throws while it loads
const fail = new Promise((_, no) => { page.on('console', (m) => { if (m.type() === 'error' && /Error:/.test(m.text())) no(new Error('boot error: ' + m.text().slice(0, 900))); }); page.once('pageerror', (e) => no(new Error('page: ' + e.message + '\n' + (e.stack || '').split('\n').slice(1, 5).join('\n')))); });
try { await Promise.race([page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: +(process.env.LOAD || 90000), polling: 250 }), fail]); } catch (e) { console.log(String(e.message).slice(0, 700), errs.slice(0, 4).join('\n')); await ctx.close(); process.exit(1); }
fail.catch(() => {}); lap('loaded');
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; document.querySelectorAll('#hud, .hud').forEach((e) => (e.style.opacity = 0)); });
if (process.env.CHECK) console.log(JSON.stringify(await page.evaluate(() => {
  const g = window.__game, L = g.level, out = {}; const FF = g.flow.constructor, s = L.map.playerStart;
  let t = performance.now(); g.flow.goal = [-1, -1, -1]; g.flow.maskVer = -1; g.flow.update(57, 27, 0); out.navMs = +(performance.now() - t).toFixed(1);
  t = performance.now(); g.flow.update(60, 52, 0); out.solveMs = +(performance.now() - t).toFixed(1);
  out.badSpawns = L.map.spawns.filter(([x, z]) => !L.walkable(Math.floor(x), Math.floor(z)) || !isFinite(g.flow.distAt(x, z)));
  const walk = new FF(L); walk.update(s[0], s[2], s[1]); const P = { gate: [57, 30], rampTop: [75, 42], rowB: [63, 46], avenue: [63, 56], switchroom: [14, 53], workshop: [134, 47], control: [78, 69], office: [120, 78], pierhead: [101, 129], molehead: [18, 130], siding: [30, 33], rowC: [48, 60], rowD: [64, 69] };
  out.onFoot = Object.fromEntries(Object.entries(P).map(([k, [x, z]]) => [k, +walk.distAt(x, z).toFixed(0)]));   // no climbing: what the player and survivors can walk
  return out;
})));
if (process.env.JS) console.log(JSON.stringify(await page.evaluate(process.env.JS)));
for (const [n, x, z, yaw, pitch, y] of JSON.parse(process.env.VIEWS || '[]')) {
  await page.evaluate(([x, y, z, yaw, pitch, fl, free]) => { const g = window.__game, P = g.player; P.pos.set(x, y ?? g.level.floorH(x, z), z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; g.flashOn = fl; }, [x, y, z, yaw, pitch, !!+(process.env.FLASH || 0)]);
  await page.waitForTimeout(+(process.env.WAIT || 900)); await page.screenshot({ path: `test-shots/p9_${n}.png` });
}
lap('done'); console.log(errs.length ? [...new Set(errs)].slice(0, 6).join('\n') : 'no errors'); await ctx.close();
