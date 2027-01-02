// Chapter 4: lose in every way there is, then retry from the checkpoint: where is everybody, what does the clock say, can it still be won?
// env: CASES=clock,okoye,dead,hollis
import { chromium } from 'playwright';
const E = process.env, ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' ')));
page.on('console', (m) => { if (/\[mission\]/.test(m.text())) errs.push(m.text()); });
page.on('response', (r) => { if (/gi_/.test(r.url())) console.log('light bake', r.status(), r.url().split('/').pop()); });
await page.goto('http://127.0.0.1:5173/?map=pier9'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch4', false); g.input.locked = true; });
const state = () => page.evaluate(() => { const g = window.__game, M = g.mission, r = (v) => +v.toFixed(1), at = (n) => n && [r(n.pos.x), r(n.pos.y), r(n.pos.z), Math.round(n.hp ?? 0), n.dead ? 'DEAD' : n.mode]; return { state: g.state, step: M.i, obj: M.step?.obj, clock: M.clock == null ? null : Math.round(M.clock), me: at(g.player), npc: M.npc && [M.npc.id, ...at(M.npc)], mates: M.mates.map((n) => [n.id, ...at(n)]), title: document.getElementById('go-title').textContent, why: document.getElementById('go-sub').textContent }; });
const CASES = { clock: [15, [60, 100], () => { window.__game.mission.clock = 1; }], okoye: [16, [113, 76.5], () => { const n = window.__game.mission.npc; n.safe = false; n.hp = 1; n.hurt(50, n.pos.clone()); }], dead: [17, [100.5, 107], () => { const g = window.__game; g.player.god = false; g.player.armor = 0; g.player.damage(900, g.player.pos.clone()); }], hollis: [3, [60, 30], () => { const n = window.__game.mission.npc; n.hp = 1; n.hurt(50, n.pos.clone()); }] };
for (const k of (E.CASES || Object.keys(CASES).join()).split(',')) {
  const [step, pos, lose] = CASES[k];
  await page.evaluate(([s, p]) => { const g = window.__game, L = g.level, C = g.mission.constructor; g.player.god = true; g.mission.dispose(); g.zombies.clear(); g.player.pos.set(p[0], L.floorH(p[0], p[1], 0), p[1]); g.mission = new C(g, g.chapter, s, []); if (s === 15 || s === 16) g.mission.clock = 40; g.mission.start(); }, [step, pos]);
  await page.waitForTimeout(2500); console.log(k, 'before', JSON.stringify(await state())); await page.evaluate(lose);
  await page.waitForFunction(() => window.__game.state === 'over', null, { timeout: 15000, polling: 200 }).catch(() => console.log(k, 'NEVER ENDED'));
  await page.waitForTimeout(500); await page.screenshot({ path: `test-shots/fail_${k}.png` }); const o = await state(); console.log(k, 'lost  ', o.title, '|', o.why);
  await page.evaluate(() => { document.getElementById('btn-checkpoint').click(); window.__game.input.locked = true; window.__game.player.god = true; }); await page.waitForTimeout(2500);
  console.log(k, 'retry ', JSON.stringify(await state())); await page.screenshot({ path: `test-shots/fail_${k}_retry.png` });
}
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors'); await ctx.close();
