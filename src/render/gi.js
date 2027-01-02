// Baked global illumination: an irradiance volume of L1 SH probes.
// Probes capture the direct-lit scene (shadowed bake lights + emissives) via 6 tiny
// cube faces rendered into an atlas; SH projection happens on the CPU after a single
// readback per batch. A second pass re-captures with bounce 1 applied (2 bounces).
import * as THREE from 'three';
import { shadowSeesProxies } from './lightpatch.js';
import { SHARED, FEATURES } from './materials.js';
import { W, D, ZONES, AIR, DOOR, DOOR_H, WINDOW } from '../world/level.js';

const GI_VERSION = 10;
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
    if (level.multi) {
      // stacked floors: the volume spans every storey. Rows stay on the 1.55 m lattice from the lowest
      // floor, so with 4.65 m floor-to-floor each storey gets its own rows and the slab row between
      // them is invalid (validity-weighted filtering then never blends light through a floor)
      let top = 0; for (const zn of ZONES) top = Math.max(top, level.base[zn.f || 0] + (zn.sky ? Math.min(zn.h, 5) : zn.h));
      let low = level.base[0];
      if (level.relief) { top = 0; for (const zn of ZONES) { const r = zn.ramp, l = zn.lift || 0; low = Math.min(low, r ? Math.min(r.y0 || 0, r.y1) : l); top = Math.max(top, zn.sky ? (r ? Math.max(r.y0 || 0, r.y1) : l) + 3.2 : zn.h); } }
      this.origin.y = low + 0.35;
      this.ny = Math.ceil((top - low) / this.spacing.y) + 1;
    }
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

  /** open:true ignores props, so a point buried in furniture still counts as room air */
  _valid(p, open = false) {
    const L = this.level;
    if (L.multi) {
      const x = Math.floor(p.x), z = Math.floor(p.z), s = L.spanAt(x, z, p.y, p.x, p.z);
      if (!s || p.y > s[1] - 0.12) return false;
      if (s[3]) return p.y >= L.base[L.F - 1];   // open air past the parapet: only the rows the roof blends with
      if (L.cell(x, z, s[2]) === WINDOW) return false;   // not in a window opening
      if (open) return true;
      for (const b of L.boxesNear(p.x, p.z, 0.6)) {
        if (p.x > b.min.x - 0.08 && p.x < b.max.x + 0.08 && p.z > b.min.z - 0.08 && p.z < b.max.z + 0.08 && p.y > b.min.y - 0.08 && p.y < b.max.y + 0.08) return false;
      }
      return true;
    }
    const x = Math.floor(p.x), z = Math.floor(p.z), c = L.cell(x, z);
    if (c !== AIR && c !== DOOR) return false;
    const top = c === DOOR ? DOOR_H : ZONES[L.zoneOf(x, z)].h;
    if (p.y > top - 0.12) return false;
    if (open) return true;
    for (const b of L.boxesNear(p.x, p.z, 0.6)) {
      if (p.x > b.min.x - 0.08 && p.x < b.max.x + 0.08 && p.z > b.min.z - 0.08 && p.z < b.max.z + 0.08 && p.y > b.min.y - 0.08 && p.y < b.max.y + 0.08) return false;
    }
    return true;
  }

  /** can a probe (cluster) see a fixture: 2D grid sight, or true 3D on stacked floors */
  _see(a, f) {
    const L = this.level;
    return L.multi ? L.los3(a.x, a.y, a.z, f.x, f.y - 0.15, f.z) : L.los(a.x, a.z, f.x, f.z, 1.5);
  }

  hashKey(fixtures) {
    let s = `v${GI_VERSION}|${this.nx}x${this.ny}x${this.nz}|`;
    for (const f of fixtures) if (f.bake && !f.off) s += (f.bakeOnly ? 'u' : '') + `${f.type}${f.pos.x.toFixed(1)},${f.pos.y.toFixed(1)},${f.pos.z.toFixed(1)},${f.intensity},${f.color.getHex()};`;
    s += this.level.boxes.length;
    const A = (this.level.map.outdoor || this.level.openSky) && this.level.map.atmosphere;   // outdoor: sky and moon are baked too
    if (this.level.relief) { let t = 0; for (const c of this.level.capY) t = (t * 31 + (c === Infinity ? 7 : Math.round(c * 20))) | 0; for (const zn of ZONES) for (const v of [zn.x0, zn.z0, zn.x1, zn.z1, Math.round((zn.lift || 0) * 20)]) t = (t * 31 + v) | 0; s += '|r' + t; }
    if (A) s += '|sky2' + JSON.stringify([A.sky, A.moonColor, A.moonIntensity]);
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'gi_' + (h >>> 0).toString(16);
  }

  /** probe list and the bake light set of each probe cluster (shared by the bake and power tinting) */
  _clusters(lights) {
    const probes = [];
    const p = new THREE.Vector3();
    for (let iz = 0; iz < this.nz; iz++) for (let iy = 0; iy < this.ny; iy++) for (let ix = 0; ix < this.nx; ix++) {
      this.probePos(ix, iy, iz, p);
      if (!this._valid(p)) continue;
      const zone = this.level.zoneAt(p.x, p.z, p.y);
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
        const ok = same || (d < 14 && this._see(c.center, f.pos));
        return { f, d: same ? d : d + 6, ok };
      }).filter((e) => e.ok).sort((a, b) => a.d - b.d).slice(0, BAKE_LIGHTS);
      c.lights = cand.map((e) => e.f);
      c.ups = c.lights.map((f) => f.companion).filter(Boolean);
    }

    return { probes, clusters };
  }

  // ------------------------------------------------------------------ zone power
  // The bake stores light from every fixture summed together. When a zone loses power the
  // probes are re-tinted on the CPU: each probe's colour is scaled by how much of its bake
  // light came from fixtures that are still powered (weights from the same cluster light sets
  // the bake used: inverse square, range and cone, softened because bounce light spreads).
  _prepPower(lights) {
    const { probes, clusters } = this._clusters(lights);
    const K = BAKE_LIGHTS * 2, n = this.count;
    const fi = new Map(lights.fixtures.map((f, i) => [f, i]));
    this._pIdx = new Int32Array(n * K).fill(-1);
    this._pW = new Float32Array(n * K * 3);
    this._pZone = new Int16Array(n).fill(-1);
    const v = new THREE.Vector3();
    for (const pr of probes) {
      const c = clusters.get(pr.cl), set = [...c.lights, ...c.ups];
      this._pZone[pr.idx] = pr.zone;
      set.forEach((f, k) => {
        v.subVectors(pr.pos, f.pos);
        const d = Math.max(v.length(), 1e-3), R = f.range * 1.6;
        if (d > R) return;
        const fall = (1 - (d / R) ** 4) ** 2 / Math.max(d * d, 0.3);
        const cosT = v.dot(f.dir) / d, co = Math.cos(f.angle), ci = Math.cos(f.angle * (1 - f.penumbra));
        const cone = 0.25 + 0.75 * THREE.MathUtils.smoothstep(cosT, co, Math.max(ci, co + 1e-3));
        const w = f.intensity * fall * cone, o = (pr.idx * K + k);
        this._pIdx[o] = fi.get(f);
        this._pW[o * 3] = w * f.color.r; this._pW[o * 3 + 1] = w * f.color.g; this._pW[o * 3 + 2] = w * f.color.b;
      });
    }
    for (const [i, zone] of this._filled || []) this._pZone[i] = zone;
    this._K = K;
    // standby fittings are not in the bake: their bounce light is added on the fly. The scale
    // comes from the bake itself: the median ratio of baked irradiance to summed light weight
    const ratios = [];
    for (const pr of probes) {
      let sw = 0;
      for (let k = 0; k < K; k++) { const o = pr.idx * K + k; if (this._pIdx[o] >= 0) sw += this._pW[o * 3] * 0.2126 + this._pW[o * 3 + 1] * 0.7152 + this._pW[o * 3 + 2] * 0.0722; }
      const b = this._base, o = pr.idx * 13, bl = b[o] * 0.2126 + b[o + 1] * 0.7152 + b[o + 2] * 0.0722;
      if (sw > 1e-4 && bl > 1e-5) ratios.push(bl / sw);
    }
    ratios.sort((a, b) => a - b);
    this._kAdd = ratios.length ? ratios[ratios.length >> 1] : 0;
    const S = lights.fixtures.filter((f) => f.standby || f.added);
    const SK = 4, day = this._day = this.level.relief ? new Float32Array(n) : null;   // daylight: a power cut takes the lamps, not the sky
    if (day) for (const pr of probes) { day[pr.idx] = ZONES[pr.zone]?.sky ? 1 : 0.2; for (const f of S) f.gk = f.added ? 0.10 : 0; }
    this._sIdx = new Int32Array(n * SK).fill(-1); this._sW = new Float32Array(n * SK * 3); this._SK = SK;
    for (const pr of probes) {
      const cand = [];
      for (const f of S) {
        v.subVectors(pr.pos, f.pos);
        const d = Math.max(v.length(), 1e-3), R = f.range * 1.6;
        if (d > R) continue;
        if (f.added ? !this._see(pr.pos, f.pos) : f.zone !== pr.zone && !(d < 14 && this._see(pr.pos, f.pos))) continue;
        const fall = (1 - (d / R) ** 4) ** 2 / Math.max(d * d, 0.3);
        const cosT = v.dot(f.dir) / d, co = Math.cos(f.angle), ci = Math.cos(f.angle * (1 - f.penumbra));
        const w = f.intensity * fall * (0.25 + 0.75 * THREE.MathUtils.smoothstep(cosT, co, Math.max(ci, co + 1e-3)));
        cand.push([w, f]);
      }
      cand.sort((a, b) => b[0] - a[0]);
      cand.slice(0, SK).forEach(([w, f], k) => {
        const o = pr.idx * SK + k;
        this._sIdx[o] = fi.get(f);
        this._sW[o * 3] = w * f.color.r; this._sW[o * 3 + 1] = w * f.color.g; this._sW[o * 3 + 2] = w * f.color.b;
      });
    }
  }

  /** re-tint the volume from each fixture's current circuit power (f.power, set by Lights.update) */
  /** the sight-line work for zone power, done while loading (it is only needed once the power first changes) */
  warmPower(lights) { if (this._base && !this._pIdx) this._prepPower(lights); }

  applyPower(lights) {
    if (!this._base) return;
    if (!this._pIdx) this._prepPower(lights);
    const n = this.count, K = this._K, SK = this._SK, F = lights.fixtures, base = this._base;
    const zoneMains = new Map();
    for (const f of F) if (!f.battery && !zoneMains.has(f.zone)) zoneMains.set(f.zone, f.power ?? 1);
    const toH = THREE.DataUtils.toHalfFloat, t0 = SHARED.giT0.value.image.data;
    for (let i = 0; i < n; i++) {
      const o = i * 13, vld = base[o + 12];
      if (!vld) continue;
      let sr = 0, sg = 0, sb = 0, pr = 0, pg = 0, pb = 0;
      for (let k = 0; k < K; k++) {
        const j = this._pIdx[i * K + k]; if (j < 0) continue;
        const w = (i * K + k) * 3, pw = F[j].power ?? 1;
        sr += this._pW[w]; sg += this._pW[w + 1]; sb += this._pW[w + 2];
        pr += this._pW[w] * pw; pg += this._pW[w + 1] * pw; pb += this._pW[w + 2] * pw;
      }
      const zf = zoneMains.get(this._pZone[i]) ?? 1;
      let tr = sr > 1e-6 ? pr / sr : zf, tg = sg > 1e-6 ? pg / sg : zf, tb = sb > 1e-6 ? pb / sb : zf;
      if (this._day) { const d = this._day[i]; tr = d + (1 - d) * tr; tg = d + (1 - d) * tg; tb = d + (1 - d) * tb; }
      let ar = 0, ag = 0, ab = 0;
      for (let k = 0; k < SK; k++) {
        const j = this._sIdx[i * SK + k]; if (j < 0) break;
        const pw = (F[j].power ?? 1) * (F[j].gk ? F[j].gk / (this._kAdd || 1) : 1) || 0; if (pw <= 0) continue;
        const w = (i * SK + k) * 3;
        ar += this._sW[w] * pw; ag += this._sW[w + 1] * pw; ab += this._sW[w + 2] * pw;
      }
      const ka = this._kAdd;
      t0[i * 4] = toH((base[o] * tr + ar * ka) * vld); t0[i * 4 + 1] = toH((base[o + 1] * tg + ag * ka) * vld); t0[i * 4 + 2] = toH((base[o + 2] * tb + ab * ka) * vld);
    }
    SHARED.giT0.value.needsUpdate = true;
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
    // ?gi=off: skip the bake (layout previews; indirect light is missing)
    if (!cached && new URLSearchParams(location.search).get('gi') === 'off') cached = new Float32Array(this.count * 13);
    if (cached && cached.length === this.count * 13) {
      this._upload(cached);
      onProgress && onProgress(1, 'Lighting cache loaded');
      return;
    }
    const { probes, clusters } = this._clusters(lights);

    // ---- bake rig. Every other shadow caster (dynamic pool, flashlight) is switched off for the
    // bake: their shadow maps would push the world shaders past 16 texture units, the programs
    // would fail to link and the probes would capture black
    const otherCasters = [], kept = [];
    scene.traverse((o) => {
      if (!o.isLight || !o.castShadow) return;
      // the moon stays (shadowed sky light is most of an outdoor bake), fitted to the whole map
      if (o.userData.bakeKeep) { kept.push(o); o.userData.bakeFit?.(true); return; }
      otherCasters.push(o); o.castShadow = false;
    });
    const rig = [];
    for (let i = 0; i < BAKE_LIGHTS; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 10, 1, 0.8, 2);
      l.castShadow = i < BAKE_LIGHTS - kept.length - (FEATURES.rain ? 1 : 0);   // stay within 16 texture units
      l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03; l.shadow.radius = 3;
      l.shadow.camera.near = 0.1; shadowSeesProxies(l);
      scene.add(l); scene.add(l.target); rig.push(l);
    }
    const rigUp = [];
    for (let i = 0; i < BAKE_LIGHTS; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 10, 1, 0.8, 2);
      l.castShadow = false; scene.add(l); scene.add(l.target); rigUp.push(l);
    }
    const lampMats = [...['lampWhite', 'lampSodium', 'lampRed', 'lampCold', 'lampGreen'].map((k) => mats[k]), ...lights.lampMats];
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
      // outdoors most light escapes to the sky, so the second capture is not scaled up
      const open = (zi) => this.level.map.outdoor || (this.level.openSky && (zi < 0 || !!ZONES[zi].sky));
      SHARED.giStrength.value = 0;
      let curCl = null;
      for (let start = 0; start < probes.length; start += PER_ATLAS) {
        const batch = probes.slice(start, start + PER_ATLAS);
        renderer.setRenderTarget(atlas);
        renderer.setClearColor(0x000000, 1);
        batch.forEach((pr, bi) => {
          if (pr.cl !== curCl) {
            curCl = pr.cl;
            if (bounce) SHARED.giStrength.value = open(pr.zone) ? 1.0 : GI_MULTI_BOUNCE;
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
    kept.forEach((o) => o.userData.bakeFit?.(false));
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

  /** the packed L0 texture (debug/tests) */
  get texture0() { return SHARED.giT0.value; }

  /** Probes buried in tall furniture hold no light. Where a shelf swallows all eight probes round a
   * surface it would go black, so they take the mean of their neighbours in the same room, at a low
   * validity: real probes still decide wherever there is one. */
  _fillCovered(src) {
    const res = new Float32Array(src), L = this.level, p = new THREE.Vector3(), S = 13, { nx, ny, nz } = this;
    this._filled = [];
    let todo = [];
    for (let iz = 0; iz < nz; iz++) for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      const i = ix + iy * nx + iz * nx * ny;
      if (src[i * S + 12]) continue;
      this.probePos(ix, iy, iz, p);
      if (this._valid(p, true)) todo.push([i, ix, iy, iz, L.zoneAt(p.x, p.z, p.y)]);
    }
    for (let pass = 0; pass < 3 && todo.length; pass++) {
      const done = [], left = [];
      for (const t of todo) {
        const [, ix, iy, iz, zone] = t, sum = new Float32Array(12); let w = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = ix + dx, y = iy + dy, z = iz + dz;
          if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue;
          const o = (x + y * nx + z * nx * ny) * S;
          if (!res[o + 12] || L.zoneAt(this.origin.x + x * this.spacing.x, this.origin.z + z * this.spacing.z, this.origin.y + y * this.spacing.y) !== zone) continue;
          const k = 1 / (dx * dx + dy * dy * 2 + dz * dz); w += k;
          for (let c = 0; c < 12; c++) sum[c] += res[o + c] * k;
        }
        if (w) done.push([t, sum.map((v) => v / w)]); else left.push(t);
      }
      for (const [t, v] of done) { res.set(v, t[0] * S); res[t[0] * S + 12] = 0.3; this._filled.push([t[0], t[4]]); }
      todo = left;
    }
    return res;
  }

  _upload(baked) {
    const res = this._base = this._fillCovered(baked);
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
