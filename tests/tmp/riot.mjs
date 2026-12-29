// Riot zombie look + mechanics check on Marrow. usage: node tests/tmp/riot.mjs [prefix]
import { chromium } from 'playwright';
const prefix = process.argv[2] || 'riot_';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => { errs.push(e.message); console.log('[pageerror]', e.message, e.stack?.slice(0, 600)); });
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) { errs.push(m.text()); console.log('[console]', m.text().slice(0, 600)); } });
await page.goto(`http://127.0.0.1:5173/?map=marrow&quality=${process.env.Q || 'high'}`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; });
await page.addStyleTag({ content: '#hud{display:none!important}' });
// a riot zombie under the street light on Main St, frozen in its walk so we can orbit it
const at = [97.5, 79.5];
await page.evaluate((at) => {
  const g = window.__game;
  const z = g.spawnZombie('riot', at[0], at[1], {}); z.state = 'chase'; z.stateT = 9; window.__rz = z;
  // puppet: walk cycle in place, yaw set by the test
  z.update = (dt, c) => { z.distToPlayer = 99; z.kit.update(dt, (x, zz, y) => c.level.groundAt(x, zz, 0.15, y, 0.3)); if (z.dead) z._updateDeath(dt, c); else z._animate(dt, 0.9, c); };
}, at);
const view = async (name, ang, dist, h = 1.5, pitch = -0.08, wait = 900, flash = 1) => {
  await page.evaluate(({ at, ang, dist, h, pitch, flash }) => {
    const g = window.__game, P = g.player, z = window.__rz;
    z.pos.set(at[0], 0, at[1]); z.vel.set(0, 0, 0);
    P.pos.set(at[0] + Math.sin(ang) * dist, 0, at[1] + Math.cos(ang) * dist); P.vel.set(0, 0, 0);
    P.yaw = ang; P.pitch = pitch; g.flashOn = !!flash;
    z.yaw = ang + (window.__side || 0);   // facing the camera
  }, { at, ang, dist, h, pitch, flash });
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `test-shots/${prefix}${name}.png` });
};
await view('front', 0, 2.6);
await view('close', 0, 1.5, 1.5, 0.05);
await page.evaluate(() => { window.__side = 1.3; });
await view('side', 0, 2.6);
await page.evaluate(() => { window.__side = 2.6; });
await view('back', 0, 2.6);
await page.evaluate(() => { window.__side = 0; });
// mechanics: shots at the shield from the front, then from behind
await page.evaluate(() => { const g = window.__game, z = window.__rz, P = g.player; window.__side = 0; z.yaw = 0; z.pos.set(97.5, 0, 79.5); P.pos.set(97.5, 0, 83); P.yaw = 0; });
await page.waitForTimeout(300);
const r = await page.evaluate(() => {
  const g = window.__game, z = window.__rz, P = g.player;
  const o = { x: 97.5, y: 1.15, z: 83 };
  const Z = g.zombies;
  const ray = (ox, oz, dx, dz, dy = 0) => { const ov = z.pos.clone().set(ox, 1.15, oz), dv = z.pos.clone().set(dx, dy, dz).normalize(); const h = Z.raycast(ov, dv, 20, { exclude: new Set() }); return h ? { zone: h.zone, t: +h.t.toFixed(2) } : null; };
  return { front: ray(97.5, 83, 0, -1), frontHead: ray(97.5, 83, 0, -1, 0.17), back: ray(97.5, 76, 0, 1), side: ray(101, 79.5, -1, 0), shieldHp: z.shieldHp };
});
console.log('rays', JSON.stringify(r));
// shoot the shield to pieces with the real weapon path
const broke = await page.evaluate(async () => {
  const g = window.__game, z = window.__rz, W = g.weapons;
  const o = z.pos.clone().set(97.5, 1.15, 83), dir = z.pos.clone().set(0, 0, -1);
  let n = 0;
  const RG = await import('/src/zombies/riotgear.js');
  const log = [];
  while (z.shieldUp && n < 40) { W._ray(o, dir, W.defs.rifle, o.clone(), false, new Map()); n++; { const sh = z.kit.shield; sh.updateWorldMatrix(true, false); const e = sh.matrixWorld.elements; log.push([Math.round(z.shieldHp), Math.round(z.hp), +e[12].toFixed(2), +e[13].toFixed(2), +e[14].toFixed(2), +RG.rayShield(sh, o, dir, 20).toFixed(3), (() => { const h = g.zombies.raycast(o, dir, 20, { noShield: new Set([z]) }); return h ? h.zone + ':' + h.t.toFixed(3) : '-'; })(), +sh.rotation.x.toFixed(2)]); } await new Promise((r) => setTimeout(r, 30)); }
  return { shots: n, up: z.shieldUp, hp: z.hp, alive: !z.dead, dmg: W.defs.rifle.dmg, log };
});
console.log('shield broke', JSON.stringify(broke));
await page.waitForTimeout(1500);
await view('broken', 0.3, 3.2, 1.5, -0.25, 600);
await page.evaluate(() => { const z = window.__rz; z.damage(9999, 'head', z.pos.clone(), z.pos.clone().set(0, 0, -1)); });
await page.waitForTimeout(2500);
await view('dead', 0.6, 3.4, 1.5, -0.45, 300);
console.log(errs.length ? 'ERRORS: ' + errs.length : 'no console errors');
await ctx.close();
