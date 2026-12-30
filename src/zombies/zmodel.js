// Zombie models sculpted in Blender (tools/blender: ghoul.py, cloth.py, gamebody.py): one skinned mesh with four
// LODs and a texture atlas, on the same skeleton as the generated bodies (body.js). A type whose files are missing
// falls back to its generated body.
import * as THREE from 'three';
import { SHARED, GI_PARS, COMMON_PARS, GI_LIGHTS_CHUNK, WATER_PARS, WATER_LIT, FEATURES } from '../render/materials.js';
import { VARIANTS, BONES, BONE_INDEX } from './body.js';
import { createZombieMaterial, MAX_HITS } from './zmaterial.js';

const inflate = (body) => new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

/** undoes tools/blender/codec.py: gzip, byte planes, differences */
function parse(buf) {
  const len = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  if (head.v !== 1 || head.kind !== 'zombie') throw new Error('unknown file version');
  const B = new Uint8Array(buf); let at = 4 + len;
  const column = (A, n, k, wide) => {
    for (let c = 0; c < k; c++) {
      if (wide) for (let i = 0, v = 0; i < n; i++) A[i * k + c] = v = (v + (B[at + i] | B[at + n + i] << 8)) & 65535;
      else for (let i = 0, v = 0; i < n; i++) A[i * k + c] = v = (v + B[at + i]) & 255;
      at += wide ? n * 2 : n;
    }
    return A;
  };
  return head.lods.map(({ n, i: N }) => {
    const pos = column(new Float32Array(n * 3), n, 3, true), uv = column(new Uint16Array(n * 2), n, 2, true);
    const nrm = new Int8Array(column(new Uint8Array(n * 3), n, 3, false).buffer), tan = new Int8Array(column(new Uint8Array(n * 4), n, 4, false).buffer);
    const si = column(new Uint8Array(n * 4), n, 4, false), sw = column(new Uint8Array(n * 4), n, 4, false), part = column(new Uint8Array(n), n, 1, false);
    for (let i = 0; i < pos.length; i++) pos[i] = head.lo[i % 3] + pos[i] / 65535 * head.ext;
    const idx = n > 65535 ? new Uint32Array(N) : new Uint16Array(N);
    for (let i = 0, top = 0; i < N; i++) { const v = top - (B[at + i] | B[at + N + i] << 8 | B[at + 2 * N + i] << 16 | B[at + 3 * N + i] << 24); idx[i] = v; if (v >= top) top = v + 1; }
    at += N * 4;
    return { pos, uv, nrm, tan, si, sw, part, idx };
  });
}

function geometry(l) {
  const g = new THREE.BufferGeometry(), at = (name, a, k, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(a, k, norm));
  at('position', l.pos, 3); at('normal', l.nrm, 3, true); at('tangent', l.tan, 4, true); at('uv', l.uv, 2, true); at('aPart', l.part, 1); at('skinIndex', l.si, 4); at('skinWeight', l.sw, 4, true);
  g.setIndex(new THREE.BufferAttribute(l.idx, 1)); g.computeBoundingSphere(); g.boundingSphere.radius = 1.6;
  return g;
}

/** the same body the other way round, so a crowd shows two sets of wounds: left and right bones swap */
const SWAP = BONES.map(([n]) => BONE_INDEX[n.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L'))] ?? BONE_INDEX[n]);
function mirrored(l) {
  const pos = l.pos.slice(), nrm = l.nrm.slice(), tan = l.tan.slice(), si = l.si.map((b) => SWAP[b]), idx = l.idx.slice();
  for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nrm[i] = -nrm[i]; }
  for (let i = 0; i < tan.length; i += 4) { tan[i] = -tan[i]; tan[i + 3] = -tan[i + 3]; }
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  return { ...l, pos, nrm, tan, si, idx };
}

/** pictures are unpacked off the main thread, so sending them to the graphics card is quick */
async function picture(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
  const t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  t.flipY = false; t.needsUpdate = true; return t;
}

/** { lods, alt: [lods, mirrored lods], height, variant, makeMaterial } or null */
export async function loadZombieModel(name) {
  try {
    const url = `./models/z_${name}`, L = { loadAsync: picture };
    const [r, map, nor, orm] = await Promise.all([fetch(url + '.bin'), L.loadAsync(url + '_c.webp'), L.loadAsync(url + '_n.webp'), L.loadAsync(url + '_o.webp')]);
    if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) throw new Error('HTTP ' + r.status);
    const data = parse(await inflate(r.body));
    map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, nor, orm]) t.anisotropy = 4;
    const alt = [data.map(geometry), data.map((l) => geometry(mirrored(l)))], V = VARIANTS[name];
    return { sculpted: true, lods: alt[0], alt, height: V.height, variant: { ...V, jaw: 0.45 }, makeMaterial: () => material(map, nor, orm) };
  } catch (e) { console.warn(`zombie model ${name}: ${e.message}; using the generated body`); return null; }
}

const FRAG = /* glsl */`
varying vec3 vRest; varying float vPart, vRaw;
uniform sampler2D tOrm;
uniform vec4 zHits[${MAX_HITS}]; uniform int zHitN;
uniform float zSeed, zBlood, zAge; uniform vec3 zSkin, zShirt, zPants;
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return textureLod(zN3, (i + f + 0.5) * (1. / 64.), 0.).r; }
float zAO, zRough;
vec3 zombieSurface(vec3 col, vec3 o){
  // skin that was under a sleeve when the shading was baked comes out when the arm lifts: never quite black
  zAO = max(o.r, 0.42 * step(vPart, 0.5) * smoothstep(0.10, 0.15, abs(vRest.x)) * (1.0 - smoothstep(1.46, 1.54, vRest.y))); zRough = o.g;
  vec3 sp = vRest + zSeed * 3.17;
  float n1 = n3(sp * 5.), n2 = n3(sp * 17.), m = n1 * 0.65 + n2 * 0.35;
  // every individual: its own dye, its own pallor, its own dirt and extra blood
  if (vPart > 0.5 && vPart < 1.5) col = mix(col, col * zShirt * 3.6, o.b);
  else if (vPart > 1.5 && vPart < 2.5) col = mix(col, col * zPants * 7.5, o.b);
  else if (vPart < 0.5) col *= mix(vec3(1.1), mix(vec3(1.), zSkin * vec3(3.7, 3.85, 4.7), 0.5) * vec3(1.32, 1.42, 1.62), o.b);
  col *= 0.8 + 0.4 * n1;
  float soak = smoothstep(0.80 - zBlood * 0.17, 0.90 - zBlood * 0.12, m) * step(vPart, 2.5);
  col = mix(col, vec3(0.040, 0.007, 0.005) * (0.7 + 0.6 * n2), soak * 0.85); zRough = mix(zRough, 0.42, soak * 0.7);
  // bullet wounds: a torn dark hole, wet blood round it and a run below it
  float hole = 0., blood = 0., rim = 0.;
  for (int i = 0; i < ${MAX_HITS}; i++) {
    if (i >= zHitN) break;
    vec4 hp = zHits[i]; vec3 dv = vRest - hp.xyz; float d = length(dv), nn = n3(vRest * 120.) * 0.012;
    float ragged = d + (n3(vRest * 260.) - 0.5) * 0.012;
    hole = max(hole, smoothstep(hp.w * 0.46, hp.w * 0.30, ragged));
    rim = max(rim, smoothstep(hp.w * 0.80, hp.w * 0.50, ragged));
    blood = max(blood, smoothstep(hp.w * 2.3, hp.w * 0.7, d + nn));
    blood = max(blood, 0.95 * smoothstep(0.022, 0.006, length(dv.xz) + n3(vec3(vRest.x * 200., 0., vRest.z * 200.)) * 0.01) * step(dv.y, 0.) * smoothstep(-0.30, 0., dv.y));
  }
  col = mix(col, vec3(0.115, 0.006, 0.004), blood * 0.9); zRough = mix(zRough, 0.16, blood);
  col = mix(col, vPart > 0.5 ? vec3(0.030, 0.006, 0.005) : vec3(0.210, 0.030, 0.022), rim * 0.85);   // cloth chars and soaks, flesh opens
  col = mix(col, vec3(0.006, 0., 0.), hole); zRough = mix(zRough, 0.25, hole);
  // where a limb came off: soaked cloth and skin, then torn meat, and the bone in the middle
  if (vRaw > 0.02) {
    float g1 = n3(vRest * 70.), g2 = n3(vRest * 210.), e = vRaw + (g1 - 0.5) * 0.30 + (g2 - 0.5) * 0.12;
    float wet = smoothstep(0.04, 0.30, e), meat = smoothstep(0.42, 0.52, e), core = smoothstep(0.90, 0.95, vRaw + (g2 - 0.5) * 0.05);
    col = mix(col, vec3(0.070, 0.004, 0.003), wet * 0.9);
    vec3 m = mix(vec3(0.085, 0.004, 0.004), vec3(0.260, 0.030, 0.022), smoothstep(0.35, 0.72, g1 * 0.6 + g2 * 0.5));
    m = mix(m, vec3(0.340, 0.170, 0.075), smoothstep(0.70, 0.78, g2) * 0.6);   // fat
    col = mix(col, m, meat); col = mix(col, vec3(0.42, 0.33, 0.22), core * 0.85);
    zRough = mix(zRough, 0.20 + 0.25 * g2, max(wet * 0.8, meat)); zAO = mix(zAO, 0.75, meat);
  }
  return col * mix(0.62, 1., zAO);
}
`;

function material(map, nor, orm) {
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  mat.normalScale.set(1.35, 1.35);
  const local = mat.userData.local = createZombieMaterial().userData.local;   // the same per-individual uniforms as the generated bodies
  local.tOrm = { value: orm }; local.zOff = { value: new Float32Array(BONES.length) };   // 1: this bone is gone
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, SHARED, local);
    shader.vertexShader = `attribute float aPart; varying vec3 vRest; varying float vPart, vRaw; varying vec3 vWPos;
#ifdef USE_SKINNING
uniform float zOff[${BONES.length}];
#else
attribute vec3 aRest; attribute float aRaw;
#endif
` + shader.vertexShader
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 _wp = modelMatrix * vec4(transformed, 1.0); vWPos = _wp.xyz; vPart = aPart;
        #ifdef USE_SKINNING
        vRest = position; vRaw = dot(skinWeight, vec4(zOff[int(skinIndex.x)], zOff[int(skinIndex.y)], zOff[int(skinIndex.z)], zOff[int(skinIndex.w)]));
        #else
        vRest = aRest; vRaw = aRaw;   // a limb lying on its own
        #endif`);
    shader.fragmentShader = '#define USE_GI\nuniform highp sampler3D zN3;\n' + COMMON_PARS.replace('texture2D(uNoise, p).r', 'textureLod(zN3, vec3(p * 0.16, 0.37), 0.).r') + GI_PARS + (FEATURES.water ? WATER_PARS : '') + FRAG + shader.fragmentShader.replace('#include <opaque_fragment>', FEATURES.water ? WATER_LIT : '#include <opaque_fragment>')
      .replace('#include <map_fragment>', 'diffuseColor.rgb = zombieSurface(texture2D(map, vMapUv).rgb, texture2D(tOrm, vMapUv).rgb);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = zRough;')
      // lamps cast no zombie shadows, so deep folds (under the chin, above the collarbones) hold direct light back themselves
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n float zOpen = 0.12 + 0.88 * smoothstep(0.12, 0.62, zAO); reflectedLight.directDiffuse *= zOpen; reflectedLight.directSpecular *= zOpen * smoothstep(0.02, 0.30, dot(normal, geometryViewDir));')
      .replace('#include <lights_fragment_maps>', GI_LIGHTS_CHUNK + '\n irradiance *= zAO; radiance *= mix(zAO, 1.0, 0.35);');
  };
  mat.customProgramCacheKey = () => 'zmodel-v8' + (FEATURES.water ? 'w' : '');
  return mat;
}
