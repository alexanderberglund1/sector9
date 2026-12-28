import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/?map=marrow');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
console.log(await page.evaluate(async () => {
  const g = window.__game, save = await import('/src/game/save.js'), perks = await import('/src/game/perks.js');
  perks.progress.selected = 'vanguard'; g.testMode = true;
  save.campaign.carry = { ch1: { owned: { pistol: true, rifle: true, shotgun: true }, ammo: { pistol: { mag: 0, res: 0 }, rifle: { mag: 0, res: 0 }, shotgun: { mag: 0, res: 0 } }, cur: 'rifle' } };
  const orig = g._applyLoadout.bind(g); let seen = null;
  g._applyLoadout = (l, s) => { seen = JSON.stringify(l).slice(0, 120); return orig(l, s); };
  g.startChapter('ch1', false);
  g._applyLoadout({ owned: { pistol: true, rifle: true, smg: true }, ammo: { pistol: { mag: 0, res: 0 }, rifle: { mag: 0, res: 0 }, smg: { mag: 3, res: 0 } }, cur: 'rifle' }, g.chapter.startLoadout);
  const W = g.weapons;
  return JSON.stringify({ seen, cur: W.cur, owned: Object.keys(W.owned).filter((k) => W.owned[k]), ammo: Object.fromEntries(Object.entries(W.ammo).map(([k, a]) => [k, a.mag + '/' + a.res])), carryNow: JSON.stringify(save.campaign.carry).slice(0, 80) });
}));
await ctx.close();
