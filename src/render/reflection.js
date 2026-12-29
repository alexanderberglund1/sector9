// Planar reflection of the scene about the floor plane (y = planeY, 0 on single-floor maps) with an oblique near
// plane. Floors sample it with normal-map distortion and roughness-driven mip blur.
import * as THREE from 'three';
import { SHARED } from './materials.js';

const normal = new THREE.Vector3(0, 1, 0), planePos = new THREE.Vector3(0, 0.0, 0);
const camPos = new THREE.Vector3(), rot = new THREE.Matrix4(), lookAt = new THREE.Vector3();
const view = new THREE.Vector3(), target = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();

export class PlanarReflection {
  constructor() {
    this.cam = new THREE.PerspectiveCamera();
    this.cam.layers.set(0);
    this.hide = [];
  }

  render(renderer, scene, camera, rt) {
    if (!rt) { SHARED.reflectOn.value = 0; return; }
    planePos.y = this.planeY || 0; SHARED.reflectY.value = planePos.y; SHARED.reflectBand.value = this.band ?? 1e9;
    camPos.setFromMatrixPosition(camera.matrixWorld);
    rot.extractRotation(camera.matrixWorld);
    lookAt.set(0, 0, -1).applyMatrix4(rot).add(camPos);
    view.subVectors(planePos, camPos);
    if (view.dot(normal) > 0) { SHARED.reflectOn.value = 0; return; }
    view.reflect(normal).negate().add(planePos);
    target.subVectors(planePos, lookAt).reflect(normal).negate().add(planePos);
    const vc = this.cam;
    vc.position.copy(view);
    vc.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal);
    vc.lookAt(target);
    vc.near = camera.near; vc.far = Math.min(camera.far, 60);
    vc.updateMatrixWorld();
    vc.projectionMatrix.copy(camera.projectionMatrix);
    vc.projectionMatrixInverse.copy(camera.projectionMatrixInverse);

    const tm = SHARED.reflectMatrix.value;
    tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    tm.multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);

    plane.setFromNormalAndCoplanarPoint(normal, planePos).applyMatrix4(vc.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = vc.projectionMatrix.elements;
    q.x = (Math.sign(clip.x) + e[8]) / e[0];
    q.y = (Math.sign(clip.y) + e[9]) / e[5];
    q.z = -1; q.w = (1 + e[10]) / e[14];
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;

    const shown = this.hide.filter((m) => m.visible);   // storey culling may already have hidden some
    for (const m of shown) m.visible = false;
    SHARED.reflectOn.value = 0;
    const prevAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt);
    renderer.clear(true, true, false);
    renderer.render(scene, vc);
    renderer.shadowMap.autoUpdate = prevAuto;
    for (const m of shown) m.visible = true;
    SHARED.tReflect.value = rt.texture;
    SHARED.reflectOn.value = 1;
  }
}
