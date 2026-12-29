// Position-based ragdoll for zombie deaths. Particles sit on the skeleton's joints (plus hand,
// toe and skull tips); distance constraints keep bone lengths, a braced torso stays rigid, knees
// only bend the anatomical way, and particles collide with the floor, props and walls. Velocities
// are derived after the solve, with inelastic, frictional contacts and a speed cap, so solver
// corrections never turn into energy.
// For the first moments a decaying "muscle" holds the death-time pose, so a body falls as one
// piece before going limp. Bones are then oriented from the particles every frame until the
// body comes to rest, after which it sleeps at zero cost.
import * as THREE from 'three';

const G = -9.81;
const STEP = 1 / 90;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

// particle: [name, source bone, local tip offset (bone space, rest units) or null, radius, mass]
const PARTS = [
  ['pelvis', 'hips', null, 0.11, 3], ['spine', 'spine', null, 0.11, 2.5], ['chest', 'chest', null, 0.12, 3], ['neck', 'neck', null, 0.06, 1],
  ['head', 'head', null, 0.07, 1], ['skull', 'head', [0, 0.1, 0.03], 0.1, 1.5],
  ['shL', 'uarmL', null, 0.06, 1], ['elL', 'farmL', null, 0.045, 0.8], ['wrL', 'handL', null, 0.035, 0.5], ['tipL', 'handL', 'hand', 0.03, 0.3],
  ['shR', 'uarmR', null, 0.06, 1], ['elR', 'farmR', null, 0.045, 0.8], ['wrR', 'handR', null, 0.035, 0.5], ['tipR', 'handR', 'hand', 0.03, 0.3],
  ['hipL', 'thighL', null, 0.08, 2], ['knL', 'shinL', null, 0.06, 1.2], ['anL', 'footL', null, 0.045, 0.6], ['toL', 'footL', [0, -0.05, 0.14], 0.035, 0.3],
  ['hipR', 'thighR', null, 0.08, 2], ['knR', 'shinR', null, 0.06, 1.2], ['anR', 'footR', null, 0.045, 0.6], ['toR', 'footR', [0, -0.05, 0.14], 0.035, 0.3],
];
const PI = Object.fromEntries(PARTS.map((p, i) => [p[0], i]));
// [a, b, stiffness]
const LINKS = [
  ['pelvis', 'spine', 1], ['spine', 'chest', 1], ['chest', 'neck', 1], ['neck', 'head', 1], ['head', 'skull', 1], ['neck', 'skull', 1],
  ['chest', 'shL', 1], ['chest', 'shR', 1], ['shL', 'shR', 1], ['neck', 'shL', 1], ['neck', 'shR', 1], ['spine', 'shL', 0.8], ['spine', 'shR', 0.8],
  ['pelvis', 'hipL', 1], ['pelvis', 'hipR', 1], ['hipL', 'hipR', 1], ['spine', 'hipL', 1], ['spine', 'hipR', 1],
  ['hipL', 'shL', 0.12], ['hipR', 'shR', 0.12], ['hipL', 'shR', 0.08], ['hipR', 'shL', 0.08], ['pelvis', 'chest', 0.25],
  ['skull', 'shL', 0.06], ['skull', 'shR', 0.06], ['skull', 'chest', 0.08],
  ['shL', 'elL', 1], ['elL', 'wrL', 1], ['wrL', 'tipL', 1], ['elL', 'tipL', 0.25],
  ['shR', 'elR', 1], ['elR', 'wrR', 1], ['wrR', 'tipR', 1], ['elR', 'tipR', 0.25],
  ['hipL', 'knL', 1], ['knL', 'anL', 1], ['anL', 'toL', 1], ['knL', 'toL', 0.9],
  ['hipR', 'knR', 1], ['knR', 'anR', 1], ['anR', 'toR', 1], ['knR', 'toR', 0.9],
];
// muscle tone: long-range pairs that hold the death pose while it decays
// (no hip-ankle pair: the legs must buckle at once, or the body topples over like a plank)
const TONE = [['shL', 'wrL'], ['shR', 'wrR'], ['pelvis', 'skull'], ['pelvis', 'elL'], ['pelvis', 'elR'], ['chest', 'skull']];

export class Ragdoll {
  /** zombie: the dying Zombie; impulse: { dir: Vector3, zone, explosive, strength } */
  constructor(zombie, impulse) {
    this.z = zombie;
    const mesh = zombie.mesh;
    mesh.updateMatrixWorld(true);
    this.M = mesh.matrixWorld.clone(); this.Mi = this.M.clone().invert();
    this.scale = zombie.scale;
    const B = zombie.b;
    const n = PARTS.length;
    this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.v = new Float32Array(n * 3);
    this.contact = new Uint8Array(n);
    this.r = new Float32Array(n); this.w = new Float32Array(n);
    // rest (mesh-local) positions of every particle, for the bone frames
    this.rest = [];
    for (let i = 0; i < n; i++) {
      const [name, bone, tip, rad, mass] = PARTS[i];
      const b = B[bone];
      if (tip === 'hand') { // along the hand, in the A-pose arm direction
        const fa = B['farm' + bone.slice(-1)].userData.rest, h = b.userData.rest;
        _a.subVectors(h, fa).normalize().multiplyScalar(0.11);
      } else if (tip) _a.set(tip[0], tip[1], tip[2]); else _a.set(0, 0, 0);
      const rp = b.userData.rest.clone().add(_a);
      this.rest.push(rp);
      // current world position: bone world matrix applied to the bone-local tip offset
      b.updateWorldMatrix(true, false);
      _b.copy(_a).applyMatrix4(_m.copy(b.matrixWorld));
      if (!tip) b.getWorldPosition(_b);
      this.p[i * 3] = _b.x; this.p[i * 3 + 1] = _b.y; this.p[i * 3 + 2] = _b.z;
      this.r[i] = rad * this.scale; this.w[i] = 1 / mass;
    }
    // headless / armless: those particles barely matter but keep them light
    this.links = LINKS.map(([a, b, k]) => [PI[a], PI[b], this._dist(PI[a], PI[b]), k]);
    this.tone = TONE.map(([a, b]) => [PI[a], PI[b], this._dist(PI[a], PI[b])]);
    // initial velocity: body motion + hit impulse + knees buckling
    const dir = impulse.dir.clone().setY(0); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();
    const s = impulse.strength ?? 1;
    const vl = Math.hypot(zombie.vel.x, zombie.vel.z), vk = vl > 1.4 ? 1.4 / vl : 1;
    const vx = zombie.vel.x * vk, vz = zombie.vel.z * vk;
    const kick = impulse.explosive ? 5.5 : Math.min(1.6, 0.9 * s / Math.sqrt(zombie.def.mass));
    const at = impulse.zone === 'head' ? ['skull', 'head', 'neck'] : impulse.zone === 'legs' ? ['knL', 'knR', 'anL', 'anR'] : ['chest', 'spine', 'shL', 'shR'];
        for (let i = 0; i < n; i++) {
      let ix = vx, iy = 0, iz = vz;
      if (at.includes(PARTS[i][0])) { ix += dir.x * kick * 1.5; iz += dir.z * kick * 1.5; }
      else { ix += dir.x * kick * 0.35; iz += dir.z * kick * 0.35; }
      if (impulse.explosive) iy += 3.2 + Math.random() * 1.5;
      if (impulse.zone === 'legs' && (PARTS[i][0].startsWith('kn') || PARTS[i][0].startsWith('an'))) { ix += dir.x * 1.5; iz += dir.z * 1.5; }
      // legs give way: knees pitch forward (bending them), hips drop
      if (PARTS[i][0].startsWith('kn')) { ix += this._fwd(zombie).x * 0.9; iz += this._fwd(zombie).z * 0.9; iy -= 0.4; }
      if (PARTS[i][0] === 'pelvis' || PARTS[i][0].startsWith('hip')) iy -= 0.8;
      ix += (Math.random() - 0.5) * 0.3; iz += (Math.random() - 0.5) * 0.3;
      this.v[i * 3] = ix; this.v[i * 3 + 1] = iy; this.v[i * 3 + 2] = iz;
      this.o[i * 3] = this.p[i * 3]; this.o[i * 3 + 1] = this.p[i * 3 + 1]; this.o[i * 3 + 2] = this.p[i * 3 + 2];
    }
    this.vmax = impulse.explosive ? 12 : 7;
    this._fx = new THREE.Vector3();
    // which side of the hip-ankle line the knees sit on in the rest pose, via the same hinge test
    this.kneeSign = 1; this.kneeSign = this._kneeSide();
    this.t = 0; this.acc = 0; this.still = 0; this.asleep = false;
    this.toneT = impulse.explosive ? 0.08 : 0.35 + Math.random() * 0.3;
  }

  /** +1 or -1: the sign that makes the rest pose's knee bend count as allowed */
  _kneeSide() {
    const R = this.rest, h = R[PI.hipL], k = R[PI.knL], a = R[PI.anL];
    const u = a.clone().sub(h).normalize(), ax = R[PI.hipL].clone().sub(R[PI.hipR]).normalize();
    const d = new THREE.Vector3().crossVectors(u, ax);
    const e = k.clone().sub(h.clone().add(a).multiplyScalar(0.5)).dot(d);
    if (Math.abs(e) > 1e-4) return Math.sign(e);
    // straight rest legs: the knee points forward (+z in mesh space), so allow that side
    return Math.sign(new THREE.Vector3(0, 0, 1).dot(d)) || 1;
  }

  _fwd(z) { return _c.set(Math.sin(z.yaw), 0, Math.cos(z.yaw)); }
  _dist(a, b) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }

  _solve(a, b, L, k) {
    const p = this.p, wa = this.w[a], wb = this.w[b], ws = wa + wb;
    if (ws <= 0) return;
    const dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1], dz = p[b * 3 + 2] - p[a * 3 + 2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    const f = (d - L) / d * k / ws;
    p[a * 3] += dx * f * wa; p[a * 3 + 1] += dy * f * wa; p[a * 3 + 2] += dz * f * wa;
    p[b * 3] -= dx * f * wb; p[b * 3 + 1] -= dy * f * wb; p[b * 3 + 2] -= dz * f * wb;
  }

  /**
   * hinge limit for a knee: joint j must not sit behind the line a-c (hyperextension). The bend
   * direction is the axis crossed with the limb line; a violation is removed as a mass-weighted
   * three-point correction (momentum-preserving, so it never launches the limb), capped per pass.
   */
  _hinge(a, j, c, axis, sign) {
    const p = this.p, w = this.w;
    _a.set(p[c * 3] - p[a * 3], p[c * 3 + 1] - p[a * 3 + 1], p[c * 3 + 2] - p[a * 3 + 2]);
    const ul = _a.length(); if (ul < 1e-4) return;
    _a.multiplyScalar(1 / ul);
    _c.crossVectors(_a, axis); const dl = _c.length(); if (dl < 0.2) return; // limb along the axis: undefined
    _c.multiplyScalar(sign / dl);
    // offset of the joint from the a-c line along the allowed bend direction
    _b.set(p[j * 3] - (p[a * 3] + p[c * 3]) * 0.5, p[j * 3 + 1] - (p[a * 3 + 1] + p[c * 3 + 1]) * 0.5, p[j * 3 + 2] - (p[a * 3 + 2] + p[c * 3 + 2]) * 0.5);
    const e = _b.dot(_c), min = ul * 0.04; // keep a slight natural flex
    if (e >= min) return;
    const C = Math.min(e - min, 0) , W = w[j] + 0.25 * (w[a] + w[c]);
    let lam = -C / W * 0.5;
    const lim = 0.02 / Math.max(w[j], 1e-6); if (lam > lim) lam = lim;
    const dj = lam * w[j], da = -0.5 * lam * w[a], dc = -0.5 * lam * w[c];
    p[j * 3] += _c.x * dj; p[j * 3 + 1] += _c.y * dj; p[j * 3 + 2] += _c.z * dj;
    p[a * 3] += _c.x * da; p[a * 3 + 1] += _c.y * da; p[a * 3 + 2] += _c.z * da;
    p[c * 3] += _c.x * dc; p[c * 3 + 1] += _c.y * dc; p[c * 3 + 2] += _c.z * dc;
  }

  /** project particles out of walls, props and the floor (positions only; velocity is fixed up after the solve) */
  _collide(level) {
    const p = this.p, n = PARTS.length, c = this.contact;
    const v = _d;
    for (let i = 0; i < n; i++) {
      const r = this.r[i];
      v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      const x0 = v.x, z0 = v.z;
      // walls / solid props: anything whose top is within reach counts as ground, not a wall
      level.collide(v, r, r * 2, r + 0.12);
      // never teleport: a deep overlap resolves over several iterations
      const px = v.x - x0, pz = v.z - z0, pl = Math.hypot(px, pz);
      if (pl > 0.04) { v.x = x0 + px / pl * 0.04; v.z = z0 + pz / pl * 0.04; }
      if (pl > 1e-6) c[i] |= 2;
      // floor or prop top under the particle
      const g = level.groundAt(v.x, v.z, r, v.y - r, 2 * r + 0.12);
      if (v.y < g + r + 0.002) { if (v.y < g + r) v.y = g + r; c[i] |= 1; }
      p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
    }
  }

  step(dt, level) {
    if (this.asleep) return false;
    this.acc += Math.min(dt, 0.1);
    let moved = 0, stepped = false;
    const p = this.p, o = this.o, V = this.v, c = this.contact, n = PARTS.length, W = level.water;
    while (this.acc >= STEP) {
      this.acc -= STEP; this.t += STEP; stepped = true;
      // air drag early, heavier damping as it settles (stops jitter and lets it sleep)
      const damp = this.t < 1.2 ? 0.995 : this.t < 2.5 ? 0.975 : 0.92;
      // predict
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        o[k] = p[k]; o[k + 1] = p[k + 1]; o[k + 2] = p[k + 2];
        V[k] *= damp; V[k + 1] = V[k + 1] * damp + G * STEP; V[k + 2] *= damp;
        if (W && p[k + 1] < W.y && W.over(p[k], p[k + 1], p[k + 2]) > 0) {      // water: the trunk floats low, limbs hang, everything moves through syrup
          const sub = Math.min(1, (W.y - p[k + 1]) / 0.16), trunk = i < 5 ? 1.16 : 0.97, q = 1 - 0.09 * sub;
          if (V[k + 1] < -1.4 && !this.splashed) { this.splashed = true; W.drop(p[k], p[k + 2], 5); }
          V[k] *= q; V[k + 1] = V[k + 1] * q - G * STEP * sub * trunk; V[k + 2] *= q;
        }
        p[k] += V[k] * STEP; p[k + 1] += V[k + 1] * STEP; p[k + 2] += V[k + 2] * STEP;
        c[i] = 0;
      }
      // project: bones, muscle tone, joint limits, contacts
      const tone = Math.max(0, 1 - this.t / this.toneT) * 0.35;
      for (let it = 0; it < 8; it++) {
        for (const [a, b, L, k] of this.links) this._solve(a, b, L, k);
        if (tone > 0) for (const [a, b, L] of this.tone) this._solve(a, b, L, tone);
        // knees only bend the anatomical way (axis across the hips); elbows are left to their
        // links, since the forearm roll that defines their axis is not tracked
        const fx = this._frame();
        this._hinge(PI.hipL, PI.knL, PI.anL, fx, this.kneeSign); this._hinge(PI.hipR, PI.knR, PI.anR, fx, this.kneeSign);
        this._collide(level);
      }
      // velocities from the corrected motion; contacts are inelastic with friction, and no
      // solver correction may turn into more speed than the body could plausibly have
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        let vx = (p[k] - o[k]) / STEP, vy = (p[k + 1] - o[k + 1]) / STEP, vz = (p[k + 2] - o[k + 2]) / STEP;
        if (c[i] & 1) { if (vy > 0) vy *= 0.3; else vy = 0; vx *= 0.6; vz *= 0.6; }
        if (c[i] & 2) { vx *= 0.7; vz *= 0.7; }
        const sp = Math.sqrt(vx * vx + vy * vy + vz * vz), cap = this.vmax;
        if (sp > cap) { const s = cap / sp; vx *= s; vy *= s; vz *= s; }
        V[k] = vx; V[k + 1] = vy; V[k + 2] = vz;
        moved += (vx * vx + vy * vy + vz * vz) * STEP * STEP;
      }
      // the cap relaxes once the opening impulse is spent
      this.vmax = Math.max(4, this.vmax - STEP * 6);
    }
    if (!stepped) return false;
    // sleep once it has been still for a while
    if (moved < 4e-6 * n && this.t > 0.8) this.still += dt; else this.still = 0;
    if (this.still > 0.4 || this.t > 5) this.asleep = true;
    return true;
  }

  _frame() {
    const p = this.p, P = (k) => _b.set(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]);
    return this._fx.copy(P(PI.hipL)).sub(P(PI.hipR)).normalize();
  }

  // -------------------------------------------------------------- bones
  _local(i, out) { return out.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]).applyMatrix4(this.Mi); }

  /** rotation taking the rest frame (xr, yr) to the current frame (xc, yc) */
  _frameQ(xr, yr, xc, yc, out) {
    const F = (x, y) => { const Y = y.clone().normalize(); const Z = new THREE.Vector3().crossVectors(x, Y).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Matrix4().makeBasis(X, Y, Z); };
    const Fr = F(xr, yr), Fc = F(xc, yc);
    _m.copy(Fc).multiply(Fr.transpose());
    return out.setFromRotationMatrix(_m);
  }

  apply() {
    const z = this.z, B = z.b, R = this.rest;
    const L = (name) => this._local(PI[name], new THREE.Vector3());
    const pel = L('pelvis'), spi = L('spine'), che = L('chest'), nek = L('neck'), hed = L('head'), sku = L('skull');
    const shL = L('shL'), shR = L('shR'), hipL = L('hipL'), hipR = L('hipR');
    const rr = (name) => R[PI[name]];
    const xHip = hipL.clone().sub(hipR), xSh = shL.clone().sub(shR);
    const xHipR = rr('hipL').clone().sub(rr('hipR')), xShR = rr('shL').clone().sub(rr('shR'));
    // world (mesh-local) rotations of the torso chain
    const qH = this._frameQ(xHipR, rr('spine').clone().sub(rr('pelvis')), xHip, spi.clone().sub(pel), new THREE.Quaternion());
    const qS = this._frameQ(xHipR.clone().add(xShR), rr('chest').clone().sub(rr('spine')), xHip.clone().add(xSh), che.clone().sub(spi), new THREE.Quaternion());
    const qC = this._frameQ(xShR, rr('neck').clone().sub(rr('chest')), xSh, nek.clone().sub(che), new THREE.Quaternion());
    const qN = this._frameQ(xShR, rr('head').clone().sub(rr('neck')), xSh, hed.clone().sub(nek), new THREE.Quaternion());
    const qD = this._frameQ(xShR, rr('skull').clone().sub(rr('head')), xSh, sku.clone().sub(hed), new THREE.Quaternion());
    const set = (bone, qWorld, qParent) => { B[bone].quaternion.copy(qParent).invert().multiply(qWorld); };
    const I = new THREE.Quaternion();
    B.hips.position.copy(pel);
    set('hips', qH, I); set('spine', qS, qH); set('chest', qC, qS); set('neck', qN, qC); set('head', qD, qN);
    // limbs: minimal rotation from the parent's carried rest direction to the current direction
    const limb = (bone, from, to, qParent, restFrom, restTo) => {
      const d0 = restTo.clone().sub(restFrom).applyQuaternion(qParent).normalize();
      const d = to.clone().sub(from).normalize();
      const qW = _q.setFromUnitVectors(d0, d).multiply(qParent).clone();
      B[bone].quaternion.copy(qParent).invert().multiply(qW);
      return qW;
    };
    for (const s of ['L', 'R']) {
      B['clav' + s].quaternion.identity();
      const sh = s === 'L' ? shL : shR, el = L('el' + s), wr = L('wr' + s), tip = L('tip' + s);
      const qU = limb('uarm' + s, sh, el, qC, rr('sh' + s), rr('el' + s));
      const qF = limb('farm' + s, el, wr, qU, rr('el' + s), rr('wr' + s));
      limb('hand' + s, wr, tip, qF, rr('wr' + s), rr('tip' + s));
      const hip = s === 'L' ? hipL : hipR, kn = L('kn' + s), an = L('an' + s), to = L('to' + s);
      const qT = limb('thigh' + s, hip, kn, qH, rr('hip' + s), rr('kn' + s));
      const qSh = limb('shin' + s, kn, an, qT, rr('kn' + s), rr('an' + s));
      limb('foot' + s, an, to, qSh, rr('an' + s), rr('to' + s));
    }
    B.jaw.rotation.set(0.35 * (this.z.assets.variant.jaw || 1), 0, 0);
  }
}
