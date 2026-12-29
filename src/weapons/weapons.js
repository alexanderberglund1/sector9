// Weapon system: stats, hitscan with penetration and damage falloff, zone
// multipliers & dismemberment, recoil, sway, ADS, procedural viewmodel animation
// (draw, fire, reload, pump, bolt, melee bash, throw), muzzle flash + light,
// tracers, casings, grenades.
import * as THREE from 'three';
import { MODEL_BUILDERS, weaponMaterials, buildGrenadeMesh, buildThrowHand } from './models.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bump = (a, b, x) => ss(a, (a + b) / 2, x) * (1 - ss((a + b) / 2, b, x));
const rnd = (a, b) => a + Math.random() * (b - a);

export const WEAPONS = {
  pistol: { name: 'SP-9 SERVICE PISTOL', slot: 1, model: 'pistol', snd: 'pistol', dmg: 40, rpm: 450, auto: false, mag: 15, reserve: 90, maxReserve: 165, reload: 1.45, reloadEmpty: 1.8,
    spread: 0.0035, hip: 0.02, move: 0.025, recoil: [0.022, 0.006], vmKick: 0.045, pen: 1, range: [18, 45], head: 2.4, price: 0, ammoPrice: 10, flash: 0.8, desc: 'Reliable 9mm sidearm. Unlimited spare magazines at the terminal for cheap.' },
  revolver: { name: 'M44 MAGNUM REVOLVER', slot: 6, model: 'revolver', snd: 'revolver', dmg: 135, rpm: 150, auto: false, mag: 6, reserve: 36, maxReserve: 72, reload: 2.7, reloadEmpty: 2.7, wheel: true,
    spread: 0.0018, hip: 0.032, move: 0.035, recoil: [0.062, 0.016], vmKick: 0.1, pen: 3, range: [28, 75], head: 2.6, price: 900, ammoPrice: 34, flash: 1.35, desc: 'Six rounds of .44. Hits like a rifle, goes through three bodies, and reloads all six at once.' },
  smg: { name: 'MK-5 SUBMACHINE GUN', slot: 2, model: 'smg', snd: 'smg', dmg: 25, rpm: 840, auto: true, mag: 32, reserve: 192, maxReserve: 352, reload: 2.0, reloadEmpty: 2.35,
    spread: 0.006, hip: 0.03, move: 0.03, recoil: [0.0085, 0.006], vmKick: 0.022, pen: 1, range: [12, 32], head: 2.0, price: 450, ammoPrice: 22, flash: 0.7, desc: 'High rate of fire, low recoil. Excellent for crowds at close range.' },
  shotgun: { name: 'PS-12 PUMP SHOTGUN', slot: 3, model: 'shotgun', snd: 'shotgun', dmg: 21, pellets: 9, rpm: 72, auto: false, mag: 8, reserve: 40, maxReserve: 64, shellReload: true,
    spread: 0.042, hip: 0.06, move: 0.02, recoil: [0.075, 0.02], vmKick: 0.11, pen: 2, range: [6, 18], head: 1.6, price: 700, ammoPrice: 30, flash: 1.4, pump: 0.62, desc: 'Nine-pellet 12 gauge. Devastating up close, staggers heavy targets.' },
  rifle: { name: 'R-556 ASSAULT RIFLE', slot: 4, model: 'rifle', snd: 'rifle', dmg: 46, rpm: 650, auto: true, mag: 30, reserve: 150, maxReserve: 300, reload: 2.35, reloadEmpty: 2.8,
    spread: 0.0016, hip: 0.028, move: 0.03, recoil: [0.016, 0.009], vmKick: 0.035, pen: 2, range: [30, 80], head: 2.3, price: 1150, ammoPrice: 36, flash: 1.0, desc: 'Accurate full-auto rifle with holographic sight. Penetrates two bodies.' },
  sniper: { name: 'BR-7 MARKSMAN RIFLE', slot: 5, model: 'sniper', snd: 'sniper', dmg: 300, rpm: 50, auto: false, mag: 5, reserve: 30, maxReserve: 50, reload: 2.9, reloadEmpty: 3.2,
    spread: 0.0003, hip: 0.06, move: 0.05, recoil: [0.08, 0.012], vmKick: 0.12, pen: 5, range: [80, 200], head: 3.2, price: 1600, ammoPrice: 48, flash: 1.6, bolt: 1.0, scope: 4.5, desc: '4.5x scoped bolt-action .308. One-shot headshots, punches through lines of specimens.' },
};
const ORDER = ['pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'revolver'];
const _Z = new THREE.Vector3(0, 0, 1);
const ZONE_MUL = { head: 1, torso: 1, arms: 0.65, legs: 0.72 };

function flashTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,240,1)'); grd.addColorStop(0.15, 'rgba(255,210,120,0.9)'); grd.addColorStop(0.45, 'rgba(255,120,30,0.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + Math.random() * 0.3, l = 40 + Math.random() * 24;
    g.save(); g.translate(64, 64); g.rotate(a);
    const lg = g.createLinearGradient(0, 0, l, 0); lg.addColorStop(0, 'rgba(255,220,150,0.9)'); lg.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = lg; g.beginPath(); g.moveTo(0, -5); g.lineTo(l, 0); g.lineTo(0, 5); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class WeaponSystem {
  constructor(ctx) {
    // ctx: { scene, camera, texgen, level, zombies, fx, audio, player, hooks{onHit,onKill,onShot,onExplosion} }
    Object.assign(this, ctx);
    this.M = weaponMaterials(ctx.texgen);
    this.vmCam = new THREE.PerspectiveCamera(56, 1, 0.01, 10);
    this.vmCam.layers.set(1);
    this.root = new THREE.Group(); this.root.name = 'viewmodel';
    this.scene.add(this.root);
    this.holder = new THREE.Group(); this.root.add(this.holder);
    this.models = {};
    for (const k of ORDER) {
      const def = WEAPONS[k];
      const m = MODEL_BUILDERS[def.model](this.M);
      m.groups.body.visible = false;
      this.holder.add(m.groups.body);
      m.rest = {};
      for (const [n, g] of Object.entries(m.groups)) m.rest[n] = g.position.clone();
      if (m.groups.shellIn) m.groups.shellIn.visible = false;
      if (m.groups.crane) m.rest.cylWorld = m.rest.cyl.clone().add(m.rest.crane);
      this.models[k] = m;
    }
    // muzzle flash sprite stack
    const ft = flashTexture();
    const fm = new THREE.MeshBasicMaterial({ map: ft, color: new THREE.Color(6, 5, 4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.flash = new THREE.Group();
    this.flashMat = fm;
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), fm);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.3).translate(0, 0, 0), fm); p2.rotation.set(Math.PI / 2, 0, 0); p2.position.z = -0.1;
    const p3 = p2.clone(); p3.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    for (const p of [p1, p2, p3]) { p.layers.set(1); p.frustumCulled = false; this.flash.add(p); }
    this.flash.visible = false;
    this.holder.add(this.flash);
    // muzzle light (world)
    this.muzzleLight = new THREE.PointLight(0xffb070, 0, 9, 2);
    this.muzzleLight.layers.set(0);           // world only: at full strength it blew out the sights
    this.scene.add(this.muzzleLight);
    // gentle fill for the viewmodel, out ahead of the barrel so sights/frames don't glow
    this.vmMuzzleLight = new THREE.PointLight(0xffb070, 0, 1.6, 2);
    this.vmMuzzleLight.layers.set(1);
    this.scene.add(this.vmMuzzleLight);
    this.explLight = new THREE.PointLight(0xff9a50, 0, 22, 2);
    this.explLight.layers.enableAll();
    this.scene.add(this.explLight);
    this.grenadeMeshes = [];
    this.throwHand = buildThrowHand(this.M); this.throwHand.visible = false; this.root.add(this.throwHand);
    this.grenades = [];
    this.setMods(null);
    this.reset();
  }

  /** another map: the guns and their lights move over to its scene */
  enter(o) {
    for (const g of this.grenades) this.scene.remove(g.mesh);
    this.grenades = []; Object.assign(this, o);
    for (const x of [this.root, this.muzzleLight, this.vmMuzzleLight, this.explLight]) this.scene.add(x);
  }

  /** apply class modifiers: builds effective weapon stats in this.defs */
  setMods(m) {
    this.mods = m || { W: {}, head: 1, swap: 1, nadeDmg: 1, nadeRadius: 1, maxNades: 5, startNades: 2, eresist: 0 };
    this.defs = {};
    for (const k of ORDER) {
      const b = WEAPONS[k], w = { dmg: 1, mag: 1, ammo: 1, reload: 1, recoil: 1, spread: 1, pen: 0, pellets: 0, rof: 1, stagger: 1, knock: 1, action: 1, ...(this.mods.W[k] || {}) };
      this.defs[k] = {
        ...b, dmg: b.dmg * w.dmg, mag: Math.max(1, Math.round(b.mag * w.mag)), reserve: Math.round(b.reserve * w.ammo), maxReserve: Math.round(b.maxReserve * w.ammo),
        reload: b.reload / w.reload, reloadEmpty: (b.reloadEmpty || 0) / w.reload, shellTime: 0.48 / w.reload,
        recoil: [b.recoil[0] * w.recoil, b.recoil[1] * w.recoil], spread: b.spread * w.spread, hip: b.hip * w.spread, pen: b.pen + w.pen,
        pellets: b.pellets ? b.pellets + w.pellets : 0, rpm: b.rpm * w.rof, pump: b.pump ? b.pump / w.action : 0, bolt: b.bolt ? b.bolt / w.action : 0,
        head: b.head * this.mods.head, stagger: w.stagger, knock: w.knock,
      };
    }
    if (this.ammo) for (const k of ORDER) this.ammo[k].res = Math.min(this.ammo[k].res, this.defs[k].maxReserve);
  }

  reset() {
    this.fire = null;
    this.owned = { pistol: true };
    this.ammo = {};
    for (const k of ORDER) this.ammo[k] = { mag: this.defs[k].mag, res: this.defs[k].reserve };
    this.cur = 'pistol'; this.next = null;
    this.state = 'draw'; this.t = 0; this.fireCd = 0; this.burst = 0;
    this.ads = 0; this.adsWant = false;
    this.kick = { z: 0, vz: 0, rx: 0, vrx: 0, ry: 0, vry: 0, rz: 0, vrz: 0 }; this.fovKick = 0;
    this.sway = { x: 0, y: 0, rx: 0, ry: 0 };
    this.sprintK = 0; this.lowK = 0;
    this.flashT = 0; this.muzzleI = 0; this.explI = 0;
    this.chamberEmpty = false; this.needAction = false;
    this.grenadesN = this.mods.startNades; this.throwT = 0; this.meleeT = 0; this.meleeHit = false;
    this.spreadNow = 0.02; this.shotsFired = 0; this.hits = 0;
    for (const g of this.grenades) this.scene.remove(g.mesh);
    this.grenades = [];
    for (const k of ORDER) this.models[k].groups.body.visible = false;
    this.models.pistol.groups.body.visible = true;
  }

  get def() { return this.defs[this.cur]; }
  get model() { return this.models[this.cur]; }
  get busy() { return this.state !== 'ready'; }

  give(k, equip = true) { this.owned[k] = true; this.ammo[k].mag = this.defs[k].mag; this.ammo[k].res = this.defs[k].reserve; if (equip) this.switchTo(k); }

  switchTo(k) {
    if (!this.owned[k] || (k === this.cur && this.state !== 'holster')) return;
    if (this.state === 'holster') { this.next = k; return; }
    this.next = k; this.state = 'holster'; this.t = 0;
    this.audio.play('equip', null, { vol: 0.4 });
  }

  cycle(dir) {
    const owned = ORDER.filter((k) => this.owned[k]);
    const i = owned.indexOf(this.next && this.state === 'holster' ? this.next : this.cur);
    this.switchTo(owned[(i + dir + owned.length) % owned.length]);
  }

  reload() {
    const a = this.ammo[this.cur], d = this.def;
    if (this.state !== 'ready' || a.mag >= d.mag || a.res <= 0) return;
    this.state = 'reload'; this.t = 0;
    this.reloadEmpty = a.mag === 0;
    this.reloadDur = d.shellReload ? d.shellTime * 0.94 : (this.reloadEmpty ? d.reloadEmpty : d.reload);
    this.shellsLoaded = 0; this._snd = {};
    this.adsWant = false;
  }

  throwGrenade() {
    if (!['ready', 'reload', 'action', 'draw'].includes(this.state)) return;
    if (this.grenadesN <= 0) { this.audio.play('dry', null, { vol: 0.5, rate: 0.8 }); this.hooks.onNoGrenade && this.hooks.onNoGrenade(); return; }
    this.state = 'throw'; this.t = 0; this._thrown = false; this.grenadesN--; this.adsWant = false;
    this.audio.play('pin', null, { vol: 0.6 });
  }

  melee() {
    if (this.state !== 'ready' && this.state !== 'reload') return;
    this.state = 'melee'; this.t = 0; this.meleeHit = false;
    this.audio.play('swish', null, { vol: 0.6 });
  }

  // ======================================================================= update
  update(dt, input, P, time, bob) {
    const d = this.def, a = this.ammo[this.cur];
    const cam = this.camera;
    this.t += dt;
    this.fireCd -= dt;

    // ---- input
    if (!P.dead && input.locked && !this.stow) {
      for (let i = 0; i < ORDER.length; i++) if (input.hit('Digit' + (i + 1))) this.switchTo(ORDER[i]);
      if (input.mouse.wheel) this.cycle(input.mouse.wheel > 0 ? 1 : -1);
      if (input.hit('KeyR')) this.reload();
      if (input.hit('KeyG')) this.throwGrenade();
      if (input.hit('KeyV')) this.melee();
      this.adsWant = input.mouse.right && !P.sprinting && this.state !== 'reload' && this.state !== 'holster' && this.state !== 'draw' && this.state !== 'throw' && this.state !== 'melee';
    } else this.adsWant = false;

    // ---- state machine
    switch (this.state) {
      case 'holster':
        if (this.t > 0.22 / this.mods.swap) { this.models[this.cur].groups.body.visible = false; this.cur = this.next; this.next = null; this.models[this.cur].groups.body.visible = true; this.state = 'draw'; this.t = 0; }
        break;
      case 'draw': if (this.t > 0.38 / this.mods.swap) this.state = 'ready'; break;
      case 'reload': this._updateReload(dt); break;
      case 'action':
        if (!this._snd.a && this.t > 0.12) { this._snd.a = 1; this.audio.play(d.pump ? 'pumpBack' : 'boltBack', null, { vol: 0.8 }); this._eject(); }
        if (!this._snd.b && this.t > (d.pump ? 0.32 : 0.55)) { this._snd.b = 1; this.audio.play(d.pump ? 'pumpFwd' : 'boltFwd', null, { vol: 0.8 }); }
        if (this.t > (d.pump || d.bolt)) { this.state = 'ready'; this.needAction = false; }
        break;
      case 'throw':
        if (!this._thrown && this.t > 0.44) { this._thrown = true; this._spawnGrenade(P); }
        if (this.t > 0.85) {
          if (this.needAction && a.mag > 0) { this.state = 'action'; this.t = 0; this._snd = {}; }
          else { this.state = 'ready'; if (a.mag === 0 && a.res > 0) this.reload(); }
        }
        break;
      case 'melee':
        if (!this.meleeHit && this.t > 0.14) { this.meleeHit = true; this._meleeHit(P); }
        if (this.t > 0.55) this.state = 'ready';
        break;
    }
    if (P.dead) this.state = 'dead';

    // ---- firing
    const trig = input.locked && input.mouse.left && !P.dead && !this.stow;
    const trigP = input.locked && input.mouse.leftPressed && !P.dead && !this.stow;
    if (this.state === 'reload' && d.shellReload && trigP && a.mag > 0) { this.state = 'ready'; }  // interrupt shell reload
    this.firing = false;
    if (this.state === 'ready' && (d.auto ? trig : trigP) && this.fireCd <= 0 && !P.sprinting) {
      if (a.mag > 0) { this._fire(P); this.firing = true; }
      else { if (trigP) this.audio.play('dry', null, { vol: 0.6 }); this.fireCd = 0.25; if (a.res > 0) this.reload(); }
    }
    if (!trig) this.burst = Math.max(0, this.burst - dt * 6);
    if (this.state === 'ready' && a.mag === 0 && a.res > 0 && !trig && this.fireCd < -0.15) this.reload();

    // ---- ADS
    this.ads = damp(this.ads, this.adsWant ? 1 : 0, d.scope ? 11 : 14, dt);
    P.ads = this.ads;
    const zoom = d.scope ? (this.ads > 0.85 ? d.scope : 1 + (0.25 * this.ads)) : 1 + 0.28 * this.ads;
    this.zoom = zoom;
    P.fovMul = 1 / zoom;
    this.scoped = !!d.scope && this.ads > 0.85;

    // ---- spread (for crosshair + shots)
    const moveK = clamp(P.speed / 4.1, 0, 1.5);
    const air = P.onGround ? 0 : 1;
    const base = d.hip * (1 - this.ads) + d.spread * this.ads;
    this.spreadNow = damp(this.spreadNow, base + d.move * moveK * (1 - this.ads * 0.7) + air * 0.04 + this.burst * 0.006 * (1 - this.ads * 0.6) - (P.crouching ? base * 0.25 : 0), 12, dt);

    this._animate(dt, input, P, time, bob);
    this._updateGrenades(dt);

    // flash / lights decay
    this.flashT -= dt;
    this.flash.visible = this.flashT > 0 && !this.scoped;
    this.muzzleI = Math.max(0, this.muzzleI - dt * 60);
    this.muzzleLight.intensity = this.muzzleI;
    this.vmMuzzleLight.intensity = this.muzzleI * 0.04;
    this.explI = Math.max(0, this.explI * Math.exp(-dt * 7) - dt * 2);
    // a burning wreck borrows the explosion light between blasts (no new light: no shader recompiles)
    const F = this.fire;
    const fi = F ? F.i * (0.72 + 0.18 * Math.sin(performance.now() * 0.013) + 0.1 * Math.sin(performance.now() * 0.031 + 1.3)) : 0;
    if (F && fi > this.explI) { this.explLight.position.set(F.pos.x, F.pos.y, F.pos.z); this.explLight.intensity = fi; this.explLight.distance = F.range || 30; }
    else { if (this.explPos) this.explLight.position.copy(this.explPos); this.explLight.intensity = this.explI; this.explLight.distance = this.explD || 22; }
  }

  _updateReload() {
    const d = this.def, a = this.ammo[this.cur];
    const k = this.t / this.reloadDur;
    if (d.shellReload) {
      if (this.t > this.reloadDur) {
        if (a.mag < d.mag && a.res > 0) {
          a.mag++; a.res--; this.audio.play('shellIn', null, { vol: 0.7 });
          this.t = 0; this.reloadDur = d.shellTime;
        } else {
          if (this.reloadEmpty) { this.state = 'action'; this.t = 0; this._snd = {}; this._noEject = true; }
          else this.state = 'ready';
        }
      }
      return;
    }
    const S = (key, at, name, vol = 0.8) => { if (!this._snd[key] && k > at) { this._snd[key] = 1; this.audio.play(name, null, { vol }); } };
    if (d.wheel) {
      S('open', 0.12, 'wheelOpen'); S('rod', 0.27, 'wheelRod', 0.9); S('in', 0.6, 'wheelLoad'); S('shut', 0.82, 'wheelShut', 0.95);
      if (!this._snd.cases && k > 0.285) { this._snd.cases = 1; for (let i = 0; i < d.mag; i++) this._dropCase(i); }
      if (!this._snd.ammo && k > 0.64) { this._snd.ammo = 1; const take = Math.min(d.mag - a.mag, a.res); a.mag += take; a.res -= take; }
      if (k >= 1) this.state = 'ready';
      return;
    }
    S('out', 0.2, 'magOut');
    S('in', 0.62, 'magIn');
    if (this.reloadEmpty) {
      if (this.cur === 'pistol') S('slide', 0.84, 'slide');
      else if (this.cur === 'sniper') { S('bb', 0.1, 'boltBack'); S('bf', 0.86, 'boltFwd'); }
      else { S('bb', 0.8, 'boltBack'); S('bf', 0.88, 'boltFwd'); }
    }
    if (!this._snd.ammo && k > 0.7) {
      this._snd.ammo = 1;
      const need = d.mag - a.mag, take = Math.min(need, a.res);
      a.mag += take; a.res -= take;
    }
    if (k >= 1) this.state = 'ready';
  }

  _fire(P) {
    const d = this.def, a = this.ammo[this.cur], cam = this.camera;
    a.mag--;
    this.fireCd = 60 / d.rpm;
    this.burst = Math.min(10, this.burst + 1);
    this.shotsFired++;
    // recoil
    const rk = (1 - this.ads * 0.35) * (P.crouching ? 0.8 : 1);
    // learnable pattern: climb, then a weapon-specific sideways drift, plus a little noise
    const drift = Math.sin(this.burst * 0.9 + (d.slot * 1.7)) * 0.9 + (this.burst > 4 ? 0.5 : 0);
    P.kick(d.recoil[0] * rk * rnd(0.85, 1.15) * (this.burst < 3 ? 1.25 : 1), d.recoil[1] * rk * (drift + rnd(-0.45, 0.45)));
    // visual punch (fully springs back) — sells the impact without hurting aim
    P.punch(d.vmKick * 0.55 * (1 - this.ads * 0.4), rnd(-1, 1) * d.vmKick * 0.35);
    this.fovKick = Math.min(5, this.fovKick + d.vmKick * 20);
    const vk = 1 - this.ads * 0.55;
    this.kick.vz += d.vmKick * 32 * vk;
    this.kick.vrx += d.vmKick * 62 * rnd(0.85, 1.15) * vk;
    this.kick.vry += rnd(-1, 1) * d.vmKick * 16 * vk;
    this.kick.vrz += rnd(-1, 1) * d.vmKick * 30 * vk;
    P.shake = Math.max(P.shake, d.vmKick * 3.5);
    // muzzle effects
    this.flashT = 0.045 + Math.random() * 0.02;
    const fm = this.model.muzzle;
    this.flash.position.set(fm.x, fm.y, fm.z - 0.03);
    this.flash.rotation.z = Math.random() * 6.28;
    // aiming down sights: the flash sits right in the sight picture, so keep it small and dim
    this.flash.scale.setScalar(d.flash * rnd(0.75, 1.25) * (1 - this.ads * 0.55));
    this.flashMat.color.setRGB(6, 5, 4).multiplyScalar(1 - this.ads * 0.8);
    this.muzzleI = 70 * d.flash;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const muzzleW = cam.position.clone().addScaledVector(fwd, 0.75 - this.ads * 0.2).addScaledVector(right, 0.12 * (1 - this.ads)).addScaledVector(up, -0.1 + this.ads * 0.05);
    this.muzzleWorld = muzzleW;
    this.muzzleLight.position.copy(muzzleW).addScaledVector(fwd, 0.1);
    this.vmMuzzleLight.position.copy(muzzleW).addScaledVector(fwd, 0.45);
    this.fx.muzzleSmoke(muzzleW, fwd, d.pellets ? 2 : 1);
    this.audio.play('shot_' + d.snd, null, { vol: 1, rateVar: 0.04, verb: 1.4 });
    this.audio.play('sub', null, { vol: 0.35 + d.vmKick * 5, rate: d.pellets || d.scope ? 0.8 : 1.1, verb: 0 });
    if (d.auto) this.audio.play('mech', null, { vol: 0.25, rateVar: 0.1, verb: 0.2 });
    this.hooks.onShot && this.hooks.onShot(muzzleW, d);
    // shells
    if (d.pump || d.bolt) { this.needAction = true; }
    else if (d.wheel) { this.wheelT = 0; this.wheelN = (this.wheelN || 0) + 1; }   // the cases stay in the cylinder
    else this._eject();
    // pistol slide / bolt
    // rays
    const n = d.pellets || 1;
    const spread = this.spreadNow;
    const hitZ = new Map();
    // the shot's centre wanders with accuracy; pellets fan out around it in a fixed choke pattern
    // (~70 cm pattern at 8 m from the hip, ~55 cm aimed; wide spray at 20 m)
    const cr = Math.sqrt(Math.random()) * spread, cth = Math.random() * Math.PI * 2;
    const ctr = n > 1 ? fwd.clone().addScaledVector(right, Math.cos(cth) * cr).addScaledVector(up, Math.sin(cth) * cr).normalize() : fwd;
    const cone = n > 1 ? (d.pelletCone || 0.042) * (1 - this.ads * 0.25) : 0;
    for (let i = 0; i < n; i++) {
      let dir;
      if (n > 1) {
        // stratified ring pattern + jitter so pellets never stack in one hole
        const ring = i === 0 ? 0 : i < 4 ? 0.45 : 1, th = (i / n) * Math.PI * 2 * 2.3 + Math.random() * 0.9;
        const r = cone * (ring * (0.75 + Math.random() * 0.35) + Math.random() * 0.12);
        dir = ctr.clone().addScaledVector(right, Math.cos(th) * r).addScaledVector(up, Math.sin(th) * r).normalize();
      } else {
        const r = Math.sqrt(Math.random()) * spread, th = Math.random() * Math.PI * 2;
        dir = fwd.clone().addScaledVector(right, Math.cos(th) * r).addScaledVector(up, Math.sin(th) * r).normalize();
      }
      this._ray(cam.position, dir, d, muzzleW, i === 0 || (n > 1 && i % 3 === 0), hitZ);
    }
    // aggregated reactions for multi-pellet
    if (hitZ.size) this.hooks.onHit && this.hooks.onHit([...hitZ.values()]);
    if (d.pump || d.bolt) {
      if (a.mag > 0 || d.bolt) { this.state = 'action'; this.t = -0.08; this._snd = {}; }
    }
  }

  _ray(o, dir, d, muzzleW, tracer, hitZ) {
    const L = this.level, Z = this.zombies;
    const wh = L.raycast(o, dir, 220, { bullet: true });
    const maxT = wh ? wh.t : 220;
    const wet = L.water?.shot(o, dir, maxT, d.pellets ? 0.5 : Math.min(2.2, 0.6 + d.dmg / 60));   // where the shot enters the water
    const exclude = new Set(), noShield = new Set();
    let dmg = d.dmg, endT = maxT;
    for (let p = 0; p < d.pen; p++) {
      const zh = Z.raycast(o, dir, maxT, { exclude, noShield });
      if (!zh) break;
      const z = zh.zombie;
      const fall = clamp(1 - (zh.t - d.range[0]) / (d.range[1] - d.range[0]) * 0.55, 0.45, 1);
      if (zh.zone === 'shield') {
        // riot shield: the round chips the polycarbonate and stops; heavy rifle rounds punch through at half power
        const through = d.dmg >= 150;
        const broke = z.shieldHit(dmg * fall * (through ? 0.5 : 1), dir, { stagger: !!d.pellets });
        this.fx.shieldHit(zh.point, dir, broke);
        this.audio.play(broke ? 'glassBreak' : 'imp_shield', zh.point, { vol: d.pellets ? 0.45 : 0.85, ref: 2 });
        this.hooks.onShieldHit && this.hooks.onShieldHit(z, broke);
        noShield.add(z);
        if (through && !broke) { dmg *= 0.5; continue; }
        if (broke) continue;
        endT = zh.t;
        break;
      }
      exclude.add(z);
      let amt = dmg * fall * ZONE_MUL[zh.zone] * (zh.zone === 'head' ? d.head : 1);
      if (z.def.boss && zh.zone === 'head') amt *= 0.6;
      const armored = z.def.armor && zh.zone === 'torso';
      if (armored) { amt *= z.def.armor; this.fx.armorHit(zh.point, dir); this.audio.play('imp_metal', zh.point, { vol: d.pellets ? 0.25 : 0.55, ref: 1.5, rate: 0.7 }); }
      if (z.hatOn && !z.dead && zh.zone === 'head') {   // a hard hat stops the worst of the first round, and the cap lamp goes with it
        z.hatOn = false; amt *= z.def.hat; this.fx.armorHit(zh.point, dir); this.audio.play('imp_metal', zh.point, { vol: 0.7, ref: 1.5, rate: 1.25 });
        if (z.lamp?.smash()) this.audio.play('glassBreak', zh.point, { vol: 0.35, ref: 1.5, rate: 1.5 });
      }
      const wasAlive = !z.dead;
      const res = z.damage(amt, zh.zone, zh.point, dir, { bone: zh.bone, stagger: !!d.pellets || (d.stagger > 1 && Math.random() < 0.35 * d.stagger), explosive: false });
      if (d.knock > 1 && !z.dead) { z.vel.x += dir.x * amt * 0.02 * (d.knock - 1) / z.def.mass; z.vel.z += dir.z * amt * 0.02 * (d.knock - 1) / z.def.mass; }
      if (zh.zone === 'head') this.audio.play('headshot', zh.point, { vol: d.pellets ? 0.4 : 0.9, ref: 2 });
      this.hits++;
      const rec = hitZ.get(z) || { zombie: z, dmg: 0, zone: zh.zone, point: zh.point, dir, killed: false, head: false, weapon: this.cur, bone: zh.bone };
      rec.dmg += amt; rec.killed = rec.killed || (wasAlive && res.killed); rec.head = rec.head || zh.zone === 'head';
      if (res.killed && wasAlive) { rec.zone = zh.zone; rec.point = zh.point; rec.bone = zh.bone; }
      hitZ.set(z, rec);
      // per-pellet blood (lighter for shotguns)
      if (!armored) {
        this.fx.bloodHit(zh.point, dir, d.pellets ? 0.35 : Math.min(2, amt / 50), zh.zone);
        this.audio.play('imp_flesh', zh.point, { vol: d.pellets ? 0.35 : 0.75, ref: 1.5 });
      } else this.fx.bloodHit(zh.point, dir, 0.15, zh.zone);
      dmg *= 0.62;
      endT = zh.t;
      if (p === d.pen - 1) break;
      endT = maxT;
    }
    if (wh && endT >= maxT - 1e-3) {
      wh.point = o.clone().addScaledVector(dir, wh.t);
      // corpse blocks? hit corpses for blood
      const ch = Z.raycast(o, dir, wh.t, { corpses: true, exclude });
      if (ch && ch.zombie.dead) {
        this.fx.bloodHit(ch.point, dir, 0.5);
        this.audio.play('imp_flesh', ch.point, { vol: 0.4 });
      } else {
        if (!wet) this.fx.bulletImpact(wh, dir);
        this.hooks.onWorldHit && this.hooks.onWorldHit(wh.point, dir);
        if (!wet && Math.random() < (d.pellets ? 0.3 : 1)) this.audio.play('imp_' + (wh.kind === 'floor' ? 'concrete' : wh.kind || 'concrete'), wh.point, { vol: d.pellets ? 0.5 : 0.8, ref: 1.5 });
      }
    }
    if (tracer && (d.auto ? this.shotsFired % 2 === 0 : true)) {
      const end = o.clone().addScaledVector(dir, Math.min(endT, 120));
      this.fx.tracer(muzzleW, end);
    }
  }

  /** a spent case falls out of the open cylinder */
  _dropCase(i) {
    const q = this.camera.quaternion, right = new THREE.Vector3(1, 0, 0).applyQuaternion(q), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const p = this.camera.position.clone().addScaledVector(fwd, 0.4 + rnd(-0.02, 0.02)).addScaledVector(right, -0.02 + rnd(-0.02, 0.02)); p.y -= 0.17 + i * 0.012;
    const v = right.multiplyScalar(rnd(-0.35, 0.2)).addScaledVector(fwd, rnd(-0.5, 0)).add(new THREE.Vector3(this.player.vel.x, rnd(-0.7, 0), this.player.vel.z));
    this.fx.casing(p, v, false);
  }

  _eject() {
    if (this._noEject) { this._noEject = false; return; }
    const cam = this.camera;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const p = cam.position.clone().addScaledVector(fwd, 0.35).addScaledVector(right, 0.1 * (1 - this.ads) + 0.04).addScaledVector(up, -0.06);
    const v = right.clone().multiplyScalar(rnd(1.8, 3)).addScaledVector(up, rnd(1.5, 2.5)).addScaledVector(fwd, rnd(-0.6, 0.2)).add(new THREE.Vector3(this.player.vel.x, 0, this.player.vel.z));
    this.fx.casing(p, v, this.cur === 'shotgun');
  }

  _meleeHit(P) {
    const cam = this.camera;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    let hit = false;
    for (const z of this.zombies.inRadius(P.pos, 2.0)) {
      const to = new THREE.Vector3(z.pos.x - P.pos.x, 0, z.pos.z - P.pos.z);
      const dist = to.length(); to.normalize();
      if (dist > 1.6 + z.radius || Math.abs(z.pos.y - P.pos.y) > 1.9 || to.dot(new THREE.Vector3(fwd.x, 0, fwd.z).normalize()) < 0.5) continue;
      const pt = new THREE.Vector3(z.pos.x, z.pos.y + 1.3 * z.scale, z.pos.z);
      // a bash into a raised riot shield from the front batters the shield and shoves the zombie back
      if (z.shieldUp && Math.sin(z.yaw) * -to.x + Math.cos(z.yaw) * -to.z > 0.35) {
        const broke = z.shieldHit(70, to, { stagger: true });
        z.stagger = Math.max(z.stagger, 0.5); z.vel.x += to.x * 4 / z.def.mass; z.vel.z += to.z * 4 / z.def.mass;
        this.fx.shieldHit(pt.clone().addScaledVector(to, -0.4), to, broke);
        this.audio.play(broke ? 'glassBreak' : 'imp_shield', pt, { vol: 1, ref: 2, rate: 0.8 });
        hit = 'shield';
        continue;
      }
      const wasAlive = !z.dead;
      const res = z.damage(48, 'torso', pt, to, { bone: 'chest', stagger: true });
      z.vel.x += to.x * 3 / z.def.mass; z.vel.z += to.z * 3 / z.def.mass;
      this.fx.bloodHit(pt, to, 0.8);
      this.hooks.onHit && this.hooks.onHit([{ zombie: z, dmg: 48, zone: 'torso', point: pt, dir: to, killed: wasAlive && res.killed, head: false, weapon: 'melee', bone: 'chest' }]);
      hit = true;
    }
    if (hit === true) this.audio.play('imp_flesh', null, { vol: 0.9 });
    if (hit) P.shake = Math.max(P.shake, 0.3);
  }

  // ------------------------------------------------------------------ grenades
  _spawnGrenade(P) {
    const cam = this.camera;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const mesh = this.grenadeMeshes.pop() || buildGrenadeMesh(this.M, 0);
    this.scene.add(mesh);
    const pos = cam.position.clone().addScaledVector(fwd, 0.4).addScaledVector(right, -0.15);
    const vel = fwd.clone().multiplyScalar(15).add(new THREE.Vector3(0, 2.8, 0)).add(new THREE.Vector3(P.vel.x, 0, P.vel.z));
    mesh.position.copy(pos);
    this.grenades.push({ mesh, pos, vel, t: 0, fuse: 2.3, mini: false, spin: new THREE.Vector3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)) });
  }

  _updateGrenades(dt) {
    const L = this.level;
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.t += dt;
      const steps = 3, sdt = dt / steps;
      for (let s = 0; s < steps; s++) {
        g.vel.y -= 9.8 * sdt;
        if (L.water && L.water.over(g.pos.x, g.pos.y, g.pos.z) > 0) { if (!g.wet) { g.wet = true; L.water.drop(g.pos.x, g.pos.z, 2.2); } g.vel.multiplyScalar(Math.max(0, 1 - 5 * sdt)); g.spin.multiplyScalar(Math.max(0, 1 - 3 * sdt)); }
        const sp = g.vel.length();
        if (sp > 1e-4) {
          const dir = g.vel.clone().divideScalar(sp);
          const h = L.raycast(g.pos, dir, sp * sdt + 0.05);
          if (h) {
            g.pos.addScaledVector(dir, Math.max(0, h.t - 0.05));
            const vn = g.vel.dot(h.normal);
            g.vel.addScaledVector(h.normal, -vn * 1.45);
            g.vel.multiplyScalar(0.6);
            g.spin.multiplyScalar(0.6);
            if (Math.abs(vn) > 1.5) this.audio.play('bounce', g.pos, { vol: Math.min(1, Math.abs(vn) / 8) });
            if (this.mods.impact && !g.mini && g.t > 0.05) g.t = g.fuse;
            continue;
          }
        }
        g.pos.addScaledVector(g.vel, sdt);
        const gy = this.level.multi ? this.level.restY(g.pos.x, g.pos.y + 0.1, g.pos.z) + 0.035 : 0.035;
        if (g.pos.y < gy) { if (this.mods.impact && !g.mini && g.t > 0.05) g.t = g.fuse; g.pos.y = gy; if (g.vel.y < -1.5) this.audio.play('bounce', g.pos, { vol: Math.min(1, -g.vel.y / 8) }); g.vel.y = -g.vel.y * 0.35; g.vel.x *= 0.7; g.vel.z *= 0.7; g.spin.multiplyScalar(0.5); }
      }
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += g.spin.x * dt; g.mesh.rotation.y += g.spin.y * dt; g.mesh.rotation.z += g.spin.z * dt;
      if (g.t > g.fuse) {
        this.grenades.splice(i, 1); this.scene.remove(g.mesh); this.grenadeMeshes.push(g.mesh);
        this.explode(g.pos, g.mini);
      }
    }
  }

  /** a scripted blast (fuel tanker, gas main): radius R, damage scale k; hits the player like a grenade does */
  blast(pos, R = 14, k = 2.2) { this.explode(pos, false, { R, DM: k, noCluster: true, big: true }); }

  /** an open fire at pos, lighting the area until cleared (setFire(null)) */
  setFire(pos, i = 260, range = 30) { this.fire = pos ? { pos: pos.clone(), i, range } : null; }

  explode(pos, mini = false, o = {}) {
    const p = pos.clone(), wt = this.level.water; p.y = Math.max(p.y, (this.level.multi ? this.level.restY(p.x, p.y + 0.1, p.z) : 0) + 0.15);
    const M = this.mods, R = o.R ?? 7 * M.nadeRadius * (mini ? 0.55 : 1), DM = o.DM ?? M.nadeDmg * (mini ? 0.4 : 1);
    if (M.cluster && !mini && !o.noCluster) {
      for (let i = 0; i < 3; i++) {
        const mesh = this.grenadeMeshes.pop() || buildGrenadeMesh(this.M, 0); mesh.scale.setScalar(0.7); this.scene.add(mesh);
        const a = i / 3 * Math.PI * 2 + Math.random();
        this.grenades.push({ mesh, pos: p.clone().add(new THREE.Vector3(0, 0.2, 0)), vel: new THREE.Vector3(Math.cos(a) * 4, 4.5, Math.sin(a) * 4), t: 0, fuse: 0.7 + Math.random() * 0.3, mini: true, spin: new THREE.Vector3(9, 7, 5) });
      }
    }
    const sunk = wt && p.y < wt.y + 0.15 && p.y > wt.y - 1 && wt.at(p.x, p.z);
    if (sunk) wt.blast(p.x, p.z);
    else this.fx.explosion(p);
    this.audio.play('explosion', p, { vol: 1.4, ref: 5, occlude: false, verb: 2.5, rate: sunk ? 0.72 : 1 });
    this.explLight.position.copy(p).add(new THREE.Vector3(0, 0.6, 0));
    this.explPos = this.explLight.position.clone();
    this.explI = o.light ?? (o.big ? 2600 : 900); this.explD = o.reach || 22;
    if (o.big) { this.fx.megaBlast(p, o.scale || Math.min(1.3, R / 14)); this.audio.play('explosion', p, { vol: 1.6, ref: 9, occlude: false, verb: 3.5, rate: 0.7 }); }
    const hits = [];
    for (const z of this.zombies.inRadius(p, R)) {
      const zc = new THREE.Vector3(z.pos.x, z.pos.y + 0.9 * z.scale, z.pos.z);
      const dist = zc.distanceTo(p);
      if (!(this.level.multi ? this.level.los3(p.x, p.y, p.z, z.pos.x, z.pos.y + 0.6, z.pos.z) : this.level.los(p.x, p.z, z.pos.x, z.pos.z, 0.6)) && dist > 1.5) continue;
      const k = clamp(1 - dist / R, 0, 1);
      const amt = (380 * k * k + 40 * k) * DM;
      const dir = zc.clone().sub(p).normalize();
      const wasAlive = !z.dead;
      if (z.shieldUp) z.shieldHit(amt * 1.3, dir, { stagger: true });   // blasts wreck shields
      const res = z.damage(amt, 'torso', zc, dir, { explosive: true, stagger: true, bone: 'spine' });
      z.vel.addScaledVector(new THREE.Vector3(dir.x, 0, dir.z), 6 * k / z.def.mass);
      hits.push({ zombie: z, dmg: amt, zone: 'torso', point: zc, dir, killed: wasAlive && res.killed, head: false, weapon: 'grenade', explosive: true, bone: 'spine' });
      if (wasAlive && res.killed && k > 0.4) { this.fx.goreBurst(zc, dir, 5); if (Math.random() < 0.5) z.dismember('head'); if (Math.random() < 0.5) z.dismember(Math.random() < 0.5 ? 'L' : 'R'); }
    }
    if (hits.length) this.hooks.onHit && this.hooks.onHit(hits);
    // player
    const P = this.player;
    const pd = new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z).distanceTo(p);
    const pr = o.big ? R * 0.8 : 6;
    if (!M.selfImmune && pd < pr && (this.level.multi ? this.level.los3(p.x, p.y, p.z, P.pos.x, P.pos.y + 0.8, P.pos.z) : this.level.los(p.x, p.z, P.pos.x, P.pos.z, 0.8))) P.damage((o.big ? 140 : 70) * (1 - pd / pr) ** 1.5 * (1 - M.eresist) * (mini ? 0.4 : 1), p, 6 * (1 - pd / pr));
    P.shake = Math.max(P.shake, clamp((o.big ? 2.2 : 1.4) - pd / (o.big ? 30 : 14), 0, 1.2));
    this.hooks.onExplosion && this.hooks.onExplosion(p, pd);
  }

  // ------------------------------------------------------------------ animation
  _animate(dt, input, P, time, bob) {
    const d = this.def, m = this.model, G = m.groups, R = m.rest;
    const cam = this.camera;
    // vm root follows camera exactly
    this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion);
    this.root.updateMatrixWorld();
    this.vmCam.position.copy(cam.position); this.vmCam.quaternion.copy(cam.quaternion);
    this.vmCam.aspect = cam.aspect; this.vmCam.fov = 56 / Math.sqrt(this.zoom || 1); this.vmCam.updateProjectionMatrix(); this.vmCam.updateMatrixWorld();

    // kick spring
    const K = this.kick;
    K.vz += (-K.z * 260 - K.vz * 24) * dt; K.z += K.vz * dt;
    K.vrx += (-K.rx * 220 - K.vrx * 20) * dt; K.rx += K.vrx * dt;
    K.vry += (-K.ry * 200 - K.vry * 20) * dt; K.ry += K.vry * dt;
    K.vrz += (-K.rz * 180 - K.vrz * 16) * dt; K.rz += K.vrz * dt;
    this.fovKick = Math.max(0, this.fovKick - dt * 28);
    // sway from mouse
    const S = this.sway, mdx = input.locked ? input.mouse.dx : 0, mdy = input.locked ? input.mouse.dy : 0;
    const sk = 1 - this.ads * 0.8;
    S.rx = damp(S.rx, clamp(-mdy * 0.0018, -0.12, 0.12) * sk, 10, dt); S.ry = damp(S.ry, clamp(-mdx * 0.0018, -0.14, 0.14) * sk, 10, dt);
    S.x = damp(S.x, clamp(-mdx * 0.00035, -0.025, 0.025) * sk, 7, dt); S.y = damp(S.y, clamp(mdy * 0.00035, -0.02, 0.02) * sk, 7, dt);
    this.sprintK = damp(this.sprintK, P.sprinting && this.state === 'ready' || (P.sprinting && this.state === 'draw') ? 1 : 0, 9, dt);
    this.lowK = damp(this.lowK, P.dead ? 1 : 0, 3, dt);

    // base: hip -> ads
    const hip = m.hip, sight = m.sight;
    const ax = this.ads;
    let px = hip.x * (1 - ax) + (-sight.x) * ax;
    let py = hip.y * (1 - ax) + (-sight.y) * ax;
    let pz = hip.z * (1 - ax) + m.adsZ * ax;
    let rx = 0, ry = 0, rz = 0;
    // bob (figure-8), reduced when aiming
    const bp = P.bobPhase, bk = P.bobAmt * (1 - ax * 0.85) * (1 + this.sprintK * 0.6);
    px += Math.sin(bp) * 0.012 * bk; py += -Math.abs(Math.cos(bp)) * 0.012 * bk;
    rz += Math.sin(bp) * 0.015 * bk; rx += Math.abs(Math.cos(bp)) * 0.01 * bk;
    // idle breathing
    py += Math.sin(time * 1.7) * 0.0018 * (1 - ax * 0.7); rx += Math.sin(time * 1.1) * 0.003 * (1 - ax * 0.8);
    // landing + crouch + air
    py += P.land * 0.035 - (P.onGround ? 0 : 0.01);
    rz += P.crouch * 0.05 * (1 - ax);
    // strafe tilt
    rz += P.roll * 2.2;
    // sprint pose
    const sp = this.sprintK;
    px += sp * 0.03; py -= sp * 0.035; pz += sp * 0.03; rx -= sp * 0.32; ry += sp * 0.62; rz += sp * 0.2;
    // sway
    px += S.x; py += S.y; rx += S.rx; ry += S.ry; rz += S.ry * 0.6;
    // recoil
    pz += K.z * 0.1; rx += K.rx * 0.06; ry += K.ry * 0.05; rz += K.rz * 0.05; py += K.rx * 0.003;

    // state-specific
    const t = this.t;
    let lhand = null, magOff = null, magVis = true, throwPose = -1, wheel = null;
    if (this.state === 'holster') { const k = ss(0, 0.22 / this.mods.swap, t); py -= k * 0.25; rx -= k * 0.8; }
    else if (this.state === 'draw') { const k = 1 - ss(0, 0.38 / this.mods.swap, t); py -= k * 0.25; rx -= k * 0.8; rz += k * 0.3; }
    else if (this.state === 'reload' && !d.shellReload && !d.wheel) {
      const k = clamp(t / this.reloadDur, 0, 1);
      const tilt = ss(0, 0.15, k) * (1 - ss(0.85, 1, k));
      rz += tilt * 0.55; rx += tilt * 0.22; px -= tilt * 0.03; py -= tilt * 0.02; ry += tilt * 0.12;
      // mag out (0.15..0.35) gone (..0.5) in (0.5..0.68)
      const out = ss(0.15, 0.32, k), inn = ss(0.48, 0.66, k);
      const mo = out * (1 - inn);
      if (m.magDrop && G.mag) {
        magOff = m.magDrop.clone().multiplyScalar(mo);
        magVis = !(k > 0.32 && k < 0.48);
        // seat bump
        py -= bump(0.6, 0.72, k) * 0.012; rx += bump(0.6, 0.72, k) * 0.05;
      }
      // left hand goes to the mag well
      if (G.lhand) {
        const lk = ss(0.1, 0.22, k) * (1 - ss(0.72, 0.86, k));
        const mp = m.rest.mag ? m.rest.mag : new THREE.Vector3();
        const target = new THREE.Vector3(mp.x - 0.01, mp.y - 0.08, mp.z + 0.02).add(magOff || new THREE.Vector3());
        if (k > 0.32 && k < 0.48) target.y -= 0.15 * bump(0.32, 0.48, k) * 2;
        lhand = R.lhand.clone().lerp(target, lk);
      }
      if (this.reloadEmpty) {
        const ck = bump(0.78, 0.92, k);
        if (this.cur === 'pistol' && G.slide) G.slide.position.z = R.slide.z + 0.035 * (1 - ss(0.82, 0.86, k));
        rx += ck * 0.08; rz -= ck * 0.1;
      }
      if (this.cur === 'sniper' && G.bolt) {
        const o = this.reloadEmpty ? ss(0.04, 0.12, k) * (1 - ss(0.84, 0.92, k)) : 0;
        G.bolt.rotation.z = o * 1.1; G.bolt.position.z = R.bolt.z + o * 0.07;
      }
    } else if (this.state === 'reload' && d.wheel) {
      // swing the cylinder out, muzzle up and slap the rod, muzzle down and push in six from the loader, snap it shut
      const k = clamp(t / this.reloadDur, 0, 1), held = ss(0, 0.12, k) * (1 - ss(0.86, 1, k));
      const up = ss(0.12, 0.24, k) * (1 - ss(0.32, 0.44, k)), load = ss(0.34, 0.48, k) * (1 - ss(0.72, 0.84, k)), slap = bump(0.24, 0.3, k), shut = bump(0.79, 0.88, k), seat = bump(0.56, 0.64, k);
      px -= held * 0.075 + load * 0.02; py += held * 0.012 + up * 0.03 - load * 0.015 - slap * 0.012 - seat * 0.008; pz -= load * 0.05 + seat * 0.012;
      rx += up * 0.75 + load * 0.2 + slap * 0.06 - seat * 0.04; ry += held * 0.1 - load * 0.38; rz += held * 0.12 + load * -0.5 + shut * 0.28;
      wheel = { open: ss(0.09, 0.17, k) * (1 - ss(0.78, 0.83, k)), rod: ss(0.24, 0.285, k) * (1 - ss(0.3, 0.36, k)), k };
      if (G.lhand) {   // leaves the grip, palms the rod, drops away for the loader; back at the end
        const away = ss(0.02, 0.1, k) * (1 - ss(0.86, 0.98, k));
        lhand = R.lhand.clone().add(new THREE.Vector3(-0.05, -0.02, -0.02).multiplyScalar(ss(0.02, 0.09, k) * (1 - ss(0.3, 0.4, k)))).add(new THREE.Vector3(-0.1, -0.3, 0.1).multiplyScalar(ss(0.29, 0.4, k) * away));
      }
    } else if (this.state === 'reload' && d.shellReload) {
      rz += 0.45; rx += 0.12; px -= 0.02; py -= 0.015;
      const k = clamp(t / this.reloadDur, 0, 1);
      if (G.shellIn) {
        G.shellIn.visible = k > 0.1 && k < 0.85;
        const sk2 = ss(0.15, 0.8, k);
        G.shellIn.position.set(0.0, -0.09 + sk2 * 0.1, -0.05 - sk2 * 0.02);
        G.shellIn.rotation.x = -0.4 * (1 - sk2);
      }
      py -= bump(0.6, 0.85, k) * 0.008;
    } else if (this.state === 'action') {
      const dur = d.pump || d.bolt;
      const k = clamp(t / dur, 0, 1);
      if (d.pump && G.pump) {
        const back = ss(0.05, 0.3, k) * (1 - ss(0.4, 0.65, k));
        G.pump.position.z = R.pump.z + back * 0.085;
        rx += back * 0.06; py -= back * 0.006; rz += back * 0.05;
      }
      if (d.bolt && G.bolt) {
        const up = ss(0.05, 0.18, k) * (1 - ss(0.66, 0.8, k));
        const back = ss(0.18, 0.36, k) * (1 - ss(0.45, 0.62, k));
        G.bolt.rotation.z = up * 1.1; G.bolt.position.z = R.bolt.z + back * 0.08;
        const pose = ss(0, 0.15, k) * (1 - ss(0.8, 1, k));
        rz += pose * 0.18 * (1 - ax * 0.6); px += pose * 0.01; py -= pose * 0.012 * (1 - ax);
      }
    } else if (this.state === 'throw') {
      const k = clamp(t / 0.85, 0, 1);
      const down = ss(0, 0.15, k) * (1 - ss(0.7, 1, k));
      py -= down * 0.08; px += down * 0.03; rx -= down * 0.22; rz -= down * 0.2;
      throwPose = k;
    } else if (this.state === 'melee') {
      const k = clamp(t / 0.55, 0, 1);
      const wind = ss(0, 0.12, k) * (1 - ss(0.12, 0.3, k));
      const thrust = ss(0.1, 0.25, k) * (1 - ss(0.35, 0.8, k));
      px -= thrust * 0.1 - wind * 0.03; pz -= thrust * 0.2 - wind * 0.05; ry -= thrust * 0.9; rz += thrust * 0.6; rx += thrust * 0.15 - wind * 0.1; py += thrust * 0.03;
    } else if (this.state === 'dead') { py -= this.lowK * 0.4; rx -= this.lowK; }

    // pistol slide on shot / empty lock
    if (this.cur === 'pistol' && G.slide && this.state !== 'reload') {
      const a = this.ammo.pistol;
      G.slide.position.z = R.slide.z + Math.max(clamp(K.z * 1.6, 0, 0.035), a.mag === 0 ? 0.035 : 0);
    }
    if (this.cur === 'shotgun' && this.state !== 'action' && G.pump) G.pump.position.z = R.pump.z;
    if (this.cur === 'shotgun' && this.state !== 'reload' && G.shellIn) G.shellIn.visible = false;
    if (d.wheel && G.crane) this._wheel(G, R, wheel, dt);
    if (G.mag) { G.mag.position.copy(R.mag).add(magOff || new THREE.Vector3()); G.mag.visible = magVis; }
    if (G.lhand) G.lhand.position.copy(lhand || R.lhand);
    if (this.cur === 'sniper' && G.bolt && this.state !== 'reload' && this.state !== 'action') { G.bolt.rotation.z = 0; G.bolt.position.z = R.bolt.z; }

    // test hook: hold a fixed pose ({x, y, z, rx, ry, rz}) for screenshots of the model
    if (this.inspect) { const I = this.inspect; px = I.x; py = I.y; pz = I.z; rx = I.rx || 0; ry = I.ry || 0; rz = I.rz || 0; }
    this.holder.position.set(px, py, pz);
    this.holder.rotation.set(rx, ry, rz, 'YXZ');
    this.holder.visible = !this.scoped && !this.stow;
    // grenade hand: raise + pull pin (0-.3), wind back (.3-.48), throw forward (.48-.56), then gone
    const TH = this.throwHand;
    TH.visible = throwPose >= 0 && throwPose < 0.56;
    if (TH.visible) {
      const k = throwPose;
      const raise = ss(0, 0.25, k), wind = ss(0.3, 0.48, k), fling = ss(0.48, 0.56, k);
      TH.position.set(-0.32 + raise * 0.17 + wind * 0.04 + fling * 0.12, -0.42 + raise * 0.27 + wind * 0.1 - fling * 0.02, -0.36 + wind * 0.04 - fling * 0.4);
      TH.rotation.set(-0.2 + wind * 0.7 - fling * 1.2, 0.3 - fling * 0.3, 0.2 - raise * 0.25 + Math.sin(k * 40) * 0.01 * (1 - wind));
    }
  }

  /** revolver: crane, turning cylinder, ejector star, hammer and the speedloader. w = { open, rod, k } while reloading */
  _wheel(G, R, w, dt) {
    const a = this.ammo.revolver, k = w ? w.k : 1;
    this.wheelT = (this.wheelT ?? 9) + dt;
    G.crane.rotation.z = (w ? w.open : 0) * 1.78;
    // each shot lets the hammer fall; as it is drawn back the cylinder turns one chamber
    const turn = ss(0.1, 0.24, this.wheelT), cocked = a.mag > 0 ? turn : 0;
    G.cyl.rotation.z = -((this.wheelN || 0) - 1 + turn) * Math.PI / 3;
    G.hammer.rotation.x = 0.62 * (w ? 0 : cocked);
    G.star.position.z = R.star.z + (w ? w.rod : 0) * 0.024;
    G.cases.position.z = G.star.position.z - R.star.z + R.cases.z;
    G.cases.visible = k < 0.285 || k > 0.62;
    G.bullets.visible = (k > 0.62 || !w) && a.mag > 0;
    // the loader hand comes up from below left, in line with the open chambers, and pulls away empty
    const LH = G.loadhand, on = !!w && k > 0.33 && k < 0.84;
    LH.visible = G.loader.visible = on; G.fresh.visible = on && k < 0.62;
    if (on) {
      const come = ss(0.35, 0.49, k), push = ss(0.5, 0.6, k), leave = ss(0.65, 0.8, k), back = 0.052 * (1 - push) + leave * 0.09, low = (1 - come) + leave;
      const o = this._loadAt || (this._loadAt = new THREE.Vector3());
      o.copy(R.cyl).applyAxisAngle(_Z, G.crane.rotation.z).add(R.crane).sub(R.cylWorld);   // where the open cylinder is, seen from its closed place
      o.x -= low * 0.09; o.y -= low * 0.2; o.z += back;
      for (const g of [LH, G.loader, G.fresh]) g.position.copy(o);
    }
  }

  /** HUD snapshot */
  hud() {
    const a = this.ammo[this.cur];
    return { name: this.def.name, mag: a.mag, magMax: this.def.mag, res: a.res, slot: this.cur, owned: this.owned, nades: this.grenadesN, reloading: this.state === 'reload' };
  }
}

export { ORDER as WEAPON_ORDER };
