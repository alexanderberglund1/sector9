import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const pts = JSON.parse(process.argv[2]);
console.log(await page.evaluate((pts) => pts.map(([x, z]) => {
  const L = window.__game.level;
  const bs = [...L.boxesNear(x, z, 1.5)].filter((b) => x > b.min.x - 1.2 && x < b.max.x + 1.2 && z > b.min.z - 1.2 && z < b.max.z + 1.2).map((b) => `[${b.min.x.toFixed(1)},${b.min.z.toFixed(1)}→${b.max.x.toFixed(1)},${b.max.z.toFixed(1)} h${b.max.y.toFixed(1)}]`);
  return `${x},${z}: walk=${L.walkable(Math.floor(x), Math.floor(z))} ${bs.join(' ')}`;
}).join('\n'), pts));
await ctx.close();
