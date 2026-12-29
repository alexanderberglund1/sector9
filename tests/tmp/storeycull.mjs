// storey culling must be invisible: renders the scene from random spots in every zone with culling on and
// off and compares pixels. Prints the sight table, mismatching views and the load-time cost. env MAP, N
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 480, height: 270 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));   // env GI: reuse one baked file while a layout changes
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'staldric'}&quality=medium${process.env.ARGS || ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 200000, polling: 300 });
const r = await page.evaluate(async ([N, PI, PN]) => {
  const g = window.__game, w = g.world, L = g.level, Z = L.map.zones, R = g.pipeline.renderer; g._render = () => {}; g.update = () => {};
  const t0 = performance.now(); if (L.multi) L.storeySight(); else w._cullStoreys = () => {}; const ms = performance.now() - t0;
  const { WebGLRenderTarget, PerspectiveCamera } = await import('/node_modules/three/build/three.module.js').catch(() => import('three'));
  const W = 240, H = 136, rt = new WebGLRenderTarget(W, H), cam = new PerspectiveCamera(85, W / H, 0.05, 160), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4);
  w.lights._assign = () => {}; for (const l of w.lights.pool) l.intensity = 0; R.shadowMap.autoUpdate = false;
  const shot = (cull, buf) => { w.noStoreyCull = !cull; w.sightMask = 12345; w._cullStoreys(cam.position); if (w.vis) { w.noVis = !cull; w.look(cam); } const sky = cull && L.multi ? (w.sightMask >> 30 & 1) === 1 : true; if (w.sky) { w.sky.mesh.visible = sky; if (w.city) w.city.group.visible = sky; } R.setRenderTarget(rt); R.clear(); R.render(w.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); };
  // the floor mirror: the picture with the reflection drawn with and without culling
  const mrt = new WebGLRenderTarget(W, H, { type: 1016, generateMipmaps: true, minFilter: 1008 }); g.refl.band = L.multi ? 0.08 : 1e9;
  const mirror = (cull, buf, y) => { w.noStoreyCull = !cull; w.sightMask = 12345; w._cullStoreys(cam.position); g.refl.planeY = y;
    if (w.vis) { w.noVis = !cull; w.look(cam, y); } g.refl.render(R, w.scene, cam, mrt); w.noVis = true; w.look(cam); R.setRenderTarget(rt); R.clear(); R.render(w.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); };
  const bad = []; let n = 0, once = 0;
  for (let i = PI; i < Z.length; i += PN) for (let k = 0; k < N; k++) {
    const zn = Z[i], f = zn.f || 0, x = zn.x0 + 0.3 + Math.random() * (zn.x1 - zn.x0 - 0.6), z = zn.z0 + 0.3 + Math.random() * (zn.z1 - zn.z0 - 0.6);
    if (L.cell(Math.floor(x), Math.floor(z), f) !== 1) continue;
    // no closer to a wall than a player's eyes get (nearer than the near plane, any camera looks through it)
    if ([[.22, .22], [-.22, .22], [.22, -.22], [-.22, -.22]].some(([a, b]) => { const c = L.cell(Math.floor(x + a), Math.floor(z + b), f); return c !== 1 && c !== 2; })) continue;
    cam.position.set(x, L.floorH(x, z, f) + 1.0 + Math.random() * 0.8, z); cam.rotation.set((Math.random() - 0.5) * 1.2, Math.random() * 6.28, 0, 'YXZ'); cam.updateMatrixWorld();
    shot(true, A); shot(false, B); n++;
    let d = 0; for (let q = 0; q < A.length; q += 4) if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) > 6) d++;
    if (w.vis && k % 2 === 0) { const y = L.base[f]; mirror(true, A, y); mirror(false, B, y); n++; let m = 0, mx = 0; for (let q = 0; q < A.length; q += 4) { const v = Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]); if (v > 6) m++; mx = Math.max(mx, v); } if (m > 2) bad.push(['MIRROR ' + zn.key, m, mx, cam.position.toArray().map((v) => +v.toFixed(2)), +cam.rotation.y.toFixed(2)]); }
    if (d > 2) { shot(true, A); shot(false, B); let e = 0; for (let q = 0; q < A.length; q += 4) if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) > 6) e++; if (e <= 2) { once++; d = 0; } }   // a one-off (a texture still loading) is not a culling fault
    if (d > 2) bad.push([zn.key, d, cam.position.toArray().map((v) => +v.toFixed(2)), +cam.rotation.y.toFixed(3), +cam.rotation.x.toFixed(3), w.vis ? w.vis.names[w.vis.nodeAt(cam.position.x, cam.position.y, cam.position.z)] : '']);
  }
  return { ms, n, once, bad, table: !L.multi ? [] : Z.map((zn, i) => zn.key + ':' + [0, 1, 2, 3].filter((b) => w.sight[i] >> b & 1).join('') + (w.sight[i] >> 30 & 1 ? 'S' : '')) };
}, [+(process.env.N || 30), ...(process.env.PART || '0/1').split('/').map(Number)]);
console.log(r.once + ' one-off differences'); console.log(`storeySight ${r.ms.toFixed(0)} ms; ${r.n} views, ${r.bad.filter((b) => !b[0].startsWith('MIRROR')).length} differ; floor reflection at wall feet: ${r.bad.filter((b) => b[0].startsWith('MIRROR')).length} (expected: light no longer leaks from behind the wall)`); console.log(r.table.join(' ')); for (const b of r.bad.sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(JSON.stringify(b));
await ctx.close();
