// Open water around a harbor (map.sea = { z, y }): short chop over a slow swell, drawn as one sheet that follows
// the camera out to the fog. It mirrors the overcast sky by Fresnel, is dark green where you look down into it,
// breaks white on crests and against the walls it runs into, and takes the rain.
import * as THREE from 'three';
import { SHARED, GI_PARS } from '../render/materials.js';

const WAVES = [[0.85, 0.52, 9.5, 0.085], [-0.35, 0.94, 6.1, 0.055], [0.98, -0.2, 3.7, 0.032], [0.3, 0.95, 2.3, 0.016]];   // direction, length, height
/** how high the water stands over its level at a spot (things that float) */
export const swell = (x, z, t) => { let y = 0; for (const [a, b, l, h] of WAVES) { const k = 6.2832 / l; y += h * Math.sin((x * a + z * b) * k - t * Math.sqrt(9.81 * k)); } return y; };
const VS = /* glsl */`
uniform float uTime, uSeaY; uniform vec3 uCam; varying vec3 vW;
void main(){
  vec3 p = vec3(position.x + floor(uCam.x), uSeaY, position.z + floor(uCam.z)); vec2 q = p.xz;
  ${WAVES.map(([x, z, l, h]) => `{ float k = 6.2832 / ${l.toFixed(2)}, a = dot(q, vec2(${x.toFixed(3)}, ${z.toFixed(3)})) * k - uTime * sqrt(9.81 * k); p.y += ${h.toFixed(3)} * sin(a); p.xz += vec2(${x.toFixed(3)}, ${z.toFixed(3)}) * ${(h * 0.8).toFixed(3)} * cos(a); }`).join('\n  ')}
  vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FS = /* glsl */`
precision highp float; precision highp sampler3D;
varying vec3 vW; uniform vec3 uCam; uniform float uTime, uSeaY, uEdge; uniform sampler2D uNoise, tShore; uniform vec2 uMapSize; uniform vec3 uZenith, uHorizon;
uniform vec3 fPos, fDir, fColor; uniform float fCos, fOn;
${GI_PARS}
float n2(vec2 p){ return texture2D(uNoise, p).r; }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
void main(){
  vec2 p = vW.xz; if (p.y < uEdge) discard; vec3 V = uCam - vW; float d = length(V); V /= d;
  vec2 s = vec2(0.0); float crest = 0.0;
  ${WAVES.map(([x, z, l, h]) => `{ float k = 6.2832 / ${l.toFixed(2)}, a = dot(p, vec2(${x.toFixed(3)}, ${z.toFixed(3)})) * k - uTime * sqrt(9.81 * k); s += vec2(${x.toFixed(3)}, ${z.toFixed(3)}) * ${h.toFixed(3)} * k * cos(a); crest += ${h.toFixed(3)} * sin(a); }`).join('\n  ')}
  float near = exp(-d * 0.03), e = 0.006;
  vec2 a = p * 0.11 + uTime * vec2(0.013, 0.009), b = p * 0.33 - uTime * vec2(0.019, -0.027), c = p * 0.9 + uTime * vec2(0.05, 0.03);
  s += vec2(n2(a + vec2(e, 0.)) - n2(a - vec2(e, 0.)), n2(a + vec2(0., e)) - n2(a - vec2(0., e))) * 1.5;
  s += vec2(n2(b + vec2(e, 0.)) - n2(b - vec2(e, 0.)), n2(b + vec2(0., e)) - n2(b - vec2(0., e))) * 1.3 * (0.3 + 0.7 * near);
  s += vec2(n2(c + vec2(e, 0.)) - n2(c - vec2(e, 0.)), n2(c + vec2(0., e)) - n2(c - vec2(0., e))) * 0.9 * near;
  if (d < 26.0) for (int i = 0; i < 3; i++) {      // rings where drops fall
    vec2 q = p * (1.5 + float(i) * 0.6) + float(i) * 7.3, g = floor(q); float t = uTime * 1.5 + h22(g + 3.1).x; vec2 r = q - g - 0.3 - 0.4 * h22(g + floor(t) * 1.7); t = fract(t);
    float l = length(r) + 1e-4; s += r / l * sin((l - t * 0.3) * 60.0) * (1.0 - smoothstep(0.0, 0.07, abs(l - t * 0.3))) * (1.0 - t) * 0.5 * exp(-d * 0.12);
  }
  vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), R = reflect(-V, N); R.y = abs(R.y);
  float fr = 0.02 + 0.98 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
  fr = mix(fr, min(fr, 0.62), 0.75);      // rough water never mirrors fully at a glance
  vec3 sky = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.65, R.y), 0.55)) * 0.92;
  // the walls it stands against: their dark side in the mirror, slack water, foam along the line
  float sh = texture2D(tShore, p / uMapSize).r * 8.0; bool inMap = p.x > 0.0 && p.y > 0.0 && p.x < uMapSize.x && p.y < uMapSize.y; if (!inMap) sh = 8.0;
  sky *= mix(0.42, 1.0, smoothstep(0.0, 5.0, sh + R.y * 3.0));
  vec3 body = uHorizon * vec3(0.045, 0.072, 0.066) * (1.0 + crest * 2.2);
  vec3 col = mix(body, sky, fr);
  float lace = n2(p * 0.17 + s * 0.06 + uTime * 0.008) * 0.6 + n2(p * 0.61 - uTime * 0.016) * 0.4;
  float foam = smoothstep(0.62, 0.74, lace + crest * 0.5 - 0.02) * 0.45;
  foam = max(foam, smoothstep(0.55, 0.05, sh - 0.25 * sin(uTime * 1.3 + p.x * 0.7 + p.y * 0.9)) * smoothstep(0.36, 0.56, lace) * 0.8);
  foam = max(foam, smoothstep(0.56, 0.6, lace) * (1.0 - smoothstep(0.6, 0.66, lace)) * 0.16);
  col = mix(col, (uHorizon + uZenith) * 0.36, foam);
  if (fOn > 0.5) { vec3 l = vW - fPos; float ld = length(l); l /= ld; float cone = smoothstep(fCos, fCos + 0.08, dot(l, fDir)); col += fColor * cone / (ld * ld + 1.0) * (0.008 + 0.05 * foam + 0.9 * pow(max(dot(reflect(l, N), V), 0.0), 180.0)); }
  gl_FragColor = vec4(col, 1.0);
}`;

export class Sea {
  constructor(scene, level, cfg, sky) {
    this.y = cfg.y; this.level = level; level.sea = this; const S = sky.uniforms;
    this.u = { ...SHARED, uCam: { value: new THREE.Vector3() }, uSeaY: { value: cfg.y }, uEdge: { value: cfg.z - 0.4 }, tShore: { value: this._shore(level) }, uMapSize: { value: new THREE.Vector2(level.W, level.D) }, uZenith: S.uCloudLit, uHorizon: S.uHorizon,
      fPos: { value: new THREE.Vector3() }, fDir: { value: new THREE.Vector3(0, 0, -1) }, fColor: { value: new THREE.Color() }, fCos: { value: 0.9 }, fOn: { value: 0 } };
    this.mesh = new THREE.Mesh(this._sheet(), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.u }));
    this.mesh.name = 'sea'; this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  // ---- things that hit it, as in water.js. hooks: { fx, audio } (Game)
  at(x, z) { return z > this.u.uEdge.value && !this.level.walkable(Math.floor(x), Math.floor(z)); }
  over(x, y, z) { return y < this.y && this.at(x, z) ? this.y - y : 0; }
  _hit(x, z, k, name, o) { this.fx?.splash(x, this.y, z, k); this.audio?.play(name, new THREE.Vector3(x, this.y, z), o); }
  drop(x, z, k = 1) { if (this.at(x, z)) this._hit(x, z, Math.min(4, k), k > 1.6 ? 'splash' : 'plunk', { vol: Math.min(1, 0.35 + k * 0.14), ref: 2.2 }); }
  /** the edges somebody can climb out of the sea at: { x, y, z } the cell on top, n the way out to sea; at least 5 m of water before it */
  edges() {
    if (this._edges) return this._edges;
    const L = this.level, out = [];
    for (let z = 1; z < L.D - 1; z++) for (let x = 1; x < L.W - 1; x++) {
      if (!L.walkable(x, z) || z < this.u.uEdge.value - 2) continue; const y = L.floorH(x + 0.5, z + 0.5); if (Math.abs(y) > 0.4 || L.fits(x + 0.5, z + 0.5, 0) === 0) continue;
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let ok = true; for (let i = 1; i <= 5 && ok; i++) ok = this.at(x + 0.5 + nx * i, z + 0.5 + nz * i); if (ok) out.push({ x: x + 0.5, y, z: z + 0.5, nx, nz }); }
    }
    return this._edges = out;
  }
  /** a bullet: the distance along the ray where it enters the sea, or 0 */
  shot(o, d, maxT, k) {
    if (d.y > -1e-3 || o.y < this.y) return 0;
    const t = (this.y - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (t > maxT || !this.at(x, z)) return 0;
    this.fx?.splash(x, this.y, z, k * 1.3); if (Math.random() < Math.min(1, 0.3 + k)) this.audio?.play('plunk', new THREE.Vector3(x, this.y, z), { vol: 0.35 + 0.3 * k, ref: 3 });
    return t;
  }
  blast(x, z) { this.fx?.waterBlast(x, this.y, z); this.audio?.play('splash', new THREE.Vector3(x, this.y, z), { vol: 1.1, ref: 6, rate: 0.55 }); }
  light(flashU) { for (const k of ['fPos', 'fDir', 'fColor', 'fCos', 'fOn']) this.u[k] = this.mesh.material.uniforms[k] = flashU[k]; }
  /** a square grid, fine around the camera and coarser outward */
  _sheet() {
    const line = []; for (let v = 0, st = 0.9; v < 420; v += st) { line.push(v); if (v > 24) st *= 1.14; } line.push(420);
    const ax = [...line.slice(1).reverse().map((v) => -v), ...line], n = ax.length, pos = new Float32Array(n * n * 3), idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { pos[(j * n + i) * 3] = ax[i]; pos[(j * n + i) * 3 + 2] = ax[j]; if (i < n - 1 && j < n - 1) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }
  /** distance to the nearest wall, in eighths of 8 m */
  _shore(L) {
    const W = L.W, D = L.D, K = 2, w = W * K, h = D * K, data = new Uint8Array(w * h);
    const sea = (x, z) => !L.inside(x, z) || L.blocks[L.blockOf[z * W + x]]?.sea;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = (i + 0.5) / K, pz = (j + 0.5) / K, cx = Math.floor(px), cz = Math.floor(pz); let best = 8;
      for (let z = cz - 8; z <= cz + 8; z++) for (let x = cx - 8; x <= cx + 8; x++) { if (sea(x, z)) continue; const dx = Math.max(x - px, 0, px - x - 1), dz = Math.max(z - pz, 0, pz - z - 1); best = Math.min(best, Math.hypot(dx, dz)); }
      data[j * w + i] = Math.round(best / 8 * 255);
    }
    const t = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }
  update(camPos) { this.u.uCam.value.copy(camPos); }
}
