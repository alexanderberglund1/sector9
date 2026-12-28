// menu screens: classes (select + talent click), campaign, settings; Esc backs out of each
import { chromium } from 'playwright';
const W = +(process.env.W || 1600), H = +(process.env.H || 900), tag = W + 'x' + H;
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: W, height: H }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=' + (process.env.MAP || 'sector9'));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 500 });
await page.waitForTimeout(4000);
const vis = () => page.evaluate(() => ['menu', 'classes', 'campaign', 'settings'].filter((i) => !document.getElementById(i).classList.contains('hidden')));
for (const [btn, name] of [['#btn-class', 'classes'], ['#btn-campaign', 'campaign'], ['#btn-settings', 'settings']]) {
  await page.click(btn); await page.waitForTimeout(900);
  await page.screenshot({ path: `test-shots/scr_${name}_${tag}.png` });
  if (name === 'classes') {
    await page.click('.cls-card[data-id="marksman"]'); await page.waitForTimeout(400);
    await page.screenshot({ path: `test-shots/scr_${name}2_${tag}.png` });
    const ov = await page.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); const a = r('#cls-detail'), b = r('#cls-list'), c = r('#cls-stats'); const d = document.querySelector('#cls-detail');
      return { detailScroll: d.scrollHeight > d.clientHeight + 1, listL: Math.round(b.left), detailR: Math.round(a.right), statsBottom: Math.round(c.bottom), listTop: Math.round(b.top), statsL: Math.round(c.left), listR: Math.round(b.right) }; });
    console.log('layout', JSON.stringify(ov));
    await page.click('.cls-card[data-id="breacher"]');
  }
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  console.log(name, 'after esc ->', JSON.stringify(await vis()));
}
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors');
await ctx.close();
