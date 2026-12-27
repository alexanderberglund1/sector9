// Builds and owns the static world: textures, materials, level geometry, props,
// fixtures, irradiance volume and per-frame environment animation.
import * as THREE from 'three';
import { TexGen } from '../render/texgen.js';
import { MaterialLib, SHARED } from '../render/materials.js';
import { GIVolume } from '../render/gi.js';
import { Level } from './level.js';
import { PropKit } from './props.js';
import { Lights } from './lights.js';
import { dressLevel } from './layout.js';

export class World {
  constructor(pipeline, q) {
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
    await step(0.12, 'Constructing facility');
    this.level = new Level();
    const gb = this.level.buildGeometry(this.mats, this.staticGroup);
    this.kit = new PropKit(this.level, gb, this.mats, this.scene);
    this.lights = new Lights(this.scene, this.level, this.mats, this.q);
    dressLevel(this.kit, this.lights, this.scene);
    this.level.finalizeNav();
    this.meshes = gb.build(this.staticGroup);
    this.floorMeshes = this.meshes.filter((m) => m.material.userData.patch?.planar);
    this.lights.createPool();
    this.scene.updateMatrixWorld(true);
    await step(0.2, 'Compiling shaders');
    // ---- GI bake
    this.gi = new GIVolume(this.level);
    await this.gi.bake(r, this.scene, this.lights, this.mats, (p, label) => progress(0.22 + p * 0.7, label));
    await step(0.95, 'Finalizing');
  }

  update(dt, time, camPos) {
    SHARED.uTime.value = time;
    this.lights.update(dt, camPos);
    for (const d of this.kit.dynamic) d.update(dt, time);
  }

  async rebuildForQuality(q) {
    this.q = q;
    this.lights.q = q;
    this.lights.createPool();
  }
}
