// Standing water on the lowest storey of a stacked map (map.water = { f, y }): the St. Aldric basement.
//   surface   one mesh over the flooded cells: planar reflection by Fresnel, lamp highlights, scum on top
//   waves     a small height field simulated on the GPU around the camera; legs, bullets and drips push it
//   below     every world and zombie material fades into the murk by itself (WATER_LIT in materials.js), so the
//             waterline is soft on anything that stands in it, with caustics on the floor, walls and ceiling
// The mirror plane of the storey is the water, not the floor (Game._reflect).
import * as THREE from 'three';
import { SHARED, GI_PARS, COMMON_PARS, GI_LIGHTS_CHUNK, patchMaterial } from '../render/materials.js';

const _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m4 = new THREE.Matrix4();
const N = 384, SPAN = 18, STEP = 1 / 60, MAX_PUSH = 24, BLOOD = 12;   // wave texels, metres they cover, seconds per wave step

const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// r = height, g = height one step ago. Pushes are (x, z, radius, strength) in metres
const WAVE_FS = /* glsl */`
varying vec2 vUv;
uniform sampler2D tPrev; uniform vec2 uShift; uniform vec2 uOrigin; uniform vec4 uPush[${MAX_PUSH}]; uniform int uPushN;
void main(){
  vec2 px = vec2(1.0 / ${N}.0), uv = vUv + uShift;
  vec2 c = texture2D(tPrev, uv).rg;
  float l = texture2D(tPrev, uv - vec2(px.x, 0.)).r, r = texture2D(tPrev, uv + vec2(px.x, 0.)).r, d = texture2D(tPrev, uv - vec2(0., px.y)).r, u = texture2D(tPrev, uv + vec2(0., px.y)).r;
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float h = c.r * 2.0 - c.g + 0.30 * (l + r + d + u - 4.0 * c.r);
  h *= 0.988;
  vec2 w = uOrigin + vUv * ${SPAN}.0;
  for (int i = 0; i < ${MAX_PUSH}; i++) { if (i >= uPushN) break; vec2 q = (w - uPush[i].xy) / uPush[i].z; h += uPush[i].w * (1.0 - dot(q, q)) * exp(-dot(q, q) * 1.6); }
  vec2 e = min(vUv, 1.0 - vUv); float edge = smoothstep(0.0, 0.05, min(e.x, e.y));      // waves die out at the rim
  gl_FragColor = vec4(clamp(h, -0.2, 0.2) * edge * inside, c.r * edge * inside, 0.0, 1.0);
}`;

const SURF_PARS = /* glsl */`
uniform sampler2D tReflect, tWave; uniform float reflectOn; uniform vec4 uWave; uniform float reflectY; uniform vec4 uBlood[${BLOOD}]; varying vec4 vReflCoord;
float wScum, wRed, wLens;
vec2 waterSlope(vec2 p){
  wLens = 0.0;
  // lazy swell and fine shiver, then the simulated waves on top
  vec2 a = p * 0.23 + vec2(uTime * 0.011, -uTime * 0.008), b = p * 0.61 + vec2(-uTime * 0.017, uTime * 0.013), c = p * 1.9 + vec2(uTime * 0.02, uTime * 0.031);
  float e = 0.012;
  vec2 s = vec2(n2(a + vec2(e, 0.)) - n2(a - vec2(e, 0.)), n2(a + vec2(0., e)) - n2(a - vec2(0., e))) * 0.10;
  s += vec2(n2(b + vec2(e, 0.)) - n2(b - vec2(e, 0.)), n2(b + vec2(0., e)) - n2(b - vec2(0., e))) * 0.07;
  s += vec2(n2(c + vec2(e, 0.)) - n2(c - vec2(e, 0.)), n2(c + vec2(0., e)) - n2(c - vec2(0., e))) * 0.025;
  vec2 uv = (p - uWave.xy) / uWave.z;
  if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) {
    float t = uWave.w, m = uWave.z * t * 2.0;
    float h = texture2D(tWave, uv).r, hr = texture2D(tWave, uv + vec2(t, 0.)).r, hl = texture2D(tWave, uv - vec2(t, 0.)).r, hu = texture2D(tWave, uv + vec2(0., t)).r, hd = texture2D(tWave, uv - vec2(0., t)).r;
    s += vec2(hr - hl, hu - hd) / m * 1.5;
    wLens = clamp((4.0 * h - hr - hl - hu - hd) * 210.0, -0.75, 1.6);      // crests gather light on the bottom, troughs spread it
  }
  return s;
}
`;

export class Water {
  constructor(renderer, scene, level, cfg) {
    this.r = renderer; this.level = level; this.y = cfg.y; this.f = cfg.f; this.depth = cfg.y - level.base[cfg.f];
    this.push = []; this.clouds = []; this.uBlood = { value: Array.from({ length: BLOOD }, () => new THREE.Vector4()) }; this.acc = 0; this.origin = new THREE.Vector2(1e5, 1e5); this.drips = []; this.dripT = 1; this.time = 0;
    const rt = () => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rt = [rt(), rt()];
    this.sim = new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: WAVE_FS, depthTest: false, depthWrite: false,
      uniforms: { tPrev: { value: null }, uShift: { value: new THREE.Vector2() }, uOrigin: { value: new THREE.Vector2() }, uPush: { value: Array.from({ length: MAX_PUSH }, () => new THREE.Vector4()) }, uPushN: { value: 0 } } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sim); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.cam = new THREE.Camera();
    this._clear();
    this.wave = { value: new THREE.Vector4(0, 0, SPAN, 1 / N) }; this.tWave = { value: this.rt[0].texture };
    this.mesh = new THREE.Mesh(this._geometry(), this._material());
    this.mesh.position.y = this.y; this.mesh.renderOrder = 1; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.updateMatrixWorld();
    scene.add(this.mesh);
    SHARED.uWater.value.set(this.y, 1, this.depth, 0); this.float();
  }

  /** what the flood lifted: charts, bottles, trays. They bob, drift and are pushed aside by whoever wades past */
  float(n = 64) {
    if (!this.cells.length) return;
    const mat = (o) => patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, side: THREE.DoubleSide, ...o }), { gi: true }), paper = new THREE.PlaneGeometry(0.21, 0.297, 4, 5).rotateX(-Math.PI / 2);
    { const p = paper.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.006 * Math.sin(p.getX(i) * 31 + p.getZ(i) * 17)); paper.computeVertexNormals(); }
    const bottle = new THREE.LatheGeometry([[0, -0.1], [0.032, -0.1], [0.034, -0.09], [0.034, 0.04], [0.026, 0.07], [0.012, 0.09], [0.012, 0.115], [0, 0.115]].map(([a, b]) => new THREE.Vector2(a, b)), 14).rotateX(Math.PI / 2);
    const kinds = [[paper, mat({ color: 0x8f8a78 }), 0.5, 0.004], [new THREE.BoxGeometry(0.24, 0.035, 0.32), mat({ color: 0x7a5a35 }), 0.16, 0.006], [bottle, mat({ color: 0x9fb4b0, roughness: 0.25 }), 0.2, 0.004], [new THREE.BoxGeometry(0.34, 0.03, 0.26), mat({ color: 0x5d6a70, roughness: 0.45 }), 0.14, 0.004]];
    this.bits = []; const M4 = new THREE.Matrix4();
    for (const [g, m, share, h] of kinds) {
      const N_ = Math.round(n * share), I = new THREE.InstancedMesh(g, m, N_); I.castShadow = false; I.receiveShadow = true; I.frustumCulled = false; I.userData.water = true;
      for (let i = 0; i < N_; i++) { let x = 0, z = 0; for (let k = 0; k < 30; k++) { const c = this.cells[Math.floor(Math.random() * this.cells.length)]; x = c[0] + Math.random(); z = c[1] + Math.random(); if (this._free(x, z)) break; } this.bits.push({ I, i, x, z, h, a: Math.random() * 6.28, vx: 0, vz: 0, va: 0, p: Math.random() * 9 }); I.setMatrixAt(i, M4.makeTranslation(x, this.y + h, z)); }
      this.mesh.parent.add(I); (this.floats ||= []).push(I);
    }
  }
  _free(x, z) { return this.at(x, z) && this.level.walkable(Math.floor(x), Math.floor(z), this.f) && !this.level.blockedAt?.(x, z, 0.2, this.y); }
  _drift(dt, movers) {
    const e = this.eye;
    for (const b of this.bits) {
      if (Math.abs(b.x - e.x) > 16 || Math.abs(b.z - e.z) > 16) continue;
      b.vx += Math.sin(this.time * 0.11 + b.p) * 0.010 * dt; b.vz += Math.cos(this.time * 0.09 + b.p * 1.7) * 0.010 * dt;
      for (const m of movers) { const dx = b.x - m.x, dz = b.z - m.z, d = dx * dx + dz * dz; if (d < 0.45 && Math.abs(m.y - this.y) < 1.2) { const q = Math.sqrt(d) || 0.1, k = (0.68 - q) * 5 * dt; b.vx += dx / q * k; b.vz += dz / q * k; b.va += (dx - dz) * k * 1.5; } }
      const k = Math.exp(-dt * 0.9), nx = b.x + b.vx * dt, nz = b.z + b.vz * dt; if (this._free(nx, nz)) { b.x = nx; b.z = nz; } else { b.vx *= -0.4; b.vz *= -0.4; }
      b.vx *= k; b.vz *= k; b.a += b.va * dt; b.va *= k;
      _e.set(Math.sin(this.time * 1.3 + b.p) * 0.05, b.a, Math.cos(this.time * 1.1 + b.p * 2) * 0.05); _m4.makeRotationFromEuler(_e).setPosition(b.x, this.y + b.h + Math.sin(this.time * 1.7 + b.p) * 0.004, b.z); b.I.setMatrixAt(b.i, _m4); b.I.instanceMatrix.needsUpdate = true;
    }
  }

  _clear() { const r = this.r, old = r.getRenderTarget(); for (const t of this.rt) { r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(true, false, false); } r.setRenderTarget(old); }

  /** is there open water at this point of the plan? */
  at(x, z) { const s = this.level.span(Math.floor(x), Math.floor(z), this.f, x, z); return !!s && s[0] < this.y && s[1] > this.y; }
  /** how deep a body standing at a point is in the water (0 = dry) */
  over(x, y, z) { return y < this.y && y > this.y - this.depth - 0.5 && this.at(x, z) ? this.y - y : 0; }

  /** flat quads over every flooded cell, joined into runs */
  _geometry() {
    const L = this.level, P = [], I = [];
    this.cells = [];
    for (let z = 0; z < L.D; z++) for (let x = 0; x < L.W; x++) {
      const open = (a) => { const s = L.span(a, z, this.f) || null; return s && L.span(a, z, this.f, a + 0.02, z + 0.5)[0] < this.y || s && L.span(a, z, this.f, a + 0.98, z + 0.5)[0] < this.y; };
      if (!open(x)) continue;
      let e = x; while (e < L.W && open(e)) { this.cells.push([e, z]); e++; }
      const i = P.length / 3; P.push(x, 0, z, e, 0, z, e, 0, z + 1, x, 0, z + 1); I.push(i, i + 2, i + 1, i, i + 3, i + 2); x = e;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    return g;
  }

  _material() {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0, transparent: true, depthWrite: true });
    // light on the surface is added, what lies below shows through by (1 - alpha)
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, SHARED, { uWave: this.wave, tWave: this.tWave, uBlood: this.uBlood });
      s.vertexShader = 'varying vec3 vWPos; uniform mat4 reflectMatrix; varying vec4 vReflCoord;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 _wp = modelMatrix * vec4(transformed, 1.0); vWPos = _wp.xyz; vReflCoord = reflectMatrix * _wp;`);
      s.fragmentShader = '#define USE_GI\n' + COMMON_PARS + GI_PARS + SURF_PARS + s.fragmentShader
        // a skin of dust, oil and paper pulp gathers in patches and drifts
        .replace('#include <map_fragment>', `
          vec2 dr = vWPos.xz + vec2(uTime * 0.012, uTime * 0.007);
          float s1 = n2(dr * 0.045), s2 = n2(dr * 0.31 + 0.3), s3 = n2(dr * 1.7 + 0.7);
          wScum = smoothstep(0.52, 0.72, s1 * 0.62 + s2 * 0.38) * (0.35 + 0.65 * smoothstep(0.35, 0.7, s3));
          wRed = 0.0;
          for (int i = 0; i < ${BLOOD}; i++) { vec4 b = uBlood[i]; if (b.w <= 0.0) continue; vec2 q = vWPos.xz - b.xy; float r = length(q) + (n2(vWPos.xz * 0.27 + b.xy) - 0.5) * b.z * 1.1 + (s3 - 0.5) * b.z * 0.35; wRed = max(wRed, b.w * smoothstep(b.z, b.z * 0.15, r)); }
          diffuseColor.rgb = vec3(0.004) + mix(vec3(0.085, 0.078, 0.055), vec3(0.16, 0.15, 0.12), s3) * wScum * (1.0 - wRed * 0.7) + vec3(0.085, 0.004, 0.003) * wRed;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.055, 0.55, wScum);')
        .replace('#include <normal_fragment_maps>', `
          float wd = distance(cameraPosition, vWPos);
          vec2 sl = waterSlope(vWPos.xz) * mix(1.0, 0.35, wScum) / (1.0 + wd * 0.06);
          vec3 wNr = normalize(vec3(-sl.x, 1.0, -sl.y));
          normal = normalize((viewMatrix * vec4(wNr, 0.0)).xyz);`)
        .replace('#include <lights_fragment_maps>', `
          #include <lights_fragment_maps>
          vec3 wV = normalize(cameraPosition - vWPos);
          float fr = 0.02 + 0.98 * pow(1.0 - clamp(dot(wNr, wV), 0.0, 1.0), 5.0);
          vec3 wR = reflect(-wV, wNr);
          giFetch(vWPos, vec3(0.0, 1.0, 0.0)); irradiance += giIrr(wNr);
          vec3 mir = giRad(normalize(vec3(wR.x, abs(wR.y), wR.z)));
          if (reflectOn > 0.5 && abs(reflectY - vWPos.y) < 0.05) {
            vec4 rc = vReflCoord; vec2 ruv = (rc.xy + (viewMatrix * vec4(wNr - vec3(0., 1., 0.), 0.0)).xy * 0.55 * rc.w * min(1.0, 2.2 / wd)) / rc.w;
            float ed = smoothstep(0.0, 0.03, ruv.x) * smoothstep(1.0, 0.97, ruv.x) * smoothstep(0.0, 0.03, ruv.y) * smoothstep(1.0, 0.97, ruv.y);
            mir = mix(mir, textureLod(tReflect, clamp(ruv, 0.0, 1.0), wScum * 5.0).rgb, ed);
          }`)
        .replace('#include <opaque_fragment>', `
          float skin = clamp(wScum * 0.62, 0.0, 1.0), kr = fr * (1.0 - 0.75 * wScum);
          vec3 sheen = reflectedLight.directSpecular + mir * kr;
          vec3 lamp = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.004)) + (giA * giStrength + giAmbient) * 0.3183;      // what shines on the water here
          sheen += min(lamp, vec3(6.0)) * max(wLens, 0.0) * vec3(0.050, 0.058, 0.042) * (1.0 - skin); skin = max(skin, -wLens * 0.7);
          gl_FragColor = vec4(outgoingLight - reflectedLight.directSpecular - reflectedLight.indirectSpecular + sheen, clamp(max(skin, wRed * 0.82) + kr, 0.0, 1.0));`);
    };
    m.customProgramCacheKey = () => 'water-v2';
    return m;
  }

  /** a disturbance: radius in metres, strength = height in metres (negative pushes down) */
  poke(x, z, radius, strength) { if (this.push.length < 96) this.push.push([x, z, Math.max(radius, SPAN / N * 1.6), strength]); }

  /** the flashlight thrown back by the surface: the same lamp, mirrored in the water (WATER_PARS) */
  beam(lamp, dir) {
    const P = SHARED.uWFlashP.value, D = SHARED.uWFlashD.value, p = lamp.position, t = dir.y < -0.02 ? (this.y - p.y) / dir.y : 99;
    const on = lamp.intensity > 1 && p.y > this.y && p.y < this.y + 3.5 && t < 16 && this.at(p.x + dir.x * Math.min(t, 6), p.z + dir.z * Math.min(t, 6));
    P.set(p.x, 2 * this.y - p.y, p.z, on ? 1 : 0); D.set(dir.x, -dir.y, dir.z, Math.cos(lamp.angle)); SHARED.uWFlashC.value.copy(lamp.color).multiplyScalar(lamp.intensity);
  }

  // ---- things that happen to the water. hooks: { fx, audio } (Game)
  /** something heavy drops in: k 1 = a grenade, 5 = a body */
  drop(x, z, k = 1) {
    if (!this.at(x, z)) return;
    this.poke(x, z, 0.08 + 0.05 * k, -0.02 - 0.012 * k); this.fx?.splash(x, this.y, z, Math.min(4, k)); this.audio?.play(k > 1.6 ? 'splash' : 'plunk', _v.set(x, this.y, z), { vol: Math.min(1, 0.35 + k * 0.14), ref: 2.2, rate: k > 3 ? 0.8 : 1 });
  }
  /** a bullet: the distance along the ray where it enters the water, or 0 */
  shot(o, d, maxT, k) {
    if (d.y > -1e-3 || o.y < this.y) return 0;
    const t = (this.y - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
    if (t > maxT || !this.at(x, z)) return 0;
    this.poke(x, z, 0.09, -0.022 * Math.sqrt(k)); this.fx?.splash(x, this.y, z, k);
    if (Math.random() < Math.min(1, 0.3 + k)) this.audio?.play('plunk', _v.set(x, this.y, z), { vol: 0.35 + 0.3 * k, ref: 2 });
    return t;
  }
  blast(x, z) { this.poke(x, z, 0.9, -0.16); this.poke(x, z, 0.35, 0.12); this.fx?.waterBlast(x, this.y, z); this.audio?.play('splash', _v.set(x, this.y, z), { vol: 1.1, ref: 6, rate: 0.55 }); }
  /** blood let into the water: a cloud that spreads and thins */
  blood(x, z, size) {
    const B = this.clouds; let c = B.find((b) => Math.hypot(b.x - x, b.z - z) < 0.45 && b.t < 6);
    if (c) { c.a = Math.min(1, c.a + size * 0.22); c.s = Math.min(1.7, c.s + size * 0.10); return; }
    c = { x, z, s: 0.10 + size * 0.45, a: Math.min(1, 0.25 + size * 0.7), t: 0 };
    if (B.length < BLOOD) B.push(c); else B[B.reduce((m, b, i) => (b.t > B[m].t ? i : m), 0)] = c;
  }
  /** the player's legs: two pushes a stride apart, stronger the faster they go */
  legs(P, dt) {
    if (P.wade < 0.05) return;
    const v = Math.min(1.4, P.speed / 3), s = Math.sin(P.yaw), c = Math.cos(P.yaw), ph = P.bobPhase;
    if ((this.legT = (this.legT || 0) - dt) > 0) return; this.legT = 1 / 40;
    if (v < 0.05) { if (Math.random() < 0.02) this.poke(P.pos.x, P.pos.z, 0.2, 0.0012); return; }
    for (const k of [1, -1]) { const f = Math.sin(ph) * k * 0.30, lift = Math.max(0, Math.cos(ph) * k); this.poke(P.pos.x + c * 0.13 * k - s * (f + 0.12), P.pos.z - s * 0.13 * k - c * (f + 0.12), 0.14, (0.0035 + 0.006 * lift) * v); this.poke(P.pos.x + c * 0.13 * k + s * 0.16, P.pos.z - s * 0.13 * k + c * 0.16, 0.13, -0.0045 * v); }
  }
  /** a zombie wading: a wake, and the slosh of its steps when it is near */
  walker(z, dt, v) {
    if ((z.wadeT = (z.wadeT ?? Math.random() * 0.05) - dt) <= 0) {
      z.wadeT = 1 / 24; const k = Math.min(1.3, 0.25 + v / 2.5) * (z.def.mass > 2 ? 1.7 : 1), r = (z.def.gait === 'crawl' ? 0.24 : 0.15) * z.scale, s = Math.sin(z.yaw), c = Math.cos(z.yaw), a = Math.sin((z.phase || 0) * 6.283) * 0.13;
      if (v > 0.08) { this.poke(z.pos.x + s * 0.18 + c * a, z.pos.z + c * 0.18 - s * a, r, 0.008 * k); this.poke(z.pos.x - s * 0.1 + c * a, z.pos.z - c * 0.1 - s * a, r, -0.007 * k); }
    }
    const h = Math.floor((z.phase || 0) * 2);
    if (h !== z.wadeH) { z.wadeH = h; const near = this.eye ? Math.hypot(this.eye.x - z.pos.x, this.eye.z - z.pos.z) : 99; if (v > 0.2 && near < 16) this.audio?.play('zwade', z.pos, { vol: 0.34 * (z.def.mass > 2 ? 1.6 : 1), ref: 1.8, rate: z.def.mass > 2 ? 0.7 : 0.95 + Math.random() * 0.2 }); }
  }

  /** cam: where to keep the wave window; ceiling drips call back with (x, z) */
  update(dt, time, cam, near) {
    this.time = time; this.eye = cam;
    for (let i = 0; i < BLOOD; i++) { const b = this.clouds[i], u = this.uBlood.value[i]; if (!b) { u.w = 0; continue; } b.t += dt; u.set(b.x + b.t * 0.012, b.z + b.t * 0.007, b.s * (1 + 0.9 * (1 - Math.exp(-b.t / 5))) + b.t * 0.006, b.a * Math.min(1, b.t * 3) * Math.max(0, 1 - b.t / 70)); if (b.t > 70) this.clouds.splice(i--, 1); }
    const on = this.mesh.visible = near; if (this.floats) for (const f of this.floats) f.visible = near;
    if (!on) { this.push.length = 0; return; }
    if ((this.dripT -= dt) < 0) {      // a drop from the ceiling somewhere near
      this.dripT = 0.12 + Math.random() * 0.7;
      const a = Math.random() * 6.283, d = 1 + Math.random() * 8, x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d;
      if (this.at(x, z)) { this.poke(x, z, 0.09, 0.012); this.onDrip?.(x, this.y, z); }
    }
    if (this.bits) this._drift(Math.min(dt, 0.05), this.movers?.() || [cam]);
    this.acc = Math.min(this.acc + dt, STEP * 4);
    const r = this.r, old = r.getRenderTarget(), u = this.sim.uniforms, tx = SPAN / N;
    while (this.acc >= STEP) {
      this.acc -= STEP;
      const ox = Math.round((cam.x - SPAN / 2) / tx) * tx, oz = Math.round((cam.z - SPAN / 2) / tx) * tx;
      u.uShift.value.set((ox - this.origin.x) / SPAN, (oz - this.origin.y) / SPAN); this.origin.set(ox, oz); u.uOrigin.value.copy(this.origin);
      const n = Math.min(MAX_PUSH, this.push.length); for (let i = 0; i < n; i++) u.uPush.value[i].fromArray(this.push[i]); u.uPushN.value = n; this.push.splice(0, n);
      u.tPrev.value = this.rt[0].texture; r.setRenderTarget(this.rt[1]); const ac = r.autoClear; r.autoClear = false; r.render(this.qs, this.cam); r.autoClear = ac;
      this.rt.reverse();
    }
    r.setRenderTarget(old);
    this.tWave.value = this.rt[0].texture; this.wave.value.set(this.origin.x, this.origin.y, SPAN, 1 / N);
  }
}
