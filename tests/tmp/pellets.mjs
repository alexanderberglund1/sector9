import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => {
  const g = window.__game, W = g.weapons, P = g.player; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 999;
  W.give('shotgun'); g.input.pressed.add('Digit3');
  P.pos.set(51, 0, 12); P.yaw = -Math.PI / 2; P.pitch = 0.05;
  await new Promise((r) => setTimeout(r, 1500));
  const out = {};
  for (const ads of [false, true]) {
    g.input.mouse.right = ads; await new Promise((r) => setTimeout(r, 700));
    const dirs = []; const orig = W._ray.bind(W);
    W._ray = (o, dir, ...rest) => { dirs.push(dir.clone()); return orig(o, dir, ...rest); };
    const mag0 = W.ammo.shotgun.mag;
    g.input.mouse.left = true; g.input.mouse.leftPressed = true; for (let i = 0; i < 6 && W.ammo.shotgun.mag === mag0; i++) await new Promise((r) => requestAnimationFrame(r)); g.input.mouse.left = false;
    W._ray = orig;
    const fwd = new (g.camera.position.constructor)(0, 0, -1).applyQuaternion(g.camera.quaternion);
    const c = dirs.reduce((a, d) => a.add(d), new (fwd.constructor)()).normalize();
    const ang = dirs.map((d) => +(Math.acos(Math.min(1, d.dot(c))) * 180 / Math.PI).toFixed(2));
    out[ads ? 'ads' : 'hip'] = { n: dirs.length, degFromCentre: ang, spreadAt8m_cm: Math.round(Math.max(...ang) * Math.PI / 180 * 800 * 2) };
    await new Promise((r) => setTimeout(r, 1300));
  }
  return out;
});
console.log(JSON.stringify(r, null, 1));
await page.screenshot({ path: 'test-shots/shotgun_spread.png' });
await ctx.close();
