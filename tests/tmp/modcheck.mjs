import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/?map=marrow');
const r = await page.evaluate(async () => { const t = await (await fetch('/src/render/texgen.js')).text(); return { blades: t.includes('vec3 blades'), len: t.length }; });
console.log(JSON.stringify(r));
await ctx.close();
