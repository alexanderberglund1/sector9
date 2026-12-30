// guns are fetched when they are needed: your class's from the menu on, the rest when you change class or get one; and a lost connection is tried again
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0, got = []; page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message, (e.stack || '').split('\n')[1]); });
page.on('request', (r) => { const m = r.url().match(/models\/(\w+)\.bin/); if (m) got.push(m[1]); });
let block = null; await page.route('**/models/*.bin', (r) => (block && r.request().url().includes(block) ? r.abort() : r.continue()));
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 100 });
const LATE = ['launcher', 'pdw', 'dbarrel', 'ak', 'lever', 'md7', 'r203', 'm32', 'as20', 'am50', 'v45', 's17', 'md12', 'attach'], ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t);
const late = () => { const r = got.filter((g) => LATE.includes(g)); got = []; return r.join(' ') || '-'; };
const built = () => ev(() => { const M = window.__game.weapons.models; return Object.keys(M).filter((k) => M[k].groups.lhand || M[k].groups.crane).join(' '); });
await wait(3000); console.log('menu, class', await ev(async () => (await import('/src/game/perks.js')).progress.selected), '| fetched:', late());
for (const c of ['demolisher', 'surgeon', 'marksman']) { await ev((c) => { const g = window.__game; g._clsView = c; g._renderClasses(); g._applyClass(); }, c); await wait(2200); console.log('class', c, '| fetched:', late()); }
await ev(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; }); await wait(1200);
block = 'as20'; await ev(() => window.__game.weapons.give('as20')); await wait(2000); console.log('given as20 without a connection | tried:', late(), '| built:', (await built()).includes('as20'));
block = null; await wait(6500); console.log('connection back | tried:', late(), '| built:', (await built()).includes('as20'));
await ev(() => window.__game.weapons.give('ak')); await wait(1500); console.log('given ak | fetched:', late(), '| in hand and visible:', await ev(() => { const W = window.__game.weapons; return W.cur + ' ' + W.models.ak.groups.body.visible + ' ' + !!W.models.ak.groups.lhand; }));
await ev(async () => { await window.__game.weapons.loadLate(); }); console.log('all | fetched:', late()); console.log('built', await built()); console.log(bad ? bad + ' errors' : 'no errors'); await ctx.close();
