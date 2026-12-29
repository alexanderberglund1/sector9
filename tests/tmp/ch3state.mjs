// Chapter 3's rules: partial checkpoints of the three jobs, the guard of the cab door, the closed end of the train, leaving in the middle of a cut
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/?map=metro&quality=low');
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms);
const jump = (step) => ev((step) => { const g = window.__game, C = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.radio.clear(); g.mission = new C(g, g.chapter, step, []); g.mission.start(); }, step);
await ev(() => { const g = window.__game; g.testMode = true; g.startChapter('ch3', false); g.player.god = true; g.input.locked = true; });
// 1. two of the three jobs, then a retry from the checkpoint
await jump(2); await wait(600);
await ev(() => { const M = window.__game.mission, s = M.step; for (const k of [0, 2]) M._use(s.points[k], s); }); await wait(700);
await ev(() => window.__game.startChapter('ch3', true)); await wait(900);
console.log('retry  ', JSON.stringify(await ev(() => { const g = window.__game, M = g.mission; return { step: M.i, used: M.step.points.map((p) => p.used), progress: M.objective.prog, markers: M.markers.length, left: M._nearestPoint(Infinity)?.label, power: g.world.lights.zonePower(g.level.zoneAt(55, 32, -8.2)), hollis: M.npc?.pos.toArray().map((v) => +v.toFixed(1)), safe: M.npc?.safe }; })));
await ev(() => { const M = window.__game.mission, s = M.step; M._use(s.points[1], s); }); await wait(2500);
console.log('third  ', JSON.stringify(await ev(() => { const g = window.__game; return { step: g.mission.i, power: g.world.lights.zonePower(g.level.zoneAt(55, 32, -8.2)) }; })));
// 2. nobody steps off the train
await jump(9); await ev(() => { const g = window.__game; g.player.pos.set(37, -8.25, 50.5); g.player.yaw = Math.PI / 2; g.input.keys.add('KeyW'); g.input.keys.add('ShiftLeft'); }); await wait(1800);
console.log('rear   ', JSON.stringify(await ev(() => { const g = window.__game; g.input.keys.clear?.(); g.input.keys.delete('KeyW'); g.input.keys.delete('ShiftLeft'); return g.player.pos.toArray().map((v) => +v.toFixed(2)); })), 'speed', await ev(() => +window.__game.level.ride.speed.toFixed(1)));
// 3. an infected at the cab door hurts Hollis; one at the far end does not
await jump(10); await ev(() => { const g = window.__game; g.player.pos.set(72.5, -8.25, 50.5); g.mission.step.horde.cap = 0; const z = g.spawnZombie('walker', 83.4, 50.5, {}, -8.25); z.update = () => {}; });
await wait(5000); console.log('guard  ', JSON.stringify(await ev(() => { const M = window.__game.mission; M.step.horde.cap = 12; return { hp: M.npc.hp, max: M.npc.maxHp, sub: M.objective.sub }; })));
// 4. back to the menu in the dark: nothing stays behind
await ev(() => { window.__game.player.god = false; }); await jump(6); await wait(1200);
const dark = await ev(() => [window.__game.mission._fade?.style.opacity, window.__game.player.god]); await ev(() => window.__game.toMenu()); await wait(500);
console.log('menu   ', JSON.stringify(dark), JSON.stringify(await ev(() => { const g = window.__game; return { god: g.player.god, riding: document.body.classList.contains('riding'), veil: !!g.mission, speed: g.level.ride.speed, rideSound: !!g.audio._rideV, power: g.world.lights.zonePower(g.level.zoneAt(55, 32, -8.2)) }; })));
console.log(errs.length ? errs.join('\n') : 'no errors'); await ctx.close();
