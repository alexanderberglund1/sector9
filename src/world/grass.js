// Instanced grass for outdoor lawns. Clumps of curved, tapered blades are scattered over every
// open-sky lawn cell (not under props, not against walls) in 16 m chunks so each chunk frustum-
// culls and draws in one call. The blades take their colour from the lawn texture at their root,
// so dry patches grow dry grass and the ground and the blades read as one surface. In the vertex
// stage: world-space wind gusts, the player pushing blades aside, and a distance fade that sinks
// the blades into the ground before the draw radius (no popping), thinned per clump.
import * as THREE from 'three';
import { patchMaterial } from '../render/materials.js';

const CHUNK = 16;

/** one clump: 12 blades (1-2 cm wide) in a ~0.16 m circle, each 3 segments and a tip */
function clumpGeometry(blades = 12, seed = 3) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const pos = [], nrm = [], gh = [], idx = [];
  for (let b = 0; b < blades; b++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.16;
    const ox = Math.cos(a) * r, oz = Math.sin(a) * r;
    const yaw = rnd() * Math.PI * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);   // blade faces (sy, cy)
    const H = 0.17 + rnd() * 0.27, W = 0.0055 + rnd() * 0.005, lean = 0.04 + rnd() * 0.17;   // W: half width
    const base = pos.length / 3, SEG = 3;
    for (let k = 0; k <= SEG; k++) {
      const t = k / (SEG + 0.6), y = H * t, fw = W * (1 - t * 0.85), bend = lean * t * t;
      // bend forward along the blade's facing; normals lean up so blades light like soft foliage
      const cx = ox + sy * bend, cz = oz + cy * bend;
      pos.push(cx - cy * fw, y, cz + sy * fw, cx + cy * fw, y, cz - sy * fw);
      const nx = sy * 0.45, nz = cy * 0.45, l = Math.hypot(nx, 1, nz);
      nrm.push(nx / l, 1 / l, nz / l, nx / l, 1 / l, nz / l);
      gh.push(y / 0.46, y / 0.46);
    }
    const tip = pos.length / 3, bt = lean * 1.0;
    pos.push(ox + sy * bt, H, oz + cy * bt); nrm.push(0, 1, 0); gh.push(H / 0.46);
    for (let k = 0; k < SEG; k++) { const i = base + k * 2; idx.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    idx.push(base + SEG * 2, base + SEG * 2 + 1, tip);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
  g.setAttribute('aGH', new THREE.Float32BufferAttribute(gh, 1));
  g.setIndex(idx);
  return g;
}

export class Grass {
  /** density: clumps per m² (0 = off); radius: draw distance in m */
  constructor(level, mats, parent, density, radius) {
    this.level = level; this.chunks = []; this.radius = radius;
    this.uniforms = { uGrassR: { value: radius }, uPush: { value: new THREE.Vector3(0, -99, 0) } };
    if (!density || !mats.lawn) return;
    const lawn = mats.lawn, tile = lawn.userData.tile ?? 4;
    const mat = new THREE.MeshStandardMaterial({ map: lawn.map, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
    patchMaterial(mat, { antiTile: true, gi: true });
    const base = mat.onBeforeCompile, U = this.uniforms;
    mat.onBeforeCompile = (sh, r) => {
      base(sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = `uniform float uGrassR, uTime; uniform vec3 uPush; attribute float aGH; varying float vGH; varying float vGTip;\n` + sh.vertexShader
        .replace('#include <uv_vertex>', `#include <uv_vertex>
          vec3 gRoot = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
          vMapUv = (mapTransform * vec3(gRoot.x / ${tile.toFixed(1)}, -gRoot.z / ${tile.toFixed(1)}, 1.)).xy;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            float h = aGH;
            float rnd = fract(sin(dot(gRoot.xz, vec2(12.9898, 78.233))) * 43758.5453);
            // distance fade: thin out clump by clump, then sink what is left into the ground
            float d = length(cameraPosition.xz - gRoot.xz) / uGrassR;
            float keep = smoothstep(1.0, 0.82, d + rnd * 0.22) * step(rnd, 1.25 - d * 0.6);
            transformed *= vec3(1., keep, 1.);
            // wind: slow gusts rolling across the town plus a quick flutter, in world space
            float gust = sin(uTime * 0.9 + gRoot.x * 0.21 + gRoot.z * 0.13) * 0.5 + 0.5;
            gust = gust * gust * (0.55 + 0.45 * sin(uTime * 0.37 + gRoot.z * 0.05));
            vec2 wind = vec2(0.8, 0.6) * (0.05 + 0.16 * gust) + vec2(sin(uTime * 3.1 + rnd * 6.3), cos(uTime * 2.7 + rnd * 5.1)) * 0.025;
            // pushed aside by the player's legs
            vec2 pd = gRoot.xz - uPush.xz; float pl = length(pd);
            wind += pd / max(pl, 0.05) * smoothstep(0.75, 0.15, pl) * 0.55;
            // into the clump's local frame (the instance matrix rotates and scales)
            mat3 im = mat3(instanceMatrix); float sc2 = dot(im[0], im[0]);
            vec3 wl = transpose(im) * vec3(wind.x, 0., wind.y) / sc2;
            float bend = h * h * keep;
            transformed.xz += wl.xz * bend;
            transformed.y -= length(wl.xz) * bend * 0.35;
            vGH = h; vGTip = rnd;
          }`);
      sh.fragmentShader = `varying float vGH; varying float vGTip;\n` + sh.fragmentShader
        .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
          // dark, damp base; lighter, drier tips; a few clumps gone to straw
          diffuseColor.rgb *= mix(0.34, 0.92, smoothstep(0.0, 0.85, vGH));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, 1.0, 0.7), smoothstep(0.4, 1.0, vGH) * (0.15 + 0.45 * step(0.85, vGTip)));`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          normal = normalize(vNormal);   // both faces share the up-leaning normal`);
    };
    mat.customProgramCacheKey = () => 'grass-v2';
    this.material = mat;
    this._build(lawn, density, parent);
  }

  /** is the point a lawn under open sky, clear of props and walls */
  _cells(lawnMat) {
    const L = this.level, m = L.map, out = [];
    for (let z = 0; z < L.D; z++) for (let x = 0; x < L.W; x++) {
      const i = L.idx(x, z), g = L.groundOf[i];
      const key = g >= 0 ? m.ground[g][4] : L.zone[i] >= 0 ? m.zones[L.zone[i]].floor : null;
      if (L.cells[i] === 0 || !L.isSky(x, z)) {
        // grassed roofs (the culvert berm)
        const b = L.blockOf[i];
        if (L.cells[i] === 0 && b >= 0 && L.blocks[b].roof === 'lawn' && L.solidH[i] > 0) out.push([x, z, L.solidH[i]]);
        continue;
      }
      if (key === 'lawn') out.push([x, z, 0]);
    }
    return out;
  }

  _build(lawnMat, density, parent) {
    const L = this.level, cells = this._cells(lawnMat), geo = clumpGeometry();
    const byChunk = new Map();
    let s = 1234567;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const solidNear = (px, pz, y) => {
      for (const [dx, dz] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) {
        const cx = Math.floor(px + dx), cz = Math.floor(pz + dz);
        if (y > 0 ? L.cell(cx, cz) !== 0 || L.solidH[L.idx(cx, cz)] < y - 0.05 : L.cell(cx, cz) === 0) return true;
      }
      return false;
    };
    const underProp = (px, pz, y) => {
      for (const b of L.boxesNear(px, pz, 0.3)) {
        if (b.min.y > y + 0.35 || b.max.y < y + 0.02) continue;   // overhead (canopies, wires) or flush with the ground
        if (px > b.min.x - 0.06 && px < b.max.x + 0.06 && pz > b.min.z - 0.06 && pz < b.max.z + 0.06) return true;
      }
      return false;
    };
    const per = density, n0 = Math.floor(per), fr = per - n0;
    const sq = Math.ceil(Math.sqrt(per));
    for (const [x, z, y] of cells) {
      const n = n0 + (rnd() < fr ? 1 : 0);
      for (let k = 0; k < n; k++) {
        // stratified jitter inside the cell so clumps never stack up
        const sx = (k % sq + rnd()) / sq, sz = (Math.floor(k / sq) % sq + rnd()) / sq;
        const px = x + sx, pz = z + sz;
        if (solidNear(px, pz, y) || underProp(px, pz, y)) continue;
        const key = Math.floor(px / CHUNK) + ',' + Math.floor(pz / CHUNK);
        if (!byChunk.has(key)) byChunk.set(key, []);
        byChunk.get(key).push(px, y, pz, rnd() * Math.PI * 2, 0.7 + rnd() * 0.6);
      }
    }
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    for (const list of byChunk.values()) {
      const n = list.length / 5, im = new THREE.InstancedMesh(geo, this.material, n);
      for (let i = 0; i < n; i++) {
        const o = i * 5, sc = list[o + 4];
        P.set(list[o], list[o + 1], list[o + 2]); Q.setFromAxisAngle(UP, list[o + 3]); S.set(sc, sc * (0.8 + 0.4 * ((i * 0.618) % 1)), sc);
        im.setMatrixAt(i, M4.compose(P, Q, S));
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.receiveShadow = true; im.castShadow = false;
      im.userData.noGI = true;
      parent.add(im); this.chunks.push(im);
    }
    this.count = this.chunks.reduce((a, c) => a + c.count, 0);
  }

  /** per frame: chunks past the draw radius are skipped outright; the player pushes blades */
  update(camPos, playerPos) {
    const R = this.radius + CHUNK * 0.75;
    for (const c of this.chunks) {
      const b = c.boundingSphere; if (!b) continue;
      c.visible = Math.hypot(b.center.x - camPos.x, b.center.z - camPos.z) < R + b.radius * 0.3;
    }
    if (playerPos) this.uniforms.uPush.value.copy(playerPos);
  }
}
