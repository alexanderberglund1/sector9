// Pier 9: what shows through the rain beyond the fence and across the water. Plain shapes, for the haze does
// the rest: the town, other cranes, the outer breakwater with its lighthouse, a ship that never left.
import * as THREE from 'three';
import { rng } from '../../world/props.js';
import { COLORS } from '../../world/portprops.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;

export function horizon(kit, T, P, blink) {
  const M = kit.M, r = rng(77);
  const win = (() => {   // one storey by one bay per repeat of an 8 x 8 picture
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#6d6c67'; g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8; j++) { g.fillStyle = '#5a5955'; g.fillRect(0, j * 32, 256, 4); for (let i = 0; i < 8; i++) { const k = r(); g.fillStyle = k < 0.06 ? '#a98f5c' : k < 0.2 ? '#4a4f52' : '#23282b'; g.fillRect(i * 32 + 7, j * 32 + 9, 18, 17); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0 });
  })();
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0 }), dark = mat(0x3b4043), hull = mat(0x3a2622), white = mat(0xb9bab4), steel = mat(0x34495a), rock = mat(0x3f403d), cols = COLORS.map((k) => M.ship.skin[k].color?.getHex?.() && M.ship.skin[k]);
  const res = T.detached(kit.scene, () => {
    const B = (x, y, z, w, h, d, m, rot = 0, tile = 1) => kit.box(x, y, z, w, h, d, m, { col: false, cast: false, rot, tile });
    // the town, in two depths behind the sheds and the terminal
    for (let i = 0; i < 34; i++) { const a = PI * (0.92 + 1.16 * (i + r() * 0.7) / 34), near = i % 2, R = near ? 118 + r() * 24 : 160 + r() * 40, x = 75 + Math.cos(a) * R * 1.12, z = 62 + Math.sin(a) * R, h = (near ? 15 : 26) + r() * r() * 52, w = 13 + r() * 14, d = 12 + r() * 12; B(x, -2, z, w, h, d, win, 0, 26); B(x, h - 2, z, w * 0.4, 3, d * 0.5, dark); if (r() < 0.4) B(x + w * 0.2, h - 2, z, 0.3, 9, 0.3, dark); }
    // two more cranes along the coast and a stack of boxes beside each
    const crane = (x, z, yaw, k = 1) => { const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [x + u * c + v * s, z - u * s + v * c], b = (u, y, v, w, h, d) => { const [X, Z] = at(u, v); B(X, y, Z, w * k, h * k, d * k, steel, yaw); }; for (const u of [-8, 8]) for (const v of [-7.5, 7.5]) b(u * k, -1, v * k, 1.2, 28, 1.2); for (const v of [-7.5, 7.5]) { b(0, 9 * k, v * k, 16, 1.4, 1); b(0, 26 * k, v * k, 16, 1.4, 1); } b(0, 27 * k, 12 * k, 5.5, 1.8, 62); for (const u of [-1.5, 1.5]) { const [X0, Z0] = at(u * k, 5 * k), [X1, Z1] = at(u * k, 38 * k); kit.tube(V(X0, 42 * k, Z0), V(X1, 28.5 * k, Z1), 0.18, steel, { seg: 4, cast: false }); } b(0, 27 * k, 5 * k, 2.4, 15, 1.2); };
    crane(214, 92, 0.1); crane(254, 92, 0.1); crane(-62, 86, -0.05); B(232, -3, 88, 130, 4, 46, rock); B(-70, -3, 84, 120, 4, 36, rock);
    for (let i = 0; i < 26; i++) { const x = 176 + (i % 9) * 12.6, z = 84 - ((i / 9) | 0) * 5; for (let k = 0; k < 1 + r() * 3; k++) B(x, 1 + k * 2.6, z, 12, 2.55, 2.4, cols[(r() * cols.length) | 0] || dark, 0, 5.2); }
    // outer breakwater, lighthouse
    for (let i = 0; i < 46; i++) B(-90 + i * 6.2, -4, 226 + Math.sin(i * 1.7) * 1.5, 7.5, 5.2 + r() * 1.4, 9 + r() * 3, rock, r() * 0.5); { const f = P.F(196, 0, 227); f.cyl(0, 2, 0, 5, 6, rock, { cast: false, seg: 18 }); f.cyl(0, 11, 0, 2.1, 16, white, { cast: false, seg: 20 }); f.cyl(0, 11, 0, 2.15, 3.4, M.port.red, { cast: false, seg: 20 }); f.cyl(0, 19.4, 0, 2.9, 0.4, dark, { cast: false, seg: 20 }); f.cyl(0, 20.8, 0, 1.4, 2.4, dark, { cast: false, seg: 12 }); f.cyl(0, 20.9, 0, 1.5, 1.5, blink(M.lampWhite, 7.5, 1.1, 5), { cast: false, seg: 16 }); f.cyl(0, 22.3, 0, 1.7, 0.6, M.port.red, { cast: false, seg: 12 }); }
    // the ship: down by the stern, lights out
    const ship = new THREE.Shape([[-58, -6], [-58, 7], [-40, 7], [-38, 5], [44, 5], [48, 8], [62, 9], [53, -6]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(ship, { depth: 17, bevelEnabled: false }).translate(0, 0, -8.5), yaw = 0.24, f = P.F(66, 0, 192, yaw, 0, 0.022);
    kit.gb.add(g, f.m, hull, 8, { cast: false }); f.box(-48, 15, 0, 9, 17, 15, white, { cast: false }); f.box(-48, 24, 0, 6, 3, 19, white, { cast: false }); f.box(-43.4, 24.2, 0, 0.1, 1.3, 18, dark, { cast: false }); for (let y = 10; y < 23; y += 2.8) f.box(-43.4, y, 0, 0.1, 0.8, 12, dark, { cast: false }); f.box(-54, 17, 0, 4, 9, 5, M.port.red, { cast: false }); f.cyl(-48, 30, 0, 0.3, 9, dark, { cast: false, seg: 6 }); f.cyl(56, 13, 0, 0.3, 8, dark, { cast: false, seg: 6 });
    for (let i = 0; i < 6; i++) for (let q = -3; q < 3; q++) for (let k = 0; k < 1 + ((i * 7 + q * 3 + 30) % 4); k++) if (r() < 0.9) f.box(-31 + i * 13, 6.3 + k * 2.6, q * 2.6 + 1.3, 12, 2.55, 2.4, cols[(r() * cols.length) | 0] || dark, { cast: false, tile: 5.2 });
  });
  res.group.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; } });
}
