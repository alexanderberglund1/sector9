// Procedural zombie surface shader: skin, decay, veins, bruising, torn clothing,
// wounds, blood, eyes, teeth, nails and dynamic bullet wounds (rest space).
import * as THREE from 'three';
import { SHARED, GI_PARS, COMMON_PARS, GI_LIGHTS_CHUNK } from '../render/materials.js';

export const MAX_HITS = 8;

const Z_FUNCS = /* glsl */`
varying vec3 vRest;
varying float vPart;
uniform float zSeed, zSleeve, zPantsLo, zTear, zBlood, zCloth, zH, zGore, zRot;
uniform vec3 zSkin, zShirt, zPants;
uniform vec4 zHits[${MAX_HITS}];
uniform int zHitN;
float h31(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a*n3(p); p = p*2.03 + 1.7; a *= .5; } return s / .9375; }
float zHeight; float zRoughV; float zWetV;
vec3 zombieSurface(){
  vec3 r = vRest; r.y /= zH;
  vec3 sp = r + zSeed * 3.17;
  float ax = abs(r.x);
  zHeight = 0.; zWetV = 0.;
  // ----- eyes
  if (vPart > 0.5 && vPart < 1.5) {
    vec3 c = vec3(sign(r.x)*0.032, 1.692, 0.094);
    vec3 d = normalize(r - c);
    float iris = smoothstep(0.86, 0.9, d.z);
    float pupil = smoothstep(0.965, 0.975, d.z);
    float vein = smoothstep(0.62, 0.7, n3(d*18. + zSeed)) * (1. - iris);
    vec3 col = mix(vec3(0.72, 0.68, 0.52), vec3(0.62, 0.08, 0.05), vein*0.8);
    col = mix(col, vec3(0.42, 0.44, 0.38), iris);
    col = mix(col, vec3(0.55, 0.55, 0.5), pupil);
    zRoughV = 0.06; zWetV = 1.;
    return col * 0.42;
  }
  // ----- teeth
  if (vPart > 1.5 && vPart < 2.5) {
    zRoughV = 0.35;
    float rot = n3(r*300.);
    return mix(vec3(0.55, 0.46, 0.3), vec3(0.2, 0.12, 0.06), smoothstep(0.55, 0.8, rot)) * mix(1., 0.5, step(r.y, 1.615));
  }
  // ----- regions
  float isHand = vPart > 2.5 ? 1. : smoothstep(1.0, 0.97, r.y) * step(0.3, ax);
  float isHead = smoothstep(1.49, 1.53, r.y);
  float isArm = step(0.17, ax) * step(0.9, r.y) * (1. - isHead);
  float isLeg = step(r.y, 0.96) * (1. - isHand);
  float isTorso = (1. - isArm) * (1. - isLeg) * (1. - isHead) * (1. - isHand);
  float neckLine = 1.47 - 0.05 * smoothstep(0.0, 0.08, r.z) * (1. - smoothstep(0.03, 0.1, ax));
  float shirt = 0., pants = 0.;
  if (zCloth < 2.5) {
    shirt = max(isTorso * step(r.y, neckLine), isArm * step(zSleeve, r.y));
    pants = isLeg * step(zPantsLo, r.y) * step(r.y, 1.0);
    if (zCloth > 0.5 && zCloth < 1.5) { // hospital gown: one piece down to the knees
      shirt = max(shirt, isLeg * step(0.5, r.y) * (1. - step(r.y, 0.62 - 0.08*n3(r*8.))));
      pants = 0.;
    }
  } else {
    pants = isLeg * step(zPantsLo, r.y) * step(r.y, 1.02);
  }
  // tears
  float tearN = fbm3(sp * 9.);
  float tear = smoothstep(0.74 - zTear * 0.1, 0.755 - zTear * 0.1, tearN);
  float fray = smoothstep(0.71 - zTear * 0.1, 0.74 - zTear * 0.1, tearN) - tear;
  float cloth = max(shirt, pants) * (1. - tear);
  // ----- skin
  float mott = fbm3(sp * 7.), mott2 = fbm3(sp * 23.);
  vec3 skin = zSkin * (0.78 + 0.45 * mott) * (0.92 + 0.12 * mott2);
  float veinN = 1. - abs(n3(sp * 26.) * 2. - 1.);
  float veins = smoothstep(0.94, 0.985, veinN) * smoothstep(0.5, 0.75, n3(sp * 4.));
  skin = mix(skin, skin * vec3(0.55, 0.5, 0.75), veins * 0.6);
  float bruise = smoothstep(0.58, 0.75, fbm3(sp * 3.5 + 5.));
  skin = mix(skin, vec3(0.28, 0.12, 0.2), bruise * 0.55);
  float rot = smoothstep(0.6 - zRot * 0.12, 0.8, fbm3(sp * 5. + 9.));
  skin = mix(skin, vec3(0.06, 0.07, 0.03), rot * 0.8);
  float grime = fbm3(sp * 2. + 40.);
  skin *= 0.7 + 0.5 * grime;
  float eyeSock = smoothstep(0.035, 0.015, length((r.xy - vec2(sign(r.x)*0.032, 1.69)) * vec2(1., 1.4))) * step(0.07, r.z);
  skin *= 1. - eyeSock * 0.6;
  // lips/mouth cavity darken
  float mouth = smoothstep(0.045, 0.02, length((r.xy - vec2(0., 1.618)) * vec2(1., 2.2))) * step(0.08, r.z);
  skin = mix(skin, vec3(0.12, 0.02, 0.02), mouth * 0.85);
  // scalp hair (sparse, matted)
  float scalp = smoothstep(1.71, 1.75, r.y) + smoothstep(0.02, -0.04, r.z) * smoothstep(1.62, 1.7, r.y);
  float hairN = smoothstep(0.45, 0.6, fbm3(sp * 30. + vec3(0., r.y * 40., 0.)));
  skin = mix(skin, vec3(0.04, 0.035, 0.03), clamp(scalp, 0., 1.) * hairN * 0.92);
  // procedural wounds
  float wN = fbm3(sp * 4.2 + 13.);
  float wound = smoothstep(0.73 - zGore * 0.06, 0.76 - zGore * 0.06, wN) * (1. - isHand);
  float woundCore = smoothstep(0.79 - zGore * 0.06, 0.84, wN);
  // mouth blood running down chin/neck/chest
  float drool = step(0.0, r.z) * smoothstep(0.07, 0.02, ax + n3(vec3(r.x*90., r.y*4., 0.))*0.03) * smoothstep(1.63, 1.6, r.y) * smoothstep(1.2 - zBlood*0.15, 1.45, r.y);
  // dynamic hits
  float hitHole = 0., hitBlood = 0.;
  for (int i = 0; i < ${MAX_HITS}; i++){
    if (i >= zHitN) break;
    vec4 hp = zHits[i]; vec3 dv = vRest - hp.xyz; float d = length(dv);
    hitHole = max(hitHole, smoothstep(hp.w * 0.45, hp.w * 0.2, d));
    hitBlood = max(hitBlood, smoothstep(hp.w * 1.8, hp.w * 0.5, d + n3(vRest*120.)*0.01));
    float drip = smoothstep(0.02, 0.005, length(dv.xz) + n3(vec3(vRest.x*200., 0., vRest.z*200.))*0.01) * step(dv.y, 0.) * smoothstep(-0.28, 0., dv.y);
    hitBlood = max(hitBlood, drip * 0.9);
  }
  // ----- clothing
  float weave = n3(sp * 420.) * 0.5 + n3(vec3(sp.x*900., sp.y*90., sp.z*900.)) * 0.5;
  vec3 shirtC = zShirt * (0.8 + 0.3 * weave) * (0.75 + 0.35 * fbm3(sp * 6.));
  vec3 pantsC = zPants * (0.8 + 0.3 * weave) * (0.75 + 0.35 * fbm3(sp * 5. + 3.));
  vec3 clothC = shirt > 0.5 ? shirtC : pantsC;
  float dirt = smoothstep(0.4, 0.8, fbm3(sp * 3. + 21.)) * 0.6 + smoothstep(0.5, 0.1, r.y) * 0.4;
  clothC = mix(clothC, clothC * vec3(0.45, 0.38, 0.3), dirt);
  // blood soaking into cloth
  float soak = smoothstep(0.66 - zBlood * 0.12, 0.8, fbm3(sp * 2.5 + 31.)) + drool * 0.8;
  vec3 col = mix(skin, clothC, cloth);
  col *= 1. - fray * 0.4;
  vec3 bloodFresh = vec3(0.22, 0.01, 0.008), bloodDry = vec3(0.1, 0.025, 0.015);
  float bloodAll = clamp(max(max(soak * (cloth > 0.5 ? 1. : 0.6), drool), hitBlood), 0., 1.);
  col = mix(col, mix(bloodDry, bloodFresh, smoothstep(0.4, 0.9, n3(sp*11.))), bloodAll * 0.88);
  // wounds: raw flesh, dark cores
  vec3 flesh = mix(vec3(0.32, 0.05, 0.04), vec3(0.5, 0.18, 0.12), n3(sp*60.));
  col = mix(col, flesh, wound * (1. - cloth * 0.7));
  col = mix(col, vec3(0.04, 0.0, 0.0), woundCore * (1. - cloth * 0.7));
  col = mix(col, vec3(0.02, 0.0, 0.0), hitHole);
  // nails
  if (vPart > 2.5) { float tip = smoothstep(0.82, 0.86, fract(r.y * 0.0 + 0.9)); col = mix(col * 0.85, vec3(0.12, 0.09, 0.05), 0.0 * tip); }
  // ----- roughness, wetness, height
  zWetV = max(max(wound, bloodAll * 0.7), hitHole);
  zRoughV = mix(mix(0.55 - rot * 0.25, 0.92, cloth), 0.18, zWetV);
  zHeight = (mott2 - 0.5) * 0.25 * (1. - cloth) + weave * 0.15 * cloth - wound * 0.6 - woundCore * 0.6 - hitHole * 1.2 - veins * 0.1 + fray * 0.2;
  return col;
}
`;

export function createZombieMaterial() {
  const local = {
    zSeed: { value: 0 }, zSleeve: { value: 1.2 }, zPantsLo: { value: 0.1 }, zTear: { value: 0.5 }, zBlood: { value: 0.5 },
    zCloth: { value: 0 }, zH: { value: 1 }, zGore: { value: 0.3 }, zRot: { value: 0.3 },
    zSkin: { value: new THREE.Color(0.55, 0.52, 0.42) }, zShirt: { value: new THREE.Color(0.3, 0.3, 0.32) }, zPants: { value: new THREE.Color(0.12, 0.14, 0.2) },
    zHits: { value: Array.from({ length: MAX_HITS }, () => new THREE.Vector4(0, -10, 0, 0.03)) }, zHitN: { value: 0 },
  };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 });
  mat.userData.local = local;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, SHARED, local);
    shader.vertexShader = 'varying vec3 vWPos; attribute vec3 aRest; attribute float aPart; varying vec3 vRest; varying float vPart;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 _wp = modelMatrix * vec4(transformed, 1.0); vWPos = _wp.xyz; vRest = aRest; vPart = aPart;`);
    let fs = shader.fragmentShader;
    fs = '#define USE_GI\n' + COMMON_PARS + GI_PARS + Z_FUNCS + fs;
    fs = fs.replace('#include <map_fragment>', `vec3 zAlb = zombieSurface(); diffuseColor.rgb = zAlb;`);
    fs = fs.replace('#include <roughnessmap_fragment>', `float roughnessFactor = zRoughV;`);
    fs = fs.replace('#include <normal_fragment_maps>', `
      {
        float dHx = dFdx(zHeight), dHy = dFdy(zHeight);
        vec3 sp = -vViewPosition;
        vec3 sx = dFdx(sp), sy = dFdy(sp);
        vec3 R1 = cross(sy, normal), R2 = cross(normal, sx);
        float det = dot(sx, R1) * faceDirection;
        vec3 grad = sign(det) * (dHx * R1 + dHy * R2) * 0.012;
        normal = normalize(abs(det) * normal - grad);
      }`);
    fs = fs.replace('#include <lights_fragment_maps>', GI_LIGHTS_CHUNK);
    shader.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => 'zombie-v1';
  return mat;
}

/** randomized look per individual */
const SHIRTS = [[0.22, 0.21, 0.2], [0.34, 0.31, 0.26], [0.1, 0.13, 0.2], [0.26, 0.07, 0.06], [0.46, 0.45, 0.4], [0.12, 0.16, 0.1], [0.36, 0.28, 0.13], [0.06, 0.06, 0.07], [0.15, 0.22, 0.3]];
const PANTS = [[0.1, 0.12, 0.2], [0.2, 0.18, 0.14], [0.08, 0.08, 0.09], [0.26, 0.24, 0.2], [0.14, 0.18, 0.24]];
const SKINS = [[0.3, 0.29, 0.24], [0.27, 0.28, 0.23], [0.26, 0.21, 0.17], [0.17, 0.13, 0.1], [0.33, 0.3, 0.27], [0.24, 0.26, 0.2], [0.29, 0.25, 0.25]];

export function randomizeLook(mat, variant, rnd = Math.random) {
  const u = mat.userData.local;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  u.zSeed.value = rnd() * 100;
  u.zSkin.value.setRGB(...pick(SKINS)).multiplyScalar(0.92 + rnd() * 0.12);
  u.zShirt.value.setRGB(...pick(SHIRTS));
  u.zPants.value.setRGB(...pick(PANTS));
  u.zSleeve.value = rnd() < 0.5 ? 1.22 : 0.97;
  u.zPantsLo.value = rnd() < 0.85 ? 0.1 : 0.5;
  u.zTear.value = 0.3 + rnd() * 0.6;
  u.zBlood.value = 0.3 + rnd() * 0.7;
  u.zCloth.value = 0;
  u.zGore.value = 0.2 + rnd() * 0.6;
  u.zRot.value = 0.2 + rnd() * 0.6;
  if (variant === 'runner') { u.zCloth.value = 3; u.zPantsLo.value = 0.55; u.zTear.value = 0.9; u.zRot.value = 0.7; }
  if (variant === 'screamer') { u.zCloth.value = 1; u.zShirt.value.setRGB(0.3, 0.4, 0.4); u.zSkin.value.setRGB(0.34, 0.34, 0.31); u.zBlood.value = 1; }
  if (variant === 'brute') { u.zCloth.value = 0; u.zSleeve.value = 1.5; u.zShirt.value.setRGB(0.36, 0.3, 0.12); u.zPants.value.setRGB(0.22, 0.22, 0.12); u.zGore.value = 0.8; }
  if (variant === 'boss') { u.zCloth.value = 3; u.zSkin.value.setRGB(0.26, 0.17, 0.15); u.zRot.value = 1; u.zGore.value = 1; u.zBlood.value = 1; u.zPants.value.setRGB(0.15, 0.15, 0.15); }
  if (variant === 'crawler') { u.zTear.value = 0.95; u.zBlood.value = 1; u.zGore.value = 0.9; }
  u.zHitN.value = 0;
}
