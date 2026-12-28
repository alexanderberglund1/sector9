import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => {
  const g = window.__game; g.testMode = true; g.startChapter('ch0', false); g.player.god = true; g.input.locked = true;
  const M = g.mission; while (M.step && !/GENERATOR A/.test(M.step.obj)) M._next();
  for (const p of M.step.points) M._use(p, M.step);
  await new Promise((r) => setTimeout(r, 1500));
  const bp = M.step ? null : null;
  const out = [];
  g.scene.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const m = o.material; if (!m || !m.color) return;
    const e = m.emissive, c = m.color;
    const greenish = (e && e.g > 0.3 && e.g > e.r * 1.3 && (m.emissiveIntensity || 0) > 0.05) || (m.isMeshBasicMaterial && c.g > c.r * 1.3) || (m.type === 'ShaderMaterial');
    if (!greenish) return;
    const p = o.getWorldPosition(new o.position.constructor());
    out.push({ name: o.name, type: m.type, mname: m.name, pos: [p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1)], parent: o.parent?.name, ud: Object.keys(o.userData || {}).join(',') });
  });
  return out.filter((o) => +o.pos[2] > 28 && +o.pos[0] < 18).slice(0, 30);
});
console.log(JSON.stringify(r, null, 1));
await ctx.close();
