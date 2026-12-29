// Tess Hollis in the game: standing, walking behind you, afraid, sitting in the helicopter. test-shots/nu_*.png. env GI
import { chromium } from 'playwright'; import fs from 'fs';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message); }); page.on('console', (m) => { const t = m.text(); if (/model z_nurse|nurse/i.test(t) || (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(t))) { bad++; console.log('[console]', t.slice(0, 400)); } });
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ body: fs.readFileSync(process.env.GI), contentType: 'application/json' }));
await page.goto('http://127.0.0.1:5173/?map=staldric'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startChapter('ch2', false); g.input.locked = true; g.player.god = true; });
await page.addStyleTag({ content: '#hud{display:none!important}' }); await page.waitForTimeout(1500);
const set = (o) => page.evaluate((o) => { const g = window.__game, M = g.mission, n = M.npcs.hollis || Object.values(M.npcs)[0], P = g.player; window.__n = n; if (!n.active) { g.scene.add(n.mesh); n.spawn(o.n[0], o.n[2], {}); }
  clearInterval(window.__hold); g.weapons.stow = true; g.flashOn = o.flash ?? true; window.__hold = setInterval(() => { n.pos.set(...o.n); n.yaw = o.nyaw ?? 0; n.vel?.set(0, 0, 0); if (o.mode) n.mode = o.mode; P.pos.set(...o.p); P.vel.set(0, 0, 0); P.yaw = o.yaw; P.pitch = o.pitch ?? 0; for (const z of [...g.zombies.active]) if (!z.decor) g.zombies.release?.(z), g.zombies.active.splice(g.zombies.active.indexOf(z), 1); }, 8); }, o);
const shot = async (n, o, ms = 1400) => { await set(o); await page.waitForTimeout(ms); await page.screenshot({ path: `test-shots/nu_${n}.png` }); };
const X = 40, Z = 22.9;
await page.evaluate(() => { const g = window.__game; g.weapons.explLight.color.set(0xfff0e0); setInterval(() => { const c = g.camera.position; g.weapons.setFire(c.clone().setY(c.y + 0.5), 14, 9); }, 30); });
await shot('front', { n: [X, 0, Z], p: [X, 0, Z + 2.2], yaw: 0, pitch: -0.3 });
await shot('face', { n: [X, 0, Z], p: [X + 0.12, 0, Z + 0.8], yaw: 0.15, pitch: 0.0 });
await shot('side', { n: [X, 0, Z + 0.6], p: [X + 1.6, 0, Z + 1.8], yaw: 0.93, pitch: -0.3 });
await shot('back', { n: [X, 0, Z + 1.8], p: [X, 0, Z - 0.4], yaw: Math.PI, pitch: -0.3 });
await shot('sit', { n: [X, 0.5, Z], mode: 'ride', p: [X + 0.9, 0, Z + 1.7], yaw: 0.5, pitch: -0.45 });
await page.evaluate(() => { clearInterval(window.__hold); const g = window.__game, n = window.__n; n.mode = 'follow'; g.player.pos.set(33, 0, 24); g.player.yaw = -Math.PI / 2; n.pos.set(41, 0, 24.3); g.mission.npc = n; });
for (let i = 0; i < 4; i++) { await page.waitForTimeout(450); await page.screenshot({ path: `test-shots/nu_walk${i}.png` }); }
console.log(bad ? 'ERRORS ' + bad : 'no errors'); await ctx.close();
