// a gun in daylight at Pier 9: hip, aim, aim at infected, fire, reload. args: <gun>; env PORT OUT
import { chromium } from 'playwright';
const k = process.argv[2] || 'l60', ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.setDefaultTimeout(60000);
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?map=pier9`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
await page.evaluate((k) => { const g = window.__game; g.testMode = true; g.startChapter('ch4', false); g.input.locked = true; g.player.god = true; g.mission.dispose(); g.mission = null; g.zombies.clear(); g.player.pos.set(60.3, 0, 19.2); g.player.yaw = Math.PI; g.player.pitch = -0.03; return g.weapons.need([k]); }, k);
await page.waitForFunction((k) => window.__game.weapons.models[k]?.groups.lhand, k); await page.evaluate((k) => window.__game.weapons.give(k), k); await page.waitForTimeout(1500);
const ev = (f, a) => page.evaluate(f, a); await page.addStyleTag({ content: '#hud{display:none!important}' }); await page.waitForTimeout(1500);
await ev(() => { const g = window.__game; g.flashOn = false; g.input.mouse.right = true; g.player.yaw = Math.PI * 0.75; }); await page.waitForTimeout(900);
for (const [n, off] of [['all', ''], ['noflash', 'flash'], ['nosmoke', 'smoke'], ['nolight', 'light'], ['none', 'flash smoke light']]) {
  await ev((off) => { const g = window.__game, W = g.weapons; W.ammo[W.cur].mag = 100; W.__ms ??= g.fx.muzzleSmoke; g.fx.muzzleSmoke = /smoke/.test(off) ? () => {} : W.__ms; for (const c of W.flash.children) c.scale.setScalar(/flash/.test(off) ? 0.0001 : 1); W.vmMuzzleLight.color.setScalar(/light/.test(off) ? 0 : 1); W.muzzleLight.color.setScalar(/light/.test(off) ? 0 : 1); g.input.mouse.left = g.input.mouse.leftPressed = true; }, off);
  await page.waitForTimeout(500); await page.screenshot({ path: `test-shots/why_${n}.png`, clip: { x: 440, y: 160, width: 400, height: 400 } }); await ev(() => { window.__game.input.mouse.left = false; }); await page.waitForTimeout(2200); }
await ctx.close();
