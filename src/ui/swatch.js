// Small pictures of the gun finishes for the menus: the same patterns as the shader (render/materials.js, FINISH_PARS), drawn once on a canvas.
import { FINISHES } from '../weapons/finishes.js';

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const fbm = (x, y) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < 4; i++) { s += a * noise(x, y); t += a; a *= 0.55; x = x * 2 + 17.3; y = y * 2 + 9.1; } return s / t; };
const rgb = (h) => [h >> 16 & 255, h >> 8 & 255, h & 255], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const cache = new Map();

/** data URL of finish f, w x h pixels covering about 13 cm of gun */
export function swatch(f, w = 132, h = 44) {
  const key = `${f}|${w}|${h}`; if (cache.has(key)) return cache.get(key);
  const F = FINISHES[f], c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  const A = rgb(F.a ?? 0x1d1f21), B = rgb(F.b ?? 0x2b2d2f), C = rgb(F.c ?? F.a ?? 0), D = rgb(F.d ?? F.a ?? 0), steel = [116, 119, 122], base = [34, 36, 38];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let u = x / 34, v = y / 34, p = A; const m = fbm(u * 1.4 + 3, v * 1.4), wob = noise(u * 3, v * 3 + 7) - 0.5;
    if (F.kind === undefined) p = mix([30, 32, 34], [46, 48, 50], m);
    else if (F.kind === 0) p = mix(A, B, smooth(0.35, 0.7, m));
    else if (F.kind === 1) { p = mix(p, B, smooth(0.52, 0.55, fbm(u, v * 1.5))); p = mix(p, C, smooth(0.57, 0.6, fbm(u * 1.2 + 9, v * 1.7))); p = mix(p, D, smooth(0.58, 0.6, fbm(u * 1.5 + 21, v * 2.2))); }
    else if (F.kind === 2) { const s = u + v * 0.55; p = mix(p, C, smooth(0.55, 0.6, fbm(s * 1.7, v * 0.5 + 4))); p = mix(p, B, smooth(0.55, 0.57, fbm(s * 2.5 + 9, v * 0.6))); p = mix(p, D, smooth(0.55, 0.57, fbm(s * 3 + 30, v * 0.55))); }
    else if (F.kind === 3) { u = Math.floor(x / 4) * 4 / 34; v = Math.floor(y / 4) * 4 / 34; if (fbm(u * 1.1, v * 1.5) > 0.53) p = B; if (fbm(u * 1.5 + 9, v * 2) > 0.58) p = C; if (fbm(u * 1.7 + 21, v * 2.3) > 0.58) p = D; }
    else if (F.kind === 4) { const b = Math.abs(((x / w * 1.5 + 0.25) % 1) - 0.5) * w / 1.5; p = b < w * 0.2 ? (Math.abs(((x + y) / 17 + wob * 0.05) % 1 - 0.5) > 0.25 ? A : B) : b > w * 0.225 && b < w * 0.24 ? A : B; }
    else if (F.kind === 5) { const b = fbm(u * 0.7, v * 9) * 0.5 + m * 0.5; p = mix(base, mix(B, A, smooth(0.4, 0.62, b)), smooth(0.34, 0.48, b)); }
    else if (F.kind === 6) { const n = fbm(u * 1.5 + wob * 0.5, v * 1.5), q = fbm(u * 2 + 12, v * 2); p = mix(mix(mix(D, A, smooth(0.36, 0.52, n)), B, smooth(0.5, 0.62, q)), C, smooth(0.56, 0.68, n) * 0.85); }
    else { const s = fbm(u * 1.4, v * 1.4) * 0.7 + noise(u * 7, v * 7) * 0.3; p = mix(A, mix(B, C, smooth(0.55, 0.66, s)), Math.max(smooth(0.5, 0.525, s + (noise(u * 14, v) - 0.5) * 0.18), smooth(0.8, 0.84, noise(u * 9 + 3, v * 9)))); }
    const scratch = F.kind !== undefined && noise(u * 1.3 + 40, v * 24) > 0.93 - (F.chip || 0) * 0.3 ? 0.55 : 0, lit = (0.9 + 0.2 * m) * (1.25 - 0.45 * y / h) * (F.metal ? 0.85 + 0.5 * smooth(0.7, 0, Math.abs(y / h - 0.3) * 3) : 1);
    p = mix(p, steel, scratch); const i = (y * w + x) * 4; im.data[i] = p[0] * lit * 1.25; im.data[i + 1] = p[1] * lit * 1.25; im.data[i + 2] = p[2] * lit * 1.25; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const url = c.toDataURL(); cache.set(key, url); return url;
}
