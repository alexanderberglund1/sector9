// Accumulates static geometry per (chunk, material) and emits merged meshes.
// UVs are box-projected from world coordinates so textures keep real-world scale
// and never stretch, regardless of prop dimensions.
import * as THREE from 'three';
import { SHADOW_PROXY_LAYER } from '../render/lightpatch.js';
import { familyKey, familyValues, familyMaterial } from '../render/family.js';

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();

/** growable typed array: a dressed hospital holds millions of numbers, too many for plain arrays */
class Grow {
  constructor(T) { this.a = new T(512); this.length = 0; }
  need(n) { if (this.length + n <= this.a.length) return; const q = new this.a.constructor(Math.max(this.length + n, this.a.length * 2)); q.set(this.a); this.a = q; }
  push2(x, y) { this.need(2); const a = this.a, n = this.length; a[n] = x; a[n + 1] = y; this.length = n + 2; }
  push3(x, y, z) { this.need(3); const a = this.a, n = this.length; a[n] = x; a[n + 1] = y; a[n + 2] = z; this.length = n + 3; }
  push(x) { this.need(1); this.a[this.length++] = x; }
  append(o, add = 0) { const n = o.length; this.need(n); this.a.set(o.a.subarray(0, n), this.length); if (add) for (let i = this.length; i < this.length + n; i++) this.a[i] += add; this.length += n; }
  done(T = this.a.constructor) { const r = T === this.a.constructor ? this.a.slice(0, this.length) : T.from(this.a.subarray(0, this.length)); this.a = null; return r; }
}

export class GeoBuilder {
  constructor(chunkSize = 12) {
    this.chunkSize = chunkSize;
    this.buckets = new Map(); // key -> {mat, pos:[], nrm:[], uv:[], idx:[], cast, recv}
  }

  /** stacked maps set storeyOf(y): chunks are split per storey (userData.storey) so unseen floors can be
   *  hidden. forceStorey tags everything added while it is set (the facade belongs to the roof) */
  /** vis (indoor maps): node = key of the rooms the piece touches. Rooms get their own pieces, so rooms out of
   *  sight can be hidden (visibility.js). */
  _bucket(mat, cx, cz, flags, y, node = '') {
    const st = this.storeyOf ? this.forceStorey ?? this.storeyOf(y) : 0;
    const key = mat.uuid + ':' + cx + ':' + cz + ':' + (flags.cast ? 1 : 0) + (flags.layer || 0) + ':' + (flags.size || 0) + ':' + st + ':' + node;
    let b = this.buckets.get(key);
    if (!b) {
      b = { mat, pos: new Grow(Float32Array), nrm: new Grow(Float32Array), uv: new Grow(Float32Array), idx: new Grow(Uint32Array), cast: flags.cast !== false, recv: true, layer: flags.layer || 0, name: flags.name, size: flags.size || 0, storey: st, node, place: key.slice(key.indexOf(':') + 1) + ':' + (flags.name || '') };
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
    // size class of this object (its own radius), so small props can be dropped with distance
    const rad = g.boundingBox.getSize(_v).length() * 0.5 * matrix.getMaxScaleOnAxis();
    let node = '';
    if (this.vis) {
      const e = matrix.elements, s = g.boundingBox.getSize(_v).multiplyScalar(0.5);
      const hx = Math.abs(e[0]) * s.x + Math.abs(e[4]) * s.y + Math.abs(e[8]) * s.z, hy = Math.abs(e[1]) * s.x + Math.abs(e[5]) * s.y + Math.abs(e[9]) * s.z, hz = Math.abs(e[2]) * s.x + Math.abs(e[6]) * s.y + Math.abs(e[10]) * s.z;
      node = this.vis.keyOf(c.x - hx, c.y - hy, c.z - hz, c.x + hx, c.y + hy, c.z + hz);
    }
    // size classes only where they have a draw distance: they split every material in three
    const b = this._bucket(mat, cx, cz, !this.cull ? flags : rad < 0.5 ? { ...flags, size: 1 } : rad < 2 ? { ...flags, size: 2 } : flags, c.y, node);
    const base = b.pos.length / 3;
    const inv = 1 / tile;
    const uvOff = flags.uvOffset || 0;
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      _n.fromBufferAttribute(nrm, i).applyMatrix3(_nm).normalize();
      b.pos.push3(_v.x, _v.y, _v.z);
      b.nrm.push3(_n.x, _n.y, _n.z);
      const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
      let u, w;
      if (flags.keepUV && g.attributes.uv) { u = g.attributes.uv.getX(i); w = g.attributes.uv.getY(i); }
      else if (ay >= ax && ay >= az) { u = _v.x * inv; w = (_n.y > 0 ? -_v.z : _v.z) * inv; }
      else if (ax >= az) { u = (_n.x > 0 ? -_v.z : _v.z) * inv; w = _v.y * inv; }
      else { u = (_n.z > 0 ? _v.x : -_v.x) * inv; w = _v.y * inv; }
      b.uv.push2(u + uvOff, w + (flags.uvV ?? uvOff * 0.37));
    }
    if (g.index) {
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i++) b.idx.push(ix[i] + base);
    } else {
      for (let i = 0; i < pos.count; i++) b.idx.push(base + i);
    }
  }

  /** a plain box that only throws a shadow, in place of something detailed built with cast: false */
  caster(x0, y0, z0, x1, y1, z1, matrix) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).applyMatrix4(matrix); g.computeBoundingSphere();
    (this.casters ||= []).push({ g, storey: this.storeyOf ? this.forceStorey ?? this.storeyOf(g.boundingSphere.center.y) : 0 });
  }

  /** quad with explicit corners (counter-clockwise when viewed from the front) */
  quad(p0, p1, p2, p3, normal, mat, tile = 2, flags = {}) {
    const cx = Math.floor((p0.x + p2.x) * 0.5 / this.chunkSize), cz = Math.floor((p0.z + p2.z) * 0.5 / this.chunkSize);
    let node = '';
    if (this.vis) {   // a wall, floor or ceiling belongs to the room it faces
      const m = normal, o = 0.06, x = (p0.x + p2.x) * 0.5 + m.x * o, y = (p0.y + p2.y) * 0.5 + m.y * o, z = (p0.z + p2.z) * 0.5 + m.z * o;
      const hx = Math.max(0, Math.abs(p2.x - p0.x) * 0.5 - 0.1), hy = Math.max(0, Math.abs(p2.y - p0.y) * 0.5 - 0.1), hz = Math.max(0, Math.abs(p2.z - p0.z) * 0.5 - 0.1);
      node = this.vis.keyOf(x - hx, y - hy, z - hz, x + hx, y + hy, z + hz, 0);
    }
    const b = this._bucket(mat, cx, cz, flags, (p0.y + p2.y) * 0.5, node);
    const base = b.pos.length / 3;
    const inv = 1 / tile;
    for (const p of [p0, p1, p2, p3]) {
      b.pos.push3(p.x, p.y, p.z);
      b.nrm.push3(normal.x, normal.y, normal.z);
      const ax = Math.abs(normal.x), ay = Math.abs(normal.y), az = Math.abs(normal.z);
      let u, w;
      if (ay >= ax && ay >= az) { u = p.x * inv; w = (normal.y > 0 ? -p.z : p.z) * inv; }
      else if (ax >= az) { u = (normal.x > 0 ? -p.z : p.z) * inv; w = p.y * inv; }
      else { u = (normal.z > 0 ? p.x : -p.x) * inv; w = p.y * inv; }
      b.uv.push2(u, w);
    }
    b.idx.push3(base, base + 1, base + 2); b.idx.push3(base, base + 2, base + 3);
  }

  /**
   * Emit the merged geometry. Every (material, chunk) bucket is one piece; the pieces of one
   * material become a single BatchedMesh, which still culls each chunk against the camera and
   * every shadow camera but draws all visible ones in one multi-draw call. A town map with ~150
   * materials over ~60 chunks was 2,500+ draw calls per pass this way, and draw-call bound.
   * Custom shader materials (no batching chunks) and single-piece materials stay plain meshes.
   */
  _proxyMat(side) {
    this._pm ??= {};
    return this._pm[side] ??= new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false });
  }

  /** look-alike materials (family.js): their buckets in the same place become one, with the differences in the vertices */
  _families() {
    const fams = new Map(), out = new Map();
    for (const b of this.buckets.values()) {
      if (!b.idx.length) continue;
      if (b.mat.userData.famKey === undefined) Object.defineProperty(b.mat.userData, 'famKey', { value: familyKey(b.mat), enumerable: false, configurable: true });
      const k = b.mat.userData.famKey; if (!k) continue;
      let f = fams.get(k); if (!f) fams.set(k, f = { mats: new Set(), at: new Map() });
      f.mats.add(b.mat);
      if (!f.at.has(b.place)) f.at.set(b.place, []); f.at.get(b.place).push(b);
    }
    for (const f of fams.values()) {
      if (f.mats.size < 2) continue;
      const mat = familyMaterial([...f.mats][0]);
      for (const [place, list] of f.at) {
        list.sort((a, b) => a.mat.id - b.mat.id);
        const nv = list.reduce((a, b) => a + b.pos.length / 3, 0), fa = new Uint16Array(nv * 4), fb = new Uint16Array(nv * 4), first = list[0], c = { ...first, mat, pos: new Grow(Float32Array), nrm: new Grow(Float32Array), uv: new Grow(Float32Array), idx: new Grow(Uint32Array), fa, fb };
        let at = 0;
        for (const b of list) {
          const v = familyValues(b.mat), n = b.pos.length / 3;
          for (let i = at; i < at + n; i++) for (let k = 0; k < 4; k++) { fa[i * 4 + k] = v[k]; fb[i * 4 + k] = v[k + 4]; }
          c.pos.append(b.pos); c.nrm.append(b.nrm); c.uv.append(b.uv); c.idx.append(b.idx, at); at += n;
          out.set(b, null);
        }
        out.set(first, c);
      }
    }
    if (out.size) { const all = [...this.buckets.values()]; this.buckets = new Map(all.map((b, i) => [i, out.has(b) ? out.get(b) : b]).filter(([, b]) => b)); }
  }

  build(parent) {
    if (this.families) this._families();
    const meshes = [], groups = new Map();
    for (const b of this.buckets.values()) {
      if (!b.idx.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(b.pos.done(), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(b.nrm.done(), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(b.uv.done(), 2));
      if (b.fa) { geo.setAttribute('aFa', new THREE.BufferAttribute(b.fa, 4, true)); geo.setAttribute('aFb', new THREE.BufferAttribute(b.fb, 4, true)); }
      const n = b.pos.length / 3;
      geo.setIndex(new THREE.BufferAttribute(b.idx.done(n > 65535 ? Uint32Array : Uint16Array), 1));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      const key = b.mat.uuid + ':' + (b.cast ? 1 : 0) + ':' + b.layer + ':' + (b.name || '') + ':' + b.size + ':' + b.storey + ':' + b.node;
      if (!groups.has(key)) groups.set(key, { b, geos: [] });
      groups.get(key).geos.push(geo);
    }
    const finish = (m, b) => {
      m.castShadow = b.cast; m.receiveShadow = b.recv;
      m.matrixAutoUpdate = false; m.updateMatrix();
      if (b.layer) m.layers.set(b.layer);
      m.userData.static = true;
      // draw distance by size class (town maps): small props past cull[0], medium past cull[1]
      if (this.cull && b.size) m.userData.cullD = this.cull[b.size - 1] + m.geometry.boundingSphere.radius;
      m.userData.size = b.size; m.userData.storey = b.storey;
      m.userData.node = b.node;
      if (this.vis) this.vis.track(b.node, m);
      if (b.name) m.name = b.name;
      parent.add(m); meshes.push(m);
    };
    // shadow casters, merged across materials: depth passes do not care about the material, so
    // one position-only proxy per 32 m cell (per face side) on the shadow-only layer replaces
    // hundreds of per-material casters in every shadow pass. Alpha-tested materials keep casting
    // themselves (their cut-outs matter in the depth pass).
    const PROXY = 32, proxies = new Map();
    const toProxy = (g, side, storey) => {
      const c = g.boundingSphere.center, key = Math.floor(c.x / PROXY) + ':' + Math.floor(c.z / PROXY) + ':' + side + ':' + storey;
      if (!proxies.has(key)) proxies.set(key, { side, storey, geos: [] });
      proxies.get(key).geos.push(g);
    };
    const selfCast = (m) => m.alphaTest > 0 || m.alphaMap || m.isShaderMaterial || this.shadowProxies === false;
    for (const { b, geos } of groups.values()) {
      if (!b.cast || b.layer) continue;
      if (selfCast(b.mat)) {
        // a room out of sight still throws shadows into the ones in sight: its cut-out casters
        // (curtains, fences) get a shadow-only twin that visibility does not touch
        if (!this.vis || !b.node) continue;
        b.cast = false;
        for (const g of geos) {
          const m = new THREE.Mesh(g, b.mat); m.castShadow = true; m.receiveShadow = false; m.layers.set(SHADOW_PROXY_LAYER);
          m.matrixAutoUpdate = false; m.updateMatrix(); m.userData.shadowProxy = true; m.userData.storey = b.storey; parent.add(m);
        }
        continue;
      }
      b.cast = false;
      const side = b.mat.shadowSide ?? b.mat.side;
      for (const g of geos) toProxy(g, side, b.storey);
    }
    for (const { g, storey } of this.casters || []) toProxy(g, THREE.FrontSide, storey);
    this.casters = null;
    for (const { side, storey, geos } of proxies.values()) {
      let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
      const pos = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let ov = 0, oi = 0;
      for (const g of geos) { pos.set(g.attributes.position.array, ov * 3); const ix = g.index.array; for (let k = 0; k < ix.length; k++) idx[oi + k] = ix[k] + ov; ov += g.attributes.position.count; oi += ix.length; }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, this._proxyMat(side));
      m.castShadow = true; m.receiveShadow = false; m.layers.set(SHADOW_PROXY_LAYER);
      m.matrixAutoUpdate = false; m.updateMatrix(); m.userData.shadowProxy = true; m.userData.storey = storey;
      parent.add(m);
    }
    for (const { b, geos } of groups.values()) {
      const batchable = this.batching === true && geos.length > 1 && !b.mat.isShaderMaterial && !b.mat.transparent;   // off: see below
      if (!batchable) { for (const g of geos) finish(new THREE.Mesh(g, b.mat), b); continue; }
      let nv = 0, ni = 0;
      for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
      const bm = new THREE.BatchedMesh(geos.length, nv, ni, b.mat);
      bm.sortObjects = true;   // front to back: cheaper overdraw
      for (const g of geos) { bm.addInstance(bm.addGeometry(g)); g.dispose(); }
      bm.computeBoundingSphere(); bm.computeBoundingBox();
      finish(bm, b);
    }
    if (this.hlod) this._buildHLOD(meshes, parent);
    this.buckets.clear();
    return meshes;
  }

  /**
   * Far copies: the medium and large pieces of each material merged again over HLOD-cell areas
   * (HLOD cells). A cell away from the camera draws its merged copy instead of its pieces: the
   * same triangles, so the swap is invisible, but a fraction of the draw calls. Small props get
   * their own far groups so they keep the same draw distance on both sides of the swap.
   */
  _buildHLOD(meshes, parent) {
    const C = this.hlod.cell, groups = new Map(), cells = new Map();
    const cellOf = (x, z) => { const k = Math.floor(x / C) + ':' + Math.floor(z / C); if (!cells.has(k)) cells.set(k, { x0: Math.floor(x / C) * C, z0: Math.floor(z / C) * C, near: [], far: [] }); return cells.get(k); };
    for (const m of meshes) {
      if (m.isBatchedMesh || m.name) continue;
      const c = m.geometry.boundingSphere.center, cell = cellOf(c.x, c.z);
      cell.near.push(m);
      // small props merge in their own far group, which keeps their draw distance
      const sz = m.userData.size === 1 ? 1 : 0;
      const key = cell.x0 + ':' + cell.z0 + ':' + m.material.uuid + ':' + (m.castShadow ? 1 : 0) + ':' + m.layers.mask + ':' + sz + ':' + (m.userData.node || '');
      if (!groups.has(key)) groups.set(key, { cell, src: m, geos: [], sz });
      groups.get(key).geos.push(m.geometry);
    }
    for (const { cell, src, geos, sz } of groups.values()) {
      let geo;
      if (geos.length === 1) geo = geos[0];
      else {
        let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
        const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
        const fam = geos[0].attributes.aFa ? [new Uint16Array(nv * 4), new Uint16Array(nv * 4)] : null;
        let ov = 0, oi = 0;
        for (const g of geos) {
          if (fam) { fam[0].set(g.attributes.aFa.array, ov * 4); fam[1].set(g.attributes.aFb.array, ov * 4); }
          pos.set(g.attributes.position.array, ov * 3); nrm.set(g.attributes.normal.array, ov * 3); uv.set(g.attributes.uv.array, ov * 2);
          const ix = g.index.array; for (let k = 0; k < ix.length; k++) idx[oi + k] = ix[k] + ov;
          ov += g.attributes.position.count; oi += ix.length;
        }
        geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
        if (fam) { geo.setAttribute('aFa', new THREE.BufferAttribute(fam[0], 4, true)); geo.setAttribute('aFb', new THREE.BufferAttribute(fam[1], 4, true)); }
        geo.computeBoundingSphere(); geo.computeBoundingBox();
      }
      const m = new THREE.Mesh(geo, src.material);
      m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.layers.mask = src.layers.mask;
      m.matrixAutoUpdate = false; m.updateMatrix(); m.userData.static = true; m.userData.hlodFar = true; m.visible = false;
      if (sz && this.cull) m.userData.farCullD = this.cull[0] + geo.boundingSphere.radius;
      if (this.vis) this.vis.track(src.userData.node, m);
      parent.add(m); cell.far.push(m);
    }
    this.hlodCells = [...cells.values()].filter((c) => c.far.length);
  }
}
