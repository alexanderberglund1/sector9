// HDR deferred-style post pipeline on top of forward PBR rendering.
//  scene (MSAA HDR + depth) -> SSAO (half) -> volumetric scattering (half)
//  -> combine -> bloom chain -> eye adaptation -> grade/tonemap/lens -> screen
import * as THREE from 'three';

const VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const DEPTH_UTIL = /* glsl */`
uniform mat4 uInvProj;
vec3 viewPosAt(sampler2D d, vec2 uv){
  float z = texture2D(d, uv).r;
  vec4 c = vec4(uv*2.-1., z*2.-1., 1.);
  vec4 v = uInvProj * c; return v.xyz / v.w;
}
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

const AO_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tDepth;
uniform vec2 uTexel;
uniform float uRadius, uIntensity, uProjScale, uFrame;
${DEPTH_UTIL}
void main(){
  float d0 = texture2D(tDepth, vUv).r;
  if (d0 >= 0.9999) { gl_FragColor = vec4(1.); return; }
  vec3 P = viewPosAt(tDepth, vUv);
  if (-P.z < 0.35) { gl_FragColor = vec4(1.); return; }  // viewmodel / very near
  vec3 px1 = viewPosAt(tDepth, vUv + vec2(uTexel.x, 0.)), px0 = viewPosAt(tDepth, vUv - vec2(uTexel.x, 0.));
  vec3 py1 = viewPosAt(tDepth, vUv + vec2(0., uTexel.y)), py0 = viewPosAt(tDepth, vUv - vec2(0., uTexel.y));
  vec3 dx = abs(px1.z - P.z) < abs(P.z - px0.z) ? px1 - P : P - px0;
  vec3 dy = abs(py1.z - P.z) < abs(P.z - py0.z) ? py1 - P : P - py0;
  vec3 N = normalize(cross(dx, dy));
  float rs = uRadius * uProjScale / -P.z;
  float rot = ign(gl_FragCoord.xy + uFrame*7.) * 6.2831;
  float ao = 0.;
  const int S = 12;
  for (int i = 0; i < S; i++){
    float fi = float(i);
    float r = (fi + 0.5) / float(S);
    float a = fi * 2.39996 + rot;
    vec2 off = vec2(cos(a), sin(a)) * r * rs;
    vec3 Q = viewPosAt(tDepth, vUv + off);
    vec3 v = Q - P; float dist = length(v);
    float occ = max(dot(N, v) / (dist + 1e-4) - 0.06, 0.);
    float fall = 1. - smoothstep(uRadius*0.6, uRadius*1.6, dist);
    ao += occ * fall;
  }
  ao = 1. - ao / float(S) * uIntensity;
  gl_FragColor = vec4(clamp(ao, 0., 1.), 0., 0., 1.);
}`;

const AO_BLUR_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tAO, tDepth;
uniform vec2 uTexel;
uniform float uNear, uFar;
float lin(float z){ return (uNear*uFar) / (uFar - z*(uFar-uNear)); }
void main(){
  float c = lin(texture2D(tDepth, vUv).r);
  float s = 0., w = 0.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){
    vec2 o = vec2(float(x), float(y)) * uTexel;
    float d = lin(texture2D(tDepth, vUv + o).r);
    float wt = exp(-abs(d - c) / (c*0.04 + 0.02));
    s += texture2D(tAO, vUv + o).r * wt; w += wt;
  }
  gl_FragColor = vec4(s / max(w, 1e-4), 0., 0., 1.);
}`;

export const MAX_VOL_LIGHTS = 6;
const VOL_FS = /* glsl */`
precision highp float;
precision highp sampler2DShadow;
varying vec2 vUv;
uniform sampler2D tDepth;
uniform sampler2D uNoise;
uniform mat4 uInvProjView;
uniform vec3 uCamPos;
uniform float uTime, uDensity, uFrame;
uniform vec3 uAmbFog;
uniform vec3 uFar, uFarCol;   // distance haze: density on the ground, how fast it thins with height; 0 = none
uniform int uSteps;
// flashlight (shadowed)
uniform vec3 fPos, fDir, fColor;
uniform float fCosO, fCosI, fRange, fOn;
uniform sampler2DShadow fShadow;
uniform mat4 fShadowMat;
uniform float fHasShadow;
// fixtures
uniform vec3 lPos[${MAX_VOL_LIGHTS}], lDir[${MAX_VOL_LIGHTS}], lColor[${MAX_VOL_LIGHTS}];
uniform float lCos[${MAX_VOL_LIGHTS}], lRange[${MAX_VOL_LIGHTS}];
uniform int lCount;
// point flashes (muzzle / explosion)
uniform vec3 pPos[2], pColor[2]; uniform float pRange[2];
// moon (outdoor maps): directional, shadowed -> shafts between buildings
uniform vec3 mDir, mColor; uniform float mOn;
uniform sampler2DShadow mShadow; uniform mat4 mShadowMat;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float hg(float c, float g){ float g2 = g*g; return (1.-g2) / (12.566 * pow(1. + g2 - 2.*g*c, 1.5)); }
float phase(float c){ return mix(hg(c, 0.55), 0.0796, 0.55); }
float dust(vec3 p){
  vec2 a = p.xz * 0.11 + vec2(uTime*0.006, uTime*0.004) + p.y*0.07;
  vec2 b = p.zx * 0.37 - vec2(uTime*0.013, -uTime*0.009) + p.y*0.21;
  return 0.45 + 0.9 * texture2D(uNoise, a).r * texture2D(uNoise, b).g * 1.6;
}
void main(){
  float z = texture2D(tDepth, vUv).r;
  vec4 c = vec4(vUv*2.-1., z*2.-1., 1.);
  vec4 w = uInvProjView * c; vec3 wp = w.xyz / w.w;
  vec3 rd = wp - uCamPos; float len = length(rd); rd /= len;
  float dist = min(len, 48.);
  float stepL = dist / float(uSteps);
  float jit = ign(gl_FragCoord.xy + mod(uFrame, 16.)*5.588);
  vec3 acc = vec3(0.); float T = 1.;
  for (int i = 0; i < 48; i++){
    if (i >= uSteps) break;
    float t = (float(i) + jit) * stepL;
    vec3 p = uCamPos + rd * t;
    float dens = uDensity * dust(p) * (1.15 - 0.08*clamp(p.y, 0., 6.));
    vec3 L = uAmbFog;
    if (fOn > 0.5) {
      vec3 lv = p - fPos; float ld = length(lv); vec3 ln = lv / ld;
      float ca = dot(ln, fDir);
      if (ca > fCosO && ld < fRange) {
        float vis = 1.;
        if (fHasShadow > 0.5) {
          vec4 sc = fShadowMat * vec4(p, 1.); sc.xyz /= sc.w;
          if (sc.x > 0. && sc.x < 1. && sc.y > 0. && sc.y < 1. && sc.z < 1.) vis = texture(fShadow, vec3(sc.xy, sc.z - 0.0015));
        }
        float att = smoothstep(fCosO, fCosI, ca) / (ld*ld + 0.5) * pow(1. - ld/fRange, 2.);
        L += fColor * att * vis * phase(dot(ln, -rd));
      }
    }
    for (int j = 0; j < ${MAX_VOL_LIGHTS}; j++){
      if (j >= lCount) break;
      vec3 lv = p - lPos[j]; float ld = length(lv); vec3 ln = lv / ld;
      float ca = dot(ln, lDir[j]);
      if (ca > lCos[j] && ld < lRange[j]) {
        float att = smoothstep(lCos[j], lCos[j] + 0.25, ca) / (ld*ld + 0.6) * pow(1. - ld/lRange[j], 2.);
        L += lColor[j] * att * phase(dot(ln, -rd));
      }
    }
    if (mOn > 0.5) {
      vec4 sc = mShadowMat * vec4(p, 1.); sc.xyz /= sc.w;
      float vis = 1.;
      if (sc.x > 0. && sc.x < 1. && sc.y > 0. && sc.y < 1. && sc.z < 1.) vis = texture(mShadow, vec3(sc.xy, sc.z - 0.0008));
      L += mColor * vis * phase(dot(mDir, rd));
    }
    for (int j = 0; j < 2; j++){
      vec3 lv = p - pPos[j]; float ld2 = dot(lv, lv);
      float r = pRange[j];
      if (r > 0. && ld2 < r*r) L += pColor[j] * (1. / (ld2 + 0.2)) * pow(1. - sqrt(ld2)/r, 2.) * 0.0796;
    }
    acc += T * dens * L * stepL;
    T *= exp(-dens * stepL);
  }
  if (uFar.x > 0.) {      // exact optical depth of a layer that thins exponentially upward: towers fade at the foot first, the sky stays
    float k = uFar.y * rd.y, L = z >= 1. ? 2000. : len, e = exp(-uFar.y * max(uCamPos.y, 0.));
    float od = uFar.x * e * (abs(k) < 1e-4 ? L : (1. - exp(-clamp(k * L, -20., 40.))) / k), tf = exp(-max(od, 0.));
    acc += T * uFarCol * (1. - tf); T *= tf;
  }
  gl_FragColor = vec4(acc, T);
}`;

const COMBINE_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene, tAO, tVol;
uniform float uAO, uVol;
void main(){
  vec3 col = texture2D(tScene, vUv).rgb;
  float ao = texture2D(tAO, vUv).r;
  col *= mix(1., ao, uAO);
  if (uVol > 0.5) { vec4 v = texture2D(tVol, vUv); col = col * v.a + v.rgb; }
  gl_FragColor = vec4(max(col, 0.), 1.);
}`;

const DOWN_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uKaris;
vec3 s(vec2 o){ return texture2D(tSrc, vUv + o*uTexel).rgb; }
float kw(vec3 c){ return 1. / (1. + dot(c, vec3(.2126,.7152,.0722))); }
void main(){
  vec3 a = s(vec2(-2,2)), b = s(vec2(0,2)), c = s(vec2(2,2));
  vec3 d = s(vec2(-2,0)), e = s(vec2(0,0)), f = s(vec2(2,0));
  vec3 g = s(vec2(-2,-2)), h = s(vec2(0,-2)), i = s(vec2(2,-2));
  vec3 j = s(vec2(-1,1)), k = s(vec2(1,1)), l = s(vec2(-1,-1)), m = s(vec2(1,-1));
  vec3 o;
  if (uKaris > 0.5) {
    vec3 g0 = (a+b+d+e)*.25, g1 = (b+c+e+f)*.25, g2 = (d+e+g+h)*.25, g3 = (e+f+h+i)*.25, g4 = (j+k+l+m)*.25;
    float w0 = kw(g0), w1 = kw(g1), w2 = kw(g2), w3 = kw(g3), w4 = kw(g4);
    o = (g0*w0*.125 + g1*w1*.125 + g2*w2*.125 + g3*w3*.125 + g4*w4*.5) / (w0*.125 + w1*.125 + w2*.125 + w3*.125 + w4*.5);
  } else {
    o = e*.125 + (a+c+g+i)*.03125 + (b+d+f+h)*.0625 + (j+k+l+m)*.125;
  }
  gl_FragColor = vec4(min(o, vec3(6e4)), 1.);
}`;

const UP_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc, tBase; uniform vec2 uTexel; uniform float uRadius;
void main(){
  vec2 r = uTexel * uRadius;
  vec3 u = texture2D(tSrc, vUv + vec2(-r.x, r.y)).rgb + texture2D(tSrc, vUv + vec2(0, r.y)).rgb*2. + texture2D(tSrc, vUv + vec2(r.x, r.y)).rgb
         + texture2D(tSrc, vUv + vec2(-r.x, 0)).rgb*2. + texture2D(tSrc, vUv).rgb*4. + texture2D(tSrc, vUv + vec2(r.x, 0)).rgb*2.
         + texture2D(tSrc, vUv + vec2(-r.x, -r.y)).rgb + texture2D(tSrc, vUv + vec2(0, -r.y)).rgb*2. + texture2D(tSrc, vUv + vec2(r.x, -r.y)).rgb;
  gl_FragColor = vec4(u / 16. + texture2D(tBase, vUv).rgb, 1.);
}`;

const LUM_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc, tPrev; uniform float uDt, uInit;
void main(){
  // r: centre-weighted log average (scene key). g: centre-weighted quadratic mean, which a small
  // very bright area (flashlight hotspot on a desk) dominates, so the grade can hold highlights.
  float s = 0., h = 0., hw = 0.;
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++){
    vec2 uv = (vec2(float(x), float(y)) + 0.5) / 8.;
    uv = mix(vec2(0.5), uv, 0.85);
    float l = dot(texture2D(tSrc, uv).rgb, vec3(.2126,.7152,.0722));
    float wgt = 1. - 0.6*length(uv - 0.5);
    s += log(max(l, 1e-5)) * wgt;
    float hwg = wgt * wgt; h += min(l, 60.) * min(l, 60.) * hwg; hw += hwg;
  }
  vec2 cur = vec2(exp(s / (64. * 0.84)), sqrt(h / hw));
  vec2 prev = texture2D(tPrev, vec2(.5)).rg;
  vec2 rate = vec2(cur.x > prev.x ? 2.2 : 1.1, cur.y > prev.y ? 4.0 : 1.4);
  vec2 v = uInit > 0.5 ? cur : prev + (cur - prev) * (1. - exp(-uDt * rate));
  gl_FragColor = vec4(v, 0., 1.);
}`;

const FINAL_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc, tBloom, tLum;
uniform float uBloom, uKey, uMinE, uMaxE, uBright, uTime, uHiWhite;
uniform float uDamage, uLowHP, uScream, uFlash, uScope, uCA, uGrain;
uniform vec2 uRes;
vec3 RRTAndODTFit(vec3 v){ vec3 a = v*(v + 0.0245786) - 0.000090537; vec3 b = v*(0.983729*v + 0.4329510) + 0.238081; return a/b; }
vec3 ACES(vec3 c){
  const mat3 i = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 o = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  return clamp(o * RRTAndODTFit(i * c), 0., 1.);
}
vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 uv = vUv;
  vec2 cc = uv - 0.5;
  if (uScream > 0.) {
    float r = length(cc);
    uv += cc * sin(r*28. - uTime*14.) * 0.012 * uScream;
    uv += vec2(sin(uTime*31.), cos(uTime*27.)) * 0.003 * uScream;
  }
  float ca = uCA * 0.012 * (0.5 + uDamage*2.5 + uScream*4.) * dot(cc, cc) * 4.;
  vec3 col;
  col.r = texture2D(tSrc, uv - cc*ca).r;
  col.g = texture2D(tSrc, uv).g;
  col.b = texture2D(tSrc, uv + cc*ca).b;
  vec3 bloom = texture2D(tBloom, uv).rgb;
  col += bloom * uBloom;
  vec2 lum = texture2D(tLum, vec2(.5)).rg;
  float expo = clamp(uKey / max(lum.x, 1e-5), uMinE, uMaxE);
  // highlight guard: pull exposure down (at most 2.5x) when bright areas would clip to white
  expo = min(expo, max(uHiWhite / max(lum.y, 1e-5), expo * 0.4)) * uBright;
  col *= expo * (1. + uFlash);
  col = ACES(col);
  // grade: cool shadows, warm-neutral highlights, mild desaturation
  float l = dot(col, vec3(.2126,.7152,.0722));
  col = mix(vec3(l), col, 0.88 - uLowHP*0.5);
  col += (1. - l) * vec3(-0.004, 0.003, 0.012) * (1. - l);
  col = mix(col, col * vec3(1.03, 1.0, 0.96), smoothstep(0.4, 1., l));
  col = pow(max(col, 0.), vec3(1.04));
  // vignette
  float vig = smoothstep(0.95, 0.25, length(cc * vec2(1.25, 1.)));
  col *= mix(0.55, 1., vig);
  // damage / low health
  float edge = smoothstep(0.25, 0.85, length(cc * vec2(1.1, 1.)));
  float pulse = 0.6 + 0.4*sin(uTime*6.);
  col = mix(col, col*vec3(1.2,.25,.2) + vec3(.12,0.,0.), edge * clamp(uDamage + uLowHP*0.45*pulse, 0., 1.));
  // film grain
  float g = hash(gl_FragCoord.xy + fract(uTime*13.)*500.) - 0.5;
  col += g * uGrain * (0.6 + 0.8*(1.-l)) * 0.08;
  col = toSRGB(clamp(col, 0., 1.));
  col += (hash(gl_FragCoord.xy*1.7 + 3.1) - 0.5) / 255.;
  gl_FragColor = vec4(col, 1.);
}`;

function fsMat(fs, uniforms) {
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
}

export class Pipeline {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false, preserveDrawingBuffer: false });
    const r = this.renderer;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    r.setClearColor(0x000000, 1);

    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.frame = 0;
    this.params = { bloom: 0.04, key: 0.075, minE: 0.25, maxE: 1.5, bright: 1, ca: 0.6, grain: 0.14, aoStrength: 0.85, density: 0.05, ambFog: new THREE.Color(0.0016, 0.0018, 0.0021), keepDepth: false, far: 0, farFall: 0.045, farCol: new THREE.Color(0, 0, 0) };
    this.fx = { damage: 0, lowHP: 0, scream: 0, flash: 0 };
    this._lumInit = true;
    this._makeMaterials();
  }

  _makeMaterials() {
    this.aoMat = fsMat(AO_FS, { tDepth: { value: null }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: 0.55 }, uIntensity: { value: 1.6 }, uProjScale: { value: 1 }, uFrame: { value: 0 }, uInvProj: { value: new THREE.Matrix4() } });
    this.aoBlurMat = fsMat(AO_BLUR_FS, { tAO: { value: null }, tDepth: { value: null }, uTexel: { value: new THREE.Vector2() }, uNear: { value: 0.05 }, uFar: { value: 150 } });
    const arr = (n, f) => Array.from({ length: n }, f);
    this.volMat = fsMat(VOL_FS, {
      tDepth: { value: null }, uNoise: { value: null }, uInvProjView: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      uTime: { value: 0 }, uDensity: { value: 0.03 }, uFrame: { value: 0 }, uAmbFog: { value: new THREE.Color() }, uFar: { value: new THREE.Vector3() }, uFarCol: { value: new THREE.Color() }, uSteps: { value: 20 },
      fPos: { value: new THREE.Vector3() }, fDir: { value: new THREE.Vector3(0, 0, -1) }, fColor: { value: new THREE.Color() }, fCosO: { value: 0.9 }, fCosI: { value: 0.95 }, fRange: { value: 30 }, fOn: { value: 0 },
      fShadow: { value: null }, fShadowMat: { value: new THREE.Matrix4() }, fHasShadow: { value: 0 },
      lPos: { value: arr(MAX_VOL_LIGHTS, () => new THREE.Vector3()) }, lDir: { value: arr(MAX_VOL_LIGHTS, () => new THREE.Vector3(0, -1, 0)) },
      lColor: { value: arr(MAX_VOL_LIGHTS, () => new THREE.Color()) }, lCos: { value: new Array(MAX_VOL_LIGHTS).fill(0.5) }, lRange: { value: new Array(MAX_VOL_LIGHTS).fill(1) }, lCount: { value: 0 },
      pPos: { value: arr(2, () => new THREE.Vector3()) }, pColor: { value: arr(2, () => new THREE.Color()) }, pRange: { value: [0, 0] },
      mDir: { value: new THREE.Vector3(0, 1, 0) }, mColor: { value: new THREE.Color() }, mOn: { value: 0 }, mShadow: { value: null }, mShadowMat: { value: new THREE.Matrix4() },
    });
    this.combineMat = fsMat(COMBINE_FS, { tScene: { value: null }, tAO: { value: null }, tVol: { value: null }, uAO: { value: 0.8 }, uVol: { value: 1 } });
    this.downMat = fsMat(DOWN_FS, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uKaris: { value: 0 } });
    this.upMat = fsMat(UP_FS, { tSrc: { value: null }, tBase: { value: null }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: 1 } });
    this.lumMat = fsMat(LUM_FS, { tSrc: { value: null }, tPrev: { value: null }, uDt: { value: 0.016 }, uInit: { value: 1 } });
    this.finalMat = fsMat(FINAL_FS, {
      tSrc: { value: null }, tBloom: { value: null }, tLum: { value: null }, uBloom: { value: 0.05 }, uKey: { value: 0.18 }, uMinE: { value: 0.3 }, uMaxE: { value: 6 }, uHiWhite: { value: 1.6 },
      uBright: { value: 1 }, uTime: { value: 0 }, uDamage: { value: 0 }, uLowHP: { value: 0 }, uScream: { value: 0 }, uFlash: { value: 0 }, uScope: { value: 0 },
      uCA: { value: 0.6 }, uGrain: { value: 0.35 }, uRes: { value: new THREE.Vector2() },
    });
  }

  configure(q, pixelRatio) {
    this.q = q;
    this.pixelRatio = pixelRatio;
    this.resize(true);
  }

  resize(force) {
    const r = this.renderer;
    const w = Math.max(2, Math.floor(innerWidth * this.pixelRatio)), h = Math.max(2, Math.floor(innerHeight * this.pixelRatio));
    if (!force && this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    r.setPixelRatio(1);
    r.setSize(w, h, false);
    r.domElement.style.width = '100%'; r.domElement.style.height = '100%';
    this._disposeTargets();
    const hf = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.q.msaa, depthBuffer: true, generateMipmaps: false });
    this.sceneRT.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.sceneRT.depthTexture.minFilter = this.sceneRT.depthTexture.magFilter = THREE.NearestFilter;
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    this.aoRT = new THREE.WebGLRenderTarget(hw, hh, { ...hf, type: THREE.UnsignedByteType });
    this.aoBlurRT = new THREE.WebGLRenderTarget(hw, hh, { ...hf, type: THREE.UnsignedByteType });
    this.volRT = new THREE.WebGLRenderTarget(hw, hh, hf);
    this.combRT = new THREE.WebGLRenderTarget(w, h, hf);
    this.down = []; this.up = [];
    let bw = w, bh = h;
    for (let i = 0; i < 6; i++) {
      bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1);
      this.down.push(new THREE.WebGLRenderTarget(bw, bh, hf));
      this.up.push(new THREE.WebGLRenderTarget(bw, bh, hf));
    }
    if (!this.lumRT) {
      this.lumRT = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...hf, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    }
    this.whiteTex = this.whiteTex || (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
    if (this.reflectRT) { this.reflectRT.dispose(); this.reflectRT = null; }
    if (this.q.reflections) {
      const s = this.q.reflScale;
      this.reflectRT = new THREE.WebGLRenderTarget(Math.floor(w * s), Math.floor(h * s), {
        type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
      });
    }
  }

  _disposeTargets() {
    for (const t of [this.sceneRT, this.aoRT, this.aoBlurRT, this.volRT, this.combRT, ...(this.down || []), ...(this.up || [])]) if (t) { t.depthTexture?.dispose(); t.dispose(); }
  }

  _pass(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.cam);
  }

  /**
   * Render a full frame.
   * @param world scene; camera main camera; vm {scene, camera} viewmodel; vol {flash, fixtures, points}
   */
  render(scene, camera, vm, vol, dt, time, beforeMain) {
    const r = this.renderer, q = this.q;
    this.frame++;
    r.info.reset();
    if (!scene.matrixWorldAutoUpdate) scene.updateMatrixWorld();
    beforeMain && beforeMain();
    // open roof on an indoor map: blend toward the outdoor fog and exposure (World.update sets k)
    const O = this.outdoor, ok = O ? O.k : 0, grade = (key) => this.params[key] + (ok ? (O[key] - this.params[key]) * ok : 0);

    // ---- main scene ----
    r.setRenderTarget(this.sceneRT);
    r.autoClear = false;
    r.clear(true, true, false);
    r.render(scene, camera);
    if (vm) {
      // the gun is drawn over everything. Clearing the depth for it also empties the depth texture that AO and fog
      // read; keepDepth squeezes the gun into the nearest sliver of the range instead, and the scene's depth survives
      const gl = r.getContext(), keep = this.params.keepDepth;
      if (keep) gl.depthRange(0, 0.02); else r.clearDepth();
      r.shadowMap.autoUpdate = false;
      r.render(vm.scene, vm.camera);
      r.shadowMap.autoUpdate = true;
      if (keep) gl.depthRange(0, 1);
    }
    r.autoClear = true;

    const depth = this.sceneRT.depthTexture;
    const invProj = camera.projectionMatrixInverse;

    // ---- AO ----
    let aoTex = this.whiteTex;
    if (q.ao) {
      const u = this.aoMat.uniforms;
      u.tDepth.value = depth; u.uInvProj.value.copy(invProj);
      u.uTexel.value.set(1 / this.aoRT.width, 1 / this.aoRT.height);
      u.uProjScale.value = camera.projectionMatrix.elements[5] * 0.5;
      u.uFrame.value = this.frame % 64;
      this._pass(this.aoMat, this.aoRT);
      const b = this.aoBlurMat.uniforms;
      b.tAO.value = this.aoRT.texture; b.tDepth.value = depth; b.uTexel.value.set(1 / this.aoRT.width, 1 / this.aoRT.height);
      b.uNear.value = camera.near; b.uFar.value = camera.far;
      this._pass(this.aoBlurMat, this.aoBlurRT);
      aoTex = this.aoBlurRT.texture;
    }

    // ---- volumetrics ----
    // Low has no volumetric light, but a map that is built around its distance haze still gets the haze (one step, no lights)
    const haze = !q.volumetric && this.params.far > 0;
    if ((q.volumetric || haze) && vol) {
      const u = this.volMat.uniforms;
      u.tDepth.value = depth;
      u.uInvProjView.value.multiplyMatrices(camera.matrixWorld, invProj);
      u.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
      u.uTime.value = time; u.uFrame.value = this.frame; u.uSteps.value = q.volSteps;
      u.uDensity.value = grade('density') * (vol.densityMul ?? 1);
      u.uAmbFog.value.copy(this.params.ambFog); if (ok) u.uAmbFog.value.lerp(O.ambFog, ok);
      u.uFar.value.set(this.params.far, this.params.farFall, 0); u.uFarCol.value.copy(this.params.farCol);
      const f = vol.flash;
      u.fOn.value = f && f.on ? 1 : 0;
      if (f && f.on) {
        u.fPos.value.copy(f.pos); u.fDir.value.copy(f.dir); u.fColor.value.copy(f.color).multiplyScalar(f.intensity);
        u.fCosO.value = Math.cos(f.angle); u.fCosI.value = Math.cos(f.angle * (1 - f.penumbra)); u.fRange.value = f.range;
        const sm = f.light.shadow.map?.depthTexture;
        u.fHasShadow.value = sm ? 1 : 0;
        if (sm) { u.fShadow.value = sm; u.fShadowMat.value.copy(f.light.shadow.matrix); }
      }
      const fx = vol.fixtures || [];
      const n = Math.min(fx.length, MAX_VOL_LIGHTS);
      for (let i = 0; i < n; i++) {
        u.lPos.value[i].copy(fx[i].pos); u.lDir.value[i].copy(fx[i].dir);
        u.lColor.value[i].copy(fx[i].color).multiplyScalar(fx[i].vol);
        u.lCos.value[i] = Math.cos(Math.min(fx[i].angle, 1.2) * 0.8); u.lRange.value[i] = fx[i].range;
      }
      u.lCount.value = n;
      const pts = vol.points || [];
      for (let i = 0; i < 2; i++) {
        const p = pts[i];
        if (p && p.intensity > 0) { u.pPos.value[i].copy(p.pos); u.pColor.value[i].copy(p.color).multiplyScalar(p.intensity * 0.5); u.pRange.value[i] = p.range; }
        else u.pRange.value[i] = 0;
      }
      const mn = vol.moon, msm = mn && mn.light.shadow.map?.depthTexture;
      u.mOn.value = msm && mn.light.intensity > 0 ? 1 : 0;
      if (msm) {
        u.mDir.value.copy(mn.dir); u.mColor.value.copy(mn.light.color).multiplyScalar(mn.light.intensity * (mn.vol ?? 1));
        u.mShadow.value = msm; u.mShadowMat.value.copy(mn.light.shadow.matrix);
      }
      if (haze) { u.uSteps.value = 1; u.uDensity.value = 0; u.fOn.value = 0; u.lCount.value = 0; u.mOn.value = 0; u.pRange.value[0] = u.pRange.value[1] = 0; }
      this._pass(this.volMat, this.volRT);
    }

    // ---- combine ----
    const cu = this.combineMat.uniforms;
    cu.tScene.value = this.sceneRT.texture; cu.tAO.value = aoTex; cu.tVol.value = this.volRT.texture;
    cu.uAO.value = q.ao ? this.params.aoStrength : 0; cu.uVol.value = (q.volumetric || haze) && vol ? 1 : 0;
    this._pass(this.combineMat, this.combRT);

    // ---- bloom ----
    let src = this.combRT;
    for (let i = 0; i < this.down.length; i++) {
      const d = this.downMat.uniforms;
      d.tSrc.value = src.texture; d.uTexel.value.set(1 / src.width, 1 / src.height); d.uKaris.value = i === 0 ? 1 : 0;
      this._pass(this.downMat, this.down[i]);
      src = this.down[i];
    }
    let upSrc = this.down[this.down.length - 1];
    for (let i = this.down.length - 2; i >= 0; i--) {
      const u = this.upMat.uniforms;
      u.tSrc.value = upSrc.texture; u.tBase.value = this.down[i].texture; u.uTexel.value.set(1 / upSrc.width, 1 / upSrc.height); u.uRadius.value = 1.0;
      this._pass(this.upMat, this.up[i]);
      upSrc = this.up[i];
    }

    // ---- eye adaptation ----
    const lu = this.lumMat.uniforms;
    const cur = this.lumRT[this.frame & 1], prev = this.lumRT[(this.frame + 1) & 1];
    lu.tSrc.value = this.down[3].texture; lu.tPrev.value = prev.texture; lu.uDt.value = Math.min(dt, 0.1); lu.uInit.value = this._lumInit ? 1 : 0;
    this._pass(this.lumMat, cur);
    this._lumInit = false;

    // ---- final ----
    const fu = this.finalMat.uniforms, p = this.params;
    fu.tSrc.value = this.combRT.texture; fu.tBloom.value = this.up[0].texture; fu.tLum.value = cur.texture;
    fu.uBloom.value = q.bloom ? p.bloom : 0; fu.uKey.value = grade('key'); fu.uMinE.value = p.minE; fu.uMaxE.value = grade('maxE'); fu.uBright.value = p.bright;
    fu.uTime.value = time; fu.uDamage.value = this.fx.damage; fu.uLowHP.value = this.fx.lowHP; fu.uScream.value = this.fx.scream; fu.uFlash.value = this.fx.flash;
    fu.uCA.value = p.ca; fu.uGrain.value = p.grain; fu.uRes.value.set(this.w, this.h);
    this._pass(this.finalMat, null);
  }

  resetAdaptation() { this._lumInit = true; }
}
