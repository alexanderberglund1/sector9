// Weapon models built in Blender (tools/blender) and packed by pack.py: one mesh per (part, material),
// in the same viewmodel space and with the same aWear attribute as the procedural models, so they use the
// game's own viewmodel materials. A model that fails to load falls back to its procedural version.
import * as THREE from 'three';

const files = new Map();

export async function loadModelFiles(names) {
  await Promise.all(names.map(async (name) => {
    try {
      const r = await fetch(`./models/${name}.bin`);
      if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) throw new Error('HTTP ' + r.status);
      files.set(name, parse(await inflate(r.body)));
    } catch (e) { console.warn(`model ${name}: ${e.message}; using the procedural one`); }
  }));
}
export const modelFile = (name) => files.get(name);

const inflate = (body) => new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

/** undoes tools/blender/codec.py: gzip, byte planes, differences */
function parse(buf) {
  const len = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)));
  if (head.v !== 2) throw new Error('unknown version ' + head.v);
  const B = new Uint8Array(buf); let at = 4 + len;
  const column = (A, n, k, wide) => {            // k interleaved columns of running sums; each column stored as its low bytes, then its high bytes
    for (let c = 0; c < k; c++) {
      if (wide) for (let i = 0, v = 0; i < n; i++) A[i * k + c] = v = (v + (B[at + i] | B[at + n + i] << 8)) & 65535;
      else for (let i = 0, v = 0; i < n; i++) A[i * k + c] = v = (v + B[at + i]) & 255;
      at += wide ? n * 2 : n;
    }
    return A;
  };
  return head.meshes.map((m) => {
    const n = m.n, pos = column(new Float32Array(n * 3), n, 3, true), uv = column(new Float32Array(n * 2), n, 2, true);
    const nrm = new Int8Array(column(new Uint8Array(n * 3), n, 3, false).buffer), wear = column(new Uint8Array(n * 3), n, 3, false);
    for (let i = 0; i < pos.length; i++) pos[i] = m.lo[i % 3] + pos[i] / 65535 * m.ext;
    for (let i = 0; i < uv.length; i++) uv[i] = m.uo[i % 2] + uv[i] / 2048;
    const N = m.i, idx = n > 65535 ? new Uint32Array(N) : new Uint16Array(N);
    for (let i = 0, top = 0; i < N; i++) { const v = top - (B[at + i] | B[at + N + i] << 8 | B[at + 2 * N + i] << 16 | B[at + 3 * N + i] << 24); idx[i] = v; if (v >= top) top = v + 1; }
    at += N * 4;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aWear', new THREE.BufferAttribute(wear, 3, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return { part: m.part, mat: m.mat, geo: g };
  });
}

/** THREE groups per part, laid out like Builder.build(): each part's origin moves to its pivot */
export function buildModel(meshes, M, pivots = {}) {
  const root = new THREE.Group(), groups = { body: root };
  for (const { part, mat, geo } of meshes) {
    let g = groups[part]; const pv = pivots[part];
    if (!g) { g = groups[part] = new THREE.Group(); g.name = part; if (pv) g.position.copy(pv); root.add(g); }
    const q = geo.clone(); if (pv) q.translate(-pv.x, -pv.y, -pv.z);
    const m = new THREE.Mesh(q, M[mat]);
    m.layers.set(1); m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
    g.add(m);
  }
  return groups;
}
