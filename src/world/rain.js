// Rain (maps with rain: 0..1). Nothing of it falls indoors: once, after the map is built, the world is drawn
// from straight above and keeps how high the topmost thing stands over every spot (tRain). From then on
//   drops      are streaks in a box that follows the camera, placed entirely in the vertex shader; one that is
//              below the height at its spot is under a roof and is not drawn
//   splashes   stand on that height: on the ground, on container tops, on a crate
//   materials  (RAIN in materials.js) are wet where they lie open to the sky: a film, puddles with rings in them,
//              water running down walls
// Costs one texture read per pixel and two draw calls; maps without rain compile none of it.
import * as THREE from 'three';
import { SHARED, GI_PARS } from '../render/materials.js';

const TOP = 60, LOW = -12;
const AMOUNT = { low: [900, 0], medium: [3600, 480], high: [7600, 1100], ultra: [11000, 1600] };

const LIT = /* glsl */`
uniform vec3 fPos, fDir, fColor, mPos, mColor, ePos, eColor; uniform float fCos, fOn;
vec3 rainLight(vec3 p){
  giFetch(p, vec3(0.0));
  vec3 L = giIrr(vec3(0.0, 1.0, 0.0)) * 0.3183;
  if (fOn > 0.5) { vec3 l = p - fPos; float d = length(l); L += fColor * smoothstep(fCos, fCos + 0.08, dot(l / d, fDir)) / (d * d + 1.5) * 0.16; }
  vec3 m = p - mPos; L += mColor / (dot(m, m) + 1.0) * 0.12;
  m = p - ePos; L += eColor / (dot(m, m) + 1.0) * 0.6;
  return L;
}`;
const HEAD = /* glsl */`
precision highp float; precision highp sampler3D;
uniform sampler2D tRain; uniform vec4 uRain; uniform float uTime; uniform vec3 uCam, uWind;
float roofAt(vec2 p){ vec2 uv = vec2(p.x * uRain.x, 1.0 + p.y * uRain.y); return uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ? -1.5 : textureLod(tRain, uv, 0.0).r; }
`;

const DROP_VS = /* glsl */`
${HEAD}${GI_PARS}${LIT}
attribute vec4 iSeed; uniform float uPix;
varying vec2 vUv; varying vec4 vCol;
void main(){
  vUv = uv;
  float far = step(0.68, iSeed.w), sp = 0.85 + 0.3 * fract(iSeed.w * 17.0);      // a third of them fill the middle distance
  vec3 box = mix(vec3(17.0, 12.0, 17.0), vec3(54.0, 22.0, 54.0), far), v = vec3(uWind.x, -9.6 * sp, uWind.z);
  vec3 c = uCam + vec3(0.0, mix(1.5, 5.0, far), 0.0);
  vec3 p = mod(iSeed.xyz * box + v * uTime - c, box) - box * 0.5 + c;
  float d = distance(p, uCam), h = roofAt(p.xz);
  vec3 dir = normalize(v), side = normalize(cross(dir, normalize(uCam - p)));
  float w = 0.0026, wp = max(w, d * uPix * 0.75), len = mix(0.38, 0.78, far) * sp;
  float a = 0.56 * (w / wp) * smoothstep(0.5, 1.6, d) * (1.0 - smoothstep(0.38, 0.5, max(abs(p.x - c.x) / box.x, abs(p.z - c.z) / box.z))) * mix(1.0, 1.9, far);
  p += side * position.x * wp * 2.0 + dir * position.y * len;
  vCol = vec4(p.y < h + 0.02 || a < 0.004 ? vec3(0.0) : rainLight(p), a);
  gl_Position = p.y < h + 0.02 || a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const DROP_FS = /* glsl */`
varying vec2 vUv; varying vec4 vCol;
void main(){ float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y; gl_FragColor = vec4(vCol.rgb * 1.25, vCol.a * (1.0 - x * x) * smoothstep(0.0, 0.25, y) * smoothstep(1.0, 0.6, y)); }`;

const SPLASH_VS = /* glsl */`
${HEAD}${GI_PARS}${LIT}
attribute vec4 iSeed;
varying vec2 vUv; varying vec4 vCol; varying vec2 vT;
float h1(float n){ return fract(sin(n) * 43758.5453); }
void main(){
  float t = uTime * (2.6 + 1.2 * iSeed.w) + iSeed.z * 31.0, n = floor(t); t -= n;
  const float R = 20.0;
  vec2 q = vec2(h1(n * 1.37 + iSeed.x * 97.0), h1(n * 2.11 + iSeed.y * 71.0)) * R;
  q = mod(q - uCam.xz, R) - R * 0.5 + uCam.xz;
  float y = roofAt(q), d = length(q - uCam.xz), s = (0.055 + 0.05 * iSeed.w) * (0.6 + 0.4 * t);
  vec3 p = vec3(q.x, y, q.y), side = normalize(cross(vec3(0.0, 1.0, 0.0), uCam - p));
  bool off = d > R * 0.5 || y > uCam.y + 0.4 || y < uCam.y - 7.0 || y < -1.4;
  p += side * position.x * 2.0 * s + vec3(0.0, (position.y + 0.5) * 1.5 * s, 0.0);
  vUv = vec2(position.x * 2.0, position.y + 0.5); vT = vec2(t, iSeed.w);
  vCol = vec4(off ? vec3(0.0) : rainLight(p + vec3(0.0, 0.2, 0.0)), 0.5 * (1.0 - smoothstep(0.3, 0.5, d / R)));
  gl_Position = off ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const SPLASH_FS = /* glsl */`
varying vec2 vUv; varying vec4 vCol; varying vec2 vT;
void main(){
  float t = vT.x, a = 0.0;
  for (int i = 0; i < 5; i++) {      // droplets thrown out of the crown on little arcs
    float f = float(i), dx = (f - 2.0) * 0.38 + (fract(vT.y * (7.0 + f * 3.0)) - 0.5) * 0.3, up = 0.55 + 0.4 * fract(vT.y * (13.0 + f * 5.0));
    vec2 c = vec2(dx * t, 4.0 * up * t * (1.0 - t));
    a = max(a, (1.0 - smoothstep(0.015, 0.075 + 0.05 * fract(vT.y * (23.0 + f * 7.0)), length((vUv - c) * vec2(1.3, 1.0)))) * (0.45 + 0.55 * fract(vT.y * (31.0 + f * 11.0))));
  }
  a = max(a, (1.0 - smoothstep(0.0, 0.5 * (1.0 - t), vUv.y)) * (1.0 - smoothstep(0.02, 0.16 + 0.3 * t, abs(vUv.x))) * (1.0 - t) * 0.8);   // the crown itself
  if (a < 0.02) discard;
  gl_FragColor = vec4(vCol.rgb * 1.5, vCol.a * a * (1.0 - t * t));
}`;

// water running off an edge (level.drips: [x0, y, z0, x1, z1, nx, nz], n = out): drops that let go one by one, and here and there a string of it
const RUN_VS = /* glsl */`
${HEAD}${GI_PARS}${LIT}
attribute vec4 iSeed; attribute vec3 iOut;
varying vec2 vUv; varying vec4 vCol; varying vec3 vR;
void main(){
  vec3 b = iSeed.xyz; float s = iSeed.w, d0 = distance(b.xz, uCam.xz); vec2 q = b.xz + iOut.xy * 0.14; vUv = uv; vR = vec3(0.0); vCol = vec4(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (d0 > 30.0) return;
  float g = roofAt(q), h = b.y - g; if (h < 0.35) return;
  float T = sqrt(h / 4.9), t, y, len, w, a; vec3 p = vec3(b.x + iOut.x * 0.05, 0.0, b.z + iOut.y * 0.05);
  if (iOut.z > 0.5) { y = b.y - h * 0.5; len = h; w = 0.007; a = 0.34; vR = vec3(h, s, 1.0); }
  else { float per = T + 0.25 + 1.9 * fract(s * 13.7); t = mod(uTime + s * 37.0, per); if (t > T) return; y = b.y - 4.9 * t * t; len = clamp(9.8 * t * 0.03, 0.03, 0.2); w = 0.006; a = 0.95; }
  float px = d0 * 0.0011; a *= min(1.0, w / px * 1.2); w = max(w, px);
  p.y = y; vec3 side = normalize(vec3(uCam.z - p.z, 0.0, p.x - uCam.x)); p += side * position.x * w * 2.0 + vec3(iOut.x, 0.0, iOut.y) * (iOut.z > 0.5 ? (0.5 - position.y) * 0.10 : 0.03); p.y += position.y * len;
  vCol = vec4(rainLight(p), a * (1.0 - smoothstep(20.0, 30.0, d0))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const RUN_FS = /* glsl */`
varying vec2 vUv; varying vec4 vCol; varying vec3 vR; uniform float uTime;
void main(){ float x = abs(vUv.x - 0.5) * 2.0, a = 1.0 - x * x;
  if (vR.z > 0.5) { float d = (1.0 - vUv.y) * vR.x, f = sqrt(d / 4.9 + 0.02) - uTime, n = 0.5 + 0.5 * sin(f * 41.0 + vR.y * 60.0) * sin(f * 17.0 + vR.y * 31.0); a *= mix(0.9, smoothstep(0.25, 0.75, n), smoothstep(0.2, 1.4, d)); }
  else a *= smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
  gl_FragColor = vec4(vCol.rgb * 1.7, vCol.a * a); }`;

export class Rain {
  constructor(renderer, scene, level, q, amount = 1) {
    this.level = level; this.wind = new THREE.Vector3(1.5, 0, 0.9);
    this._heights(renderer, scene, q.texSize >= 1024 ? 2048 : 1024);
    this.u = { ...SHARED, uCam: { value: new THREE.Vector3() }, uWind: { value: this.wind }, uPix: { value: 0.001 },
      fPos: { value: new THREE.Vector3() }, fDir: { value: new THREE.Vector3(0, 0, -1) }, fColor: { value: new THREE.Color() }, fCos: { value: 0.9 }, fOn: { value: 0 },
      mPos: { value: new THREE.Vector3(0, -100, 0) }, mColor: { value: new THREE.Color(0, 0, 0) }, ePos: { value: new THREE.Vector3(0, -100, 0) }, eColor: { value: new THREE.Color(0, 0, 0) } };
    const [drops, splashes] = (AMOUNT[q.name] || AMOUNT.high).map((n) => Math.round(n * amount));
    this.meshes = [this._inst(drops, DROP_VS, DROP_FS, 4)]; if (splashes) this.meshes.push(this._inst(splashes, SPLASH_VS, SPLASH_FS, 3));
    const run = this._runoff(level.drips || [], q.name === 'low' ? 0 : q.name === 'medium' ? 1.2 : 3); if (run) this.meshes.push(run);
    for (const m of this.meshes) scene.add(m);
  }
  _inst(n, vs, fs, order) {
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1), seed = new Float32Array(n * 4); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n * 4; i++) seed[i] = R();
    g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv; g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = order; m.name = 'rain'; return m;
  }
  _runoff(edges, perM) {
    const A = [], N = []; let s = 991; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [x0, y, z0, x1, z1, nx, nz] of edges) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) * perM); for (let i = 0; i < n; i++) { const t = (i + R()) / n; A.push(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, R()); N.push(nx, nz, R() < 0.10 ? 1 : 0); } }
    if (!A.length) return null; const m = this._inst(A.length / 4, RUN_VS, RUN_FS, 3); m.geometry.setAttribute('iSeed', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); m.geometry.setAttribute('iOut', new THREE.InstancedBufferAttribute(new Float32Array(N), 3)); return m;
  }
  /** use the flashlight, muzzle and blast lights the other particles are lit by (fx/effects.js) */
  light(flashU) { for (const m of this.meshes) for (const k of Object.keys(flashU)) m.material.uniforms[k] = flashU[k]; }

  /** the height of the topmost surface over every spot of the map, drawn once from above */
  _heights(r, scene, size) {
    const W = this.level.W, D = this.level.D, k = size / Math.max(W, D);
    const rt = this.rt = new THREE.WebGLRenderTarget(Math.round(W * k), Math.round(D * k), { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const cam = new THREE.OrthographicCamera(-W / 2, W / 2, D / 2, -D / 2, 0.1, TOP - LOW); cam.position.set(W / 2, TOP, D / 2); cam.up.set(0, 0, -1); cam.lookAt(W / 2, 0, D / 2); cam.layers.enableAll(); cam.updateMatrixWorld();
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `#include <common>
#include <batching_pars_vertex>
varying float vY; void main(){
  #include <batching_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vec4 w = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    w = batchingMatrix * w;
  #endif
  #ifdef USE_INSTANCING
    w = instanceMatrix * w;
  #endif
  vY = (modelMatrix * w).y; }`, fragmentShader: 'varying float vY; void main(){ gl_FragColor = vec4(vY, 0.0, 0.0, 1.0); }' });
    const hid = []; for (const o of scene.children) if (o.name === 'sky' || o.isLight) { if (o.visible) hid.push(o); o.visible = false; }
    const prev = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()).clone(), ca = r.getClearAlpha(), au = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false; scene.overrideMaterial = mat; r.setRenderTarget(rt); r.setClearColor(new THREE.Color(-1.6, 0, 0), 1); r.clear(); r.render(scene, cam);
    scene.overrideMaterial = null; r.setRenderTarget(prev); r.setClearColor(cc, ca); r.shadowMap.autoUpdate = au; for (const o of hid) o.visible = true;
    mat.dispose();
    // one copy on this side too: what the sound and the gameplay ask
    const w = rt.width, h = rt.height, buf = new Uint16Array(w * h); this.hw = w; this.hh = h;
    try { r.readRenderTargetPixels(rt, 0, 0, w, h, buf); this.h = buf; } catch { this.h = null; }
    let tex = rt.texture;
    if (this.h) { this._beams(buf, w, h, w / W); tex = this.map = new THREE.DataTexture(buf, w, h, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true; }
    SHARED.tRain.value = tex; SHARED.uRain.value.set(1 / W, -1 / D, 1, 0);
  }
  /** a girder high up is no roof: the wind blows the rain in under it. Whatever is over 6 m and narrower than 2.2 m in some direction takes the height beside it */
  _beams(buf, w, h, perM) {
    const F = new Float32Array(buf.length), un = THREE.DataUtils.fromHalfFloat, R = Math.ceil(2.2 * perM), DIR = [[1, 0], [0, 1], [1, 1], [1, -1]]; for (let i = 0; i < F.length; i++) F[i] = un(buf[i]);
    for (let pass = 0; pass < 4; pass++) {
      const src = F.slice(); let n = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, v = src[i]; if (v < 6) continue; let best = v;
        for (const [dx, dy] of DIR) {
          const max = dy && dx ? Math.ceil(R * 0.71) : R; let a = 1, b = 1, A = -1.5, B = -1.5;
          for (; a <= max; a++) { const X = x + dx * a, Y = y + dy * a; A = X < 0 || Y < 0 || X >= w || Y >= h ? -1.5 : src[Y * w + X]; if (A < v - 4) break; }
          if (a > max) continue;
          for (; a + b <= max + 1; b++) { const X = x - dx * b, Y = y - dy * b; B = X < 0 || Y < 0 || X >= w || Y >= h ? -1.5 : src[Y * w + X]; if (B < v - 4) break; }
          if (a + b <= max + 1) best = Math.min(best, Math.max(A, B));
        }
        if (best < v) { F[i] = best; buf[i] = THREE.DataUtils.toHalfFloat(best); n++; }
      }
      if (!n) break;
    }
  }
  /** is a point under the open sky */
  open(x, y, z) {
    if (!this.h) return !!this.level.zoneData(x, z, y)?.sky;
    const i = Math.floor(x / this.level.W * this.hw), j = this.hh - 1 - Math.floor(z / this.level.D * this.hh); if (i < 0 || j < 0 || i >= this.hw || j >= this.hh) return true;
    return y > THREE.DataUtils.fromHalfFloat(this.h[j * this.hw + i]) - 0.1;
  }
  /** 0 (deep inside) .. 1 (out in it): how much of the sky's rain an ear at a point hears */
  exposure(p) { let n = 0; for (const [x, z] of EAR) if (this.open(p.x + x, p.y, p.z + z)) n++; return n / EAR.length; }

  update(dt, time, camera, height) {
    this.u.uCam.value.setFromMatrixPosition(camera.matrixWorld); this.u.uPix.value = 2 / (camera.projectionMatrix.elements[5] * height);
    const g = Math.sin(time * 0.13) * 0.5 + Math.sin(time * 0.31 + 1.7) * 0.3; this.gust = g;
  }
  dispose() { this.rt.dispose(); this.map?.dispose(); }
}
const EAR = [[0, 0]]; for (const r of [1.5, 3.5]) for (let i = 0; i < 6; i++) EAR.push([Math.cos(i * 1.047 + r) * r, Math.sin(i * 1.047 + r) * r]);
