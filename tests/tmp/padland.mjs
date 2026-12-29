// Dustoff Two sets down while you stand, or run, on its landing spot: nobody may end up inside the hull, and boarding still works
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://127.0.0.1:5173/?map=staldric'); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 });
for (const [name, x, z, key] of [['middle', 25.2, 32, null], ['nose', 25.3, 28.2, null], ['tail', 25.1, 38.5, null], ['left', 24.4, 31.2, null], ['running about', 25.2, 32, 'KeyW']]) {
  const r = await page.evaluate(async ([x, z, key]) => {
    const g = window.__game; g.testMode = true; if (g.mission) g.toMenu(); g.startChapter('ch2', false); g.player.god = true; g.input.locked = true; g.freezeAI = true;
    const C = g.mission.constructor; g.mission.dispose(); g.zombies.clear(); g.mission = new C(g, g.chapter, 14, []); g.mission.start(); const P = g.player, y = g.level.base[3];
    P.pos.set(x, y, z); const n = g.mission.npc; if (n) n.pos.set(x + 0.7, y, z + 0.4); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const H = g.mission.heli; H.arrive(9); if (key) { g.input.keys.add(key); }
    let jump = 0, last = P.pos.clone(); while (H.state === 'in') { await new Promise(requestAnimationFrame); if (key) P.yaw += 0.03; jump = Math.max(jump, P.pos.distanceTo(last)); last.copy(P.pos); }
    await wait(300); if (key) g.input.keys.delete(key);
    const rel = (p) => [p.x - H.land.x, p.z - H.land.z].map((v) => +v.toFixed(2)), inside = (p) => { const [a, b] = rel(p); return (Math.abs(a) < 1.15 && b > -4.3 && b < 2.6) || (Math.abs(a) < 0.4 && b >= 2.6 && b < 8.8); };
    return { player: rel(P.pos), inside: inside(P.pos), nurse: n && rel(n.pos), nInside: n && inside(n.pos), biggestStep: +jump.toFixed(2) };
  }, [x, z, key]);
  console.log(name.padEnd(14), JSON.stringify(r)); await page.screenshot({ path: `test-shots/pad_${name.split(' ')[0]}.png` });
}
await ctx.close();
