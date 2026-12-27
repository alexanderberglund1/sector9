import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.click('#btn-class');
await page.evaluate(() => { localStorage.removeItem('sector9.classes.v1'); });
await page.click('.cls-card[data-id=vanguard]');
await page.waitForTimeout(300);
await page.screenshot({ path: 'test-shots/cls_menu.png' });
// give marksman XP to level 10 and check talents/mods
const r = await page.evaluate(() => {
  const g = window.__game; g.state = 'playing';
  g.addXp('marksman', 30000); g.state = 'menu';
  return { lv: JSON.stringify(Object.keys(g.mods)), msg: document.getElementById('cm-title').textContent };
});
console.log(r.msg);
await page.click('.cls-card[data-id=marksman]');
await page.click('.tal[data-tier="1"][data-pick="1"]');
await page.waitForTimeout(200);
await page.screenshot({ path: 'test-shots/cls_marksman.png' });
await page.click('#btn-cls-back');
console.log(await page.evaluate(() => { const g = window.__game; return JSON.stringify({ menu: document.getElementById('menu-class').textContent, lvl: g.mods.level, head: g.mods.head, pistolRof: g.mods.W.pistol.rof, pistolMag: g.weapons.defs.pistol.mag, sniperDmg: Math.round(g.weapons.defs.sniper.dmg) }); }));
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; });
await page.waitForTimeout(1500);
console.log(await page.evaluate(() => { const g = window.__game; return JSON.stringify({ cur: g.weapons.cur, owned: g.weapons.owned, hp: g.player.hp, armor: g.player.armor }); }));
await page.screenshot({ path: 'test-shots/cls_hud.png' });
await ctx.close();
