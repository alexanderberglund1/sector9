// Material library. All world materials are MeshStandardMaterial instances patched
// with: baked irradiance-volume GI (L1 SH, diffuse + glossy), world-space
// anti-tiling, procedural grime/paint/water damage, wet floors and planar reflections.
import * as THREE from 'three';

// ---------- shared uniforms (same object refs in every patched material) ----------
const dummy3D = new THREE.Data3DTexture(new Uint16Array(4).fill(0), 1, 1, 1);
dummy3D.type = THREE.HalfFloatType; dummy3D.format = THREE.RGBAFormat; dummy3D.needsUpdate = true;

export const SHARED = {
  giT0: { value: dummy3D }, giT1: { value: dummy3D },
  giOrigin: { value: new THREE.Vector3() },
  giSpacing: { value: new THREE.Vector3(1, 1, 1) },
  giDims: { value: new THREE.Vector3(1, 1, 1) },
  giStrength: { value: 0.0 },
  giAmbient: { value: new THREE.Color(0.012, 0.013, 0.015) },
  uNoise: { value: null },
  uTime: { value: 0 },
  tReflect: { value: null },
  reflectMatrix: { value: new THREE.Matrix4() },
  reflectOn: { value: 0 },
  reflectY: { value: 0 },      // height of the mirrored floor plane (stacked maps: the camera's storey)
  reflectBand: { value: 1e9 }, // stacked maps: only floors within this of reflectY use the mirror
  uWater: { value: new THREE.Vector4(-1e5, 0, 0, 0) },       // flooded storey: height of the surface, 1 = on, depth (src/world/water.js)
  uWFlashP: { value: new THREE.Vector4() }, uWFlashD: { value: new THREE.Vector4() }, uWFlashC: { value: new THREE.Color(0, 0, 0) },   // the flashlight mirrored in the water
  tRain: { value: null }, uRain: { value: new THREE.Vector4(1, 1, 0, 0) },   // rain: height of the topmost surface over every spot, and where the map lies in it (src/world/rain.js)
  uFloors: { value: new THREE.Vector4(0, 1e5, 1e5, 1e5) },   // storey base heights (stacked maps): paint bands and grime are per storey
};

/** set before any material compiles: maps with standing water pay for its shading, the others do not */
export const FEATURES = { water: false, rain: false };

/** each map has its own probes, floor heights and water: put them aside when another map takes over, and back again */
const PER_MAP = ['giOrigin', 'giSpacing', 'giDims', 'uWater', 'uFloors', 'uRain'];
export function keepShared() {
  const s = { giT0: SHARED.giT0.value, giT1: SHARED.giT1.value, giStrength: SHARED.giStrength.value, water: FEATURES.water, rain: FEATURES.rain, tRain: SHARED.tRain.value };
  for (const k of PER_MAP) s[k] = SHARED[k].value.clone();
  return s;
}
/** s: what keepShared returned, or null for a map that is about to be built */
export function useShared(s) {
  SHARED.giT0.value = s ? s.giT0 : dummy3D; SHARED.giT1.value = s ? s.giT1 : dummy3D; SHARED.giStrength.value = s ? s.giStrength : 0;
  SHARED.tRain.value = s ? s.tRain : null;
  if (s) { FEATURES.water = s.water; FEATURES.rain = s.rain; for (const k of PER_MAP) SHARED[k].value.copy(s[k]); }
  SHARED.uWFlashP.value.set(0, 0, 0, 0); SHARED.uWFlashC.value.setRGB(0, 0, 0);
}

export const GI_PARS = /* glsl */`
uniform highp sampler3D giT0, giT1;
uniform vec3 giOrigin, giSpacing, giDims;
uniform float giStrength;
uniform vec3 giAmbient;
vec3 giA, giB;
void giFetch(vec3 wp, vec3 gn){
  vec3 p = wp + gn * 0.4;
  vec3 uvw = ((p - giOrigin) / giSpacing + 0.5) / giDims;
  uvw = clamp(uvw, 0.5/giDims, 1.0 - 0.5/giDims);
  vec4 t0 = texture(giT0, uvw);
  float w = max(t0.a, 1e-3);
  float conf = smoothstep(0.02, 0.25, t0.a);
  giA = t0.rgb / w * conf;
  giB = texture(giT1, uvw).xyz / w;
  float bl = length(giB); if (bl > 0.95) giB *= 0.95 / bl;
}
vec3 giIrr(vec3 n){ return giA * max(1.0 + dot(giB, n), 0.0) * giStrength + giAmbient; }
vec3 giRad(vec3 r){ return giA * (0.3183 * max(1.0 + 1.5 * dot(giB, r), 0.0)) * giStrength + giAmbient*0.3183; }
`;

export const COMMON_PARS = /* glsl */`
varying vec3 vWPos;
uniform sampler2D uNoise;
uniform float uTime;
float n2(vec2 p){ return texture2D(uNoise, p).r; }
uniform vec4 uFloors;
// height above the floor of the storey a point is on (single-floor maps: uFloors.x = 0, so y itself)
float storeyY(float y){ float b = uFloors.x; if (y > uFloors.y - 0.05) b = uFloors.y; if (y > uFloors.z - 0.05) b = uFloors.z; if (y > uFloors.w - 0.05) b = uFloors.w; return y - b; }
`;

// Standing water, applied to the lit colour of whatever stands in it or over it. Needs COMMON_PARS and GI_PARS.
export const WATER_PARS = /* glsl */`
uniform vec4 uWater, uWFlashP, uWFlashD; uniform vec3 uWFlashC;
// bright threads where two drifting noise fields cross: the light net at the bottom of a pool
float causticNet(vec2 p){
  float t = uTime * 0.021;
  float a = n2(p * 0.115 + vec2(t, -t * 0.6)) - n2(p * 0.131 + vec2(-t * 0.8, t) + 0.37), b = n2(p * 0.21 + vec2(-t, -t * 0.7) + 0.7) - n2(p * 0.19 + vec2(t * 0.9, t * 0.5) + 0.11);
  return pow(max(1.0 - abs(a) * 5.5, 0.0), 5.0) + 0.6 * pow(max(1.0 - abs(b) * 5.5, 0.0), 5.0);
}
vec3 waterLit(vec3 c, vec3 alb, vec3 direct, vec3 wN){
  float d = uWater.x - vWPos.y;
  vec2 cp = abs(wN.y) > 0.6 ? vWPos.xz : vec2(vWPos.x + vWPos.z, vWPos.y * 1.5);
  if (d > 0.0) {
    if (cameraPosition.y < uWater.x || d > uWater.z + 0.4) return c;
    vec3 v = normalize(cameraPosition - vWPos);
    float cosT = sqrt(1.0 - (1.0 - v.y * v.y) * 0.5653);                       // the ray bends down as it enters
    vec3 T = exp(-(d + d / cosT) * vec3(2.75, 2.0, 2.4));
    vec3 below = min(direct / max(alb, vec3(0.03)), vec3(8.0)) + (giA * giStrength + giAmbient) * 0.3183;
    c *= 1.0 + causticNet(cp) * 0.9 * exp(-d * 2.0);
    return c * T + below * vec3(0.036, 0.040, 0.027) * (1.0 - T);
  }
  float h = -d; if (h > 3.4) return c;
  // the wall has soaked it up: a dark, ragged tide line with a pale scum edge
  float soak = 0.05 + 0.10 * n2(vec2(cp.x * 0.13, 0.3)) + 0.03 * n2(vec2(cp.x * 0.9, 0.6));
  float wetW = (1.0 - smoothstep(soak * 0.8, soak, h)) * step(abs(wN.y), 0.6);
  c *= 1.0 - 0.5 * wetW;
  float net = causticNet(cp * 1.4 + vec2(0.0, h * 0.4));
  c += alb * 0.3183 * giIrr(vec3(0.0, -1.0, 0.0)) * net * 0.85 * exp(-h * 0.75) * (0.55 + 0.45 * max(-wN.y, 0.0) + 0.45 * (1.0 - abs(wN.y)));
  if (uWFlashP.w > 0.5) {      // the beam thrown back up by the surface
    vec3 l = vWPos - uWFlashP.xyz; float ld = length(l); l /= ld;
    float cone = smoothstep(uWFlashD.w, uWFlashD.w + 0.12, dot(l, uWFlashD.xyz));
    float fr = 0.045 + 0.95 * pow(1.0 - clamp(l.y, 0.0, 1.0), 5.0);
    c += alb * 0.3183 * uWFlashC * cone * fr * max(dot(wN, -l), 0.0) * (0.25 + 2.6 * net) / (ld * ld + 0.4);
  }
  return c;
}
`;
export const WATER_LIT = /* glsl */`
  outgoingLight = waterLit(outgoingLight, diffuseColor.rgb, reflectedLight.directDiffuse, inverseTransformDirection(normal, viewMatrix));
  #include <opaque_fragment>`;

// Rain on whatever lies open to the sky. rainOpen: 1 in the rain, 0 under a roof
export const RAIN_PARS = /* glsl */`
uniform sampler2D tRain; uniform vec4 uRain;
float rainOpen(vec3 p, vec3 n){
  vec3 q = p + n * 0.14; vec2 uv = q.xz * uRain.xy;
  if (uv.x < 0.0 || uv.y > 0.0 || uv.x > 1.0 || uv.y < -1.0) return 1.0;
  return smoothstep(-0.3, -0.12, q.y - textureLod(tRain, vec2(uv.x, 1.0 + uv.y), 0.0).r);
}
vec2 rainHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
// rings in standing water: three layers of cells, each with a drop now and then
vec2 rainRings(vec2 p){
  vec2 s = vec2(0.0);
  for (int i = 0; i < 3; i++) {
    float f = float(i); vec2 q = p * (1.9 + f * 0.8) + f * 5.7, g = floor(q); float t = uTime * (1.5 + 0.2 * f) + rainHash(g + 2.3).x; vec2 r = q - g - 0.3 - 0.4 * rainHash(g + floor(t) * 1.31); t = fract(t);
    float l = length(r) + 1e-4, w = l - t * 0.3; s += r / l * sin(w * 62.0) * (1.0 - smoothstep(0.0, 0.07, abs(w))) * (1.0 - t) * (1.0 - t);
  }
  return s;
}
// water running down a wall: x the slope sideways, y how much of it is there
vec2 rainRun(float u, float y){
  float wob = (n2(vec2(u * 0.9, y * 0.5)) - 0.5) * 0.12, a = (u + wob) * 5.5, v = y * 0.11 + uTime * 0.07;   // narrow: a hand or less across
  float n = n2(vec2(a, v)), m = n2(vec2(a + 0.03, v)), k = smoothstep(0.54, 0.7, n);
  return vec2(clamp((m - n) * 3.0, -0.2, 0.2) * k, k);
}
`;

/**
 * Patch a standard material.
 * opts: { gi, antiTile, grime: 'wall'|'floor'|'metal'|null, paint: {lower, upper, band}, planar, wet, emissiveFlicker }
 */
/** the patterns of the gun finishes. p: metres in the part's own space; base: the colour underneath. q is the surface
 *  unrolled so that no face of the gun stretches it: sides, top and front all get their share of x. uNoise.r has 4 blobs per unit */
const FINISH_PARS = /* glsl */`
vec4 finish(vec3 p, vec3 base){
  vec2 q = vec2(p.z + 0.6 * p.x, p.y + 0.8 * p.x) * uFin.y;
  float k = uFin.x, cover = 1.0; vec3 c = uFinA;
  vec2 w = vec2(texture2D(uNoise, q * 9.0).r, texture2D(uNoise, q * 9.0 + 0.37).r) - 0.5;   // wobbles every edge a little
  float mottle = texture2D(uNoise, q * 5.3 + 0.11).r * 0.6 + texture2D(uNoise, q * 13.0).g * 0.4;
  if (k < 0.5) c = mix(uFinA, uFinB, smoothstep(0.35, 0.7, mottle));                        // plain coat, uneven
  else if (k < 1.5) {                                                                        // woodland: three layers of blots
    vec2 u = q * vec2(4.6, 7.0) + w * 0.10;
    c = mix(c, uFinB, smoothstep(0.52, 0.535, texture2D(uNoise, u).r));
    c = mix(c, uFinC, smoothstep(0.58, 0.592, texture2D(uNoise, u * 1.15 + 0.43).r));
    c = mix(c, uFinD, smoothstep(0.58, 0.59, texture2D(uNoise, u * vec2(1.5, 1.7) + 0.71).r));
  } else if (k < 2.5) {                                                                      // tiger: strokes that lean and taper
    vec2 u = vec2(q.x + q.y * 0.55, q.y) + w * 0.008;
    c = mix(c, uFinC, smoothstep(0.55, 0.6, texture2D(uNoise, u * vec2(8.0, 2.4) + 0.2).r));
    c = mix(c, uFinB, smoothstep(0.55, 0.57, texture2D(uNoise, u * vec2(12.0, 2.8) + 0.6).r));
    c = mix(c, uFinD, smoothstep(0.56, 0.575, texture2D(uNoise, u * vec2(14.0, 2.6)).r));
  } else if (k < 3.5) {                                                                      // city: the same idea on a 3.5 mm grid
    vec2 g = (floor(q / 0.0035) + 0.5) * 0.0035;
    c = mix(c, uFinB, step(0.53, texture2D(uNoise, g * vec2(5.0, 7.0)).r));
    c = mix(c, uFinC, step(0.59, texture2D(uNoise, g * vec2(7.0, 9.0) + 0.43).r));
    c = mix(c, uFinD, step(0.59, texture2D(uNoise, g * vec2(8.0, 11.0) + 0.71).r));
  } else if (k < 4.5) {                                                                      // hazard: dark paint with bands of stencilled bars, a thin line on either side
    float t = (q.x + q.y) / 0.026 + w.x * 0.05, aa = fwidth(t) + 0.02, s = abs(fract(t) - 0.5) * 2.0, b = abs(fract(p.z / 0.19 + 0.3) - 0.5) * 0.19;
    float worn = smoothstep(0.30, 0.42, texture2D(uNoise, q * 11.0 + 0.2).r);
    c = mix(uFinB, uFinA, worn * (b < 0.030 ? smoothstep(0.5 - aa, 0.5 + aa, s) : step(0.034, b) * step(b, 0.0365)));
  } else if (k < 5.5) {                                                                      // whitewash: brushed along the gun, thin in places
    float b = texture2D(uNoise, q * vec2(3.0, 40.0)).r * 0.5 + mottle * 0.5;
    cover = smoothstep(0.34, 0.48, b) * 0.94; c = mix(uFinB, uFinA, smoothstep(0.4, 0.62, b));
  } else if (k < 6.5) {                                                                      // case colours: clouds of heat tint
    vec2 u = q * 6.5 + w * 0.5; float n = texture2D(uNoise, u).r, m = texture2D(uNoise, u * 1.4 + 0.5).r;
    c = mix(uFinD, uFinA, smoothstep(0.36, 0.52, n)); c = mix(c, uFinB, smoothstep(0.5, 0.62, m)); c = mix(c, uFinC, smoothstep(0.56, 0.68, n) * 0.85);
  } else {                                                                                   // patient zero: dried blood, thrown and run
    float sp = texture2D(uNoise, q * 6.0 + w * 0.2).r * 0.7 + texture2D(uNoise, q * 30.0).r * 0.3, run = texture2D(uNoise, vec2(q.x * 60.0, q.y * 5.0)).r;
    float m = smoothstep(0.50, 0.525, sp + (run - 0.5) * 0.18), dr = smoothstep(0.665, 0.68, texture2D(uNoise, q * 38.0 + 0.5).r);   // splashes, and drops around them
    c = mix(uFinA, mix(uFinB, uFinC, smoothstep(0.53, 0.64, sp)), max(m, dr));
  }
  return vec4(mix(base, c * (0.88 + 0.24 * mottle), cover), cover);
}`;

export function patchMaterial(mat, opts = {}) {
  const o = { gi: true, antiTile: false, grime: null, planar: false, wet: 0, ...opts };
  mat.userData.patch = o;
  const local = {};
  if (o.paint) {
    local.uPaintLower = { value: new THREE.Color(o.paint.lower) };
    local.uPaintUpper = { value: new THREE.Color(o.paint.upper) };
    local.uPaintStripe = { value: new THREE.Color(o.paint.stripe ?? 0x202020) };
    local.uBand = { value: o.paint.band ?? 1.2 };
  }
  if (o.tint) local.uTint = { value: new THREE.Color(o.tint) };
  if (o.vm) {
    local.uBare = { value: new THREE.Color(o.vm.bare ?? 0x8a8c8e) };
    local.uBareRough = { value: o.vm.rough ?? 0.32 };
    local.uBareMetal = { value: o.vm.metal ?? 1 };
    local.uCavity = { value: o.vm.cavity ?? 0.5 };
  }
  if (o.fin) {   // a gun finish (weapons/finishes.js): pattern, its colours, and how the paint shines
    const F = o.fin, c = (v) => ({ value: new THREE.Color(v ?? F.a) });
    local.uFinA = c(F.a); local.uFinB = c(F.b); local.uFinC = c(F.c); local.uFinD = c(F.d);
    local.uFin = { value: new THREE.Vector4(F.kind, F.scale ?? 1, F.chip ?? 0, 0) };
    local.uFinRM = { value: new THREE.Vector2(F.rough ?? 0.8, F.metal ?? 0) };
  }
  local.uWet = { value: o.wet };
  mat.userData.local = local;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, SHARED, local);
    const defs = [];
    if (o.gi) defs.push('#define USE_GI');
    if (o.antiTile) defs.push('#define ANTI_TILE');
    if (o.grime === 'wall') defs.push('#define GRIME_WALL');
    if (o.grime === 'floor') defs.push('#define GRIME_FLOOR');
    if (o.grime === 'metal') defs.push('#define GRIME_METAL');
    if (o.paint) defs.push('#define USE_PAINT');
    if (o.tint) defs.push('#define USE_TINT');
    if (o.planar) defs.push('#define USE_PLANAR');
    if (o.orm) defs.push('#define USE_ORM');
    if (o.vm) defs.push('#define VIEWMODEL');
    if (o.fin) defs.push('#define FINISH');
    if (o.fam) defs.push('#define FAMILY');   // colour, tint, roughness and metalness come from the vertices (family.js)
    if (o.mapAlpha) defs.push('#define MAP_ALPHA');   // the map's alpha is opacity (wired glass), not a paint mask
    const header = defs.join('\n') + '\n';

    // ---------- vertex ----------
    shader.vertexShader = header + 'varying vec3 vWPos;\n' + (o.fam ? 'attribute vec4 aFa, aFb; varying vec4 vFa, vFb;\n' : '') + (o.planar ? 'uniform mat4 reflectMatrix; varying vec4 vReflCoord;\n' : '') +
      (o.vm ? 'attribute vec3 aWear; varying vec3 vWear; varying vec3 vLPos;\n' : '') + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      #ifdef VIEWMODEL
        vWear = aWear; vLPos = position;
      #endif
      #ifdef FAMILY
        vFa = aFa; vFb = aFb;
      #endif
      vec4 _wp = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
        _wp = batchingMatrix * _wp;
      #endif
      #ifdef USE_INSTANCING
        _wp = instanceMatrix * _wp;
      #endif
      _wp = modelMatrix * _wp;
      vWPos = _wp.xyz;
      #ifdef USE_PLANAR
        vReflCoord = reflectMatrix * _wp;
      #endif`
    );

    // ---------- fragment ----------
    let fs = shader.fragmentShader;
    const water = FEATURES.water && o.gi && !o.vm, rain = FEATURES.rain && o.gi && !o.vm;
    if (water) fs = fs.replace('#include <opaque_fragment>', WATER_LIT);
    fs = header + COMMON_PARS + (o.gi ? GI_PARS : '') + (water ? WATER_PARS : '') + (rain ? '#define RAIN\nfloat rainW = 0.0, rainUp = 0.0; vec2 rainK = vec2(0.0);\n' + RAIN_PARS : '') +
      (o.paint ? 'uniform vec3 uPaintLower, uPaintUpper, uPaintStripe; uniform float uBand;\n' : '') +
      (o.tint ? 'uniform vec3 uTint;\n' : '') +
      (o.vm ? 'uniform vec3 uBare; uniform float uBareRough, uBareMetal, uCavity; varying vec3 vWear; varying vec3 vLPos;\n' : '') +
      (o.fin ? 'uniform vec3 uFinA, uFinB, uFinC, uFinD; uniform vec4 uFin; uniform vec2 uFinRM;\n' + FINISH_PARS : '') +
      'uniform float uWet;\n' +
      (o.planar ? 'uniform sampler2D tReflect; uniform float reflectOn, reflectY, reflectBand; varying vec4 vReflCoord;\n' : '') +
      /* glsl */`
      float atBlend = 0.0; vec2 atUv2 = vec2(0.0);
      const mat2 atRot = mat2(0.8, -0.6, 0.6, 0.8);
      vec4 sampleAT(sampler2D t, vec2 uv){
        vec4 a = texture2D(t, uv);
        #ifdef ANTI_TILE
          if (atBlend > 0.001) a = mix(a, texture2D(t, atUv2), atBlend);
        #endif
        return a;
      }
      float wetMask = 0.0; float grimeRough = 0.0; float puddle = 0.0; float vmWear = 0.0; float finCover = 0.0;
      ` + fs;

    // start of main: compute anti-tile blend
    fs = fs.replace('#include <clipping_planes_fragment>', /* glsl */`
      #include <clipping_planes_fragment>
      #if defined(ANTI_TILE) && defined(USE_MAP)
        atUv2 = atRot * vMapUv * 0.71 + vec2(0.37, 0.61);
        atBlend = smoothstep(0.38, 0.62, n2(vWPos.xz * 0.021 + vWPos.y * 0.013 + 0.5));
      #endif
    `);

    // albedo + paint + grime
    fs = fs.replace('#include <map_fragment>', /* glsl */`
      #ifdef USE_MAP
        vec4 texelColor = sampleAT(map, vMapUv);
        #ifdef USE_PAINT
          float yb = storeyY(vWPos.y);
          float stripe = smoothstep(0.0, 0.006, yb - uBand) - smoothstep(0.0, 0.006, yb - uBand - 0.09);
          vec3 pc = mix(uPaintLower, uPaintUpper, step(uBand + 0.09, yb));
          pc = mix(pc, uPaintStripe, stripe);
          texelColor.rgb *= mix(vec3(1.0), pc, texelColor.a);
        #endif
        #ifdef USE_TINT
          texelColor.rgb *= mix(vec3(1.0), uTint, texelColor.a);
        #endif
        #ifdef MAP_ALPHA
          diffuseColor *= texelColor;
        #else
          diffuseColor *= vec4(texelColor.rgb, 1.0);
        #endif
      #endif
      {
        #ifdef VIEWMODEL
          vec3 wp = vLPos * 9.0;   // object space: wear and grime stay glued to the moving gun
        #else
          vec3 wp = vWPos; wp.y = storeyY(wp.y);   // height above this storey's floor
        #endif
        float macro = texture2D(uNoise, wp.xz * 0.013 + wp.y * 0.007).g;
        float macro2 = texture2D(uNoise, wp.zx * 0.041 + wp.y * 0.023 + 0.3).r;
        diffuseColor.rgb *= 0.82 + 0.36 * macro;
        #ifdef GRIME_WALL
          float along = wp.x + wp.z;
          // floor-contact dirt & splash
          float base = smoothstep(0.8, 0.0, wp.y + (macro2 - 0.5) * 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.38, 0.33, 0.27), base * 0.8);
          grimeRough += base * 0.1;
          // vertical water streaks
          float st = texture2D(uNoise, vec2(along * 0.35, wp.y * 0.012)).b;
          float st2 = texture2D(uNoise, vec2(along * 1.3 + 0.2, wp.y * 0.03)).a;
          float streak = smoothstep(0.58, 0.72, st) * smoothstep(0.35, 0.75, st2) * smoothstep(0.6, 3.5, wp.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.47, 0.36), streak * 0.75);
          // water damage blotches with tide lines
          float wd = texture2D(uNoise, vec2(along, wp.y) * 0.045 + 0.13).r;
          float blot = smoothstep(0.62, 0.66, wd);
          float tide = smoothstep(0.6, 0.62, wd) - smoothstep(0.62, 0.64, wd);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.66, 0.52), blot * 0.6);
          diffuseColor.rgb *= 1.0 - tide * 0.35;
          // mould near bottom corners
          float mould = smoothstep(0.7, 0.78, texture2D(uNoise, vec2(along, wp.y) * 0.11).g) * smoothstep(1.5, 0.0, wp.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.07, 0.04), mould * 0.7);
        #endif
        #ifdef GRIME_FLOOR
          float traffic = texture2D(uNoise, wp.xz * 0.025 + 0.7).g;
          diffuseColor.rgb *= 0.85 + 0.25 * traffic;
          float dirt = smoothstep(0.55, 0.8, texture2D(uNoise, wp.xz * 0.06).b);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.4, 0.33), dirt * 0.7);
          grimeRough += dirt * 0.1;
          // puddles / wet areas
          float pn = texture2D(uNoise, wp.xz * 0.011 + 0.21).r * 0.85 + texture2D(uNoise, wp.xz * 0.05).g * 0.15;
          float thr = 0.7 - uWet * 0.1;
          puddle = smoothstep(thr, thr + 0.015, pn);
          wetMask = smoothstep(thr - 0.06, thr, pn);
          #ifdef RAIN
            { vec3 gN = inverseTransformDirection(normalize(vNormal), viewMatrix); float dry = 1.0 - rainOpen(vWPos, gN); puddle *= 1.0 - dry; wetMask *= 1.0 - dry * 0.8; }
          #endif
          diffuseColor.rgb *= 1.0 - wetMask * 0.45;
        #endif
        #ifdef RAIN
        {
          vec3 gN = inverseTransformDirection(normalize(vNormal), viewMatrix);
          rainW = rainOpen(vWPos, gN) * uRain.z; rainUp = smoothstep(0.75, 0.95, gN.y);
          if (rainW > 0.01 && rainUp < 0.5 && gN.y > -0.3) rainK = rainRun(abs(gN.x) > abs(gN.z) ? vWPos.z : vWPos.x, vWPos.y) * rainW * exp(-distance(cameraPosition, vWPos) * 0.035);
          diffuseColor.rgb *= 1.0 - rainW * mix(0.2, 0.42, rainUp) * (1.0 - wetMask) - rainK.y * 0.12;      // soaked: darker
        }
        #endif
        #ifdef VIEWMODEL
        {
          // per-weapon wear. vWear.x = edge (bevels, corners, rims), vWear.y = weapon wear amount,
          // vWear.z = handling (grip / pump / mag faces that hands rub).
          vec3 lp = vLPos;
          float wn = texture2D(uNoise, lp.zy * 3.1 + lp.x * 1.7).r * 0.55 + texture2D(uNoise, lp.xz * 11.0 + lp.y * 5.0).g * 0.45;
          float fine = texture2D(uNoise, lp.yz * 37.0 + lp.x * 13.0).b;
          float edge = vWear.x * (0.55 + vWear.y * 0.9);
          #ifdef FINISH
            vec4 fin = finish(lp, diffuseColor.rgb);   // colour, and how much of the part it covers
            finCover = fin.a; diffuseColor.rgb = fin.rgb; edge += vWear.x * uFin.z;
            vec2 fq = vec2(lp.z + 0.6 * lp.x, lp.y + 0.8 * lp.x);   // knocks: flakes of paint gone, thicker towards the edges and where hands and slings rub
            float knock = texture2D(uNoise, fq * 13.0).g * 0.55 + texture2D(uNoise, fq * 34.0 + 0.4).r * 0.45 + vWear.x * 0.16 + vWear.z * 0.05;
            float flake = smoothstep(0.655, 0.67, knock + uFin.z * 0.12) * min(1.0, uFin.z * 12.0);
          #endif
          float ew = smoothstep(0.42, 0.62, edge + (wn - 0.5) * 0.55 + (fine - 0.5) * 0.18);
          // long fine scratches along the barrel axis, more on worn guns
          float sc = texture2D(uNoise, vec2(lp.z * 0.9 + lp.x * 3.0, lp.y * 47.0 + lp.x * 41.0)).a;
          float scr = smoothstep(0.86, 0.93, sc) * smoothstep(0.3, 0.7, texture2D(uNoise, lp.zx * 2.3).r) * vWear.y;
          // handling polish: broad soft areas where the hands sit
          float pol = vWear.z * smoothstep(0.25, 0.75, wn) * 0.6;
          vmWear = clamp(ew * step(0.001, vWear.y) + scr * 0.55, 0.0, 1.0);
          #ifdef FINISH
            vmWear = max(vmWear, flake * 0.85);
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, uBare, vmWear);
          grimeRough -= pol * 0.25;
          // grime settles in flat low-wear areas and away from edges
          float dirt = smoothstep(0.55, 0.85, texture2D(uNoise, lp.xy * 6.0 + lp.z * 2.0).g) * (1.0 - vWear.x) * vWear.y;
          diffuseColor.rgb *= 1.0 - dirt * uCavity * 0.35;
          grimeRough += dirt * 0.12;
        }
        #endif
        #ifdef GRIME_METAL
          float gm = smoothstep(0.5, 0.85, texture2D(uNoise, wp.xz * 0.07 + wp.y * 0.09).b);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.42, 0.34), gm * 0.6);
          float lowDirt = smoothstep(0.6, 0.0, wp.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.4, 0.35, 0.3), lowDirt * 0.6);
          grimeRough += gm * 0.15;
        #endif
      }
    `);

    fs = fs.replace('#include <roughnessmap_fragment>', /* glsl */`
      float roughnessFactor = roughness;
      float ormMetal = 1.0, ormAO = 1.0;
      #ifdef USE_ROUGHNESSMAP
        vec4 texelRoughness = sampleAT(roughnessMap, vRoughnessMapUv);
        roughnessFactor *= texelRoughness.g;
        #ifdef USE_ORM
          ormMetal = texelRoughness.b; ormAO = texelRoughness.r;
        #endif
      #endif
      #ifdef FINISH
        roughnessFactor = mix(roughnessFactor, uFinRM.x * (0.86 + 0.28 * texture2D(uNoise, vLPos.zy * 9.0).g), finCover);
      #endif
      roughnessFactor = clamp(roughnessFactor + grimeRough, 0.03, 1.0);
      #ifdef VIEWMODEL
        roughnessFactor = mix(roughnessFactor, uBareRough, vmWear);
      #endif
      roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.35), wetMask);
      #ifdef RAIN
        roughnessFactor = mix(roughnessFactor, mix(min(roughnessFactor, 0.34), 0.2 + 0.25 * roughnessFactor, rainUp), rainW);
        roughnessFactor = mix(roughnessFactor, 0.16, rainK.y * 0.7);
      #endif
      roughnessFactor = mix(roughnessFactor, 0.025, puddle);
    `);
    fs = fs.replace('#include <metalnessmap_fragment>', /* glsl */`
      float metalnessFactor = metalness * ormMetal;
      #ifdef FINISH
        metalnessFactor = mix(metalnessFactor, uFinRM.y, finCover);
      #endif
      #ifdef VIEWMODEL
        metalnessFactor = mix(metalnessFactor, uBareMetal, vmWear);
      #endif
      metalnessFactor *= 1.0 - puddle;
    `);
    fs = fs.replace('#include <normal_fragment_maps>', /* glsl */`
      #ifdef USE_NORMALMAP_TANGENTSPACE
        vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
        #ifdef ANTI_TILE
          if (atBlend > 0.001) {
            vec3 m2 = texture2D(normalMap, atUv2).xyz * 2.0 - 1.0;
            m2.xy = transpose(atRot) * m2.xy;
            mapN = normalize(mix(mapN, m2, atBlend));
          }
        #endif
        mapN.xy *= normalScale * (1.0 - puddle * 0.92);
        normal = normalize(tbn * mapN);
      #elif defined(USE_NORMALMAP_OBJECTSPACE)
        normal = normalize(normalMatrix * (texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0));
      #endif
      #ifdef RAIN
        if (rainW > 0.01) {
          float rd = distance(cameraPosition, vWPos);
          vec3 rs = vec3(0.0);
          if (rainUp > 0.01 && rd < 24.0) { vec2 g = rainRings(vWPos.xz) * mix(0.1, 0.34, puddle) * rainUp * (1.0 - smoothstep(9.0, 24.0, rd)); rs += vec3(g.x, 0.0, g.y); }
          if (rainK.y > 0.01) { vec3 gN = inverseTransformDirection(normalize(vNormal), viewMatrix); rs += (abs(gN.x) > abs(gN.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)) * rainK.x; }
          normal = normalize(normal + (viewMatrix * vec4(rs, 0.0)).xyz);
        }
      #endif
    `);
    fs = fs.replace('#include <aomap_fragment>', /* glsl */`
      #ifdef USE_ORM
        float ambientOcclusion = (ormAO - 1.0) * 0.85 + 1.0;
        reflectedLight.indirectDiffuse *= ambientOcclusion;
        #if defined(USE_CLEARCOAT)
          clearcoatSpecularIndirect *= ambientOcclusion;
        #endif
        #if defined(USE_SHEEN)
          sheenSpecularIndirect *= ambientOcclusion;
        #endif
        float dotNV = saturate(dot(geometryNormal, geometryViewDir));
        reflectedLight.indirectSpecular *= computeSpecularOcclusion(dotNV, ambientOcclusion, material.roughness);
      #endif
    `);

    if (o.gi) {
      fs = fs.replace('#include <lights_fragment_maps>', GI_LIGHTS_CHUNK);

    }
    if (o.fam) {
      fs = 'varying vec4 vFa, vFb;\n' + fs.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vFa.rgb, opacity );').replace('mix(vec3(1.0), uTint, texelColor.a)', 'mix(vec3(1.0), vFb.rgb, texelColor.a)')
        .replace('float roughnessFactor = roughness;', 'float roughnessFactor = vFa.a * 2.0;').replace('float metalnessFactor = metalness * ormMetal;', 'float metalnessFactor = vFb.a * ormMetal;');
    }
    shader.fragmentShader = fs;
  };
  mat.userData.patchFn = mat.onBeforeCompile;
  // ensure distinct programs for distinct option sets
  const key = JSON.stringify({ g: o.gi, a: o.antiTile, gr: o.grime, p: !!o.paint, t: !!o.tint, pl: o.planar, o: !!o.orm, vm: !!o.vm, ma: !!o.mapAlpha, f: !!o.fam, fi: !!o.fin });
  mat.customProgramCacheKey = () => key + (FEATURES.water ? 'w' : '') + (FEATURES.rain ? 'r' : '');
  return mat;
}

export const GI_LIGHTS_CHUNK = /* glsl */`
        #include <lights_fragment_maps>
        {
          vec3 wN = inverseTransformDirection(normal, viewMatrix);
          vec3 wG = inverseTransformDirection(geometryNormal, viewMatrix);
          giFetch(vWPos, wG);
          irradiance += giIrr(wN);
          vec3 wV = normalize(cameraPosition - vWPos);
          vec3 wR = reflect(-wV, wN);
          vec3 specGI = giRad(normalize(mix(wR, wN, material.roughness * material.roughness)));
          #ifdef USE_PLANAR
            if (reflectOn > 0.5 && abs(vWPos.y - reflectY) < reflectBand) {
              vec4 rc = vReflCoord;
              rc.xy += (normal.xy) * 0.06 * rc.w * (1.0 - puddle * 0.7);
              vec2 ruv = rc.xy / rc.w;
              float lod = material.roughness * 9.0;
              vec3 refl = textureLod(tReflect, ruv, lod).rgb;
              float edge = smoothstep(0.0, 0.05, ruv.x) * smoothstep(1.0, 0.95, ruv.x) * smoothstep(0.0, 0.05, ruv.y) * smoothstep(1.0, 0.95, ruv.y);
              float rw = smoothstep(0.75, 0.05, material.roughness) * edge;
              specGI = mix(specGI, refl, rw);
            }
          #endif
          radiance += specGI;
        }
`;

// ---------- material library ----------
export class MaterialLib {
  constructor(texgen) {
    this.tg = texgen;
    this.mats = {};
    SHARED.uNoise.value = texgen.noise();
    SHARED.uNoise.value.wrapS = SHARED.uNoise.value.wrapT = THREE.RepeatWrapping;
  }

  _std(texName, params, patch, seed = 1) {
    const t = this.tg.get(texName, seed);
    const m = new THREE.MeshStandardMaterial({
      map: t.map, normalMap: t.normalMap, roughnessMap: t.ormMap,
      roughness: 1, metalness: 1, ...params,
    });
    return patchMaterial(m, { orm: true, ...patch });
  }

  build() {
    const M = this.mats;
    M.floorConcrete = this._std('concreteFloor', { normalScale: new THREE.Vector2(1, 1) }, { antiTile: true, grime: 'floor', planar: true, wet: 0.2 });
    M.floorConcreteWet = this._std('concreteFloor', { normalScale: new THREE.Vector2(1, 1) }, { antiTile: true, grime: 'floor', planar: true, wet: 1.0 }, 1);
    M.floorTile = this._std('tiles', {}, { antiTile: false, grime: 'floor', planar: true, wet: 0.35 }, 2);
    M.floorDiamond = this._std('diamondPlate', {}, { antiTile: false, grime: 'floor', planar: true, wet: 0.1 }, 3);
    M.ceiling = this._std('ceiling', {}, { antiTile: false });
    M.wallTile = this._std('tiles', { color: 0xe8ece8 }, { grime: 'wall' }, 5);
    M.rusty = this._std('rustyMetal', {}, { antiTile: true, grime: 'metal' });
    M.wood = this._std('wood', {}, { grime: 'metal' });
    M.burlap = this._std('concreteFloor', { color: 0xb3a27e, normalScale: new THREE.Vector2(2.5, 2.5) }, { grime: 'metal' }, 6);
    M.woodDark = this._std('wood', { color: 0x8a7a68 }, { grime: 'metal' }, 4);

    const walls = {
      bay:       { lower: 0x5d6155, upper: 0xb9b6aa, stripe: 0xc9a21c, band: 1.4 },
      storage:   { lower: 0x45535e, upper: 0xa9aca6, stripe: 0x1d1f22, band: 1.6 },
      corridor:  { lower: 0x56664f, upper: 0xc2c1b4, stripe: 0x2a2a26, band: 1.1 },
      generator: { lower: 0x5b4a3c, upper: 0x9b9a90, stripe: 0xc9a21c, band: 1.3 },
      office:    { lower: 0x6c6e72, upper: 0xd4d2c8, stripe: 0x444444, band: 0.95 },
      locker:    { lower: 0x3d5a63, upper: 0xc8cbc4, stripe: 0x1d2c30, band: 1.2 },
      lab:       { lower: 0xc8ccc8, upper: 0xdcdedb, stripe: 0x9b2a20, band: 1.0 },
      vault:     { lower: 0x4c5a66, upper: 0x9aa4aa, stripe: 0x2b4f7a, band: 1.5 },
      pump:      { lower: 0x534c43, upper: 0xa6a296, stripe: 0x9b2a20, band: 1.2 },
    };
    M.walls = {};
    for (const [k, p] of Object.entries(walls)) {
      M.walls[k] = this._std('blockWall', {}, { antiTile: false, grime: 'wall', paint: p });
    }
    // town interiors: painted drywall (two-tone with a chair rail), not facility block
    const homes = {
      home:      { lower: 0x6e5a46, upper: 0xbfb398, stripe: 0xd6cfbc, band: 0.86 },
      homeBlue:  { lower: 0x48545e, upper: 0xa6aeac, stripe: 0xd2d0c6, band: 0.86 },
      homeGreen: { lower: 0x54604a, upper: 0xb9b597, stripe: 0xd4cfb8, band: 0.86 },
      homeRose:  { lower: 0x6a4a44, upper: 0xc2aa9c, stripe: 0xd8cdc0, band: 0.86 },
      shop:      { lower: 0x5a5e5a, upper: 0xc6c3b6, stripe: 0x3a3c3a, band: 1.0 },
      diner:     { lower: 0x6e2620, upper: 0xcfc4ac, stripe: 0x9a9c9e, band: 1.0 },
      clinic:    { lower: 0x4f6b6a, upper: 0xcfd2cc, stripe: 0x2f4846, band: 1.0 },
      station:   { lower: 0x434b56, upper: 0xb9b7ac, stripe: 0x23272d, band: 1.1 },
      church:    { lower: 0x4e3a2c, upper: 0xc4baa2, stripe: 0x2e2219, band: 1.25 },
    };
    for (const [k, p] of Object.entries(homes)) M.walls[k] = this._std('plaster', {}, { antiTile: false, grime: 'wall', paint: p }, 3);

    const paints = {
      yellow: 0xc79a12, green: 0x3f5a3a, gray: 0x6b6f70, blue: 0x2d4f7c, red: 0x8a2017, white: 0xd8d8d0,
      orange: 0xc2561a, teal: 0x2f6c6a, dark: 0x2b2d2f, cream: 0xbab296,
    };
    M.painted = {};
    for (const [k, c] of Object.entries(paints)) {
      M.painted[k] = this._std('paintedMetal', {}, { grime: 'metal', tint: c }, 3);
    }
    M.corrugated = {};
    for (const [k, c] of Object.entries({ red: 0x7d2a1c, blue: 0x24456b, green: 0x3e5a3a, gray: 0x7d807c, orange: 0xa5501f })) {
      M.corrugated[k] = this._std('corrugated', {}, { grime: 'metal', tint: c }, 8);
    }

    // simple materials (still GI-lit)
    const simple = (params, patch = {}) => patchMaterial(new THREE.MeshStandardMaterial(params), patch);
    M.steel = simple({ color: 0x8a8d90, roughness: 0.35, metalness: 1 });
    M.darkSteel = simple({ color: 0x2c2e30, roughness: 0.45, metalness: 1 });
    M.rubber = simple({ color: 0x111111, roughness: 0.85, metalness: 0 });
    M.plasticBlue = simple({ color: 0x1f4f8a, roughness: 0.4, metalness: 0 });
    M.plasticWhite = simple({ color: 0xd2d4cf, roughness: 0.45, metalness: 0 });
    M.plasticBlack = simple({ color: 0x151617, roughness: 0.5, metalness: 0 });
    M.cardboard = simple({ color: 0x8c6a42, roughness: 0.92, metalness: 0 });
    M.fabric = simple({ color: 0x2a3036, roughness: 0.95, metalness: 0 });
    M.mattress = simple({ color: 0x9fa49a, roughness: 0.95, metalness: 0 });
    M.paper = simple({ color: 0xd8d4c8, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    M.screen = simple({ color: 0x050607, roughness: 0.15, metalness: 0, emissive: 0x2a6a5a, emissiveIntensity: 0.6 });
    M.glass = simple({ color: 0x9fb2b0, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
    M.glassTank = simple({ color: 0x9fc0b8, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    M.liquidGreen = new THREE.MeshStandardMaterial({ color: 0x0b2a12, roughness: 0.1, metalness: 0, emissive: 0x3cff6a, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 });
    M.liquidBlue = new THREE.MeshStandardMaterial({ color: 0x0b1a2a, roughness: 0.1, metalness: 0, emissive: 0x58b6ff, emissiveIntensity: 1.3, transparent: true, opacity: 0.8 });
    M.lampWhite = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff3dc, emissiveIntensity: 12 });
    M.lampSodium = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa14a, emissiveIntensity: 16 });
    M.lampRed = new THREE.MeshStandardMaterial({ color: 0x100000, emissive: 0xff1a0a, emissiveIntensity: 14 });
    M.lampCold = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xbfe0ff, emissiveIntensity: 10 });
    M.lampGreen = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x30ff70, emissiveIntensity: 6 });
    M.lampOff = simple({ color: 0x202224, roughness: 0.2, metalness: 0 });
    M.hazard = this._hazardMat();
    M.signs = {};
    return M;
  }

  /**
   * Hospital set (maps with set: 'hospital'): sheet vinyl floors, drop ceilings, painted plaster
   * corridors and wards, tiled morgue and theatre walls, curtain and linen fabric, brushed steel.
   * userData.tile is the metres per texture repeat the level builder uses.
   */
  buildHospital() {
    const M = this.mats;
    const T = (m, tile) => { m.userData.tile = tile; return m; };
    const vinyl = (tint, wet = 0.15) => T(this._std('vinyl', {}, { antiTile: true, grime: 'floor', planar: true, wet, tint }), 2.4);
    M.vinylGray = vinyl(0xd8d5cb);
    M.vinylBlue = vinyl(0xa9bcc4);
    M.vinylGreen = vinyl(0xb4c4ae);
    M.vinylSand = vinyl(0xd9ccb0);
    M.vinylOR = vinyl(0xbcd0c8, 0.05);
    M.vinylWet = vinyl(0xcfccc2, 1.0);
    M.dropCeiling = T(this._std('dropTile', {}, {}), 2.4);
    const walls = {
      hospCorr:   { lower: 0x6f8c88, upper: 0xd8dbd1, stripe: 0x37545c, band: 0.95 },
      hospWard:   { lower: 0x8ea58c, upper: 0xdcdcca, stripe: 0x5f7660, band: 0.9 },
      hospER:     { lower: 0x6f879c, upper: 0xd4d8d4, stripe: 0x2b4560, band: 1.0 },
      hospOffice: { lower: 0x857a68, upper: 0xd6d0be, stripe: 0x463f33, band: 0.9 },
      hospLobby:  { lower: 0x5f6d78, upper: 0xd2cfc4, stripe: 0x8a6a3a, band: 1.05 },
    };
    for (const [k, p] of Object.entries(walls)) M.walls[k] = this._std('plaster', {}, { antiTile: false, grime: 'wall', paint: p }, 4);
    M.walls.hospTile = T(this._std('tiles', { color: 0xdce6df }, { grime: 'wall' }, 7), 1.2);       // theatre / morgue
    M.walls.hospTileGreen = T(this._std('tiles', { color: 0xa9c4b4 }, { grime: 'wall' }, 8), 1.2);
    M.walls.hospPlant = this._std('blockWall', {}, { antiTile: false, grime: 'wall', paint: { lower: 0x4f5a5c, upper: 0x9c9e96, stripe: 0xc9a21c, band: 1.2 } });
    const cloth = (tint) => this._std('fabric', {}, { tint }, 1);
    M.curtain = { blue: cloth(0x7e9db2), green: cloth(0x95b09c), sand: cloth(0xc9b99a) };
    M.linen = cloth(0xe9e9e2);
    M.scrubs = cloth(0x4f7f9c);
    M.stainless = this._std('brushed', {}, { grime: 'metal' });
    const simple = (params, patch = {}) => patchMaterial(new THREE.MeshStandardMaterial(params), patch);
    M.vinylPad = simple({ color: 0x2c4f63, roughness: 0.55, metalness: 0 });     // mattress / gurney pad covers
    M.padGreen = simple({ color: 0x3d5e4c, roughness: 0.55, metalness: 0 });
    M.chrome = simple({ color: 0xc4c8cc, roughness: 0.15, metalness: 1 });
    M.plasticCream = simple({ color: 0xcfc8b5, roughness: 0.5, metalness: 0 });
    M.brass = simple({ color: 0x9a7a3c, roughness: 0.32, metalness: 1 }, { grime: 'metal' });
    M.plasticRed = simple({ color: 0x9a1f1a, roughness: 0.42, metalness: 0 });
    M.plasticYellow = simple({ color: 0xc9a01e, roughness: 0.45, metalness: 0 });
    M.ivBag = simple({ color: 0xc9d6d2, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false });
    M.ivLine = simple({ color: 0xd8e2df, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.6, depthWrite: false });
    M.laminate = simple({ color: 0xb9ad94, roughness: 0.4, metalness: 0 });
    M.laminateDark = simple({ color: 0x5d5246, roughness: 0.45, metalness: 0 });
    M.blood = simple({ color: 0x3a0605, roughness: 0.3, metalness: 0 });
    M.screenLit = simple({ color: 0x050607, roughness: 0.12, metalness: 0, emissive: 0x4a9a88, emissiveIntensity: 1.5 });   // live hospital monitors (the shared screen glows faintly)
    // wired safety glass (control rooms, fire doors, records windows): a pale pane with a welded square mesh.
    // userData.tile 0.25 m per repeat = 3 cm squares
    {
      const S = 256, n = 8, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(178,198,192,0.2)'; g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(52,54,52,0.9)'; g.lineWidth = 2.2;
      for (let i = 0; i < n; i++) { const p = (i + 0.5) * S / n; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
      g.fillStyle = 'rgba(40,40,38,0.95)';
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.beginPath(); g.arc((i + 0.5) * S / n, (j + 0.5) * S / n, 2.2, 0, 6.3); g.fill(); }
      const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      M.glassWired = T(simple({ map: tex, color: 0xffffff, roughness: 0.06, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { mapAlpha: true }), 0.25);
    }
  }

  /**
   * Subway set (maps with metro: true, on top of the hospital set): glazed station tile, precast tunnel
   * lining, ballast, terrazzo, and M.metro: what the names in tools/blender/metrocar.py and metroset.py mean here.
   */
  buildMetro() {
    const M = this.mats, T = (m, tile) => { m.userData.tile = tile; return m; };
    const simple = (params, patch = {}) => patchMaterial(new THREE.MeshStandardMaterial(params), patch);
    const tile = (band) => T(this._std('subway', {}, { grime: 'wall', paint: { lower: 0x2c6d57, upper: 0xe9e3d1, stripe: 0xb98a2a, band } }), 1.2);
    M.walls.metroTile = tile(2.1);     // station: seen across the track, the band is 1.05 m above the platform
    M.walls.metroHall = tile(1.14);    // ticket hall and galleries
    M.walls.lining = T(this._std('lining', {}, { grime: 'wall' }), 2.4);
    M.walls.metroPlant = this._std('blockWall', {}, { antiTile: false, grime: 'wall', paint: { lower: 0x47524a, upper: 0x94958a, stripe: 0xb08a1c, band: 1.2 } });
    M.walls.earth = T(this._std('earth', { normalScale: new THREE.Vector2(1.5, 1.5) }, { antiTile: true, grime: 'metal' }), 3);   // broken ground: the sides of the crater
    M.brokenConcrete = T(this._std('concreteFloor', { color: 0x8f8a80 }, { antiTile: true, grime: 'metal' }, 1), 2);
    M.lining = T(this._std('lining', {}, {}), 2.4);
    M.ballast = T(this._std('ballast', {}, { antiTile: true }), 1.6);
    M.liningRide = this._std('lining', {}, {}); M.ballastRide = this._std('ballast', {}, {});   // the moving tunnel: nothing in them may hang on world position
    M.heliOlive = this._std('paintedMetal', {}, { grime: 'metal', tint: 0x454b38 }, 3); M.heliOlive2 = this._std('paintedMetal', {}, { grime: 'metal', tint: 0x2f3427 }, 3);
    M.terrazzo = T(this._std('terrazzo', {}, { grime: 'floor', planar: true, wet: 0.45 }), 1.2);
    M.castConcrete = T(this._std('concreteFloor', {}, { antiTile: true, grime: 'metal' }, 1), 3);
    M.asphalt = T(this._std('asphalt', {}, { antiTile: true, grime: 'floor', planar: true, wet: 1.4 }), 6);
    M.sidewalk = T(this._std('sidewalk', {}, { antiTile: true, grime: 'floor', wet: 0.25 }), 3);
    const metal = (tint) => this._std('paintedMetal', {}, { grime: 'metal', tint }, 3);
    // tactile paving: 25 mm domes, 0.5 m per repeat
    const S = 256, n = 10, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S * n % 1 - 0.5, v = (y + 0.5) / S * n % 1 - 0.5, r = Math.hypot(u, v), k = r > 0.18 && r < 0.34 ? 1.1 * Math.sin((r - 0.18) / 0.16 * Math.PI) : 0, i = (y * S + x) * 4;
      const nx = r ? u / r * k : 0, ny = r ? -v / r * k : 0, l = Math.hypot(nx, ny, 1);
      d.data[i] = (nx / l * 0.5 + 0.5) * 255; d.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; d.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0); const nt = new THREE.CanvasTexture(c); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.anisotropy = 8;
    M.tactile = T(simple({ color: 0xa87c18, roughness: 0.62, metalness: 0, normalMap: nt }, { grime: 'metal' }), 0.5);
    M.carGlass ||= simple({ color: 0x0a0d0f, roughness: 0.05, metalness: 0 }); M.winBack ||= { dark: simple({ color: 0x07080a, roughness: 0.4, metalness: 0 }) };   // for the wrecks on the street
    M.winLit = simple({ color: 0x2a2010, roughness: 0.3, metalness: 0, emissive: 0xd89a4a, emissiveIntensity: 0.5 });
    M.metro = {
      steel: M.stainless, dark: M.painted.dark, green: metal(0x24584a), cream: metal(0xc6bea4), chrome: M.chrome, rubber: M.rubber, glass: M.glass, iron: M.darkSteel, rust: M.rusty, wood: M.wood, red: M.plasticRed, yellow: metal(0xc08f1f),
      brass: M.brass, copper: simple({ color: 0x9a5a34, roughness: 0.35, metalness: 1 }, { grime: 'metal' }), concrete: M.castConcrete, teal: M.painted.teal, sign: simple({ color: 0x0b0c0d, roughness: 0.14, metalness: 0 }), cloth: simple({ color: 0x2c3240, roughness: 0.95, metalness: 0 }),
      leather: simple({ color: 0x4a2c1a, roughness: 0.55, metalness: 0 }, { grime: 'metal' }), grey: M.painted.gray, paper: M.paper, floor: T(this._std('vinyl', {}, { antiTile: true, grime: 'floor', planar: true, wet: 0.3, tint: 0x767c7c }), 2.4),
      seat: simple({ color: 0x9a4a22, roughness: 0.38, metalness: 0 }, { grime: 'metal' }), lamp: M.lampWhite, lampR: M.lampRed, headlamp: M.lampOff, taillamp: M.lampOff,
    };
  }

  /**
   * Outdoor set (town maps only, so indoor maps don't pay for the textures). userData.tile is the
   * metres per texture repeat the level builder uses for these surfaces.
   */
  buildOutdoor() {
    const M = this.mats;
    const T = (m, tile) => { m.userData.tile = tile; return m; };
    M.asphalt = T(this._std('asphalt', {}, { antiTile: true, grime: 'floor', planar: true, wet: 1.7 }), 6);   // after rain: wet > 1 = more standing water
    M.asphaltDry = T(this._std('asphalt', {}, { antiTile: true, grime: 'floor', planar: true, wet: 0 }), 6);
    M.sidewalk = T(this._std('sidewalk', {}, { antiTile: true, grime: 'floor', wet: 0.25 }), 3);
    M.lawn = T(this._std('lawn', {}, { antiTile: true }), 4);
    M.roofTar = T(this._std('gravelRoof', {}, { antiTile: true }), 3);
    M.shingles = T(this._std('shingles', {}, {}), 2.1);
    M.facade = {};
    // tinted variants share one texture set per surface (VRAM): the tint and world-space grime vary them
    const F = (k, tex, tile, tint, seed = 1) => { M.facade[k] = T(this._std(tex, {}, tint ? { grime: 'wall', tint } : { grime: 'wall' }, seed), tile); };
    F('brick', 'brick', 2.25);
    F('brickDark', 'brick', 2.25, 0x6a5a52, 2);
    F('brickPainted', 'brick', 2.25, 0xb8b2a2, 2);
    F('sidingWhite', 'siding', 2.4, 0xd9d5ca);
    F('sidingBlue', 'siding', 2.4, 0x62788c);
    F('sidingGreen', 'siding', 2.4, 0x6e7c60);
    F('sidingYellow', 'siding', 2.4, 0xc7b47e);
    F('sidingRed', 'siding', 2.4, 0x8a4436);
    F('block', 'blockWall', 2.4, null);
    F('sidingGray', 'siding', 2.4, 0x8d918c);
    F('sidingTan', 'siding', 2.4, 0xaf9b7c);
    F('sidingCream', 'siding', 2.4, 0xd3c7a2);
    F('sidingSlate', 'siding', 2.4, 0x4e5a62);
    const simple = (params, patch = {}) => patchMaterial(new THREE.MeshStandardMaterial(params), patch);
    // building kit: roof colours (shingles carry no tint mask, so the base colour scales them)
    M.roof = {
      gray: M.shingles,
      brown: T(this._std('shingles', { color: 0xb08e78 }, {}), 2.1),
      black: T(this._std('shingles', { color: 0x7a7a7e }, {}), 2.1),
      green: T(this._std('shingles', { color: 0x8fa290 }, {}), 2.1),
      red: T(this._std('shingles', { color: 0xb87c6c }, {}), 2.1),
    };
    // painted wood trim, shutters and doors; a little grime so they sit in the weathered facades
    const wood = this.tg.get('wood', 1);
    const painted = (color, rough = 0.62) => patchMaterial(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, normalMap: wood.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) }), { grime: 'wall' });
    M.trim = { white: painted(0xcfccc2), cream: painted(0xc2b693), dark: painted(0x2e3632), brown: painted(0x4a3a2c) };
    M.shutter = { black: painted(0x1b1d1d, 0.5), green: painted(0x22372b, 0.5), red: painted(0x5c1f1a, 0.5), blue: painted(0x1f3248, 0.5), white: M.trim.white };
    // windows: what is behind the glass (dark room, drawn curtains, blinds) and the pane itself
    M.winBack = {
      dark: simple({ color: 0x050607, roughness: 0.95, metalness: 0 }),
      curtain: simple({ color: 0x6b5a44, roughness: 0.95, metalness: 0 }),
      curtainRed: simple({ color: 0x4a1a16, roughness: 0.95, metalness: 0 }),
      blind: simple({ color: 0x9c988c, roughness: 0.8, metalness: 0 }),
    };
    M.winGlass = simple({ color: 0x8a9aa0, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
    M.plywood = T(this._std('wood', { color: 0xb59a76 }, { grime: 'wall' }), 1.2);
    M.foundation = T(this._std('blockWall', { color: 0x77756f }, { grime: 'wall' }), 2.4);
    // yards and streets: bark and needles reuse generated surfaces under a colour
    M.bark = T(this._std('concreteFloor', { color: 0x5e5044, normalScale: new THREE.Vector2(2.4, 2.4) }, { grime: 'metal' }), 1.2);
    M.needles = T(this._std('lawn', { color: 0x6f8468 }, {}), 1.6);
    M.facade.hedge = M.needles;   // map-edge border: a dense evergreen wall in front of the tree line
    // army checkpoint: HESCO fill (tan geotextile), tent canvas, a corrugated site cabin
    M.facade.hesco = T(this._std('concreteFloor', { color: 0xa8976f, normalScale: new THREE.Vector2(2.8, 2.8) }, { grime: 'wall' }), 1.6);
    M.hescoTop = T(this._std('concreteFloor', { color: 0x8f7d5c, normalScale: new THREE.Vector2(2, 2) }, {}), 2);
    M.facade.canvasOlive = T(this._std('concreteFloor', { color: 0x5d6044, normalScale: new THREE.Vector2(1.2, 1.2) }, { grime: 'wall' }), 2.4);
    M.facade.canvasWhite = T(this._std('concreteFloor', { color: 0xc9c7bb, normalScale: new THREE.Vector2(1.2, 1.2) }, { grime: 'wall' }), 2.4);
    M.facade.cabin = M.corrugated.green;
    M.facade.concrete = M.foundation;
    M.sandbag = T(this._std('concreteFloor', { color: 0x9a8a68, normalScale: new THREE.Vector2(3, 3) }, {}), 0.8);
    M.utilityWood = T(this._std('wood', { color: 0x6a5846 }, { grime: 'metal' }), 1.2);
    M.carGlass = simple({ color: 0x0a0d0f, roughness: 0.05, metalness: 0 });
    // interiors: upholstery, vinyl, laminate, carpet, enamel, shop stock
    M.uph = {};
    for (const [k, c] of Object.entries({ brown: 0x5a4030, green: 0x3c4a36, red: 0x6a2a24, blue: 0x2e3e58, beige: 0x9a8a70, gray: 0x5a5c5e })) M.uph[k] = simple({ color: c, roughness: 0.96, metalness: 0 });
    M.vinylRed = simple({ color: 0x6c1a15, roughness: 0.4, metalness: 0 });
    M.laminate = simple({ color: 0xb8b0a0, roughness: 0.4, metalness: 0 });
    M.laminateDark = simple({ color: 0x3a3430, roughness: 0.45, metalness: 0 });
    M.enamel = simple({ color: 0xd6d4cc, roughness: 0.3, metalness: 0 });
    M.chrome = simple({ color: 0xb8bcc0, roughness: 0.18, metalness: 1 });
    M.carpet = {};
    for (const [k, c] of Object.entries({ red: 0x5a2420, blue: 0x283448, beige: 0x7a6c58, green: 0x34402e })) M.carpet[k] = simple({ color: c, roughness: 1, metalness: 0 });
    // packaging: printed-card colours (muted by the shop's dust), white label stock, can tins
    M.stock = [0x9a3424, 0x2f5578, 0xb89a3e, 0x46663e, 0xcfc8b4, 0x6e3c62, 0xb0602a, 0x252628, 0x5e8aa0, 0x7a2a2a, 0x3d4a5a, 0xa8a090].map((c) => simple({ color: c, roughness: 0.62, metalness: 0 }));
    M.stockLabel = simple({ color: 0xd2ccbc, roughness: 0.7, metalness: 0 });
    M.stockTin = simple({ color: 0x9a9c9e, roughness: 0.32, metalness: 1 });
    M.stockGlass = simple({ color: 0x3a2a18, roughness: 0.12, metalness: 0 });
    M.coolerGlass = simple({ color: 0x2a3436, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false });
    M.rackSteel = simple({ color: 0x3c4042, roughness: 0.55, metalness: 0.6 });
    M.shelf = simple({ color: 0xa9aaa4, roughness: 0.48, metalness: 0.35 });
    M.bars = simple({ color: 0x3a3c3e, roughness: 0.5, metalness: 1 });
    {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath();
      for (let i = -1; i <= 2; i++) { g.moveTo(i * 64, 0); g.lineTo(i * 64 + 128, 128); g.moveTo(i * 64 + 128, 0); g.lineTo(i * 64, 128); }
      g.stroke();
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
      M.chainlink = T(patchMaterial(new THREE.MeshStandardMaterial({ color: 0x8c9092, map: tex, alphaTest: 0.5, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide }), { grime: 'metal' }), 0.16);
    }
    // storefronts: awning canvas, anodised frames, sign bands
    const canvas = (color) => patchMaterial(new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }), { grime: 'wall' });
    M.awning = { red: canvas(0x6e1e1a), green: canvas(0x1f4a32), blue: canvas(0x1d3456), tan: canvas(0x8a7656), black: canvas(0x18191a) };
    M.frameAlu = simple({ color: 0x5e6062, roughness: 0.4, metalness: 0.8 }, { grime: 'metal' });
    M.kick = { dark: painted(0x202423, 0.55), red: painted(0x4a1c18, 0.55), green: painted(0x1e3328, 0.55) };
    // road paint takes the asphalt's normal and ORM maps (world-aligned with the road): the
    // aggregate texture shows through the thin paint film
    const at = this.tg.get('asphalt', 1);
    const paint = (color) => T(patchMaterial(new THREE.MeshStandardMaterial({ color, normalMap: at.normalMap, roughnessMap: at.ormMap, roughness: 0.72, metalness: 0 }), { orm: true, grime: 'floor', wet: 1.7 }), 6);
    M.roadPaintWhite = paint(0xa9a597);
    M.roadPaintYellow = paint(0x8f6e1c);
    M.galvanized = simple({ color: 0x6c7173, roughness: 0.68, metalness: 0.85 }, { grime: 'metal' });
    M.polePaint = simple({ color: 0x5a5e58, roughness: 0.55, metalness: 0.6 }, { grime: 'metal' });
    M.lensSodium = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa04a, emissiveIntensity: 22 });
    return M;
  }

  /**
   * Open-roof set (an indoor map with sky zones): roof membrane and gravel, facade, copings, the
   * helipad deck, galvanised plant and frosted glazing. A small subset of what a town map builds.
   */
  buildRoof() {
    const M = this.mats;
    const T = (m, tile) => { m.userData.tile = tile; return m; };
    M.roofTar = T(this._std('gravelRoof', {}, { antiTile: true, grime: 'floor', planar: true, wet: 0.9 }), 3);
    M.roofDeck = T(this._std('concreteFloor', { color: 0x8d9094 }, { antiTile: true, grime: 'floor', planar: true, wet: 1.5 }), 4);
    M.walls.hospFacade = T(this._std('brick', {}, { grime: 'wall', tint: 0xa58e7a }, 1), 2.25);
    const simple = (params, patch = {}) => patchMaterial(new THREE.MeshStandardMaterial(params), patch);
    M.coping = simple({ color: 0x7c8184, roughness: 0.5, metalness: 0.75 }, { grime: 'metal' });
    M.galvanized = simple({ color: 0x6c7173, roughness: 0.6, metalness: 0.85 }, { grime: 'metal' });
    M.hvac = this._std('paintedMetal', {}, { grime: 'metal', tint: 0xa9aca4 }, 3);
    M.hvacDark = this._std('paintedMetal', {}, { grime: 'metal', tint: 0x4a4f50 }, 3);
    M.finCoil = simple({ color: 0x1b1d1e, roughness: 0.7, metalness: 0.5 });
    M.frameAlu = simple({ color: 0x5e6062, roughness: 0.4, metalness: 0.8 }, { grime: 'metal' });
    {   // frosted glazing over the lit atrium: soot runs, bird lime and the soft pools of the lamps below
      const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.fillStyle = '#8f9a94'; g.fillRect(0, 0, S, S);
      const R = (i) => { const s = Math.sin(i * 127.1 + 9.2) * 43758.5; return s - Math.floor(s); };
      const at = (x, y, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(x + ox, y + oy); };
      for (let i = 0; i < 5; i++) at(R(i) * S, R(i + 20) * S, (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, 150); q.addColorStop(0, 'rgba(255,248,226,0.55)'); q.addColorStop(1, 'rgba(255,248,226,0)'); g.fillStyle = q; g.fillRect(x - 150, y - 150, 300, 300); });
      for (let i = 0; i < 260; i++) { const r0 = 6 + R(i + 60) * 46; at(R(i + 40) * S, R(i + 50) * S, (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, r0); q.addColorStop(0, `rgba(22,24,18,${0.05 + 0.2 * R(i + 70)})`); q.addColorStop(1, 'rgba(22,24,18,0)'); g.fillStyle = q; g.fillRect(x - r0, y - r0, r0 * 2, r0 * 2); }); }
      for (let i = 0; i < 90; i++) { const x = R(i + 300) * S, y = R(i + 400) * S, l = 30 + R(i + 500) * 140; g.strokeStyle = `rgba(20,20,15,${0.06 + 0.2 * R(i + 600)})`; g.lineWidth = 1 + R(i + 700) * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + l); g.stroke(); }
      const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      M.skylight = T(simple({ color: 0x3a4442, map: tex, roughness: 0.16, metalness: 0, emissive: 0xe6efe6, emissiveMap: tex, emissiveIntensity: 0.3 }), 3.2);
    }
    M.sandbag = T(this._std('concreteFloor', { color: 0x9a8a68, normalScale: new THREE.Vector2(3, 3) }, {}), 0.8);
    M.windsock = simple({ color: 0xc2561a, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  }

  /** container harbor (maps with port: true): wet concrete slabs, quay wall, container colours with their frames and doors */
  buildPort() {
    const M = this.mats, T = (m, tile) => { m.userData.tile = tile; return m; };
    M.walls.metroTile = T(this._std('subway', {}, { grime: 'wall', paint: { lower: 0x274a63, upper: 0xe4dfd0, stripe: 0xb98a2a, band: 1.05 } }), 1.2);
    M.walls.metroPlant = this._std('blockWall', {}, { antiTile: false, grime: 'wall', paint: { lower: 0x47524a, upper: 0x94958a, stripe: 0xb08a1c, band: 1.2 } });
    M.walls.harborOffice = this._std('blockWall', {}, { antiTile: false, grime: 'wall', paint: { lower: 0x56685f, upper: 0xb3ab94, stripe: 0x2f3b38, band: 1.15 } });
    M.ballast = T(this._std('ballast', {}, { antiTile: true }), 1.6);
    M.castConcrete = T(this._std('concreteFloor', {}, { antiTile: true, grime: 'metal' }, 1), 3);
    M.slab = T(this._std('concreteFloor', { color: 0xa9aaa6 }, { antiTile: true, grime: 'floor', planar: true, wet: 1.6 }, 1), 4);
    M.shopFloor = this._std('concreteFloor', { color: 0x85827a }, { antiTile: true, grime: 'floor', planar: true, wet: 0.35 });   // indoors: trodden, oily
    M.slabDry = T(this._std('concreteFloor', { color: 0x9c9b94 }, { antiTile: true, grime: 'metal' }, 1), 3);
    M.quay = T(this._std('concreteFloor', { color: 0x6c6d67, normalScale: new THREE.Vector2(1.6, 1.6) }, { antiTile: true, grime: 'wall' }, 1), 4);
    M.facade.concrete = T(this._std('concreteFloor', { color: 0x97968e }, { antiTile: true, grime: 'wall' }, 1), 3.4);
    M.painted.crane = this._std('paintedMetal', {}, { grime: 'metal', tint: 0x2c4a63 }, 3);
    // container steel: one surface for the panels and a rustier one for rails and posts, 5.2 m per repeat (two boxes high)
    const skin = (c) => T(this._std('shipSkin', {}, { grime: 'metal', tint: c }, 1), 5.2), rail = (c) => T(this._std('shipFrame', {}, { grime: 'metal', tint: c }, 1), 5.2);
    M.ship = { skin: {}, frame: {}, cast: rail(0x35312d), inner: skin(0x8d9088) };
    for (const [k, c] of Object.entries({ red: 0x93331f, blue: 0x2a5a8f, green: 0x3c6d4b, gray: 0x8d9294, orange: 0xbc6428, teal: 0x2c7a78, navy: 0x25395c, cream: 0xc6ba95, maroon: 0x6d282b, white: 0xd0d3cf })) { M.ship.skin[k] = skin(c); M.ship.frame[k] = rail(new THREE.Color(c).multiplyScalar(0.82).getHex()); }
    const simple = (params, patch = {}) => patchMaterial(new THREE.MeshStandardMaterial(params), patch);
    M.stainless ||= this._std('brushed', {}, { grime: 'metal' });
    M.plasticCream ||= simple({ color: 0xcfc8b5, roughness: 0.5, metalness: 0 }); M.plasticRed ||= simple({ color: 0x9a1f1a, roughness: 0.42, metalness: 0 }); M.plasticYellow ||= simple({ color: 0xc9a01e, roughness: 0.45, metalness: 0 });
    M.brass ||= simple({ color: 0x9a7a3c, roughness: 0.32, metalness: 1 }, { grime: 'metal' });
    const metal = (tint) => this._std('paintedMetal', {}, { grime: 'metal', tint }, 3);
    // what the material names in tools/blender/portbox.py and portset.py mean here
    M.chrome ||= simple({ color: 0xb8bcc0, roughness: 0.18, metalness: 1 }); M.glassWired ||= M.glass;
    const copper = simple({ color: 0x9a5a34, roughness: 0.35, metalness: 1 }, { grime: 'metal' }), sign = simple({ color: 0x0b0c0d, roughness: 0.14, metalness: 0 }), army = metal(0x6b7250), yellow = metal(0xc08f1f), dark = metal(0x2b2d2f), paint = (c) => simple({ color: c, roughness: 0.45, metalness: 0 }, { grime: 'metal' });
    const canvas = T(this._std('concreteFloor', { color: 0x868a66, normalScale: new THREE.Vector2(1.4, 1.4) }, { grime: 'metal' }, 1), 1.3);
    M.brokenConcrete = T(this._std('concreteFloor', { color: 0x8f8a80 }, { antiTile: true, grime: 'metal' }, 1), 2); M.porcelain = paint(0x5c2c1c); M.ropeFibre = T(this._std('concreteFloor', { color: 0x9a8a62, normalScale: new THREE.Vector2(2.6, 2.6) }, { grime: 'metal' }, 1), 0.4);
    M.port = {
      cast: M.ship.cast, inner: M.ship.inner, galv: M.galvanized, rubber: M.rubber, ply: M.plywood, dark, tag: M.stainless, steel: M.stainless, grey: metal(0x8a8e8e), yellow, tank: M.stainless,
      cab: metal(0xc4c6c0), iron: M.darkSteel, glass: M.carGlass, lamp: M.lampOff, red: metal(0x8a2017), orange: paint(0xb04a14), army, canvas, crane: M.painted.crane, wood: M.wood, rope: M.ropeFibre, cream: metal(0xc6bea4), seat: M.fabric, rust: M.rusty, porc: M.porcelain, copper, sign, concrete: M.slabDry, mud: M.hescoTop,
    };
    M.paintedLike = metal;
    M.cabs = [metal(0xc4c6c0), metal(0x27496f), metal(0x8e2a1c), metal(0x3c6b55)];
    // the subway's train and plant stand in the terminal too (names from tools/blender/metrocar.py, metroset.py)
    M.metro = {
      steel: M.stainless, dark, green: metal(0x24584a), cream: M.port.cream, chrome: M.chrome, rubber: M.rubber, glass: M.glass, iron: M.darkSteel, rust: M.rusty, wood: M.wood, red: M.plasticRed, yellow, brass: M.brass, copper, concrete: M.castConcrete, teal: M.painted.teal, sign,
      cloth: M.fabric, leather: simple({ color: 0x4a2c1a, roughness: 0.55, metalness: 0 }, { grime: 'metal' }), grey: M.painted.gray, paper: M.paper, floor: metal(0x54595a), seat: simple({ color: 0x9a4a22, roughness: 0.38, metalness: 0 }, { grime: 'metal' }), lamp: M.lampWhite, lampR: M.lampRed, headlamp: M.lampOff, taillamp: M.lampOff,
    };
  }

  /** worn paint on a horizontal surface: draw(ctx, w, h) paints white-alpha artwork, wear eats into it */
  floorPaint(key, w, h, draw, wear = 0.5) {
    const M = this.mats; M.paintDecal ??= {};
    if (M.paintDecal[key]) return M.paintDecal[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data;
    const L = 64, lat = Float32Array.from({ length: L * L }, (_, i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); });
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = (a, b) => lat[((b % L + L) % L) * L + ((a % L + L) % L)], u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (s(xi, yi) * (1 - u) + s(xi + 1, yi) * u) * (1 - v) + (s(xi, yi + 1) * (1 - u) + s(xi + 1, yi + 1) * u) * v; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!d[i + 3]) continue;
      const n = vn(x / 46, y / 46) * 0.45 + vn(x / 13, y / 13) * 0.3 + vn(x / 3.1, y / 3.1) * 0.25;
      const k = Math.min(1, Math.max(0, (n - wear * 0.62) / 0.1));
      d[i + 3] *= 0.12 + 0.8 * k; const sh = 0.78 + 0.3 * vn(x / 27 + 9, y / 27); d[i] *= sh; d[i + 1] *= sh; d[i + 2] *= sh;
    }
    g.putImageData(im, 0, 0);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return M.paintDecal[key] = patchMaterial(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { mapAlpha: true });
  }

  _hazardMat() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#c49a14'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#111';
    for (let i = -2; i < 10; i++) { g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 16, 64); g.lineTo(i * 32 + 48, 0); g.lineTo(i * 32 + 32, 0); g.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
    const t = this.tg.get('paintedMetal', 3);
    return patchMaterial(new THREE.MeshStandardMaterial({ map: tex, roughnessMap: t.ormMap, normalMap: t.normalMap, roughness: 1.1, metalness: 0 }), { grime: 'metal' });
  }

  sign(text, opts = {}) {
    const key = text + JSON.stringify(opts);
    if (this.mats.signs[key]) return this.mats.signs[key];
    const w = opts.w || 512, h = opts.h || 160;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = opts.bg || '#d9d4c4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = opts.fg || '#1a1a1a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = opts.fg || '#1a1a1a';
    const size = opts.size || 64, font = (s) => `700 ${s}px Rajdhani, Arial Narrow, sans-serif`;
    g.font = font(size);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = text.split('\n');
    // a line too long for the plate shrinks to fit inside the border instead of running off it
    const room = w - 56, widest = Math.max(...lines.map((ln) => g.measureText(ln).width));
    if (widest > room) g.font = font(Math.floor(size * room / widest));
    lines.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05));
    // grime
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgba(${40 + Math.random() * 40},${30 + Math.random() * 20},10,${Math.random() * 0.12})`;
      const r = Math.random() * 6; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 6.3); g.fill();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = patchMaterial(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, emissive: opts.glow ? 0xffffff : 0x000000, emissiveMap: opts.glow ? tex : null, emissiveIntensity: opts.glow || 0 }), {});
    this.mats.signs[key] = m;
    return m;
  }
}
