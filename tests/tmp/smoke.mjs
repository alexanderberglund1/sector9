// gameplay smoke: a real wave, mixed kills (head, legs, explosive), then check every ragdoll settled sanely
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 0.5; });
await page.waitForTimeout(9000);
const r = await page.evaluate(async () => {
  const g = window.__game, P = g.player; const T = P.pos.constructor;
  let kills = 0; const zones = ['head', 'torso', 'legs'];
  for (let k = 0; k < 6; k++) {
    for (const z of g.zombies.active) {
      if (z.dead || z.decor) continue;
      const dir = new T().subVectors(z.pos, P.pos).setY(0).normalize();
      const ex = kills % 4 === 3;
      z.damage(z.hp + 5, ex ? 'torso' : zones[kills % 3], z.pos.clone().setY(1.2), dir, ex ? { explosive: true, force: 2 } : {});
      kills++;
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  await new Promise((r) => setTimeout(r, 5500));
  const bad = [];
  let rags = 0, asleep = 0;
  for (const z of g.zombies.active) {
    if (!z.rag) continue; rags++; if (z.rag.asleep) asleep++;
    const p = z.rag.p; for (let i = 0; i < p.length / 3; i++) { const y = p[i * 3 + 1]; if (!(y > -0.3 && y < 4) || !isFinite(p[i * 3])) { bad.push([z.type, i, y]); break; } }
    const h = z.b.hips.getWorldPosition(new T()); if (h.distanceTo(z.pos) > 6) bad.push([z.type, 'hips far', h.distanceTo(z.pos).toFixed(1)]);
  }
  return { kills, rags, asleep, bad, fps: g.fps ?? null };
});
console.log(JSON.stringify(r));
console.log(errs.length ? errs.slice(0, 10).join('\n') : 'no console errors');
await ctx.close();
