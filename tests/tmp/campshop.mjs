// the campaign has no terminal, credits or bought guns; survival keeps all three
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile-cs', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:5173/?map=' + (process.env.MAP || 'sector9'));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
const st = (tag) => page.evaluate((tag) => { const g = window.__game, W = g.weapons; return tag + ' ' + JSON.stringify({ cls: g.mods.id, owned: Object.keys(W.owned).filter((k) => W.owned[k]), cur: W.cur, shop: !!g.shopOpen, prompt: document.getElementById('interact-prompt').textContent, credits: getComputedStyle(document.querySelector('#hud-score .cash')).display, sign: Object.entries(g.world.mats.signs).filter(([k]) => k.startsWith('SUPPLY T')).map(([, m]) => m.visible) }); }, tag);
const ch = process.env.CH || 'ch0';
for (const cls of ['breacher', 'marksman', 'demolisher']) {
  await page.evaluate(async ([cls, ch]) => { const g = window.__game, P = (await import('/src/game/perks.js')).progress, C = (await import('/src/game/save.js')).campaign; g.testMode = true; if (g.state !== 'menu') g.toMenu(); P.selected = cls; C.carry = { ...C.carry, [ch]: { from: 'ch0', owned: { pistol: true, smg: true, rifle: true }, cur: 'rifle', ammo: {}, nades: 1, armor: 10 } }; g.startChapter(ch, false); g.player.god = true; g.input.locked = true; }, [cls, ch]);
  await page.waitForTimeout(900); await page.keyboard.press('KeyB'); await page.waitForTimeout(300); console.log(await st('campaign'));
}
if (ch === 'ch0') {
  await page.evaluate(() => { const g = window.__game; g.zombies.clear(); g.player.pos.set(14.0, 0, 28.6); g.player.yaw = 0; g.player.pitch = -0.12; g.flashOn = true; }); await page.waitForTimeout(700); await page.screenshot({ path: 'test-shots/campshop.png', clip: { x: 900, y: 540, width: 380, height: 180 } });
  await page.evaluate(() => { const g = window.__game; g.player.pos.set(15.2, 0, 27.6); }); await page.waitForTimeout(300); console.log(await st('at cache'));
}
await page.evaluate(() => { const g = window.__game; g.toMenu(); g.startRun('standard'); g.input.locked = true; }); await page.waitForTimeout(900); console.log(await st('survival')); await page.keyboard.press('KeyB'); await page.waitForTimeout(300); console.log(await st('survival B'));
console.log(errs.length ? errs : 'no errors'); await ctx.close();
