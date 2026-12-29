// which object does the culling hide that this view should show? env MAP, VIEWS json [[x, y, z, yaw, pitch]] (camera, as storeycull prints them)
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 480, height: 270 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));   // env GI: reuse one baked file
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'staldric'}&quality=medium`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
const r = await page.evaluate(async (views) => {
  const g = window.__game, w = g.world, L = g.level, R = g.pipeline.renderer; g._render = () => {}; g.update = () => {};
  const { WebGLRenderTarget, PerspectiveCamera, Box3 } = await import('/node_modules/three/build/three.module.js').catch(() => import('three'));
  const W = 240, H = 136, rt = new WebGLRenderTarget(W, H), cam = new PerspectiveCamera(85, W / H, 0.05, 160), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), out = [];
  w.lights._assign = () => {}; for (const l of w.lights.pool) l.intensity = 0; R.shadowMap.autoUpdate = false;
  const draw = (buf) => { R.setRenderTarget(rt); R.clear(); R.render(w.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); };
  const diff = () => { let d = 0; for (let q = 0; q < A.length; q += 4) if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) > 6) d++; return d; };
  const set = (cull) => { w.noStoreyCull = !cull; w.sightMask = 12345; w._cullStoreys(cam.position); w.noVis = !cull; w.look(cam); };
  for (const [x, y, z, yaw, pitch] of views) {
    cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld();
    const all = []; set(false); w.scene.traverse((o) => { if (o.isMesh || o.isGroup) all.push([o, o.visible]); }); draw(B);
    set(true); draw(A); const base = diff(), hid = all.filter(([o, v]) => v && !o.visible).map(([o]) => o), who = [];
    for (const o of hid) { o.visible = true; draw(A); o.visible = false; const d = diff(); if (d < base) { const b = new Box3().setFromObject(o); const s = [...w.vis.sets.values()].find((s) => s.items.includes(o)); who.push([base - d, o.material?.name || o.type, b.min.toArray().map((v) => +v.toFixed(1)), b.max.toArray().map((v) => +v.toFixed(1)), s ? s.nodes.map((n) => w.vis.names[n]).join() : 'by storey ' + o.userData.storey]); } }
    out.push({ at: [x, y, z], base, hidden: hid.length, mask: (w.sightMask >>> 0).toString(2), seen: w.vis.names.filter((n, i) => w.vis.seen[i]).join(' '), who: who.sort((a, b) => b[0] - a[0]).slice(0, 6) });
  }
  return out;
}, JSON.parse(process.env.VIEWS));
for (const o of r) console.log(JSON.stringify(o));
await ctx.close();
