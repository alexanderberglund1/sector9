// which object is drawn at a pixel: hides one object after another and looks whether the spot changes. env: POS='x,y,z,yaw,pitch', PX='x,y', MAP, PROFILE
import { chromium } from 'playwright';
const E = process.env, [x, y, z, yaw, pitch] = E.POS.split(',').map(Number), [px, py] = E.PX.split(',').map(Number), ctx = await chromium.launchPersistentContext(E.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:5173/?map=${E.MAP || 'pier9'}&quality=high`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 90000, polling: 250 });
console.log(JSON.stringify(await page.evaluate(async ([x, y, z, yaw, pitch, px, py]) => {
  const g = window.__game, P = g.player; g.testMode = true; g.startRun('standard'); g.input.locked = true; P.god = true; g.waves.prepT = 1e9; if (g.world.storm) g.world.storm.hold = true; P.pos.set(x, y, z); P.yaw = yaw; P.pitch = pitch; await new Promise((f) => setTimeout(f, 1500)); P.yaw = yaw; P.pitch = pitch; await new Promise((f) => setTimeout(f, 200));
  const R = g.pipeline.renderer, cam = g.camera, rt = new g.world.rain.rt.constructor(1280, 720, { type: 1015 }); g.loopOff = true; const px4 = new Uint16Array(4 * 81), F = new Float32Array(4 * 81);
  const read = () => { R.setRenderTarget(rt); R.clear(); R.render(g.scene, cam); const t = F; R.readRenderTargetPixels(rt, px - 4, 720 - py - 5, 9, 9, t); R.setRenderTarget(null); return Array.from(t); };
  const base = read(), again = read(), dif = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0), noise = dif(base, again), out = [];
  const list = []; g.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) list.push(o); });
  for (const o of list) { o.visible = false; const d = dif(base, read()); o.visible = true; if (d > noise * 2 + 0.02) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, up = []; let q = o; while (q) { up.push(q.name || q.type); q = q.parent; } out.push([d, up.join('<'), o.material.type, o.material.color?.getHexString?.(), b.min.toArray().map(Math.round) + ' to ' + b.max.toArray().map(Math.round), o.count || 0]); } }
  return { n: list.length, noise, out: out.sort((a, b) => b[0] - a[0]).slice(0, 5) };
}, [x, y, z, yaw, pitch, px, py]), null, 1)); await ctx.close();
