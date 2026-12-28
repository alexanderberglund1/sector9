// Ragdoll debug: compares particles against the bone positions they drive.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
if (process.env.NOH) await page.addInitScript(() => { window.__noh = 1; });
if (process.env.LOC) await page.addInitScript((l) => { window.__loc = l; }, process.env.LOC.split(',').map(Number));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async (type) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.waves.prepT = 1e9; g.player.god = true;
  await new Promise((r) => setTimeout(r, 1000)); if (window.__noh) { const m = await import('/src/zombies/ragdoll.js'); m.Ragdoll.noHinge = true; }
  const L = window.__loc || [27, 27.5]; const z = g.spawnZombie(type, L[0], L[1], {}); z.state = 'chase'; z.stateT = 9; z.yaw = -Math.PI / 2;
  await new Promise((r) => setTimeout(r, 500));
  z.damage(z.hp + 5, 'torso', z.pos.clone().setY(1.3), z.pos.clone().set(1, 0, 0), {});
  const NAMES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'skull', 'shL', 'elL', 'wrL', 'tipL', 'shR', 'elR', 'wrR', 'tipR', 'hipL', 'knL', 'anL', 'toL', 'hipR', 'knR', 'anR', 'toR'];
  const pairs = [['pelvis', 'hips'], ['chest', 'chest'], ['head', 'head'], ['elL', 'farmL'], ['wrL', 'handL'], ['knL', 'shinL'], ['anL', 'footL'], ['elR', 'farmR'], ['knR', 'shinR']];
  const log = [];
  for (let k = 0; k < 12; k++) {
    await new Promise((r) => setTimeout(r, 150));
    const R = z.rag, row = { t: +R.t.toFixed(2), asleep: R.asleep, err: {} };
    for (const [n, b] of pairs) {
      const j = NAMES.indexOf(n); const v = z.b[b].getWorldPosition(z.pos.clone());
      row.err[n] = +Math.hypot(R.p[j * 3] - v.x, R.p[j * 3 + 1] - v.y, R.p[j * 3 + 2] - v.z).toFixed(3);
    }
    row.pelvis = [R.p[0], R.p[1], R.p[2]].map((v) => +v.toFixed(2));
    log.push(row);
  }
  return log;
}, process.argv[2] || 'walker');
for (const l of r) console.log(JSON.stringify(l));
await ctx.close();
