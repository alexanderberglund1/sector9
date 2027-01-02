// pictures from fixed places at Pier 9, hands off. env: PORT TAG; args: x,y,z,lookx,looky,lookz ...
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=pier9`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; g.weapons.root.visible = false; document.querySelector('#hud').style.display = 'none'; });
console.log('gi', await page.evaluate(() => { const w = window.__game.world; return w.gi.hashKey(w.lights.fixtures); }));
let i = 0; for (const a of process.argv.slice(2)) { const q = a.split(',').map(Number); await page.evaluate((q) => { const P = window.__game.player; clearInterval(window.__h); window.__h = setInterval(() => { P.vel.set(0, 0, 0); P.pos.set(q[0], q[1] - 1.62, q[2]); P.yaw = Math.atan2(-(q[3] - q[0]), -(q[5] - q[2])); P.pitch = Math.atan2(q[4] - q[1], Math.hypot(q[3] - q[0], q[5] - q[2])); }, 8); }, q); await page.waitForTimeout(600); await page.screenshot({ path: `test-shots/spot_${process.env.TAG || 'a'}_${i++}.png` }); }
await ctx.close();
