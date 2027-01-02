// can the player stand inside a container? every container's body against the player's own collision, on a 0.25 m grid. env: PORT
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=pier9`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
console.log(await page.evaluate(async () => {
  const T = await import('three'), g = window.__game, L = g.level, out = [], names = {};
  (g.world.scene || g.scene).traverse((o) => { if (!o.isInstancedMesh || !/cont|box|corr/i.test(o.name + o.geometry?.name + o.material?.name)) return; names[o.name + '|' + o.material?.name] = o.count; });
  // x-ray: straight rays down the player's height through what is drawn; a place is inside when walls stand close on all four sides and the player fits
  const near = L.boxesNear(106, 71, 2), bx = []; for (const b of near) bx.push([b.kind, ...b.min.toArray().map((v) => +v.toFixed(1)), ...b.max.toArray().map((v) => +v.toFixed(1))].join(' '));
  const at = (x, z) => { const q = new T.Vector3(x, 0, z); L.collide(q, 0.36, 1.75); return [+(q.x - x).toFixed(2), +(q.z - z).toFixed(2), L.cell(Math.floor(x), Math.floor(z))].join(','); };
  return JSON.stringify({ names, bx, p: { '106.5,71.5': at(106.5, 71.5), '106.2,69.5': at(106.2, 69.5), '101.5,56.5': at(101.5, 56.5), '100,53': at(100, 53) } }, null, 1);
})); await ctx.close();
