// Combat & environment effects: decals, particles (lit + additive), shell casings,
// gore chunks, tracers, explosions.
import * as THREE from 'three';
import { patchMaterial, SHARED, GI_PARS, FEATURES } from '../render/materials.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _e = new THREE.Euler();
const rand = (a, b) => a + Math.random() * (b - a);

export const DECAL = { blood0: 0, blood1: 1, blood2: 2, blood3: 3, pool: 4, smear: 5, holeConcrete: 6, holeMetal: 7, scorch: 8, oil: 9, water: 10, dirt: 11 };

// ============================================================================ decals
class Decals {
  constructor(scene, texgen, cap) {
    this.cap = cap;
    const t = texgen.get('decals', 1);
    const mat = new THREE.MeshStandardMaterial({
      map: t.map, normalMap: t.normalMap, roughnessMap: t.ormMap, roughness: 1, metalness: 0,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    patchMaterial(mat, { gi: true, orm: false });
    const base = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      base(sh, r);
      sh.vertexShader = 'attribute float aCell; attribute float aAge; varying float vCell; varying float vAge;\n' + sh.vertexShader.replace('#include <uv_vertex>', `
        vec2 duv = (uv + vec2(mod(aCell, 4.0), floor(aCell / 4.0))) / 4.0;
        vMapUv = duv; vNormalMapUv = duv; vRoughnessMapUv = duv; vCell = aCell; vAge = aAge;`);
      sh.fragmentShader = 'varying float vCell; varying float vAge;\n' + sh.fragmentShader
        .replace('diffuseColor *= vec4(texelColor.rgb, 1.0);', `
          vec3 dc = texelColor.rgb;
          if (vCell < 5.5) dc = mix(dc * 1.15, dc * vec3(0.45, 0.32, 0.26), vAge);
          diffuseColor = vec4(dc, texelColor.a * smoothstep(0.02, 0.2, texelColor.a));
          if (diffuseColor.a < 0.01) discard;`)
        .replace('roughnessFactor = clamp(roughnessFactor + grimeRough, 0.03, 1.0);', `
          roughnessFactor = clamp(roughnessFactor, 0.03, 1.0);
          if (vCell < 5.5) roughnessFactor = mix(0.1, 0.6, vAge);
          if (vCell > 9.5 && vCell < 10.5) roughnessFactor = 0.02;`);
    };
    mat.customProgramCacheKey = () => 'decal-v2' + (FEATURES.water ? 'w' : '');
    this.mat = mat;
    const geo = new THREE.PlaneGeometry(1, 1);
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    this.age = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    geo.setAttribute('aCell', this.cell); geo.setAttribute('aAge', this.age);
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
    this.next = 0; this.n = 0;
    this.born = new Float32Array(cap);
    this.time = 0;
  }

  add(point, normal, cell, size, opts = {}) {
    const i = this.next; this.next = (this.next + 1) % this.cap; this.n = Math.min(this.n + 1, this.cap);
    _q.setFromUnitVectors(_z, normal);
    const roll = new THREE.Quaternion().setFromAxisAngle(_z, opts.roll ?? Math.random() * Math.PI * 2);
    _q.multiply(roll);
    _p.copy(point).addScaledVector(normal, 0.004 + Math.random() * 0.004);
    _m.compose(_p, _q, _s.set(size * (opts.sx || 1), size * (opts.sy || 1), 1));
    this.mesh.setMatrixAt(i, _m);
    this.cell.array[i] = cell;
    this.age.array[i] = opts.age ?? 0;
    this.born[i] = opts.static ? -1 : this.time;
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.cell.needsUpdate = true; this.age.needsUpdate = true;
  }

  update(dt) {
    this.time += dt;
    // fresh blood dries over ~40 s
    if (((this.time * 4) | 0) !== ((this.time * 4 - dt * 4) | 0)) {
      let ch = false;
      for (let i = 0; i < this.n; i++) {
        if (this.born[i] < 0 || this.cell.array[i] > 5.5) continue;
        const a = Math.min(0.85, (this.time - this.born[i]) / 45);
        if (a !== this.age.array[i]) { this.age.array[i] = a; ch = true; }
      }
      if (ch) this.age.needsUpdate = true;
    }
  }
}

// ============================================================================ particles
const PV = /* glsl */`
attribute vec4 iPos;    // xyz, size
attribute vec4 iCol;    // rgb, alpha
attribute vec4 iVel;    // velocity xyz, stretch
attribute float iRot;
varying vec2 vUv; varying vec4 vCol; varying vec3 vWorld;
void main(){
  vUv = uv; vCol = iCol;
  vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec2 q = position.xy;
  float c = cos(iRot), s = sin(iRot);
  q = vec2(q.x*c - q.y*s, q.x*s + q.y*c);
  vec3 wp;
  if (iVel.w > 0.0) {
    // velocity-aligned streak
    vec3 v = iVel.xyz; float sp = length(v);
    vec3 dir = sp > 1e-4 ? v / sp : camU;
    vec3 toCam = normalize(cameraPosition - iPos.xyz);
    vec3 side = normalize(cross(dir, toCam));
    float len = iPos.w + sp * iVel.w;
    wp = iPos.xyz + side * position.x * iPos.w + dir * position.y * len;
  } else {
    wp = iPos.xyz + (camR * q.x + camU * q.y) * iPos.w;
  }
  vWorld = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const PF_ADD = /* glsl */`
varying vec2 vUv; varying vec4 vCol;
void main(){
  float d = length(vUv - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.0, d); a *= a;
  gl_FragColor = vec4(vCol.rgb * a * vCol.a, 0.0);
}`;

const PF_LIT = /* glsl */`
varying vec2 vUv; varying vec4 vCol; varying vec3 vWorld;
uniform sampler2D uNoise; uniform float uTime;
uniform vec3 fPos, fDir, fColor; uniform float fCos, fOn;
uniform vec3 mPos, mColor, ePos, eColor;
${GI_PARS}
void main(){
  vec2 c = vUv - 0.5;
  float d = length(c) * 2.0;
  float n = texture2D(uNoise, vUv * 0.5 + vCol.a * 0.1 + uTime * 0.01).r;
  float a = smoothstep(1.0, 0.35, d + (n - 0.5) * 0.6) * vCol.a;
  if (a < 0.003) discard;
  giFetch(vWorld, vec3(0.0, 1.0, 0.0));
  vec3 L = giIrr(vec3(0.0, 1.0, 0.0)) * 0.5 + giIrr(normalize(cameraPosition - vWorld)) * 0.5;
  L *= 0.3183;
  if (fOn > 0.5) {
    vec3 lv = vWorld - fPos; float ld = length(lv);
    float ca = dot(lv / ld, fDir);
    L += fColor * smoothstep(fCos, fCos + 0.08, ca) / (ld * ld + 0.5) * 0.25;
  }
  vec3 mv = vWorld - mPos; L += mColor / (dot(mv, mv) + 0.3) * 0.25;
  mv = vWorld - ePos; L += eColor / (dot(mv, mv) + 1.0);   // a blast lights its own smoke and spray
  gl_FragColor = vec4(vCol.rgb * L, a);
}`;

class Particles {
  constructor(scene, cap, mode, flashUniforms) {
    this.cap = cap; this.mode = mode;
    const g = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv;
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aVel = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aRot = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iCol', this.aCol); g.setAttribute('iVel', this.aVel); g.setAttribute('iRot', this.aRot);
    g.instanceCount = 0;
    const mat = mode === 'add'
      ? new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF_ADD, transparent: true, depthWrite: false, blending: THREE.CustomBlending,
        // pure additive colour (src is already weighted by the sprite falloff); destination alpha untouched.
        // (three's AdditiveBlending is SRC_ALPHA, ONE, and this shader writes alpha 0, so it drew nothing)
        blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })
      : new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF_LIT, transparent: true, depthWrite: false, uniforms: { ...SHARED, ...flashUniforms } });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = mode === 'add' ? 3 : 2;
    scene.add(this.mesh);
    this.g = g;
    this.p = [];
  }

  emit(o) {
    if (this.p.length >= this.cap) this.p.shift();
    this.p.push({
      x: o.pos.x, y: o.pos.y, z: o.pos.z, vx: o.vel?.x || 0, vy: o.vel?.y || 0, vz: o.vel?.z || 0,
      life: o.life || 1, t: 0, size: o.size || 0.1, grow: o.grow || 0, r: o.color[0], gc: o.color[1], b: o.color[2], a: o.alpha ?? 1,
      grav: o.grav ?? 0, drag: o.drag ?? 0, stretch: o.stretch || 0, rot: Math.random() * 6.28, spin: o.spin || 0,
      bounce: o.bounce || 0, onFloor: o.onFloor, fade: o.fade ?? 1, glow: o.glow ?? 1, level: o.level,
      gy: this.ground ? this.ground(o.pos.x, o.pos.y, o.pos.z) : 0,
    });
  }

  /** stacked maps: on reaching its floor, a particle that drifted over a void or down a stair finds the floor below (true: still falling) */
  _drop(p) {
    const g = this.ground(p.x, p.gy + 0.02, p.z);
    if (g < p.gy - 0.05) { p.gy = g; return p.y > g + 0.01; }
    p.gy = g; return false;
  }

  update(dt) {
    const P = this.p;
    let w = 0;
    const ap = this.aPos.array, ac = this.aCol.array, av = this.aVel.array, ar = this.aRot.array;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      p.t += dt;
      if (p.t >= p.life) continue;
      p.vy -= p.grav * dt;
      const dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vy *= dr; p.vz *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.rot += p.spin * dt;
      if (p.y < p.gy + 0.01 && !(this.ground && this._drop(p))) {
        if (p.onFloor) { p.onFloor(p); p.t = p.life; continue; }
        if (p.bounce) { p.y = p.gy + 0.01; p.vy = -p.vy * p.bounce; p.vx *= 0.6; p.vz *= 0.6; }
        else { p.y = p.gy + 0.01; p.vy = 0; }
      }
      const k = p.t / p.life;
      const alpha = p.a * (p.fade === 2 ? Math.sin(k * Math.PI) : 1 - Math.pow(k, 1.5) * p.fade);
      const sz = p.size + p.grow * p.t;
      ap[w * 4] = p.x; ap[w * 4 + 1] = p.y; ap[w * 4 + 2] = p.z; ap[w * 4 + 3] = sz;
      ac[w * 4] = p.r * p.glow; ac[w * 4 + 1] = p.gc * p.glow; ac[w * 4 + 2] = p.b * p.glow; ac[w * 4 + 3] = alpha;
      av[w * 4] = p.vx; av[w * 4 + 1] = p.vy; av[w * 4 + 2] = p.vz; av[w * 4 + 3] = p.stretch;
      ar[w] = p.rot;
      P[w] = p; w++;
    }
    P.length = w;
    this.g.instanceCount = w;
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aVel.needsUpdate = this.aRot.needsUpdate = true;
  }
}

// ============================================================================ rigid debris (casings, gore)
class Rigid {
  constructor(scene, geo, mat, cap, life) {
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.count = 0; this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.cap = cap; this.life = life; this.b = [];
  }
  spawn(pos, vel, opts = {}) {
    if (this.b.length >= this.cap) this.b.shift();
    this.b.push({ p: pos.clone(), v: vel.clone(), q: new THREE.Quaternion().setFromEuler(_e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)),
      w: new THREE.Vector3(rand(-20, 20), rand(-20, 20), rand(-20, 20)), t: 0, rest: false, s: opts.scale || 1, onHit: opts.onHit, hits: 0, floorY: opts.floorY ?? (this.ground ? this.ground(pos.x, pos.y, pos.z) : 0) });
  }
  update(dt) {
    let w = 0;
    for (const o of this.b) {
      o.t += dt;
      if (o.t > this.life) continue;
      if (!o.rest) {
        o.v.y -= 9.8 * dt;
        o.p.addScaledVector(o.v, dt);
        const dq = new THREE.Quaternion().setFromEuler(_e.set(o.w.x * dt, o.w.y * dt, o.w.z * dt));
        o.q.multiply(dq);
        if (o.p.y < o.floorY + 0.012 && this.ground) { const g = this.ground(o.p.x, o.floorY + 0.02, o.p.z); if (g < o.floorY - 0.05 || g > o.floorY) o.floorY = g; }
        if (o.p.y < o.floorY + 0.012) {
          o.p.y = o.floorY + 0.012;
          if (Math.abs(o.v.y) > 0.6) { o.hits++; o.onHit && o.onHit(o); }
          o.v.y = -o.v.y * 0.35; o.v.x *= 0.55; o.v.z *= 0.55; o.w.multiplyScalar(0.5);
          if (Math.abs(o.v.y) < 0.4 && o.v.lengthSq() < 0.15) { o.rest = true; o.q.setFromEuler(_e.set(Math.PI / 2, Math.random() * 6, 0)); }
        }
      }
      const fade = o.t > this.life - 1 ? (this.life - o.t) : 1;
      _m.compose(o.p, o.q, _s.setScalar(o.s * Math.max(0.001, fade)));
      this.mesh.setMatrixAt(w, _m);
      this.b[w++] = o;
    }
    this.b.length = w;
    this.mesh.count = w;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ============================================================================ system
export class Effects {
  constructor(scene, texgen, mats, q, level) {
    this.scene = scene; this.level = level; this.q = q;
    this.flashU = {
      fPos: { value: new THREE.Vector3() }, fDir: { value: new THREE.Vector3(0, 0, -1) }, fColor: { value: new THREE.Color() }, fCos: { value: 0.9 }, fOn: { value: 0 },
      mPos: { value: new THREE.Vector3(0, -100, 0) }, mColor: { value: new THREE.Color(0, 0, 0) },
      ePos: { value: new THREE.Vector3(0, -100, 0) }, eColor: { value: new THREE.Color(0, 0, 0) },
    };
    this.decals = new Decals(scene, texgen, q.decals);
    this.lit = new Particles(scene, q.particles, 'lit', this.flashU);
    this.add = new Particles(scene, Math.floor(q.particles * 0.6), 'add');
    const brass = patchMaterial(new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.28 }), {});
    const alu = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x9c9a90, metalness: 1, roughness: 0.42, side: THREE.DoubleSide }), {});
    const shellRed = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x8a1c14, metalness: 0.2, roughness: 0.5 }), {});
    this.casings = new Rigid(scene, new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 8).rotateX(Math.PI / 2), brass, 60, 8);
    this.shells = new Rigid(scene, new THREE.CylinderGeometry(0.0095, 0.0095, 0.06, 10).rotateX(Math.PI / 2), shellRed, 30, 10);
    this.bigCases = new Rigid(scene, new THREE.CylinderGeometry(0.0205, 0.0215, 0.046, 16, 1, true).rotateX(Math.PI / 2), alu, 8, 14);
    const goreMat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x4a0806, roughness: 0.25, metalness: 0 }), {});
    const goreGeo = new THREE.IcosahedronGeometry(0.04, 1);
    const gp = goreGeo.attributes.position; for (let i = 0; i < gp.count; i++) { const k = 0.7 + Math.random() * 0.6; gp.setXYZ(i, gp.getX(i) * k, gp.getY(i) * k * 0.7, gp.getZ(i) * k); }
    goreGeo.computeVertexNormals();
    this.gore = new Rigid(scene, goreGeo, goreMat, 60, 14);
    // stacked maps: particles, debris and floor decals land on the floor below them, not at y 0
    const L = level, sp = [0, 0, 0];
    const ground = L?.multi ? (x, y, z) => { const s = L.spanAt(Math.floor(x), Math.floor(z), y, x, z, sp); return s ? s[0] : L.floorH(x, z, L.floorAt(x, y, z)); } : null;
    this.lit.ground = this.add.ground = this.casings.ground = this.shells.ground = this.bigCases.ground = this.gore.ground = ground;
    this.groundY = (p) => (ground ? ground(p.x, p.y + 0.05, p.z) : 0);
    this.onSound = null; // (name, pos, opts)
  }

  /** a short electric arc: a white flash and a shower of falling sparks */
  sparks(pos) {
    this.add.emit({ pos, life: 0.07, size: 0.5, color: [0.6, 0.8, 1], glow: 5 });
    for (let i = 0; i < 16; i++) this.add.emit({ pos, vel: new THREE.Vector3(rand(-1.6, 1.6), rand(-0.6, 2.2), rand(-1.6, 1.6)), life: rand(0.35, 1.0), size: 0.011, color: [1, 0.72, 0.36], glow: 9, grav: 9.8, stretch: 0.022, bounce: 0.35 });
  }

  /** standing water: droplets and gore stop at the surface, blood spreads in it instead of staining a floor */
  setWater(w) {
    this.water = w;
    const g0 = this.lit.ground, add = this.decals.add.bind(this.decals);
    this.lit.ground = this.add.ground = (x, y, z) => { const g = g0(x, y, z); return y > w.y - 0.03 && g < w.y && w.at(x, z) ? w.y : g; };
    this.decals.add = (p, n, cell, size, opts) => {
      if (p.y < w.y + 0.02 && p.y > w.y - w.depth - 0.3 && w.at(p.x, p.z)) {
        if (n.y > 0.5 && !opts?.static) { if (cell < 6) { w.blood(p.x, p.z, size); w.poke(p.x, p.z, 0.06, 0.006); } return; }
        if (cell >= 6 && cell <= 8) return;      // bullet holes and soot under water: nobody sees them
      }
      add(p, n, cell, size, opts);
    };
  }

  /** something hits the water: a crown of droplets and mist. k = size (1 = a rifle bullet) */
  splash(x, y, z, k = 1) {
    const pos = new THREE.Vector3(x, y + 0.01, z), n = Math.round(9 + 9 * Math.min(k, 4));
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.283), o = rand(0.15, 0.75) * Math.sqrt(k), up = rand(1.2, 3.6) * Math.sqrt(k);
      this.lit.emit({ pos, vel: new THREE.Vector3(Math.cos(a) * o, up, Math.sin(a) * o), life: 1.4, size: rand(0.006, 0.016) * Math.min(1.8, 0.7 + k * 0.3), color: [0.72, 0.76, 0.74], alpha: 0.75, grav: 9.8, stretch: 0.02, onFloor: () => {} });
    }
    for (let i = 0; i < 1 + k; i++) this.lit.emit({ pos, vel: new THREE.Vector3(rand(-0.2, 0.2), rand(0.7, 1.7) * Math.sqrt(k), rand(-0.2, 0.2)), life: rand(0.3, 0.6), size: 0.05 * Math.sqrt(k), grow: 0.35 * Math.sqrt(k), color: [0.6, 0.64, 0.62], alpha: 0.34, drag: 3, grav: 3 });
  }

  /** sea water knocked out of something soaked: a short spurt back along the shot */
  gush(p, dir, k = 1) {
    for (let i = 0; i < 9 * k; i++) this.lit.emit({ pos: p, vel: new THREE.Vector3(-dir.x * rand(0.2, 1.8) + rand(-0.7, 0.7), rand(0.1, 1.6), -dir.z * rand(0.2, 1.8) + rand(-0.7, 0.7)), life: 1.1, size: rand(0.006, 0.014), color: [0.62, 0.68, 0.62], alpha: 0.7, grav: 9.8, stretch: 0.02, onFloor: () => {} });
  }
  /** water running off somebody who has just come out of the sea */
  drip(x, y, z, r = 0.25) { this.lit.emit({ pos: new THREE.Vector3(x + rand(-r, r), y, z + rand(-r, r)), vel: new THREE.Vector3(0, rand(-0.4, 0), 0), life: 0.9, size: rand(0.005, 0.010), color: [0.66, 0.72, 0.68], alpha: 0.7, grav: 9.8, stretch: 0.03, onFloor: () => {} }); }

  /** a swell breaking on a wall whose way out to sea is (nx, nz): a sheet of spray over the edge, blown inland */
  surf(x, y, z, nx, nz, k = 1) {
    for (let i = 0; i < 16 * k; i++) { const s = rand(-1.3, 1.3); this.lit.emit({ pos: new THREE.Vector3(x - nz * s, y + rand(0, 0.4), z + nx * s), vel: new THREE.Vector3(rand(0.2, 1.2) + nx * 0.5, rand(2.2, 4.6) * Math.sqrt(k), rand(0, 0.9) + nz * 0.5), life: rand(0.6, 1.2), size: rand(0.10, 0.20), grow: 0.55, color: [1.15, 1.22, 1.2], alpha: 0.30, grav: 6.5 }); }
    for (let i = 0; i < 26 * k; i++) { const s = rand(-1.4, 1.4); this.lit.emit({ pos: new THREE.Vector3(x - nz * s, y + 0.1, z + nx * s), vel: new THREE.Vector3(rand(-0.3, 1.5) + nx * 0.4, rand(2.4, 5.6) * Math.sqrt(k), rand(-0.3, 1.2) + nz * 0.4), life: 1.8, size: rand(0.007, 0.018), color: [0.76, 0.8, 0.78], alpha: 0.75, grav: 9.8, stretch: 0.02, onFloor: () => {} }); }
  }

  /** a charge going off under or on the water: a white column that falls back as rain */
  waterBlast(x, y, z) {
    const pos = new THREE.Vector3(x, y + 0.02, z), C = [1.9, 2.0, 1.94];
    for (let i = 0; i < 60; i++) { const a = rand(0, 6.283), o = rand(0, 0.8), up = rand(2, 5.8); this.lit.emit({ pos, vel: new THREE.Vector3(Math.cos(a) * o, up, Math.sin(a) * o), life: rand(0.7, 1.25), size: rand(0.10, 0.24), grow: 0.7, color: C, alpha: 0.85, grav: 9.8, stretch: 0.05, fade: 1 }); }   // the column
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + rand(-0.1, 0.1), o = rand(2, 3.4); this.lit.emit({ pos, vel: new THREE.Vector3(Math.cos(a) * o, rand(1.8, 3.6), Math.sin(a) * o), life: rand(0.5, 0.8), size: rand(0.08, 0.18), grow: 0.8, color: C, alpha: 0.7, grav: 9.8, stretch: 0.04, fade: 1 }); }   // the crown
    for (let i = 0; i < 14; i++) this.lit.emit({ pos: new THREE.Vector3(x + rand(-0.8, 0.8), y + rand(0.2, 1.4), z + rand(-0.8, 0.8)), vel: new THREE.Vector3(rand(-0.6, 0.6), rand(0.1, 0.8), rand(-0.6, 0.6)), life: rand(1.6, 3), size: 0.5, grow: 0.7, color: [1.2, 1.26, 1.22], alpha: 0.22, drag: 1.5, fade: 2 });   // hanging mist
    for (let i = 0; i < 90; i++) { const a = rand(0, 6.283), o = rand(0.5, 4.5); this.lit.emit({ pos, vel: new THREE.Vector3(Math.cos(a) * o, rand(2, 8), Math.sin(a) * o), life: 2.2, size: rand(0.012, 0.035), color: [0.72, 0.76, 0.74], alpha: 0.8, grav: 9.8, stretch: 0.02, onFloor: (p) => { if (Math.random() < 0.25) this.water?.poke(p.x, p.z, 0.08, 0.008); } }); }
  }

  setFlash(fl, muzzle, blast) {
    const u = this.flashU;
    if (blast && blast.intensity > 1) { u.ePos.value.copy(blast.position); u.eColor.value.copy(blast.color).multiplyScalar(blast.intensity * 0.02); } else u.eColor.value.setRGB(0, 0, 0);
    u.fOn.value = fl && fl.on ? 1 : 0;
    if (fl && fl.on) { u.fPos.value.copy(fl.pos); u.fDir.value.copy(fl.dir); u.fColor.value.copy(fl.color).multiplyScalar(fl.intensity); u.fCos.value = Math.cos(fl.angle); }
    if (muzzle && muzzle.intensity > 0) { u.mPos.value.copy(muzzle.pos); u.mColor.value.copy(muzzle.color).multiplyScalar(muzzle.intensity); }
    else u.mColor.value.setRGB(0, 0, 0);
  }

  update(dt) {
    this.decals.update(dt);
    this.lit.update(dt); this.add.update(dt);
    this.casings.update(dt); this.shells.update(dt); this.bigCases.update(dt); this.gore.update(dt);
  }

  // ------------------------------------------------------------------ high level
  bulletImpact(hit, dir) {
    const p = hit.point, n = hit.normal, kind = hit.kind;
    const metal = kind === 'metal';
    if (!hit.box?.noDecal) this.decals.add(p, n, metal ? DECAL.holeMetal : DECAL.holeConcrete, metal ? rand(0.05, 0.07) : rand(0.08, 0.13));
    const refl = dir.clone().reflect(n);
    if (metal) {
      for (let i = 0; i < 10; i++) {
        const v = refl.clone().multiplyScalar(rand(2, 7)).add(new THREE.Vector3(rand(-2, 2), rand(-1, 3), rand(-2, 2)));
        this.add.emit({ pos: p, vel: v, life: rand(0.15, 0.5), size: 0.008, color: [1, 0.55, 0.18], glow: 6, grav: 9.8, stretch: 0.02, bounce: 0.4 });
      }
      this.add.emit({ pos: p.clone().addScaledVector(n, 0.02), life: 0.06, size: 0.12, color: [1, 0.7, 0.35], glow: 5 });
    } else {
      for (let i = 0; i < 6; i++) {
        const v = n.clone().multiplyScalar(rand(1, 4)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(-0.5, 2), rand(-1.5, 1.5)));
        this.lit.emit({ pos: p, vel: v, life: rand(0.5, 1.0), size: rand(0.006, 0.015), color: kind === 'wood' ? [0.4, 0.28, 0.16] : [0.35, 0.34, 0.32], grav: 9.8, bounce: 0.3 });
      }
    }
    // dust puff
    for (let i = 0; i < (metal ? 1 : 3); i++) {
      this.lit.emit({ pos: p.clone().addScaledVector(n, 0.03), vel: n.clone().multiplyScalar(rand(0.3, 1.0)).add(new THREE.Vector3(rand(-0.2, 0.2), rand(0, 0.3), rand(-0.2, 0.2))),
        life: rand(0.8, 1.6), size: 0.05, grow: 0.35, color: kind === 'wood' ? [0.5, 0.4, 0.3] : [0.55, 0.53, 0.5], alpha: 0.45, drag: 2.5 });
    }
  }

  /** a round into a riot shield: bright polycarbonate chips and a puff of dust; a shower of shards when it breaks */
  shieldHit(point, dir, broke = false) {
    const back = dir.clone().multiplyScalar(-1);
    const n = broke ? 34 : 7;
    for (let i = 0; i < n; i++) {
      const v = back.clone().multiplyScalar(rand(0.6, broke ? 3 : 2.4)).add(new THREE.Vector3(rand(-1.4, 1.4), rand(-0.2, 2.2), rand(-1.4, 1.4)));
      this.lit.emit({ pos: point, vel: v, life: rand(0.6, 1.4), size: rand(0.006, broke ? 0.03 : 0.014), color: [0.75, 0.8, 0.82], alpha: 0.85, grav: 9.8, bounce: 0.35, stretch: 0.004 });
    }
    this.add.emit({ pos: point.clone().addScaledVector(back, 0.02), life: 0.05, size: broke ? 0.2 : 0.09, color: [0.9, 0.95, 1], glow: 3 });
    this.lit.emit({ pos: point.clone().addScaledVector(back, 0.04), vel: back.clone().multiplyScalar(0.5), life: rand(0.5, 0.9), size: 0.05, grow: 0.3, color: [0.6, 0.62, 0.62], alpha: 0.3, drag: 3 });
  }

  /** a round stopped by body armour: sparks off the plate and a scrap of fabric */
  armorHit(point, dir) {
    const refl = dir.clone().multiplyScalar(-1);
    for (let i = 0; i < 6; i++) {
      const v = refl.clone().multiplyScalar(rand(1.5, 5)).add(new THREE.Vector3(rand(-1.5, 1.5), rand(-0.5, 2.5), rand(-1.5, 1.5)));
      this.add.emit({ pos: point, vel: v, life: rand(0.1, 0.35), size: 0.007, color: [1, 0.6, 0.22], glow: 5, grav: 9.8, stretch: 0.018 });
    }
    this.add.emit({ pos: point.clone().addScaledVector(refl, 0.02), life: 0.05, size: 0.09, color: [1, 0.7, 0.4], glow: 4 });
    this.lit.emit({ pos: point, vel: refl.clone().multiplyScalar(0.6), life: 0.7, size: 0.04, grow: 0.25, color: [0.2, 0.2, 0.22], alpha: 0.35, drag: 3 });
  }

  bloodHit(point, dir, amount = 1, zone = 'torso') {
    const n = Math.round(6 + amount * 10);
    for (let i = 0; i < n; i++) {
      const v = dir.clone().multiplyScalar(rand(0.5, 3.5) * (0.5 + amount * 0.5)).add(new THREE.Vector3(rand(-1.2, 1.2), rand(-0.3, 2.2), rand(-1.2, 1.2)));
      this.lit.emit({
        pos: point, vel: v, life: 2, size: rand(0.008, 0.022), color: [0.35, 0.015, 0.01], alpha: 1, grav: 9.8, stretch: 0.012,
        onFloor: Math.random() < 0.35 ? (p) => this.decals.add(new THREE.Vector3(p.x, p.gy, p.z), new THREE.Vector3(0, 1, 0), (Math.random() * 4) | 0, rand(0.08, 0.22)) : null,
      });
    }
    // mist
    for (let i = 0; i < 2 + amount * 2; i++) {
      this.lit.emit({ pos: point, vel: dir.clone().multiplyScalar(rand(0.4, 1.4)).add(new THREE.Vector3(rand(-0.3, 0.3), rand(-0.1, 0.4), rand(-0.3, 0.3))),
        life: rand(0.35, 0.7), size: 0.06, grow: 0.6 + amount * 0.3, color: [0.4, 0.02, 0.015], alpha: 0.55, drag: 4 });
    }
    // spatter onto nearby surface behind the target
    const h = this.level.raycast(point, dir, 2.2);
    if (h && !h.box?.noDecal && Math.random() < 0.55 + amount * 0.3) this.decals.add(h.point, h.normal, (Math.random() * 4) | 0, rand(0.25, 0.6) * (0.7 + amount * 0.4));
  }

  bloodPool(pos, size = 1) {
    this.decals.add(new THREE.Vector3(pos.x, this.groundY(pos), pos.z), new THREE.Vector3(0, 1, 0), DECAL.pool, size * rand(0.9, 1.5));
  }

  /** the smear a zombie without a leg drags behind it */
  trailBlood(pos, yaw, k) {
    this.decals.add(new THREE.Vector3(pos.x - Math.sin(yaw) * 0.45 + rand(-0.06, 0.06), this.groundY(pos), pos.z - Math.cos(yaw) * 0.45 + rand(-0.06, 0.06)), new THREE.Vector3(0, 1, 0), (Math.random() * 4) | 0, rand(0.28, 0.42) * k);
  }

  goreBurst(point, dir, n = 6) {
    for (let i = 0; i < n; i++) {
      const v = dir.clone().multiplyScalar(rand(1, 4)).add(new THREE.Vector3(rand(-2, 2), rand(1, 4), rand(-2, 2)));
      this.gore.spawn(point, v, { scale: rand(0.6, 1.6), onHit: (o) => { if (o.hits === 1) { this.decals.add(new THREE.Vector3(o.p.x, o.floorY, o.p.z), new THREE.Vector3(0, 1, 0), (Math.random() * 4) | 0, rand(0.12, 0.3)); this.onSound && this.onSound('gib', o.p); } } });
    }
    this.bloodHit(point, dir, 2.5);
  }

  bloodFountain(getPos, dur = 1.4) {
    let t = 0;
    const tick = () => {
      t += 0.05;
      const p = getPos();
      if (!p || t > dur) return;
      for (let i = 0; i < 3; i++) {
        this.lit.emit({ pos: p, vel: new THREE.Vector3(rand(-0.6, 0.6), rand(1.5, 3.2) * (1 - t / dur), rand(-0.6, 0.6)), life: 1.5, size: rand(0.01, 0.025), color: [0.38, 0.015, 0.01], grav: 9.8, stretch: 0.01,
          onFloor: Math.random() < 0.15 ? (pp) => this.decals.add(new THREE.Vector3(pp.x, pp.gy, pp.z), new THREE.Vector3(0, 1, 0), (Math.random() * 4) | 0, rand(0.06, 0.15)) : null });
      }
      setTimeout(tick, 50);
    };
    tick();
  }

  /** aim 0..1: down the sights it starts farther out and stays thin, so that a long burst does not fog the sight */
  muzzleSmoke(pos, dir, amount = 1, aim = 0) {
    for (let i = 0; i < 2 * amount; i++) {
      this.lit.emit({ pos: pos.clone().addScaledVector(dir, rand(0.02, 0.15) + aim * 0.5), vel: dir.clone().multiplyScalar(rand(0.4, 1.2) * (1 + aim)).add(new THREE.Vector3(rand(-0.1, 0.1), rand(0.15, 0.35), rand(-0.1, 0.1))),
        life: rand(1.2, 2.2), size: 0.04, grow: 0.28, color: [0.62, 0.6, 0.58], alpha: 0.22 * amount * (1 - aim * 0.72), drag: 2.2, fade: 2 });
    }
  }

  tracer(from, to, speed = 260) {
    const d = to.clone().sub(from); const len = d.length(); if (len < 2) return;
    d.normalize();
    this.add.emit({ pos: from.clone().addScaledVector(d, 1.0), vel: d.clone().multiplyScalar(speed), life: (len - 1) / speed, size: 0.006, color: [1, 0.75, 0.4], glow: 5, stretch: 0.012, alpha: 0.9, fade: 0 });
  }

  /** the thin smoke a 40 mm round draws behind it */
  trail(pos) { this.lit.emit({ pos: pos.clone(), vel: new THREE.Vector3(rand(-0.1, 0.1), rand(0, 0.2), rand(-0.1, 0.1)), life: rand(0.5, 0.9), size: 0.03, grow: 0.16, color: [0.55, 0.54, 0.52], alpha: 0.2, drag: 2, fade: 2 }); }

  /** shotgun: true for a shell hull, '40' for a 40 mm case */
  casing(pos, vel, shotgun = false) {
    if (shotgun === '40') { this.bigCases.spawn(pos, vel, { onHit: (o) => { if (o.hits <= 2) this.onSound && this.onSound('bounce', o.p, { vol: 0.8 / o.hits }); } }); return; }
    (shotgun ? this.shells : this.casings).spawn(pos, vel, { onHit: (o) => { if (o.hits <= 2) this.onSound && this.onSound(shotgun ? 'shell' : 'casing', o.p, { vol: 1 / o.hits }); } });
  }

  explosion(pos) {
    for (let i = 0; i < 40; i++) {
      const v = new THREE.Vector3(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)).normalize().multiplyScalar(rand(2, 9));
      this.add.emit({ pos, vel: v, life: rand(0.2, 0.55), size: rand(0.25, 0.6), grow: 2.5, color: [1, rand(0.35, 0.6), 0.12], glow: 7, drag: 5 });
    }
    for (let i = 0; i < 30; i++) {
      const v = new THREE.Vector3(rand(-1, 1), rand(0.5, 2), rand(-1, 1)).multiplyScalar(rand(4, 12));
      this.add.emit({ pos, vel: v, life: rand(0.4, 1.2), size: 0.015, color: [1, 0.6, 0.2], glow: 8, grav: 9.8, stretch: 0.03, bounce: 0.3 });
    }
    for (let i = 0; i < 16; i++) {
      const v = new THREE.Vector3(rand(-1, 1), rand(0.2, 1), rand(-1, 1)).multiplyScalar(rand(1, 3));
      this.lit.emit({ pos: pos.clone().add(new THREE.Vector3(0, 0.3, 0)), vel: v, life: rand(2.5, 4.5), size: 0.5, grow: 0.9, color: [0.12, 0.11, 0.1], alpha: 0.75, drag: 1.4, fade: 2 });
    }
    for (let i = 0; i < 14; i++) {
      const v = new THREE.Vector3(rand(-1, 1), rand(0.5, 1.5), rand(-1, 1)).multiplyScalar(rand(3, 8));
      this.lit.emit({ pos, vel: v, life: 2, size: rand(0.015, 0.04), color: [0.2, 0.19, 0.18], grav: 9.8, bounce: 0.3 });
    }
    this.decals.add(new THREE.Vector3(pos.x, this.groundY(pos), pos.z), new THREE.Vector3(0, 1, 0), DECAL.scorch, rand(2.2, 3));
  }

  /** a fuel-tank detonation (scale ~1 = a tanker): a white-hot core, a fireball that rolls up
   *  into a column, a ground-hugging dust ring, burning debris arcs and a towering smoke plume */
  megaBlast(pos, scale = 1) {
    const S = scale, P = pos;
    for (let i = 0; i < 26; i++) {     // core flash
      const v = new THREE.Vector3(rand(-1, 1), rand(-0.2, 1), rand(-1, 1)).normalize().multiplyScalar(rand(4, 14) * S);
      this.add.emit({ pos: P, vel: v, life: rand(0.15, 0.32), size: rand(1.2, 2.4) * S, grow: 9 * S, color: [1, rand(0.62, 0.78), rand(0.3, 0.42)], glow: 6, drag: 7 });
    }
    for (let i = 0; i < 70; i++) {     // fireball: puffs rolling outward, then up
      const a = rand(0, 6.283), r = rand(0, 1);
      const v = new THREE.Vector3(Math.cos(a) * r * rand(4, 9) * S, rand(5, 13) * S, Math.sin(a) * r * rand(4, 9) * S);
      this.add.emit({ pos: P.clone().add(new THREE.Vector3(Math.cos(a) * r * 2 * S, rand(0, 1.2), Math.sin(a) * r * 2 * S)), vel: v, life: rand(0.7, 1.6), size: rand(1.0, 2.2) * S, grow: 2.6 * S, color: [1, rand(0.26, 0.42), rand(0.03, 0.08)], glow: rand(2.4, 3.6), drag: 2.2, grav: -1.5 });
    }
    for (let i = 0; i < 28; i++) {     // ground ring: dust and grit thrown along the forecourt
      const a = rand(0, 6.283), v = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(rand(9, 18) * S);
      this.lit.emit({ pos: new THREE.Vector3(P.x, this.groundY(P) + 0.4, P.z), vel: v.setY(rand(0.3, 1.2)), life: rand(1.4, 2.6), size: rand(0.8, 1.4) * S, grow: 2.2, color: [0.16, 0.14, 0.12], alpha: 0.6, drag: 2.6, fade: 2 });
    }
    for (let i = 0; i < 36; i++) {     // burning debris
      const v = new THREE.Vector3(rand(-1, 1), rand(0.6, 1.8), rand(-1, 1)).multiplyScalar(rand(6, 16) * S);
      this.add.emit({ pos: P, vel: v, life: rand(1.2, 2.6), size: rand(0.05, 0.12), color: [1, 0.5, 0.15], glow: 9, grav: 9.8, stretch: 0.05, bounce: 0.25 });
      if (i % 2) this.lit.emit({ pos: P, vel: v.clone().multiplyScalar(0.8), life: 3, size: rand(0.06, 0.16), color: [0.06, 0.055, 0.05], grav: 9.8, bounce: 0.3, spin: rand(-8, 8) });
    }
    for (let i = 0; i < 34; i++) {     // the plume: black smoke that keeps climbing
      const v = new THREE.Vector3(rand(-1.2, 1.2), rand(2.5, 6.5), rand(-1.2, 1.2)).multiplyScalar(S);
      this.lit.emit({ pos: P.clone().add(new THREE.Vector3(rand(-2, 2) * S, rand(0.5, 3), rand(-1, 1) * S)), vel: v, life: rand(6, 10), size: rand(1.4, 2.6) * S, grow: 1.1 * S, color: [0.045, 0.04, 0.036], alpha: 0.7, drag: 0.35, fade: 2 });
    }
    const gy = this.groundY(P);
    this.decals.add(new THREE.Vector3(P.x, gy, P.z), new THREE.Vector3(0, 1, 0), DECAL.scorch, 7 * S);
    this.decals.add(new THREE.Vector3(P.x + 4 * S, gy, P.z + 0.6), new THREE.Vector3(0, 1, 0), DECAL.scorch, 4.5 * S);
  }

  /** environmental storytelling: static decals */
  dressDecals(list) { for (const d of list) this.decals.add(d.p, d.n, d.c, d.s, { static: true, age: d.age ?? 0.7, sx: d.sx, sy: d.sy, roll: d.roll }); }
}
