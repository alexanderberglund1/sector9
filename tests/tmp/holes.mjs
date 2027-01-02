// holes in a map: from many places a player can stand, every one-sided surface seen from behind is painted red. Pictures of the worst. env: MAP PORT TAG STEP
import { chromium } from 'playwright';
const E = process.env, map = E.MAP || 'pier9', ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${E.PORT || 5173}/?map=${map}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 300 });
const res = await page.evaluate(async (step) => {
  const T = await import('three'), g = window.__game, L = g.level, R = g.pipeline.renderer, S = g.scene || g.world.scene; g.state = 'test';
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xffffff, fog: false, toneMapped: false }); mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor = gl_FrontFacing ? vec4(0.,0.,1.,1.) : vec4(1.,0.,0.,1.);'); };
  const hid = []; S.traverse((o) => { if (!o.visible) return; const m = [].concat(o.material || []); if (o.isSprite || o.isPoints || o.isLine || o.isSkinnedMesh || (o.isMesh && m.some((q) => q.side !== T.FrontSide || q.transparent || q.isShaderMaterial))) { o.visible = false; hid.push(o); } });
  g.weapons.root.visible = false; const w = 240, h = 135, rt = new T.WebGLRenderTarget(w, h), cam = new T.PerspectiveCamera(75, w / h, 0.1, 120), buf = new Uint8Array(w * h * 4), out = []; let n = 0; cam.layers.enableAll();
  const bg = S.background, oc = new T.Color(); R.getClearColor(oc); S.background = null; S.overrideMaterial = mat; const ac = R.autoClear; R.autoClear = true;
  for (let z = 1; z < L.D - 1 || z < (L.map.D || 200); z += step) { if (z > 400) break; for (let x = 1; x < (L.W || L.map.W || 200); x += step) {
    if (!L.inside(x, z)) continue; for (let f = 0; f < L.F; f++) { const zi = L.zoneOf(x, z, f); if (zi < 0 || L.cell(x, z, f) !== 1 && !L.walkable(x, z, f)) continue; if (!L.walkable(x, z, f)) continue;
    const y = L.floorH(x + 0.5, z + 0.5, f); { const q = new T.Vector3(x + 0.5, y, z + 0.5); L.collide(q, 0.36, 1.75); if (Math.hypot(q.x - x - 0.5, q.z - z - 0.5) > 0.03) continue; }   // you cannot stand here
    cam.position.set(x + 0.5, y + 1.62, z + 0.5);
    for (let k = 0; k < 6; k++) { cam.rotation.set(0, k * Math.PI / 3, 0, 'YXZ'); cam.updateMatrixWorld(); R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); n++; let c = 0, sx = 0, sy = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i] > 200 && buf[i + 2] < 50) { c++; sx += (i / 4) % w; sy += (i / 4 / w) | 0; } if (c > 25) out.push({ c, x, z, y: +y.toFixed(1), k, px: Math.round(sx / c), py: Math.round(sy / c) }); } } } }
  R.setRenderTarget(null); S.overrideMaterial = null; S.background = bg; R.autoClear = ac; for (const o of hid) o.visible = true; return { n, out };
}, +(E.STEP || 5));
const o = res.out.sort((a, b) => b.c - a.c); console.log('views', res.n, 'with a back side', o.length, 'red pixels', o.reduce((s, q) => s + q.c, 0)); console.log(o.slice(0, 14).map((q) => JSON.stringify(q)).join('\n'));
await page.evaluate(() => { const g = window.__game; g.state = 'menu'; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; g.weapons.root.visible = false; document.querySelector('#hud').style.display = 'none'; });
const seen = []; let i = 0; for (const q of o) { if (seen.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 9 && s.k === q.k)) continue; seen.push(q); await page.evaluate((q) => { const P = window.__game.player; clearInterval(window.__h); window.__h = setInterval(() => { P.vel.set(0, 0, 0); P.pos.set(q.x + 0.5, q.y, q.z + 0.5); P.yaw = q.k * Math.PI / 3; P.pitch = 0; }, 8); }, q); await page.waitForTimeout(450); await page.screenshot({ path: `test-shots/hole_${E.TAG || 'a'}_${i}.png` }); if (++i >= 9) break; }
await ctx.close();
