// Marrow Creek phase-1 testbed dressing: sidewalks with kerbs and gutters, road markings and
// sodium street lights along one block of Main Street.
import * as THREE from 'three';

export function dressMarrow(kit, lights) {
  const M = kit.M;
  // sidewalks: north side (kerb on its road edge, z = 17.6), south side (kerb at z = 28.4)
  kit.sidewalk(1, 14.8, 63, 17.6, 's');
  kit.sidewalk(1, 28.4, 63, 31.2, 'n');

  // markings: double yellow centre line, white edge lines, a crosswalk
  kit.roadLine([1.5, 22.94], [62.5, 22.94], { mat: M.roadPaintYellow, w: 0.1 });
  kit.roadLine([1.5, 23.06], [62.5, 23.06], { mat: M.roadPaintYellow, w: 0.1 });
  kit.roadLine([1.5, 18.35], [62.5, 18.35], { w: 0.12 });
  kit.roadLine([1.5, 27.65], [62.5, 27.65], { w: 0.12 });
  for (let i = 0; i < 6; i++) { const z = 18.9 + i * 1.5; kit.roadLine([34.4, z], [37.4, z], { w: 0.5 }); }

  // street lights: north side arms reach over the road (+z), south side over it (-z)
  // the town grid is failing: some heads are dead, one keeps cycling (a dying HPS lamp)
  const street = (x, z, yaw, state) => {
    const zl = lights.lampMat(x, z, 'street', 'lensSodium');
    const own = state ? zl.clone() : null;
    if (own) own.userData = { ...zl.userData };
    const { pos, dir } = kit.streetLight(x, z, yaw, own || zl);
    lights.add('street', pos, { dir, off: state === 'dead', flicker: state === 'flicker' ? 1 : 0, emissive: own || undefined });
  };
  street(9, 17.15, Math.PI / 2);
  street(31, 17.15, Math.PI / 2, 'dead');
  street(53, 17.15, Math.PI / 2, 'flicker');
  street(20, 28.85, -Math.PI / 2);
  street(42, 28.85, -Math.PI / 2, 'dead');
  return new THREE.Group();
}
