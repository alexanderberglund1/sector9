// measures the gun files in node (no browser): barrel radius at the muzzle, top line above the receiver, magazine foot. For fitting attachments
import fs from 'node:fs';
globalThis.fetch = async (u) => new Response(new Blob([fs.readFileSync('public/' + u.replace('./', ''))]).stream(), { headers: { 'content-type': 'application/octet-stream' } });
const { loadModelFiles, modelFile } = await import('../../src/weapons/modelfile.js');
const HAND = /^(glove|palm|knuckle|nylon|sleeve)$/, f = (v) => (v * 1000).toFixed(1);
for (const n of (process.argv[2] || 'pistol,smg,rifle,shotgun,sniper,revolver,ak,pdw,dbarrel,launcher,lever,md7,r203').split(',')) {
  await loadModelFiles([n]); const file = modelFile(n); if (!file) continue; const P = [];
  for (const { part, mat, geo } of file) { if (HAND.test(mat) || /hand$|fresh|^loader$/.test(part)) continue; const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) P.push([part, mat, a[i], a[i + 1], a[i + 2]]); }
  const parts = [...new Set(P.map((p) => p[0]))], zmin = Math.min(...P.map((p) => p[4])), tip = P.filter((p) => p[4] < zmin + 0.03);
  const ys = tip.map((p) => p[3]), xs = tip.map((p) => p[2]);
  console.log(`== ${n} parts ${parts.join(' ')}\n  front z ${f(zmin)} (${[...new Set(tip.map((p) => p[0]))]}), last 30 mm: x ${f(Math.min(...xs))}..${f(Math.max(...xs))} y ${f(Math.min(...ys))}..${f(Math.max(...ys))}`);
  let s = '  top (|x|<8 mm) every 20 mm from z=60: '; for (let z = 0.06; z > -0.2; z -= 0.02) { const q = P.filter((p) => Math.abs(p[2]) < 0.008 && p[4] <= z && p[4] > z - 0.02); if (q.length) { const t = q.reduce((a, b) => (b[3] > a[3] ? b : a)); s += `${f(z)}:${f(t[3])}(${t[0]}) `; } } console.log(s);
  const mg = P.filter((p) => p[0] === 'mag'); if (mg.length) { const y0 = Math.min(...mg.map((p) => p[3])); for (const h of [0.004, 0.015, 0.03]) { const b = mg.filter((p) => p[3] < y0 + h && p[3] >= y0 + h - 0.012); if (b.length) console.log(`  mag foot +${h * 1000}: y ${f(y0)} x ±${f(Math.max(...b.map((p) => Math.abs(p[2]))))} z ${f(Math.min(...b.map((p) => p[4])))}..${f(Math.max(...b.map((p) => p[4])))} (lowest at z ${f(mg.reduce((a, c) => (c[3] < a[3] ? c : a))[4])})`); } }
}
if (process.argv[3] === 'foot') for (const n of ['pistol', 'smg', 'rifle', 'sniper', 'ak', 'pdw', 'md7', 'r203']) {
  const Q = []; for (const { part, geo } of modelFile(n)) if (part === 'mag') { const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) Q.push([a[i], a[i + 1], a[i + 2]]); }
  let best = null; for (let t = -0.8; t <= 0.8; t += 0.02) { const c = Math.cos(t), s = Math.sin(t), R = Q.map(([x, y, z]) => [x, y * c - z * s, y * s + z * c]), y0 = Math.min(...R.map((p) => p[1])), b = R.filter((p) => p[1] < y0 + 0.0025), zs = b.map((p) => p[2]), L = Math.max(...zs) - Math.min(...zs), sc = L; if (!best || sc > best.sc) { const u = R.filter((p) => p[1] < y0 + 0.02), zu = u.map((p) => p[2]); best = { sc, t, y0, z: (Math.max(...zu) + Math.min(...zu)) / 2, d: Math.max(...zu) - Math.min(...zu), w: 2 * Math.max(...u.map((p) => Math.abs(p[0]))) }; } }
  const c = Math.cos(-best.t), s = Math.sin(-best.t); console.log(`foot ${n}: rx ${(-best.t).toFixed(2)} centre y ${(best.y0 * c - best.z * s).toFixed(4)} z ${(best.y0 * s + best.z * c).toFixed(4)} width ${best.w.toFixed(4)} depth ${best.d.toFixed(4)}`);
}
if (process.argv[3] === 'foot') { const Q = []; for (const { part, mat, geo } of modelFile('shotgun')) if (part === 'body' && !HAND.test(mat)) { const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (a[i + 2] > -0.09 && a[i + 2] < 0.03 && a[i + 1] > 0.02 && a[i + 1] < 0.055) Q.push(a[i]); } console.log('shotgun receiver x', Math.min(...Q).toFixed(4), Math.max(...Q).toFixed(4)); }
