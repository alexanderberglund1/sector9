// save slots: migration of the pre-slot save, switching, delete, carry into the next chapter, export/import round trip
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/');
await page.evaluate(() => {   // a legacy save, as written before slots existed
  for (const k of Object.keys(localStorage)) if (k.startsWith('sector9.campaign')) localStorage.removeItem(k);
  localStorage.setItem('sector9.campaign.v1', JSON.stringify({ done: {}, difficulty: 'hardened', checkpoint: { chapter: 'ch0', step: 3, taken: [], diff: 'hardened', snap: null, savedAt: Date.now() - 7200e3 }, intel: { i_memo: true } }));
});
await page.reload();
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const out = {};
out.migrated = await page.evaluate(() => ({ legacy: localStorage.getItem('sector9.campaign.v1'), s1: JSON.parse(localStorage.getItem('sector9.campaign.v1.s1'))?.difficulty }));
await page.evaluate(() => window.__game.openCampaign());
await page.waitForTimeout(400);
await page.screenshot({ path: 'test-shots/slots_1.png' });
out.cards = await page.$$eval('.ch-slot', (els) => els.map((e) => e.innerText.replace(/\n/g, ' | ')));
// slot 2: empty -> run ch0 to completion artificially, verify carry
await page.click('.ch-slot[data-slot="2"]');
out.slot2 = await page.evaluate(() => ({ cp: window.__game.chSel, diff: document.querySelector('.ch-diff .sel')?.textContent }));
const carry = await page.evaluate(async () => {
  const g = window.__game; g.testMode = true;
  g.startChapter('ch0', false);
  g.weapons.give('shotgun', false); g.weapons.give('rifle', false); g.weapons.grenadesN = 2; g.stats.cash = 1234; g.stats.time = 600;
  g.onChapterComplete();
  await new Promise((r) => setTimeout(r, 3000));
  const s2 = JSON.parse(localStorage.getItem('sector9.campaign.v1.s2'));
  return { carry: s2.carry, playTime: s2.playTime, done: Object.keys(s2.done) };
});
out.carry = { owned: Object.keys(carry.carry.ch1?.owned || {}).filter((k) => carry.carry.ch1.owned[k]), nades: carry.carry.ch1?.nades, cash: carry.carry.ch1?.cash, playTime: carry.playTime, done: carry.done };
await page.evaluate(() => { const g = window.__game; g.toMenu(); g.openCampaign('ch1'); });
await page.waitForTimeout(400);
await page.screenshot({ path: 'test-shots/slots_2.png' });
out.detail = await page.$eval('#ch-detail', (e) => e.innerText);
// carry applies on a fresh start (ch0 stands in for a next chapter): plant a carry in slot 3
await page.evaluate(() => localStorage.setItem('sector9.campaign.v1.s3', JSON.stringify({ done: { ch0: { time: 1 } }, difficulty: 'standard', checkpoint: null, intel: {}, carry: { ch0: { from: 'ch0', owned: { pistol: true, smg: true, sniper: true }, cur: 'sniper', nades: 3, armor: 60, cash: 900, ammo: { smg: { mag: 11, res: 99 }, sniper: { mag: 2, res: 7 } } } } })));
await page.click('.ch-slot[data-slot="3"]');
out.applied = await page.evaluate(() => {
  const g = window.__game; g.startChapter('ch0', false);
  const W = g.weapons;
  const r = { owned: Object.keys(W.owned).filter((k) => W.owned[k]), cur: W.cur, nades: W.grenadesN, armor: g.player.armor, cash: g.stats.cash, smg: W.ammo.smg, sniper: W.ammo.sniper, detail: null };
  g.toMenu(); g.openCampaign('ch0'); r.detail = document.querySelector('#ch-detail .ch-carry')?.textContent; return r;
});
await page.screenshot({ path: 'test-shots/slots_3.png' });
await page.click('.ch-slot[data-slot="2"]');
// delete slot 2 (two clicks)
await page.click('.cs-del'); out.confirmLabel = await page.$eval('.cs-del', (e) => e.textContent);
await page.click('.cs-del'); await page.waitForTimeout(200);
out.afterDelete = await page.$$eval('.ch-slot', (els) => els.map((e) => e.innerText.replace(/\n/g, ' | ')));
// export / import round trip through the settings UI
out.roundtrip = await page.evaluate(async () => {
  const before = [1, 2, 3].map((i) => localStorage.getItem('sector9.campaign.v1.s' + i));
  document.getElementById('btn-save-copy').click(); await new Promise((r) => setTimeout(r, 300));
  for (const i of [1, 2, 3]) localStorage.removeItem('sector9.campaign.v1.s' + i);
  document.getElementById('btn-save-load').click();
  const after = [1, 2, 3].map((i) => localStorage.getItem('sector9.campaign.v1.s' + i));
  return { msg: document.getElementById('save-msg').textContent, same: before.map((b, i) => b === after[i]) };
});
console.log(JSON.stringify(out, null, 1));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
