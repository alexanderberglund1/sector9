import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 999; });
const set = (x, z, yaw) => page.evaluate(([x, z, yaw]) => { const P = window.__game.player; P.pos.set(x, 0, z); P.vel.set(0,0,0); P.yaw = yaw; P.pitch = 0; }, [x, z, yaw]);
const info = () => page.evaluate(() => { const P = window.__game.player, c = window.__game.camera; return { lean: +P.lean.toFixed(2), max: P.leanMax.map(v => +v.toFixed(2)), eye: c.position.toArray().map(v => +v.toFixed(2)), roll: +c.rotation.z.toFixed(2) }; });
const hold = async (k, ms) => { await page.evaluate((k) => window.__game.input.keys.add(k), k); await page.waitForTimeout(ms); };
const rel = (k) => page.evaluate((k) => window.__game.input.keys.delete(k), k);
// open corridor, facing -x
await set(30.5, 27.5, Math.PI / 2); await page.waitForTimeout(400);
console.log('neutral', await info());
await hold('KeyE', 700); console.log('lean right', await info()); await page.screenshot({ path: 'test-shots/lean_right.png' }); await rel('KeyE');
await hold('KeyQ', 900); console.log('lean left', await info()); await page.screenshot({ path: 'test-shots/lean_left.png' }); await rel('KeyQ');
// hug corridor north wall (z=26 edge) facing -x: right side is north? test both sides near wall
await set(30.5, 26.35, Math.PI / 2); await page.waitForTimeout(300);
await hold('KeyE', 700); console.log('wall E', await info()); await rel('KeyE');
await hold('KeyQ', 700); console.log('wall Q', await info()); await rel('KeyQ');
await ctx.close();
