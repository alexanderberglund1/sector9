// The set pieces of Pier 9: survival look, then crane / chain / flare / tug / sea door, with pictures. PART=surv,crane,chain,flare,tug,door
import { chromium } from 'playwright';
const E = process.env, parts = (E.PART || 'surv,crane,chain,flare,tug,door').split(',');
const ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' ')));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:' + (E.PORT || 5173) + '/?map=pier9');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 400000, polling: 300 });
console.log('gi key', await page.evaluate(() => { const w = window.__game.world; return w.gi.hashKey(w.lights.fixtures); }), 'events', await page.evaluate(() => Object.keys(window.__game.level.events || {}).join()));
const sleep = (ms) => page.waitForTimeout(ms);
await page.evaluate((ch) => { const g = window.__game; g.testMode = true; if (ch) g.startChapter('ch4', false); else g.startRun('standard'); g.player.god = true; g.input.locked = true; }, !parts.includes('surv'));
await sleep(1500); { const st = await page.evaluate(() => window.__game.state); console.log('state', st); if (st !== 'playing') { console.log('NOT PLAYING', errs.join('\n')); await ctx.close(); process.exit(1); } }
// eye at x,y,z looking at a point (the player is held there)
const look = (p, a) => page.evaluate(([p, a]) => { const g = window.__game, P = g.player; clearInterval(window.__h); const f = () => { g.zombies.active.forEach((z) => { z.mesh.visible = false; }); P.vel?.set(0, 0, 0); P.pos.set(p[0], p[1] - 1.62, p[2]); P.yaw = Math.atan2(-(a[0] - p[0]), -(a[2] - p[2])); P.pitch = Math.atan2(a[1] - p[1], Math.hypot(a[0] - p[0], a[2] - p[2])); }; f(); window.__h = setInterval(f, 4); }, [p, a]);
const shot = async (n, p, a, wait = 500) => { if (p) await look(p, a); await sleep(wait); await page.screenshot({ path: `test-shots/set_${n}.png` }); };
const ev = (n, on, now) => page.evaluate(([n, on, now]) => { const g = window.__game; g.level.events[n](on, now, g.audio, g); }, [n, on, now]);
if (parts.includes('surv')) { await shot('surv1', [101, 1.62, 80], [101, 7, 110]); await shot('surv2', [60, 8, 92], [104, 12, 100]); await shot('surv3', [18, 1.62, 126], [40, 0, 131]); }
if (parts.includes('crane')) { await ev('crane', false, true); await shot('crane0', [101, 1.62, 90], [101, 3, 102]); await ev('crane', true, false); for (const t of [8, 13, 19, 27]) { await shot('crane' + t, [91, 7.5, 84], [101, 7, 102], t === 8 ? 7500 : t === 13 ? 4500 : t === 19 ? 5500 : 7500); } await shot('crane30', [101, 1.62, 92], [101, 14, 104]); }
if (parts.includes('chain')) { await ev('chain', false, true); await shot('chain0', [18, 1.62, 131], [45, 0, 133]); await ev('chain', true, false); await shot('chain5', [18, 1.62, 131], [45, 0, 133], 6000); await shot('chain10', null, null, 4500); }
if (parts.includes('flare')) { await look([101, 1.62, 128], [98, 50, 160]); await sleep(300); await ev('flare', true, false); await shot('flare2', null, null, 1500); await shot('flare6', null, null, 4000); await shot('flare9', [101, 1.62, 120], [70, 4, 60], 1500); }
if (parts.includes('tug')) { await ev('tug', true, false); await shot('tug1', [95.5, 1.62, 118], [30, 2, 155], 6000); await shot('tug2', null, null, 12000); await shot('tug3', [95.5, 1.62, 112], [84, 2, 128], 15000); await shot('tug4', [97.5, 1.62, 108], [91, 3, 116], 13000); await shot('tug5', [91.9, 2.9, 122.5], [91.3, 4, 108], 700); console.log('tug', await page.evaluate(() => { const t = window.__game.level.tug; return JSON.stringify([t.state, t.group.position.toArray().map((v) => +v.toFixed(2))]); })); }
if (parts.includes('door')) { await page.evaluate(() => { window.__game.level.seaDoor.visible = true; }); await shot('door1', [-25, 2.9, 196], [-30, 3, 219]); await shot('door2', [-10, 2.9, 176], [-30, 3, 219]); await shot('door3', [30, 2.9, 158], [66, 6, 192]); }
console.log(errs.length ? errs.slice(0, 8).join('\n') : 'no errors'); await ctx.close();
