// A training dummy: canvas over foam on a steel foot, with the scoring zones painted on. To the guns it is a target like an
// infected (same hit zones, same damage), but it never dies, keeps its bullet holes, and rocks on its spring when hit.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y), HOLES = 160;
const _m = new THREE.Matrix4(), _i = new THREE.Matrix4(), _q = new THREE.Quaternion(), _z = V(0, 0, 1);

export class Dummy {
  constructor(M, x, z, yaw) {
    this.dummy = true; this.pos = V(x, 0, z); this.yaw = yaw; this.scale = 1; this.lie = 0; this.radius = 0.32; this.mass = 50;
    this.dead = false; this.decor = false; this.alive = true; this.active = true; this.state = 'dummy'; this.type = 'dummy'; this.vel = V(0, 0, 0); this.stagger = 0;
    this.def = { mass: 50, boss: false, armor: 0, score: 0, cash: 0 }; this.assets = { variant: { girth: 1 } };
    this.maxHp = this.hp = 1e9; this.tx = this.tz = this.vx = this.vz = 0; this.onDamage = null;
    const root = this.group = new THREE.Group(), body = this.body = new THREE.Group(); root.position.copy(this.pos); root.rotation.y = yaw; root.add(body);
    const mesh = (g, m, x = 0, y = 0, z = 0, on = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; on.add(o); return o; };
    const lathe = (p, m, x, y, sx = 1, sz = 0.68) => { const g = new THREE.LatheGeometry(p.map(([r, h]) => V2(Math.max(r, 1e-4), h)), 28); g.scale(sx, 1, sz); return mesh(g, m, x, y); };
    const canvas = new THREE.MeshStandardMaterial({ color: 0x8b7a5a, roughness: 0.95 }), dark = new THREE.MeshStandardMaterial({ color: 0x2b2a27, roughness: 0.9 }), red = new THREE.MeshStandardMaterial({ color: 0x8c2219, roughness: 0.85 }), white = new THREE.MeshStandardMaterial({ color: 0xc9c5b8, roughness: 0.9 });
    for (const m of [canvas, dark, red, white]) { const base = M.burlap; m.normalMap = base.normalMap; m.normalScale = V2(0.5, 0.5); m.map = null; }
    // foot, post and spring
    mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.05, 32), M.darkSteel, 0, 0.025, 0, root); mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 40).rotateX(Math.PI / 2), M.painted.yellow, 0, 0.055, 0, root);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.86, 16), M.steel, 0, 0.47, -0.03, root);
    for (let i = 0; i < 7; i++) mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20).rotateX(Math.PI / 2 + 0.12), M.darkSteel, 0, 0.09 + i * 0.022, -0.03, root);
    // legs, hips, trunk, neck, head, arms: a person's measures, so aim points are the same as on a walker
    for (const s of [-1, 1]) {
      lathe([[0, 0], [0.05, 0.005], [0.052, 0.05], [0.062, 0.3], [0.058, 0.4], [0.075, 0.6], [0.088, 0.78], [0.07, 0.85], [0, 0.87]], canvas, s * 0.1, 0.1, 1, 1);
      mesh(new THREE.TorusGeometry(0.066, 0.006, 6, 24).rotateX(Math.PI / 2), dark, s * 0.1, 0.52);
      const arm = lathe([[0, 0], [0.036, 0.01], [0.042, 0.1], [0.046, 0.3], [0.056, 0.5], [0.05, 0.57], [0, 0.6]], canvas, s * 0.235, 0.86, 1, 1); arm.rotation.z = s * 0.1;
    }
    lathe([[0, 0], [0.15, 0.01], [0.175, 0.07], [0.165, 0.16], [0.155, 0.24], [0.185, 0.42], [0.205, 0.52], [0.195, 0.6], [0.12, 0.665], [0.062, 0.69], [0.056, 0.76]], canvas, 0, 0.86);
    lathe([[0.001, 0], [0.05, 0.004], [0.078, 0.05], [0.094, 0.12], [0.096, 0.17], [0.08, 0.225], [0.045, 0.255], [0, 0.262]], canvas, 0, 1.56, 0.92, 1.05);
    mesh(new THREE.BoxGeometry(0.02, 0.62, 0.008), dark, 0, 1.2, -0.134); mesh(new THREE.TorusGeometry(0.172, 0.009, 6, 36).rotateX(Math.PI / 2).scale(1, 1, 0.68), dark, 0, 0.945);
    // scoring rings, wrapped onto the chest and the face
    const ring = (r0, r1, mat, cy, rx, rz, cz) => {
      const g = new THREE.RingGeometry(r0, r1, 40, 3), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + cz); } g.computeVertexNormals(); mesh(g, mat, 0, cy).castShadow = false;
    };
    ring(0.085, 0.1, white, 1.32, 0.198, 0.137, 0.004); ring(0.045, 0.06, white, 1.32, 0.198, 0.137, 0.005); ring(0.001, 0.02, red, 1.32, 0.198, 0.137, 0.006); ring(0.028, 0.038, red, 1.7, 0.089, 0.102, 0.004); ring(0.001, 0.009, red, 1.7, 0.089, 0.102, 0.005);
    // bullet holes ride along with the body
    this.holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0085, 10), new THREE.MeshStandardMaterial({ color: 0x0c0a08, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), HOLES);
    this.holes.frustumCulled = false; body.add(this.holes); this.clear();
    // hit zones, in the body's own space
    this.local = [['head', 'head', V(0, 1.63, 0), V(0, 1.75, 0), 0.092], ['torso', 'chest', V(0, 1.1, 0), V(0, 1.4, 0), 0.15], ['torso', 'hips', V(0, 0.93, 0), V(0, 1.08, 0), 0.14],
      ...[-1, 1].flatMap((s) => [['arms', 'uarm', V(s * 0.205, 1.4, 0), V(s * 0.262, 0.9, 0), 0.05], ['legs', 'thigh', V(s * 0.1, 0.9, 0), V(s * 0.1, 0.5, 0), 0.078], ['legs', 'shin', V(s * 0.1, 0.5, 0), V(s * 0.1, 0.15, 0), 0.06]])];
    this.hb = this.local.map(([zone, , , , r]) => ({ a: V(0, 0, 0), b: V(0, 0, 0), r, zone, bone: null })); this.place();
  }
  place() { this.group.updateMatrixWorld(true); this.local.forEach(([, , a, b], i) => { this.hb[i].a.copy(a).applyMatrix4(this.body.matrixWorld); this.hb[i].b.copy(b).applyMatrix4(this.body.matrixWorld); }); }
  hitboxes() { return this.hb; }
  clear() { this.n = 0; for (let i = 0; i < HOLES; i++) this.holes.setMatrixAt(i, _m.makeScale(0, 0, 0)); this.holes.instanceMatrix.needsUpdate = true; }

  damage(amount, zone, point, dir, opts = {}) {
    if (point && !opts.explosive) {   // a hole where it went in, lying on the surface: the way back to the middle of that limb is its normal
      const p = point.clone().applyMatrix4(_i.copy(this.body.matrixWorld).invert()), nr = V(p.x, 0, p.z * 1.6); if (zone === 'arms' || zone === 'legs') nr.x -= Math.sign(p.x) * (zone === 'legs' ? 0.1 : 0.235);
      if (nr.lengthSq() < 1e-6) nr.set(0, 0, 1); nr.normalize(); p.addScaledVector(nr, 0.003);
      this.holes.setMatrixAt(this.n++ % HOLES, _m.compose(p, _q.setFromUnitVectors(_z, nr), V(1, 1, 1))); this.holes.instanceMatrix.needsUpdate = true;
    }
    const k = Math.min(1.5, amount / 90) * (zone === 'head' ? 1.4 : zone === 'legs' ? 0.4 : 1), c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    this.vx += (dir.x * s + dir.z * c) * 2.2 * k; this.vz += -(dir.x * c - dir.z * s) * 2.2 * k;
    this.onDamage?.(this, amount, zone, point || V(this.pos.x, 1.3, this.pos.z)); return { killed: false, zone };
  }
  update(dt) {
    this.vel.set(0, 0, 0); this.stagger = 0; if (Math.abs(this.tx) + Math.abs(this.tz) + Math.abs(this.vx) + Math.abs(this.vz) < 1e-4) return;
    for (let i = 0; i < 2; i++) { const h = dt / 2; this.vx += (-this.tx * 130 - this.vx * 4.5) * h; this.vz += (-this.tz * 130 - this.vz * 4.5) * h; this.tx += this.vx * h; this.tz += this.vz * h; }
    this.tx = Math.max(-0.5, Math.min(0.5, this.tx)); this.tz = Math.max(-0.5, Math.min(0.5, this.tz)); this.body.rotation.set(this.tx, 0, this.tz); this.place();
  }
}
