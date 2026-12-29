// is the picture the same with two sets of url flags? Renders the static scene from the same random spots in both and compares.
// node abpic.mjs "<flags A>" "<flags B>"   env MAP, N (views), PROFILE, SAVE=prefix (writes the worst views)
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
const [a = '', b = '&nofam'] = process.argv.slice(2), N = +(process.env.N || 60), out = [];
for (const [i, args] of [a, b].entries()) {
  const ctx = await chromium.launchPersistentContext((process.env.PROFILE || 'test-profile') , { headless: true, viewport: { width: 960, height: 540 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) console.log(m.text().slice(0, 400)); });
  await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'marrow'}&quality=medium${args}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 120000, polling: 300 });
  out[i] = await page.evaluate(async ([N]) => { const g = window.__game, w = g.world, L = g.level, Z = L.map.zones, R = g.pipeline.renderer; g._render = () => {}; g.update = () => {}; await new Promise((r) => setTimeout(r, 300));
    const { WebGLRenderTarget, PerspectiveCamera } = await import('/node_modules/three/build/three.module.js'), W = 480, H = 270, rt = new WebGLRenderTarget(W, H), cam = new PerspectiveCamera(85, W / H, 0.05, 160), buf = new Uint8Array(W * H * 4);
    w._cullStoreys = () => {}; w.noVis = true; w.lights._assign = () => {}; R.shadowMap.autoUpdate = false; g.zombies.clear(); for (const o of w.scene.children) if (o.isGroup && o.name === 'stage') o.visible = false;
    let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, res = []; const lamp = w.lights.pool; lamp.forEach((l, i) => { l.castShadow = l.castShadow; l.intensity = 0; }); if (g.stage) for (const v of Object.values(g.stage)) if (v?.isLight) v.intensity = 0;
    for (let k = 0; res.length < N; k++) { const zn = Z[(k * 7) % Z.length], f = zn.f || 0, x = zn.x0 + 0.4 + rnd() * (zn.x1 - zn.x0 - 0.8), z = zn.z0 + 0.4 + rnd() * (zn.z1 - zn.z0 - 0.8), yaw = rnd() * 6.28, p = (rnd() - .5) * .9; if (L.cell(Math.floor(x), Math.floor(z), f) !== 1) continue; const y = L.floorH(x, z, f) + 1.6;
      cam.position.set(x, y, z); cam.rotation.set(p, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); lamp[0].position.set(x, y, z); lamp[0].target.position.set(x - Math.sin(yaw) * 5, y - .6, z - Math.cos(yaw) * 5); lamp[0].angle = .7; lamp[0].distance = 40; lamp[0].intensity = 90; lamp[0].color.set(0xffffff); lamp[0].target.updateMatrixWorld(); lamp[0].updateMatrixWorld(); w.look(cam); R.setRenderTarget(rt); R.clear(); R.render(w.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf);
      let q = ''; for (let i = 0; i < buf.length; i += 8192) q += String.fromCharCode(...buf.subarray(i, i + 8192)); res.push({ at: [zn.key, +x.toFixed(2), +y.toFixed(2), +z.toFixed(2), +yaw.toFixed(3), +p.toFixed(3)], q: btoa(q), calls: R.info.render.calls }); }
    return res; }, [N]);
  await ctx.close();
}
let bad = 0, worst = []; const W = 480, H = 270; let mean = 0;
out[0].forEach((v, k) => { const A = Buffer.from(v.q, 'base64'), B = Buffer.from(out[1][k].q, 'base64'); let d = 0, m = 0, lum = 0; for (let i = 0; i < A.length; i += 4) { const e = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (e > 3) d++; if (e > m) m = e; lum += A[i + 1]; } mean += lum / (W * H) / out[0].length; if (d > 12) bad++; worst.push([d, m, k, v.at]); });
worst.sort((p, q) => q[0] - p[0]);
console.log(`${out[0].length} views (mean brightness ${mean.toFixed(0)}), ${bad} differ; draws ${out[0].reduce((s, v) => s + v.calls, 0)} vs ${out[1].reduce((s, v) => s + v.calls, 0)}`); for (const w of worst.slice(0, 8)) console.log(JSON.stringify(w));
if (process.env.SAVE) for (const [, , k] of worst.filter((w) => !process.env.K || process.env.K.split(',').includes(String(w[2]))).slice(0, 4)) for (const i of [0, 1]) { writeFileSync(`${process.env.SAVE}_${k}_${i}.raw`, Buffer.from(out[i][k].q, 'base64')); }
