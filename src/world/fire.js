// Open fire: tongues of flame, embers and a column of smoke, all moved by the graphics card, plus a flickering light of
// the level's pool. Three draw calls per fire, no work per particle on the CPU.
import * as THREE from 'three';

const NOISE = /* glsl */`
float h1(float n){ return fract(sin(n) * 43758.5453); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return vn(p) * .55 + vn(p * 2.03 + 7.1) * .28 + vn(p * 4.1 + 3.7) * .17; }`;

// cards that turn about the vertical axis towards the eye
const FLAME_V = /* glsl */`
attribute vec4 aAt; attribute vec2 aSize; varying vec2 vUv; varying float vSeed; varying vec2 vSize;
void main(){ vUv = uv; vSeed = aAt.w; vSize = aSize; vec3 c = (modelMatrix * vec4(aAt.xyz, 1.)).xyz, e = cameraPosition - c; vec3 r = normalize(vec3(e.z, 0., -e.x) + 1e-5);
  vec3 p = c + r * position.x * aSize.x + vec3(0., (position.y + .5) * aSize.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const FLAME_F = /* glsl */`
uniform float uT, uK; varying vec2 vUv; varying float vSeed; varying vec2 vSize;${NOISE}
void main(){
  float y = vUv.y, x = (vUv.x - .5) * 2.; vec2 m = vec2(x * vSize.x * .5, y * vSize.y);
  float t = uT * (1. + .25 * h1(vSeed)), lean = (fb(vec2(vSeed * 3.1 + t * .35, y * 1.4 - t * .9)) - .5) * 1.7 * y;
  float lick = fb(vec2(m.x * 3.0 + vSeed * 17., m.y * 1.7 - t * 2.6)), fine = fb(vec2(m.x * 8.5 - vSeed * 5., m.y * 4.6 - t * 4.4));
  float w = mix(.72, .16, pow(y, .75)) * smoothstep(-.06, .14, y), d = abs(x + lean) / max(w, .01);
  float tall = .60 + .55 * fb(vec2(vSeed * 9. + t * .7, 3.3));                              // each tongue rises and drops
  float f = (1. - d) * .85 + (lick - .5) * 1.9 + (fine - .5) * .75 - pow(y / tall, 1.6) * .95 + .12;
  float a = smoothstep(.02, .42, f) * smoothstep(0., .05, y) * smoothstep(1., .82, y) * smoothstep(1., .8, abs(x));
  float heat = clamp(f * 1.15 - y * .42, 0., 1.);
  vec3 c = mix(vec3(.55, .045, .004), vec3(1.7, .42, .035), smoothstep(.02, .38, heat)); c = mix(c, vec3(3.2, 1.55, .36), smoothstep(.36, .92, heat));
  gl_FragColor = vec4(c * a * uK * 1.15, 0.);
}`;
const SMOKE_V = /* glsl */`
uniform float uT, uTop, uLife; uniform vec3 uWind; attribute vec4 aAt; attribute vec2 aSize; varying vec2 vUv; varying float vAge, vSeed;${NOISE}
void main(){ float s = aAt.w, age = fract(uT / uLife + s); vAge = age; vSeed = s; vUv = uv - .5; float a = s * 40. + age * (h1(s) - .5) * 2.4, c = cos(a), q = sin(a);
  vec3 p = (modelMatrix * vec4(aAt.xyz, 1.)).xyz; p += vec3(0., uTop * (1. - pow(1. - age, 1.7)), 0.) + uWind * age * age; p.xz += (vec2(vn(vec2(uT * .16 + s * 20., age * 3.)), vn(vec2(s * 31., age * 3. - uT * .13))) - .5) * (0.5 + 3.2 * age);
  vec2 k = position.xy * aSize.x * (1. + aSize.y * age); k = vec2(k.x * c - k.y * q, k.x * q + k.y * c);
  p += vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * k.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * k.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const SMOKE_F = /* glsl */`
uniform vec3 uSky, uGlow; uniform float uDense, uK, uT; varying vec2 vUv; varying float vAge, vSeed;${NOISE}
void main(){ float d = length(vUv) * 2., n = fb(vUv * 3.4 + vSeed * 29. + uT * .05); float a = smoothstep(1., .15, d + (n - .5) * 1.1) * smoothstep(0., .10, vAge) * pow(1. - vAge, 1.15) * uDense;
  if (a < .004) discard; gl_FragColor = vec4(uSky * (.65 + .7 * n) + uGlow * uK * pow(1. - vAge, 7.) * (.4 + n), a); }`;
const EMBER_V = /* glsl */`
uniform float uT, uTop; uniform vec3 uWind; attribute vec4 aAt; varying vec2 vUv; varying float vA;${NOISE}
void main(){ float s = aAt.w, L = 1.6 + 2.6 * h1(s * 7.), k = uT / L + s, age = fract(k), id = floor(k) + s * 91.; vUv = uv - .5; vA = pow(1. - age, .7) * smoothstep(0., .04, age) * (.45 + .55 * step(.35, vn(vec2(uT * 9., s * 50.))));
  vec3 p = (modelMatrix * vec4(aAt.xyz, 1.)).xyz; p.y += uTop * age * (.35 + .65 * h1(id)); p += uWind * age * age * .8; p.x += sin(uT * 2.1 + id * 5.) * .35 * age + (h1(id + 2.) - .5) * 1.5 * age; p.z += cos(uT * 1.7 + id * 3.) * .35 * age + (h1(id + 4.) - .5) * 1.5 * age;
  float z = -(viewMatrix * vec4(p, 1.)).z, r = max(.011, .0011 * z); p += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y) * r * 2.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const EMBER_F = /* glsl */`uniform float uK; varying vec2 vUv; varying float vA; void main(){ float a = smoothstep(.5, .1, length(vUv)); gl_FragColor = vec4(vec3(6., 2.0, .35) * a * vA * uK, 0.); }`;

const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
function cards(at, size, centre, r) {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at.flat()), 4)); if (size) g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(size.flat()), 2));
  g.instanceCount = at.length; g.boundingSphere = new THREE.Sphere(centre, r); return g;
}

/**
 * beds: [[x, y, z, radius, flame height]]. o: smoke (column height, 0 = none), wind [x, z] drift over the column's life,
 * puffs (more of them for a column that reaches high), light { pos, intensity, range } or false. Give the result's update() to kit.dynamic.
 */
export class Fire {
  constructor(scene, lights, beds, o = {}) {
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const c = new THREE.Vector3(); for (const b of beds) c.add(new THREE.Vector3(b[0], b[1], b[2])); c.divideScalar(beds.length);
    const top = o.smoke ?? 12, wind = new THREE.Vector3(o.wind?.[0] ?? 2, 0, o.wind?.[1] ?? 1), U = this.u = { uT: { value: 0 }, uK: { value: 1 }, uTop: { value: top }, uLife: { value: 3 + top * 0.45 }, uWind: { value: wind }, uDense: { value: o.dense ?? 0.5 }, uSky: { value: new THREE.Color(...(o.smokeColor || [0.012, 0.0115, 0.0115])) }, uGlow: { value: new THREE.Color(0.16, 0.045, 0.008) } };
    const fl = [], fs = [], sm = [], ss = [], em = [];
    for (const [x, y, z, r, h] of beds) {
      const n = Math.max(4, Math.round(5 + r * 7));
      for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 0.4) / n), k = 1 - 0.45 * q / r; fl.push([x + Math.cos(a) * q, y - 0.04, z + Math.sin(a) * q, rnd()]); fs.push([h * (0.52 + 0.25 * rnd()) * k + r * 0.25, h * (0.75 + 0.4 * rnd()) * k]); }
      if (top) for (let i = 0; i < (9 + r * 6) * (o.puffs ?? 1); i++) { sm.push([x + (rnd() - 0.5) * r, y + h * 0.55, z + (rnd() - 0.5) * r, rnd()]); ss.push([0.5 + r * 0.9, 3.4 + rnd() * 1.8]); }
      for (let i = 0; i < 12 + r * 14; i++) em.push([x + (rnd() - 0.5) * r * 1.6, y + 0.2, z + (rnd() - 0.5) * r * 1.6, rnd()]);
    }
    const G = this.group = new THREE.Group(); G.name = 'fire'; const add = (g, vs, fs_, ex, ro) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs_, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...ex })); m.renderOrder = ro; m.castShadow = m.receiveShadow = false; G.add(m); return m; };
    if (sm.length) add(cards(sm, ss, c.clone().add(new THREE.Vector3(0, top / 2, 0)), top * 0.75 + 4), SMOKE_V, SMOKE_F, {}, 2);
    add(cards(fl, fs, c, 6), FLAME_V, FLAME_F, ADD, 3); add(cards(em, null, c.clone().add(new THREE.Vector3(0, top / 4, 0)), top * 0.5 + 3), EMBER_V, EMBER_F, ADD, 3);
    scene.add(G);
    if (o.light !== false) { const l = o.light || {}; const p = new THREE.Vector3(...(l.pos || [c.x, c.y + 1.3, c.z])), opt = { dir: new THREE.Vector3(...(l.dir || [0, -1, 0])), intensity: l.intensity, range: l.range };
      lights.add('fire', p, { ...opt, fill: true });   // the steady one for the bake (the baked file is named after its values); the one that flickers is live only
      this.lamp = lights.add('fire', p, { ...opt, bake: false }); this.full = this.lamp.intensity; this.home = this.lamp.pos.clone(); }
  }
  update(dt, time) {
    this.u.uT.value = time % 3600; const t = time, n = Math.sin(t * 11.3) * 0.4 + Math.sin(t * 17.9 + 1.3) * 0.3 + Math.sin(t * 6.1 + 4) * 0.5 + Math.sin(t * 27.1) * 0.15;
    if (this.lamp) { this.lamp.intensity = this.full * (0.92 + 0.13 * n); this.lamp.pos.set(this.home.x + 0.05 * Math.sin(t * 7.3), this.home.y + 0.05 * n, this.home.z + 0.05 * Math.sin(t * 9.1 + 2)); }
  }
}
