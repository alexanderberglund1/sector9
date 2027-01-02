// Gun finishes: worn paint, camouflage or bare metal over a gun's own model. Looks only, never stats.
// They are earned (game/achievements.js) and chosen per gun in the Armory. The pattern is drawn in the viewmodel shader
// (FINISH in render/materials.js) in the gun's own space, so it needs no textures or downloads, and it chips on the
// edges that the models already mark as worn. One shader serves every finish: only its numbers differ.
import * as THREE from 'three';
import { patchMaterial } from '../render/materials.js';

/** kind: which pattern (see materials.js). a..d: its colours. scale: pattern size. rough, metal: of the painted parts.
 *  chip: extra wear. on: what it covers: metal (the gun's dark steel), furn (plastic), wood */
export const FINISHES = {
  factory: { name: 'FACTORY', desc: 'As it left the armory, and everything that has happened to it since.' },
  sand: { name: 'DRY SAND', desc: 'Brushed on by hand for a desert nobody went to. It chips down to steel.', kind: 0, a: 0x7d6a4a, b: 0x66573d, rough: 0.86, chip: 0.16, on: ['metal', 'furn', 'wood'] },
  field: { name: 'FIELD GREEN', desc: 'Army green, three coats deep, none of them straight.', kind: 0, a: 0x3d4430, b: 0x2f3526, rough: 0.84, chip: 0.14, on: ['metal', 'furn', 'wood'] },
  woodland: { name: 'WOODLAND', desc: 'Four colours that break up the outline. The infected do not go by outlines.', kind: 1, a: 0x3f4530, b: 0x4a3b28, c: 0x6a6146, d: 0x121410, scale: 1, rough: 0.85, chip: 0.1, on: ['metal', 'furn', 'wood'] },
  tiger: { name: 'TIGER STRIPE', desc: 'Long dark strokes over faded green. Old pattern, old war.', kind: 2, a: 0x4c5038, b: 0x2c3022, c: 0x6b6040, d: 0x0e0f0d, scale: 1, rough: 0.84, chip: 0.1, on: ['metal', 'furn', 'wood'] },
  city: { name: 'CITY BLOCK', desc: 'Square greys for concrete, smoke and stairwells.', kind: 3, a: 0x54585a, b: 0x34383a, c: 0x7b7f7e, d: 0x17191a, scale: 1, rough: 0.8, chip: 0.1, on: ['metal', 'furn', 'wood'] },
  winter: { name: 'WHITEWASH', desc: 'Lime wash from a bucket. Most of it is still on.', kind: 5, a: 0xa9aaa4, b: 0x86877f, rough: 0.92, chip: 0.2, on: ['metal', 'furn', 'wood'] },
  harbor: { name: 'HULL PAINT', desc: 'What was left in the tin after the Kittiwake. It keeps the salt out, mostly.', kind: 5, a: 0x274a42, b: 0x6a3520, rough: 0.72, chip: 0.24, on: ['metal', 'furn', 'wood'] },
  hazard: { name: 'HAZARD LINE', desc: 'Sector 9 marked everything dangerous. Someone was thorough.', kind: 4, a: 0x9c7318, b: 0x1b1c1c, scale: 1, rough: 0.74, chip: 0.18, on: ['metal', 'furn', 'wood'] },
  nickel: { name: 'SATIN NICKEL', desc: 'Plated, polished, carried by someone who never missed.', kind: 0, a: 0x8f8a80, b: 0x7d786f, rough: 0.3, metal: 1, chip: 0, on: ['metal'] },
  hardened: { name: 'CASE COLOURS', desc: 'Bone charcoal and cold water leave blue, straw and plum in the steel. No two alike.', kind: 6, a: 0x3a4a5c, b: 0x7a6338, c: 0x4a3440, d: 0x6d7276, scale: 1, rough: 0.3, metal: 1, chip: 0.02, on: ['metal'] },
  zero: { name: 'PATIENT ZERO', desc: 'It was clean when you were handed it.', kind: 7, a: 0x232220, b: 0x560d08, c: 0x2a0604, scale: 1, rough: 0.75, chip: 0.16, on: ['metal', 'furn', 'wood'] },
};
export const FINISH_ORDER = Object.keys(FINISHES);

const ROLE = { gunmetal: 'metal', parkerized: 'metal', blued: 'metal', hardened: 'metal', polymer: 'furn', tan: 'furn', medshell: 'furn', wood: 'wood' };
/** guns whose body is bright steel: that is what gets painted. The medical guns' pale shell takes metal finishes too, or nothing on them would */
const STEEL = { revolver: 1 };

const cache = new Map();
/** finish f on the viewmodel material called name; null: this part stays as it is */
function finished(M, name, f, gun) {
  const F = FINISHES[f], role = (name === 'medshell' && F?.on && !F.on.includes('furn') ? 'metal' : ROLE[name]) || (name === 'steel' && STEEL[gun] ? 'metal' : null);
  if (!F?.on || !role || !F.on.includes(role)) return null;
  const key = `${name}|${f}`; let m = cache.get(key); if (m) return m;
  const base = M[name], vm = base.userData.patch.vm, wood = role === 'wood', nm = wood ? M.parkerized : base;   // paint fills the grain
  m = new THREE.MeshStandardMaterial({ color: wood ? 0x3a2c22 : base.color, metalness: base.metalness, roughness: base.roughness, normalMap: nm.normalMap, normalScale: nm.normalScale.clone(), roughnessMap: nm.roughnessMap });
  patchMaterial(m, { gi: true, vm, fin: { ...F, rough: F.rough + (role === 'furn' ? 0.04 : 0) } });
  cache.set(key, m); return m;
}

/** put finish f on every painted part of gun k's rig (its fitted upgrades too); 'factory' takes it off again */
export function paint(model, k, f, M) {
  const names = paint.names ??= new Map(Object.entries(M).map(([n, m]) => [m, n]));
  const walk = (o) => {
    if (o.name === 'lhand' || o.name === 'rhand') return;
    if (o.isMesh) { const base = o.userData.factory ??= o.material, n = names.get(base); o.material = (n && finished(M, n, f, k)) || base; }
    for (const c of o.children) walk(c);
  };
  walk(model.groups.body);
}
