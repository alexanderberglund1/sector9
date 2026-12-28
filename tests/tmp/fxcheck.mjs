// gunplay effects after the additive-blend fix: rifle and shotgun into a wall, a zombie hit, a grenade
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/?map=sector9');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 999; });
await page.waitForTimeout(1500);
const fire = async (name, n = 3) => { for (let i = 0; i < n; i++) { await page.evaluate(() => { const m = window.__game.input.mouse; m.left = true; m.leftPressed = true; }); await page.waitForTimeout(40); if (i === n - 1) await page.screenshot({ path: `test-shots/fx_${name}.png` }); await page.waitForTimeout(60); await page.evaluate(() => { window.__game.input.mouse.left = false; }); await page.waitForTimeout(90); } };
await fire('rifle', 4);
await page.waitForTimeout(400);
await page.screenshot({ path: 'test-shots/fx_rifle_after.png' });
// a zombie in front
await page.evaluate(() => { const g = window.__game, P = g.player; const f = { x: -Math.sin(P.yaw), z: -Math.cos(P.yaw) }; const z = g.zombies.spawn('walker', P.pos.x + f.x * 4, P.pos.z + f.z * 4, { yaw: P.yaw }); z.state = 'chase'; z.stateT = 9; window.__z = z; });
await page.waitForTimeout(600);
await fire('zombie', 3);
await page.evaluate(() => { const g = window.__game, P = g.player; const at = P.pos.clone(); at.x += -Math.sin(P.yaw) * 7; at.z += -Math.cos(P.yaw) * 7; g.weapons.explode(at); });
await page.waitForTimeout(120); await page.screenshot({ path: 'test-shots/fx_nade.png' });
await page.waitForTimeout(400); await page.screenshot({ path: 'test-shots/fx_nade2.png' });
console.log(errs.length ? errs.join('\n') : 'no errors');
await ctx.close();
