// the Drowned beside older types in the same light. env: PROFILE, MAP (pier9), TYPES, AT='x,z'
import { chromium } from 'playwright';
const E = process.env, types = (E.TYPES || 'walker,drowned,patient').split(','), [x, z] = (E.AT || '101.5,110').split(',').map(Number), ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5173/?map=${E.MAP || 'pier9'}&quality=high`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 250 }); await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(([types, x, z]) => { const g = window.__game, P = g.player; g.testMode = true; g.startRun('standard'); g.input.locked = true; P.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.flashOn = false; if (g.world.storm) g.world.storm.hold = true;
  types.forEach((t, i) => { const q = g.spawnZombie(t, x + (i - (types.length - 1) / 2) * 1.05, z, {}, 0); q.state = 'chase'; q.stateT = 9; q.groanT = 1e9; q.update = function (dt, c) { this.stateT += dt; this.yaw = Math.PI; this._animate(dt, 0, c); }; });
  P.pos.set(x, 0, z - 2.5); P.vel.set(0, 0, 0); P.yaw = Math.PI; P.pitch = -0.1; g.weapons.inspect = { x: 0, y: -5, z: 0 }; }, [types, x, z]);
await page.waitForTimeout(1800); await page.evaluate(() => { const P = window.__game.player; P.yaw = Math.PI; P.pitch = -0.1; }); await page.waitForTimeout(150); await page.screenshot({ path: 'test-shots/cmp.png' });
await page.evaluate(() => { window.__game.flashOn = true; }); await page.waitForTimeout(500); await page.screenshot({ path: 'test-shots/cmp_f.png' }); await ctx.close(); console.log('ok');
