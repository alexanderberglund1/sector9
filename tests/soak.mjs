// Soak test: a bot plays waves (god mode, auto-aim) to surface runtime errors,
// WebGL context loss and leaks. usage: node tests/soak.mjs [minutes] [quality]
import { chromium } from 'playwright';
const minutes = +(process.argv[2] || 4), quality = process.argv[3] || 'high';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || /context/i.test(m.text())) { errors.push(m.text()); console.log('[console]', m.text().slice(0, 400)); } });
page.on('pageerror', (e) => { errors.push(e.message); console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 5).join(' | ')); });
page.on('crash', () => console.log('[PAGE CRASH]'));
await page.goto(`http://127.0.0.1:4174/`);
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.timeScale = 1.5;
  for (const k of ['smg', 'shotgun', 'rifle', 'sniper']) g.weapons.give(k);
  g.canvas.addEventListener('webglcontextlost', () => console.error('WEBGL CONTEXT LOST'));
  // bot: aim at nearest visible zombie, fire, reload, rotate weapons, throw grenades, buy ammo
  g.__bot = setInterval(() => {
    const P = g.player, W = g.weapons;
    if (g.waves.phase === 'prep') { g.waves.prepT = Math.min(g.waves.prepT, 1); for (const k of ['pistol', 'smg', 'shotgun', 'rifle', 'sniper']) W.ammo[k].res = 999; W.grenadesN = 3; }
    let best = null, bd = 1e9;
    for (const z of g.zombies.active) { if (z.dead || z.decor || z.state === 'rise') continue; const d = z.pos.distanceTo(P.pos); if (d < bd && g.level.los(P.pos.x, P.pos.z, z.pos.x, z.pos.z, 1.5)) { bd = d; best = z; } }
    const m = g.input.mouse;
    if (best) {
      const dx = best.pos.x - P.pos.x, dz = best.pos.z - P.pos.z, dy = best.pos.y + (Math.random() < 0.4 ? 1.55 : 1.1) * best.scale - (P.pos.y + P.eyeHeight);
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      m.left = true; m.leftPressed = true;
      if (Math.random() < 0.01) g.input.pressed.add('KeyG');
      if (Math.random() < 0.02) g.input.pressed.add('KeyV');
    } else { m.left = false; P.yaw += 0.05; }
    if (Math.random() < 0.01) g.input.pressed.add('Digit' + (1 + Math.floor(Math.random() * 5)));
    if (Math.random() < 0.02) g.input.keys.add(Math.random() < 0.5 ? 'KeyQ' : 'KeyE'); else if (Math.random() < 0.1) { g.input.keys.delete('KeyQ'); g.input.keys.delete('KeyE'); }
  }, 60);
});
const t0 = Date.now();
while (Date.now() - t0 < minutes * 60000) {
  await page.waitForTimeout(20000);
  const s = await page.evaluate(() => { const g = window.__game; const pm = performance.memory; return { t: Math.round(g.stats.time), wave: g.waves.wave, phase: g.waves.phase, rem: g.waves.remaining, active: g.zombies.active.length, kills: g.stats.kills, fps: Math.round(g.fps), heapMB: pm ? Math.round(pm.usedJSHeapSize / 1e6) : -1, voices: g.audio.voices.length, decals: g.fx.decals.n, parts: g.fx.lit.p.length + g.fx.add.p.length, st: g.state, calls: g.pipeline.renderer.info.render.calls, geos: g.pipeline.renderer.info.memory.geometries, tex: g.pipeline.renderer.info.memory.textures, progs: g.pipeline.renderer.info.programs.length }; });
  console.log(JSON.stringify(s));
}
console.log('errors:', errors.length);
await ctx.close();
