// close pictures of a type lying on a ward bed: node bedlook.mjs <prefix>  env TYPES (each laid on the same bed), BED, PROFILE
import { chromium } from 'playwright';
const px = process.argv[2] || 'bl_';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 600 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log(e.message));
await page.goto('http://127.0.0.1:5173/?map=staldric'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g._bodyBlock = () => {}; g.weapons.inspect = { x: 0, y: -5, z: 0 }; });
for (const t of (process.env.TYPES || 'patient').split(',')) {
  const info = await page.evaluate(([t, i]) => { const g = window.__game, b = g.level.beds[i]; g.zombies.clear(); const z = g.spawnZombie(t, b.x, b.z, { ambush: { bed: b, back: b.back, floorY: b.y, r: 0 } }, b.top); z.yaw = b.yaw; window.__z = z; const P = g.player; const u = P.update.bind(P); const s = Math.sin(b.yaw + 1.15), c = Math.cos(b.yaw + 1.15); window.__p = [b.x + s * 1.55, b.y, b.z + c * 1.55, Math.atan2(s, c), -.62]; P.update = (...a) => { u(...a); }; P.pos.set(window.__p[0], window.__p[1], window.__p[2]); P.yaw = window.__p[3]; P.pitch = window.__p[4]; if (g.player.flashOn !== undefined) {} const m = z.material; return [m.color?.getHexString?.(), JSON.stringify(Object.fromEntries(Object.entries(m.userData.local || {}).map(([k, v]) => [k, v.value?.toArray ? v.value.toArray().map((q) => +q.toFixed(2)) : typeof v.value === 'number' ? +v.value.toFixed(2) : '-'])))]; }, [t, +(process.env.BED || 5)]);
  if (process.env.DO) await page.evaluate(process.env.DO);
  await page.waitForTimeout(700); await page.screenshot({ path: `test-shots/${px}${t}.png` }); console.log(t, info.join(' ').slice(0, 500));
}
await ctx.close();
