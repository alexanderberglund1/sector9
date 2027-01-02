// Upgrades for the guns, bought at the supply terminal: what each part does, and where it sits on each gun.
// The parts are one file (tools/blender/attach.py), each at its own origin; measured with tests/tmp/gunmeasure.mjs.
import * as THREE from 'three';
import { modelFile } from './modelfile.js';

/** mods multiply the gun's stats in Weapons.setMods; quiet and choke are read when it fires */
export const PARTS = {
  dot: { slot: 'sight', name: 'RED DOT SIGHT', price: 250, desc: 'A bright dot in a clear window. Aimed shots land 30% tighter.', mods: { aim: 0.7 } },
  sup: { slot: 'muzzle', name: 'SUPPRESSOR', price: 350, desc: 'Almost no flash, and sleeping infected do not hear you. 10% less recoil, 5% less damage.', mods: { recoil: 0.9, dmg: 0.95, flash: 0.1 }, quiet: true },
  comp: { slot: 'muzzle', name: 'COMPENSATOR', price: 300, desc: '30% less recoil, and a brighter flash.', mods: { recoil: 0.7, flash: 1.25 } },
  choke: { slot: 'muzzle', name: 'TIGHT CHOKE', price: 300, desc: 'Pellets stay a third closer together, so they hit harder from further away.', mods: { cone: 0.67 } },
  ext: { slot: 'feed', name: 'EXTENDED MAGAZINE', price: 400, desc: '40% more rounds before you reload. Reloading takes 10% longer.', mods: { mag: 1.4, reload: 0.9 } },
  saddle: { slot: 'feed', name: 'SHELL SADDLE', price: 350, desc: 'Five shells on the receiver, right where your hand is. Reloads 30% faster.', mods: { reload: 1.3 } },
  action: { slot: 'feed', name: 'POLISHED ACTION', price: 350, desc: 'Everything slides better. Reloads 25% faster and cycles 15% faster.', mods: { reload: 1.25, action: 1.15 } },
  hot: { slot: 'ammo', name: 'HOT LOADS', price: 700, desc: '20% more damage, and 15% more recoil.', mods: { dmg: 1.2, recoil: 1.15 } },
};

/** muzzle: y, z of the back edge, s: size; sight: top of the gun (t), height of the new sight line, z; ext: middle of the magazine's foot, tilt, width, depth */
export const FIT = {
  pistol: { parts: ['dot', 'sup', 'comp', 'ext', 'hot'], muzzle: { y: 0.047, z: -0.172, s: 0.9 }, sight: { t: 0.0635, line: 0.0935, z: -0.018, s: 0.82, on: 'slide' }, ext: [-0.1075, 0.0451, 0, 0.0305, 0.0553] },
  smg: { parts: ['dot', 'sup', 'comp', 'ext', 'hot'], muzzle: { y: 0.042, z: -0.445 }, sight: { t: 0.08, line: 0.1138, z: -0.07 }, ext: [-0.1783, -0.1375, 0.04, 0.0296, 0.0457] },
  rifle: { parts: ['sup', 'comp', 'ext', 'hot'], muzzle: { y: 0.058, z: -0.672, s: 1.12 }, ext: [-0.1572, -0.1619, 0.44, 0.03, 0.0721] },
  shotgun: { parts: ['dot', 'choke', 'saddle', 'hot'], muzzle: { y: 0.058, z: -0.652 }, sight: { t: 0.0725, line: 0.1, z: -0.01 }, saddle: [-0.0246, 0.03, -0.01] },
  sniper: { parts: ['sup', 'comp', 'ext', 'hot'], muzzle: { y: 0.045, z: -0.752, s: 1.18 }, ext: [-0.068, -0.0905, 0, 0.031, 0.0842] },
  revolver: { parts: ['dot', 'comp', 'action', 'hot'], muzzle: { y: 0.052, z: -0.222, s: 0.85 }, sight: { t: 0.071, line: 0.1005, z: -0.045 } },
  ak: { parts: ['dot', 'sup', 'comp', 'ext', 'hot'], muzzle: { y: 0.0445, z: -0.622 }, sight: { t: 0.0781, line: 0.1255, z: -0.005 }, ext: [-0.1691, -0.1882, 0.66, 0.0262, 0.068] },
  pdw: { parts: ['sup', 'comp', 'ext', 'hot'], muzzle: { y: 0.046, z: -0.26, s: 0.95 }, ext: [-0.1494, 0.0377, 0.08, 0.0262, 0.0381] },
  as20: { parts: ['choke', 'hot'], muzzle: { y: 0.06, z: -0.592 } },
  am50: { parts: ['hot'] },
  v45: { parts: ['sup', 'comp', 'hot'], muzzle: { y: 0.019, z: -0.236 } },
  s17: { parts: ['sup', 'comp', 'hot'], muzzle: { y: 0.058, z: -0.588 } },
  l60: { parts: ['comp', 'hot'], muzzle: { y: 0.05, z: -0.63 } },
  md12: { parts: ['hot'] },
  dbarrel: { parts: ['choke', 'action', 'hot'], muzzle: { y: 0.0555, z: -0.633, s: 0.9, x: 0.0125, on: 'barrels' } },
  launcher: { parts: ['action', 'hot'] },
  m32: { parts: ['action', 'hot'] },
  lever: { parts: ['dot', 'comp', 'action', 'hot'], muzzle: { y: 0.0555, z: -0.605, s: 0.85 }, sight: { t: 0.0667, line: 0.114, z: -0.095 } },
  md7: { parts: ['comp', 'ext', 'hot'], muzzle: { y: 0.052, z: -0.372, s: 1.08 }, ext: [-0.1593, -0.1093, -0.02, 0.029, 0.0464] },   // no suppressor: it would go through the arm at the injection
  r203: { parts: ['dot', 'sup', 'comp', 'ext', 'hot'], muzzle: { y: 0.058, z: -0.645 }, sight: { t: 0.115, line: 0.158, z: -0.03 }, ext: [-0.1572, -0.1619, 0.44, 0.03, 0.0721] },
};
const LEN = { sup: 0.1622, comp: 0.0644, choke: 0.0344 };

export const partPrice = (id, gunPrice) => Math.round(PARTS[id].price * (gunPrice > 1000 ? 1.3 : 1) / 10) * 10;

/** all mods of the fitted parts as one object */
export function partMods(on) {
  const o = {}; for (const id of Object.values(on || {})) for (const [k, v] of Object.entries(PARTS[id].mods)) o[k] = (o[k] ?? 1) * v;
  return o;
}

/** put the fitted parts on gun k's rig and move its sight line and muzzle; called again whenever they change */
export function dress(m, k, on, M) {
  m.bare ??= { sight: m.sight, muzzle: m.muzzle };
  for (const p of m.extra || []) p.removeFromParent();
  m.extra = []; m.sight = m.bare.sight; m.muzzle = m.bare.muzzle;
  const file = modelFile('attach'), fit = FIT[k], G = m.groups; if (!file || !fit || !on || !G.body.children.length) return;
  const add = (part, x, y, z, s, host = 'body', rx = 0) => {
    const g = new THREE.Group(), H = G[host] || G.body, r = H === G.body ? null : m.rest[host];
    for (const f of file) if (f.part === part) { const q = new THREE.Mesh(f.geo, M[f.mat]); q.layers.set(1); q.frustumCulled = false; g.add(q); }
    g.position.set(x, y, z); if (r) g.position.sub(r); g.rotation.x = rx; s.isVector3 ? g.scale.copy(s) : g.scale.setScalar(s); H.add(g); m.extra.push(g);
  };
  if (on.sight) {
    const f = fit.sight, s = f.s || 1, base = f.line - 0.026 * s;
    add('sight', 0, base, f.z, s, f.on); add('riser', 0, f.t - 0.001, f.z, new THREE.Vector3(s, (base - f.t + 0.0015) / 0.02, s), f.on); m.sight = new THREE.Vector3(0, f.line, 0);
  }
  if (on.muzzle) {
    const f = fit.muzzle, s = f.s || 1, sz = on.muzzle === 'sup' ? Math.max(1, s) : s;
    for (const x of f.x ? [-f.x, f.x] : [0]) add(on.muzzle, x, f.y, f.z, sz, f.on);
    m.muzzle = new THREE.Vector3(m.bare.muzzle.x, f.y, Math.min(m.bare.muzzle.z, f.z - LEN[on.muzzle] * sz));
  }
  if (on.feed === 'ext') { const [y, z, rx, w, d] = fit.ext; add('ext', 0, y, z, new THREE.Vector3(w / 0.0316 * 1.05, 1, d / 0.053 * 1.03), 'mag', rx); }
  if (on.feed === 'saddle') add('saddle', ...fit.saddle, 1);
}
