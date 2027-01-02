// Procedural zombie surface shader (rest space): skin, decay, veins, bruising, layered and torn
// clothing (shirt, trousers, gown, lab jacket, security uniform, coveralls), shoes, hair, eyes,
// lips and gums, teeth, wounds, wet and dried blood, and dynamic bullet wounds. The vertex
// stage gives cloth real thickness and folds and gives each individual a fat/build morph; the
// fragment stage shades with occlusion baked from the body SDF.
import * as THREE from 'three';
import { SHARED, GI_PARS, COMMON_PARS, GI_LIGHTS_CHUNK, WATER_PARS, WATER_LIT, FEATURES } from '../render/materials.js';

export const MAX_HITS = 8;

// outfits (zCloth)
export const OUTFIT = { CIVIL: 0, GOWN: 1, PANTS: 3, LAB: 4, GUARD: 5, OVERALL: 6 };

// shared by both stages: uniforms, noise, and the clothing layout
const Z_COMMON = /* glsl */`
uniform float zSeed, zSleeve, zPantsLo, zTear, zBlood, zCloth, zH, zGore, zRot, zFat, zBare, zAge;
uniform vec3 zSkin, zShirt, zPants, zCoat, zShoe;
float h31(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
// value noise from a tiling 64^3 lattice texture: sampling at i + fade(f) with linear filtering is
// exactly smoothstep-interpolated value noise. Done in ALU (8 hashes per call, ~150 calls) the
// shader took 15+ s to compile on D3D (ANGLE on Windows, every browser cold, Firefox always)
uniform highp sampler3D zN3;
float n3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return textureLod(zN3, (i + f + 0.5) * (1. / 64.), 0.).r;
}
float fbm3(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a*n3(p); p = p*2.03 + 1.7; a *= .5; } return s / .9375; }
float fbm2(vec3 p){ return (n3(p) * 0.66 + n3(p * 2.03 + 1.7) * 0.34); }

struct ZC { float shirt; float pants; float coat; float belt; float shoe; float fray; float hand; float head; float arm; float leg; float torso; float foot; };

// r: rest position with y in canonical height
ZC zCloth_(vec3 r, vec3 sp){
  ZC c;
  float ax = abs(r.x);
  c.hand = smoothstep(1.0, 0.97, r.y) * step(0.3, ax);
  c.head = smoothstep(1.49, 1.53, r.y);
  c.arm = step(0.17, ax) * step(0.9, r.y) * (1. - c.head);
  c.leg = step(r.y, 0.96) * (1. - c.hand);
  c.torso = (1. - c.arm) * (1. - c.leg) * (1. - c.head) * (1. - c.hand);
  c.foot = c.leg * step(r.y, 0.125);
  float neckLine = 1.47 - 0.05 * smoothstep(0.0, 0.08, r.z) * (1. - smoothstep(0.03, 0.1, ax));
  float shirtA = max(c.torso * step(r.y, neckLine), c.arm * step(zSleeve, r.y));
  float pantsA = c.leg * step(zPantsLo, r.y) * step(r.y, 1.0);
  c.shirt = 0.; c.pants = 0.; c.coat = 0.; c.belt = 0.;
  if (zCloth < 0.5) { c.shirt = shirtA; c.pants = pantsA; }
  else if (zCloth < 1.5) { // hospital gown: one piece down to the knees, ragged hem
    c.shirt = max(shirtA, c.leg * step(0.62 - 0.08 * n3(r * 8.), r.y));
  }
  else if (zCloth < 3.5) { c.pants = c.leg * step(zPantsLo, r.y) * step(r.y, 1.02); }
  else if (zCloth < 4.5) { // lab jacket over shirt and trousers, open down the front
    c.shirt = shirtA; c.pants = pantsA;
    float open = (0.012 + 0.05 * smoothstep(1.36, 1.02, r.y)) * step(0.0, r.z);
    c.coat = max(c.torso * step(r.y, neckLine + 0.02) * step(open, ax + (1. - step(0.02, r.z)) * 9.), c.arm * step(0.985, r.y));
    // the hem hangs to the hips (the legs are separate, so it cannot become a skirt)
    c.coat *= step(0.9 + (n3(r * 30.) - 0.5) * 0.025, r.y);
  }
  else if (zCloth < 5.5) { c.shirt = shirtA; c.pants = pantsA; }
  else { // coveralls: one piece, sleeves to the wrist, legs to the ankle
    c.shirt = max(c.torso * step(r.y, neckLine + 0.01), c.arm * step(1.0, r.y));
    c.pants = c.leg * step(0.11, r.y);
  }
  if (zCloth < 0.5 || zCloth > 3.5) c.belt = (1. - c.head) * (1. - c.arm) * step(0.948, r.y) * step(r.y, 0.99) * step(ax, 0.3) * (zCloth > 5.5 ? 0. : 1.);
  c.shoe = c.foot * (1. - zBare);
  // tears through every layer; frayed rims around them
  float tearN = fbm3(sp * 9.);
  float tear = smoothstep(0.74 - zTear * 0.1, 0.755 - zTear * 0.1, tearN);
  c.fray = (smoothstep(0.71 - zTear * 0.1, 0.74 - zTear * 0.1, tearN) - tear) * max(max(c.shirt, c.pants), c.coat);
  float tearC = smoothstep(0.76 - zTear * 0.08, 0.775 - zTear * 0.08, fbm3(sp * 7. + 17.));
  c.shirt *= 1. - tear; c.pants *= 1. - tear; c.coat *= 1. - tearC;
  return c;
}
`;

const Z_VERT = /* glsl */`
attribute vec3 aRest; attribute float aPart; attribute float aAO;
varying vec3 vRest; varying float vPart; varying float vAO; varying vec3 vWPos;
${Z_COMMON}
vec3 zDisplace(vec3 pos, vec3 nrm){
  if (aPart > 0.5) return pos;
  vec3 r = aRest; r.y /= zH;
  vec3 sp = r + zSeed * 3.17;
  ZC c = zCloth_(r, sp);
  // build: fat sits on the torso and upper limbs, barely on the face, hands and feet
  float fatW = (1. - c.hand) * (1. - c.foot) * mix(1., 0.25, c.head) * (0.6 + 0.4 * c.torso);
  float off = zFat * fatW;
  // cloth thickness, loose folds that hang along gravity, belt and coat on top
  float cl = max(c.shirt, c.pants);
  float fold = (fbm2(vec3(sp.x * 7., sp.y * 2.2, sp.z * 7.)) - 0.5);
  off += cl * (0.0045 + fold * 0.006);
  off += c.coat * (0.0105 + fold * 0.008);
  off += c.belt * 0.0035;
  // rolled cuffs and hems leave a lip at the edge
  off += c.shirt * c.arm * smoothstep(zSleeve + 0.02, zSleeve, r.y) * 0.003 * step(zCloth, 5.5);
  off += c.shoe * (0.004 + 0.004 * smoothstep(0.03, 0.012, r.y));
  return pos + nrm * off;
}
`;

const Z_FUNCS = /* glsl */`
varying vec3 vRest; varying float vPart; varying float vAO;
uniform vec4 zHits[${MAX_HITS}];
uniform int zHitN;
uniform float zHuman; // 1 = a living survivor: healthy skin and eyes, no decay
uniform float zGlove, zCamo, zHood; uniform vec3 zGear;
${Z_COMMON}
float zHeight; float zRoughV; float zWetV; float zMetalV;
vec3 zombieSurface(){
  vec3 r = vRest; r.y /= zH;
  vec3 sp = r + zSeed * 3.17;
  float ax = abs(r.x);
  zHeight = 0.; zWetV = 0.; zMetalV = 0.;
  // ----- soldier kit: hard gear (scuffed polymer and cordura), lens glass, mask rubber
  if (vPart > 5.5) {
    if (vPart < 6.5) {
      float wear = fbm3(sp * 9. + 3.), fib = n3(sp * 240.);
      vec3 col = zGear * (0.78 + 0.32 * wear) * (0.9 + 0.12 * fib);
      col = mix(col, col * vec3(0.7, 0.66, 0.6), smoothstep(0.55, 0.8, fbm3(sp * 3. + 40.)) * 0.5); // grime
      zRoughV = 0.68 - wear * 0.12; zHeight = fib * 0.04 + wear * 0.08;
      return col * mix(0.5, 1., vAO);
    }
    if (vPart < 7.5) { zRoughV = 0.03; zWetV = 1.; return vec3(0.012, 0.016, 0.02); }
    float rb = n3(sp * 70.);
    zRoughV = 0.45 + rb * 0.15; zHeight = rb * 0.2;
    return vec3(0.028, 0.028, 0.026) * (0.8 + 0.4 * rb) * mix(0.45, 1., vAO);
  }
  // ----- eyes: milky, clouded corneas with burst vessels, always wet
  if (vPart > 0.5 && vPart < 1.5) {
    vec3 c = vec3(sign(r.x)*0.032, 1.692, 0.094);
    vec3 d = normalize(r - c);
    float iris = smoothstep(0.84, 0.885, d.z);
    float limbal = smoothstep(0.8, 0.86, d.z) * (1. - smoothstep(0.87, 0.9, d.z));
    float pupil = smoothstep(0.962, 0.975, d.z);
    float vein = smoothstep(0.6, 0.7, n3(d*22. + zSeed)) * (1. - iris) * (0.5 + 0.5 * zRot);
    float burst = smoothstep(0.78, 0.85, n3(d*5. + zSeed * 1.7)) * (1. - iris);
    vec3 col = mix(vec3(0.5, 0.44, 0.31), vec3(0.4, 0.05, 0.035), clamp(vein * 0.8 + burst * 0.9, 0., 1.));
    vec3 irisC = mix(vec3(0.34, 0.37, 0.33), vec3(0.3, 0.25, 0.17), step(0.5, fract(zSeed * 0.37)));
    irisC *= 0.8 + 0.4 * n3(vec3(atan(d.y, d.x) * 9., d.z * 40., zSeed));
    col = mix(col, irisC, iris);
    col = mix(col, col * 0.55, limbal);
    col = mix(col, vec3(0.42, 0.43, 0.4), pupil); // cataract instead of a black pupil
    col = mix(col, vec3(0.6, 0.62, 0.58), iris * 0.35); // corneal clouding
    if (zHuman > 0.5) {
      // living eye: off-white sclera with faint vessels, a fibrous iris, a black pupil, darker limbal ring
      vec3 hIris = mix(vec3(0.16, 0.09, 0.04), vec3(0.2, 0.26, 0.3), step(0.6, fract(zSeed * 0.37)));
      hIris *= 0.65 + 0.7 * n3(vec3(atan(d.y, d.x) * 14., d.z * 60., zSeed));
      vec3 scl = mix(vec3(0.78, 0.74, 0.68), vec3(0.62, 0.3, 0.26), vein * 0.25) * (0.9 + 0.1 * n3(d * 30.));
      col = mix(scl, hIris, iris);
      col = mix(col, col * 0.35, limbal);
      col = mix(col, vec3(0.012), smoothstep(0.958, 0.968, d.z));
    }
    zRoughV = 0.04; zWetV = 1.;
    return col * 0.42 * mix(0.35, 1., vAO);
  }
  // ----- teeth: yellowed, stained at the gum line, chipped
  if (vPart > 1.5 && vPart < 2.5) {
    zRoughV = 0.32; zWetV = 0.5;
    float rot = n3(r*300.);
    float gum = step(1.615, r.y) * smoothstep(1.628, 1.632, r.y) + (1. - step(1.615, r.y)) * smoothstep(1.606, 1.6, r.y);
    vec3 col = mix(vec3(0.4, 0.33, 0.2), vec3(0.14, 0.08, 0.04), smoothstep(0.5, 0.8, rot));
    col = mix(col, vec3(0.2, 0.05, 0.04), gum * 0.7);
    col = mix(col, mix(vec3(0.62, 0.58, 0.5), vec3(0.48, 0.2, 0.18), gum), zHuman);
    return col * mix(1., 0.55, step(r.y, 1.615));
  }
  // ----- hair: greasy, matted clumps
  if (vPart > 3.5 && vPart < 4.5) {
    float strand = n3(vec3(vRest.x * 900., vRest.y * 60., vRest.z * 900.));
    vec3 base = mix(vec3(0.035, 0.028, 0.022), vec3(0.09, 0.065, 0.04), step(0.6, fract(zSeed * 0.61)));
    base = mix(base, vec3(0.16, 0.15, 0.14), step(0.8, fract(zSeed * 0.23)) * 0.6); // greying
    zRoughV = mix(0.4, 0.5, zHuman); zWetV = 0.35 * (1. - zHuman);
    zHeight = strand * 0.3;
    return base * (0.55 + 0.9 * strand) * mix(0.6, 1., vAO);
  }
  ZC c = zCloth_(r, sp);
  // ----- skin
  float mott = fbm3(sp * 7.), mott2 = fbm3(sp * 23.);
  vec3 skin = zSkin * 0.78 * (0.68 + 0.6 * mott) * (0.88 + 0.2 * mott2);
  // pores and fine wrinkles (height only), heavier on the face and joints
  // fade with the pixel footprint so they never alias into moire at a distance
  float pxs = length(fwidth(vRest));
  float poreK = 1. - smoothstep(0.0012, 0.003, pxs), wrinkK = 1. - smoothstep(0.0015, 0.004, pxs);
  float pores = mix(0.5, n3(sp * 260.), poreK), wrink = mix(0.5, sin(r.y * 700. + n3(sp * 40.) * 5.) * 0.5 + 0.5, wrinkK);
  float faceZ = smoothstep(1.55, 1.62, r.y) * step(0.04, r.z);
  // wrinkles only where faces fold: forehead, crow's feet, and the naso-labial line
  float wrinkW = smoothstep(1.71, 1.73, r.y) * smoothstep(1.77, 1.75, r.y) * step(0.06, r.z)
               + smoothstep(0.012, 0.0, abs(length(r.xy - vec2(sign(r.x) * 0.032, 1.692)) - 0.026)) * step(0.045, ax) * step(0.06, r.z) * 0.7;
  // sallow-green and grey-blue patches, darker at the extremities
  float dk = 1. - zHuman; // decay amount
  skin = mix(skin, skin * vec3(0.9, 1.0, 0.72), smoothstep(0.45, 0.75, fbm3(sp * 2.2 + 60.)) * 0.6 * dk);
  skin = mix(skin, skin * vec3(0.72, 0.78, 0.92), smoothstep(0.5, 0.8, fbm3(sp * 1.6 + 80.)) * 0.5 * dk);
  // living skin: warm flush on cheeks, nose, ears and knuckles
  float flush = (smoothstep(0.03, 0.0, length(vec2(ax - 0.048, r.y - 1.655))) * step(0.05, r.z) + smoothstep(0.016, 0.0, length(vec2(r.x, r.y - 1.665))) * step(0.09, r.z) + c.hand * 0.4) * zHuman;
  skin = mix(skin, skin * vec3(1.18, 0.9, 0.86), clamp(flush, 0., 1.) * 0.45);
  float extremity = max(c.hand, c.foot) + (vPart > 2.5 ? 1. : 0.);
  float tipN = vPart > 4.5 ? 1. : 0.; // fingertips: necrotic, with grimy broken nails
  skin = mix(skin, skin * vec3(0.7, 0.58, 0.64), clamp(extremity, 0., 1.) * 0.35 * dk);
  skin = mix(skin, mix(vec3(0.07, 0.055, 0.05) * (0.6 + 0.8 * n3(sp * 400.)), skin * vec3(1.1, 0.95, 0.92), zHuman), tipN * 0.3);
  float veinN = 1. - abs(n3(sp * 26.) * 2. - 1.);
  float veins = smoothstep(0.88, 0.97, veinN) * smoothstep(0.55, 0.8, n3(sp * 4.)) * (0.4 + 0.6 * zRot) * mix(1., 0.15, zHuman);
  skin = mix(skin, skin * vec3(0.62, 0.6, 0.82), veins * 0.45);
  float bruise = smoothstep(0.58, 0.75, fbm3(sp * 3.5 + 5.)) * dk;
  skin = mix(skin, vec3(0.26, 0.11, 0.19), bruise * 0.55);
  float rot = smoothstep(0.6 - zRot * 0.12, 0.8, fbm3(sp * 5. + 9.)) * dk;
  skin = mix(skin, vec3(0.06, 0.07, 0.03), rot * 0.8);
  float grime = fbm3(sp * 2. + 40.);
  skin *= mix(0.7 + 0.5 * grime, 0.9 + 0.18 * grime, zHuman);
  // face: sunken dark sockets, raw lid margins, bluish lips, dark gums inside the mouth
  vec2 ec = vec2(sign(r.x) * 0.032, 1.692);
  float eyeD = length((r.xy - ec) * vec2(1., 1.25));
  float eyeSock = smoothstep(0.036, 0.016, eyeD) * step(0.07, r.z);
  skin *= 1. - eyeSock * mix(0.45, 0.12, zHuman);
  float lids = smoothstep(0.024, 0.016, eyeD) * step(0.085, r.z);
  skin = mix(skin, skin * mix(vec3(0.66, 0.56, 0.58), vec3(0.9, 0.84, 0.82), zHuman), lids * 0.6); // bruised, purplish lids
  float lidRim = smoothstep(0.0165, 0.0142, eyeD) * smoothstep(0.012, 0.0138, eyeD) * step(0.085, r.z);
  skin = mix(skin, vec3(0.17, 0.07, 0.06), lidRim * mix(0.55, 0.3, zHuman));
  float lipD = length((r.xy - vec2(0., 1.62 - 0.006 * zAge)) * vec2(1., 1.7));
  float lips = smoothstep(0.034, 0.026, lipD) * step(0.088, r.z);
  skin = mix(skin, mix(vec3(0.22, 0.13, 0.17), skin * vec3(1.08, 0.7, 0.68), zHuman), lips * 0.7);
  float mouthIn = smoothstep(0.034, 0.02, lipD) * (1. - step(0.1, r.z)) * step(0.06, r.z);
  skin = mix(skin, vec3(0.13, 0.015, 0.02), mouthIn * 0.9);
  float nostril = smoothstep(0.009, 0.004, length(vec2(ax - 0.0075, r.y - 1.6555))) * step(0.1, r.z);
  skin *= 1. - nostril * 0.7;
  // scalp: matted, thinning hair painted under the clumps
  float scalp = smoothstep(1.71, 1.75, r.y) + smoothstep(0.02, -0.04, r.z) * smoothstep(1.62, 1.7, r.y);
  float hairN = smoothstep(0.4, 0.7, fbm3(sp * 30. + vec3(0., r.y * 40., 0.))) * (0.35 + 0.65 * smoothstep(0.35, 0.6, fbm3(sp * 3.)));
  skin = mix(skin, skin * vec3(0.35, 0.33, 0.3), clamp(scalp, 0., 1.) * hairN * 0.75); // stubble and thinning patches
  // procedural wounds with an inflamed rim
  float wN = fbm3(sp * 4.2 + 13.);
  float wound = smoothstep(0.73 - zGore * 0.06, 0.76 - zGore * 0.06, wN) * (1. - c.hand) * dk;
  float woundCore = smoothstep(0.79 - zGore * 0.06, 0.84, wN) * dk;
  float woundRim = smoothstep(0.68 - zGore * 0.06, 0.73 - zGore * 0.06, wN) * (1. - wound) * (1. - c.hand) * dk;
  skin = mix(skin, vec3(0.36, 0.14, 0.1), woundRim * 0.55);
  // mouth blood running down chin/neck/chest
  // runs from the mouth split into rivulets that end at different heights
  float rx = r.x + (n3(vec3(r.y * 9., zSeed, 0.)) - 0.5) * 0.03;
  float cell = floor(rx * 26. + zSeed), cw = h31(vec3(cell, zSeed, 3.));
  float riv = abs(fract(rx * 26. + zSeed) - 0.5) * 2. / (0.35 + 0.9 * cw) + step(cw, 0.35) * 9.; // some cells carry no run
  float rivEnd = 1.45 - (0.08 + zBlood * 0.25) * h31(vec3(cell, zSeed, 1.));
  float drool = step(0.0, r.z) * smoothstep(0.06, 0.025, ax) * smoothstep(1.63, 1.6, r.y)
              * max(smoothstep(1.56, 1.6, r.y), smoothstep(0.55, 0.2, riv) * smoothstep(rivEnd - 0.01, rivEnd + 0.02, r.y)) * dk;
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
  float weaveK = 1. - smoothstep(0.0008, 0.0025, length(fwidth(vRest)));
  float weave = mix(0.5, n3(sp * 420.) * 0.5 + n3(vec3(sp.x*900., sp.y*90., sp.z*900.)) * 0.5, weaveK);
  float fold = fbm2(vec3(sp.x * 7., sp.y * 2.2, sp.z * 7.));
  float crease = smoothstep(0.1, 0.0, abs(r.y - 0.55)) * c.leg + smoothstep(0.08, 0.0, abs(r.y - 1.17)) * c.arm + smoothstep(0.06, 0.0, abs(r.y - 0.9)) * c.leg;
  // creases: broken ridges around the joints, mostly in the normal, barely in the colour
  float creaseL = (1. - abs(n3(vec3(r.x * 40., r.y * 150., r.z * 40.) + zSeed) * 2. - 1.)) * smoothstep(0.35, 0.75, n3(sp * 18.)) * crease * weaveK;
  vec3 shirtC = zShirt * (0.82 + 0.28 * weave) * (0.75 + 0.35 * fbm3(sp * 6.));
  vec3 pantsC = zPants * (0.82 + 0.28 * weave) * (0.75 + 0.35 * fbm3(sp * 5. + 3.));
  if (zCamo > 0.5) {
    // woodland-style camouflage: two blotch layers over the base tone, same pattern on both garments
    vec3 cp = r * vec3(4.5, 2.6, 4.5) + zSeed;
    float b1 = smoothstep(0.52, 0.56, fbm3(cp + 11.)), b2 = smoothstep(0.58, 0.62, fbm3(cp * 1.4 + 29.));
    vec3 camo = mix(mix(zShirt, zShirt * vec3(0.55, 0.52, 0.42), b1), vec3(0.05, 0.047, 0.04), b2 * 0.85);
    shirtC = camo * (0.85 + 0.22 * weave); pantsC = mix(camo, camo * vec3(1.05, 0.98, 0.9), 0.3) * (0.85 + 0.22 * weave);
  }
  if (zCloth > 5.5) pantsC = shirtC;
  // seams: shoulders, flanks, outer trouser legs
  float seam = smoothstep(0.004, 0.0015, abs(abs(r.z) - 0.0)) * step(0.1, ax) * (c.torso + c.leg) * step(r.y, 1.42)
             + smoothstep(0.006, 0.002, abs(ax - 0.175)) * step(1.36, r.y) * c.shirt;
  // uniform details
  float placket = 0.;
  if (zCloth < 0.5 || zCloth > 4.5) placket = smoothstep(0.006, 0.003, ax) * step(0.05, r.z) * step(1.0, r.y) * step(r.y, 1.45);
  float buttons = placket * step(0.6, fract(r.y * 14.)) * step(fract(r.y * 14.), 0.8) * step(zCloth, 5.5);
  shirtC *= 1. - placket * 0.25;
  shirtC = mix(shirtC, vec3(0.55, 0.52, 0.46), buttons);
  float patch_ = 0., badge = 0., tag = 0., reflect_ = 0., zipper = 0.;
  if (zCloth > 4.5 && zCloth < 5.5) {
    badge = smoothstep(0.016, 0.012, length((r.xy - vec2(0.075, 1.37)) * vec2(1., 0.8))) * step(0.06, r.z) * c.shirt;
    // shoulder patch on the outside of each upper arm (the arm axis runs out and down in the A-pose)
    float armAx = 0.19 * (0.75 + 0.25 * zH) + (1.44 - r.y) * 0.5;
    patch_ = step(armAx + 0.02, ax) * smoothstep(1.3, 1.305, r.y) * smoothstep(1.375, 1.37, r.y) * step(abs(r.z), 0.03) * c.arm * c.shirt;
    shirtC = mix(shirtC, vec3(0.22, 0.2, 0.1), patch_);
  }
  if (zCloth > 5.5) {
    zipper = smoothstep(0.005, 0.0025, ax) * step(0.05, r.z) * step(0.9, r.y) * step(r.y, 1.44);
    reflect_ = (smoothstep(0.012, 0.008, abs(r.y - 0.36)) * c.leg + smoothstep(0.012, 0.008, abs(r.y - 1.08)) * c.arm) * max(c.shirt, c.pants);
    shirtC = mix(shirtC, vec3(0.5, 0.5, 0.47), reflect_); pantsC = mix(pantsC, vec3(0.5, 0.5, 0.47), reflect_);
  }
  vec3 coatC = zCoat * (0.86 + 0.2 * weave) * (0.8 + 0.25 * fbm3(sp * 4. + 70.));
  if (zCloth > 3.5 && zCloth < 4.5) {
    tag = step(abs(r.x - 0.08), 0.03) * step(abs(r.y - 1.36), 0.012) * step(0.05, r.z) * c.coat;
    float pocket = smoothstep(0.004, 0.0015, abs(max(abs(r.x + 0.085) - 0.035, abs(r.y - 1.33) - 0.04))) * step(0.05, r.z) * c.coat;
    coatC *= 1. - pocket * 0.3;
    coatC = mix(coatC, vec3(0.75, 0.72, 0.6), tag * 0.5);
  }
  float dirt = (smoothstep(0.4, 0.8, fbm3(sp * 3. + 21.)) * 0.6 + smoothstep(0.5, 0.1, r.y) * 0.4) * mix(1., 0.4, zHuman);
  vec3 clothC = c.shirt > 0.5 ? shirtC : pantsC;
  float cloth = max(c.shirt, c.pants);
  clothC *= 1. - seam * 0.3 - creaseL * 0.05;
  clothC = mix(clothC, clothC * vec3(0.45, 0.38, 0.3), dirt);
  coatC = mix(coatC, coatC * vec3(0.5, 0.42, 0.32), dirt * 0.9);
  vec3 col = mix(skin, clothC, cloth);
  col = mix(col, coatC, c.coat);
  float glove = c.hand * zGlove;   // tactical gloves
  col = mix(col, zGear * 0.45 * (0.8 + 0.3 * weave) * mix(0.5, 1., vAO), glove);
  // CBRN hood / balaclava: knit fabric over the whole head and neck (the mask covers the face)
  float hood = zHood * smoothstep(1.44, 1.47, r.y);
  col = mix(col, vec3(0.032, 0.033, 0.03) * (0.75 + 0.5 * weave) * mix(0.5, 1., vAO), hood);
  // belt with a buckle, shoes with soles and laces
  vec3 beltC = vec3(0.045, 0.035, 0.03) * (0.8 + 0.4 * n3(sp * 200.));
  float buckle = c.belt * step(ax, 0.022) * step(0.05, r.z);
  col = mix(col, beltC, c.belt * (1. - c.coat));
  col = mix(col, vec3(0.42, 0.4, 0.36), buckle * (1. - c.coat));
  float sole = c.shoe * smoothstep(0.03, 0.026, r.y);
  float laces = c.shoe * step(0.04, r.z - 0.0) * step(0.06, r.y) * smoothstep(0.016, 0.01, abs(abs(r.x) - 0.118)) * step(0.5, fract(r.z * 60.));
  vec3 shoeC = zShoe * (0.75 + 0.35 * fbm3(sp * 40.)) * (0.75 + 0.25 * vAO);
  col = mix(col, shoeC, c.shoe);
  col = mix(col, vec3(0.04, 0.04, 0.04), sole);
  col = mix(col, vec3(0.2, 0.19, 0.16), laces);
  float fray = c.fray * (1. - c.coat);
  col *= 1. - fray * 0.4;
  // blood: soaks into cloth, runs from the mouth; fresh is dark and glossy, old is crusted brown
  float anyCloth = max(cloth, c.coat);
  float soak = (smoothstep(0.66 - zBlood * 0.12, 0.8, fbm3(sp * 2.5 + 31.)) + drool * 0.8) * dk;
  float bloodAll = clamp(max(max(soak * (anyCloth > 0.5 ? 1. : 0.6), drool), hitBlood), 0., 1.);
  float fresh = clamp(max(smoothstep(0.45, 0.8, n3(sp * 11.)), max(hitBlood, drool)), 0., 1.);
  vec3 bloodFresh = vec3(0.095, 0.004, 0.003), bloodDry = vec3(0.045, 0.02, 0.012);
  vec3 bloodC = mix(bloodDry, bloodFresh, fresh);
  // soaked fabric shows the blood darker at the edges where it dried first
  float soakEdge = smoothstep(0.0, 0.35, bloodAll) * (1. - smoothstep(0.35, 0.8, bloodAll));
  col = mix(col, bloodC * (1. - soakEdge * 0.4), bloodAll * 0.9);
  // wounds: raw flesh, dark cores
  vec3 flesh = mix(vec3(0.3, 0.045, 0.035), vec3(0.48, 0.17, 0.11), n3(sp*60.));
  col = mix(col, flesh, wound * (1. - anyCloth * 0.7));
  col = mix(col, vec3(0.035, 0.0, 0.0), woundCore * (1. - anyCloth * 0.7));
  col = mix(col, vec3(0.02, 0.0, 0.0), hitHole);
  // ----- roughness, wetness, metal, height
  float wetBlood = bloodAll * fresh;
  zWetV = max(max(wound, wetBlood), hitHole);
  zWetV = max(zWetV, max(mouthIn, lidRim) * 0.8);
  float rough = mix(0.58 - rot * 0.2 - faceZ * 0.12 + pores * 0.12, 0.9, anyCloth);
  rough = mix(rough, 0.62, c.shoe); rough = mix(rough, 0.85, sole); rough = mix(rough, 0.75, glove); rough = mix(rough, 0.9, hood);
  rough = mix(rough, 0.55, lips * 0.5);
  rough = mix(rough, 0.38, tipN * 0.5);
  rough = mix(rough, 0.8, bloodAll * (1. - fresh)); // dried blood is matte
  zRoughV = mix(rough, 0.07, zWetV);
  zMetalV = max(max(buckle * (1. - c.coat), badge), zipper * 0.7) * 0.85;
  if (zMetalV > 0.1) { col = mix(col, vec3(0.42, 0.38, 0.3) * (0.5 + 0.5 * n3(sp * 300.)) * (1. - dirt * 0.5), zMetalV); zRoughV = mix(0.35, 0.55, dirt); }
  col = mix(col, vec3(0.6, 0.58, 0.55), reflect_ * 0.2);
  zHeight = ((mott2 - 0.5) * 0.12 + (pores - 0.5) * 0.18 + (wrink - 0.5) * wrinkW * 0.16 * smoothstep(0.35, 0.65, n3(sp * 60.))) * (1. - anyCloth) + weave * 0.15 * anyCloth + (fold - 0.5) * 0.4 * anyCloth
          - creaseL * 0.25 - seam * 0.2 - wound * 0.6 - woundCore * 0.6 - hitHole * 1.2 - veins * 0.1 + fray * 0.2
          + woundRim * 0.15 + bloodAll * (1. - fresh) * n3(sp * 160.) * 0.3 + laces * 0.2 - sole * 0.1;
  return col;
}
`;

/** the shared lattice for n3(): 64^3 random values, wrapping, linear filtered */
let N3 = null;
function noiseLattice() {
  if (N3) return N3;
  const N = 64, d = new Uint8Array(N * N * N);
  let st = 0x9e3779b9;
  for (let k = 0; k < d.length; k++) { st ^= st << 13; st ^= st >>> 17; st ^= st << 5; d[k] = (st >>> 0) & 255; }
  N3 = new THREE.Data3DTexture(d, N, N, N);
  N3.format = THREE.RedFormat; N3.type = THREE.UnsignedByteType;
  N3.minFilter = N3.magFilter = THREE.LinearFilter; N3.wrapS = N3.wrapT = N3.wrapR = THREE.RepeatWrapping;
  N3.generateMipmaps = false; N3.unpackAlignment = 1; N3.needsUpdate = true;
  return N3;
}

export function createZombieMaterial() {
  const local = {
    zSeed: { value: 0 }, zSleeve: { value: 1.2 }, zPantsLo: { value: 0.1 }, zTear: { value: 0.5 }, zBlood: { value: 0.5 },
    zCloth: { value: 0 }, zH: { value: 1 }, zGore: { value: 0.3 }, zRot: { value: 0.3 }, zFat: { value: 0 }, zBare: { value: 0 }, zAge: { value: 0 },
    zSkin: { value: new THREE.Color(0.55, 0.52, 0.42) }, zShirt: { value: new THREE.Color(0.3, 0.3, 0.32) }, zPants: { value: new THREE.Color(0.12, 0.14, 0.2) },
    zCoat: { value: new THREE.Color(0.6, 0.6, 0.57) }, zShoe: { value: new THREE.Color(0.06, 0.05, 0.045) }, zHuman: { value: 0 }, zGlove: { value: 0 }, zCamo: { value: 0 }, zHood: { value: 0 }, zGear: { value: new THREE.Color(0.2, 0.2, 0.15) },
    zN3: { value: noiseLattice() },
    zHits: { value: Array.from({ length: MAX_HITS }, () => new THREE.Vector4(0, -10, 0, 0.03)) }, zHitN: { value: 0 },
  };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 });
  mat.userData.local = local;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, SHARED, local);
    let vs = Z_VERT + shader.vertexShader;
    vs = vs.replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = zDisplace(transformed, normal); // rest-space normal: skinning comes after`);
    vs = vs.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 _wp = modelMatrix * vec4(transformed, 1.0); vWPos = _wp.xyz; vRest = aRest; vPart = aPart; vAO = aAO;`);
    shader.vertexShader = vs;
    let fs = shader.fragmentShader;
    fs = '#define USE_GI\n' + COMMON_PARS + GI_PARS + (FEATURES.water ? WATER_PARS : '') + Z_FUNCS + (FEATURES.water ? fs.replace('#include <opaque_fragment>', WATER_LIT) : fs);
    fs = fs.replace('#include <map_fragment>', `vec3 zAlb = zombieSurface(); diffuseColor.rgb = zAlb * mix(0.62, 1.0, vAO);`);
    fs = fs.replace('#include <roughnessmap_fragment>', `float roughnessFactor = zRoughV;`);
    fs = fs.replace('#include <metalnessmap_fragment>', `float metalnessFactor = zMetalV;`);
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
    fs = fs.replace('#include <lights_fragment_maps>', GI_LIGHTS_CHUNK + `
        irradiance *= vAO; radiance *= mix(vAO, 1.0, 0.35);`);
    shader.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => 'zombie-v3' + (FEATURES.water ? 'w' : '');
  return mat;
}

/** randomized look per individual */
const SHIRTS = [[0.22, 0.21, 0.2], [0.34, 0.31, 0.26], [0.1, 0.13, 0.2], [0.26, 0.07, 0.06], [0.34, 0.33, 0.29], [0.12, 0.16, 0.1], [0.36, 0.28, 0.13], [0.06, 0.06, 0.07], [0.15, 0.22, 0.3], [0.3, 0.34, 0.38]];
const PANTS = [[0.1, 0.12, 0.2], [0.2, 0.18, 0.14], [0.08, 0.08, 0.09], [0.26, 0.24, 0.2], [0.14, 0.18, 0.24], [0.18, 0.19, 0.14]];
const SKINS = [[0.3, 0.29, 0.24], [0.27, 0.28, 0.23], [0.26, 0.21, 0.17], [0.17, 0.13, 0.1], [0.33, 0.3, 0.27], [0.24, 0.26, 0.2], [0.29, 0.25, 0.25], [0.21, 0.17, 0.13], [0.12, 0.09, 0.07]];
const SHOES = [[0.05, 0.045, 0.04], [0.14, 0.09, 0.06], [0.25, 0.25, 0.24], [0.08, 0.08, 0.09], [0.2, 0.15, 0.1]];
// facility uniforms: [shirt, trousers/coverall, coat]
const LAB = { shirt: [[0.34, 0.38, 0.42], [0.42, 0.4, 0.36], [0.16, 0.2, 0.28]], coat: [0.48, 0.48, 0.46] };
const GUARD = { shirt: [0.07, 0.09, 0.14], pants: [0.05, 0.06, 0.08] };
const OVERALLS = [[0.42, 0.2, 0.06], [0.24, 0.26, 0.2], [0.13, 0.18, 0.3], [0.38, 0.34, 0.2]];

export function randomizeLook(mat, variant, rnd = Math.random) {
  const u = mat.userData.local;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  u.zSeed.value = rnd() * 100;
  u.zSkin.value.setRGB(...pick(SKINS)).multiplyScalar(0.92 + rnd() * 0.12);
  u.zShirt.value.setRGB(...pick(SHIRTS));
  u.zPants.value.setRGB(...pick(PANTS));
  u.zShoe.value.setRGB(...pick(SHOES));
  u.zCoat.value.setRGB(0.62, 0.62, 0.6);
  u.zSleeve.value = rnd() < 0.5 ? 1.22 : 0.97;
  u.zPantsLo.value = rnd() < 0.85 ? 0.1 : 0.5;
  u.zTear.value = 0.3 + rnd() * 0.6;
  u.zBlood.value = 0.3 + rnd() * 0.7;
  u.zCloth.value = OUTFIT.CIVIL;
  u.zGore.value = 0.2 + rnd() * 0.6;
  u.zRot.value = 0.2 + rnd() * 0.6;
  u.zFat.value = -0.003 + rnd() * 0.01;
  u.zBare.value = rnd() < 0.08 ? 1 : 0;
  u.zAge.value = rnd();
  // the facility's staff: lab, security and maintenance
  const roll = rnd();
  const staff = (o) => {
    u.zCloth.value = o;
    if (o === OUTFIT.LAB) { u.zShirt.value.setRGB(...pick(LAB.shirt)); u.zCoat.value.setRGB(...LAB.coat).multiplyScalar(0.85 + rnd() * 0.2); u.zSleeve.value = 0.97; }
    if (o === OUTFIT.GUARD) { u.zShirt.value.setRGB(...GUARD.shirt); u.zPants.value.setRGB(...GUARD.pants); u.zShoe.value.setRGB(0.03, 0.03, 0.03); u.zSleeve.value = rnd() < 0.5 ? 1.22 : 0.97; u.zPantsLo.value = 0.1; }
    if (o === OUTFIT.OVERALL) { u.zShirt.value.setRGB(...pick(OVERALLS)); u.zShoe.value.setRGB(0.1, 0.07, 0.04); u.zTear.value *= 0.45; } // heavy fabric
    u.zBare.value = 0;
  };
  if (variant === 'walker' || variant === 'crawler') {
    if (roll < 0.22) staff(OUTFIT.LAB); else if (roll < 0.4) staff(OUTFIT.GUARD); else if (roll < 0.58) staff(OUTFIT.OVERALL);
  }
  if (variant === 'runner') { u.zCloth.value = OUTFIT.PANTS; u.zPantsLo.value = 0.55; u.zTear.value = 0.9; u.zRot.value = 0.7; u.zBare.value = 1; u.zFat.value = -0.005; }
  if (variant === 'screamer') { u.zCloth.value = OUTFIT.GOWN; u.zShirt.value.setRGB(0.3, 0.4, 0.4); u.zSkin.value.setRGB(0.34, 0.34, 0.31); u.zBlood.value = 1; u.zBare.value = 1; u.zFat.value = -0.004; }
  if (variant === 'patient') { u.zCloth.value = OUTFIT.GOWN; u.zShirt.value.setRGB(...[[0.42, 0.52, 0.62], [0.46, 0.57, 0.53], [0.58, 0.56, 0.50]][Math.floor(rnd() * 3)]); u.zSkin.value.setRGB(0.60, 0.57, 0.47); u.zBlood.value = 0.3 + rnd() * 0.4; u.zBare.value = 1; }
  if (variant === 'lineman') { u.zCloth.value = OUTFIT.OVERALL; u.zShirt.value.setRGB(...pick([[0.26, 0.28, 0.32], [0.20, 0.25, 0.34], [0.32, 0.29, 0.24]])); u.zPants.value.setRGB(...pick([[0.12, 0.13, 0.16], [0.15, 0.14, 0.12]])); u.zShoe.value.setRGB(0.05, 0.04, 0.03); u.zTear.value *= 0.45; u.zBare.value = 0; u.zBlood.value = 0.2 + rnd() * 0.5; }
  if (variant === 'drowned') { const k = 0.9 + rnd() * 0.2, g = rnd() * 0.03; u.zCloth.value = OUTFIT.CIVIL; u.zSkin.value.setRGB(0.245 * k, 0.262 * k + g, 0.225 * k); u.zShirt.value.setRGB(...pick([[0.24, 0.30, 0.33], [0.28, 0.27, 0.22], [0.20, 0.24, 0.30]])); u.zPants.value.setRGB(...pick([[0.13, 0.14, 0.11], [0.12, 0.13, 0.15], [0.17, 0.14, 0.08]])); u.zBare.value = 1; u.zBlood.value = rnd() * 0.15; }
  if (variant === 'brute') {
    if (roll < 0.5) staff(OUTFIT.OVERALL); else { u.zCloth.value = OUTFIT.CIVIL; u.zShirt.value.setRGB(0.36, 0.3, 0.12); u.zPants.value.setRGB(0.22, 0.22, 0.12); }
    u.zSleeve.value = u.zCloth.value === OUTFIT.OVERALL ? u.zSleeve.value : 1.5; u.zGore.value = 0.8; u.zFat.value = 0.002 + rnd() * 0.01;
  }
  if (variant === 'boss') { u.zCloth.value = OUTFIT.PANTS; u.zSkin.value.setRGB(0.26, 0.17, 0.15); u.zRot.value = 1; u.zGore.value = 1; u.zBlood.value = 1; u.zPants.value.setRGB(0.15, 0.15, 0.15); u.zBare.value = 1; u.zFat.value = 0.004; }
  if (variant === 'riot') {
    // dark navy duty uniform under black riot kit; some of it is torn open and bloodied
    staff(OUTFIT.GUARD);
    u.zShirt.value.setRGB(0.05, 0.065, 0.1).multiplyScalar(0.85 + rnd() * 0.3); u.zPants.value.setRGB(0.045, 0.05, 0.075);
    u.zSleeve.value = 1.22; u.zTear.value = 0.1 + rnd() * 0.2; u.zBlood.value = 0.5 + rnd() * 0.5;
    u.zGear.value.setRGB(0.018, 0.019, 0.022).multiplyScalar(0.85 + rnd() * 0.35);
  }
  if (variant === 'crawler') { u.zTear.value = 0.95; u.zBlood.value = 1; u.zGore.value = 0.9; }
  u.zHuman.value = 0; u.zGlove.value = 0; u.zCamo.value = 0; u.zHood.value = 0;
  u.zHitN.value = 0;
}

/** a living survivor's look. o: { skin, shirt, pants, shoe, coat, gear, cloth (OUTFIT), sleeve, seed, camo, gloves } */
export function survivorLook(mat, o = {}) {
  const u = mat.userData.local;
  u.zSeed.value = o.seed ?? 7;
  u.zSkin.value.setRGB(...(o.skin || [0.42, 0.3, 0.24]));
  u.zShirt.value.setRGB(...(o.shirt || [0.2, 0.22, 0.18]));
  u.zPants.value.setRGB(...(o.pants || [0.12, 0.12, 0.1]));
  u.zShoe.value.setRGB(...(o.shoe || [0.04, 0.035, 0.03]));
  u.zCoat.value.setRGB(...(o.coat || [0.6, 0.6, 0.57]));
  u.zCloth.value = o.cloth ?? OUTFIT.CIVIL;
  u.zSleeve.value = o.sleeve ?? 0.97; u.zPantsLo.value = 0.1;
  u.zTear.value = -1.6; u.zBlood.value = o.blood ?? 0; u.zGore.value = 0; u.zRot.value = 0;
  u.zFat.value = o.fat ?? 0.001; u.zBare.value = 0; u.zAge.value = o.age ?? 0.3;
  u.zGear.value.setRGB(...(o.gear || [0.2, 0.2, 0.15]));
  u.zCamo.value = o.camo ? 1 : 0; u.zGlove.value = o.gloves ? 1 : 0; u.zHood.value = o.hood ? 1 : 0;
  u.zHuman.value = 1; u.zHitN.value = 0;
}
