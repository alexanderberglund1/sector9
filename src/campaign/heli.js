// Dustoff Two, the medevac helicopter that comes for you on St. Aldric's roof (model: tools/blender/heli.py).
// It flies in along a spline, flares, sets down on its skids and waits with the rotor turning; later it lifts
// off with you in the open door. Its searchlight is an ordinary lamp of the level's light pool.
import * as THREE from 'three';
import { modelFile } from '../weapons/modelfile.js';
import { patchMaterial } from '../render/materials.js';
import { ownMat } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PIVOT = { rotor: V(0, 3.95, 0), trotor: V(-0.34, 3.22, 8.45) };
// what keeps people out, measured off the model (tests/tmp/hullsize.mjs): nose, cockpit, cabin (open door on the left), its taper, tail boom, tailplane
const HULL = [[-0.85, 0.3, -4.75, 0.85, 2.7, -4.0], [-1.28, 0, -4.0, 1.28, 2.7, -1.15], [-1.0, 0.3, -1.15, 1.28, 2.7, 2.6], [-0.85, 0.9, 2.6, 0.85, 2.7, 3.6], [-0.42, 1.4, 3.6, 0.42, 2.6, 8.8], [-1.6, 1.5, 6, 1.6, 2.4, 7]];
const SEAT = V(-1.02, 0.72, 0.35), SEAT2 = V(-0.28, 0.73, 1.36);      // the player on the left door sill, the nurse on the bench behind
const ease = (t) => t * t * (3 - 2 * t), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const PAINT = {   // colour, metalness, roughness, relief
  olive: [0x34392b, 0.1, 0.6, 0.35], olive2: [0x24281e, 0.1, 0.7, 0.35], alu: [0x94979a, 0.9, 0.4, 0.2], black: [0x131314, 0, 0.8, 0.3], rubber: [0x101011, 0, 0.95, 0], white: [0xc4c2ba, 0, 0.6, 0.15], red: [0x9c2418, 0, 0.55, 0.15],
  grey: [0x55585a, 0.1, 0.7, 0.3], seat: [0x3f4236, 0, 0.95, 0], yellow: [0xb8872c, 0, 0.6, 0.15], skin: [0x93745f, 0, 0.6, 0], blade: [0x1b1b1d, 0.2, 0.6, 0.2],
};
const GLOW = { lampR: [7, 0.35, 0.12], lampG: [0.25, 5, 0.7], lampW: [9, 9, 8], dial: [0.25, 1.1, 0.5] };

function materials(texgen) {
  const pm = texgen.get('paintedMetal', 3), M = {};
  for (const [k, [color, metalness, roughness, ns]] of Object.entries(PAINT)) {
    const m = new THREE.MeshStandardMaterial({ color, metalness, roughness });
    if (ns) { m.normalMap = pm.normalMap; m.normalScale.set(ns, ns); }
    M[k] = ownMat(patchMaterial(m, { gi: true }));
  }
  M.glass = ownMat(patchMaterial(new THREE.MeshStandardMaterial({ color: 0x0b1210, metalness: 0.4, roughness: 0.06, transparent: true, opacity: 0.55, depthWrite: false }), { gi: true }));
  for (const [k, c] of Object.entries(GLOW)) M[k] = ownMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }));
  return M;
}

/** a spinning rotor seen as a smear: a faint disc with two brighter bands */
function blurDisc(r, inner) {
  const m = ownMat(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uK: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vP; uniform float uA, uK; void main(){ float r = length(vP) / ${r.toFixed(2)}; if (r > 1. || r < ${inner.toFixed(3)}) discard;
      float a = atan(vP.y, vP.x) - uA, band = pow(abs(cos(a)), 10.); float tip = smoothstep(.90, .93, r) * (1. - smoothstep(.97, 1., r));
      gl_FragColor = vec4(mix(vec3(.006, .0065, .007), vec3(.05, .036, .01), tip), uK * (.10 + .34 * band) * (1. - smoothstep(.985, 1., r))); }` }));
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 72), m); d.renderOrder = 6; return d;
}

export class Helicopter {
  /** land: [x, z] pad centre, y: roof height */
  constructor(game, land, y) {
    const g = this.g = game; this.land = V(land[0], y, land[1]); this.state = 'away'; this.t = 0; this.spin = 1; this.a = 0;
    const root = this.root = new THREE.Group(); root.name = 'helicopter'; root.visible = false; root.rotation.order = 'YXZ';
    const M = this.M = materials(g.world.texgen), file = modelFile('heli'), groups = { body: root, glass: root };
    for (const { part, mat, geo } of file || []) {
      let p = groups[part];
      if (!p) { p = groups[part] = new THREE.Group(); p.position.copy(PIVOT[part]); root.add(p); }
      const q = geo.clone(); if (PIVOT[part]) q.translate(-PIVOT[part].x, -PIVOT[part].y, -PIVOT[part].z);
      q.deleteAttribute('aWear');
      const m = new THREE.Mesh(q, M[mat] || M.olive); m.castShadow = !!PAINT[mat] && part === 'body'; m.receiveShadow = !!PAINT[mat]; if (mat === 'glass') m.renderOrder = 5;
      p.add(m);
    }
    this.rotor = groups.rotor || new THREE.Group(); this.trotor = groups.trotor || new THREE.Group();
    this.disc = blurDisc(7.32, 0.09); this.disc.position.copy(PIVOT.rotor); this.disc.rotation.x = -Math.PI / 2; root.add(this.disc);
    this.tdisc = blurDisc(1.28, 0.05); this.tdisc.position.set(-0.4, 3.22, 8.45); this.tdisc.rotation.y = Math.PI / 2; root.add(this.tdisc);
    this.strobe = [root.children.find((m) => m.material === M.lampR)].filter(Boolean);
    // the searchlight: a lamp of the level's own pool, so it costs no shader of its own
    const L = g.world.lights;
    this.lamp = L.add('mast', this.land.clone().setY(y + 30), { dir: V(0, -1, 0), intensity: 0, range: 62, angle: 0.2, bake: false, volMul: 1.6 });
    this.lamp.off = true; this.aim = this.land.clone();
    this.pos = V(0, -500, 0); this.vel = V(0, 0, 0); this.yaw = 0; this.box = [];
    g.scene.add(root);
    // approach: (and away again: north, then a left turn round the hospital, which stays in the open left door)
    // out of the city from the south-east, a wide turn into the wind, a flare over the pad
    const P = this.land, at = (x, h, z) => V(P.x + x, P.y + h, P.z + z);
    this.inPath = new THREE.CatmullRomCurve3([at(135, 40, 95), at(92, 34, 84), at(50, 25, 60), at(18, 17, 33), at(3, 10.5, 14), at(0, 6, 4), at(0, 2.4, 0.4), at(0, 0, 0)], false, 'centripetal');
    this.outPath = new THREE.CatmullRomCurve3([at(0, 0, 0), at(0, 3.5, 0), at(1.5, 9, -7), at(3, 16, -26), at(-6, 21, -48), at(-32, 24, -62), at(-64, 26, -54), at(-88, 28, -26), at(-98, 30, 14)], false, 'centripetal');
  }

  /** instant: already standing on the pad (a checkpoint after the landing) */
  arrive(dur = 38, instant = false) {
    if (this.state !== 'away') return;
    this.root.visible = true; this.state = 'in'; this.dur = dur; this.t = instant ? dur : 0; this.lamp.off = false; this._sound(true);
    this.pos.copy(this.inPath.getPoint(0));
  }
  get landed() { return this.state === 'pad'; }
  depart(dur = 24) { if (this.state !== 'pad') return; this.state = 'out'; this.t = 0; this.dur = dur; this._solid(false); }

  _sound(on) {
    const A = this.g.audio;
    if (on && !this.voice) { this.voice = A.play('heli', this.pos, { loop: true, vol: 0.0, ref: 16, rolloff: 1.0, occlude: false, rateVar: 0, verb: 0.35 }); if (this.voice) { this.voice.ambient = true; if (this.voice.lp) this.voice.lp.frequency.value = 1500; } }
    if (!on && this.voice) { const v = this.voice; this.voice = null; v.gain.gain.setTargetAtTime(0, A.ctx.currentTime, 0.4); setTimeout(() => { try { v.src.stop(); } catch { /* */ } }, 2500); }
  }

  /** the hull keeps people out while it stands on the pad (the door sides stay open) */
  _solid(on) {
    const L = this.g.level, P = this.land;
    const seal = (v) => { const f = L.floorAt(P.x, P.y + 0.1, P.z), c = (x) => Math.floor(x); L.setSealed(c(P.x - 1.2), c(P.z - 4.9), c(P.x + 1.2), c(P.z + 2.6), v, f); L.setSealed(c(P.x - 0.42), c(P.z + 2.6), c(P.x + 0.42), c(P.z + 8.6), v, f); };   // and everybody's way leads round it
    if (!on) { if (this.box.length) seal(false); for (const b of this.box) L.removeBox(b); this.box = []; return; }
    if (this.box.length) return; seal(true);
    for (const [x0, y0, z0, x1, y1, z1] of HULL) this.box.push(L.addBox(V(P.x + x0, P.y + y0, P.z + z0), V(P.x + x1, P.y + y1, P.z + z1), { kind: 'metal', nav: false }));
  }

  /** world position of a point given in the helicopter's own space */
  toWorld(p, out) { return out.copy(p).applyEuler(this.root.rotation).add(this.root.position); }
  seat(out) { return this.toWorld(SEAT, out); }
  seat2(out) { return this.toWorld(SEAT2, out); }

  update(dt, time) {
    if (this.state === 'away') return;
    const g = this.g, r = this.root, P = this.pos, prev = this._pv || (this._pv = P.clone());
    prev.copy(P); this.t += dt;
    let near = 1;
    if (this.state === 'in') {
      const u = clamp(this.t / this.dur, 0, 1), e = 1 - Math.pow(1 - u, 2.1); this.inPath.getPointAt(Math.min(1, e), P);
      if (u >= 1) { this.state = 'pad'; P.copy(this.land); this.t = 0; this._solid(true); this.touch = 0.35; g.audio.play('imp_metal', this.land, { vol: 1, ref: 6, rate: 0.5 }); g.player.shake = Math.max(g.player.shake, 0.25); }
    } else if (this.state === 'out') { const u = clamp(this.t / this.dur, 0, 1); this.outPath.getPointAt(Math.min(1, u * u * (1.6 - 0.6 * u)), P); }
    // attitude: it leans into its acceleration, banks into turns, and never holds quite still
    const vx = (P.x - prev.x) / Math.max(dt, 1e-3), vz = (P.z - prev.z) / Math.max(dt, 1e-3), k = Math.min(1, dt * 1.6), ax = (vx - this.vel.x) * k / Math.max(dt, 1e-3), az = (vz - this.vel.z) * k / Math.max(dt, 1e-3);
    this.vel.x += (vx - this.vel.x) * k; this.vel.z += (vz - this.vel.z) * k;
    const sp = Math.hypot(this.vel.x, this.vel.z), h = P.y - this.land.y, air = clamp(h / 3, 0, 1);
    let want = this.state === 'out' ? (sp > 2.5 ? Math.atan2(-this.vel.x, -this.vel.z) : 0) : sp > 5 ? Math.atan2(-this.vel.x, -this.vel.z) : 0;
    if (this.state === 'pad') want = 0;
    let dy = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)); if (this.state === 'in' && this.t < 0.2) { this.yaw = want; dy = 0; }
    const turn = clamp(dy, -0.55, 0.55) * Math.min(1, dt * (this.state === 'out' ? 0.55 : 0.9)) * (this.state === 'pad' ? 0 : 1); this.yaw += turn; if (h < 0.02) this.yaw *= Math.max(0, 1 - dt * 6);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), fwdA = -(ax * s + az * c);
    const pitch = (clamp(-fwdA * 0.035 - sp * 0.0035, -0.3, 0.24) + Math.sin(time * 0.9) * 0.012) * air, roll = (clamp(turn / Math.max(dt, 1e-3) * 0.55, -0.4, 0.4) + Math.sin(time * 0.7 + 1) * 0.016) * air;
    this.pitch = (this.pitch || 0) + (pitch - (this.pitch || 0)) * Math.min(1, dt * 2.2); this.roll = (this.roll || 0) + (roll - (this.roll || 0)) * Math.min(1, dt * 2.2);
    this.touch = Math.max(0, (this.touch || 0) - dt);
    r.position.set(P.x + Math.sin(time * 1.3) * 0.05 * air, P.y + Math.sin(time * 1.1) * 0.06 * air - Math.sin(this.touch / 0.35 * Math.PI) * 0.05 + (Math.sin(time * 41) * 0.0022), P.z);
    r.rotation.set(this.pitch, this.yaw, this.roll); r.updateMatrixWorld();
    // rotors: the blades strobe against the frame rate, so most of what the eye gets is the smear
    this.a += dt * 33; this.rotor.rotation.y = this.a; this.trotor.rotation.x = this.a * 5.1;
    this.disc.material.uniforms.uA.value = this.a; this.disc.material.uniforms.uK.value = 1; this.tdisc.material.uniforms.uA.value = this.a * 5.1; this.tdisc.material.uniforms.uK.value = 1.2;
    this.M.lampR.color.setRGB(7, 0.35, 0.12).multiplyScalar((time * 1.1) % 1 < 0.09 ? 5 : 0.25);
    // searchlight: sweeps the roof on the way in, then holds the pad
    const ply = g.player.pos, D = P.distanceTo(ply), L = this.lamp, sweep = this.state === 'in' ? clamp(h / 14, 0, 1) : this.state === 'out' ? 1 : 0;
    this.aim.set(this.land.x + Math.sin(time * 0.8) * 9 * sweep, this.land.y, this.land.z + Math.cos(time * 0.63) * 8 * sweep - 1.5 * (1 - sweep));
    this.toWorld(_l.set(0.35, 0.4, -3.45), L.pos); L.dir.copy(this.aim).sub(L.pos); const reach = L.dir.length(); L.dir.normalize(); if (h < 5) { L.dir.lerp(_a.set(-s, -0.32, -c).normalize(), 1 - h / 5).normalize(); }
    L.intensity = clamp(reach * reach * 2.6, 260, 2600) * (this.state === 'out' ? 1 - clamp(this.t / 6, 0, 1) : 1); L.angle = h < 5 ? 0.42 : 0.2; L.zone = g.level.zoneAt(this.land.x, this.land.z, this.land.y); L._los = true; L._losT = time + 1;
    // downwash: dust and grit driven outwards along the roof
    near = clamp(1 - (h - 2) / 11, 0, 1) * (this.state === 'pad' ? 0.45 : 1); this.dust = (this.dust || 0) + dt * 70 * near;
    while (this.dust >= 1) {
      this.dust--; const a = Math.random() * 6.283, q = 2.2 + Math.random() * 5, ca = Math.cos(a), sa = Math.sin(a), v = 7 + Math.random() * 7;
      g.fx.lit.emit({ pos: V(this.land.x + ca * q, this.land.y + 0.12 + Math.random() * 0.2, this.land.z + sa * q), vel: V(ca * v, 0.35 + Math.random() * 0.9, sa * v), life: 0.7 + Math.random() * 0.9, size: 0.35, grow: 2.1, color: [0.16, 0.15, 0.135], alpha: 0.16, drag: 1.5, fade: 2 });
    }
    if (near > 0 && this.state !== 'out') g.player.shake = Math.max(g.player.shake, 0.055 * near * clamp(1 - (D - 6) / 14, 0, 1));
    if (this.voice) { g.audio.moveVoice(this.voice, P); const t = g.audio.ctx.currentTime; this.voice.gain.gain.setTargetAtTime(D < 4 ? 0.55 : 0.95, t, 0.3); this.voice.lp?.frequency.setTargetAtTime(clamp(9000 - D * 70, 900, 9000), t, 0.3); }
  }

  dispose() {
    this._sound(false); this._solid(false); this.root.removeFromParent();
    this.root.traverse((o) => o.geometry?.dispose()); for (const m of Object.values(this.M)) m.dispose(); this.disc.material.dispose(); this.tdisc.material.dispose();
    const L = this.g.world.lights, i = L.fixtures.indexOf(this.lamp); if (i >= 0) L.fixtures.splice(i, 1);
    if (this.lamp.slot) { this.lamp.slot.userData.fixture = null; this.lamp.slot.intensity = 0; }
  }
}
const _l = new THREE.Vector3(), _a = new THREE.Vector3();
