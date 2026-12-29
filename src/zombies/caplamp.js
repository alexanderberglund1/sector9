// The track worker's cap lamp: a lit lens and its glare on the head bone, and for the nearest few a real beam from
// the level's light pool. A round to the head breaks it; a dead worker's lamp stutters and goes out.
import * as THREE from 'three';

// lens centre and beam direction in the body's rest pose (tools/blender/kinds.py: HAT, HAT_R, LAMP)
const LENS = new THREE.Vector3(-0.0037, 1.8188, 0.1512), AIM = new THREE.Vector3(-0.0071, -0.05, 1).normalize();
const FWD = new THREE.Vector3(0, 0, 1), COLOR = [1.0, 0.86, 0.62], BEAMS = 2, REACH = 26;
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

let _shared = null;
function shared() {
  if (_shared) return _shared;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, a] of [[0, 1], [0.06, 0.62], [0.16, 0.24], [0.36, 0.07], [0.68, 0.015], [1, 0]]) gr.addColorStop(t, `rgba(255,255,255,${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (_shared = { glow: new THREE.CanvasTexture(cv), lens: new THREE.CircleGeometry(0.0235, 20) });
}

export class CapLamp {
  constructor(zombie) {
    const S = shared(), head = zombie.b.head, mir = zombie.assets.alt && zombie.assets.lods === zombie.assets.alt[1] ? -1 : 1;
    this.z = zombie; this.aim = AIM.clone(); this.aim.x *= mir;
    this.lens = new THREE.Mesh(S.lens, new THREE.MeshBasicMaterial());
    this.lens.position.set(LENS.x * mir, LENS.y, LENS.z).sub(head.userData.rest);
    this.lens.quaternion.setFromUnitVectors(FWD, this.aim);
    this.glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    this.glare.position.copy(this.lens.position).addScaledVector(this.aim, 0.03);
    head.add(this.lens, this.glare);
    this.reset();
  }

  reset() { this.broken = false; this.level = 1; this.sick = Math.random() < 0.3; this.t = 2 + Math.random() * 5; this.dip = 0; this.seed = Math.random() * 100; }

  /** true when this hit put the lamp out */
  smash() { if (this.broken) return false; this.broken = true; return true; }

  /** after the pose is set. eye: camera position */
  update(dt, eye) {
    const z = this.z;
    let want = this.broken || z.headless ? 0 : 1;
    if (z.dead) want *= z.deathT > 3.4 ? 0 : z.deathT < 0.5 ? 1 : Math.sin(z.deathT * 31 + this.seed) + Math.sin(z.deathT * 13) > z.deathT * 0.9 - 1.6 ? 0.75 : 0.05;
    else if (this.sick) {   // a loose battery contact
      this.t -= dt; if (this.t <= 0) { this.dip = 0.12 + Math.random() * 0.3; this.t = 1.5 + Math.random() * 6; }
      if (this.dip > 0) { this.dip -= dt; want *= Math.sin(this.dip * 90) > 0 ? 0.8 : 0.08; }
    }
    this.level += (want - this.level) * Math.min(1, dt * 40);
    const k = this.level < 0.01 ? 0 : this.level;
    this.lens.material.color.setRGB(0.02 + COLOR[0] * 16 * k, 0.02 + COLOR[1] * 16 * k, 0.018 + COLOR[2] * 16 * k);
    this.lens.matrixWorld.decompose(_p, _q, _s);
    this.pos = (this.pos || new THREE.Vector3()).copy(_p); this.dir = (this.dir || new THREE.Vector3()).copy(FWD).applyQuaternion(_q);
    _d.subVectors(eye, _p); const D = _d.length() || 1, f = Math.max(0, _d.dot(this.dir) / D);
    this.glare.visible = k > 0 && f > 0.02;
    if (this.glare.visible) {
      const s = 0.16 + 0.5 * f * f * f + 0.012 * D;   // looking down the beam it flares, and far off it stays a point of light
      this.glare.scale.set(s, s, 1); const a = k * (0.10 + 1.5 * f * f * f * f);
      this.glare.material.color.setRGB(COLOR[0] * a, COLOR[1] * a, COLOR[2] * a);
    }
  }
}

/** hands the pool's real lights to the nearest lit lamps */
export class CapBeams {
  constructor(lights) {
    this.lights = lights;
    this.slots = Array.from({ length: BEAMS }, () => {
      const f = lights.add('caplamp', new THREE.Vector3(0, -50, 0), { bake: false }); f.off = true; f.full = f.intensity;
      return { f, lamp: null, k: 0 };
    });
  }

  update(dt, zombies, eye, level) {
    const near = [];
    for (const z of zombies) {
      if (!z.lamp || !z.active || !z.lamp.pos || z.lamp.level < 0.02 || z.decor) continue;
      const d = z.lamp.pos.distanceTo(eye); if (d < REACH) near.push([d - (this.slots.some((s) => s.lamp === z.lamp) ? 2 : 0), z.lamp]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const want = near.slice(0, BEAMS).map((n) => n[1]);
    for (const s of this.slots) {
      const keep = s.lamp && want.includes(s.lamp);
      s.k += ((keep ? 1 : 0) - s.k) * Math.min(1, dt * 7);
      if (!keep && s.k < 0.03) { s.lamp = want.find((l) => !this.slots.some((o) => o.lamp === l)) || null; s.k = 0; }
      const f = s.f, L = s.lamp; f.off = !L; if (!L) { f.intensity = 0; continue; }
      f.pos.copy(L.pos).addScaledVector(L.dir, 0.05); f.dir.copy(L.dir);
      f.intensity = f.full * s.k * L.level; f.zone = level.zoneAt(f.pos.x, f.pos.z, f.pos.y - 1.6);
    }
  }
}
