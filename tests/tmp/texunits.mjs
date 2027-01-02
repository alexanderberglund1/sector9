// Find materials whose programs fail to link (texture units etc). env: Q, MAP
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(`http://127.0.0.1:5173/?map=${process.env.MAP || 'sector9'}&quality=${process.env.Q || 'ultra'}${process.env.XQ || ''}`);
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.flashOn = true; });
await page.waitForTimeout(2500);
const r = await page.evaluate(() => {
  const g = window.__game, R = g.pipeline.renderer, out = [], seen = new Set();
  const scan = (root) => root.traverse((o) => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (seen.has(m)) continue; seen.add(m);
      const p = R.properties.get(m);
      const prog = p.currentProgram;
      if (!prog) continue;
      const gl = R.getContext();
      const n = gl.getProgramParameter(prog.program, gl.ACTIVE_UNIFORMS); let samplers = 0;
      for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(prog.program, i); if (/SAMPLER/.test(Object.keys(gl).find((k) => gl[k] === u.type) || '') || [gl.SAMPLER_2D, 35683, 35682, 36289, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY].includes(u.type)) samplers += u.size; }
      const bad = prog.diagnostics && !prog.diagnostics.runnable;
      if (bad || samplers >= 15) out.push({ obj: o.name || o.type, mat: m.name || m.type, samplers, us: samplers > 16 || bad ? Array.from({ length: n }, (_, i) => gl.getActiveUniform(prog.program, i)).filter((u) => [35678, 35679, 35680, 35682, 36289].includes(u.type)).map((u) => u.name + 'x' + u.size).join(' ') : undefined, bad: !!bad, maps: ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'aoMap', 'alphaMap'].filter((k) => m[k]) });
    }
  });
  scan(g.scene); if (g.vmScene) scan(g.vmScene); if (g.viewmodel?.scene) scan(g.viewmodel.scene);
  const lights = []; g.scene.traverse((o) => { if (o.isLight && (o.castShadow || o.map)) lights.push(o.type + (o.castShadow ? '+sh' : '') + (o.map ? '+map' : '')); });
  return { maxTex: R.capabilities.maxTextures, lights, out: out.slice(0, 30) };
});
console.log(JSON.stringify(r, null, 1));
await ctx.close();
