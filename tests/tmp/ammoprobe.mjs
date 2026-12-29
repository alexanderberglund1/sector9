// starting ammo for every class: survival, fresh chapter, chapter with a dry carried loadout
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const MAP = process.env.MAP || 'marrow', CH = { marrow: 'ch1', staldric: 'ch2' }[MAP] || 'ch0';
await page.goto('http://127.0.0.1:5173/?map=' + MAP);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const out = await page.evaluate(async (CH) => {
  const g = window.__game, perks = await import('/src/game/perks.js'), save = await import('/src/game/save.js');
  const ammo = () => { const W = g.weapons; return W.cur + ' ' + Object.keys(W.ammo).filter((k) => W.owned[k]).map((k) => `${k}:${W.ammo[k].mag}/${W.ammo[k].res}`).join(' '); };
  const keep = perks.progress.selected, carry = save.campaign.carry, rows = [];
  g.testMode = true;
  for (const c of perks.CLASS_ORDER) {
    perks.progress.selected = c;
    g.startRun('standard'); const sv = ammo(); g.toMenu();
    save.campaign.carry = {}; g.startChapter(CH, false); const fr = ammo(); g.toMenu();
    const dry = { owned: { pistol: true, smg: true, rifle: true, shotgun: true, sniper: true }, ammo: Object.fromEntries(['pistol', 'smg', 'rifle', 'shotgun', 'sniper'].map((k) => [k, { mag: 0, res: 0 }])), cur: 'rifle', nades: 0 };
    save.campaign.carry = { [CH]: dry }; g.startChapter(CH, false); const dr = ammo();
    // spend everything, save, retry from the checkpoint
    for (const a of Object.values(g.weapons.ammo)) a.mag = a.res = 0; g.saveCheckpoint(1); g.toMenu(); g.startChapter(CH, true); const cp = ammo();
    const full = Object.keys(g.weapons.ammo).filter((k) => g.weapons.owned[k]).every((k) => g.weapons.ammo[k].mag === g.weapons.defs[k].mag && g.weapons.ammo[k].res === g.weapons.defs[k].maxReserve) && fr === dr && dr === cp; g.toMenu();
    rows.push([c, sv, fr, dr, cp, full]);
  }
  perks.progress.selected = keep; save.campaign.carry = carry;
  return rows;
}, CH);
for (const [c, sv, fr, dr, cp, full] of out) console.log(full ? 'FULL' : 'BAD ', c.padEnd(11), '| survival', sv, '| fresh', fr, '| dry carry', dr, '| empty checkpoint', cp);
await ctx.close();
