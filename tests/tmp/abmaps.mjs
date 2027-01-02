// Has a change to shared code altered the other maps? Fingerprints each map on two servers: 5173 (working copy) and PORT2 (a worktree of HEAD).
// env: MAPS, PORT2, PROFILE
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errs = [], run = async (port, map) => {
  const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(`${port} ${map} ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(`${port} ${map} ${m.text().slice(0, 200)}`); });
  await page.goto(`http://127.0.0.1:${port}/?map=${map}&quality=high`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 250 });
  const r = await page.evaluate(async () => {
    const g = window.__game, L = g.level, h = (a) => { let x = 2166136261; for (let i = 0; i < a.length; i++) x = Math.imul(x ^ Math.round(a[i] * 1000), 16777619); return (x >>> 0).toString(16); };
    g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; const P = g.player; g.flow.goal = [-1, -1, -1]; g.flow.maskVer = -1; g.flow.update(P.pos.x, P.pos.z, L.multi ? L.floorAt(P.pos.x, P.pos.y, P.pos.z) : 0);
    await new Promise((f) => setTimeout(f, 1200)); let tri = 0, nm = 0; g.scene.traverse((o) => { if (o.isMesh && o.geometry?.index && !o.isInstancedMesh && !o.isSkinnedMesh) { tri += o.geometry.index.count / 3; nm++; } });
    const p = g.pipeline.params; return { boxes: L.boxes.length, cells: h(L.cells), mask: h(g.flow.mask), dist: h(Array.from(g.flow.dist, (v) => (isFinite(v) ? v : -1))), links: g.flow.links || 0, gi: g.world.gi.hashKey(g.world.lights.fixtures), tri: Math.round(tri), meshes: nm, budget: g.world.lights.shadowBudget, prog: g.pipeline.renderer.info.programs.length, par: [p.key, p.maxE, p.density, p.far || 0, +!!p.keepDepth], water: !!g.world.water, rain: !!g.world.rain };
  });
  await page.close(); return r;
};
for (const map of (process.env.MAPS || 'sector9,marrow,staldric,metro').split(',')) { const [a, b] = [await run(5173, map), await run(process.env.PORT2 || 5181, map)]; const diff = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])); console.log(map, diff.length ? 'DIFFERS ' + diff.map((k) => `${k}: now ${JSON.stringify(a[k])} was ${JSON.stringify(b[k])}`).join('; ') : 'same', JSON.stringify(a)); }
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await ctx.close();
