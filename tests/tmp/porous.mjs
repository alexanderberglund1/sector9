// open-frame props: bullets mostly pass a gurney, plain rays (AI, grenades) still hit it; walls always stop bullets
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/?map=floortest&quality=low');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const r = await page.evaluate(() => {
  const g = window.__game, L = g.level, V = g.player.pos.constructor;
  const run = (o, d, opts) => { let box = 0, wall = 0, none = 0; for (let i = 0; i < 400; i++) { const h = L.raycast(o, d, 8, opts); if (!h) none++; else if (h.box) box++; else wall++; } return { box, wall, none }; };
  const o = new V(4, 0.6, 7), d = new V(0, 0, -1);
  return { gurneyBullet: run(o, d, { bullet: true }), gurneyPlain: run(o, d, {}), wallBullet: run(new V(10, 1.2, 10), new V(-1, 0, 0), { bullet: true }) };
});
console.log(JSON.stringify(r)); console.log(errs.length ? errs.join('\n') : 'no errors'); await ctx.close();
