// The weather around a harbor that is not rain (map.storm): lightning behind the overcast, thunder that arrives later,
// swell breaking on the quay, and things that swing, float and flap in it.
import * as THREE from 'three';
import { SHARED } from '../render/materials.js';
import { swell } from './sea.js';

const rnd = (a, b) => a + Math.random() * (b - a), V = (x, y, z) => new THREE.Vector3(x, y, z);

/** hooks: { fx, audio } (Game). world: lights up sky, sea, haze and baked light together */
export class Storm {
  constructor(world, cfg = {}) {
    this.w = world; this.every = cfg.every || [16, 42]; this.next = rnd(6, 16); this.surfT = 1; this.k = 0; this.last = 0; this.hold = false;
    const S = world.sky.uniforms, p = world.pipeline.params;
    this.cols = [S.uZenith.value, S.uHorizon.value, S.uCloudLit.value, p.farCol].map((c) => [c, c.clone()]); this.moon0 = world.moon.intensity; this.amb = [p.ambFog, p.ambFog.clone()];
    // the bolt: a ribbon drawn on the sky, behind everything
    this.pos = new Float32Array(64 * 4 * 3); const idx = []; for (let i = 0; i < 64; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setIndex(idx); this.u = { uK: { value: 0 } };
    this.bolt = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }',
      fragmentShader: 'uniform float uK; varying float vY; void main(){ gl_FragColor = vec4(vec3(11.0, 12.5, 16.0) * uK * smoothstep(0.46, 0.20, vY), 1.0); }' }));
    this.bolt.frustumCulled = false; this.bolt.renderOrder = -999; this.bolt.visible = false; this.bolt.name = 'bolt'; world.scene.add(this.bolt);
  }
  /** far: 0.3 (close) .. 3 km. az: compass angle of the strike; seen: with a bolt */
  strike(far = rnd(0.35, 2.8), az = Math.random() * 6.283, seen = Math.random() < 0.6) {
    this.t = 0; this.amp = THREE.MathUtils.clamp(1.25 - far * 0.32, 0.3, 1.1); this.second = Math.random() < 0.7 ? rnd(0.15, 0.24) : 9; this.seen = seen; if (seen) this._draw(az, 1 / (0.7 + far * 0.45));
    const close = far < 0.9; this.audio?.play(close ? 'thunder' : 'thunderFar', null, { vol: close ? 0.85 : 0.62 - far * 0.11, delay: Math.min(6.5, far / 0.34), verb: 0.25, rateVar: 0.1 });
  }
  _draw(az, k) {
    let n = 0; const P = this.pos; P.fill(0);
    const run = (a, e, a1, e1, steps, w) => { const pts = [[a, e]]; for (let i = 1; i <= steps; i++) { const t = i / steps, j = i === steps ? 0 : 0.022 * k; pts.push([a + (a1 - a) * t + rnd(-j, j), e + (e1 - e) * t + rnd(-j, j) * 0.5]); }
      for (let i = 0; i < steps && n < 64; i++, n++) { const ww = w * (1 - 0.6 * i / steps); [[pts[i], -ww], [pts[i], ww], [pts[i + 1], -ww], [pts[i + 1], ww]].forEach(([[q, el], s], c) => P.set([Math.sin(q + s) * Math.cos(el), Math.sin(el), Math.cos(q + s) * Math.cos(el)], (n * 4 + c) * 3)); }
      return pts; };
    const trunk = run(az, 0.46, az + rnd(-0.12, 0.12), 0.015, 26, 0.0026 * k);
    for (let b = 0; b < 3; b++) { const s = trunk[4 + (Math.random() * 15 | 0)], d = Math.random() < 0.5 ? -1 : 1; run(s[0], s[1], s[0] + d * rnd(0.05, 0.14) * k, Math.max(0.03, s[1] - rnd(0.07, 0.16) * k), 10, 0.0012 * k); }
    this.bolt.geometry.attributes.position.needsUpdate = true;
  }
  update(dt, time, cam) {
    if (!this.hold && (this.next -= dt) <= 0) { this.next = rnd(...this.every); this.strike(); }
    if (this.t !== undefined) {   // at most two soft pulses, then an afterglow in the cloud
      const t = this.t += dt, p = (q) => (q < 0 ? 0 : Math.min(1, q / 0.03) * Math.exp(-q / 0.07)); this.k = this.amp * (p(t) + 0.75 * p(t - this.second) + 0.3 * Math.min(1, t / 0.05) * Math.exp(-t / 0.32));
      this.u.uK.value = this.seen ? Math.min(1, this.k * 1.6) : 0; this.bolt.visible = this.seen && this.k > 0.05;
      if (t > 1.6) { this.t = undefined; this.k = 0; this.bolt.visible = false; }
    }
    if (this.k !== this.last) {
      const k = this.last = this.k, out = this.w.rain ? this.w.rain.exposure(cam) : 1;
      for (const [c, c0] of this.cols) c.setRGB(c0.r * (1 + 2.1 * k), c0.g * (1 + 2.2 * k), c0.b * (1 + 2.5 * k)); this.amb[0].copy(this.amb[1]).multiplyScalar(1 + 2 * k);
      this.w.moon.intensity = this.moon0 * (1 + 5 * k); SHARED.giStrength.value = 1 + k * (0.12 + 1.2 * out);
    }
    const S = this.w.sea; if (S && (this.surfT -= dt) <= 0) {   // a swell runs into the wall somewhere near
      this.surfT = rnd(0.8, 2.6); const E = (this._E ||= S.edges()).filter((e) => { const d = Math.hypot(e.x - cam.x, e.z - cam.z); return d > 2.5 && d < 34; }); if (E.length) { const e = E[Math.random() * E.length | 0], k = rnd(0.5, 1.3), x = e.x + e.nx * 0.75, z = e.z + e.nz * 0.75; this.fx?.surf(x, S.y, z, e.nx, e.nz, k); this.audio?.play('surf', { x, y: S.y + 0.5, z }, { vol: 0.35 + 0.4 * k, ref: 4, occlude: false, rate: 1.15 - 0.25 * k }); }
    }
  }
}

/** something afloat: a group that rides the swell. o: y (how deep it lies), list (rocking), drift */
export class Afloat {
  constructor(group, x, z, o = {}) { Object.assign(this, { g: group, x, z, y: o.y ?? 0, sea: o.sea ?? -1.5, roll: o.roll ?? 1, yaw: o.yaw ?? 0, drift: o.drift ?? 0.25, seed: x * 1.7 + z }); group.rotation.order = 'YXZ'; }
  update(dt, time) {
    const g = this.g, t = time, s = this.seed, x = this.x + Math.sin(t * 0.11 + s) * this.drift, z = this.z + Math.sin(t * 0.09 + s * 1.3) * this.drift, h = swell(x, z, t), e = 0.45;
    g.position.set(x, this.sea + this.y + h, z); g.rotation.set((swell(x, z + e, t) - h) / e * this.roll, this.yaw + Math.sin(t * 0.07 + s) * 0.3, -(swell(x + e, z, t) - h) / e * this.roll);
    this.extra?.(dt, t);
  }
}

/** a tarpaulin lashed along its upper edge, slapping in the wind. frame f: +x along the edge, -y down, +z out */
export class Tarp {
  constructor(scene, f, w, h, mat, o = {}) {
    const nx = this.nx = 26, ny = this.ny = 14; this.w = w; this.h = h; this.seed = o.seed ?? w * 7 + h; this.lift = o.lift ?? 0.35; this.at = f.world(0, 0, 0);
    const g = this.geo = new THREE.PlaneGeometry(w, h, nx, ny); g.translate(0, -h / 2, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.3, uv.getY(i) * h / 1.3);
    const P = g.attributes.position; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) if (j === ny) P.setY(j * (nx + 1) + i, P.getY(j * (nx + 1) + i) + 0.12 * Math.abs(Math.sin(i * 2.3 + this.seed)));   // a frayed hem
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).fill(1), 3)); this.rest = P.array.slice(); const m = this.mesh = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.matrix.copy(f.m); m.castShadow = true; m.receiveShadow = true; m.name = 'tarp'; scene.add(m); g.computeBoundingSphere(); g.boundingSphere.radius += h * 0.6; this.update(0, 0);
  }
  update(dt, time) {
    if (this.mesh.visible === false) return; const P = this.geo.attributes.position, K = this.geo.attributes.color, R = this.rest, s = this.seed, gust = 0.55 + 0.3 * Math.sin(time * 0.7 + s) + 0.25 * Math.sin(time * 1.9 + s * 2);
    for (let i = 0; i < P.count; i++) {
      const x = R[i * 3], y = R[i * 3 + 1], d = -y / this.h, c = d * d * 0.7 + d * 0.3, q = x * 9.6 + Math.sin(d * 3 + s) * 0.9 + 0.5 * Math.sin(time * 1.3 + d * 4), v = 1 - Math.abs(Math.sin(q * 0.5)), fold = v * 0.17 * Math.min(1, d * 3 + 0.3) * (0.7 + 0.3 * Math.sin(x * 2.1 + s)); K.array.fill(0.42 + 0.58 * Math.min(1, v * 1.5), i * 3, i * 3 + 3);   // it hangs in folds from its eyelets
      P.array[i * 3 + 2] = 0.03 + fold + c * (this.lift * gust * this.h + 0.10 * Math.sin(x * 3.1 + d * 5.0 - time * 7.3 + s) + 0.06 * Math.sin(x * 7.3 - d * 8.0 + time * 11.0)) * (0.6 + 0.4 * gust); P.array[i * 3 + 1] = y * (1 - 0.35 * (this.lift * gust) ** 2 * d) - 0.07 * (1 - v) * (1 - d); P.array[i * 3] = x + c * 0.07 * Math.sin(time * 2.3 + d * 3 + s);
    }
    P.needsUpdate = K.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
