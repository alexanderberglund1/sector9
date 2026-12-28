// load-phase timing per browser: BROWSER=firefox|chromium MAP=sector9
import { firefox, chromium } from 'playwright';
const B = process.env.BROWSER || 'firefox', MAP = process.env.MAP || 'sector9';
const br = B === 'firefox' ? await firefox.launch({ headless: process.env.HEAD !== '1', firefoxUserPrefs: { 'webgl.force-enabled': true } })
  : await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await br.newPage({ viewport: { width: 1280, height: 720 } });
const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1);
page.on('console', (m) => { const s = m.text(); if (/loaded in|load:|rror/i.test(s) && !/X4000|X3595|font/.test(s)) console.log(T(), m.type(), s.slice(0, 160)); });
page.on('pageerror', (e) => console.log(T(), 'pageerror', e.message));
await page.addInitScript(() => {
  window.__ph = []; const t = performance.now();
  new MutationObserver(() => { const l = document.getElementById('load-label'); if (l && l.textContent !== window.__last) { window.__last = l.textContent; window.__ph.push([((performance.now() - t) / 1000).toFixed(1), l.textContent]); } })
    .observe(document, { subtree: true, childList: true, characterData: true });
});
await page.goto(`${process.env.URL || 'http://127.0.0.1:5173/'}?map=${MAP}`, { waitUntil: 'commit', timeout: 120000 });
const gl = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return c ? (e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) + ' | parallel:' + !!c.getExtension('KHR_parallel_shader_compile') : 'no webgl2'; });
console.log('renderer', gl);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 900000, polling: 500 });
console.log('menu at', T());
console.log((await page.evaluate(() => window.__ph)).map((p) => p.join('  ')).join('\n'));
await br.close();
