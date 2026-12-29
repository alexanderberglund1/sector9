// does anything still reach the graphics card for the first time during play? Starts a chapter (CH), then shows every zombie type,
// the escort, weapons, a blast, the hold ring and power changes, and prints the slow frames. env CH=ch0|ch1, MAP (survival on that map), PROFILE, PORT
import { chromium } from 'playwright';
const CH = process.env.CH || 'ch1', MAP = process.env.MAP ?? (CH === 'ch1' ? 'marrow' : '');
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1920, height: 1080 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message); }); page.on('console', (m) => { const t = m.text(); if (/^load:|loaded in/.test(t)) console.log(t); else if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(t)) { bad++; console.log(t.slice(0, 300)); } });
await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?${MAP ? 'map=' + MAP : ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 120000, polling: 300 });
await page.addScriptTag({ path: new URL('./perfrec.js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') });
const surv = !!process.env.MAP;
await page.evaluate(([ch, surv]) => { const g = window.__game; g.testMode = true; const t = performance.now(); if (surv) g.startRun('standard'); else g.startChapter(ch, false); console.log('load: start click ' + (performance.now() - t).toFixed(0) + ' ms'); g.player.god = true; g.input.locked = true; g.flashOn = true; g.waves.prepT = 1e9; }, [CH, surv]);
const go = (f, ms, a) => page.evaluate(f, a).then(() => page.waitForTimeout(ms));
await page.waitForTimeout(1500);
for (const t of ['walker', 'runner', 'crawler', 'brute', 'riot', 'screamer', 'patient', 'boss']) await go((t) => { const g = window.__game, P = g.player, s = -Math.sin(P.yaw), c = -Math.cos(P.yaw); for (let i = 0; i < 4; i++) g.spawnZombie(t, P.pos.x + s * (2.5 + i * 2), P.pos.z + c * (2.5 + i * 2), {}, P.pos.y); }, 450, t);
await go(() => { const g = window.__game; for (const z of [...g.zombies.active]) if (!z.decor) z.damage(9999, 'head', z.pos.clone().setY(z.pos.y + 1.6), z.pos.clone().set(1, 0, 0), {}); }, 700);
if (!surv) await go(() => { const g = window.__game, M = g.mission; for (const n of Object.values(M.npcs)) { g.scene.add(n.mesh); n.spawn(g.player.pos.x + 1, g.player.pos.z + 1, {}); n.mesh.position.copy(n.pos); } }, 700);
await go(() => { const g = window.__game; for (const z of ['cur']) for (const k of Object.keys(g.weapons.models)) { g.weapons.give?.(k, true); } }, 500);
await go(() => { const g = window.__game, P = g.player.pos; g.weapons.explode(P.clone().add(P.clone().set(-Math.sin(g.player.yaw) * 6, .5, -Math.cos(g.player.yaw) * 6)), true, {}); }, 900);
if (!surv) { await go(() => { const g = window.__game, M = g.mission; window.__r = M._holdRing({ at: [g.player.pos.x, g.player.pos.z], r: 3 }); }, 400);
  await go(() => { const g = window.__game; g.world.lights.setZonePower(g.level.zoneAt(g.player.pos.x, g.player.pos.z), 'red'); }, 1500); }
const rep = (await page.evaluate(() => window.__perfReport())).split('\n'); console.log(rep.filter((l) => /^ALL/.test(l)).join('\n')); console.log(rep.slice(rep.findIndex((l) => /slowest/.test(l)), rep.findIndex((l) => /slowest/.test(l)) + 14).map((l) => l.slice(0, 420)).join('\n'));
console.log(bad ? 'ERRORS ' + bad : 'no errors'); await ctx.close();
