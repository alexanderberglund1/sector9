// the survivor you protect dies: the mission must fail with a spoken line and an end screen whose checkpoint button works.
// env CH=ch1|ch2|ch3 STEP=n, ALSO=1 (you die right after), PORT, URL=https:... for the live site
import { chromium } from 'playwright';
const E = process.env, CH = E.CH || 'ch2', MAP = { ch1: 'marrow', ch2: 'staldric', ch3: 'metro' }[CH], STEP = +(E.STEP || 14);
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await page.goto(`${E.URL || `http://127.0.0.1:${E.PORT || 5173}/${E.BASE || ""}`}?map=${MAP}&quality=low`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.mouse.click(5, 5);
await page.evaluate(([ch, step]) => { const g = window.__game; g.testMode = true; g.startChapter(ch, false); g.input.locked = true; const C = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.radio.clear(); const s = g.chapter.steps[step]; const a = s.at || s.to; g.player.pos.set(a[0], g.level.multi ? g.level.floorH(a[0], a[1], s.f ?? 0) : 0, a[1]); g.mission = new C(g, g.chapter, step, []); g.mission.start(); }, [CH, STEP]);
await page.waitForTimeout(1500);
console.log('step', await page.evaluate(() => [window.__game.mission.step.obj, window.__game.mission.npc?.name, window.__game.mission.npc?.hp].join(' | ')));
await page.evaluate((also) => { const g = window.__game, n = g.mission.npc; g.radio.clear(); try { n.hurt(9999, g.player.pos.clone().setX(g.player.pos.x + 1), null); } catch (e) { window.__e = e.stack; } if (also) setTimeout(() => g.player.damage(9999, null), 700); }, !!E.ALSO);
await page.waitForTimeout(1600); console.log('line', JSON.stringify(await page.evaluate(() => [window.__game.radio.cur, window.__game.radio.speaking, window.__e])));
await page.waitForTimeout(3500); await page.screenshot({ path: `test-shots/death_${CH}.png` });
console.log('end', JSON.stringify(await page.evaluate(() => [window.__game.state, !document.getElementById('gameover').classList.contains('hidden'), document.getElementById('go-title').textContent, document.getElementById('go-sub').textContent, !document.getElementById('btn-checkpoint').classList.contains('hidden')])));
await page.evaluate(() => document.getElementById('btn-checkpoint').click()); await page.waitForTimeout(2500);
console.log('retry', JSON.stringify(await page.evaluate(() => { const g = window.__game; return [g.state, g.mission?.step?.obj, g.player.hp, g.mission?.npc?.hp]; })));
console.log(errs.length ? errs.length + ' errors: ' + [...new Set(errs)].slice(0, 4).join('\n') : 'no errors'); await ctx.close();
