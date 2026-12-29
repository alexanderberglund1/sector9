// grenade hand and knife-bash frames in slow motion. usage: node tests/tmp/throwshot.mjs prefix
import { chromium } from 'playwright';
const px = process.argv[2] || 'th_';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.flashOn = true; const P = g.player; P.pos.set(24.5, 0, 27.5); P.yaw = -1.5708; P.pitch = 0;
  const W = g.weapons, L = new W.vmMuzzleLight.constructor(0xfff4e8, 0, 3, 2); L.layers.set(1); g.scene.add(L); window.__key = L; });
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.waitForTimeout(1500);
await page.evaluate(() => { const g = window.__game; g.input.pressed.add('KeyG'); g.timeScale = 0.1; const c = g.camera.position; window.__key.intensity = 3; window.__key.position.set(c.x + 0.25, c.y + 0.35, c.z - 0.2); });
for (let i = 0; i < 6; i++) { await page.waitForTimeout(850); await page.screenshot({ path: `test-shots/${px}${i}.png` }); }
await ctx.close();
