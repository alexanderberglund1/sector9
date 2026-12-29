// Viewmodel close-ups. usage: node tests/tmp/inspect.mjs prefix [weapons csv] [poses csv]
import { chromium } from 'playwright';
const prefix = process.argv[2] || 'ins_';
const weapons = (process.argv[3] || 'pistol,smg,shotgun,rifle,sniper').split(',');
const LEN = { revolver: 0.36, pistol: 0.32, smg: 0.5, shotgun: 0.75, rifle: 0.75, sniper: 0.85, knife: 0.3 };
const CEN = { revolver: -0.07, pistol: -0.06, smg: -0.1, shotgun: -0.15, rifle: -0.2, sniper: -0.22, knife: -0.05 };
const pose = (w, p) => {
  const d = LEN[w], c = CEN[w];
  if (p === 'hip') return null;
  if (p === 'left') return { x: -c, y: -0.01, z: -d, rx: 0, ry: Math.PI / 2 - 0.25, rz: 0 };
  if (p === 'right') return { x: c, y: -0.01, z: -d, rx: 0, ry: -Math.PI / 2 + 0.25, rz: 0 };
  if (p === 'top') return { x: -c * 0.6, y: -0.06, z: -d * 0.9, rx: 0.75, ry: Math.PI / 2 - 0.5, rz: 0 };
  if (p === 'hands') return { x: -0.02, y: 0.02, z: -d * 0.55, rx: 0.35, ry: 0.5, rz: 0 };
  if (p === 'under') return { x: -c * 0.6, y: 0.06, z: -d * 0.9, rx: -0.7, ry: Math.PI / 2 - 0.4, rz: 0 };
};
const poses = (process.argv[4] || 'hip,left,right,top,hands').split(',');
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|warning|GPU stall/.test(m.text())) console.log('[console]', m.text().slice(0, 600)); });
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; });
await page.addStyleTag({ content: '#hud{display:none!important}' });
await page.evaluate(() => { const g = window.__game, W = g.weapons; const L = new W.vmMuzzleLight.constructor(0xfff4e8, 0, 3, 2); L.layers.set(1); g.scene.add(L); window.__key = L; });
await page.waitForTimeout(1200);
for (const w of weapons) {
  await page.evaluate((w) => { const g = window.__game, P = g.player; if (!g.weapons.owned[w]) g.weapons.give(w); else g.weapons.switchTo(w); P.pos.set(24.5, 0, 27.5); P.yaw = -1.5708; P.pitch = 0; g.flashOn = true; g.weapons.inspect = null; }, w);
  await page.waitForTimeout(1200);
  for (const p of poses) {
    await page.evaluate((I) => { const g = window.__game; g.weapons.inspect = I; g.player.yaw = -1.5708; g.player.pitch = 0;
      const c = g.camera.position; window.__key.intensity = I ? 5 : 0; window.__key.position.set(c.x + 0.25, c.y + 0.35, c.z + 0.3); }, pose(w, p));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `test-shots/${prefix}${w}_${p}.png` });
  }
  console.log('shot', w);
}
await ctx.close();
