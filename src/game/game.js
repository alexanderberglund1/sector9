// Game orchestration: boot, loop, menus, HUD, shop, scoring, zombie callbacks,
// flashlight, environmental storytelling and Playwright test hooks.
import { loadMap, requestedMapId, MAP_INFO, DEV_MAP } from '../maps/index.js';
import * as THREE from 'three';
import { settings, saveSettings, quality, pixelRatio } from '../core/settings.js';
import { Input } from '../core/input.js';
import { Pipeline } from '../render/pipeline.js';
import { flashlightCookie, shadowSeesProxies } from '../render/lightpatch.js';
import { PlanarReflection } from '../render/reflection.js';
import { keepShared, useShared } from '../render/materials.js';
import { World } from '../world/world.js';
import { ZombieManager } from '../zombies/manager.js';
import { FlowField } from './nav.js';
import { Player } from '../player/player.js';
import { WeaponSystem, WEAPONS, WEAPON_ORDER } from '../weapons/weapons.js';
import { PARTS, FIT, partPrice } from '../weapons/attach.js';
import { loadModelFiles } from '../weapons/modelfile.js';
import { Effects, DECAL } from '../fx/effects.js';
import { Audio } from '../audio/audio.js';
import { WaveDirector, STANDARD_WAVES } from './waves.js';
import { rng } from '../world/props.js';
import { profile, loadProfile, recordRun, loadRun, saveRun, clearRun, exportCode, importCode, campaign, loadCampaign, saveCampaign, SLOTS, campaignSlot, selectSlot, deleteSlot, slotInfo, allSlots } from './save.js';
import { Mission, Radio } from '../campaign/mission.js';
import { Survivor, loadSurvivors } from '../campaign/survivor.js';
import { record, RunRecord, loadRecord, saveRecord, earned, looks, chapterDone, add as count } from './achievements.js';
import { FINISHES } from '../weapons/finishes.js';
import { swatch } from '../ui/swatch.js';
import { Armory } from '../ui/armory.js';
import { MenuStage } from '../ui/menustage.js';
import { CHAPTERS, chapterById, DIFFICULTY } from '../campaign/chapters.js';
import { CLASSES, CLASS_ORDER, TIERS, WEAPON_CLASS, unlockLevel, progress, loadProgress, saveProgress, levelFromXp, levelOf, MAX_LEVEL, computeMods } from './perks.js';

const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
/** how hard each gun is on arms and legs, on top of its damage */
const SEVER = { pistol: 0.5, pdw: 0.5, smg: 0.6, md7: 0.6, rifle: 1, r203: 1, ak: 1.15, s17: 1.4, l60: 1.1, v45: 0.6, shotgun: 1.6, dbarrel: 2.2, as20: 1.4, md12: 1.4, revolver: 1.8, lever: 2, sniper: 3, am50: 4, launcher: 2, m32: 2 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _fr = new THREE.Frustum(), _pm = new THREE.Matrix4();

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// what belongs to one map; the rest (zombies, guns, sounds, textures, menus) is shared by all of them
const PER_MAP = ['map', 'world', 'level', 'scene', 'refl', 'flow', 'player', 'fx', 'waves', 'flash', 'vmBounce', 'flashOn', 'flashI', 'flashDir', '_cast', 'stage', 'range'];
// how many maps stay in memory; the one unused for longest goes first
const KEEP_MAPS = (navigator.deviceMemory || 8) < 8 ? 2 : 3;

export class Game {
  constructor() {
    this.canvas = $('view');
    this.q = quality();
    this.input = new Input(this.canvas);
    this.input.wantLock = () => (this.state === 'playing' || this._resuming) && !this.shopOpen && document.getElementById('classes').classList.contains('hidden');
    this.mission = null;
    this.audio = new Audio();
    this.state = 'loading';
    this.time = 0; this.last = performance.now();
    this.fpsAcc = 0; this.fpsN = 0; this.fps = 0;
    this.hudCache = {};
  }

  async load() {
    const fill = $('load-fill'), label = $('load-label');
    const prog = (p, l) => { fill.style.width = (p * 100).toFixed(1) + '%'; if (l) label.textContent = l; };
    this.pipeline = new Pipeline(this.canvas);
    this.pipeline.configure(this.q, pixelRatio());
    this.pipeline.params.bright = settings.brightness;
    this.camera = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.05, 160);
    { const p = this.pipeline.params; this._params0 = { ...p, ambFog: p.ambFog.clone(), farCol: p.farCol.clone() }; }
    this._maps = new Map();   // maps built earlier, by id: going back to one is instant
    this._gunFiles = loadModelFiles(['pistol', 'smg', 'rifle', 'shotgun', 'sniper', 'revolver', 'throw', 'grenade']);   // fetched while the world builds
    loadProgress(); loadProfile(); loadCampaign(); loadRecord(profile, allSlots()); earned();   // what was done before there was a record counts at once
    this.radio = new Radio($('radio'), this.audio);
    const t0 = performance.now();
    await this._buildMap(await loadMap(requestedMapId()), prog);
    // Ctrl is crouch, so Ctrl+W (crouch-walk) is the browser's close-tab shortcut, which a page
    // cannot cancel from keydown. During a run, ask before leaving so it can be dismissed; in
    // fullscreen, Keyboard Lock (Chromium) captures the combo outright.
    addEventListener('beforeunload', (e) => {
      saveProgress(); saveRecord();
      if (this.state === 'playing' || this.state === 'paused') { e.preventDefault(); e.returnValue = ''; }
    });
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement) navigator.keyboard?.lock?.().catch(() => {});
      else navigator.keyboard?.unlock?.();
    });
    console.log('game loaded in', ((performance.now() - t0) / 1000).toFixed(1), 's');
    prog(1, 'Ready');
    this._wireUI();
    this._buildShop();
    this._wireClasses(); this.armory = new Armory(this);
    this.state = 'menu';
    this.stage.enter();
    $('loading').classList.add('hidden');
    $('menu-buttons').classList.remove('hidden');
    this._wireMenu();
    this._refreshMenu();
    this.weapons.need(Object.keys(CLASSES[progress.selected].arsenal));   // guns that only the supply terminal sells: their files come in behind the menu
    setTimeout(() => $('menu').classList.add('live'), 250);   // the stage fades up out of black
    { const q = new URLSearchParams(location.search), ch = q.get('chapter');
      if (ch && chapterById(ch)) this.openCampaign(ch);
      else if (q.get('panel') === 'survival') this._menuPanel('survival'); }
    addEventListener('resize', () => this._resize());
    this._resize();
    requestAnimationFrame(() => this._frame());
  }

  // ===================================================================== maps
  /** build a map and make it the current one; the first one also makes everything the maps share */
  async _buildMap(map, prog) {
    this.map = map; this._zctx = null;
    Object.assign(this.pipeline.params, this._params0, { ambFog: this._params0.ambFog.clone(), farCol: this._params0.farCol.clone(), bright: settings.brightness }, this.map.grade); this.pipeline.outdoor = null; this.camera.far = this.map.viewFar || 160; this.camera.updateProjectionMatrix();   // viewFar: how far the horizon lies
    this.world = new World(this.pipeline, this.q, this.map);
    await loadModelFiles(this.map.models || []);   // built into the level, so needed first
    const extra = loadModelFiles(CHAPTERS.filter((c) => c.map === this.map.id).flatMap((c) => c.models || []));   // the helicopter
    const people = Promise.all([loadSurvivors(this._people()), loadModelFiles([...new Set(CHAPTERS.filter((c) => c.map === this.map.id).flatMap((c) => c.models || []))])]);   // models: things only a chapter needs
    await this.world.build((p, l) => prog(p * 0.78, l));
    this.level = this.world.level;
    this.scene = this.world.scene;
    this.refl = new PlanarReflection(); this.refl.hide = this.world.water ? [...this.world.floorMeshes, this.world.water.mesh] : this.world.sea || this.world.rain ? [...this.world.floorMeshes, ...(this.world.sea ? [this.world.sea.mesh] : []), ...(this.world.rain?.meshes || [])] : this.world.floorMeshes;
    if (!this.zombies) {
      this.zombies = new ZombieManager(this.scene, this.q);
      await this.zombies.build((p, l) => prog(0.78 + p * 0.12, l));
      prog(0.91, 'Synthesizing audio');
      await wait(0);
      const tA = performance.now(); this.audio.synthesize(); console.log('load: audio', ((performance.now() - tA) / 1000).toFixed(1), 's');
    }
    await this.zombies.need(this.map.sea || this.map.id === 'range' ? ['drowned'] : []);
    this.zombies.scene = this.scene;
    this.audio.setLevel(this.level);
    prog(0.95, 'Arming');
    await this._gunFiles; await extra; await people;
    this.flow = new FlowField(this.level, { climb: true });
    this.player = new Player(this.level, this.camera);
    this.fx = new Effects(this.scene, this.world.texgen, this.world.mats, this.q, this.level);
    this.world.rain?.light(this.fx.flashU); this.world.sea?.light(this.fx.flashU);
    for (const f of this.world.lights.fixtures) if (f.sparks) f.onSpark = () => {   // a live cable end spits
      if (f.pos.distanceTo(this.camera.position) > 30) return;
      this.fx.sparks(f.pos); this.audio.play('imp_metal', f.pos, { vol: 0.22, ref: 1.6, rate: 2.2 + Math.random() * 0.8 });
    };
    if (this.level.sea) { this.level.sea.fx = this.fx; this.level.sea.audio = this.audio; }
    if (this.world.storm) { this.world.storm.fx = this.fx; this.world.storm.audio = this.audio; }
    if (this.level.water) { const w = this.level.water; w.fx = this.fx; w.audio = this.audio; w.movers = () => { const l = [this.player.pos]; for (const z of this.zombies.active) if (z.pos.y < w.y) l.push(z.pos); return l; }; this.fx.setWater(w); w.onDrip = (x, y, z) => { if (Math.random() < 0.6) this.audio.play('drop', new THREE.Vector3(x, y, z), { vol: 0.25 + Math.random() * 0.25, ref: 1.6, verb: 1.6 }); }; }
    this.fx.onSound = (n, p, o = {}) => this.audio.play(n, p, { vol: (o.vol ?? 1) * 0.5, ref: 1 });
    if (this.weapons) this.weapons.enter({ scene: this.scene, level: this.level, fx: this.fx, player: this.player });
    else this.weapons = new WeaponSystem({ scene: this.scene, camera: this.camera, texgen: this.world.texgen, level: this.level, zombies: this.zombies, fx: this.fx, audio: this.audio, player: this.player, looks: looks(),   // on the guns before the warm-up draws them
      hooks: { onNoGrenade: () => this.message('', this.mission ? 'NO GRENADES' : 'NO GRENADES — BUY AT THE TERMINAL', 1.5), onHit: (l) => this._onHits(l), onSerum: (w, hp) => this._onSerum(w, hp), onShot: (p, d) => this._onShot(p, d), onExplosion: (p, d) => this._onExplosion(p, d), onWorldHit: (p) => this.mission?.onImpact(p) } });
    this._flashlight();
    this.waves = new WaveDirector(this);
    this.range = this.map.Range ? new this.map.Range(this) : null;   // the firing range (dev server only)
    this._storytelling();
    this.player.onDamage = (a, from) => this._onPlayerDamage(a, from);
    this.player.onSecondWind = () => { this.message('SECOND WIND', '', 1.5); this.audio.play('heartbeat', null, { vol: 0.9 }); };
    this.applyMods();
    // zone power changes: breaker sounds where it happens, electrical ambience follows the circuits
    this.world.lights.onPower = (zi, mode, prev, instant) => {
      const L = this.world.lights, Z = this.level.map.zones;
      this.audio.powerAmbience((x, z, y) => { const m = L.zonePower(this.level.zoneAt(x, z, y)); return m === 'normal' ? 1 : m === 'flicker' ? 0.6 : 0; });
      if (instant || zi < 0) return;
      const z = Z[zi] || { x0: 0, x1: this.map.W, z0: 0, z1: this.map.D, h: 9 }, here = !Z[zi] || this.level.zoneAt(this.player.pos.x, this.player.pos.z, this.player.pos.y) === zi;
      const rank = { normal: 2, flicker: 1, dark: 0, red: 0, off: 0 };
      const down = rank[mode] < rank[prev] || (mode === 'off' && prev !== 'off'), up = rank[mode] > rank[prev];
      const at = { x: (z.x0 + z.x1) / 2, y: Math.min(3, z.h - 0.5), z: (z.z0 + z.z1) / 2 };
      if (down || up) this.audio.play(down ? 'powerDown' : 'powerUp', here ? null : at, { vol: here ? 0.75 : 1, ref: 6, occlude: false, rateVar: 0.03 });
      if (mode === 'red') this.audio.play('alarm', here ? null : at, { vol: 0.3, ref: 5, delay: 0.5 });
    };
    // warm up shaders: render one frame with everything visible
    prog(0.97, 'Compiling shaders'); await new Promise((r) => setTimeout(r, 30));
    this.player.reset(); this.player.applyCamera(0);
    this._spawnDecor();
    { const tW = performance.now(); this._render(0.016); prog(0.98); await new Promise((r) => setTimeout(r, 0)); this._warmUp(this._castWarm()); console.log('load: warm-up', ((performance.now() - tW) / 1000).toFixed(1), 's'); }
    this.stage = new MenuStage(this);
    prog(1);
  }

  /** put the current map aside, complete, so that _enterMap can bring it back */
  _leaveMap() {
    this.stage.leave();
    if (this.mission) { this.mission.dispose(); this.mission = null; }
    this.radio.clear(); this.zombies.clear(); this.boss = null; this.escort = null;
    const p = this.pipeline, b = { shared: keepShared(), params: { ...p.params, ambFog: p.params.ambFog.clone(), farCol: p.params.farCol.clone() }, outdoor: p.outdoor };
    for (const k of PER_MAP) b[k] = this[k];
    this._maps.set(this.map.id, b);
    useShared(null);
  }

  _enterMap(b) {
    this._maps.delete(b.map.id);
    for (const k of PER_MAP) this[k] = b[k];
    this.level.use(); this.flow.use();
    useShared(b.shared); this._zctx = null;
    Object.assign(this.pipeline.params, b.params, { bright: settings.brightness }); this.pipeline.outdoor = b.outdoor;
    this.zombies.scene = this.scene;
    this.weapons.enter({ scene: this.scene, level: this.level, fx: this.fx, player: this.player });
    this.audio.setLevel(this.level); this.world.lights.onPower(-1, 'normal', 'normal', true);
    this.player.reset(); this.applyMods();
    this._spawnDecor(false);
    this.pipeline.resetAdaptation();
  }

  /** another map without loading the page again. Ends in the state 'menu', with the new map in place. */
  async _toMap(id, prog = () => {}) {
    const t0 = performance.now(), q = new URLSearchParams(location.search);
    q.set('map', id); q.delete('chapter'); q.delete('panel');
    this._switching = id; this.state = 'loading';
    try {
      const have = this._maps.get(id), map = have ? null : await loadMap(id);
      this._leaveMap();
      if (have) this._enterMap(have); else await this._buildMap(map, prog);
      while (this._maps.size >= KEEP_MAPS) {
        const [k, b] = this._maps.entries().next().value;
        this._maps.delete(k); b.world.dispose(); b.shared.giT0.dispose(); b.shared.giT1.dispose();
      }
      console.log(`map ${id}: ${have ? 'back' : 'built'} in ${((performance.now() - t0) / 1000).toFixed(2)} s`);
    } catch (e) {   // never play on in a half-built map: start the page afresh on it
      console.error('map switch failed, loading the page again', e);
      location.href = `${location.pathname}?${q}`; await new Promise(() => {});
    }
    history.replaceState(null, '', `${location.pathname}?${q}`);
    this._switching = null; this.state = 'menu';
  }

  /** a title card over everything while the game moves to another map (a chapter, or a saved run) */
  async _travel(id, kicker, title) {
    saveProgress();
    $('tv-kicker').textContent = kicker; $('tv-title').textContent = title; $('tv-fill').style.width = '0%';
    $('travel').classList.remove('hidden', 'out'); this._switching = id;
    await wait(420);   // the card fades in over the menu
    await this._toMap(id, (p) => { $('tv-fill').style.width = (p * 100).toFixed(1) + '%'; });
  }
  _arrive() { $('travel').classList.add('out'); setTimeout(() => $('travel').classList.add('hidden'), 700); }

  // ===================================================================== setup
  _flashlight() {
    // wide cone; the cookie map shapes it into a soft hot core with a dim spill
    const L = this.flash = new THREE.SpotLight(0xfff1dc, 0, 38, 0.62, 0.3, 2);
    L.map = flashlightCookie();
    L.castShadow = true; shadowSeesProxies(L);
    L.shadow.mapSize.set(this.q.flashShadow, this.q.flashShadow);
    L.shadow.camera.near = 0.15; L.shadow.camera.far = 38; L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; L.shadow.radius = 2;
    L.layers.set(0);   // world only: the viewmodel camera (layer 1) never sees it, so it can sit at the gun
    this.scene.add(L); this.scene.add(L.target);
    // beam bounce onto the viewmodel: a layer-1 light at the lit spot. Reflected flux from the spot is
    // ~albedo * I * tan^2(angle) regardless of distance, so it brightens the gun and gloves when
    // the beam hits something close and fades out in open space.
    this.vmBounce = new THREE.PointLight(0xffeedd, 0, 12, 2);
    this.vmBounce.layers.set(1);
    this.scene.add(this.vmBounce);
    this.flashOn = true; this.flashI = 0; this.flashDir = new THREE.Vector3(0, 0, -1);
  }

  _people() { return [...new Set(CHAPTERS.filter((c) => c.map === this.map.id).flatMap((c) => [...Object.values(c.npcs || {}), ...(c.bodies || [])].map((n) => n.variant || 'soldier')))]; }

  /** the living people of this map's chapters: their bodies are built (and their shader compiled) while loading, not at the chapter's first frame */
  _castWarm() {
    this._cast = this._people().map((k) => new Survivor(k, {}, { gunMat: this.world.mats.darkSteel }));   // kept: a program lives as long as one material uses it
    return this._cast.map((n) => n.mesh);
  }

  /**
   * Draw everything a run can show once, behind the loading screen (or the chapter title), so that shaders,
   * textures and meshes reach the graphics card here and not in the middle of a fight. The picture is not changed.
   * extra: objects that are not in the scene yet (the mission's ring, spill, ...); crowd: also fill the zombie pools
   */
  _warmUp(extra = [], crowd = true) {
    const S = this.scene, cam = this.camera, saved = [], zs = [], P = this.player.pos;
    this.world.gi.warmPower?.(this.world.lights);
    if (crowd) {
      const n = { walker: 14, runner: 7, crawler: 5, brute: 3, riot: (this.map.waveTypes || []).some((t) => t[0] === 'riot') ? 7 : 1, screamer: 2, patient: this.level.beds ? 9 : 1, lineman: this.world.capBeams ? 7 : 1, ...(this.zombies.assets.drowned ? { drowned: this.level.sea ? 9 : 1 } : {}), boss: 1 };
      for (const [t, k] of Object.entries(n)) for (let i = 0; i < k; i++) zs.push(this.zombies.spawn(t, P.x, P.z, { y: P.y }));
    }
    if (zs.length) extra = [...extra, ...this.zombies.limbs.warm(zs[0])];
    for (const o of extra) S.add(o);
    S.traverse((o) => {
      if (o.isLight || o.isCamera) return;
      saved.push([o, o.visible, o.frustumCulled, o.layers.mask]); o.visible = true; o.frustumCulled = false; if (!o.layers.mask) o.layers.mask = 1;
    });
    const st = this.state; this._warming = true; this.state = 'playing';
    try {
      this._render(0.016);
      // the other detail levels of every zombie type
      for (let l = 1; zs.length && l < 4; l++) { for (const z of zs) z.mesh.geometry = z.assets.lods[l]; this._render(0.016); }
    } finally {
      this._warming = false; this.state = st;
      for (const [o, v, f, m] of saved) { o.visible = v; o.frustumCulled = f; o.layers.mask = m; }
      for (const z of zs) { z.mesh.geometry = z.assets.lods[z.lod]; this.zombies.release(z); }
      for (const o of extra) S.remove(o);
    }
    this.pipeline.resetAdaptation();
  }

  /** decals: also the blood under them (once per map: it stays on the floor) */
  _spawnDecor(decals = true) {
    // environmental corpses with blood pools
    const R = rng(77);
    const spots = this.map.corpses || [];
    this.decorCorpses = [];
    for (const [x, z, t, f = 0] of spots) {
      // [x, z, type, floor]: on stacked maps the floor picks the storey
      if (!this.level.walkable(Math.floor(x), Math.floor(z), f)) continue;
      const y = this.level.multi ? this.level.floorH(x, z, f) : 0;
      const c = this.zombies.corpse(t, x, z, R() * 6.28, R() < 0.5 ? 'back' : 'forward', y);
      this.decorCorpses.push(c);
      if (decals) this.fx.decals.add(new THREE.Vector3(x + (R() - 0.5) * 0.5, y, z + (R() - 0.5) * 0.5), new THREE.Vector3(0, 1, 0), DECAL.pool, 1.6 + R() * 1.4, { static: true, age: 0.75 });
    }
  }

  _storytelling() {
    if (this.map.clean) return;
    const R = rng(4242), L = this.level, list = [], MW = L.W - 2, MD = L.D - 2, area = (MW * MD) / (70 * 54);
    const up = new THREE.Vector3(0, 1, 0);
    // stacked maps: each decal picks a storey (single-floor maps draw no extra random numbers)
    const FL = L.F || 1, area0 = area * FL;
    const pickF = () => (FL > 1 ? (R() * FL) | 0 : 0);
    const flat = (x, z, f) => !L.multi || !L.zoneData(x, z, L.base[f])?.ramp;
    const fy = (x, z, f) => (L.multi ? L.floorH(x, z, f) : 0);
    // floor: dirt, oil, water, old blood trails
    for (let i = 0; i < 260 * area0; i++) {
      const x = 1 + R() * MW, z = 1 + R() * MD, f = pickF();
      if (!L.walkable(Math.floor(x), Math.floor(z), f) || !flat(x, z, f)) continue;
      const zd = L.zoneData(x, z, fy(x, z, f)); const name = zd?.key || '';
      const r = R();
      let c = DECAL.dirt, s = 1 + R() * 2.5, age = 0.8;
      if (r < 0.22) { c = DECAL.oil; s = 0.8 + R() * 1.8; if (!/bay|storage|generator|pump/.test(name)) c = DECAL.dirt; }
      else if (r < 0.34) { c = DECAL.water; s = 1 + R() * 2; }
      else if (r < 0.5) { c = (R() * 4) | 0; s = 0.4 + R() * 0.9; age = 0.7 + R() * 0.3; }
      else if (r < 0.56) { c = DECAL.smear; s = 1.2 + R(); age = 0.8; }
      list.push({ p: new THREE.Vector3(x, fy(x, z, f), z), n: up, c, s, age });
    }
    // drag trails: chains of smears
    for (let k = 0; k < 9 * area0; k++) {
      let x = 2 + R() * (MW - 2), z = 2 + R() * (MD - 2); let a = R() * 6.28; const f = pickF();
      for (let i = 0; i < 9; i++) {
        if (!L.walkable(Math.floor(x), Math.floor(z), f) || !flat(x, z, f)) break;
        list.push({ p: new THREE.Vector3(x, fy(x, z, f), z), n: up, c: DECAL.smear, s: 1.0, sx: 0.7, sy: 1.4, roll: -a + Math.PI / 2, age: 0.85 });
        x += Math.cos(a) * 0.9; z += Math.sin(a) * 0.9; a += (R() - 0.5) * 0.4;
      }
    }
    // walls: old splatter and scorch, by casting from random points
    for (let i = 0; i < 160 * area0; i++) {
      const o = new THREE.Vector3(1 + R() * MW, 0.3 + R() * 1.8, 1 + R() * MD), f = pickF();
      if (!L.walkable(Math.floor(o.x), Math.floor(o.z), f)) continue;
      o.y += fy(o.x, o.z, f);
      const a = R() * 6.28, d = new THREE.Vector3(Math.cos(a), (R() - 0.5) * 0.3, Math.sin(a));
      const h = L.raycast(o, d, 6);
      if (!h || h.box?.noDecal || Math.abs(h.normal.y) > 0.5) continue;
      const p = o.clone().addScaledVector(d, h.t);
      const r = R();
      const c = r < 0.62 ? (R() * 4) | 0 : r < 0.75 ? DECAL.smear : r < 0.86 ? DECAL.scorch : DECAL.holeConcrete;
      list.push({ p, n: h.normal, c, s: c === DECAL.holeConcrete ? 0.1 : 0.4 + R() * 0.9, age: 0.8 + R() * 0.2 });
      if (c === DECAL.holeConcrete) for (let j = 0; j < 6; j++) list.push({ p: p.clone().add(new THREE.Vector3((R() - 0.5) * 0.6, (R() - 0.5) * 0.5, (R() - 0.5) * 0.6).projectOnPlane(h.normal)), n: h.normal, c, s: 0.08 + R() * 0.04 });
    }
    this.fx.dressDecals(list);
  }

  /** relief maps: the yard is the mirror, or the floor of the room you are in */
  _reliefPlane(p) { const q = this.level.zoneData(p.x, p.z, p.y); return q && !q.sky && !q.ramp ? q.lift || 0 : 0; }

  /** planar floor reflection; stacked maps mirror about the floor of the player's storey */
  _reflect() {
    if (!this.pipeline.reflectRT) return;
    const L = this.level, P = this.player.pos;
    const pf = L.multi ? L.floorAt(P.x, P.y, P.z) : 0;
    this.refl.planeY = L.water && pf === L.water.f ? L.water.y : L.relief ? this._reliefPlane(P) : L.multi ? L.base[pf] : 0; this.refl.band = L.multi ? 0.08 : 1e9;
    if (!this._warming) this.world.look(this.camera, this.refl.planeY, this.zombies);
    this.refl.render(this.pipeline.renderer, this.scene, this.camera, this.pipeline.reflectRT);
  }

  // ===================================================================== UI
  _wireUI() {
    const show = (id, on) => $(id).classList.toggle('hidden', !on);
    this.show = show;
    $('btn-play').onclick = () => {
      const mode = document.querySelector('input[name=mode]:checked')?.value || 'standard';
      this.startRun(mode);
    };
    $('btn-resume').onclick = () => this.resume();
    $('btn-campaign').onclick = () => this.openCampaign();
    $('btn-ch-back').onclick = () => { this.show('campaign', false); this.show('menu', true); };
    $('btn-ch-start').onclick = () => this.startChapter(this.chSel, false);
    $('btn-ch-resume').onclick = () => this.startChapter(campaign.checkpoint?.chapter, true);
    $('btn-checkpoint').onclick = () => this.startChapter(campaign.checkpoint?.chapter, true);
    $('btn-next').onclick = () => { const n = CHAPTERS[(this.chapter?.num ?? -1) + 1]; this.toMenu(); this.openCampaign(n?.id); };
    $('btn-quit').onclick = () => { if (!this.mission && !this.range) { this._recordRun(false); clearRun(); } this.toMenu(); };
    $('btn-savequit').onclick = () => { saveProgress(); if (!this.mission && !this.range) saveRun(this._snapshot()); this.toMenu(); };
    $('btn-continue').onclick = () => {
      const r = loadRun(); if (!r) return;
      const id = r.map || 'sector9';
      if (this._switching) return;
      if (id === this.map.id) { this.startRun(r.mode, r); return; }
      this._travel(id, `SURVIVAL · ${r.wave ? `WAVE ${r.wave} CLEARED` : 'WAVE 1'}`, MAP_INFO.find((m) => m.id === id)?.name || '').then(() => { this.startRun(r.mode, r); this._arrive(); });
    };
    $('btn-save-copy').onclick = async () => {
      saveRecord(); const code = exportCode(), box = $('save-code'), msg = $('save-msg');
      box.value = code; msg.className = '';
      try { await navigator.clipboard.writeText(code); msg.textContent = 'Save code copied to clipboard.'; }
      catch { box.select(); msg.textContent = 'Select the code above and copy it (Ctrl+C).'; }
    };
    $('btn-save-load').onclick = () => {
      const msg = $('save-msg'), err = importCode($('save-code').value);
      msg.className = err ? 'err' : ''; msg.textContent = err || 'Save loaded.';
      if (!err) { loadRecord(profile, allSlots()); earned(); saveRecord(); this.weapons.setLooks(looks()); this.applyMods(); this._syncSettings(); this._refreshMenu(); }
    };
    $('btn-retry').onclick = () => this.startRun(this.waves.mode);
    $('btn-menu').onclick = () => this.toMenu();
    const openSettings = (from) => { this.settingsFrom = from; show(from, false); show('settings', true); this._syncSettings(); };
    $('btn-settings').onclick = () => openSettings('menu');
    $('btn-settings2').onclick = () => openSettings('pause');
    $('btn-set-back').onclick = () => {
      show('settings', false); show(this.settingsFrom, true); saveSettings();
      if (settings.quality !== this.q.name) { location.reload(); }
    };
    const bind = (id, key, fmt, apply) => {
      const el = $(id);
      el.oninput = () => { settings[key] = el.type === 'checkbox' ? el.checked : (el.tagName === 'SELECT' ? el.value : parseFloat(el.value)); if (fmt) $(fmt).textContent = el.type === 'range' ? (+el.value).toFixed(key === 'fov' ? 0 : 2) : ''; apply && apply(); };
    };
    bind('set-quality', 'quality');
    bind('set-res', 'resolution', null, () => { this.pipeline.configure(this.q, pixelRatio()); this._resize(); });
    bind('set-fov', 'fov', 'fov-val');
    bind('set-sens', 'sensitivity', 'sens-val');
    bind('set-vol', 'volume', 'vol-val', () => this.audio.setVolume(settings.volume));
    bind('set-bri', 'brightness', 'bri-val', () => { this.pipeline.params.bright = settings.brightness; });
    bind('set-fps', 'showFps');
    bind('set-gore', 'gore', null);
    bind('set-voices', 'voice', null, () => { if (!settings.voice) this.radio.hush(); else if (this.mission) this.radio.preload(this.mission.ch); });
    this.input.onLockChange = (locked) => {
      if (locked) { this.show('click-resume', false); if (this._resuming) this._goOn(); }
      if (!locked && this.state === 'playing' && !this.testMode && !this.shopOpen) this.pause();
    };
    this.canvas.addEventListener('click', () => { if ((this.state === 'playing' || this._resuming) && !this.input.locked && !this.shopOpen) this.input.lock(); });
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape') { if (!e.repeat) this._escape(e); }
      // waiting for the mouse: any key will do, so walking on simply works
      else if (!e.repeat && !this.input.locked && !$('click-resume').classList.contains('hidden') && !e.ctrlKey && !e.altKey && !e.metaKey && !/^F\d/.test(e.code)) this.input.lock();
      if (e.code === 'F3') { this.showStats = !this.showStats; e.preventDefault(); }
    });
  }

  /** Esc: back out of a full screen, close the terminal, open and close the pause menu */
  _escape(e) {
    if (this._switching) return;
    for (const [p, b] of [['classes', 'btn-cls-back'], ['armory', 'btn-ar-back'], ['campaign', 'btn-ch-back'], ['settings', 'btn-set-back']]) {
      if (!$(p).classList.contains('hidden')) { e.preventDefault(); $(b).click(); return; }
    }
    if (this.shopOpen) this.closeShop();
    else if (this.state === 'paused') {
      if (performance.now() - this._pausedAt < 200) return;   // the same key press that let go of the mouse and paused
      if (this._resuming) this._askPause(); else this.resume();
    } else if (this.state === 'playing' && this.input.locked) this.input.unlock();   // fullscreen with captured keys: the browser leaves Esc to us
  }

  _syncSettings() {
    $('set-quality').value = settings.quality; $('set-res').value = settings.resolution;
    $('set-fov').value = settings.fov; $('fov-val').textContent = settings.fov;
    $('set-sens').value = settings.sensitivity; $('sens-val').textContent = (+settings.sensitivity).toFixed(2);
    $('set-vol').value = settings.volume; $('vol-val').textContent = (+settings.volume).toFixed(2);
    $('set-bri').value = settings.brightness; $('bri-val').textContent = (+settings.brightness).toFixed(2);
    $('set-fps').checked = settings.showFps; $('set-voices').checked = !!settings.voice; $('set-gore').checked = settings.gore;
  }

  _resize() {
    this.pipeline.resize();
    this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
  }

  /** checkpoint of everything needed to resume a run at a wave break */
  _snapshot() {
    const W = this.weapons, P = this.player;
    return {
      map: this.map.id, mode: this.waves.mode, wave: this.waves.wave, classId: progress.selected, stats: { ...this.stats },
      hp: P.hp, armor: P.armor, nades: W.grenadesN, owned: { ...W.owned }, parts: JSON.parse(JSON.stringify(W.parts)), cur: W.cur,
      ammo: Object.fromEntries(Object.entries(W.ammo).map(([k, a]) => [k, { ...a }])),
      pos: [P.pos.x, P.pos.y, P.pos.z], yaw: P.yaw,
    };
  }

  // Player and zombies are solid to each other: the player can't walk through a horde.
  _bodyBlock() {
    const P = this.player, L = this.level;
    let moved = false;
    for (const z of this.zombies.active) {
      if (z.dead || z.decor) continue;
      if (z.crawls ? (!P.onGround || P.pos.y > z.pos.y + 0.25) : P.pos.y > z.pos.y + 1.6) continue;   // jump clean over crawlers
      if (z.pos.y > P.pos.y + P.height) continue;   // stacked maps: a zombie on the floor above does not shove you
      const dx = P.pos.x - z.pos.x, dz = P.pos.z - z.pos.z;
      const min = P.radius + (z.radius || 0.35) * 0.9;
      const d2 = dx * dx + dz * dz;
      if (!(d2 < min * min)) continue;
      const d = Math.sqrt(d2) || 1e-4, nx = d2 > 1e-8 ? dx / d : 1, nz = d2 > 1e-8 ? dz / d : 0;
      const pen = min - d;
      // heavier zombies give way less; the player takes most of the correction
      const zShare = 0.25 / (z.mass || 1);
      P.pos.x += nx * pen * (1 - zShare); P.pos.z += nz * pen * (1 - zShare);
      z.pos.x -= nx * pen * zShare; z.pos.z -= nz * pen * zShare;
      const vn = P.vel.x * -nx + P.vel.z * -nz;          // velocity into the zombie
      if (vn > 0) { P.vel.x += vn * nx; P.vel.z += vn * nz; }
      moved = true;
    }
    if (moved) L.collide(P.pos, P.radius, P.height, 0.42);
  }

  _recordRun(win) {
    if (!this.stats || this._recorded || this.mission || this.range) return;
    this._recorded = true;
    const w = this.waves.wave;
    recordRun({ mode: this.waves.mode, wavesSurvived: (win || this.waves.phase === 'prep') ? w : Math.max(0, w - 1), kills: this.stats.kills, heads: this.stats.heads, time: this.stats.time, score: this.stats.score, win });
    saveProgress();
    this._refreshMenu();
  }

  /** title-screen list: hover hints, sub-panels, keyboard navigation, UI sounds, audio start */
  _wireMenu() {
    if (DEV_MAP) {   // the firing range, for whoever works on the game
      const b = Object.assign(document.createElement('button'), { id: 'btn-range', className: 'mi', innerHTML: '<span class="mi-t">FIRING RANGE</span><span class="mi-flag">DEV</span>' });
      b.dataset.hint = 'Every gun, finish and upgrade, dummies that count, and infected on call. Not part of the public game.'; $('menu-buttons').appendChild(b);
      b.onclick = () => { if (this._switching) return; if (this.range) this.startRun('standard'); else this._travel(DEV_MAP.id, 'DEVELOPER MAP', DEV_MAP.name).then(() => { this.startRun('standard'); this._arrive(); }); };
    }
    const list = [...document.querySelectorAll('#menu-buttons .mi')], hint = $('menu-hint');
    const visible = () => list.filter((b) => !b.classList.contains('hidden'));
    const setHint = (b) => { hint.innerHTML = b ? `<b>${b.querySelector('.mi-t').textContent}</b>${b.dataset.hint || ''}` : ''; };
    const wake = () => { if (!this.audio.ready) { this.audio.init(settings.volume); } if (this.state === 'menu') this.audio.menuMusic(true); };
    addEventListener('pointerdown', wake, { capture: true }); addEventListener('keydown', wake, { capture: true });
    const tick = () => this.audio.ready && this.audio.play('uiTick', null, { vol: 0.28, verb: 0.1, rateVar: 0.04 });
    for (const b of list) {
      b.addEventListener('mouseenter', () => { for (const o of list) o.classList.remove('focus'); setHint(b); if (b !== this._hovered) tick(); this._hovered = b; });
      b.addEventListener('mouseleave', () => { this._hovered = null; setHint(this._panel ? $(this._panel === 'survival' ? 'btn-survival' : 'btn-controls') : null); });
      b.addEventListener('click', () => { if (!b.classList.contains('off')) this.audio.ready && this.audio.play('uiSelect', null, { vol: 0.5, verb: 0.5, rateVar: 0 }); });
    }
    $('btn-survival').onclick = () => this._menuPanel(this._panel === 'survival' ? null : 'survival');
    $('btn-controls').onclick = () => this._menuPanel(this._panel === 'controls' ? null : 'controls');
    $('btn-mp').onclick = () => {
      const t = $('menu-toast'); t.textContent = 'MULTIPLAYER IS IN DEVELOPMENT — NOT PLAYABLE YET'; t.classList.add('on');
      clearTimeout(this._toastT); this._toastT = setTimeout(() => t.classList.remove('on'), 2200);
    };
    $('btn-sv-class').onclick = () => this.openClasses('menu');
    // keyboard: up/down move, enter picks, escape closes a panel
    addEventListener('keydown', (e) => {
      if (this.state !== 'menu' || this._switching || e.defaultPrevented || $('menu').classList.contains('hidden')) return;
      const vis = visible(); let i = vis.findIndex((b) => b.classList.contains('focus') || b === this._hovered);
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        e.preventDefault();
        i = i < 0 ? 0 : (i + (e.code === 'ArrowDown' ? 1 : vis.length - 1)) % vis.length;
        for (const o of list) o.classList.remove('focus'); vis[i].classList.add('focus'); setHint(vis[i]); tick();
      } else if (e.code === 'Enter' && i >= 0) { e.preventDefault(); vis[i].click(); }
      else if (e.code === 'Escape' && this._panel) this._menuPanel(null);
    });
  }

  /** open one title-screen side panel (or close them: null) */
  _menuPanel(which) {
    if (which === 'survival' && this.range && this.state === 'menu') setTimeout(() => this._switchMap(MAP_INFO[0].id), 0);   // no waves on the range
    this._panel = which;
    this.show('survival-panel', which === 'survival'); this.show('controls-panel', which === 'controls');
    $('btn-survival').classList.toggle('open', which === 'survival'); $('btn-controls').classList.toggle('open', which === 'controls');
  }

  _refreshMenu() {
    const r = loadRun(), b = $('btn-continue');
    b.classList.toggle('hidden', !r);
    if (r) {
      const mapName = MAP_INFO.find((m) => m.id === (r.map || 'sector9'))?.name || '';
      $('continue-sub').textContent = `${mapName} · ${r.mode === 'endless' ? 'ENDLESS' : 'STANDARD'} · ${r.wave ? `WAVE ${r.wave} CLEARED` : 'WAVE 1'} · ${CLASSES[r.classId]?.name || ''}`;
    }
    const cp = campaign.checkpoint, cpCh = cp && chapterById(cp.chapter);
    $('campaign-sub').textContent = cpCh ? `CHAPTER ${cpCh.num} · ${cpCh.title}` : '';
    const C = CLASSES[progress.selected];
    $('pf-class').textContent = `${C.name} · LEVEL ${levelOf(progress.selected)}`;
    $('sv-class').textContent = `${C.name} · LV ${levelOf(progress.selected)}`;
    $('sv-stats').textContent = profile.runs ? `BEST WAVE ${profile.best.standard || 0} STANDARD · ${profile.best.endless || 0} ENDLESS` : 'NO RUNS YET';
    this._renderMapRow();
    { const n = record.fresh.length, f = $('armory-new'); f.classList.toggle('hidden', !n); f.textContent = `${n} NEW`; }
    const p = profile;
    $('profile-line').textContent = p.runs ? `${p.runs} RUNS · ${p.wins} WINS · ${p.kills} KILLS` : '';
  }

  /** survival map picker: the current map is the selected one; picking another changes to it on the spot */
  _renderMapRow() {
    const row = $('map-row'); if (!row) return;
    row.innerHTML = MAP_INFO.map((m) => `<button data-map="${m.id}" class="${m.id === (this._switching || this.map.id) ? 'sel' : ''} ${m.id === this._switching ? 'busy' : ''}">`
      + `<span class="mp-name">${m.name}</span><span class="mp-sub">${m.sub}</span><span class="mp-tag">${m.tag}</span></button>`).join('');
    for (const el of row.querySelectorAll('button')) el.onclick = () => this._switchMap(el.dataset.map);
  }

  async _switchMap(id) {
    if (id === this.map.id || this._switching) return;
    const info = MAP_INFO.find((m) => m.id === id); if (!info) return;
    saveProgress();
    const menu = $('menu'), go = $('btn-play');
    this._switching = id; this._renderMapRow();   // the pick shows at once
    go.disabled = true; go.textContent = `PREPARING ${info.name}`;
    menu.classList.add('switching'); menu.classList.remove('live');
    await wait(300);   // the old stage fades to black first
    const card = $('map-row').querySelector(`[data-map="${id}"]`);
    await this._toMap(id, (p) => card.style.setProperty('--p', (p * 100).toFixed(1) + '%'));
    go.disabled = false; go.textContent = 'START NEW RUN';
    this._refreshMenu();
    menu.classList.remove('switching'); menu.classList.add('live');
  }

  startRun(mode, snap = null) {
    if (this._switching) return;
    this._resuming = false;
    this.audio.init(settings.volume);
    this.stage?.leave(); this.audio.menuMusic(false); this._menuPanel(null);
    this._recorded = false;
    if (this.mission) { this.mission.dispose(); this.mission = null; }
    this.radio.clear();
    this.boss = null;
    if (snap && CLASSES[snap.classId]) progress.selected = snap.classId;
    this.zombies.clear();
    this._spawnDecor();
    this.applyMods();
    this.player.reset();
    this.weapons.reset();
    const M = this.mods;
    this.player.hp = this.player.maxHp = M.maxHp; this.player.armor = Math.min(M.maxArmor, Math.max(M.startArmor, M.waveArmor));
    for (const w of M.extraStart) this.weapons.give(w, false);
    if (M.extraStart.length) { this.weapons.models.pistol.groups.body.visible = false; this.weapons.cur = M.extraStart[0]; this.weapons.models[this.weapons.cur].groups.body.visible = true; this.weapons.state = 'draw'; this.weapons.t = 0; }
    this.resupplyT = 0; this.slowT = 0; this.focusCd = 0;
    this.waves.reset(mode === 'campaign' ? 'standard' : mode);
    if (mode === 'campaign') this.waves.phase = 'campaign';
    this.stats = { kills: 0, heads: 0, score: 0, cash: 350, shots: 0, hits: 0, time: 0, dmgTaken: 0, bossKilled: false }; this.rec = new RunRecord();
    this.killStreak = 0;
    $('wave-max').textContent = mode === 'endless' ? '∞' : STANDARD_WAVES;
    document.querySelector('#hud-top .wave-block').style.display = mode === 'campaign' || this.range ? 'none' : '';
    document.querySelector('#hud-score .cash').style.display = mode === 'campaign' || this.range ? 'none' : '';   // credits and the terminal belong to survival
    for (const [k, m] of Object.entries(this.world.mats.signs || {})) if (k.startsWith('SUPPLY TERMINAL')) m.visible = mode !== 'campaign';
    this.show('objective', mode === 'campaign');
    for (const id of ['menu', 'pause', 'gameover', 'settings', 'shop', 'campaign', 'click-resume']) this.show(id, false);
    this.show('hud', true);
    this.state = 'playing'; this.deadT = 0; this.failReason = null; this.escort = null;
    this.pipeline.resetAdaptation();
    if (mode === 'campaign') { if (snap) this._restore(snap); }
    else {
      const S = this.map.survivalStart;   // open maps start survival somewhere central, not at the campaign entry
      if (S) { this.player.pos.fromArray(S.pos); this.player.yaw = S.yaw ?? this.player.yaw; this.player.vel.set(0, 0, 0); }
      // ?map=staldric&beds : look at the Patients, every bed taken, starting in Ward A (a developer shortcut)
      const b0 = !snap && new URLSearchParams(location.search).has('beds') && this.level.beds?.find((b) => b.y > 4 && b.z < 15);
      if (b0) { this.fillBeds(99); this.player.pos.set(b0.x + 2.2, b0.y, b0.z + 6); this.player.yaw = 0; this.waves.prepT = 180; this.flashOn = true; }
      if (this.range) { this.waves.phase = 'range'; this.range.start(); this.message(this.map.name, 'B OPENS THE CONSOLE  ·  TAKE A GUN FROM THE WALL WITH F', 4); }
      else if (snap) this._restore(snap);
      else { this.message(this.map.name, this.map.subtitle, 4); saveRun(this._snapshot()); }
    }
    this._refreshMenu();
    if (this.testMode) return;
    this.input.lock();
    clearTimeout(this._resumeT);   // after a long load the browser wants a new click before it hands over the mouse: wait for it, frozen
    this._resumeT = setTimeout(() => { if (this.state === 'playing' && !this.input.locked && !this.shopOpen) { this.pause(); this.show('pause', false); this._resuming = true; this.show('click-resume', true); } }, 400);
  }

  _restore(s) {
    const W = this.weapons, P = this.player;
    Object.assign(this.stats, s.stats || {});
    P.hp = Math.min(P.maxHp, s.hp ?? P.maxHp); P.armor = Math.min(this.mods.maxArmor, s.armor ?? P.armor);
    W.grenadesN = Math.min(this.mods.maxNades, s.nades ?? W.grenadesN);
    if (this.waves.phase !== 'campaign') W.setParts(s.parts);
    for (const k of Object.keys(W.ammo)) {
      W.owned[k] = this.waves.phase === 'campaign' ? this._classOwns(k) : !!s.owned?.[k] || k === 'pistol';
      if (s.ammo?.[k]?.tres !== undefined && W.ammo[k].tres !== undefined) { W.ammo[k].tube = s.ammo[k].tube; W.ammo[k].tres = s.ammo[k].tres; }
      if (s.ammo?.[k]) { W.ammo[k].mag = Math.min(W.defs[k].mag, s.ammo[k].mag); W.ammo[k].res = Math.min(W.defs[k].maxReserve, s.ammo[k].res); }
    }
    for (const k of Object.keys(W.models)) W.models[k].groups.body.visible = false;
    W.cur = W.owned[s.cur] ? s.cur : (this.waves.phase === 'campaign' && this.mods.extraStart[0]) || 'pistol'; W.models[W.cur].groups.body.visible = true; W.state = 'draw'; W.t = 0;
    if (s.pos && this.waves.phase === 'campaign') { P.pos.fromArray(s.pos); P.yaw = s.yaw || 0; P.vel.set(0, 0, 0); return; }
    this.waves.wave = s.wave || 0; this.waves.phase = 'prep'; this.waves.prepT = 30;
    this.message('RUN RESUMED', s.wave ? `WAVE ${s.wave} CLEARED — PREPARE FOR WAVE ${s.wave + 1}` : 'PREPARE FOR WAVE 1', 4);
  }

  // ===================================================================== campaign
  openCampaign(sel) {
    loadCampaign();
    const valid = chapterById(sel) ? sel : null;
    this.chSel = valid || campaign.checkpoint?.chapter || 'ch0';
    this.show('menu', false); this.show('campaign', true); this._renderCampaign();
  }

  _renderCampaign() {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    this._renderSlots();
    $('ch-list').innerHTML = CHAPTERS.map((c) => {
      const done = campaign.done[c.id];
      const state = c.planned ? 'IN DEVELOPMENT' : done ? 'COMPLETED' : 'AVAILABLE';
      return `<div class="ch-card ${c.id === this.chSel ? 'sel' : ''} ${c.planned ? 'locked' : ''}" data-id="${c.id}"><div class="ch-num">CHAPTER ${c.num}</div><div class="ch-title">${esc(c.title)}</div><div class="ch-state ${done ? 'done' : ''}">${state}</div></div>`;
    }).join('');
    for (const el of $('ch-list').querySelectorAll('.ch-card')) el.onclick = () => { this.chSel = el.dataset.id; this._renderCampaign(); };
    const c = chapterById(this.chSel), cp = campaign.checkpoint, hasCp = !!cp && cp.chapter === c.id;
    const carry = campaign.carry?.[c.id], carryNames = this.mods.extraStart.map((k) => this.weapons.defs[k].name);
    $('ch-detail').innerHTML = `<div class="ch-loc">${esc(c.location)}</div><div class="ch-brief">${esc(c.briefing)}</div>`
      + (carry && !c.planned ? `<div class="ch-carry">Loadout from chapter ${chapterById(carry.from)?.num ?? ''}: ${esc(carryNames.length ? carryNames.join(' · ') : 'SP-9 SERVICE PISTOL')}${carry.nades ? ` · ${carry.nades} GRENADE${carry.nades > 1 ? 'S' : ''}` : ''}</div>` : '')
      + (c.pickups?.some((q) => q.kind === 'intel') ? `<div class="ch-cp" style="color:#9aa39a">Intel found: ${c.pickups.filter((q) => q.kind === 'intel' && campaign.intel[q.id]).length}/${c.pickups.filter((q) => q.kind === 'intel').length}</div>` : '')
      + (hasCp ? `<div class="ch-cp">Checkpoint: ${esc(c.steps[cp.step]?.obj || '')} · ${DIFFICULTY[cp.diff]?.label || ''}</div>` : '')
      + (c.planned ? '<div class="ch-cp">This chapter is still being built.</div>' : '');
    $('ch-diff').innerHTML = 'DIFFICULTY ' + Object.entries(DIFFICULTY).map(([k, d]) => `<button data-d="${k}" class="${campaign.difficulty === k ? 'sel' : ''}" title="${esc(d.note)}">${d.label}</button>`).join('');
    for (const b of $('ch-diff').querySelectorAll('button')) b.onclick = () => { campaign.difficulty = b.dataset.d; saveCampaign(); this._renderCampaign(); };
    $('btn-ch-resume').classList.toggle('hidden', !hasCp);
    $('btn-ch-start').disabled = !!c.planned;
    $('btn-ch-start').textContent = hasCp ? 'RESTART CHAPTER' : 'START CHAPTER';
  }

  _renderSlots() {
    const box = $('ch-slots'), when = (t) => {
      if (!t) return '';
      const d = (Date.now() - t) / 1000;
      return d < 60 ? 'just now' : d < 3600 ? `${Math.floor(d / 60)} min ago` : d < 86400 ? `${Math.floor(d / 3600)} h ago` : new Date(t).toLocaleDateString();
    };
    const hm = (s) => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min` : `${Math.max(1, Math.round(s / 60))} min`;
    let html = '';
    for (let i = 1; i <= SLOTS; i++) {
      const inf = slotInfo(i), sel = i === campaignSlot, confirm = this._slotDel === i;
      let line, sub;
      if (!inf) { line = 'NEW CAMPAIGN'; sub = 'Empty'; }
      else {
        const cpCh = inf.checkpoint && chapterById(inf.checkpoint.chapter);
        const next = CHAPTERS.find((c) => !inf.done.includes(c.id));
        line = cpCh ? `CHAPTER ${cpCh.num} · ${cpCh.title}` : next ? `NEXT · CHAPTER ${next.num} · ${next.title}` : 'CAMPAIGN COMPLETE';
        sub = [DIFFICULTY[inf.difficulty]?.label, inf.playTime ? hm(inf.playTime) : '', when(inf.updated)].filter(Boolean).join(' · ');
      }
      html += `<div class="ch-slot ${sel ? 'sel' : ''} ${inf ? '' : 'empty'}" data-slot="${i}"><div class="cs-head">SLOT ${i}</div><div class="cs-line">${line}</div><div class="cs-sub">${sub}</div>`
        + (inf && sel ? `<button class="cs-del ${confirm ? 'confirm' : ''}" data-del="${i}">${confirm ? 'CONFIRM DELETE' : 'DELETE'}</button>` : '') + '</div>';
    }
    box.innerHTML = html;
    for (const el of box.querySelectorAll('.ch-slot')) el.onclick = () => {
      const i = +el.dataset.slot; if (i === campaignSlot) return;
      this._slotDel = 0; selectSlot(i); this.chSel = campaign.checkpoint?.chapter || 'ch0'; this._renderCampaign();
    };
    for (const b of box.querySelectorAll('.cs-del')) b.onclick = (e) => {
      e.stopPropagation();
      const i = +b.dataset.del;
      if (this._slotDel !== i) { this._slotDel = i; clearTimeout(this._slotDelT); this._slotDelT = setTimeout(() => { this._slotDel = 0; if (!$('campaign').classList.contains('hidden')) this._renderSlots(); }, 3500); }
      else { this._slotDel = 0; deleteSlot(i); this.chSel = 'ch0'; }
      this._renderCampaign();
    };
  }

  /** time spent in the campaign run since the last save, folded into the slot's play time */
  _campaignClock() {
    if (!this.mission) return;
    const t = this.stats?.time || 0;
    campaign.playTime = (campaign.playTime || 0) + Math.max(0, t - (this._clockMark || 0));
    this._clockMark = t;
  }

  /** the campaign has no shop: you play it with your class's own guns and the sidearm */
  _classOwns(k) { return k === 'pistol' || (!!this.chapter && campaign.lent?.[k] === this.chapter.id) || this.mods.extraStart.includes(k) || (!!campaign.found?.[k] && WEAPON_CLASS[k] === progress.selected); }

  /** a chapter start or a retry: every gun you own is full, magazine and reserve; l: grenades, armor and the gun in hand carried from the previous chapter */
  _applyLoadout(l) {
    const W = this.weapons, P = this.player;
    for (const k of Object.keys(W.ammo)) W.owned[k] = this._classOwns(k);   // a gun found in an earlier chapter comes along, on a fresh start as on a retry
    // there is no terminal to buy ammo from here, so you set out with all you can carry
    for (const k of Object.keys(W.ammo)) if (W.owned[k]) { W.ammo[k].mag = W.defs[k].mag; W.ammo[k].res = W.defs[k].maxReserve; const T = W.defs[k].tube; if (T) { W.ammo[k].tube = 1; W.ammo[k].tres = T.max; } }
    if (!l) return;
    if (l.nades != null) W.grenadesN = Math.min(this.mods.maxNades, Math.max(W.grenadesN, l.nades));
    if (l.armor != null) P.armor = Math.min(this.mods.maxArmor, Math.max(P.armor, l.armor));
    const cur = W.owned[l.cur] && (l.cur !== 'pistol' || !this.mods.extraStart.length) ? l.cur : W.cur;   // the class weapon in hand, not the sidearm
    for (const k of Object.keys(W.models)) W.models[k].groups.body.visible = false;
    W.cur = cur; W.models[cur].groups.body.visible = true; W.state = 'draw'; W.t = 0;
  }

  startChapter(id, fromCheckpoint) {
    const ch = chapterById(id); if (!ch || ch.planned) return;
    if (this._switching) return;
    if (ch.map !== this.map.id) { this._travel(ch.map, `CHAPTER ${ch.num}`, ch.title).then(() => { this.startChapter(id, fromCheckpoint); this._arrive(); }); return; }
    const cp = fromCheckpoint && campaign.checkpoint?.chapter === id ? campaign.checkpoint : null;
    this.chapter = ch; if (!cp) campaign.lent = {}; if (ch.guns) this.weapons.need(ch.guns);   // guns everybody gets to use in this chapter
    this._cpDiff = cp?.diff || campaign.difficulty;
    this.campaignDiff = DIFFICULTY[this._cpDiff] || DIFFICULTY.standard;
    this.startRun('campaign', cp?.snap || null);
    if (!cp) {
      this.player.pos.fromArray(ch.start || this.map.playerStart); this.player.vel.set(0, 0, 0);
      if (ch.startYaw != null) this.player.yaw = ch.startYaw;
      this._applyLoadout(campaign.carry?.[ch.id]);
    } else this._applyLoadout(null);
    this._clockMark = this.stats.time;
    this.mission = new Mission(this, ch, cp ? cp.step : 0, cp?.taken || [], cp?.used || [], cp?.clock ?? null);
    this.mission.start();
    this._warmUp(this.mission.warmObjects(), false);
    this._lastObj = null;
    if (cp) this.message('CHECKPOINT', ch.steps[cp.step]?.obj || '', 3);
    else this.message(`CHAPTER ${ch.num}`, ch.title, 4.5);
  }

  saveCheckpoint(step, taken = [], used = [], clock = null) {
    campaign.checkpoint = { chapter: this.chapter.id, step, taken, used, clock, diff: this._cpDiff, snap: this._snapshot(), savedAt: Date.now() };
    this._campaignClock(); saveCampaign(); saveProgress();
    if (step > 0) this.message('', 'CHECKPOINT SAVED', 1.4);
  }

  /** a class weapon found in a chapter: only its own class can take it (and then keeps it for the campaign) */
  canFind(k) { return !!this.weapons.defs[k] && WEAPON_CLASS[k] === progress.selected && !this.weapons.owned[k]; }

  intelFound(id) { return !!campaign.intel[id]; }

  /** optional pickups: supply caches and intel documents */
  onPickup(p) {
    if (p.kind === 'cache') {
      const W = this.weapons, P = this.player;
      for (const k of Object.keys(W.ammo)) if (W.owned[k]) { const d = W.defs[k]; W.ammo[k].res = Math.min(d.maxReserve, W.ammo[k].res + Math.ceil(d.maxReserve * 0.5)); if (d.tube) W.ammo[k].tres = Math.min(d.tube.max, W.ammo[k].tres + Math.ceil(d.tube.max * 0.5)); }
      W.grenadesN = Math.min(this.mods.maxNades, W.grenadesN + 1);
      P.armor = Math.min(this.mods.maxArmor, P.armor + 35);
      this.audio.play('buy', null, { vol: 0.8 }); this.audio.play('magIn', null, { vol: 0.6 });
      this.message('', 'SUPPLY CACHE — AMMO · ARMOR · GRENADE', 2.2);
    } else if (p.kind === 'guncase') {
      const W = this.weapons, d = W.defs[p.weapon], mine = WEAPON_CLASS[p.weapon] === progress.selected; if (p.story) (campaign.lent ||= {})[p.weapon] = this.chapter.id; if (mine || !p.story) (campaign.found ||= {})[p.weapon] = true; saveCampaign();
      W.give(p.weapon, false); W.ammo[p.weapon].mag = d.mag; W.ammo[p.weapon].res = d.maxReserve; W.switchTo(p.weapon);
      this.audio.play('magIn', null, { vol: 0.8 }); this.message(d.name, mine || !p.story ? 'ADDED TO YOUR CLASS LOADOUT' : 'YOURS FOR THIS CHAPTER', 3.5);
    } else if (p.kind === 'intel') {
      campaign.intel[p.id] = true; saveCampaign(); record.intel[p.id] = true; this._awards();
      const all = (this.chapter.pickups || []).filter((q) => q.kind === 'intel');
      const n = all.filter((q) => campaign.intel[q.id]).length;
      $('in-kicker').textContent = `INTEL RECOVERED · ${n}/${all.length}`;
      $('in-title').textContent = p.title || p.label;
      $('in-body').textContent = p.text || '';
      $('intel').classList.add('on');
      this.audio.play('pin', null, { vol: 0.5, rate: 0.8 });
      clearTimeout(this._intelT); this._intelT = setTimeout(() => $('intel').classList.remove('on'), 16000);
    }
  }

  onObjective() {
    const el = $('objective');
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  onObjectiveDone(s) {
    if (s !== this.chapter.steps[this.chapter.steps.length - 1]) this.message('', 'OBJECTIVE COMPLETE', 1.6);
    this.audio.play('killconfirm', null, { vol: 0.8, rate: 0.7 });
  }

  onChapterComplete() {
    const c = this.chapter;
    const prev = campaign.done[c.id];
    campaign.done[c.id] = { time: Math.round(this.stats.time), kills: this.stats.kills, diff: this._cpDiff, best: Math.min(prev?.best ?? Infinity, Math.round(this.stats.time)) };
    if (campaign.checkpoint?.chapter === c.id) campaign.checkpoint = null;
    const next = CHAPTERS[c.num + 1];
    if (next) {   // what you walk out with is what you start the next chapter with
      const W = this.weapons;
      campaign.carry[next.id] = { from: c.id, owned: { ...W.owned }, cur: W.cur, nades: W.grenadesN, armor: Math.round(this.player.armor),
        ammo: Object.fromEntries(Object.entries(W.ammo).map(([k, a]) => [k, { ...a }])) };
    }
    this._campaignClock(); saveCampaign(); saveProgress(); chapterDone(c.id, this._cpDiff); saveRecord(); setTimeout(() => this._awards(), 1200);
    this.message('CHAPTER COMPLETE', c.title, 4);
    setTimeout(() => this._endScreen(true), 2500);
  }

  _missionHud() {
    const M = this.mission, o = M.objective;
    if (o) {
      this._set('ob-text', o.text); this._set('ob-prog', o.prog); this._set('ob-sub', o.sub || '');
      $('objective').classList.toggle('done', !!o.complete);
      $('objective').classList.toggle('warn', !!o.warn && !o.complete);
    }
    { const c = M.clock, el = $('ob-clock'), q = c == null ? '' : `${Math.floor(Math.ceil(c) / 60)}:${String(Math.ceil(c) % 60).padStart(2, '0')}`; if (q !== this._clockShown) { this._clockShown = q; el.classList.toggle('on', !!q); el.classList.toggle('low', c != null && c < 60); if (q) el.innerHTML = `<b>${q}</b>${this.chapter.clock?.label || 'TIME LEFT'}`; } }
    const wp = M.waypoint, wel = $('waypoint');
    const P = this.player.pos;
    if (!wp) wel.classList.add('hidden');
    else {
      wel.classList.remove('hidden');
      _v.copy(wp).applyMatrix4(this.camera.matrixWorldInverse);
      const behind = _v.z > 0;
      _v.copy(wp).project(this.camera);
      let x = _v.x, y = _v.y;
      if (behind) { x = -x; y = -y; }
      const out = behind || Math.abs(x) > 0.92 || Math.abs(y) > 0.88;
      if (behind) { x = x < 0 ? -0.94 : 0.94; y = clamp(y, -0.15, 0.4); }   // behind you: left/right screen edge, clear of the HUD
      else if (out) { const k = 1 / Math.max(Math.abs(x) / 0.94, Math.abs(y) / 0.8, 1e-3); x *= k; y *= k; if (Math.abs(x) > 0.6) y = Math.max(y, -0.15); }
      wel.style.top = ((-y * 0.5 + 0.5) * innerHeight).toFixed(0) + 'px';
      const dist = M.waypointDist ?? Math.hypot(wp.x - P.x, wp.z - P.z);
      this._set('wp-dist', `${M.waypointLabel ? M.waypointLabel + ' · ' : ''}${dist < 10 ? dist.toFixed(1) : Math.round(dist)}m`);
      const lt = $('wp-dist').textContent.length, half = Math.max(60, lt * 4.6 + 16);   // keep the whole label on screen (12 px monospace, 1 px spacing)
      wel.style.left = clamp((x * 0.5 + 0.5) * innerWidth, half, innerWidth - half).toFixed(0) + 'px';
      wel.classList.toggle('close', dist < 2.5);
    }
    const hp = M.holdProgress;
    $('hold-bar').classList.toggle('on', hp > 0);
    $('hold-fill').style.width = (hp * 100).toFixed(1) + '%';
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused'; this._pausedAt = performance.now(); this.audio.suspend(true);
    this._askPause();
  }
  _askPause() { this._resuming = false; clearTimeout(this._resumeT); this.show('click-resume', false); this.show('pause', true); }

  /** close the pause menu. The game goes on once the mouse is captured: a browser may refuse that
   *  after Esc until the next click or key press, and nobody should be bitten in the meantime */
  resume() {
    this.show('pause', false);
    if (this.testMode) { this._goOn(); return; }
    this._resuming = true; this.input.lock();
    clearTimeout(this._resumeT);
    this._resumeT = setTimeout(() => { if (this._resuming) this.show('click-resume', true); }, 150);
  }
  _goOn() {
    this._resuming = false; clearTimeout(this._resumeT); this.show('click-resume', false);
    this.state = 'playing'; this.audio.suspend(false);
  }
  toMenu() {
    this.range?.stop(looks()); saveRecord();
    this.state = 'menu'; this._resuming = false; clearTimeout(this._resumeT); this.zombies.clear();
    for (const id of ['pause', 'gameover', 'hud', 'shop', 'settings', 'click-resume']) this.show(id, false);
    this.show('menu', true); this.input.unlock(); this.audio.suspend(false);
    this.show('classes', false); this.show('campaign', false); this._refreshMenu();
    this.stage?.enter(); this.audio.rideBed(null); this.audio.rainBed(null); this.audio.menuMusic(true);
    if (this.mission) { this._campaignClock(); saveCampaign(); this.mission.dispose(); this.mission = null; }
    this.radio?.clear(); this.show('objective', false); $('intel').classList.remove('on'); $('waypoint').classList.add('hidden');
  }

  /** achievements reached just now: one after the other, with the finish they give */
  _awards() {
    const l = earned(); if (!l.length) return; this.weapons.setLooks(looks());
    (this._awardQ ||= []).push(...l); if (!this._awardT) this._nextAward();
  }
  _nextAward() {
    const a = this._awardQ.shift(), el = $('award'); if (!a) { this._awardT = 0; return; }
    const im = el.querySelector('img'); im.style.display = a.finish ? '' : 'none'; if (a.finish) im.src = swatch(a.finish);
    el.querySelector('b').textContent = a.name; el.querySelector('span').textContent = a.finish ? `NEW FINISH: ${FINISHES[a.finish].name}` : a.desc;
    el.classList.add('on'); if (this.audio.ready) this.audio.play('levelup', null, { vol: 0.28, rate: 1.25, verb: 0.8, rateVar: 0 });
    this._awardT = setTimeout(() => { el.classList.remove('on'); this._awardT = setTimeout(() => this._nextAward(), 600); }, 5000);
  }

  message(title, sub = '', dur = 3, red = false) {
    $('cm-title').textContent = title; $('cm-title').classList.toggle('red', red); $('cm-sub').textContent = sub;
    $('center-msg').classList.add('show');
    clearTimeout(this._msgT); this._msgT = setTimeout(() => $('center-msg').classList.remove('show'), dur * 1000);
  }

  // ------------------------------------------------------------------ classes
  applyMods() {
    this.mods = this.range?.on ? this.range.mods() : computeMods(progress.selected);
    this.weapons.setMods(this.mods); if (this.state !== 'loading') this.weapons.need(Object.keys(CLASSES[progress.selected].arsenal));
    const P = this.player;
    P.mods = this.mods; P.maxHp = this.mods.maxHp; P.hp = Math.min(P.hp, P.maxHp); P.armor = Math.min(P.armor, this.mods.maxArmor);
    this.weapons.grenadesN = Math.min(this.weapons.grenadesN, this.mods.maxNades);
    this.hudCache = {};
    const C = CLASSES[progress.selected];
    $('menu-class').textContent = `${C.name} · LV ${this.mods.level}`;
  }

  addXp(id, amount) {
    // XP only ever goes to the class you're playing (no cross-class leveling)
    if (!CLASSES[id] || id !== progress.selected || !(amount > 0) || this.state !== 'playing' || this.range) return;
    const before = levelOf(id);
    progress.xp[id] = (progress.xp[id] || 0) + amount;
    const after = levelOf(id);
    if (after > before) {
      const C = CLASSES[id];
      const tier = TIERS.includes(after);
      this.message(`${C.name} LEVEL ${after}`, tier ? `NEW TALENT UNLOCKED — CHOOSE IT ${this.mission ? 'IN THE MAIN MENU' : 'AT THE SUPPLY TERMINAL'}` : 'CLASS BONUSES INCREASED', 3);
      this.audio.play('levelup', null, { vol: 0.35, verb: 0.8, rateVar: 0 });
      if (id === progress.selected) this.applyMods();
      saveProgress();
    }
  }

  _wireClasses() {
    $('btn-class').onclick = () => this.openClasses('menu');
    $('btn-shop-class').onclick = () => this.openClasses('shop');
    $('btn-cls-back').onclick = () => {
      saveProgress(); this.applyMods();
      this.show('classes', false); this.show(this.classFrom, true);
      if (this.classFrom === 'menu') this._refreshMenu();
      if (this.classFrom === 'shop') this._renderShop();
    };
    $('cls-list').addEventListener('click', (e) => {
      const c = e.target.closest('.cls-card'); if (!c || c.dataset.id === this._clsView) return;
      this._viewClass(c.dataset.id);
    });
    $('cls-list').addEventListener('dblclick', (e) => { if (e.target.closest('.cls-card')) this._applyClass(); });
    $('btn-cls-apply').onclick = () => this._applyClass();
    addEventListener('keydown', (e) => {   // arrows look through the classes, Enter picks
      if ($('classes').classList.contains('hidden')) return;
      const d = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0, n = CLASS_ORDER.length;
      if (d) { e.preventDefault(); this._viewClass(CLASS_ORDER[(CLASS_ORDER.indexOf(this._clsView) + d + n) % n]); }
      else if (e.code === 'Enter' && !e.repeat) { e.preventDefault(); this._applyClass(); }
    });
    $('cls-detail').addEventListener('click', (e) => {
      const t = e.target.closest('.tal'); if (!t || t.classList.contains('locked')) return;
      const T = progress.talents[this._clsView], i = +t.dataset.tier; if (T[i] === +t.dataset.pick) return;
      T[i] = +t.dataset.pick; saveProgress(); if (this._clsView === progress.selected) this.applyMods();
      if (this.audio.ready) this.audio.play('uiTick', null, { vol: 0.5, verb: 0.1, rateVar: 0 });
      this._renderClasses();
    });
  }

  openClasses(from) {
    if (from === 'shop' && !this._shopAllowed()) return;
    this.classFrom = from; this.show(from, false); this.show('classes', true);
    this._clsView = progress.selected; this._renderClasses();
  }

  /** look at a class; it becomes yours with the button (or Enter, or a double click) */
  _viewClass(id) { this._clsView = id; if (this.audio.ready) this.audio.play('uiTick', null, { vol: 0.3, verb: 0.1, rateVar: 0.04 }); this._renderClasses(); }

  _applyClass() {
    const id = this._clsView; if (id === progress.selected) return;
    progress.selected = id; saveProgress(); this.applyMods();
    if (this.audio.ready) { this.audio.play('uiSelect', null, { vol: 0.55, verb: 0.4, rateVar: 0 }); this.audio.play('magIn', null, { vol: 0.5 }); }
    this._renderClasses();
    const c = $('cls-list').querySelector('.sel'); c.classList.add('took'); $('btn-cls-apply').classList.add('took');
    setTimeout(() => $('btn-cls-apply').classList.remove('took'), 700);
  }

  _renderClasses() {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('cls-list').innerHTML = CLASS_ORDER.map((id) => {
      const C = CLASSES[id], L = levelFromXp(progress.xp[id] || 0);
      const frac = L.need ? L.into / L.need : 1;
      return `<div class="cls-card ${id === progress.selected ? 'sel' : ''} ${id === this._clsView ? 'view' : ''}" data-id="${id}" style="--c:${C.color}"><div class="cc-lv">${L.level}</div><svg viewBox="0 0 24 24"><path d="${C.icon}"/></svg><div class="cls-name">${C.name}</div>${id === progress.selected ? '<div class="cc-on">ACTIVE</div>' : ''}<div class="cls-xp"><i style="width:${(frac * 100).toFixed(1)}%"></i></div></div>`;
    }).join('');
    const id = this._clsView, C = CLASSES[id], L = levelFromXp(progress.xp[id] || 0), sel = progress.talents[id];
    const mine = id === progress.selected, go = $('btn-cls-apply');
    go.classList.toggle('mine', mine); go.innerHTML = mine ? `<i>✓</i>${C.name} IS YOUR CLASS` : `PLAY AS ${C.name}<kbd>ENTER</kbd>`;
    // at level 0 every bonus reads +0%: preview what the class grows into instead
    const lines = C.describe(C.passive(L.level || MAX_LEVEL));
    const start = C.start.length ? `Starts with: ${C.start.map((w) => WEAPONS[w].name).join(', ')}` : 'Starts with: extra grenades';
    const disc = C.weapons.filter((w) => WEAPONS[w]).length ? `<div class="note">${Math.min(45, L.level * 3)}% discount on class weapons</div>` : '';
    const icon = `<svg viewBox="0 0 24 24"><path d="${C.icon}"/></svg>`;
    for (const el of ['classes']) $(el).style.setProperty('--c', C.color);
    const discN = C.weapons.filter((w) => WEAPONS[w]).length ? Math.min(45, L.level * 3) : 0;
    $('cls-detail').innerHTML = `<div class="cx"><div class="cx-h">${icon}<div><div class="cx-name">${C.name}</div><div class="cx-role">${esc(C.role)}</div></div></div><p>${esc(C.blurb || '')}</p></div>
      <div class="cx"><div class="cx-k">${L.level ? `LEVEL ${L.level} BONUSES` : `BONUSES <span>AT LEVEL ${MAX_LEVEL}</span>`}</div>${lines.map((l) => `<div class="cx-line">${esc(l)}</div>`).join('')}</div>
      <div class="cx"><div class="cx-k">TALENTS <span>ONE PER TIER</span></div>${C.talents.map((pair, i) => `<div class="tier ${L.level < TIERS[i] ? 'lock' : ''}"><div class="tl">LV<b>${TIERS[i]}</b></div>${pair.map((t, j) => `<div class="tal ${L.level < TIERS[i] ? 'locked' : sel[i] === j ? 'on' : ''}" data-tier="${i}" data-pick="${j}"><b>${esc(t.name)}${L.level >= TIERS[i] && sel[i] === j ? '<em>EQUIPPED</em>' : ''}</b>${esc(t.desc)}</div>`).join('')}</div>`).join('')}</div>`;
    const frac = L.need ? L.into / L.need : 1, R = C.rating || {};
    const segs = 15, seg = Array.from({ length: segs }, (_, k) => `<i class="${k < L.level ? 'f' : k === L.level && L.need ? 'p' : ''}" ${k === L.level && L.need ? `style="--p:${(frac * 100).toFixed(1)}%"` : ''}></i>`).join('');
    const pips = (n) => Array.from({ length: 5 }, (_, k) => `<i class="${k < n ? 'f' : ''}"></i>`).join('');
    $('cls-stats').innerHTML = `<div class="cs-lv">${icon}<b>${L.level}</b><span>/ 15</span></div><div class="cs-name">${C.name}</div>
      <div class="cs-bar">${seg}</div><div class="cs-xp">${L.need ? `${Math.floor(L.into).toLocaleString()} / ${L.need.toLocaleString()} XP` : 'MAX LEVEL'}</div>
      ${[['DAMAGE', R.damage], ['SURVIVABILITY', R.survival], ['RANGE', R.range], ['CROWD CONTROL', R.crowd]].map(([k, v]) => `<div class="cs-pk"><div class="cs-k">${k}</div><div class="cs-pips">${pips(v || 0)}</div></div>`).join('')}
      <div class="cs-sep"></div><div class="cs-k">LOADOUT</div><div class="cs-v">${esc(start.replace('Starts with: ', ''))}</div>
      <div class="cs-k">ARSENAL${discN ? `<em>-${discN}% IN THE SHOP</em>` : ''}</div><div class="cs-ars">${Object.entries(C.arsenal).map(([k, lv]) => `<div class="${L.level >= lv ? '' : 'no'}"><span>${esc(WEAPONS[k].name)}</span><b>${L.level >= lv ? '✓' : 'LV ' + lv}</b></div>`).join('')}</div>
      ${C.xpNote ? `<div class="cs-note">${esc(C.xpNote)}</div>` : ''}`;
  }

  // ------------------------------------------------------------------ shop
  _shopItems() {
    const W = this.weapons, S = this.stats, P = this.player;
    const items = [];
    // ammunition: all that is missing, or as many magazines as the money is enough for
    const refill = (id, name, missing, mag, each, add) => {
      const all = Math.ceil(missing / mag), n = Math.min(all, Math.max(1, Math.floor(S.cash / each))), rounds = Math.min(missing, n * mag);
      return { id, sec: 'ammo', name, price: n * each, desc: missing <= 0 ? 'Reserve full' : n < all ? `+${rounds} rounds (${missing} to a full reserve)` : `Fill reserve (+${rounds} rounds)`, can: missing > 0 && S.cash >= n * each, owned: true, buy: () => add(rounds) };
    };
    for (const k of WEAPON_ORDER) {
      const d = WEAPONS[k];
      const price = Math.round(d.price * (1 - (this.mods.discount[k] || 0)));
      const lv = unlockLevel(progress.selected, k); if (W.owned[k] || lv === null) continue;   // the terminal sells a class its own guns only
      const open = this.mods.level >= lv;
      items.push({ id: 'w_' + k, sec: 'gun', name: d.name, price: open ? price : `LV ${lv}`, desc: open ? d.desc + (this.mods.discount[k] ? ` (${Math.round(this.mods.discount[k] * 100)}% class discount)` : '') : `Unlocks at ${CLASSES[progress.selected].name} level ${lv}. ${d.desc}`, lock: !open, can: open && S.cash >= price, buy: () => { W.give(k); this._hint = d.hint && [d.name, d.hint]; } });
    }
    for (const k of WEAPON_ORDER) {
      if (!W.owned[k]) continue;
      const d = W.defs[k], a = W.ammo[k];
      const short = d.name.split(' ').slice(1).join(' ') + ' AMMO';
      items.push(refill('a_' + k, short, d.maxReserve - a.res, d.mag, d.ammoPrice, (n) => { a.res = Math.min(d.maxReserve, a.res + n); }));
      if (d.tube) items.push(refill('t_' + k, '40 MM ROUNDS', d.tube.max - a.tres, 1, d.tube.price, (n) => { a.tres += n; }));
    }
    const armorMissing = this.mods.maxArmor - Math.round(P.armor);
    items.push({ id: 'armor', name: 'COMBAT VEST', price: armorMissing * 3, desc: `Absorbs 60% of incoming damage. Repair +${armorMissing}`, can: armorMissing > 0 && S.cash >= armorMissing * 3, buy: () => { P.armor = this.mods.maxArmor; } });
    const hpMissing = Math.round(P.maxHp - P.hp);
    items.push({ id: 'heal', name: 'FIELD TRAUMA KIT', price: Math.ceil(hpMissing * 1.5), desc: `Restore ${hpMissing} health`, can: hpMissing > 0 && S.cash >= Math.ceil(hpMissing * 1.5), buy: () => { P.hp = P.maxHp; } });
    items.push({ id: 'nade', name: 'FRAG GRENADE', price: 60, desc: `Fragmentation grenade (${W.grenadesN}/${this.mods.maxNades})`, can: W.grenadesN < this.mods.maxNades && S.cash >= 60, buy: () => { W.grenadesN++; } });
    const k = this._upgradeGun();
    for (const id of FIT[k]?.parts || []) {
      const p = PARTS[id], own = W.hasPart(k, id), on = W.fitted(k, id), price = own ? 0 : partPrice(id, WEAPONS[k].price);
      items.push({ id: 'p_' + id, sec: 'up', name: p.name, price, tag: on ? 'FITTED' : own ? 'FIT' : null, on, desc: p.desc, can: S.cash >= price, buy: () => { W.togglePart(k, id); this.rec.bought(k, W.parts[k].own); this._awards(); } });
    }
    return items;
  }

  /** the gun whose upgrades the terminal shows: the one picked there, else the one in hand */
  _upgradeGun() { const W = this.weapons; return this._upGun && W.owned[this._upGun] ? this._upGun : FIT[W.cur] ? W.cur : 'pistol'; }

  _buildShop() {
    $('shop-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-gun]'); if (b) { this._upGun = b.dataset.gun; this.audio.play('uiTick', null, { vol: 0.5, verb: 0.1 }); this._renderShop(); return; }
      const el = e.target.closest('.shop-item'); if (!el) return;
      const it = this._shopItems().find((i) => i.id === el.dataset.id);
      if (!it || !it.can) return;
      this.stats.cash -= it.price; it.buy(); this.audio.play('buy', null, { vol: 0.6 });
      this._renderShop();
    });
  }

  _renderShop() {
    $('shop-cash').textContent = this.stats.cash;
    const C = CLASSES[progress.selected], head = { gun: `${C.name} ARSENAL`, ammo: 'AMMUNITION', up: `UPGRADES${this.weapons.slots().filter((k) => FIT[k]).map((k) => `<button class="up-gun ${k === this._upgradeGun() ? 'on' : ''}" data-gun="${k}">${WEAPONS[k].name.split(' ')[0]}</button>`).join('')}`, kit: 'EQUIPMENT' }; let sec = '';
    $('shop').style.setProperty('--c', C.color);
    $('shop-list').innerHTML = this._shopItems().map((i) => { const s = i.sec || 'kit', h = s === sec ? '' : `<div class="shop-sec ${s}">${head[sec = s]}</div>`; return h + `<div class="shop-item ${i.can ? '' : 'disabled'} ${i.lock ? 'lock' : ''} ${i.owned ? 'owned' : ''} ${i.on ? 'fitted' : ''}" data-id="${i.id}"><div class="si-name">${i.name}</div><div class="si-price">${i.tag || i.price}</div><div class="si-desc">${i.desc}</div></div>`; }).join('');
  }

  openShop() {
    if (this.range) { if (!this.shopOpen) this.range.open(); return; }
    if (!this._shopAllowed() || this.shopOpen) return;
    this.shopOpen = true; this._upGun = null; this._renderShop(); this.show('shop', true); this.input.unlock();
  }
  /** survival only, between waves */
  _shopAllowed() { return !this.mission && this.waves.phase === 'prep'; }

  closeShop() {
    if (!this.shopOpen) return;
    this.shopOpen = false; this.show('shop', false); this.range?.close();
    if (this._hint) { this.message(...this._hint, 4); this._hint = null; }
    if (this.state === 'playing' && !this.testMode) {
      this.input.lock();
      // browsers refuse to re-grab the mouse from an Esc press (Esc is not a user gesture):
      // stay in the game and ask for a click, never fall through to the pause menu
      clearTimeout(this._resumeT);
      this._resumeT = setTimeout(() => { if (this.state === 'playing' && !this.input.locked && !this.shopOpen) this.show('click-resume', true); }, 350);
    }
  }

  // ===================================================================== callbacks
  /** y: world floor height of the spawn (stacked maps) */
  spawnZombie(type, x, z, mods, y = 0) {
    const P = this.player.pos;
    const yaw = Math.atan2(P.x - x, P.z - z);
    const zb = this.zombies.spawn(type, x, z, { yaw, y, ...mods, riseDur: Math.random() < 0.45 ? rnd(1.4, 2.2) : 0.01 });
    zb.groanT = rnd(0.5, 4); zb.stepAcc = 0; zb.prevX = x; zb.prevZ = z;
    if (type === 'boss') {
      this.boss = zb;
      this.message('SUBJECT ZERO', 'THE FIRST INFECTED HAS BREACHED CONTAINMENT', 4, true);
      this.audio.play('roar', { x, y: 2, z }, { vol: 1.5, ref: 8, occlude: false });
    }
    return zb;
  }

  /** Patients lie in wait on free beds (maps with beds): out of sight and not beside the player */
  fillBeds(n, mods = {}, ok = null) {
    const L = this.level, P = this.player.pos, out = [];
    const free = (L.beds || []).filter((b) => (!ok || ok(b)) && Math.hypot(b.x - P.x, b.z - P.z, (b.y - P.y) * 2) > 9 && !this.zombies.active.some((z) => z.alive && z.state === 'lie' && z.ambush?.bed === b)
      && !(Math.abs(b.y - P.y) < 2 && L.los(P.x, P.z, b.x, b.z, 1.5, P.y, b.y) && this.inView(b.x, b.top + 0.3, b.z)));
    for (; n > 0 && free.length; n--) {
      const b = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      const z = this.spawnZombie('patient', b.x, b.z, { ...mods, ambush: { bed: b, back: b.back, floorY: b.y } }, b.top); z.yaw = b.yaw; out.push(z);
    }
    return out;
  }

  /** the drowned come out of the sea: up the quay walls round the player, near enough to be met there.
   *  o: { min, max } metres from the player, at: [x, z] another place to come up around, ok(edge) */
  fromSea(n, mods = {}, o = {}) {
    const S = this.level.sea, P = this.player.pos, out = []; if (!S) return out;
    const [ax, az] = o.at || [P.x, P.z], busy = (e) => this.zombies.active.some((z) => z.alive && (z.swim ? Math.hypot(z.swim.edge.x - e.x, z.swim.edge.z - e.z) : z.climb ? Math.hypot(z.climb.x - e.x, z.climb.z - e.z) : 9) < 1.4);
    const L = S.edges().filter((e) => { const d = Math.hypot(e.x - ax, e.z - az); return d > (o.min ?? 6) && d < (o.max ?? 34) && Math.hypot(e.x - P.x, e.z - P.z) > 4 && (!o.ok || o.ok(e)) && isFinite(this.flow.distAt(e.x, e.z, 0)); }).map((e) => [e, Math.hypot(e.x - ax, e.z - az) + Math.random() * 14]).sort((a, b) => a[1] - b[1]);
    for (const [e] of L) { if (out.length >= n) break; if (busy(e)) continue; const d = rnd(6.5, 10); out.push(this.spawnZombie('drowned', e.x + e.nx * d, e.z + e.nz * d, { ...mods, yaw: Math.atan2(-e.nx, -e.nz), swim: { edge: e, d, up: rnd(2.6, 4.6) } }, S.y - 2.6)); }
    return out;
  }

  onWaveStart(w, boss, intro) {
    if (this.level.beds) { const lying = this.zombies.active.filter((z) => z.state === 'lie' && z.alive).length; this.fillBeds(Math.min(2 + Math.floor(w / 2), 7) - lying, this.waves.mods); }
    this.message(boss ? 'FINAL WAVE' : `WAVE ${w}`, intro || (boss ? 'ELIMINATE SUBJECT ZERO' : 'HOSTILES INBOUND'), 3.5, boss);
    this.audio.play('alarm', null, { vol: 0.12, verb: 1.2, rateVar: 0 });
    const P = this.player; P.secondWindUsed = false; this.rec.waveStart(this.stats);
    if (this.mods.waveArmor) P.armor = Math.max(P.armor, Math.min(this.mods.maxArmor, this.mods.waveArmor));
    this.closeShop();
    if (!$('classes').classList.contains('hidden') && this.classFrom === 'shop') { saveProgress(); this.applyMods(); this.show('classes', false); if (!this.testMode) this.input.lock(); }
  }

  onWaveCleared(w) {
    const bonus = 100 + w * 40;
    this.stats.cash += bonus; this.stats.score += w * 100;
    this.message('WAVE CLEARED', `+${bonus} CREDITS  ·  PRESS B FOR SUPPLY TERMINAL`, 4);
    this.weapons.grenadesN = Math.min(this.mods.maxNades, this.weapons.grenadesN + 1);
    saveProgress(); this.rec.waveClear(w, this.waves.mode, this.stats, this.player.hp); saveRecord(); this._awards();
    saveRun(this._snapshot());
  }

  onVictory() {
    this.stats.bossKilled = true; this.rec.waveClear(this.waves.wave, this.waves.mode, this.stats, this.player.hp); this.rec.win(this.map.id); saveRecord(); this._awards();
    setTimeout(() => this._endScreen(true), 3500);
    this.message('FACILITY SECURED', 'SUBJECT ZERO TERMINATED', 4);
  }

  _onShot(_, d) { this.stats.shots++; if (!d?.quiet) this.noise = 0.25; }   // wakes what lies in wait nearby

  /** the MD-7's needle: healed, or why not */
  _onSerum(what, hp) {
    const P = this.player; if (what !== 'heal') { this.message('', what === 'full' ? 'HEALTH IS FULL' : 'NOT ENOUGH SERUM — HITS FILL THE VIAL', 1.3); return; }
    const before = P.hp; P.heal(Math.round(hp * this.mods.stimHeal / 35)); if (this.mods.combatStim) P.buffT = 5;
    this.addXp('surgeon', (P.hp - before) * 4); this.message('', `SERUM INJECTED +${Math.round(P.hp - before)}`, 1.2);
  }

  _onHits(list) {
    let kill = false, head = false;
    for (const h of list) {
      if (this.weapons.defs[h.weapon]?.inject) this.weapons.fillSerum(h.dmg, h.weapon);
      const z = h.zombie;
      if (z.dummy) { this.stats.hits++; if (h.head) head = true; continue; }
      if (this.range && !z.def.boss) this.range.log(h.dmg, h.zone, h.point, this.player.pos.distanceTo(z.pos));
      this.stats.hits++;
      if (h.head) head = true;
      if (z.def.boss && !z.dead) this._bossBar(z);
      const xpDmg = Math.min(h.dmg, z.maxHp) * 0.15 + (h.killed ? z.def.score * 3 : 0);
      const cls = WEAPON_CLASS[h.weapon];
      if (cls && cls === progress.selected || h.weapon === 'pistol' && progress.selected === 'demolisher') this.addXp(progress.selected, xpDmg);   // it starts with nothing else to shoot
      else if (progress.selected === 'surgeon') this.addXp('surgeon', xpDmg * 0.5);
      if (!h.killed) {
        if (Math.random() < 0.35) this.audio.play(z.def.mass > 3 ? 'groanDeep' : 'snarl', z.pos.clone().setY(1.5), { vol: 0.6, rate: z.type === 'screamer' ? 1.4 : 1 });
        this._limbs(h); continue;
      }
      kill = true;
      this._kill(h);
    }
    if (kill && !this.range) { this.rec.hits(list); this._awards(); }
    const hm = $('hitmarker');
    hm.className = kill ? 'kill' : head ? 'head' : '';
    hm.style.transition = 'none'; hm.style.opacity = 1; void hm.offsetWidth; hm.style.transition = 'opacity .25s .05s'; hm.style.opacity = 0;
    this.audio.play('hitmark', null, { vol: kill ? 0.5 : 0.25, rate: kill ? 0.7 : 1 });
  }

  /** a hit that may cost an arm or a leg: every limb takes so much, and heavy weapons count for more */
  _limbs(h) {
    const z = h.zombie; if (!settings.gore || z.def.boss) return;
    if (h.explosive) {
      if (h.dmg < z.maxHp * 0.35 && !h.killed) return;
      const parts = ['farmL', 'farmR', 'shinL', 'shinR', 'uarmL', 'uarmR', 'thighL', 'thighR'], n = h.killed ? (h.dmg > 150 ? 1 + (Math.random() * 2.4 | 0) : Math.random() < 0.5 ? 1 : 0) : Math.random() < 0.45 ? 1 : 0;
      for (let i = 0; i < n; i++) this._takeOff(z, parts[Math.random() * (h.dmg > 200 ? 8 : 4) | 0], h.dir, true, 3);
      if (h.killed && h.dmg > 150 && Math.random() < 0.4) this._takeOff(z, 'head', h.dir, Math.random() < 0.5, 3);
      return;
    }
    const m = /^(uarm|farm|hand|thigh|shin|foot)([LR])$/.exec(h.bone || ''), k = SEVER[h.weapon]; if (!m || !k) return;
    const up = m[1] === 'uarm' || m[1] === 'thigh', near = k >= 1.5 && this.player.pos.distanceTo(z.pos) < 4.5, side = m[2];
    const part = (m[1] === 'thigh' || m[1] === 'shin' || m[1] === 'foot' ? (up && near ? 'thigh' : 'shin') : up && near ? 'uarm' : 'farm') + side, key = (/thigh|shin/.test(part) ? 'leg' : 'arm') + side;
    z.limbHit[key] = (z.limbHit[key] || 0) + h.dmg * k * (h.killed ? 1.8 : 1);
    if (z.limbHit[key] >= z.limbHp(part)) this._takeOff(z, part, h.dir, true);
  }

  /** part leaves zombie z along dir; whole: it flies off in one piece, otherwise it bursts */
  _takeOff(z, part, dir, whole, force = 1) {
    if (!settings.gore) return false;
    const M = z.sever(part); if (!M) return false;
    const fx = this.fx, at = new THREE.Vector3().setFromMatrixPosition(M), leg = /shin|thigh/.test(part);
    fx.goreBurst(at.clone(), dir, whole ? 3 : 6); this.audio.play('gib', at.clone(), { vol: part === 'head' ? 0.9 : 0.75, rate: leg ? 0.85 : 1 });
    if (whole) this.zombies.limbs.throw(z, part, M, new THREE.Vector3(dir.x * rnd(1.2, 2.6) * force + rnd(-0.6, 0.6), rnd(1.2, 2.6) * Math.sqrt(force), dir.z * rnd(1.2, 2.6) * force + rnd(-0.6, 0.6)).addScaledVector(z.vel, 0.4), this.scene);
    const bone = part === 'head' ? z.b.neck : z.b[part], n = z.spawnN; this.stats.limbs = (this.stats.limbs || 0) + 1; if (!this.range) count('limbs');
    fx.bloodFountain(() => (z.active && z.spawnN === n ? bone.getWorldPosition(new THREE.Vector3()) : null), part === 'head' ? 1.6 : 0.9);
    if (!z.dead) z.hp = Math.max(1, z.hp - z.maxHp * (leg ? 0.3 : 0.15) * (z.def.mass > 3 ? 0.5 : 1));   // the loss itself costs it dearly, so aiming low is never a waste
    if (!z.dead && z.legsOff > 1 && z.armsOff > 1) { const res = z.damage(z.hp + 1, 'torso', null, dir); if (res.killed) this._kill({ zombie: z, zone: 'torso', dmg: 1, dir, weapon: 'bleed', bone: null }); }
    return true;
  }

  _kill(h) {
    const z = h.zombie, S = this.stats, fx = this.fx;
    S.kills++;
    const headK = h.zone === 'head';
    if (headK) S.heads++;
    if (!this.range) this.rec.kill(h.weapon, headK);
    const pts = z.def.score * (headK ? 1.5 : 1) * (1 + this.waves.wave * 0.05);
    S.score += Math.round(pts); S.cash += z.def.cash + (headK ? 5 : 0);
    this.waves.onKill();
    this.audio.play('killconfirm', null, { vol: headK ? 0.55 : 0.35, rate: headK ? 1.3 : 1 });
    if (headK && this.mods.focus && this.focusCd <= 0 && Math.random() < 0.25) { this.slowT = 0.45; this.focusCd = 10; this.pipeline.fx.flash = Math.max(this.pipeline.fx.flash, 0.15); }
    this._feed(z, headK, z.def.cash + (headK ? 5 : 0));
    // gore
    const strong = h.dmg > 70 || ['shotgun', 'dbarrel', 'as20', 'md12', 'sniper', 'am50', 'launcher'].includes(h.weapon) || ['rifle', 'ak', 's17', 'l60', 'r203'].includes(h.weapon) && Math.random() < 0.5;
    if (headK && strong) this._takeOff(z, 'head', h.dir, !['shotgun', 'dbarrel', 'as20', 'md12'].includes(h.weapon) && Math.random() < 0.35);
    this._limbs(h);
    this.audio.play(z.def.mass > 3 ? 'groanDeep' : 'grunt', z.pos.clone().setY(1.2), { vol: 0.8, rate: z.type === 'screamer' ? 1.6 : 0.8 });
    // blood pool where the body settles
    setTimeout(() => { if (z.active && z.dead) fx.bloodPool(z.b.spine.getWorldPosition(new THREE.Vector3()), z.def.mass > 3 ? 1.8 : 1); }, 1500);
    if (z.def.boss) { this.stats.bossKilled = true; this._bossBar(null); this.boss = null; }
  }

  _feed(z, head, cash) {
    const names = { walker: 'Infected', runner: 'Sprinter', brute: 'Brute', crawler: 'Crawler', screamer: 'Shrieker', patient: 'Patient', lineman: 'Track Worker', drowned: 'Drowned', riot: 'Riot', boss: 'SUBJECT ZERO' };
    const el = document.createElement('div');
    if (head) el.className = 'hs';
    el.innerHTML = `${head ? 'HEADSHOT · ' : ''}${names[z.type]}${this.mission ? '' : `<b>+${cash}</b>`}`;
    const kf = $('kill-feed'); kf.prepend(el);
    while (kf.children.length > 6) kf.lastChild.remove();
    setTimeout(() => el.remove(), 3000);
  }

  _bossBar(z) {
    let el = $('boss-bar');
    if (!z) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'boss-bar';
      el.innerHTML = '<div class="bb-name">SUBJECT ZERO</div><div class="bb-track"><div class="bb-fill"></div></div>';
      $('hud').appendChild(el);
    }
    el.querySelector('.bb-fill').style.width = (clamp(z.hp / z.maxHp, 0, 1) * 100).toFixed(1) + '%';
  }

  _onExplosion(p, dist) {
    this.mission?.onImpact(p);
    this.pipeline.fx.flash = Math.max(this.pipeline.fx.flash, clamp(1 - dist / 25, 0, 1) * 0.6);
  }

  _onPlayerDamage(a, from) {
    this.stats.dmgTaken += a;
    this.pipeline.fx.damage = Math.min(1, this.pipeline.fx.damage + 0.35 + a / 60);
    if (Math.random() < 0.6) this.audio.play('grunt', null, { vol: 0.5, rate: 1.15 });
    this.audio.play('imp_flesh', null, { vol: 0.6 });
    if (from) {
      const P = this.player;
      const ang = Math.atan2(from.x - P.pos.x, from.z - P.pos.z);
      const rel = ang - P.yaw + Math.PI;
      const el = document.createElement('div'); el.className = 'dmg-ind';
      el.style.transform = `rotate(${(-rel * 180 / Math.PI).toFixed(1)}deg)`;
      $('dmg-indicators').appendChild(el);
      setTimeout(() => el.remove(), 1200);
    }
  }

  _zombieCtx() {
    if (this._zctx) return this._zctx;
    const P = this.player, A = this.audio;
    const zpos = (z, y = 1.5) => ({ x: z.pos.x, y: z.pos.y + y * z.scale, z: z.pos.z });
    this._zctx = {
      player: { pos: P.pos, damage: (amt, from, knock) => P.damage(amt, from, knock) },
      flow: this.flow, level: this.level, time: 0,
      speedBoost: (z) => (this.mission ? 1 : this.waves.speedBoost(z)),
      // the scream calls the horde: everything that hears it comes faster, and more of them come
      onScreamStart: (z) => {
        A.play('scream', zpos(z), { vol: 1.3, ref: 5, occlude: false });
        const d = z.pos.distanceTo(P.pos); if (d < 26) P.shake = Math.max(P.shake, 0.4 * (1 - d / 26));
        for (const o of this.zombies.active) if (!o.dead && !o.decor && o !== z && o.pos.distanceTo(z.pos) < 24) { o.aggro = Math.max(o.aggro, 3); if (o.state === 'lie' && o.ambush) o.ambush.fuse ||= 0.3 + Math.random() * 1.5; }
        if (this.mission) this.mission.onScream(z); else this.waves.onScream?.();
      },
      onScream: (z, dt) => {
        const d = Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z);
        if (d < 11 && this.level.los(z.pos.x, z.pos.z, P.pos.x, P.pos.z, 1.5, z.pos.y, P.pos.y)) {
          const k = 1 - d / 11;
          this.pipeline.fx.scream = Math.max(this.pipeline.fx.scream, k);
          P.damage(5 * k * dt, null, 0, true); P.shake = Math.max(P.shake, 0.35 * k);
        }
      },
      onBossRage: (z) => { A.play('roar', zpos(z, 2), { vol: 1.6, ref: 8, occlude: false }); this.message('SUBJECT ZERO IS ENRAGED', '', 2.5, true); },
      onBossCharge: (z) => A.play('roar', zpos(z, 2), { vol: 1.2, ref: 6, rate: 1.15 }),
      onBossSlam: (z) => { A.play('explosion', zpos(z, 1), { vol: 0.7, rate: 1.5 }); const d = z.pos.distanceTo(P.pos); P.shake = Math.max(P.shake, clamp(1.3 - d / 12, 0, 1)); },
      onCover: (n, z, a) => { const at = new THREE.Vector3(0, 0.047, -0.21); if (n.gun) { n.gun.updateWorldMatrix(true, false); n.gun.localToWorld(at); } else at.set(n.pos.x + Math.sin(n.yaw) * 0.62, n.pos.y + 1.45, n.pos.z + Math.cos(n.yaw) * 0.62); A.play('shot_pistol', at, { vol: 0.8, ref: 5 }); this.fx.add.emit({ pos: new THREE.Vector3(at.x, at.y, at.z), life: 0.05, size: 0.22, color: [1, 0.7, 0.35], glow: 8 }); this.fx.add.emit({ pos: new THREE.Vector3(at.x, at.y, at.z), life: 0.04, size: 0.5, color: [1, 0.55, 0.25], glow: 2 });
        const d = new THREE.Vector3(z.pos.x - at.x, 0, z.pos.z - at.z).normalize(), p = new THREE.Vector3(z.pos.x - d.x * 0.2, z.pos.y + 1.3 * z.scale, z.pos.z - d.z * 0.2); z.damage(a.dmg, 'torso', p, d, {}); A.play('imp_flesh', { x: p.x, y: p.y, z: p.z }, { vol: 0.5, ref: 2 }); },
      onWake: (z) => { A.play('snarl', zpos(z, 0.5), { vol: 1.3, ref: 3, rate: 1.12 }); A.play('mech', zpos(z, 0.3), { vol: 0.7, rate: 0.55 }); },
      onFall: (z) => A.play('zstepHeavy', zpos(z), { vol: 0.7, ref: 2, rate: z.pos.y > 1 ? 1.25 : 1 }),
      onClimb: (z) => { A.play('mech', zpos(z, 0.6), { vol: 0.35, rate: 0.5 }); if (Math.random() < 0.6) A.play('snarl', zpos(z), { vol: 0.7, ref: 2.5 }); },
      onSurface: (z) => { this.level.sea.drop(z.pos.x, z.pos.z, 2.6); A.play('gurgle', { x: z.pos.x, y: this.level.sea.y + 0.3, z: z.pos.z }, { vol: 1.0, ref: 3 }); },
      onPaddle: (z) => { const S = this.level.sea, s = Math.sin(z.yaw), c = Math.cos(z.yaw), q = (z.swim.side = -(z.swim.side || 1)) * 0.3; this.fx.splash(z.pos.x + s * 0.5 + c * q, S.y, z.pos.z + c * 0.5 - s * q, 0.35); if (z.distToPlayer < 24) A.play('zwade', { x: z.pos.x, y: S.y, z: z.pos.z }, { vol: 0.5, ref: 2.2 }); },
      onClimbOut: (z) => { const at = { x: z.pos.x, y: this.level.sea.y, z: z.pos.z }; A.play('splash', at, { vol: 0.8, ref: 3, rate: 0.85 }); this.fx.splash(at.x, at.y, at.z, 2.2); if (Math.random() < 0.7) A.play('gurgle', at, { vol: 0.9, ref: 3, rate: 1.1 }); },
      onLunge: (z) => A.play('snarl', zpos(z), { vol: 1.0, ref: 2.5, rate: 1.2 }),
      onRage: (z) => A.play('groanDeep', zpos(z), { vol: 1.2, rate: 1.2 }),
      onAttackStart: (z) => A.play(z.def.mass > 3 ? 'groanDeep' : 'snarl', zpos(z), { vol: 0.9, rate: z.type === 'screamer' ? 1.5 : z.type === 'runner' ? 1.15 : 1 }),
      onLimbLand: (s, v) => { const p = s.p[0]; A.play('imp_flesh', { x: p.x, y: p.y, z: p.z }, { vol: Math.min(0.8, 0.2 + v * 0.12), ref: 1.5, rate: 0.7 }); if (s.hits === 1) this.fx.decals.add(new THREE.Vector3(p.x, this.fx.groundY(p), p.z), new THREE.Vector3(0, 1, 0), (Math.random() * 4) | 0, rnd(0.18, 0.34)); },
      onAttackSwing: (z, close) => A.play('swish', zpos(z, 1.2), { vol: close ? 0.6 : 0.35, rate: z.def.mass > 3 ? 0.6 : 1 }),
      unstick: (z) => {
        if (this.inView(z.pos.x, z.pos.y + 1, z.pos.z) && this.level.los(z.pos.x, z.pos.z, P.pos.x, P.pos.z, 1.5, z.pos.y, P.pos.y)) return;
        const p = this.waves.spawnPoint(10); if (p) { z.pos.x = p.x; z.pos.z = p.z; z.pos.y = p.y || 0; z.prevX = p.x; z.prevZ = p.z; }
      },
    };
    return this._zctx;
  }

  _flashReach(o, d) {
    const h = this.level.raycast(o, d, 0.6);
    return h ? Math.max(0, Math.min(0.3, h.t - 0.3)) : 0.3;
  }

  inView(x, y, z) {
    _pm.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_pm);
    return _fr.containsPoint(_v2.set(x, y, z));
  }

  _zombieAudio(dt) {
    const P = this.player.pos;
    for (const z of this.zombies.active) {
      if (z.decor) continue;
      const dx = z.pos.x - z.prevX, dz = z.pos.z - z.prevZ;
      z.prevX = z.pos.x; z.prevZ = z.pos.z;
      if (z.dead) continue;
      const dist = Math.hypot(z.pos.x - P.x, z.pos.z - P.z);
      z.groanT -= dt;
      if (z.wetT > 0 && z.state !== 'swim' && dist < 22) {   // it has come out of the sea: water runs off it
        z.wetT -= dt; z.dripT = (z.dripT || 0) - dt * (z.wetT > 5 ? 3 : 1);
        if (z.dripT <= 0) { z.dripT = 0.07; this.fx.drip(z.pos.x, z.pos.y + rnd(0.5, 1.45) * z.scale, z.pos.z); }
      }
      if (z.groanT <= 0 && z.state !== 'rise' && z.state !== 'lie' && !(z.swim && !z.swim.out)) {
        z.groanT = z.type === 'runner' ? rnd(1.5, 4) : rnd(3.5, 9);
        if (dist < 32) {
          const name = z.def.mass > 3 ? 'groanDeep' : z.type === 'runner' && Math.random() < 0.6 ? 'snarl' : z.def.wet ? 'gurgle' : 'groan';
          this.audio.play(name, { x: z.pos.x, y: (z.crawls ? 0.4 : 1.55) * z.scale, z: z.pos.z }, { vol: z.def.boss ? 1.4 : 0.75, ref: 2.5, rate: z.type === 'screamer' ? 1.45 : z.type === 'crawler' ? 1.1 : z.def.boss ? 0.7 : 1, rateVar: 0.12 });
        }
      }
      if (z.legless) {   // it leaves a trail, and it runs dry
        z.trail = (z.trail || 0) + Math.hypot(dx, dz);
        if (z.trail > 0.3 && z.bled < 34) { z.trail = 0; z.bled++; this.fx.trailBlood(z.pos, z.yaw, 1 - z.bled / 50); }
        if (z.bleed > 0 && (z.bleed -= dt) <= 0) { const dir = new THREE.Vector3(Math.sin(z.yaw), 0, Math.cos(z.yaw)); if (z.damage(z.hp + 1, 'torso', null, dir, { force: 0.3 }).killed) { this._kill({ zombie: z, zone: 'torso', dmg: 1, dir, weapon: 'bleed', bone: null }); continue; } }
      }
      z.stepAcc += Math.hypot(dx, dz);
      const stride = z.def.stride * 0.5 * z.scale;
      if (z.stepAcc > stride) {
        z.stepAcc = 0;
        if (z.def.wet && dist < 14) this.audio.play('plunk', { x: z.pos.x, y: z.pos.y + 0.1, z: z.pos.z }, { vol: 0.16, ref: 1.5, rate: 0.55 });
        if (dist < 16) this.audio.play(z.def.mass > 3 ? 'zstepHeavy' : 'zstep', { x: z.pos.x, y: 0.1, z: z.pos.z }, { vol: z.def.mass > 3 ? 0.9 : z.type === 'runner' ? 0.55 : 0.35, ref: 1.5, verb: 0.5 });
      }
    }
  }

  // ===================================================================== frame
  _frame() {
    requestAnimationFrame(() => this._frame());
    const now = performance.now();
    let dt = Math.min((now - this.last) / 1000, 0.05); this.last = now;
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; }
    if (this.state === 'paused' || this.state === 'loading') { this.input.endFrame(); if (this.state === 'paused') this._render(0); return; }
    if (this.timeScale) dt *= this.timeScale;
    if (this.slowT > 0) { this.slowT -= dt; dt *= 0.35; }
    this.focusCd = Math.max(0, (this.focusCd || 0) - dt);
    this.time += dt;
    const playing = this.state === 'playing' || this.state === 'dead' || this.state === 'won';
    if (playing) this._update(dt);
    else this._menuCam(dt);
    this._render(dt);
    this.input.endFrame();
  }

  _menuCam(dt) {
    // title screen: the staged figure (menustage.js) owns the camera and borrows the lights
    if (!this.stage.on) this.stage.enter();
    if (!this.armory.on) { this.stage.update(dt); this.weapons.holder.visible = false; this.vmBounce.intensity = 0; }
    this.world.update(dt, this.time, this.camera.position); this.world.rain?.update(dt, this.time, this.camera, this.pipeline.h); if (this.armory.on) this.armory.update(dt);
    if (this.audio.ready) this.audio.updateListener(this.camera.position, new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion), new THREE.Vector3(0, 1, 0), 0.5);
    this._zombieCtx().time = this.time;
    this.zombies.update(dt, this._zombieCtx(), this.camera);
    this.fx.update(dt);
  }

  _update(dt) {
    const P = this.player, W = this.weapons, I = this.input, S = this.stats;
    const alive = !P.dead;
    S.time += dt;
    // ---- input
    if (alive && I.locked) P.look(I.mouse.dx, I.mouse.dy, settings.sensitivity);
    const usable = alive ? (this.mission || this.range)?.usable : null;
    if (I.hit('KeyF') && !usable && $('intel').classList.contains('on')) { $('intel').classList.remove('on'); }
    else if (I.hit('KeyF') && !usable) { this.flashOn = !this.flashOn; this.audio.play('dry', null, { vol: 0.4, rate: 1.4 }); }
    if (I.hit('KeyB')) { if (this.shopOpen) this.closeShop(); else this.openShop(); }
    if (I.hit('KeyH') && P.medCharge >= 1 && P.hp < P.maxHp && alive) {
      const before = P.hp, amt = Math.round(this.mods.stimHeal); P.heal(amt); P.medCharge = 0;
      if (this.mods.combatStim) P.buffT = 5;
      this.addXp('surgeon', (P.hp - before) * 4);
      this.audio.play('magIn', null, { vol: 0.5, rate: 0.7 }); this.message('', `STIM INJECTED +${amt}`, 1.2);
    }
    // demolisher grenade resupply
    if (this.mods.resupply && alive) { this.resupplyT += dt; if (this.resupplyT > this.mods.resupply) { this.resupplyT = 0; if (this.weapons.grenadesN < this.mods.maxNades) { this.weapons.grenadesN++; this.audio.play('pin', null, { vol: 0.3 }); } } }
    if (I.hit('Enter')) { if (this.mission) this.radio.skip(); else if (this.waves.phase === 'prep' && this.waves.prepT > 3) this.waves.prepT = 3; }

    // ---- player
    if (alive && this.mission?.riding) this.mission.rideUpdate(dt);   // in the helicopter's door
    else if (alive) {
      P.update(dt, I, {
        blockSprint: W.state === 'reload' && false, firing: W.firing, carry: W.def.heavy || 1,
        onStep: (sprint, crouch) => {
          const L = this.level, zd = L.zoneData(P.pos.x, P.pos.z, P.pos.y);
          const fy = L.multi ? L.floorH(P.pos.x, P.pos.z, L.floorAt(P.pos.x, P.pos.y, P.pos.z)) : 0;
          if (P.wade > 0.06) { this.audio.play('wade', null, { vol: crouch ? 0.16 : sprint ? 0.5 : 0.32, verb: 0.7, rateVar: 0.14 }); return; }
          const surf = L.relief && L.kindAt(Math.floor(P.pos.x), Math.floor(P.pos.z)) === 'metal' ? 'step_metal' : this.world.rain?.open(P.pos.x, P.pos.y + 0.3, P.pos.z) ? 'step_wet' : P.pos.y - fy > 0.3 ? 'step_metal' : zd?.floor === 'floorDiamond' ? 'step_metal' : (zd?.wet || /Wet/.test(zd?.floor || '')) ? 'step_wet' : 'step_concrete';
          this.audio.play(surf, null, { vol: crouch ? 0.12 : sprint ? 0.42 : 0.26, verb: 0.5, rateVar: 0.1 });
        },
        onLand: (k) => { if (this.level.water?.over(P.pos.x, P.pos.y, P.pos.z) > 0.06) this.level.water.drop(P.pos.x, P.pos.z, 2 + k * 3); else this.audio.play('step_concrete', null, { vol: 0.3 + k * 0.4, rate: 0.8 }); },
      });
      const K = this.map.keep; if (K && P.pos.x < K.x0 && this.level.zoneData(P.pos.x, P.pos.z, P.pos.y)?.key.startsWith(K.zone)) { P.pos.x = K.x0; P.vel.x = Math.max(0, P.vel.x); }
    } else {
      // death camera: fall over
      if (this.range) { this.range.revive(); return; }
      if (!this.deadT) this.deadY = this.level.multi ? this.level.floorH(P.pos.x, P.pos.z, this.level.floorAt(P.pos.x, P.pos.y, P.pos.z)) : 0;
      this.deadT += dt;
      P.pos.y = this.deadY + Math.max(-1.2, -this.deadT * 2.2);
      P.roll = Math.min(1.1, this.deadT * 1.4);
      P.bobAmt = 0;
      if (this.state === 'playing') { this.state = 'dead'; this.audio.play('grunt', null, { vol: 0.8, rate: 0.7 }); this.input.unlock(); setTimeout(() => this._endScreen(false), 2600); }
    }
    this.level.water?.legs(P, dt);
    const bob = P.applyCamera(this.time);
    if (!alive) { this.camera.position.y = Math.max(this.deadY + 0.25, P.eye.y); }
    // fov / zoom
    this.camera.fov = settings.fov / (W.zoom || 1) + W.fovKick / (W.zoom || 1); this.camera.updateProjectionMatrix();

    // ---- weapons
    W.update(dt, I, P, this.time, bob);

    // ---- world / AI
    this.world.pushAt = P.pos;   // grass parts around the player's legs
    this.world.update(dt, this.time, this.camera.position); this.world.rain?.update(dt, this.time, this.camera, this.pipeline.h);
    this.flow.update(P.pos.x, P.pos.z, P.pos.y);
    const zc = this._zombieCtx(); zc.time = this.time; zc.noise = this.noise = Math.max(0, (this.noise || 0) - dt);
    zc.escort = this.escort && this.escort.active && !this.escort.safe ? this.escort : null; zc.zombies = this.zombies.active; zc.still = this.still || 0; zc.stillYaw = this.stillYaw || 0;
    if (!this.freezeAI) { this.zombies.update(dt, zc, this.camera); this.world.capBeams?.update(dt, this.zombies.active, this.camera.position, this.level); }
    if (this.escort?.active) {
      const n = this.escort, list = zc.people = this.mates?.length ? [n, ...this.mates.filter((q) => q.active && q !== n)] : [n];
      // the infected climb over containers, people do not: on a map with ledges they get a way of their own
      let c = zc; if (this.flow.climb) { const F = this._walkFlow?.level === this.level ? this._walkFlow : (this._walkFlow = new FlowField(this.level)); F.update(P.pos.x, P.pos.z, P.pos.y); c = this._pctx ||= {}; Object.assign(c, zc); c.flow = F; }
      for (const q of list) { if (!this.freezeAI) q.update(dt, c); q.setLOD(this.camera.position.distanceTo(q.pos), 1); }
    }
    if (alive) this._bodyBlock();
    this._zombieAudio(dt);
    if (this.state === 'playing') { if (this.mission) this.mission.update(dt, I); else if (this.range) this.range.update(dt, I); else this.waves.update(dt); }
    if (this.radio && this.state !== 'paused') this.radio.update(dt);
    this.fx.update(dt);

    // ---- flashlight (lags slightly behind view)
    const cam = this.camera;
    const fwd = _v.set(0, 0, -1).applyQuaternion(cam.quaternion);
    this.flashDir.lerp(fwd, 1 - Math.exp(-dt * 18)).normalize();
    this.flashI += ((this.flashOn && alive ? 1 : 0) - this.flashI) * Math.min(1, dt * 20);
    const right = _v2.set(1, 0, 0).applyQuaternion(cam.quaternion);
    const upv = _v3.set(0, 1, 0).applyQuaternion(cam.quaternion);
    // weapon-mounted light at the rail, a little ahead of the eye (never inside a wall). Being on
    // layer 0 it doesn't light the viewmodel, so it no longer has to be pushed out to the surface.
    this.flash.position.copy(cam.position).addScaledVector(right, 0.09 * (1 - W.ads)).addScaledVector(fwd, this._flashReach(cam.position, fwd)).addScaledVector(upv, -0.07);
    this.flash.target.position.copy(this.flash.position).addScaledVector(this.flashDir, 10);
    this.flash.target.updateMatrixWorld();
    const flick = 1 - (Math.random() < 0.003 ? 0.4 : 0);
    // near dimming: a surface filling the beam within ~1.5 m gets less power, like eyes squinting
    // at a hand-held light (smoothed so walking past a doorframe doesn't pop)
    // (zombies count too: a face right in the beam is the classic blow-out)
    const hit = this.level.raycast(this.flash.position, this.flashDir, 1.6);
    const zh = this.zombies ? this.zombies.raycast(this.flash.position, this.flashDir, 1.6, { corpses: true }) : null;
    const nt = Math.min(hit ? hit.t : 9, zh ? zh.t + 0.15 : 9);
    const nearK = nt < 1.6 ? clamp(Math.pow(nt / 1.6, 1.2), 0.35, 1) : 1;
    this.flashNear = (this.flashNear ?? 1) + (nearK - (this.flashNear ?? 1)) * Math.min(1, dt * 10);
    this.flash.intensity = this.flashI * 85 * flick * this.flashNear;
    this.level.water?.beam(this.flash, this.flashDir);
    const bh = this.level.raycast(this.flash.position, this.flashDir, 12);
    const bd = bh ? bh.t : 12;
    this.vmBounceD = (this.vmBounceD ?? bd) + (bd - (this.vmBounceD ?? bd)) * Math.min(1, dt * 12);
    this.vmBounce.position.copy(this.flash.position).addScaledVector(this.flashDir, Math.max(0.35, this.vmBounceD - 0.05));
    this.vmBounce.intensity = this.flash.intensity * 0.45 * 0.5 * Math.tan(this.flash.angle) ** 2 * (bh ? 1 : 0.3);

    // ---- screen fx
    const fxp = this.pipeline.fx;
    fxp.damage = Math.max(0, fxp.damage - dt * 1.6);
    fxp.lowHP = clamp((40 - P.hp) / 40, 0, 1);
    fxp.scream = Math.max(0, fxp.scream - dt * 1.2);
    fxp.flash = Math.max(0, fxp.flash - dt * 2.5);
    this.audio.ambientTick(dt, P.pos); this._rainT = (this._rainT || 0) - dt; if (this._rainT <= 0) { this._rainT = 0.15; this.audio.rainBed(this.world.rain ? this.world.rain.exposure(this.camera.position) : null); }
    if (this.level.ride) { const k = this.level.ride.speed / 17, on = alive && this.level.zoneData(P.pos.x, P.pos.z, P.pos.y)?.key.startsWith('ride'); this.audio.rideBed(on ? k : null); if (on && k > 0.05) P.shake = Math.max(P.shake, (0.36 + 0.1 * Math.sin(this.time * 1.7)) * k); }
    const zd = this.level.zoneData(P.pos.x, P.pos.z, P.pos.y);
    this.audio.updateListener(cam.position, fwd, _v2.set(0, 1, 0).applyQuaternion(cam.quaternion), zd?.h || 4);
    if (P.hp < 30 && alive) { this.hbT = (this.hbT || 0) - dt; if (this.hbT <= 0) { this.hbT = 0.55 + P.hp / 60; this.audio.play('heartbeat', null, { vol: 0.5 * (1 - P.hp / 30) + 0.15, verb: 0 }); } }
    this._hud(dt);
  }

  _render(dt) {
    const W = this.weapons, P = this.player;
    const flashVol = this.flash && this.flash.intensity > 0.1 ? {
      on: true, pos: this.flash.position, dir: this.flashDir, color: this.flash.color, intensity: this.flash.intensity * 0.05,
      angle: this.flash.angle * 0.85, penumbra: 0.75, range: this.flash.distance, light: this.flash,
    } : null;
    const points = [];
    if (W && W.muzzleI > 0.5) points.push({ pos: W.muzzleLight.position, color: W.muzzleLight.color, intensity: W.muzzleI * 0.02, range: 6 });
    if (W && W.explI > 1) points.push({ pos: W.explLight.position, color: W.explLight.color, intensity: W.explI * 0.004, range: 14 });
    if (this.fx) this.fx.setFlash(flashVol && { ...flashVol, intensity: this.flash.intensity * 0.05 }, W && W.muzzleI > 0.5 ? { pos: W.muzzleLight.position, color: W.muzzleLight.color, intensity: W.muzzleI * 0.05 } : null, W && W.explLight);
    const vm = W && (this.state === 'playing' || this.state === 'dead' || this.state === 'paused' || this.state === 'won' || this.armory?.on) ? { scene: this.scene, camera: W.vmCam } : null;
    this.pipeline.render(this.scene, this.camera, vm, { flash: flashVol, fixtures: this.world.lights.volFixtures, points, moon: this.world.moon && { light: this.world.moon, dir: this.world.sky.moonDir, vol: this.map.atmosphere?.moonVol ?? 1 } }, dt, this.time,
      () => { this._reflect(); if (!this._warming) this.world.look(this.camera, null, this.zombies); });
  }

  // ===================================================================== HUD
  _set(id, val, prop = 'textContent') {
    if (this.hudCache[id + prop] === val) return;
    this.hudCache[id + prop] = val;
    $(id)[prop] = val;
  }

  _hud() {
    const P = this.player, W = this.weapons, S = this.stats, Wv = this.waves;
    const h = W.hud();
    this._set('wave-num', String(Math.max(1, Wv.wave)));
    this._set('zeds-left', String(this.mission ? this.zombies.alive : Wv.phase === 'combat' ? Wv.remaining : 0));
    const prep = Wv.phase === 'prep';
    if (this.mission) this._missionHud();
    $('timer-block').style.display = prep ? '' : 'none';
    if (prep) this._set('prep-timer', String(Math.ceil(Wv.prepT)));
    this._set('score', String(S.score)); this._set('kills', String(S.kills)); this._set('cash', String(S.cash));
    this._set('hp-num', String(Math.ceil(P.hp))); this._set('ar-num', String(Math.ceil(P.armor)));
    const hpw = (P.hp / P.maxHp * 100) + '%'; $('hp-bar').style.width = hpw; $('hp-ghost').style.width = hpw; $('ar-bar').style.width = Math.min(100, P.armor / this.mods.maxArmor * 100) + '%';
    $('hp-bar').classList.toggle('low', P.hp < 30);
    this._set('nades', String(h.nades));
    {
      const C = CLASSES[progress.selected], L = levelFromXp(progress.xp[progress.selected] || 0);
      if (this.hudCache.cls !== progress.selected) { this.hudCache.cls = progress.selected; $('hud-class').style.setProperty('--c', C.color); $('hc-icon').setAttribute('d', C.icon); $('hc-name').textContent = C.name; }
      this._set('hc-lvl', 'LV ' + L.level);
      const w = (L.need ? L.into / L.need * 100 : 100).toFixed(1) + '%';
      if (this.hudCache.hcw !== w) { this.hudCache.hcw = w; $('hc-fill').style.width = w; }
    }
    this._set('weapon-name', h.name);
    if (this.hudCache.alt !== h.alt + h.altLow) { this.hudCache.alt = h.alt + h.altLow; $('ammo-alt').innerHTML = h.alt ? `<b>X</b>${h.alt}` : ''; $('ammo-alt').classList.toggle('low', !!h.altLow); }
    this._set('ammo-mag', String(h.mag)); this._set('ammo-res', String(h.res));
    $('ammo-mag').classList.toggle('low', h.mag <= Math.ceil(h.magMax * 0.25));
    const pipKey = h.mag + '/' + h.magMax;
    if (this.hudCache.pips !== pipKey) {
      this.hudCache.pips = pipKey;
      const n = Math.min(h.magMax, 40);
      $('ammo-pips').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < h.mag ? '' : 'spent'}"></i>`).join('');
    }
    const slotKey = (this.mission ? 'c' : 's') + WEAPON_ORDER.map((k) => (W.owned[k] ? 1 : 0)).join('') + h.slot;
    if (this.hudCache.slots !== slotKey) {
      this.hudCache.slots = slotKey;
      $('weapon-slots').innerHTML = W.slots().map((k, i) => `<div class="${k === h.slot ? 'active' : ''}">${i + 1} ${WEAPONS[k].name.split(' ')[0]}</div>`).join('');
    }
    // crosshair
    const ch = $('crosshair');
    const gap = 4 + W.spreadNow * this.pipeline.h / this.pipeline.pixelRatio / Math.tan(this.camera.fov * Math.PI / 360) * 0.5;
    if (this.hudCache.gap !== Math.round(gap)) {
      this.hudCache.gap = Math.round(gap);
      const g = Math.round(gap);
      ch.querySelector('.t').style.top = (-g - 9) + 'px'; ch.querySelector('.b').style.top = g + 'px';
      ch.querySelector('.l').style.left = (-g - 9) + 'px'; ch.querySelector('.r').style.left = g + 'px';
    }
    ch.style.opacity = W.ads > 0.5 || P.sprinting || P.dead ? 0 : 1;
    $('scope-overlay').style.opacity = W.scoped ? 1 : 0;
    // interact prompt
    let prompt = '';
    const use = this.mission?.usable;
    if (use) prompt = `[HOLD F] ${this.mission.verbFor(use)} ${use.label}`;
    else if (this.range) prompt = this.shopOpen ? '' : this.range.prompt;
    else if (Wv.phase === 'prep' && !this.shopOpen) prompt = `[B] SUPPLY TERMINAL   ·   [ENTER] START WAVE NOW`;
    else if (h.mag === 0 && h.res === 0) prompt = 'OUT OF AMMO — SWITCH WEAPON';
    else if (h.mag <= Math.min(h.magMax - 1, Math.ceil(h.magMax * 0.2)) && !h.reloading && h.res > 0) prompt = '[R] RELOAD';
    else if (P.medCharge >= 1 && P.hp < 50) prompt = '[H] INJECT STIM';
    this._set('interact-prompt', prompt);
    if (this.shopOpen && !this.range) { this._set('shop-timer', String(Math.ceil(Wv.prepT))); if (!this._shopAllowed()) this.closeShop(); }
    // fps / stats
    const fpsEl = $('fps');
    fpsEl.style.display = settings.showFps || this.showStats ? '' : 'none';
    if (settings.showFps || this.showStats) {
      const info = this.pipeline.renderer.info;
      fpsEl.textContent = `${this.fps.toFixed(0)} FPS` + (this.showStats ? `\ncalls ${info.render.calls}  tris ${(info.render.triangles / 1000).toFixed(0)}k\nzombies ${this.zombies.active.length}  q ${this.q.name}` : '');
      fpsEl.style.whiteSpace = 'pre';
    }
  }

  /** the mission is lost although the player lives (an escorted survivor died) */
  onMissionFail(reason, lines) {
    if (this.state !== 'playing') return;
    this.failReason = reason;
    this.state = 'dead';
    setTimeout(() => { this.input.unlock(); this._endScreen(false); }, 3200);   // first of all: whatever goes wrong below, the way back to the checkpoint comes
    this.message('MISSION FAILED', reason, 3, true);
    this.audio.play('alarm', null, { vol: 0.35 });
    if (lines) { this.radio.clear(); this.radio.say(lines); }   // cuts off whoever was talking
  }

  _endScreen(win) {
    if (this.state !== 'dead' && this.state !== 'playing') return;
    if (!this.mission) { this._recordRun(win); clearRun(); }
    this.state = win ? 'won' : 'over';
    const camp = !!this.mission;
    if (camp && !win) { this._campaignClock(); saveCampaign(); }
    $('btn-retry').classList.toggle('hidden', camp);
    $('btn-checkpoint').classList.toggle('hidden', !camp || win || !campaign.checkpoint);
    $('btn-next').classList.toggle('hidden', !camp || !win);
    const nx = camp && CHAPTERS[(this.chapter?.num ?? -1) + 1];
    $('btn-next').textContent = nx && !nx.planned ? 'NEXT CHAPTER' : 'CHAPTER SELECT';   // nothing playable after this one yet
    const S = this.stats;
    $('go-title').textContent = win ? 'FACILITY SECURED' : this.failReason ? 'MISSION FAILED' : 'YOU DIED';
    $('go-title').classList.toggle('win', win);
    $('go-sub').textContent = camp ? (win ? `CHAPTER ${this.chapter.num} — ${this.chapter.title}` : (this.failReason || this.mission.step?.obj || '')) : win ? 'SUBJECT ZERO TERMINATED' : `OVERRUN ON WAVE ${this.waves.wave}`;
    if (camp && win) $('go-title').textContent = 'CHAPTER COMPLETE';
    const acc = S.shots ? Math.round(S.hits / S.shots * 100) : 0;
    const t = Math.floor(S.time);
    const rows = [
      ...(camp ? [] : [['Waves survived', win ? this.waves.wave : Math.max(0, this.waves.wave - 1)]]), ['Score', S.score], ['Kills', S.kills], ['Headshots', S.heads],
      ['Accuracy', acc + '%'], ['Damage taken', Math.round(S.dmgTaken)], ['Time', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`],
    ];
    $('go-stats').innerHTML = rows.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('');
    this.show('gameover', true); this.show('hud', false);
    this.input.unlock();
  }
}
