// Material families: many world materials are the same surface in another colour (painted metal in 14 colours, trim,
// shutters, plastics). Drawn one by one, a street needs 600+ draw calls. Materials that differ only in colour, tint,
// roughness and metalness share one material here, and those numbers move into the vertices. The picture is the same.
import * as THREE from 'three';
import { patchMaterial } from './materials.js';

const id = (t) => (t ? t.uuid : 0), P = ['side', 'shadowSide', 'alphaTest', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'flatShading', 'envMapIntensity', 'depthWrite', 'depthTest', 'blending', 'opacity', 'fog', 'toneMapped', 'visible', 'aoMapIntensity', 'normalMapType', 'dithering', 'alphaToCoverage', 'wireframe', 'name'];
const u16 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535);

/** what must be equal for two materials to be drawn together; null: this one stays as it is */
export function familyKey(m) {
  const u = m.userData, o = u.patch;
  if (!o || o.vm || o.fam || m.type !== 'MeshStandardMaterial' || m.transparent || m.onBeforeCompile !== u.patchFn || m.emissive.getHex() || m.emissiveMap || m.envMap || m.lightMap || m.bumpMap || m.displacementMap || m.vertexColors || m.roughness > 2) return null;
  if (Math.max(m.color.r, m.color.g, m.color.b) > 1 || u.lampBase) return null;
  return [id(m.map), id(m.normalMap), id(m.roughnessMap), id(m.metalnessMap), id(m.aoMap), id(m.alphaMap), m.normalScale.x, m.normalScale.y, ...P.map((k) => m[k]), JSON.stringify({ ...o, tint: !!o.tint })].join('|');
}

/** the eight numbers a member writes into its vertices */
export function familyValues(m) {
  const t = m.userData.local.uTint?.value;
  return [u16(m.color.r), u16(m.color.g), u16(m.color.b), u16(m.roughness / 2), t ? u16(t.r) : 65535, t ? u16(t.g) : 65535, t ? u16(t.b) : 65535, u16(m.metalness)];
}

/** the shared material of a family, made from one of its members */
export function familyMaterial(m) {
  const f = new THREE.MeshStandardMaterial(), keep = m.userData;
  m.userData = {}; f.copy(m); m.userData = keep;
  f.color.set(0xffffff); f.roughness = 1; f.metalness = 1;
  return patchMaterial(f, { ...keep.patch, fam: true });
}
