// Night sky for outdoor maps: a camera-centred dome drawn at the far plane (depth 1, so the
// fog and AO passes treat it as infinitely far). Layers: a zenith-to-horizon gradient, the
// warm light-pollution band of the town and the quarantine floodlights, twinkling stars,
// drifting cloud decks lit from below by that glow and edge-lit by the moon, and the moon
// itself (limb-darkened gibbous disc with maria and a halo). The GI bake renders the dome too,
// so the sky's colour reaches every outdoor probe as ambient light.
import * as THREE from 'three';
import { SHARED } from './materials.js';

const VS = /* glsl */`
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const FS = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform sampler2D uNoise;
uniform vec3 uMoonDir, uMoonCol, uZenith, uHorizon, uGlow, uCloudLit;
uniform float uTime, uCover, uStars, uMoonR;
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float cloudN(vec2 p){
  float a = texture2D(uNoise, p * 0.021 + uTime * vec2(0.0009, 0.0003)).r;
  float b = texture2D(uNoise, p * 0.067 + uTime * vec2(0.0017, 0.0007) + 0.31).g;
  float c = texture2D(uNoise, p * 0.19 - uTime * vec2(0.0026, 0.0011) + 0.63).b;
  return clamp((a * 0.55 + b * 0.3 + c * 0.15 - 0.5) * 3.2 + 0.5, 0.0, 1.0);   // the noise is low-contrast: stretch it
}
void main(){
  vec3 d = normalize(vDir);
  float y = d.y, hy = max(y, 0.0);
  vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.65, hy), 0.55));
  col += uGlow * (exp(-hy * 9.0) * 0.8 + exp(-hy * 2.5) * 0.2);

  // moon geometry
  float md = dot(d, uMoonDir);
  float ang = acos(clamp(md, -1.0, 1.0));

  // clouds: a plane projection that thins into haze at the horizon
  vec2 cuv = d.xz / (hy + 0.09) * 6.0;
  float cn = cloudN(cuv);
  float cover = smoothstep(uCover - 0.12, uCover + 0.16, cn) * smoothstep(0.0, 0.18, y);
  float thick = smoothstep(uCover, uCover + 0.35, cn);

  // stars (hidden by cloud and drowned by the glow near the horizon)
  vec3 sp = d * 380.0; vec3 cell = floor(sp); vec3 f = fract(sp) - 0.5;
  float r = h31(cell);
  vec3 off = vec3(h31(cell + 1.7), h31(cell + 3.1), h31(cell + 5.3)) - 0.5;
  float on = step(0.982, r);
  float mag = pow(clamp((r - 0.982) / 0.018, 0.0, 1.0), 3.0);
  float star = smoothstep(0.11, 0.0, length(f - off * 0.6)) * on;
  float tw = 0.65 + 0.35 * sin(uTime * (1.7 + 4.0 * r) + r * 61.0);
  vec3 starC = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.88, 0.72), h31(cell + 9.9));
  col += starC * star * (0.004 + 0.06 * mag) * tw * uStars * smoothstep(0.04, 0.35, y) * (1.0 - cover) * (1.0 - smoothstep(0.0, 0.08, 1.0 - md));

  // moon disc: limb darkening, maria, a waning-gibbous terminator
  vec3 t = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)));
  vec3 b = cross(t, uMoonDir);
  vec2 q = vec2(dot(d, t), dot(d, b)) / uMoonR;
  float q2 = dot(q, q);
  float disc = smoothstep(1.0, 0.93, sqrt(q2)) * step(0.0, md);
  float limb = sqrt(max(1.0 - q2, 0.0));
  vec3 sn = vec3(q, limb);
  float lit = smoothstep(-0.12, 0.22, dot(sn, normalize(vec3(-0.62, 0.25, 0.75))));
  float maria = texture2D(uNoise, q * 0.09 + 0.43).r * 0.6 + texture2D(uNoise, q * 0.23 + 0.17).g * 0.4;
  float alb = mix(1.0, 0.62, smoothstep(0.46, 0.62, maria));
  vec3 moon = uMoonCol * 2.6 * alb * (0.45 + 0.55 * limb) * lit + uMoonCol * 0.012 * (1.0 - lit);
  float veil = 1.0 - cover * 0.8 - thick * 0.15;
  col = mix(col, moon, disc * max(veil, 0.05));
  // halo: tight corona plus wide scattering, wider when it shines through cloud
  col += uMoonCol * (exp(-ang * 60.0) * 0.05 + exp(-ang * 9.0) * 0.006) * (1.0 + cover * 1.5) * (1.0 - disc);

  // cloud colour: underlit by the town glow, silver lining near the moon
  vec3 cl = uCloudLit * (0.4 + 0.8 * exp(-hy * 3.5)) * (0.75 + 0.5 * (1.0 - thick));
  cl += uMoonCol * (exp(-ang * 7.0) * 0.05 * (1.0 - thick * 0.7) + exp(-ang * 28.0) * 0.12 * (1.0 - thick));
  col = mix(col, cl, cover * (1.0 - disc * veil));

  // below the horizon: dark haze matching the ground fog
  col = mix(col, uHorizon * 0.7 + uGlow * 0.35, smoothstep(0.0, -0.05, y));
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

export class NightSky {
  /** opts: { moonDir, moonColor, zenith, horizon, glow, cloudLit, cover, stars, moonR } */
  constructor(opts = {}) {
    const C = (v, d) => new THREE.Color(...(v || d));
    this.uniforms = {
      uNoise: SHARED.uNoise, uTime: SHARED.uTime,
      uMoonDir: { value: (opts.moonDir || new THREE.Vector3(-0.45, 0.42, -0.79)).clone().normalize() },
      uMoonCol: { value: C(opts.moonColor, [0.78, 0.84, 1.0]) },
      uZenith: { value: C(opts.zenith, [0.006, 0.009, 0.019]) },
      uHorizon: { value: C(opts.horizon, [0.02, 0.019, 0.024]) },
      uGlow: { value: C(opts.glow, [0.07, 0.034, 0.013]) },
      uCloudLit: { value: C(opts.cloudLit, [0.04, 0.03, 0.024]) },
      uCover: { value: opts.cover ?? 0.5 },
      uStars: { value: opts.stars ?? 1 },
      uMoonR: { value: opts.moonR ?? 0.016 },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, depthTest: true });
    const m = this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
    m.name = 'sky'; m.frustumCulled = false; m.renderOrder = -1000; m.castShadow = false; m.receiveShadow = false;
    m.matrixAutoUpdate = false;
    // follow whichever camera draws it (main, planar reflection, GI bake cube faces)
    m.onBeforeRender = (r, s, cam) => { m.matrix.makeTranslation(cam.matrixWorld.elements[12], cam.matrixWorld.elements[13], cam.matrixWorld.elements[14]); m.matrixWorld.copy(m.matrix); };
  }
  get moonDir() { return this.uniforms.uMoonDir.value; }
}
