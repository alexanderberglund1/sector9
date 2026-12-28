// Baked global illumination: an irradiance volume of L1 SH probes.
// Probes capture the direct-lit scene (shadowed bake lights + emissives) via 6 tiny
// cube faces rendered into an atlas; SH projection happens on the CPU after a single
// readback per batch. A second pass re-captures with bounce 1 applied (2 bounces).
import * as THREE from 'three';
import { shadowSeesProxies } from './lightpatch.js';
import { SHARED } from './materials.js';
import { W, D, ZONES, AIR, DOOR, DOOR_H } from '../world/level.js';

const GI_VERSION = 9;
const TILE = 16;
const ATLAS = 512;
const PER_ATLAS = Math.floor((ATLAS / TILE) * (ATLAS / TILE) / 6);
const BAKE_LIGHTS = 8;
const GI_MULTI_BOUNCE = 1.45;

const FACES = [
  [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)],
  [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)],
  [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)],
  [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)],
  [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)],
  [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1)],
];

export class GIVolume {
  constructor(level) {
    this.level = level;
    this.spacing = new THREE.Vector3(2, 1.55, 2);
    this.origin = new THREE.Vector3(0.5, 0.35, 0.5);
    this.nx = Math.ceil(W / 2); this.ny = 6; this.nz = Math.ceil(D / 2);
    this.count = this.nx * this.ny * this.nz;
    this._buildTables();
  }

  _buildTables() {
    // direction + solid angle per texel per face
    this.dirs = new Float32Array(6 * TILE * TILE * 3);
    this.wts = new Float32Array(6 * TILE * TILE);
    let k = 0, sum = 0;
    for (let f = 0; f < 6; f++) {
      const F = FACES[f][0], U0 = FACES[f][1];
      const R = new THREE.Vector3().crossVectors(F, U0).normalize();
      const U = new THREE.Vector3().crossVectors(R, F).normalize();
      for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
        const u = ((i + 0.5) / TILE) * 2 - 1, v = ((j + 0.5) / TILE) * 2 - 1;
        const d = new THREE.Vector3().copy(F).addScaledVector(R, u).addScaledVector(U, v);
        const l2 = d.lengthSq();
        d.normalize();
        this.dirs[k * 3] = d.x; this.dirs[k * 3 + 1] = d.y; this.dirs[k * 3 + 2] = d.z;
        const w = (4 / (TILE * TILE)) / Math.pow(l2, 1.5);
        this.wts[k] = w; sum += w; k++;
      }
    }
    // normalize to exactly 4π
    const s = (4 * Math.PI) / sum;
    for (let i = 0; i < this.wts.length; i++) this.wts[i] *= s;
  }

  probePos(ix, iy, iz, out = new THREE.Vector3()) {
    return out.set(this.origin.x + ix * this.spacing.x, this.origin.y + iy * this.spacing.y, this.origin.z + iz * this.spacing.z);
  }

  _valid(p) {
    const L = this.level;
    const x = Math.floor(p.x), z = Math.floor(p.z), c = L.cell(x, z);
    if (c !== AIR && c !== DOOR) return false;
    const top = c === DOOR ? DOOR_H : ZONES[L.zoneOf(x, z)].h;
    if (p.y > top - 0.12) return false;
    for (const b of L.boxesNear(p.x, p.z, 0.6)) {
      if (p.x > b.min.x - 0.08 && p.x < b.max.x + 0.08 && p.z > b.min.z - 0.08 && p.z < b.max.z + 0.08 && p.y > b.min.y - 0.08 && p.y < b.max.y + 0.08) return false;
    }
    return true;
  }

  hashKey(fixtures) {
    let s = `v${GI_VERSION}|${this.nx}x${this.ny}x${this.nz}|`;
    for (const f of fixtures) if (f.bake && !f.off) s += (f.bakeOnly ? 'u' : '') + `${f.type}${f.pos.x.toFixed(1)},${f.pos.y.toFixed(1)},${f.pos.z.toFixed(1)},${f.intensity},${f.color.getHex()};`;
    s += this.level.boxes.length;
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'gi_' + (h >>> 0).toString(16);
  }

  // ------------------------------------------------------------------ baking
  async bake(renderer, scene, lights, mats, onProgress) {
    const key = this.hashKey(lights.fixtures);
    let cached = await idbGet(key).catch(() => null);
    if (!cached) {
      // pre-baked lighting shipped with the build (public/gi/<key>.json)
      try {
        const r = await fetch(`./gi/${key}.json`);
        if (r.ok) { const arr = await r.json(); if (arr.length === this.count * 13) cached = new Float32Array(arr); }
      } catch { /* not shipped */ }
    }
    if (cached && cached.length === this.count * 13) {
      this._upload(cached);
      onProgress && onProgress(1, 'Lighting cache loaded');
      return;
    }
    // ---- probe list
    const probes = [];
    const p = new THREE.Vector3();
    for (let iz = 0; iz < this.nz; iz++) for (let iy = 0; iy < this.ny; iy++) for (let ix = 0; ix < this.nx; ix++) {
      this.probePos(ix, iy, iz, p);
      if (!this._valid(p)) continue;
      const zone = this.level.zoneAt(p.x, p.z);
      const cl = zone + ':' + Math.floor(p.x / 12) + ':' + Math.floor(p.z / 12);
      probes.push({ idx: ix + iy * this.nx + iz * this.nx * this.ny, pos: p.clone(), cl, zone });
    }
    probes.sort((a, b) => (a.cl < b.cl ? -1 : a.cl > b.cl ? 1 : 0));
    // cluster light sets
    const clusters = new Map();
    for (const pr of probes) {
      let c = clusters.get(pr.cl);
      if (!c) { c = { center: new THREE.Vector3(), n: 0, zone: pr.zone }; clusters.set(pr.cl, c); }
      c.center.add(pr.pos); c.n++;
    }
    const bakeable = lights.fixtures.filter((f) => f.bake && !f.off && !f.bakeOnly);
    for (const c of clusters.values()) {
      c.center.multiplyScalar(1 / c.n);
      const cand = bakeable.map((f) => {
        const d = f.pos.distanceTo(c.center);
        const same = f.zone === c.zone;
        const ok = same || (d < 14 && this.level.los(c.center.x, c.center.z, f.pos.x, f.pos.z, 1.5));
        return { f, d: same ? d : d + 6, ok };
      }).filter((e) => e.ok).sort((a, b) => a.d - b.d).slice(0, BAKE_LIGHTS);
      c.lights = cand.map((e) => e.f);
      c.ups = c.lights.map((f) => f.companion).filter(Boolean);
    }

    // ---- bake rig. Every other shadow caster (dynamic pool, flashlight) is switched off for the
    // bake: their shadow maps would push the world shaders past 16 texture units, the programs
    // would fail to link and the probes would capture black
    const otherCasters = [];
    scene.traverse((o) => { if (o.isLight && o.castShadow) { otherCasters.push(o); o.castShadow = false; } });
    const rig = [];
    for (let i = 0; i < BAKE_LIGHTS; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 10, 1, 0.8, 2);
      l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03; l.shadow.radius = 3;
      l.shadow.camera.near = 0.1; shadowSeesProxies(l);
      scene.add(l); scene.add(l.target); rig.push(l);
    }
    const rigUp = [];
    for (let i = 0; i < BAKE_LIGHTS; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 10, 1, 0.8, 2);
      l.castShadow = false; scene.add(l); scene.add(l.target); rigUp.push(l);
    }
    const lampMats = ['lampWhite', 'lampSodium', 'lampRed', 'lampCold', 'lampGreen'].map((k) => mats[k]);
    const lampSave = lampMats.map((m) => m.emissiveIntensity);
    lampMats.forEach((m) => (m.emissiveIntensity *= 0.35));
    lights.setPoolEnabled(false);
    const cam = new THREE.PerspectiveCamera(90, 1, 0.04, 60);
    const atlas = new THREE.WebGLRenderTarget(ATLAS, ATLAS, { type: THREE.FloatType, depthBuffer: true, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    atlas.scissorTest = true;
    const buf = new Float32Array(ATLAS * ATLAS * 4);
    const result = new Float32Array(this.count * 13); // A(3) Bx(3) By(3) Bz(3) valid(1)
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    const prevAmb = SHARED.giAmbient.value.clone();
    SHARED.giAmbient.value.setRGB(0, 0, 0);

    const total = probes.length * 2;
    let done = 0;
    for (let bounce = 0; bounce < 2; bounce++) {
      // the second capture sees the first bounce; scaling it stands in for the bounces we do not
      // bake (enclosed rooms keep most of their light: sum of r^n ~ 1/(1 - r) for wall albedo r)
      SHARED.giStrength.value = bounce === 0 ? 0 : GI_MULTI_BOUNCE;
      let curCl = null;
      for (let start = 0; start < probes.length; start += PER_ATLAS) {
        const batch = probes.slice(start, start + PER_ATLAS);
        renderer.setRenderTarget(atlas);
        renderer.setClearColor(0x000000, 1);
        batch.forEach((pr, bi) => {
          if (pr.cl !== curCl) {
            curCl = pr.cl;
            const ls = clusters.get(curCl).lights;
            rig.forEach((l, i) => {
              const f = ls[i];
              if (!f) { l.intensity = 0; return; }
              l.position.copy(f.pos); l.target.position.copy(f.pos).add(f.dir); l.target.updateMatrixWorld();
              l.color.copy(f.color); l.intensity = f.intensity; l.angle = f.angle; l.penumbra = f.penumbra; l.distance = f.range;
              l.shadow.camera.far = f.range; l.shadow.camera.updateProjectionMatrix();
            });
            const ups = clusters.get(curCl).ups;
            rigUp.forEach((l, i) => {
              const f = ups[i];
              if (!f) { l.intensity = 0; return; }
              l.position.copy(f.pos); l.target.position.copy(f.pos).add(f.dir); l.target.updateMatrixWorld();
              l.color.copy(f.color); l.intensity = f.intensity; l.angle = f.angle; l.penumbra = 1; l.distance = f.range;
            });
            renderer.shadowMap.needsUpdate = true;
          }
          for (let f = 0; f < 6; f++) {
            const slot = bi * 6 + f;
            const tx = (slot % (ATLAS / TILE)) * TILE, ty = Math.floor(slot / (ATLAS / TILE)) * TILE;
            atlas.viewport.set(tx, ty, TILE, TILE); atlas.scissor.set(tx, ty, TILE, TILE);
            renderer.setRenderTarget(atlas);
            cam.position.copy(pr.pos); cam.up.copy(FACES[f][1]);
            cam.lookAt(pr.pos.x + FACES[f][0].x, pr.pos.y + FACES[f][0].y, pr.pos.z + FACES[f][0].z);
            cam.updateMatrixWorld();
            renderer.clear(true, true, false);
            renderer.render(scene, cam);
          }
        });
        renderer.readRenderTargetPixels(atlas, 0, 0, ATLAS, ATLAS, buf);
        batch.forEach((pr, bi) => this._project(buf, bi, result, pr.idx));
        done += batch.length;
        onProgress && onProgress(done / total, `Baking global illumination — bounce ${bounce + 1}/2`);
        await new Promise((r) => setTimeout(r, 0));
      }
      this._upload(result);
    }

    // ---- restore
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    renderer.shadowMap.needsUpdate = true;
    rig.forEach((l) => { scene.remove(l); scene.remove(l.target); l.shadow.map?.dispose(); l.dispose(); });
    rigUp.forEach((l) => { scene.remove(l); scene.remove(l.target); l.dispose(); });
    lampMats.forEach((m, i) => (m.emissiveIntensity = lampSave[i]));
    atlas.dispose();
    SHARED.giAmbient.value.copy(prevAmb);
    lights.setPoolEnabled(true);
    otherCasters.forEach((o) => { o.castShadow = true; });
    idbSet(key, result).catch(() => {});
  }

  _project(buf, bi, out, idx) {
    const Y0 = 0.282095, Y1 = 0.488603;
    let a0 = 0, a1 = 0, a2 = 0, x0 = 0, x1 = 0, x2 = 0, y0 = 0, y1 = 0, y2 = 0, z0 = 0, z1 = 0, z2 = 0;
    const per = ATLAS / TILE;
    for (let f = 0; f < 6; f++) {
      const slot = bi * 6 + f;
      const tx = (slot % per) * TILE, ty = Math.floor(slot / per) * TILE;
      for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
        const k = f * TILE * TILE + j * TILE + i;
        const o = ((ty + j) * ATLAS + (tx + i)) * 4;
        let r = buf[o], g = buf[o + 1], b = buf[o + 2];
        // clamp extreme texels (direct view of lamps) to avoid ringing
        const m = Math.max(r, g, b); if (m > 40) { const s = 40 / m; r *= s; g *= s; b *= s; }
        const w = this.wts[k], dx = this.dirs[k * 3], dy = this.dirs[k * 3 + 1], dz = this.dirs[k * 3 + 2];
        const w0 = w * Y0, w1 = w * Y1;
        a0 += r * w0; a1 += g * w0; a2 += b * w0;
        x0 += r * w1 * dx; x1 += g * w1 * dx; x2 += b * w1 * dx;
        y0 += r * w1 * dy; y1 += g * w1 * dy; y2 += b * w1 * dy;
        z0 += r * w1 * dz; z1 += g * w1 * dz; z2 += b * w1 * dz;
      }
    }
    const cA = Math.PI * Y0, cB = (2 * Math.PI / 3) * Y1 * 0.85;
    const o = idx * 13;
    out[o] = a0 * cA; out[o + 1] = a1 * cA; out[o + 2] = a2 * cA;
    out[o + 3] = x0 * cB; out[o + 4] = x1 * cB; out[o + 5] = x2 * cB;
    out[o + 6] = y0 * cB; out[o + 7] = y1 * cB; out[o + 8] = y2 * cB;
    out[o + 9] = z0 * cB; out[o + 10] = z1 * cB; out[o + 11] = z2 * cB;
    out[o + 12] = 1;
  }

  _upload(res) {
    // pack: T0 = L0 irradiance rgb (premultiplied by validity) + validity,
    //       T1 = luminance-normalized L1 direction vector (premultiplied)
    const n = this.count;
    const toH = THREE.DataUtils.toHalfFloat;
    const t0 = new Uint16Array(n * 4), t1 = new Uint16Array(n * 4);
    for (let i = 0; i < n; i++) {
      const o = i * 13, v = res[o + 12];
      const ar = res[o], ag = res[o + 1], ab = res[o + 2];
      const al = ar * 0.2126 + ag * 0.7152 + ab * 0.0722;
      const lum = (k) => res[o + k] * 0.2126 + res[o + k + 1] * 0.7152 + res[o + k + 2] * 0.0722;
      const inv = al > 1e-6 ? 1 / al : 0;
      t0[i * 4] = toH(ar * v); t0[i * 4 + 1] = toH(ag * v); t0[i * 4 + 2] = toH(ab * v); t0[i * 4 + 3] = toH(v);
      t1[i * 4] = toH(lum(3) * inv * v); t1[i * 4 + 1] = toH(lum(6) * inv * v); t1[i * 4 + 2] = toH(lum(9) * inv * v); t1[i * 4 + 3] = toH(v);
    }
    [['giT0', t0], ['giT1', t1]].forEach(([k, data]) => {
      const old = SHARED[k].value;
      const tex = new THREE.Data3DTexture(data, this.nx, this.ny, this.nz);
      tex.type = THREE.HalfFloatType; tex.format = THREE.RGBAFormat;
      tex.minFilter = tex.magFilter = THREE.LinearFilter;
      tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping;
      tex.unpackAlignment = 1; tex.needsUpdate = true;
      SHARED[k].value = tex;
      if (old && old.isData3DTexture && old.image.width > 1) old.dispose();
    });
    SHARED.giOrigin.value.copy(this.origin);
    SHARED.giSpacing.value.copy(this.spacing);
    SHARED.giDims.value.set(this.nx, this.ny, this.nz);
    SHARED.giStrength.value = 1;
  }
}

// ---------------------------------------------------------------- tiny IndexedDB helpers
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('sector9', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbGet(key) {
  const db = await idb();
  return new Promise((res, rej) => { const t = db.transaction('kv').objectStore('kv').get(key); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); });
}
async function idbSet(key, val) {
  const db = await idb();
  return new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(val, key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
