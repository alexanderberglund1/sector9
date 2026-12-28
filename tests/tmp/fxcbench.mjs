// compiles variants of a dumped fragment shader in isolation and times the link (ANGLE/D3D)
import { chromium, firefox } from 'playwright';
import fs from 'fs';
const src = fs.readFileSync(process.argv[2], 'utf8'), vsrc = fs.readFileSync(process.argv[2].replace(/\.frag$/, '.vert'), 'utf8');
const variants = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));   // [[name, [[find, replace], ...]], ...]
const br = process.env.BROWSER === 'firefox' ? await firefox.launch({ headless: true }) : await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await br.newPage();
for (const [name, reps] of variants) {
  let s = src; for (const [a, b] of reps) { if (!s.includes(a)) { console.log(name, 'MISSING', a.slice(0, 60)); } s = s.split(a).join(b); }
  s = s.replace('void main() {', `void main() { float zzNonce = ${Math.random()}; if (zzNonce < -1.) discard;`);
  const r = await page.evaluate(([fsrc, vs]) => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; };
    const t0 = performance.now();
    const p = gl.createProgram(); const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fsrc);
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    const ok = gl.getProgramParameter(p, gl.LINK_STATUS);
    return { ms: Math.round(performance.now() - t0), ok, log: ok ? '' : (gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f) + gl.getProgramInfoLog(p)).slice(0, 400), vs: ok ? '' : vs.slice(0, 600) };
  }, [s, vsrc]);
  console.log(name.padEnd(24), r.ms, 'ms', r.ok ? '' : 'FAIL ' + r.log + '\n' + r.vs);
}
await br.close();
