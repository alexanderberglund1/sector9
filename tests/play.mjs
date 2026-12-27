// Gameplay smoke test: boots the game, starts a run in test mode (no pointer lock),
// moves, fires, reloads, spawns a wave, aims at zombies and takes screenshots.
// usage: node tests/play.mjs [quality] [scenario]
import { chromium } from 'playwright';
import fs from 'node:fs';

const quality = process.argv[2] || 'high';
const scenario = process.argv[3] || 'basic';
fs.mkdirSync('test-shots', { recursive: true });
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errors = [];
page.on('console', (m) => { const t = `[${m.type()}] ${m.text()}`; if (m.type() === 'error' || m.type() === 'warning') errors.push(t); if (m.type() !== 'debug') console.log(t.slice(0, 500)); });
page.on('pageerror', (e) => { errors.push(e.message); console.log('[pageerror]', e.message, e.stack?.split('\n').slice(0, 4).join(' | ')); });
await page.goto(`http://127.0.0.1:5173/?quality=${quality}`);
const t0 = Date.now();
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
console.log('menu after', (Date.now() - t0) / 1000, 's');
await page.waitForTimeout(1500);
await page.screenshot({ path: 'test-shots/p_menu.png' });

const G = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name) => { await page.screenshot({ path: `test-shots/${name}.png` }); console.log('shot', name); };
const fps = () => G(() => new Promise((res) => { let n = 0; const t = performance.now(); const f = () => { if (++n === 40) res(40000 / (performance.now() - t)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
const state = () => G(() => { const g = window.__game; return { st: g.state, wave: g.waves.wave, phase: g.waves.phase, rem: g.waves.remaining, alive: g.zombies.alive, hp: Math.round(g.player.hp), pos: g.player.pos.toArray().map((v) => +v.toFixed(2)), mag: g.weapons.ammo[g.weapons.cur].mag, res: g.weapons.ammo[g.weapons.cur].res, wstate: g.weapons.state, kills: g.stats.kills, shots: g.stats.shots, hits: g.stats.hits, cash: g.stats.cash }; });

// start run in test mode
await G(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; });
await page.waitForTimeout(1200);
await shot('p_start');
console.log('state', await state(), 'fps', (await fps()).toFixed(1));

const key = async (code, ms) => { await G((c) => window.__game.input.keys.add(c), code); await page.waitForTimeout(ms); await G((c) => window.__game.input.keys.delete(c), code); };
const press = (code) => G((c) => { window.__game.input.pressed.add(c); }, code);
const fire = async (ms) => { await G(() => { const m = window.__game.input.mouse; m.left = true; m.leftPressed = true; }); await page.waitForTimeout(ms); await G(() => { window.__game.input.mouse.left = false; }); };
const look = (yaw, pitch = 0) => G(([y, p]) => { const P = window.__game.player; P.yaw = y; P.pitch = p; }, [yaw, pitch]);

if (scenario === 'basic' || scenario === 'all') {
  // movement
  await key('KeyW', 900);
  console.log('after W', await state());
  await key('ShiftLeft', 10);
  await G(() => window.__game.input.keys.add('ShiftLeft'));
  await key('KeyW', 700);
  await G(() => window.__game.input.keys.delete('ShiftLeft'));
  console.log('after sprint', await state());
  await press('Space'); await page.waitForTimeout(250); await shot('p_jump');
  await page.waitForTimeout(700);
  // fire pistol at wall
  await look(-Math.PI / 2, 0);
  for (let i = 0; i < 4; i++) { await fire(60); await page.waitForTimeout(180); }
  await page.waitForTimeout(40);
  await shot('p_fire');
  console.log('after fire', await state());
  await press('KeyR'); await page.waitForTimeout(600); await shot('p_reload'); await page.waitForTimeout(1400);
  console.log('after reload', await state());
  // ADS
  await G(() => { window.__game.input.mouse.right = true; }); await page.waitForTimeout(500); await shot('p_ads'); await G(() => { window.__game.input.mouse.right = false; });
  // give all weapons and show each
  await G(() => { const g = window.__game; for (const k of ['smg', 'shotgun', 'rifle', 'sniper']) g.weapons.give(k); });
  for (const [i, k] of ['smg', 'shotgun', 'rifle', 'sniper'].entries()) {
    await press('Digit' + (i + 2)); await page.waitForTimeout(800);
    await shot('p_w_' + k);
    await fire(k === 'smg' || k === 'rifle' ? 400 : 60); await page.waitForTimeout(60); await shot('p_wf_' + k);
    await page.waitForTimeout(900);
  }
  await G(() => { window.__game.input.mouse.right = true; }); await page.waitForTimeout(600); await shot('p_scope'); await G(() => { window.__game.input.mouse.right = false; });
  await press('Digit4'); await page.waitForTimeout(700);
  await press('KeyR'); await page.waitForTimeout(900); await shot('p_reload_rifle'); await page.waitForTimeout(1800);
}

if (scenario === 'combat' || scenario === 'all' || scenario === 'basic') {
  await G(() => { const g = window.__game; g.player.god = true; g.waves.prepT = 0.1; });
  await page.waitForTimeout(9000);
  console.log('wave state', await state(), 'fps', (await fps()).toFixed(1));
  // aim at nearest zombie and shoot
  for (let round = 0; round < 14; round++) {
    const aimed = await G(() => {
      const g = window.__game, P = g.player;
      let best = null, bd = 1e9;
      for (const z of g.zombies.active) { if (z.dead || z.decor || z.state === 'rise') continue; const d = z.pos.distanceTo(P.pos); if (d < bd && g.level.los(P.pos.x, P.pos.z, z.pos.x, z.pos.z, 1.5)) { bd = d; best = z; } }
      if (!best) return null;
      const dx = best.pos.x - P.pos.x, dz = best.pos.z - P.pos.z, dy = best.pos.y + 1.45 * best.scale - (P.pos.y + P.eyeHeight);
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      return { type: best.type, d: +bd.toFixed(1) };
    });
    if (!aimed) { await page.waitForTimeout(1500); continue; }
    await page.waitForTimeout(80);
    if (round === 2) await shot('p_aim');
    await fire(350);
    if (round === 3) await shot('p_combat');
    await page.waitForTimeout(250);
  }
  console.log('after combat', await state());
  await shot('p_after');
  // grenade
  await press('KeyG'); await page.waitForTimeout(2900); await shot('p_nade');
  console.log('fps during wave', (await fps()).toFixed(1));
}

if (scenario === 'stress') {
  await G(() => { const g = window.__game; g.player.god = true; const P = g.player.pos; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28; g.spawnZombie(['walker', 'runner', 'crawler', 'brute', 'screamer'][i % 5], 14 + Math.cos(a) * 9, 13 + Math.sin(a) * 8, {}); } g.player.pos.set(14, 0, 13); });
  await page.waitForTimeout(4000);
  console.log('stress fps', (await fps()).toFixed(1), await state());
  await shot('p_stress');
  await page.waitForTimeout(5000);
  console.log('stress fps', (await fps()).toFixed(1), await state());
  await shot('p_stress2');
}

console.log('errors:', errors.length); for (const e of errors.slice(0, 20)) console.log('  ', e.slice(0, 300));
await ctx.close();
