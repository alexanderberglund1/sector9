// what the main pass draws from a view: visible static meshes grouped by material
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('http://127.0.0.1:5173/?map=' + (process.env.MAP || 'marrow'));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
const [x, z, yaw] = JSON.parse(process.env.AT || '[150,110,0.8]');
const r = await page.evaluate(async ([x, z, yaw]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 1e9;
  const P = g.player; P.pos.set(x, 0, z); P.yaw = yaw; P.pitch = -0.05;
  await new Promise((r) => setTimeout(r, 1000));
  const THREE = await import('three');
  const cam = g.camera; cam.updateMatrixWorld();
  const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const by = {}, dist = { '<20': 0, '20-40': 0, '40-70': 0, '>70': 0 }; let n = 0, all = 0, small = 0;
  const names = new Map(); for (const [k, m] of Object.entries(g.world.mats)) if (m && m.uuid) names.set(m.uuid, k);
  for (const [k, grp] of Object.entries(g.world.mats)) if (grp && !grp.uuid && typeof grp === 'object') for (const [k2, m] of Object.entries(grp)) if (m?.uuid) names.set(m.uuid, k + '.' + k2);
  g.scene.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.layers.test(cam.layers)) return; all++;
    const bs = o.geometry.boundingSphere; if (!bs) return;
    const s = bs.clone().applyMatrix4(o.matrixWorld); if (!fr.intersectsSphere(s)) return;
    n++; const nm = names.get(o.material.uuid) || o.material.name || o.material.type; by[nm] = (by[nm] || 0) + 1;
    const d = s.center.distanceTo(cam.position); dist[d < 20 ? '<20' : d < 40 ? '20-40' : d < 70 ? '40-70' : '>70']++;
    if (o.geometry.index && o.geometry.index.count < 300) small++;
  });
  return { all, visible: n, small, dist, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 30), materials: Object.keys(by).length };
}, [x, z, yaw]);
console.log(JSON.stringify(r, null, 0));
await ctx.close();
