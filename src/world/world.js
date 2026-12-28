// Builds and owns the static world: textures, materials, level geometry, props,
// fixtures, irradiance volume and per-frame environment animation.
import * as THREE from 'three';
import { TexGen } from '../render/texgen.js';
import { MaterialLib, SHARED } from '../render/materials.js';
import { GIVolume } from '../render/gi.js';
import { Level } from './level.js';
import { PropKit } from './props.js';
import { BuildKit } from './buildings.js';
import { Grass } from './grass.js';
import { Lights } from './lights.js';
import { NightSky } from '../render/sky.js';
import { shadowSeesProxies } from '../render/lightpatch.js';

const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _up = new THREE.Vector3();

export class World {
  constructor(pipeline, q, map) {
    this.map = map;
    this.pipeline = pipeline;
    this.q = q;
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = true;
    this.staticGroup = new THREE.Group(); this.staticGroup.name = 'static';
    this.scene.add(this.staticGroup);
  }

  async build(progress) {
    const r = this.pipeline.renderer;
    const step = async (p, label) => { progress(p, label); await new Promise((res) => setTimeout(res, 0)); };
    await step(0.02, 'Synthesizing PBR materials');
    this.texgen = new TexGen(r, this.q.texSize, Math.min(this.q.aniso, r.capabilities.getMaxAnisotropy()));
    this.matLib = new MaterialLib(this.texgen);
    this.mats = this.matLib.build();
    this.mats.signMaker = (t, o) => this.matLib.sign(t, o);
    if (this.map.outdoor) { await step(0.07, 'Synthesizing town materials'); this.matLib.buildOutdoor(); this._outdoor(); }
    if (this.map.set === 'hospital') { await step(0.07, 'Synthesizing hospital materials'); this.matLib.buildHospital(); }
    await step(0.12, 'Constructing facility');
    this.level = new Level(this.map);
    { const b = this.level.base; SHARED.uFloors.value.set(b[0], b[1] ?? 1e5, b[2] ?? 1e5, b[3] ?? 1e5); }   // per-storey paint bands and grime
    const gb = this.level.buildGeometry(this.mats, this.staticGroup);
    // town maps: small / medium props have a draw distance, far cells draw merged copies (HLOD);
    // static shadow casters merge into depth-only proxies. ?nohlod / ?noproxy turn these off (A/B)
    const qp = new URLSearchParams(location.search);
    if (this.map.outdoor && !qp.has('nohlod')) { gb.cull = [60, 120]; gb.hlod = { cell: +(qp.get('hlodC') || 48), near: +(qp.get('hlodD') || 12) }; }
    if (qp.has('noproxy')) gb.shadowProxies = false;
    this.kit = new PropKit(this.level, gb, this.mats, this.scene);
    this.lights = new Lights(this.scene, this.level, this.mats, this.q);
    // fragment texture units: the worst world material samples 8 textures (albedo, normal, ORM,
    // two GI volumes, noise, planar reflection + one three adds); the flashlight takes its shadow
    // and cookie, the moon its shadow. Whatever is left can go to pool shadows. Past the limit the
    // program fails to link and the surface disappears.
    this.lights.shadowBudget = Math.max(0, r.capabilities.maxTextures - 8 - 2 - (this.moon ? 1 : 0));
    if (this.map.outdoor) new BuildKit(this.kit).build();   // roofs, windows, porches on styled blocks
    this.map.dress(this.kit, this.lights, this.scene);
    this.level.finalizeNav();
    this.meshes = gb.build(this.staticGroup);
    this.floorMeshes = this.meshes.filter((m) => m.material.userData.patch?.planar);
    this.culled = this.meshes.filter((m) => m.userData.cullD);
    this.hlod = gb.hlodCells || []; this.hlodCfg = gb.hlod;
    this.lights.createPool();
    this.scene.updateMatrixWorld(true);
    await step(0.2, 'Compiling shaders');
    // ---- GI bake
    this.gi = new GIVolume(this.level);
    await this.gi.bake(r, this.scene, this.lights, this.mats, (p, label) => progress(0.22 + p * 0.7, label));
    // grass after the bake: probes should see the ground, not a field of blades
    if (this.map.outdoor && this.q.grass) {
      await step(0.94, 'Growing grass');
      this.grass = new Grass(this.level, this.mats, this.scene, this.q.grass, this.q.grassR);
    }
    await step(0.95, 'Finalizing');
  }

  /**
   * Outdoor maps: night sky dome, a shadowed moon that follows the camera, and the map's
   * atmosphere (fog density and colour). The GI bake keeps the moon and fits its shadow to the
   * whole map, so moonlight and sky light bounce into every outdoor probe.
   */
  _outdoor() {
    const A = this.map.atmosphere || {};
    this.sky = new NightSky(A.sky || {});
    this.scene.add(this.sky.mesh);
    const moon = this.moon = new THREE.DirectionalLight(A.moonColor ?? 0xa8bbe6, A.moonIntensity ?? 0.1);
    moon.castShadow = true;
    const S = this.q.texSize >= 2048 ? 4096 : 2048;
    moon.shadow.mapSize.set(S, S);
    // far plane 260 m: a bias of -0.0003 was ~8 cm and lit walls that face away from the moon
    moon.shadow.bias = -0.0001; moon.shadow.normalBias = 0.06; moon.shadow.radius = 2;
    this.moonR = A.moonShadowR ?? 34;
    const c = moon.shadow.camera; c.near = 1; c.far = 260;
    shadowSeesProxies(moon);
    moon.userData.bakeKeep = true;
    // fit the shadow to the whole map for the GI bake, then back to the camera window
    moon.userData.bakeFit = (on) => {
      const r = on ? Math.hypot(this.map.W, this.map.D) * 0.55 : this.moonR;
      c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.updateProjectionMatrix();
      if (on) this._placeMoon(this.map.W / 2, 0, this.map.D / 2, false);
      moon.shadow.needsUpdate = true;
    };
    moon.userData.bakeFit(false);
    this.scene.add(moon); this.scene.add(moon.target);
    if (A.fog) {
      const p = this.pipeline.params;
      if (A.fog.density != null) p.density = A.fog.density;
      if (A.fog.color) p.ambFog.setRGB(...A.fog.color);
    }
    if (A.exposure) Object.assign(this.pipeline.params, A.exposure);
  }

  /** centre the moon's shadow window on a point, snapped to shadow texels in light space (no shimmer) */
  _placeMoon(x, y, z, snap = true) {
    const moon = this.moon, d = this.sky.moonDir, c = moon.shadow.camera;
    if (snap) {
      const texel = (c.right - c.left) / moon.shadow.mapSize.x;
      // light-space axes
      _r.crossVectors(_up.set(0, 1, 0), d).normalize(); _u.crossVectors(d, _r);
      const a = _r.x * x + _r.y * y + _r.z * z, b = _u.x * x + _u.y * y + _u.z * z, e = d.x * x + d.y * y + d.z * z;
      const sa = Math.round(a / texel) * texel, sb = Math.round(b / texel) * texel;
      x = _r.x * sa + _u.x * sb + d.x * e; y = _r.y * sa + _u.y * sb + d.y * e; z = _r.z * sa + _u.z * sb + d.z * e;
    }
    moon.target.position.set(x, y, z); moon.target.updateMatrixWorld();
    moon.position.set(x, y, z).addScaledVector(d, 120); moon.updateMatrixWorld();
  }

  update(dt, time, camPos) {
    SHARED.uTime.value = time;
    this.grass?.update(camPos, this.pushAt);
    // HLOD: a cell whose nearest edge is past 40 m draws its merged copy, nearer cells their pieces
    for (const c of this.hlod || []) {
      const C = this.hlodCfg.cell, N = this.hlodCfg.near;
      const dx = Math.max(c.x0 - camPos.x, 0, camPos.x - c.x0 - C), dz = Math.max(c.z0 - camPos.z, 0, camPos.z - c.z0 - C);
      const far = dx * dx + dz * dz > N * N;
      if (far === c.isFar) continue;
      c.isFar = far;
      for (const m of c.far) m.userData.hlodOn = far;
      for (const m of c.near) { m.userData.hlodHidden = far; if (!m.userData.cullD) m.visible = !far; }
    }
    for (const c of this.hlod || []) for (const m of c.far) {
      if (!m.userData.hlodOn) { m.visible = false; continue; }
      if (!m.userData.farCullD) { m.visible = true; continue; }
      const b = m.geometry.boundingSphere.center; m.visible = (b.x - camPos.x) ** 2 + (b.z - camPos.z) ** 2 < m.userData.farCullD ** 2;
    }
    for (const m of this.culled || []) { const c = m.geometry.boundingSphere.center; m.visible = !m.userData.hlodHidden && (c.x - camPos.x) ** 2 + (c.z - camPos.z) ** 2 < m.userData.cullD ** 2; }
    if (this.moon) {
      // window centred a little ahead of the camera
      this._placeMoon(camPos.x, 0, camPos.z);
    }
    this.lights.update(dt, camPos);
    if (this.lights.powerChanging) this.gi.applyPower(this.lights);   // indirect light follows the zone circuits
    for (const d of this.kit.dynamic) d.update(dt, time);
  }

  async rebuildForQuality(q) {
    this.q = q;
    this.lights.q = q;
    this.lights.createPool();
  }
}
