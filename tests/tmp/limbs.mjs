// limbs off living and dead zombies. args: look (every type, stumps up close: lb_*.png) | gun (real shots at the legs, hits and time per gun) | crawl (one that lost a leg, frame by frame) | cost (frame times, 12 limbs at once)
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 600 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); const errs = []; page.on('pageerror', (e) => { errs.push(e.message); if (errs.length < 4) console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); }); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) { errs.push(m.text().slice(0, 300)); if (errs.length < 4) console.log('[console]', m.text().slice(0, 900)); } });
await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/?map=' + (process.env.MAP || 'marrow')); await page.waitForFunction(() => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate() && window.__game.weapons.models.r203.groups.lhand, null, { timeout: 100000, polling: 300 });
const ev = (f, a) => page.evaluate(f, a), mode = process.argv[2] || 'look';
await ev((map) => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; if (map === 'marrow') g.player.pos.set(97.5, 0, 82); g.player.yaw = 0; g.player.pitch = 0; g.weapons.stow = true; window.V = g.player.pos.constructor;
  window.put = (type, dx, dz) => { const z = g.spawnZombie(type, g.player.pos.x + dx, g.player.pos.z + dz); z.state = 'chase'; z.stateT = 9; z.yaw = 0; z.hp = z.maxHp = z.def.hp; return z; }; window.off = (z, part, whole = true) => g._takeOff(z, part, new V(0.3, 0, -1).normalize(), whole); }, process.env.MAP || 'marrow');
await page.addStyleTag({ content: '#hud{display:none!important}' }); await page.waitForTimeout(800);
const shot = (n, clip) => page.screenshot({ path: `test-shots/lb_${n}.png`, ...(clip ? { clip } : {}) });
if (mode === 'look') {
  const only = process.argv[3]?.split(',') || ['walker', 'runner', 'brute', 'screamer', 'patient', 'lineman', 'riot', 'drowned'];
  for (const t of only) {
    await ev((t) => { const g = window.__game; g.timeScale = 1; g.zombies.clear(); window.Z = [['shinL'], ['farmR'], ['thighR', 'uarmL']].map((p, i) => { const z = put(t, (i - 1) * 1.25, -2.6); z.speedBase = 0.01; z.parts = p; z.atkCd = 99; return z; }); }, t);
    await page.waitForTimeout(500); await ev(() => { for (const z of Z) for (const p of z.parts) off(z, p); }); await page.waitForTimeout(130); await shot(t + '_0'); await page.waitForTimeout(1500);
    await ev(() => { const g = window.__game; g.timeScale = 0.0001; }); await shot(t + '_1'); await ev(() => { window.__game.player.pitch = -0.55; }); await page.waitForTimeout(150); await shot(t + '_2'); await ev(() => { window.__game.player.pitch = 0; });
    console.log(t, await ev(() => JSON.stringify(Z.map((z) => ({ off: Object.keys(z.off).length, legless: z.legless, alive: !z.dead, bones: z.bones.every((b) => Number.isFinite(b.quaternion.x + b.position.x)), limbs: window.__game.zombies.limbs.live.length })))));
  }
}
if (mode === 'close') {
  await page.addStyleTag({ content: 'canvas{filter:brightness(1.7)}' });
  await ev(() => { const g = window.__game; g.player.pos.set(24.5, 0, 27.5); g.player.yaw = -1.5708; g.zombies.clear(); });
  for (const t of (process.argv[3] || 'walker').split(',')) {
    await ev((t) => { const g = window.__game, P = g.player; g.timeScale = 1; g.zombies.clear(); P.pitch = 0; window.Z = [-0.55, 0.55].map((dz, i) => { const z = put(t, 1.55, dz); z.speedBase = 0.001; z.yaw = -1.5708; z.atkCd = 99; return z; }); }, t); await page.waitForTimeout(500);
    await ev(() => { off(Z[0], 'farmL'); off(Z[0], 'uarmR'); off(Z[1], 'farmR'); }); await page.waitForTimeout(700); await ev(() => { window.__game.timeScale = 0.0001; window.__game.player.pitch = -0.15; }); await page.waitForTimeout(150); await shot('n_' + t + '_0arms');
    await ev(() => { const g = window.__game; g.timeScale = 1; g.zombies.clear(); const z = put('walker', 1.9, 0); g.zombies.clear(); }); 
    await ev((t) => { const g = window.__game; g.zombies.clear(); window.Z = [-0.5, 0.6].map((dz) => { const z = put(t, 2.0, dz); z.speedBase = 0.001; z.yaw = 1.5708; z.def = { ...z.def, reach: 0 }; return z; }); }, t); await page.waitForTimeout(300);
    await ev(() => { off(Z[0], 'shinL'); off(Z[1], 'thighR'); }); await page.waitForTimeout(150); await ev(() => { for (const z of Z) z._face = () => {}; }); await page.waitForTimeout(1600); await ev(() => { window.__game.timeScale = 0.0001; window.__game.player.pitch = -0.75; }); await page.waitForTimeout(150); await shot('n_' + t + '_1legs');
    await ev((t) => { const g = window.__game; g.timeScale = 1; g.zombies.clear(); const k = ['farmL', 'uarmR', 'shinL', 'thighR', 'head']; k.forEach((p, i) => { const z = put(t, 1.35 + (i % 2) * 0.35, (i - 2) * 0.42); z.dead = p === 'head'; const M = z.sever(p); M.elements[13] = 0.6; g.zombies.limbs.throw(z, p, M, new V(0, 0, 0), g.scene); M.elements; }); const L = g.zombies.limbs.live; L.forEach((s, i) => { const d = new V(1.2 + (i % 2) * 0.35 + g.player.pos.x, 0.5, (i - 2) * 0.42 + g.player.pos.z).sub(s.p[0]); for (const p of s.p) p.add(d); }); const live = [...g.zombies.active]; for (const z of live) g.zombies.release(z); g.player.pitch = -0.7; }, t); await page.waitForTimeout(1800); await shot('n_' + t + '_2loose');
  }
  await ev(() => { window.__game.timeScale = 1; });
}
if (mode === 'crawl') {
  await ev((t) => { const g = window.__game; g.zombies.clear(); window.z = put(t, 0.6, -7); z.speedBase = 1.1; }, process.argv[3] || 'walker'); await page.waitForTimeout(900); await ev(() => { z.speedBase = 1.1; off(z, 'shinR'); });
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(i < 6 ? 90 : 450); await shot('c' + String(i).padStart(2, '0')); }
  await ev(() => { z.damage(9999, 'torso', null, new V(0, 0, -1)); }); await page.waitForTimeout(1500); await shot('c12'); console.log('ok', await ev(() => JSON.stringify({ dead: z.dead, nan: !z.bones.every((b) => Number.isFinite(b.quaternion.x + b.position.x)) })));
}
if (mode === 'gun') for (const gun of (process.argv[3] || 'pistol,smg,rifle,ak,shotgun,dbarrel,sniper,revolver,launcher').split(',')) {
  const r = await ev(async (gun) => { const g = window.__game, W = g.weapons; W.stow = false; W.give(gun); g.zombies.clear(); const out = [];
    for (const zone of ['shinL', 'chest']) { const z = put('walker', 0, -5); z.speedBase = 0.001; z.atkCd = 99; let n = 0; const t0 = g.stats.time; await new Promise((r) => setTimeout(r, 250));
      while (n < 40 && !z.dead && !(zone === 'shinL' && z.legless)) { const p = z.b[zone].getWorldPosition(new V()); if (zone === 'shinL') p.y -= 0.12; const c = g.camera.position, d = p.clone().sub(c); g.player.yaw = Math.atan2(-d.x, -d.z); g.player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); W.ads = 1; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); W.ammo[gun].mag = 5; W.state = 'ready'; W.spreadNow = 0; W._fire(g.player); n++; await new Promise((r) => setTimeout(r, 60)); }
      await new Promise((r) => setTimeout(r, 300)); out.push(`${zone === 'shinL' ? 'leg off after' : 'killed after'} ${n} shots (${z.dead ? 'dead' : z.legless ? 'crawls' : 'stands'}, hp ${Math.round(z.hp)}/${z.maxHp})`); g.zombies.clear(); }
    return out.join('; '); }, gun); console.log(gun.padEnd(9), r);
}
if (mode === 'cost') {
  console.log(await ev(async () => { const g = window.__game; g.zombies.clear(); const L = []; for (let i = 0; i < 12; i++) { const z = put(['walker', 'runner', 'lineman', 'brute'][i % 4], (i % 6 - 2.5) * 1.1, -4 - (i / 6 | 0) * 1.5); z.speedBase = 0.2; L.push(z); }
    const frames = async (n) => { const a = []; let p = performance.now(); for (let i = 0; i < n; i++) { await new Promise((r) => requestAnimationFrame(r)); const q = performance.now(); a.push(q - p); p = q; } a.sort((x, y) => x - y); return { mid: +a[n >> 1].toFixed(1), max: +a[n - 1].toFixed(1) }; };
    await frames(60); const calm = await frames(120), one = []; for (let i = 0; i < 12; i++) { const t = performance.now(); off(L[i], ['shinL', 'farmR', 'thighL', 'uarmR'][(i / 3 | 0) % 4]); const cpu = performance.now() - t; const f = await frames(12); one.push(cpu.toFixed(1) + '/' + f.max); } const after = await frames(150); return JSON.stringify({ calm, 'per limb: script ms/slowest frame': one, after, live: g.zombies.limbs.live.length }); }));
}
console.log(errs.length ? errs.length + ' errors' : 'no errors'); await ctx.close();
