// text map of walkable cells: MAP=metro BOX=x0,z0,x1,z1 F=0
import { chromium } from 'playwright';
const E = process.env, [x0, z0, x1, z1] = E.BOX.split(',').map(Number), f = +(E.F || 0);
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = ctx.pages()[0];
await page.goto('http://127.0.0.1:5173/?map=' + (E.MAP || 'metro')); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 200000, polling: 500 });
console.log(await page.evaluate(([x0, z0, x1, z1, f]) => { const L = window.__game.level, o = ['x from ' + x0]; for (let z = z0; z < z1; z++) { let s = String(z).padStart(3) + ' '; for (let x = x0; x < x1; x++) s += L.walkable(x, z, f) ? '.' : '#'; o.push(s); } return o.join('\n'); }, [x0, z0, x1, z1, f]));
await ctx.close();
