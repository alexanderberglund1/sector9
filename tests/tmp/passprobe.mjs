// what each pass draws from one view: calls per pass, rooms in sight, top materials. env MAP, AT=[x,y,z,yaw,pitch], SHOT
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
if (process.env.GI) await page.route('**/gi/gi_*.json', (r) => r.fulfill({ path: process.env.GI, contentType: 'application/json' }));
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'staldric'}&quality=high${process.env.URLQ || ''}`);
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 100000, polling: 300 });
for (const at of JSON.parse(process.env.AT || '[[15,0,34.5,-1.2,-0.1]]')) {
  const r = await page.evaluate(async ([x, y, z, yaw, pitch]) => {
    const g = window.__game, w = g.world; if (g.state === 'menu') { g.testMode = true; g.startRun('standard'); g.input.locked = true; g.waves.prepT = 1e9; g.player.god = true; g.flashOn = true; }
    const P = g.player; P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; await new Promise((r) => setTimeout(r, 900));
    const names = new Map(); const reg = (o, p) => { for (const [k, m] of Object.entries(o)) if (m?.uuid && m.isMaterial) names.set(m.uuid, p + k); else if (m && typeof m === 'object' && !m.isTexture && !m.uuid && p.length < 20) reg(m, p + k + '.'); }; reg(w.mats, '');
    const R = g.pipeline.renderer, out = { passes: [] }, orig = R.render, rbd = R.renderBufferDirect; let cur = null;
    R.renderBufferDirect = function (c, s, geo, mat, o, gr) { if (cur) { const k = c.isOrthographicCamera && mat.isShaderMaterial ? 'post' : mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial ? 'shadow' : names.get(mat.uuid) || mat.name || mat.type; cur.by[k] = (cur.by[k] || 0) + 1; cur.n++; } return rbd.apply(this, arguments); };
    R.render = function (s, c) { const p = cur; if (s === g.scene) { cur = { n: 0, by: {}, t: performance.now(), cam: c === g.camera ? 'main' : c === g.weapons.vmCam ? 'vm' : 'refl' }; } orig.apply(this, arguments); if (s === g.scene) { cur.t = +(performance.now() - cur.t).toFixed(2); cur.top = Object.entries(cur.by).sort((a, b) => b[1] - a[1]).slice(0, 14).map((e) => e.join(' ')).join(', '); cur.kinds = Object.keys(cur.by).length; delete cur.by; out.passes.push(cur); cur = p; } };
    g._render(0.016); R.render = orig; R.renderBufferDirect = rbd;
    if (w.vis) { const V = w.vis, nm = (s) => V.names.filter((_, i) => s[i]).join(' '); out.main = nm(V.seen); out.mirror = nm(V.seen2); out.sets = V.sets.size; }
    out.staticMeshes = w.staticGroup.children.length; let n = 0; g.scene.traverse(() => n++); out.objects = n;
    return out;
  }, at);
  console.log(JSON.stringify(r, null, 1));
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
}
await ctx.close();
