// loudness, brightness and length of every gun sound (as synthesized): peak, loudest 50 ms (dBFS), spectral centre, time until 30 dB down. args: name filter
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true }), page = await b.newPage();
await page.goto('http://127.0.0.1:5173/src/audio/audio.js'); // plain file: only its module is needed
await page.goto('about:blank').catch(() => {}); await page.goto('http://127.0.0.1:5173/favicon.ico').catch(() => {});
const r = await page.evaluate(async (f) => {
  const m = await import('/src/audio/audio.js'); const A = new (m.AudioEngine || m.Audio || Object.values(m).find((x) => x?.prototype?.synthesize))(); A.synthesize();
  const out = [];
  for (const [k, list] of Object.entries(A.buffers)) { if (!new RegExp(f).test(k)) continue; const L = Array.isArray(list) ? list : [list]; const acc = [0, 0, 0, 0, 0];
    for (const d of L) { const SR = 44100, w = 2205; let pk = 0, best = 0, at = 0; const env = []; for (let i = 0; i + 441 <= d.length; i += 441) { let s = 0; for (let j = 0; j < 441; j++) { const v = d[i + j]; s += v * v; pk = Math.max(pk, Math.abs(v)); } env.push(s / 441); }
      for (let i = 0; i < env.length; i++) { let s = 0; for (let j = 0; j < 5; j++) s += env[i + j] || 0; if (s / 5 > best) { best = s / 5; at = i; } }
      let end = 0; for (let i = 0; i < env.length; i++) if (env[i] > best / 1000) end = i;
      // spectral centre over the first 150 ms (coarse DFT, log-spaced)
      const N = Math.min(6615, d.length); let num = 0, den = 0; for (let q = 0; q < 48; q++) { const fr = 40 * Math.pow(300, q / 47); let re = 0, im = 0; for (let i = 0; i < N; i++) { const a = 2 * Math.PI * fr * i / SR; re += d[i] * Math.cos(a); im -= d[i] * Math.sin(a); } const p = (re * re + im * im) * fr; num += p * Math.log(fr); den += p; }
      acc[0] += pk; acc[1] += 10 * Math.log10(best + 1e-12); acc[2] += Math.exp(num / den); acc[3] += (end + 1) * 10; acc[4] = Math.max(acc[4], d.some((v) => !Number.isFinite(v)) ? 1 : 0); }
    out.push([k, L.length, ...acc.slice(0, 4).map((v) => v / L.length), acc[4]]); }
  return out; }, process.argv[2] || '^shot_|lever|break|roundIn|pump|bolt|shellIn|mag');
for (const [k, n, pk, db, c, ms, bad] of r) console.log(k.padEnd(16), 'x' + n, 'peak', pk.toFixed(2), 'loud', db.toFixed(1).padStart(6), 'dB  centre', String(Math.round(c)).padStart(5), 'Hz  length', String(Math.round(ms)).padStart(5), 'ms', bad ? 'NaN!' : '');
await b.close();
