// deterministic zombie rig for A/B: seeded Math.random, frozen stage clock, white key light
import { chromium } from 'playwright';
const tag = process.argv[2] || 'x';
const br = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await br.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => { let s = 12345; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; });
await page.goto('http://127.0.0.1:5173/?map=sector9', { waitUntil: 'commit' });
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.addStyleTag({ content: '#menu,#hud{display:none!important}' });
for (const [k, look] of [['a', 0], ['b', 1]]) for (const seed of [1, 2, 3]) {
  await page.evaluate(async ([look, seed]) => {
    const g = window.__game, S = g.stage, z = S.z;
    const m = await import('/src/zombies/zmaterial.js');
    let s = seed * 7919; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    m.randomizeLook(z.material, 'walker', rnd);
    S.t = 25; const u = S.update.bind(S);
    S.update = (dt) => { S.t = 25 - dt; S.lookT = 99; S.look = look; u(dt); if (true) { g.flash.color.setHex(0xffffff); g.flash.intensity = 900; const c = g.camera.position; g.flash.position.set(c.x, c.y + 0.4, c.z); g.flash.target.position.set(z.pos.x, 1.2, z.pos.z); g.flash.target.updateMatrixWorld(); g.flashDir.copy(g.flash.target.position).sub(g.flash.position).normalize(); g.pipeline.params.maxE = 1.6; } };
  }, [look, seed]);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-shots/zab_${tag}_${k}${seed}.png`, clip: { x: 640, y: 0, width: 640, height: 720 } });
}
await br.close();
