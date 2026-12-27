// Accumulates static geometry per (chunk, material) and emits merged meshes.
// UVs are box-projected from world coordinates so textures keep real-world scale
// and never stretch, regardless of prop dimensions.
import * as THREE from 'three';

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();

export class GeoBuilder {
  constructor(chunkSize = 12) {
    this.chunkSize = chunkSize;
    this.buckets = new Map(); // key -> {mat, pos:[], nrm:[], uv:[], idx:[], cast, recv}
  }

  _bucket(mat, cx, cz, flags) {
    const key = mat.uuid + ':' + cx + ':' + cz + ':' + (flags.cast ? 1 : 0) + (flags.layer || 0);
    let b = this.buckets.get(key);
    if (!b) {
      b = { mat, pos: [], nrm: [], uv: [], idx: [], cast: flags.cast !== false, recv: true, layer: flags.layer || 0, name: flags.name };
      this.buckets.set(key, b);
    }
    return b;
  }

  /** add geometry transformed by matrix with box-projected world UVs (tile = meters per texture repeat) */
  add(geo, matrix, mat, tile = 2, flags = {}) {
    const g = geo.index ? geo : geo;
    const pos = g.attributes.position, nrm = g.attributes.normal;
    _nm.getNormalMatrix(matrix);
    // chunk by world-space center of the geometry
    if (!g.boundingBox) g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(matrix);
    const cx = Math.floor(c.x / this.chunkSize), cz = Math.floor(c.z / this.chunkSize);
    const b = this._bucket(mat, cx, cz, flags);
    const base = b.pos.length / 3;
    const inv = 1 / tile;
    const uvOff = flags.uvOffset || 0;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      _n.fromBufferAttribute(nrm, i).applyMatrix3(_nm).normalize();
      b.pos.push(_v.x, _v.y, _v.z);
      b.nrm.push(_n.x, _n.y, _n.z);
      const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
      let u, w;
      if (flags.keepUV && g.attributes.uv) { u = g.attributes.uv.getX(i); w = g.attributes.uv.getY(i); }
      else if (ay >= ax && ay >= az) { u = _v.x * inv; w = (_n.y > 0 ? -_v.z : _v.z) * inv; }
      else if (ax >= az) { u = (_n.x > 0 ? -_v.z : _v.z) * inv; w = _v.y * inv; }
      else { u = (_n.z > 0 ? _v.x : -_v.x) * inv; w = _v.y * inv; }
      b.uv.push(u + uvOff, w + uvOff * 0.37);
    }
    if (g.index) {
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i++) b.idx.push(ix[i] + base);
    } else {
      for (let i = 0; i < pos.count; i++) b.idx.push(base + i);
    }
  }

  /** quad with explicit corners (counter-clockwise when viewed from the front) */
  quad(p0, p1, p2, p3, normal, mat, tile = 2, flags = {}) {
    const cx = Math.floor((p0.x + p2.x) * 0.5 / this.chunkSize), cz = Math.floor((p0.z + p2.z) * 0.5 / this.chunkSize);
    const b = this._bucket(mat, cx, cz, flags);
    const base = b.pos.length / 3;
    const inv = 1 / tile;
    for (const p of [p0, p1, p2, p3]) {
      b.pos.push(p.x, p.y, p.z);
      b.nrm.push(normal.x, normal.y, normal.z);
      const ax = Math.abs(normal.x), ay = Math.abs(normal.y), az = Math.abs(normal.z);
      let u, w;
      if (ay >= ax && ay >= az) { u = p.x * inv; w = (normal.y > 0 ? -p.z : p.z) * inv; }
      else if (ax >= az) { u = (normal.x > 0 ? -p.z : p.z) * inv; w = p.y * inv; }
      else { u = (normal.z > 0 ? p.x : -p.x) * inv; w = p.y * inv; }
      b.uv.push(u, w);
    }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  build(parent) {
    const meshes = [];
    for (const b of this.buckets.values()) {
      if (!b.idx.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      const n = b.pos.length / 3;
      geo.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      const m = new THREE.Mesh(geo, b.mat);
      m.castShadow = b.cast; m.receiveShadow = b.recv;
      m.matrixAutoUpdate = false; m.updateMatrix();
      if (b.layer) m.layers.set(b.layer);
      m.userData.static = true;
      if (b.name) m.name = b.name;
      parent.add(m);
      meshes.push(m);
    }
    this.buckets.clear();
    return meshes;
  }
}
