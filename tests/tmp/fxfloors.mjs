// stacked maps: blood, gore, casings, pools and scorch land on the storey they happen on (not y 0)
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'floortest'}&quality=high`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9;
  const D = g.fx.decals, add = D.add.bind(D); window.__dec = [];
  D.add = (p, n, c, s, o) => { window.__dec.push([+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), c]); return add(p, n, c, s, o); };
});
const cases = process.env.MAP ? [['ground', 20, 0, 20]] : [['ward', 9, 4.65, 12], ['atrium', 30, 0, 21.5], ['basement', 13, -4.65, 10], ['galleryEdge', 30, 4.65, 19]];
const out = {};
for (const [n, x, y, z] of cases) {
  const r = await page.evaluate(async ([x, y, z]) => {
    const g = window.__game, V = g.player.pos.constructor; window.__dec.length = 0;
    g.player.pos.set(x, y, z + 3);
    const p = new V(x, y + 1.2, z), d = new V(0.3, -0.1, -1).normalize();
    g.fx.bloodHit(p, d, 2); g.fx.goreBurst(p, d, 6); g.fx.bloodPool(new V(x, y + 0.2, z));
    for (let i = 0; i < 6; i++) g.fx.casing(new V(x, y + 1.4, z), new V(1.5, 1.5, 0.3));
    g.fx.explosion(new V(x + 1, y + 0.05, z));
    await new Promise((res) => setTimeout(res, 3500));
    const ys = (arr) => [...new Set(arr.map((v) => +v.toFixed(2)))].sort((a, b) => a - b);
    return { decalY: ys(window.__dec.map((d) => d[1])), casingY: ys(g.fx.casings.b.map((o) => o.p.y)), goreY: ys(g.fx.gore.b.map((o) => o.p.y)), n: window.__dec.length };
  }, [x, y, z]);
  out[n] = r;
}
console.log(JSON.stringify(out, null, 1));
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors');
await ctx.close();
