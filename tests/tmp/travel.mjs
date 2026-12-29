// a chapter or a saved run on another map than the current one: title card, no page load, straight into play
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message + (e.stack || '').split('\n').slice(1, 4).join(' '))); page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(t)) errs.push(t.slice(0, 300)); if (/^map /.test(t)) console.log('   ', t); });
page.on('dialog', (d) => d.accept());
await page.goto('http://127.0.0.1:5173/?map=sector9'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 }); await page.waitForTimeout(1000);
await page.evaluate(() => { window.__same = 1; });
const W = (ms) => page.waitForTimeout(ms), st = async (n) => console.log(n.padEnd(26), await page.evaluate(() => { const g = window.__game, P = g.player.pos; return JSON.stringify({ map: g.map.id, state: g.state, ch: g.mission?.ch?.id || g.chapter?.id, obj: g.mission?.step?.obj, pos: [P.x, P.y, P.z].map((v) => +v.toFixed(1)), locked: g.input.locked, travel: document.getElementById('travel').className, same: window.__same === 1, url: location.search, wave: g.waves.phase }); }));
const play = () => page.waitForFunction(() => /playing|paused/.test(window.__game.state), null, { timeout: 200000, polling: 100 });
await page.click('#btn-survival'); await W(300); await page.click('#btn-play'); await W(1500); await st('survival on sector9'); await page.evaluate(() => window.__game.toMenu()); await W(500);
for (const id of ['ch1', 'ch2', 'ch3', 'ch0', 'ch2']) {
  await page.click('#btn-campaign'); await W(400); await page.click(`.ch-card[data-id="${id}"]`); await W(200); await page.click('#btn-ch-start'); await W(900); await page.screenshot({ path: `test-shots/tv_${id}_card.png` });
  await play(); await W(2500); await st(id); await page.screenshot({ path: `test-shots/tv_${id}_play.png` }); await page.evaluate(() => window.__game.toMenu()); await W(600);
}
await page.evaluate(() => { const k = Object.keys(localStorage).filter((q) => /run/i.test(q)); console.log(k.join()); });
await page.click('#btn-continue'); await W(300); await page.screenshot({ path: 'test-shots/tv_cont_card.png' }); await play(); await W(2000); await st('CONTINUE (sector9 run)');
await page.screenshot({ path: 'test-shots/tv_cont_play.png' });
console.log(errs.length ? [...new Set(errs)].slice(0, 8).join('\n') : 'no errors'); await ctx.close();
