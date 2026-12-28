import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/?map=marrow');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; });
await page.addStyleTag({ content: '#hud{display:none!important}' });
const shot = async (name, f) => { await page.evaluate(f); await page.waitForTimeout(1500); await page.screenshot({ path: `test-shots/leak_${name}.png` }); };
const at = (x, z, yaw, pitch) => `(() => { const g = window.__game, P = g.player; P.pos.set(${x}, 0, ${z}); P.vel.set(0,0,0); P.yaw = ${yaw}; P.pitch = ${pitch}; g.flashOn = false; })()`;
await shot('diner', at(81, 72, 0, 0.3));
for (const [nb, b] of [[0.06, -0.0001], [0.08, 0]]) { await shot('diner_nb' + nb, at(81, 72, 0, 0.3) + `;window.__game.world.moon.shadow.normalBias = ${nb}; window.__game.world.moon.shadow.bias = ${b};`); await shot('street_nb' + nb, at(30, 78.5, 2.4, -0.15)); }
await shot('street_def', at(30, 78.5, 2.4, -0.15) + ';window.__game.world.moon.shadow.normalBias = 0.035; window.__game.world.moon.shadow.bias = -0.0003;');
const md = await page.evaluate(() => window.__game.world.sky.moonDir.toArray().map((v) => +v.toFixed(3)));
console.log('moonDir', md);
await ctx.close();
