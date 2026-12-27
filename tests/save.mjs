// Save system test: checkpoint at wave break, reload + continue, save code round trip.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const boot = async () => { await page.goto('http://127.0.0.1:5173/'); await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 }); };
await boot();
await page.evaluate(() => { localStorage.removeItem('sector9.run.v1'); localStorage.removeItem('sector9.profile.v1'); });
await boot();
console.log('continue visible on clean start:', await page.isVisible('#btn-continue'));
// play: clear wave 1 instantly, with a custom loadout
await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true;
  g.weapons.give('shotgun'); g.weapons.ammo.shotgun.res = 17; g.stats.cash = 1234; g.stats.kills = 9; g.player.hp = 61; g.player.armor = 40;
  g.waves.wave = 1; g.waves.phase = 'combat'; g.waves.queue = []; g.zombies.clear();
});
await page.waitForTimeout(1000);
const before = await page.evaluate(() => { const g = window.__game; return { phase: g.waves.phase, wave: g.waves.wave, cash: g.stats.cash }; });
console.log('after wave clear:', JSON.stringify(before));
await boot();   // simulate closing the tab
const label = await page.textContent('#btn-continue');
console.log('continue button:', await page.isVisible('#btn-continue'), '|', label);
await page.evaluate(() => { window.__game.testMode = true; });
await page.click('#btn-continue');
await page.waitForTimeout(800);
console.log('restored:', JSON.stringify(await page.evaluate(() => { const g = window.__game; return { wave: g.waves.wave, phase: g.waves.phase, cash: g.stats.cash, kills: g.stats.kills, hp: Math.round(g.player.hp), armor: Math.round(g.player.armor), shotgun: g.weapons.owned.shotgun, shotRes: g.weapons.ammo.shotgun.res, cls: g.mods.id }; })));
// save code round trip
const code = await page.evaluate(() => { const m = window.__game; return import('/src/game/save.js').then((s) => s.exportCode()); });
console.log('code length', code.length, code.slice(0, 12));
await page.evaluate(() => { localStorage.clear(); });
await boot();
console.log('after wipe, continue visible:', await page.isVisible('#btn-continue'));
await page.click('#btn-settings');
await page.fill('#save-code', code);
await page.click('#btn-save-load');
console.log('import msg:', await page.textContent('#save-msg'), '| continue:', await page.isVisible('#btn-continue'));
await page.fill('#save-code', 'garbage');
await page.click('#btn-save-load');
console.log('bad code msg:', await page.textContent('#save-msg'));
// death clears run + records profile
await page.click('#btn-set-back');
await page.evaluate(() => { window.__game.testMode = true; });
await page.click('#btn-continue');
await page.evaluate(() => { const g = window.__game; g.player.damage(9999); });
await page.waitForTimeout(3500);
console.log('after death:', JSON.stringify(await page.evaluate(() => ({ st: window.__game.state, run: !!localStorage.getItem('sector9.run.v1'), profile: JSON.parse(localStorage.getItem('sector9.profile.v1') || '{}') }))));
console.log('errors:', errs.length, errs[0] || '');
await ctx.close();
