// close-ups of the people of chapter 4: Reyes at the sandbags, Okoye in her chair, Hollis, and how they stand on the pier. STEP=,POS=,  VIEWS=name:x,y,z:lx,ly,lz;...
import { chromium } from 'playwright';
const E = process.env, ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' ')));
await page.goto('http://127.0.0.1:5173/?map=pier9'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 400000, polling: 300 });
for (const seg of E.VIEWS.split('|')) {
  const [step, ...vs] = seg.split(';');
  await page.evaluate((i) => { const g = window.__game; g.testMode = true; if (g.state !== 'playing') g.startChapter('ch4', false); g.player.god = true; g.input.locked = true; g.flashOn = false; const C = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.mission = new C(g, g.chapter, i, []); g.mission.start(); g.zombies.update = ((u) => u)(g.zombies.update); }, +step); await page.waitForTimeout(3500);
  for (const v of vs) { const [n, p, a] = v.split(':'); await page.evaluate(([p, a]) => { const g = window.__game, P = g.player; clearInterval(window.__h); g.weapons.stow = true; window.__h = setInterval(() => { P.vel.set(0, 0, 0); P.pos.set(p[0], p[1] - 1.62, p[2]); P.yaw = Math.atan2(-(a[0] - p[0]), -(a[2] - p[2])); P.pitch = Math.atan2(a[1] - p[1], Math.hypot(a[0] - p[0], a[2] - p[2])); for (const z of g.zombies.active) z.mesh.visible = false; }, 4); }, [p.split(',').map(Number), a.split(',').map(Number)]); await page.waitForTimeout(700); await page.screenshot({ path: `test-shots/who_${n}.png` }); }
}
console.log(errs.length ? errs.slice(0, 6).join('\n') : 'no errors'); await ctx.close();
