// Weapon system: stats, hitscan with penetration and damage falloff, zone
// multipliers & dismemberment, recoil, sway, ADS, procedural viewmodel animation
// (draw, fire, reload, pump, bolt, melee bash, throw), muzzle flash + light,
// tracers, casings, grenades.
import * as THREE from 'three';
import { loadModelFiles, modelFile } from './modelfile.js';
import { MODEL_BUILDERS, buildRound, weaponMaterials, buildGrenadeMesh, buildThrowHand, buildSignalHand } from './models.js';
import { dress, partMods, PARTS } from './attach.js';
import { paint } from './finishes.js';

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
  // armour piercing (ap): vests and riot shields hardly slow the round
  pdw: { name: 'PDW-7 COMPACT SMG', slot: 7, model: 'pdw', snd: 'pdw', dmg: 29, rpm: 950, auto: true, mag: 40, reserve: 200, maxReserve: 360, reload: 1.75, reloadEmpty: 2.1, ap: 0.65,
    spread: 0.004, hip: 0.024, move: 0.02, recoil: [0.0078, 0.0065], vmKick: 0.02, pen: 2, range: [18, 45], head: 2.1, price: 1300, ammoPrice: 34, flash: 0.65, desc: 'Armor-piercing 4.6 mm from a gun the size of a pistol. Goes through vests and riot shields.' },
  shotgun: { name: 'PS-12 PUMP SHOTGUN', slot: 3, model: 'shotgun', snd: 'shotgun', dmg: 21, pellets: 9, rpm: 72, auto: false, mag: 8, reserve: 40, maxReserve: 64, shellReload: true,
    spread: 0.042, hip: 0.06, move: 0.02, recoil: [0.075, 0.02], vmKick: 0.11, pen: 2, range: [6, 18], head: 1.6, price: 700, ammoPrice: 30, flash: 1.4, pump: 0.62, desc: 'Nine-pellet 12 gauge. Devastating up close, staggers heavy targets.' },
  dbarrel: { name: 'DB-2 DOUBLE BARREL', slot: 8, model: 'dbarrel', snd: 'dbarrel', dmg: 27, pellets: 12, rpm: 300, auto: false, mag: 2, reserve: 32, maxReserve: 52, reload: 2.35, reloadEmpty: 2.35, breaks: 'shells', both: true,
    spread: 0.05, hip: 0.066, move: 0.02, recoil: [0.095, 0.026], vmKick: 0.13, pen: 3, range: [6, 17], head: 1.6, price: 1200, ammoPrice: 8, flash: 1.6, hint: 'X OR MIDDLE MOUSE FIRES BOTH BARRELS', desc: 'Two barrels of heavy buck. X or middle mouse fires both at once and empties a doorway.' },
  rifle: { name: 'R-556 ASSAULT RIFLE', slot: 4, model: 'rifle', snd: 'rifle', dmg: 46, rpm: 650, auto: true, mag: 30, reserve: 150, maxReserve: 300, reload: 2.35, reloadEmpty: 2.8,
    spread: 0.0016, hip: 0.028, move: 0.03, recoil: [0.016, 0.009], vmKick: 0.035, pen: 2, range: [30, 80], head: 2.3, price: 1150, ammoPrice: 36, flash: 1.0, desc: 'Accurate full-auto rifle with holographic sight. Penetrates two bodies.' },
  ak: { name: 'K-47 BATTLE RIFLE', slot: 9, model: 'ak', snd: 'ak', dmg: 70, rpm: 560, auto: true, mag: 30, reserve: 120, maxReserve: 240, reload: 2.5, reloadEmpty: 3.05,
    spread: 0.0032, hip: 0.034, move: 0.034, recoil: [0.027, 0.014], vmKick: 0.052, pen: 3, range: [28, 75], head: 2.2, price: 1700, ammoPrice: 46, flash: 1.25, desc: 'Heavy 7.62 rounds that drop most things in two hits. Slower than the R-556 and climbs hard.' },
  sniper: { name: 'BR-7 MARKSMAN RIFLE', slot: 5, model: 'sniper', snd: 'sniper', dmg: 300, rpm: 50, auto: false, mag: 5, reserve: 30, maxReserve: 50, reload: 2.9, reloadEmpty: 3.2,
    spread: 0.0003, hip: 0.06, move: 0.05, recoil: [0.08, 0.012], vmKick: 0.12, pen: 5, range: [80, 200], head: 3.2, price: 1600, ammoPrice: 48, flash: 1.6, bolt: 1.0, scope: 4.5, desc: '4.5x scoped bolt-action .308. One-shot headshots, punches through lines of specimens.' },
  lever: { name: 'LA-30 LEVER-ACTION', slot: 10, model: 'lever', snd: 'lever', dmg: 185, rpm: 125, auto: false, mag: 8, reserve: 48, maxReserve: 80, shellReload: true, lever: 0.46, gate: true,
    spread: 0.0009, hip: 0.036, move: 0.035, recoil: [0.05, 0.012], vmKick: 0.085, pen: 3, range: [45, 110], head: 2.9, price: 1300, ammoPrice: 34, flash: 1.2, desc: 'Eight rounds of .30-30 and open sights. Quick follow-up shots; load one round at a time and fire whenever you must.' },
  launcher: { name: 'M-79 GRENADE LAUNCHER', slot: 11, model: 'launcher', snd: 'launcher', dmg: 150, rpm: 120, auto: false, mag: 1, reserve: 18, maxReserve: 36, reload: 2.3, reloadEmpty: 2.3, breaks: 'round', round: { v: 46, r: 5.4, dm: 0.85, arm: 4.5 },
    spread: 0.002, hip: 0.02, move: 0.02, recoil: [0.05, 0.01], vmKick: 0.11, pen: 1, range: [40, 80], head: 1.5, price: 600, ammoPrice: 12, flash: 0.5, desc: 'One 40 mm round that bursts on impact. It needs about five metres to arm, so keep your distance.' },
  as20: { name: 'AS-20 AUTO SHOTGUN', slot: 15, model: 'as20', snd: 'as20', dmg: 16, pellets: 8, rpm: 270, auto: true, mag: 20, reserve: 60, maxReserve: 100, reload: 2.9, reloadEmpty: 3.5,
    spread: 0.05, hip: 0.064, move: 0.035, recoil: [0.036, 0.02], vmKick: 0.065, pen: 2, range: [6, 17], head: 1.6, price: 2300, ammoPrice: 66, flash: 1.3, desc: 'Twenty shells in a drum and no reason to let go. Fills a corridor with buck, and climbs while it does.' },
  am50: { name: 'AM-50 HEAVY RIFLE', slot: 16, model: 'am50', snd: 'am50', dmg: 640, rpm: 140, auto: false, mag: 8, reserve: 40, maxReserve: 72, reload: 2.8, reloadEmpty: 3.4,
    spread: 0.0004, hip: 0.05, move: 0.05, recoil: [0.085, 0.018], vmKick: 0.16, pen: 10, range: [100, 240], head: 3, price: 2800, ammoPrice: 72, flash: 2, ap: 0.8, scope: 4.5, desc: 'Self-loading .50. One round goes through a whole line, shields and plate included. Kicks like a door.' },
  v45: { name: 'V-45 RAPID SMG', slot: 17, model: 'v45', snd: 'v45', dmg: 39, rpm: 1150, auto: true, mag: 34, reserve: 204, maxReserve: 374, reload: 1.85, reloadEmpty: 2.2,
    spread: 0.0045, hip: 0.022, move: 0.02, recoil: [0.0075, 0.008], vmKick: 0.022, pen: 1, range: [14, 38], head: 2, price: 2200, ammoPrice: 40, flash: 0.8, desc: 'Heavy .45 at nineteen rounds a second, with the kick aimed straight back. Empties fast, and so does the room.' },
  s17: { name: 'S-17 BATTLE RIFLE', slot: 18, model: 's17', snd: 's17', dmg: 104, rpm: 480, auto: true, mag: 20, reserve: 100, maxReserve: 200, reload: 2.4, reloadEmpty: 2.95,
    spread: 0.0014, hip: 0.036, move: 0.036, recoil: [0.031, 0.012], vmKick: 0.058, pen: 4, range: [45, 110], head: 2.4, price: 2600, ammoPrice: 48, flash: 1.3, desc: 'Full-power 7.62 with a clear prism sight. Twenty rounds that each count, through three bodies and still going.' },
  // belt: fed from a box on its left; heavy: slow to raise, slow to aim, and it slows you down
  l60: { name: 'L-60 LIGHT MACHINE GUN', slot: 20, model: 'l60', snd: 'l60', dmg: 68, rpm: 620, auto: true, mag: 100, reserve: 200, maxReserve: 300, reload: 5.2, reloadEmpty: 6.0, belt: true, heavy: 0.86,
    spread: 0.0034, hip: 0.042, move: 0.045, recoil: [0.0155, 0.0125], vmKick: 0.04, pen: 3, range: [35, 90], head: 2, price: 2900, ammoPrice: 90, flash: 1.3, desc: 'A hundred linked rounds of 7.62. Nothing holds open ground like it, but it is heavy and the belt takes its time.' },
  md12: { name: 'MD-12 MEDICAL SHOTGUN', slot: 19, model: 'md12', snd: 'as20', dmg: 22, pellets: 9, rpm: 210, auto: false, mag: 10, reserve: 60, maxReserve: 100, reload: 2.3, reloadEmpty: 2.75, inject: { heal: 45, fill: 1300 },
    spread: 0.044, hip: 0.058, move: 0.025, recoil: [0.055, 0.018], vmKick: 0.085, pen: 2, range: [7, 19], head: 1.6, price: 2100, ammoPrice: 36, flash: 1.2, hint: 'X OR MIDDLE MOUSE INJECTS THE SERUM', desc: 'Self-loading 12 gauge with a serum vial. Clear the room, then patch yourself up with what it cost them.' },
  // drum: turns one chamber after every shot; rounds go in one at a time at the port on its left
  m32: { name: 'M-32 DRUM LAUNCHER', slot: 14, model: 'm32', snd: 'launcher', dmg: 150, rpm: 105, auto: false, mag: 6, reserve: 18, maxReserve: 36, shellReload: true, shellTime: 0.8, gate: true, drum: true, round: { v: 46, r: 5.4, dm: 0.85, arm: 4.5 },
    spread: 0.003, hip: 0.024, move: 0.03, recoil: [0.045, 0.012], vmKick: 0.1, pen: 1, range: [40, 80], head: 1.5, price: 2400, ammoPrice: 72, flash: 0.5, desc: 'Six 40 mm rounds in a turning drum, as fast as you can pull the trigger. Heavy, and slow to fill: one round at a time.' },
  // inject: damage fills a vial of serum, the second trigger spends it on you
  md7: { name: 'MD-7 MEDICAL SMG', slot: 12, model: 'md7', snd: 'md7', dmg: 30, rpm: 780, auto: true, mag: 36, reserve: 216, maxReserve: 396, reload: 1.95, reloadEmpty: 2.35, inject: { heal: 35, fill: 900 },
    spread: 0.0045, hip: 0.027, move: 0.027, recoil: [0.0088, 0.006], vmKick: 0.022, pen: 1, range: [16, 40], head: 2.1, price: 900, ammoPrice: 24, flash: 0.75, hint: 'X OR MIDDLE MOUSE INJECTS THE SERUM', desc: 'Every hit fills the vial on its side. X or middle mouse injects what is in it and heals you.' },
  // tube: a 40 mm launcher under the barrel with its own rounds
  r203: { name: 'R-203 RIFLE & LAUNCHER', slot: 13, model: 'r203', snd: 'r203', dmg: 42, rpm: 620, auto: true, mag: 30, reserve: 150, maxReserve: 270, reload: 2.4, reloadEmpty: 2.85, tube: { reserve: 6, max: 12, price: 18, load: 2.5 },
    spread: 0.0022, hip: 0.03, move: 0.032, recoil: [0.0175, 0.0095], vmKick: 0.037, pen: 2, range: [28, 75], head: 2.2, price: 1500, ammoPrice: 34, flash: 1.05, hint: 'X OR MIDDLE MOUSE FIRES THE LAUNCHER', desc: 'A service rifle with a 40 mm tube underneath. X or middle mouse fires the grenade, and loads the next one.' },
};
const ORDER = ['pistol', 'smg', 'md7', 'pdw', 'v45', 'shotgun', 'dbarrel', 'as20', 'md12', 'rifle', 'ak', 's17', 'l60', 'r203', 'sniper', 'am50', 'revolver', 'lever', 'launcher', 'm32'];
/** guns only the survival terminal sells: their models are fetched once the menu is up, not during loading */
const LATE = ['launcher', 'pdw', 'dbarrel', 'ak', 'lever', 'md7', 'r203', 'm32', 'as20', 'am50', 'v45', 's17', 'l60', 'md12'];
const _Z = new THREE.Vector3(0, 0, 1), _F = new THREE.Vector3(0, 0, -1);
const _v = new THREE.Vector3(), _u = new THREE.Vector3();
const INJECT = 1.5;   // seconds the MD-7's needle takes
/** a hand's way through keyframes [k, x, y, z] */
const along = (K, k, out) => { let i = 0; while (i < K.length - 2 && k > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], s = ss(a[0], b[0], k); return out.set(a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s); };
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
    this.models = {}; this.looks = { ...this.looks };
    for (const k of ORDER) this._mount(k);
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
    this.sig = null; this.signalHand = null;   // the signal pistol of chapter 4 (signal())
    this.throwHand = buildThrowHand(this.M); this.throwHand.visible = false; this.root.add(this.throwHand);
    this.grenades = [];
    this._got = new Set(); this._lateQ = Promise.resolve();   // guns fetched after the start, see need()
    this.rounds = []; this.roundMeshes = [];   // 40 mm rounds in flight
    this.setMods(null);
    this.reset();
  }

  /** build gun k's model. One whose file is not there yet stays an empty rig until need() */
  _mount(k) {
    const old = this.models[k], m = MODEL_BUILDERS[WEAPONS[k].model](this.M), G = m.groups;
    G.body.visible = old ? old.groups.body.visible : false;
    if (old) this.holder.remove(old.groups.body);
    this.holder.add(G.body);
    m.rest = {};
    for (const [n, g] of Object.entries(G)) m.rest[n] = g.position.clone();
    if (G.shellIn) G.shellIn.visible = false;
    if (G.crane) m.rest.cylWorld = m.rest.cyl.clone().add(m.rest.crane);
    this.models[k] = m; this._dress(k);
  }
  /** the fitted upgrades and the chosen finish go on gun k's model */
  _dress(k) { const m = this.models[k], f = this.looks[k]; dress(m, k, this.parts?.[k]?.on, this.M); if (f || m.painted) { paint(m, k, f, this.M); m.painted = !!f; } }
  /** finishes: { gun: finish id } (finishes.js) */
  setLooks(looks) { this.looks = { ...looks }; for (const k of ORDER) this._dress(k); }
  /** fetch and build these guns if that has not happened yet, one after the other behind the game: your class's guns from the menu on, any other when you get it */
  need(ks) {
    for (const k of ks) if (LATE.includes(k) && !this._got.has(k)) { this._got.add(k); this._lateQ = this._lateQ.then(() => this._loadOne(k)); }
    return this._lateQ;
  }
  async _loadOne(k) {
    if (!this._parts0) { await loadModelFiles(['attach']); this._parts0 = true; for (const q of ORDER) if (this.parts[q]) this._dress(q); }
    await loadModelFiles([k]); if (!modelFile(k)) { setTimeout(() => this._got.delete(k), 5000); return; }   // no connection: try again when it is wanted
    this._mount(k); await new Promise((r) => setTimeout(r, 60));
  }
  /** the gun goes down, a hand brings up the signal pistol, aims it at the sky and fires once: fire() is called at the shot */
  signal(fire) {
    if (!this.signalHand) { const h = buildSignalHand(this.M); if (!h) return fire(); this.signalHand = h; this.root.add(h);
      // its own flash: red, straight out of the barrel
      const fl = this.flash.clone(), m = this.flashMat.clone(); m.color.setRGB(9, 2.2, 1.1); fl.traverse((o) => { if (o.isMesh) { o.material = m; o.layers.set(1); o.frustumCulled = false; } }); fl.position.set(0, 0.0405, -0.145); fl.scale.setScalar(1.7); fl.children[1].position.z = fl.children[2].position.z = -0.045; fl.visible = false; h.add(fl); h.userData.flash = fl; }
    if (this.state === 'reload' || this.state === 'throw') this.state = 'ready';
    this.sig = { t: 0, fire };
  }
  _signal(dt) {
    const S = this.sig, H = this.signalHand; if (!S) { if (H) H.visible = false; return 0; }
    S.t += dt; const t = S.t; if (S.fire && t > 1.02) { const f = S.fire; S.fire = null; S.shot = 0; f(); const F = H.userData.flash; F.rotation.z = Math.random() * 6.28; H.updateWorldMatrix(true, false); const at = H.localToWorld(F.position.clone()), dir = new THREE.Vector3(0, 0, -1).transformDirection(H.matrixWorld); this.fx.muzzleSmoke(at, dir, 4); } if (S.shot != null) S.shot += dt;
    const up = ss(0.28, 0.78, t) * (1 - ss(2.05, 2.5, t)), kick = S.shot != null ? Math.exp(-S.shot * 7) * Math.min(1, S.shot * 60) : 0;
    H.visible = up > 0.002; H.position.set(0.20 - up * 0.075, -0.52 + up * 0.345 - kick * 0.012 + Math.sin(t * 2.1) * 0.0015, -0.30 - up * 0.12 + kick * 0.045);
    H.rotation.set(-0.5 + up * 1.17 + kick * 0.24, 0.10 * up, 0.05 - up * 0.10, 'YXZ');
    H.userData.flash.visible = S.shot != null && S.shot < 0.09; if (S.shot != null) { this.muzzleLight.position.copy(H.localToWorld(H.userData.flash.position.clone())); this.muzzleLight.color.setRGB(1, 0.2, 0.08); this.muzzleLight.intensity = Math.max(0, 1 - S.shot / 0.45) * 26; }
    if (t > 2.6) { this.sig = null; H.visible = false; this.muzzleLight.color.set(0xffb070); this.muzzleLight.intensity = 0; }
    return ss(0, 0.26, t) * (1 - ss(2.3, 2.6, t));
  }
  /** every gun there is (tests) */
  loadLate() { return this.need(LATE); }

  /** another map: the guns and their lights move over to its scene */
  enter(o) {
    for (const g of this.grenades) this.scene.remove(g.mesh);
    for (const r of this.rounds) this.scene.remove(r.mesh);
    this.grenades = []; this.rounds = []; Object.assign(this, o);
    for (const x of [this.root, this.muzzleLight, this.vmMuzzleLight, this.explLight]) this.scene.add(x);
  }

  // ---- upgrades (attach.js): parts[gun] = { own: [ids], on: { slot: id } }
  hasPart(k, id) { return !!this.parts[k]?.own.includes(id); }
  fitted(k, id) { return this.parts[k]?.on[PARTS[id].slot] === id; }
  /** buy it if new, and put it on; a fitted part comes off */
  togglePart(k, id) {
    const p = this.parts[k] ??= { own: [], on: {} }, s = PARTS[id].slot;
    if (this.fitted(k, id)) delete p.on[s]; else { if (!p.own.includes(id)) p.own.push(id); p.on[s] = id; }
    this._refit(k);
  }
  setParts(parts) { this.parts = JSON.parse(JSON.stringify(parts || {})); this._refit(...ORDER); }
  _refit(...ks) {
    this.setMods(this.mods);
    for (const k of ks) { const a = this.ammo?.[k], d = this.defs[k]; if (a && a.mag > d.mag) { a.res = Math.min(d.maxReserve, a.res + a.mag - d.mag); a.mag = d.mag; } this._dress(k); }
  }

  /** apply class modifiers: builds effective weapon stats in this.defs */
  setMods(m) {
    this.mods = m || { W: {}, head: 1, swap: 1, nadeDmg: 1, nadeRadius: 1, maxNades: 5, startNades: 2, eresist: 0 };
    this.defs = {};
    for (const k of ORDER) {
      const b = WEAPONS[k], w = { dmg: 1, mag: 1, ammo: 1, reload: 1, recoil: 1, spread: 1, pen: 0, pellets: 0, rof: 1, stagger: 1, knock: 1, action: 1, ...(this.mods.W[k] || {}) }, u = partMods(this.parts?.[k]?.on);
      for (const q of ['dmg', 'mag', 'reload', 'recoil', 'action']) w[q] *= u[q] ?? 1;
      this.defs[k] = {
        ...b, dmg: b.dmg * w.dmg, mag: Math.max(1, Math.round(b.mag * w.mag)), reserve: Math.round(b.reserve * w.ammo), maxReserve: Math.round(b.maxReserve * w.ammo),
        reload: b.reload / w.reload, reloadEmpty: (b.reloadEmpty || 0) / w.reload, shellTime: (b.shellTime || 0.48) / w.reload,
        recoil: [b.recoil[0] * w.recoil, b.recoil[1] * w.recoil], spread: b.spread * w.spread * (u.aim ?? 1), flash: (b.flash ?? 1) * (u.flash ?? 1), cone: u.cone ?? 1, quiet: Object.values(this.parts?.[k]?.on || {}).some((id) => PARTS[id].quiet), hip: b.hip * w.spread, pen: b.pen + w.pen,
        pellets: b.pellets ? b.pellets + w.pellets : 0, rpm: b.rpm * w.rof, pump: b.pump ? b.pump / w.action : 0, bolt: b.bolt ? b.bolt / w.action : 0, lever: b.lever ? b.lever / w.action : 0,
        head: b.head * this.mods.head, stagger: w.stagger, knock: w.knock,
      };
    }
    if (this.ammo) for (const k of ORDER) if (this.ammo[k]) this.ammo[k].res = Math.min(this.ammo[k].res, this.defs[k].maxReserve);
  }

  reset() {
    this.fire = null;
    this.owned = { pistol: true };
    this.ammo = {}; this.setParts(null);
    for (const k of ORDER) this._stock(k);
    this.serum = 1;   // the MD-7's vial, 0..1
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
    for (const r of this.rounds) this.scene.remove(r.mesh);
    this.rounds = []; this.sinceShot = 9; this.barrel = 0;
    for (const k of ORDER) this.models[k].groups.body.visible = false;
    this.models.pistol.groups.body.visible = true;
  }

  get def() { return this.defs[this.cur]; }
  get model() { return this.models[this.cur]; }
  get busy() { return this.state !== 'ready'; }

  /** fresh ammo for gun k; a launcher under the barrel has its own: tube (loaded or not) and tres (rounds carried) */
  _stock(k) { const d = this.defs[k], a = this.ammo[k] = { mag: d.mag, res: d.reserve }; if (d.tube) { a.tube = 1; a.tres = d.tube.reserve; } }

  give(k, equip = true) { this.owned[k] = true; this._stock(k); if (equip) this.switchTo(k); }

  switchTo(k) {
    if (!this.owned[k] || (k === this.cur && this.state !== 'holster')) return;
    this.need([k]);
    if (this.state === 'holster') { this.next = k; return; }
    this.next = k; this.state = 'holster'; this.t = 0;
    this.audio.play('equip', null, { vol: 0.4 });
  }

  /** the guns you carry, in the order of the number keys */
  slots() { return ORDER.filter((k) => this.owned[k]); }

  cycle(dir) {
    const owned = this.slots();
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
    const d = this.def, a = this.ammo[this.cur], swap = this.mods.swap * (d.heavy ? 0.5 : 1);   // a machine gun takes its time
    const cam = this.camera;
    if (!this._got.has(this.cur)) this.need([this.cur]);
    this.t += dt;
    this.fireCd -= dt; this.sinceShot += dt;

    // ---- input
    if (!P.dead && input.locked && !this.stow && !this.sig) {
      this.slots().forEach((k, i) => { if (input.hit('Digit' + (i + 1))) this.switchTo(k); });
      if (input.mouse.wheel) this.cycle(input.mouse.wheel > 0 ? 1 : -1);
      if (input.hit('KeyR')) this.reload();
      if (input.hit('KeyG')) this.throwGrenade();
      if (input.hit('KeyV')) this.melee();
      this.adsWant = input.mouse.right && !P.sprinting && this.state !== 'reload' && this.state !== 'holster' && this.state !== 'draw' && this.state !== 'throw' && this.state !== 'melee';
    } else this.adsWant = false;

    // ---- state machine
    switch (this.state) {
      case 'holster':
        if (this.t > 0.22 / swap) { this.models[this.cur].groups.body.visible = false; this.cur = this.next; this.next = null; this.models[this.cur].groups.body.visible = true; this.state = 'draw'; this.t = 0; }
        break;
      case 'draw': if (this.t > 0.38 / swap) this.state = 'ready'; break;
      case 'reload': this._updateReload(dt); break;
      case 'tube': this._updateTube(d, a); break;
      case 'inject': this._updateInject(d, P); break;
      case 'action':
        if (!this._snd.a && this.t > 0.12) { this._snd.a = 1; this.audio.play(d.pump ? 'pumpBack' : d.lever ? 'leverDown' : 'boltBack', null, { vol: 0.8 }); this._eject(); }
        if (!this._snd.b && this.t > (d.pump ? 0.32 : d.lever ? 0.5 * d.lever : 0.55)) { this._snd.b = 1; this.audio.play(d.pump ? 'pumpFwd' : d.lever ? 'leverUp' : 'boltFwd', null, { vol: 0.8 }); }
        if (this.t > (d.pump || d.bolt || d.lever)) { this.state = 'ready'; this.needAction = false; }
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
    const trig = input.locked && input.mouse.left && !P.dead && !this.stow && !this.sig;
    const trigP = input.locked && input.mouse.leftPressed && !P.dead && !this.stow && !this.sig;
    if (this.state === 'reload' && d.shellReload && trigP && a.mag > 0) { this.state = 'ready'; }  // interrupt shell reload
    if (this.state === 'tube' && trigP && a.mag > 0 && this.t < d.tube.load * 0.3) this.state = 'ready';   // zombies come first
    const altP = !!(d.tube || d.inject) && input.locked && !P.dead && !this.stow && !this.sig && !P.sprinting && this.state === 'ready' && (input.mouse.middlePressed || input.hit('KeyX'));
    if (altP && d.tube) { if (a.tube > 0) { if (this.fireCd <= 0) { this._fire(P, false, true); this.firing = true; } } else if (!this._loadTube()) this.audio.play('dry', null, { vol: 0.6 }); }
    if (altP && d.inject) this._inject(P);
    if (this.state === 'ready' && d.tube && !a.tube && a.tres > 0 && !trig && !this.adsWant && this.sinceShot > 2.5) this._loadTube();
    const bothP = !!d.both && input.locked && !P.dead && !this.stow && !this.sig && (input.mouse.middlePressed || input.hit('KeyX'));
    this.firing = false;
    if (this.state === 'ready' && ((d.auto ? trig : trigP) || bothP) && this.fireCd <= 0 && !P.sprinting) {
      if (a.mag > 0) {
        const both = d.both && a.mag > 1 && bothP;
        this._fire(P, both); this.firing = true;
      }
      else { if (trigP || bothP) this.audio.play('dry', null, { vol: 0.6 }); this.fireCd = 0.25; if (a.res > 0) this.reload(); }
    }
    if (!trig) this.burst = Math.max(0, this.burst - dt * 6);
    if (this.state === 'ready' && a.mag === 0 && a.res > 0 && !trig && this.fireCd < -0.15) this.reload();

    // ---- ADS
    this.ads = damp(this.ads, this.adsWant ? 1 : 0, d.scope ? 11 : d.heavy ? 7 : 14, dt);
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
    this._updateGrenades(dt); this._updateRounds(dt);

    // flash / lights decay
    this.flashT -= dt;
    this.flash.visible = this.flashT > 0 && !this.scoped;
    this.muzzleI = Math.max(0, this.muzzleI - dt * 60);
    this.muzzleLight.intensity = this.muzzleI;
    this.vmMuzzleLight.intensity = this.muzzleI * 0.04 * (1 - this.ads * 0.6);   // aimed, the sight's own frame is right at the eye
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
          a.mag++; a.res--; this.audio.play(d.drum ? 'roundIn' : 'shellIn', null, { vol: d.drum ? 0.85 : 0.7 }); if (d.drum) this.audio.play('wheelRod', null, { vol: 0.4, delay: 0.09 });
          this.t = 0; this.reloadDur = d.shellTime;
        } else {
          if (this.reloadEmpty && !d.drum) { this.state = 'action'; this.t = 0; this._snd = {}; this._noEject = true; }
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
    if (d.breaks) {
      S('open', 0.1, 'breakOpen'); S('in', 0.57, d.breaks === 'shells' ? 'shellIn' : 'roundIn', 0.95); S('shut', 0.8, 'breakShut', 1);
      if (!this._snd.cases && k > 0.17) { this._snd.cases = 1; this.spent = d.mag - a.mag; for (let i = 0; i < this.spent; i++) this._kickCase(i, d); }
      if (!this._snd.ammo && k > 0.62) { this._snd.ammo = 1; const take = Math.min(d.mag - a.mag, a.res); a.mag += take; a.res -= take; this.barrel = 0; }
      if (k >= 1) this.state = 'ready';
      return;
    }
    if (d.belt) {   // cover up, old box off, new box on, belt into the feedway, cover down, charge it if it ran dry
      S('open', 0.1, 'coverOpen'); S('out', 0.25, 'magOut', 0.9); S('in', 0.5, 'magIn', 1); S('lay', 0.61, 'beltLay', 0.9); S('shut', 0.785, 'coverShut', 1);
      if (!this._snd.ammo && k > 0.72) { this._snd.ammo = 1; const take = Math.min(d.mag - a.mag, a.res); a.mag += take; a.res -= take; }
      if (this.reloadEmpty) { S('bb', 0.875, 'boltBack', 0.95); S('bf', 0.925, 'boltFwd', 0.95); }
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

  // ---- the launcher under the R-203
  _loadTube() {
    const a = this.ammo[this.cur]; if (this.state !== 'ready' || a.tube || a.tres <= 0) return false;
    this.state = 'tube'; this.t = 0; this._snd = {}; this.adsWant = false; return true;
  }
  _updateTube(d, a) {
    const k = this.t / d.tube.load, S = (key, at, name, vol, rate = 1) => { if (!this._snd[key] && k > at) { this._snd[key] = 1; this.audio.play(name, null, { vol, rate }); } };
    S('open', 0.09, 'pumpBack', 0.8, 0.8); S('in', 0.55, 'roundIn', 0.95); S('shut', 0.84, 'pumpFwd', 0.9, 0.78);
    if (!this._snd.case && k > 0.2) { this._snd.case = 1; this._kickCase(0, { breaks: 'round' }); }
    if (!this._snd.ammo && k > 0.86) { this._snd.ammo = 1; a.tube = 1; a.tres--; }
    if (k >= 1) this.state = 'ready';
  }

  // ---- the MD-7's needle
  _inject(P) {
    if (this.serum < 0.3 || P.hp >= P.maxHp) { this.audio.play('dry', null, { vol: 0.6 }); this.hooks.onSerum && this.hooks.onSerum(P.hp >= P.maxHp ? 'full' : 'low'); return; }
    this.state = 'inject'; this.t = 0; this._snd = {}; this.serum0 = this.serum; this.adsWant = false;
  }
  _updateInject(d) {
    const k = this.t / INJECT;
    if (!this._snd.a && k > 0.34) { this._snd.a = 1; this.audio.play('inject', null, { vol: 0.8 }); }
    if (k > 0.36) this.serum = this.serum0 * (1 - ss(0.36, 0.66, k));
    if (!this._snd.b && k > 0.5) { this._snd.b = 1; this.hooks.onSerum && this.hooks.onSerum('heal', d.inject.heal * this.serum0); }
    if (k >= 1) this.state = 'ready';
  }
  /** damage done with the MD-7 fills its vial */
  fillSerum(dmg, k) { const J = this.defs[k].inject; this.serum = Math.min(1, this.serum + dmg / J.fill); }

  /** both: a double-barrel lets go of everything it holds in one go; tube: the launcher under the barrel */
  _fire(P, both = false, tube = false) {
    const d = tube ? { ...this.defs.launcher, slot: this.def.slot } : both ? { ...this.def, pellets: this.def.pellets * 2, pelletCone: 0.056, vmKick: this.def.vmKick * 1.55, flash: this.def.flash * 1.3, recoil: this.def.recoil.map((r) => r * 1.7), knock: Math.max(2, this.def.knock) } : this.def, a = this.ammo[this.cur], cam = this.camera;
    if (tube) a.tube = 0; else a.mag -= both ? 2 : 1;
    this.sinceShot = 0;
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
    const fm = tube ? this.model.tubeMuzzle : this.model.muzzle;
    const side = d.breaks === 'shells' && !both ? (this.barrel++ % 2 ? -1 : 1) * 0.0125 : 0;   // right barrel first, then left
    this.flash.position.set(fm.x + side, fm.y, fm.z - 0.03);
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
    this.fx.muzzleSmoke(muzzleW, fwd, d.pellets ? 2 : 1, this.ads);
    if (d.quiet) this.audio.play('shot_quiet', null, { vol: 0.62, rate: Math.min(1.25, Math.max(0.72, 1.32 - d.dmg * 0.006)), rateVar: 0.05, verb: 0.7 });
    else this.audio.play('shot_' + d.snd, null, { vol: 1, rateVar: 0.04, verb: 1.4 });
    if (both) this.audio.play('shot_' + d.snd, null, { vol: 0.9, rate: 0.86, rateVar: 0.04, verb: 1.6, delay: 0.012 });
    this.audio.play('sub', null, { vol: (0.35 + d.vmKick * 5) * (d.quiet ? 0.35 : 1), rate: d.pellets || d.scope ? 0.8 : 1.1, verb: 0 });
    if (d.auto) this.audio.play('mech', null, { vol: 0.25, rateVar: 0.1, verb: 0.2 });
    this.hooks.onShot && this.hooks.onShot(muzzleW, d);
    // shells
    if (d.pump || d.bolt || d.lever) { this.needAction = true; }
    else if (d.drum) { this.drumN = (this.drumN || 0) + 1; this.audio.play('wheelRod', null, { vol: 0.5, delay: 0.1 }); }
    else if (d.breaks) { /* the cases stay in the barrels until you open it */ }
    else if (d.wheel) { this.wheelT = 0; this.wheelN = (this.wheelN || 0) + 1; }   // the cases stay in the cylinder
    else this._eject();
    // pistol slide / bolt
    const spread = this.spreadNow;
    if (d.round) { this._launch(P, d, fwd, right, up, spread); return; }
    // rays
    const n = d.pellets || 1;
    const hitZ = new Map();
    // the shot's centre wanders with accuracy; pellets fan out around it in a fixed choke pattern
    // (~70 cm pattern at 8 m from the hip, ~55 cm aimed; wide spray at 20 m)
    const cr = Math.sqrt(Math.random()) * spread, cth = Math.random() * Math.PI * 2;
    const ctr = n > 1 ? fwd.clone().addScaledVector(right, Math.cos(cth) * cr).addScaledVector(up, Math.sin(cth) * cr).normalize() : fwd;
    const cone = n > 1 ? (d.pelletCone || 0.042) * (d.cone || 1) * (1 - this.ads * 0.25) : 0;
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
    if (d.pump || d.bolt || d.lever) {
      if (a.mag > 0 || d.bolt || d.lever) { this.state = 'action'; this.t = -0.08; this._snd = {}; }
    }
  }

  _ray(o, dir, d, muzzleW, tracer, hitZ) {
    const L = this.level, Z = this.zombies;
    const wh = L.raycast(o, dir, 220, { bullet: true });
    const maxT = wh ? wh.t : 220;
    const wet = (L.water || L.sea)?.shot(o, dir, maxT, d.pellets ? 0.5 : Math.min(2.2, 0.6 + d.dmg / 60));   // where the shot enters the water
    const exclude = new Set(), noShield = new Set();
    let dmg = d.dmg, endT = maxT;
    for (let p = 0; p < d.pen; p++) {
      const zh = Z.raycast(o, dir, maxT, { exclude, noShield });
      if (!zh) break;
      const z = zh.zombie;
      const fall = clamp(1 - (zh.t - d.range[0]) / (d.range[1] - d.range[0]) * 0.55, 0.45, 1);
      if (zh.zone === 'shield') {
        // riot shield: the round chips the polycarbonate and stops; heavy rifle rounds punch through at half power
        const through = d.dmg >= 150 || !!d.ap;
        const broke = z.shieldHit(dmg * fall * (through ? 0.5 : 1), dir, { stagger: !!d.pellets });
        this.fx.shieldHit(zh.point, dir, broke);
        this.audio.play(broke ? 'glassBreak' : 'imp_shield', zh.point, { vol: d.pellets ? 0.45 : 0.85, ref: 2 });
        this.hooks.onShieldHit && this.hooks.onShieldHit(z, broke);
        noShield.add(z);
        if (through && !broke) { dmg *= d.ap || 0.5; continue; }
        if (broke) continue;
        endT = zh.t;
        break;
      }
      exclude.add(z);
      let amt = dmg * fall * ZONE_MUL[zh.zone] * (zh.zone === 'head' ? d.head : 1);
      if (z.def.boss && zh.zone === 'head') amt *= 0.6;
      const armored = z.def.armor && zh.zone === 'torso';
      if (armored) { amt *= Math.max(z.def.armor, d.ap || 0); this.fx.armorHit(zh.point, dir); this.audio.play('imp_metal', zh.point, { vol: d.pellets ? 0.25 : 0.55, ref: 1.5, rate: 0.7 }); }
      if (z.def.soak && zh.zone === 'torso') { amt *= Math.max(z.def.soak, (d.ap || 0)); if (!d.pellets || Math.random() < 0.3) this.fx.gush?.(zh.point, dir, 0.6); }   // foam and sea water: it spurts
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
      if (z.dummy) {   // straw and dust instead of blood
        this.fx.bulletImpact({ point: zh.point, normal: dir.clone().negate(), kind: 'wood', box: { noDecal: true } }, dir); this.audio.play('imp_wood', zh.point, { vol: d.pellets ? 0.35 : 0.8, ref: 1.5 });
      } else if (!armored) {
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

  /** an open breech throws out what was fired: two hulls over the shoulder, or one big 40 mm case */
  _kickCase(i, d) {
    const q = this.camera.quaternion, right = new THREE.Vector3(1, 0, 0).applyQuaternion(q), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const p = this.camera.position.clone().addScaledVector(fwd, 0.36).addScaledVector(right, 0.05 + i * 0.025); p.y -= 0.12;
    const v = right.multiplyScalar(rnd(0.3, 0.9)).addScaledVector(fwd, rnd(-1.6, -1.0)).add(new THREE.Vector3(this.player.vel.x, rnd(1.2, 1.9), this.player.vel.z));
    this.fx.casing(p, v, d.breaks === 'shells' ? true : '40');
  }

  _eject() {
    if (this._noEject) { this._noEject = false; return; }
    const cam = this.camera;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const p = cam.position.clone().addScaledVector(fwd, 0.35).addScaledVector(right, 0.1 * (1 - this.ads) + 0.04).addScaledVector(up, -0.06);
    const v = right.clone().multiplyScalar(rnd(1.8, 3)).addScaledVector(up, rnd(1.5, 2.5)).addScaledVector(fwd, rnd(-0.6, 0.2)).add(new THREE.Vector3(this.player.vel.x, 0, this.player.vel.z));
    this.fx.casing(p, v, !!this.def.pellets);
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
      if (!z.dummy) this.fx.bloodHit(pt, to, 0.8);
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

  /** a 40 mm round leaves the barrel, laid a touch high so that it lands on the aim at about 20 m */
  _launch(P, d, fwd, right, up, spread) {
    const r = Math.sqrt(Math.random()) * spread, th = Math.random() * Math.PI * 2, D = d.round;
    const dir = fwd.clone().addScaledVector(right, Math.cos(th) * r).addScaledVector(up, Math.sin(th) * r + 9.8 * 20 / (2 * D.v * D.v)).normalize();
    const mesh = this.roundMeshes.pop() || buildRound(this.M), pos = this.camera.position.clone().addScaledVector(fwd, 0.1);
    this.scene.add(mesh); mesh.position.copy(pos);
    this.rounds.push({ mesh, pos, vel: dir.multiplyScalar(D.v), from: pos.clone(), seen: pos.clone().addScaledVector(right, 0.1 * (1 - this.ads)).addScaledVector(up, -0.07), far: 0, t: 0, d, smoke: 0, hit: null });
  }

  _updateRounds(dt) {
    const L = this.level, Z = this.zombies, dir = this._rd || (this._rd = new THREE.Vector3());
    for (let i = this.rounds.length - 1; i >= 0; i--) {
      const r = this.rounds[i], D = r.d.round, steps = 2, h = dt / steps; let end = false;
      r.t += dt;
      for (let s = 0; s < steps && !end; s++) {
        r.vel.y -= 9.8 * h;
        const sp = r.vel.length(), len = sp * h; dir.copy(r.vel).divideScalar(sp);
        const wall = L.raycast(r.pos, dir, len + 0.02), zh = Z.raycast(r.pos, dir, wall ? wall.t : len + 0.02, {});
        const t = zh ? zh.t : wall ? wall.t : len; r.far += t; r.pos.addScaledVector(dir, Math.max(0, t - (zh || wall ? 0.04 : 0)));
        if ((L.water || L.sea)?.over(r.pos.x, r.pos.y, r.pos.z) > 0) end = true;   // the surface sets it off
        if (!zh && !wall) continue;
        end = true;
        if (r.far >= D.arm) break;
        // too close to arm: it hits like a hammer, drops, and goes off a moment later
        if (zh) {
          const z = zh.zombie, wasAlive = !z.dead, amt = r.d.dmg * ZONE_MUL[zh.zone] * (zh.zone === 'head' ? r.d.head : 1);
          if (zh.zone === 'shield') { const broke = z.shieldHit(amt, dir, { stagger: true }); this.fx.shieldHit(zh.point, dir, broke); this.audio.play(broke ? 'glassBreak' : 'imp_shield', zh.point, { vol: 1, ref: 2 }); }
          else {
            const res = z.damage(amt, zh.zone, zh.point, dir, { bone: zh.bone, stagger: true });
            this.fx.bloodHit(zh.point, dir, 1, zh.zone); this.audio.play('imp_flesh', zh.point, { vol: 1, ref: 2 });
            this.hooks.onHit && this.hooks.onHit([{ zombie: z, dmg: amt, zone: zh.zone, point: zh.point, dir: dir.clone(), killed: wasAlive && res.killed, head: zh.zone === 'head', weapon: 'launcher', bone: zh.bone }]);
          }
          r.vel.multiplyScalar(-0.06); r.vel.y += 1;
        } else { const vn = r.vel.dot(wall.normal); r.vel.addScaledVector(wall.normal, -vn * 1.25).multiplyScalar(0.16); this.audio.play('bounce', r.pos, { vol: 1 }); }
        this.rounds.splice(i, 1);
        this.grenades.push({ mesh: r.mesh, round: r.d, pos: r.pos, vel: r.vel.clone(), t: 0, fuse: 1.3, mini: false, spin: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)) });
      }
      if (this.rounds[i] !== r) continue;
      if (end || r.t > 8) { this.rounds.splice(i, 1); this.scene.remove(r.mesh); this.roundMeshes.push(r.mesh); if (end) this._burst(r.pos, r.d); continue; }
      // drawn from the muzzle, joining the true path within the first metres
      const k = Math.min(1, r.far / 9); r.mesh.position.copy(r.pos).addScaledVector(r.seen, 1 - k).addScaledVector(r.from, k - 1);
      dir.copy(r.vel).normalize(); r.mesh.quaternion.setFromUnitVectors(_F, dir); r.mesh.rotateZ(r.t * 40);
      r.smoke += r.vel.length() * dt; if (r.smoke > 0.9) { r.smoke = 0; this.fx.trail(r.mesh.position); }
    }
  }
  _burst(pos, d) { this.explode(pos, false, { R: d.round.r * this.mods.nadeRadius, DM: d.round.dm * this.mods.nadeDmg, noCluster: true, weapon: 'launcher' }); }

  _updateGrenades(dt) {
    const L = this.level;
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.t += dt;
      const steps = 3, sdt = dt / steps;
      for (let s = 0; s < steps; s++) {
        g.vel.y -= 9.8 * sdt;
        if ((L.water || L.sea)?.over(g.pos.x, g.pos.y, g.pos.z) > 0) { if (!g.wet) { g.wet = true; (L.water || L.sea).drop(g.pos.x, g.pos.z, 2.2); } g.vel.multiplyScalar(Math.max(0, 1 - 5 * sdt)); g.spin.multiplyScalar(Math.max(0, 1 - 3 * sdt)); }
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
            if (this.mods.impact && !g.mini && !g.round && g.t > 0.05) g.t = g.fuse;
            continue;
          }
        }
        g.pos.addScaledVector(g.vel, sdt);
        const gy = this.level.multi ? this.level.restY(g.pos.x, g.pos.y + 0.1, g.pos.z) + 0.035 : 0.035;
        if (g.pos.y < gy) { if (this.mods.impact && !g.mini && !g.round && g.t > 0.05) g.t = g.fuse; g.pos.y = gy; if (g.vel.y < -1.5) this.audio.play('bounce', g.pos, { vol: Math.min(1, -g.vel.y / 8) }); g.vel.y = -g.vel.y * 0.35; g.vel.x *= 0.7; g.vel.z *= 0.7; g.spin.multiplyScalar(0.5); }
      }
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += g.spin.x * dt; g.mesh.rotation.y += g.spin.y * dt; g.mesh.rotation.z += g.spin.z * dt;
      if (g.t > g.fuse) {
        this.grenades.splice(i, 1); this.scene.remove(g.mesh); (g.round ? this.roundMeshes : this.grenadeMeshes).push(g.mesh);
        if (g.round) this._burst(g.pos, g.round); else this.explode(g.pos, g.mini);
      }
    }
  }

  /** a scripted blast (fuel tanker, gas main): radius R, damage scale k; hits the player like a grenade does */
  blast(pos, R = 14, k = 2.2) { this.explode(pos, false, { R, DM: k, noCluster: true, big: true }); }

  /** an open fire at pos, lighting the area until cleared (setFire(null)) */
  setFire(pos, i = 260, range = 30) { this.fire = pos ? { pos: pos.clone(), i, range } : null; }

  explode(pos, mini = false, o = {}) {
    const p = pos.clone(), wt = this.level.water || this.level.sea; p.y = Math.max(p.y, (this.level.multi ? this.level.restY(p.x, p.y + 0.1, p.z) : 0) + 0.15);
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
      hits.push({ zombie: z, dmg: amt, zone: 'torso', point: zc, dir, killed: wasAlive && res.killed, head: false, weapon: o.weapon || 'grenade', explosive: true, bone: 'spine' });
      if (wasAlive && res.killed && k > 0.4) { this.fx.goreBurst(zc, dir, 5); }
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
    const d = this.def, m = this.model, G = m.groups, R = m.rest, swap = this.mods.swap * (d.heavy ? 0.5 : 1);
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
    let tubeW = null, lhand = null, magOff = null, magVis = true, magRock = 0, throwPose = -1, wheel = null, brk = null, gate = null, lev = 0, belt = null;
    if (this.state === 'holster') { const k = ss(0, 0.22 / swap, t); py -= k * 0.25; rx -= k * 0.8; }
    else if (this.state === 'draw') { const k = 1 - ss(0, 0.38 / swap, t); py -= k * 0.25; rx -= k * 0.8; rz += k * 0.3; }
    else if (this.state === 'reload' && d.belt) {
      // laid over to show its left side and the feedway; it sinks under the new box and jumps when the cover is slapped shut
      const k = clamp(t / this.reloadDur, 0, 1), q = ss(0, 0.09, k) * (1 - ss(0.86, 1, k)), T = m.beltPose, sag = bump(0.45, 0.56, k), slap = bump(0.765, 0.84, k), pull = this.reloadEmpty ? bump(0.85, 0.94, k) : 0;
      px += T.x * q; py += T.y * q - sag * 0.014 - slap * 0.012; pz += T.z * q + pull * 0.012; rx += T.rx * q + sag * 0.03 - slap * 0.05; ry += T.ry * q; rz += T.rz * q + sag * 0.04 - pull * 0.05;
      belt = { k, cover: ss(0.075, 0.16, k) * (1 - ss(0.72, 0.785, k)) };
      magOff = _u.copy(m.magDrop).multiplyScalar(ss(0.25, 0.35, k) * (1 - ss(0.42, 0.505, k))).clone(); magVis = !(k > 0.35 && k < 0.42);
      if (G.lhand) lhand = along(m.beltHand, k, new THREE.Vector3()).add(R.lhand);
    } else if (this.state === 'reload' && !d.shellReload && !d.wheel && !d.breaks) {
      const k = clamp(t / this.reloadDur, 0, 1);
      const tilt = ss(0, 0.15, k) * (1 - ss(0.85, 1, k));
      rz += tilt * 0.55; rx += tilt * 0.22; px -= tilt * 0.03; py -= tilt * 0.02; ry += tilt * 0.12;
      if (m.magPose) { const P = m.magPose; px += tilt * P.x; py += tilt * P.y; pz += tilt * P.z; rx += tilt * P.rx; ry += tilt * P.ry; rz += tilt * P.rz; }   // tips the magazine into view
      // mag out (0.15..0.35) gone (..0.5) in (0.5..0.68)
      const out = ss(0.15, 0.32, k), inn = ss(0.48, 0.66, k);
      const mo = out * (1 - inn);
      if (m.magDrop && G.mag) {
        magOff = m.magDrop.clone().multiplyScalar(mo);
        if (m.magRock) magRock = m.magRock * (ss(0.13, 0.22, k) * (1 - ss(0.58, 0.68, k)));   // hooked in at the front, swung out at the back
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
    } else if (this.state === 'reload' && d.breaks) {
      // thumb the lever, drop the barrels, load, snap it shut with a flick of the wrist
      const k = clamp(t / this.reloadDur, 0, 1), held = ss(0.02, 0.2, k) * (1 - ss(0.84, 1, k)), seat = bump(0.52, 0.62, k), shut = bump(0.76, 0.87, k);
      px -= held * 0.05; py -= held * 0.035 + seat * 0.008; pz += held * 0.02; rx += held * 0.24 - seat * 0.035 + shut * 0.1; ry += held * 0.22; rz += held * 0.2 - shut * 0.1;
      brk = { open: ss(0.09, 0.2, k) * (1 - ss(0.74, 0.8, k)), latch: bump(0.03, 0.16, k), k };
      if (G.lhand) lhand = R.lhand.clone().add(_v.set(-0.12, -0.3, 0.16).multiplyScalar(ss(0.2, 0.32, k) * (1 - ss(0.66, 0.75, k))));
    } else if (this.state === 'reload' && d.gate) {
      // rolled over to show the loading gate; each round is thumbed in from below
      const k = clamp(t / this.reloadDur, 0, 1), P0 = m.gatePose;
      this.gateK = Math.min(1, (this.gateK || 0) + dt * 6); const q = this.gateK * this.gateK * (3 - 2 * this.gateK);
      px += P0.x * q; py += P0.y * q; pz += P0.z * q; rx += P0.rx * q; ry += P0.ry * q; rz += P0.rz * q;
      py += bump(0.5, 0.75, k) * 0.004; rz -= bump(0.5, 0.75, k) * 0.02;
      gate = { k }; if (d.drum) lhand = R.lhand.clone().add(_v.set(-0.12, -0.3, 0.12).multiplyScalar(q));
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
    } else if (this.state === 'tube') {
      const k = clamp(t / d.tube.load, 0, 1), q = ss(0, 0.12, k) * (1 - ss(0.88, 1, k)), T = m.tubePose;
      px += T.x * q; py += T.y * q - bump(0.82, 0.92, k) * 0.01; pz += T.z * q; rx += T.rx * q + bump(0.5, 0.62, k) * 0.03; ry += T.ry * q; rz += T.rz * q;
      tubeW = { k, open: ss(0.08, 0.19, k) * (1 - ss(0.76, 0.86, k)) };
      if (G.lhand) lhand = R.lhand.clone().add(_v.set(-0.12, -0.3, 0.1).multiplyScalar(ss(0.21, 0.33, k) * (1 - ss(0.63, 0.75, k))));
    } else if (this.state === 'inject') {
      // the gun comes in across the chest, the left forearm meets the needle
      const k = clamp(t / INJECT, 0, 1), q = ss(0, 0.3, k) * (1 - ss(0.72, 1, k)), jab = ss(0.26, 0.36, k) * (1 - ss(0.68, 0.78, k)), T = m.injectPose;
      px += T.x * q; py += T.y * q; pz += T.z * q + jab * 0.012; rx += T.rx * q; ry += T.ry * q; rz += T.rz * q;
      if (G.lhand) lhand = R.lhand.clone().add(_v.set(0.055, 0.07, -0.27).multiplyScalar(ss(0.02, 0.26, k) * (1 - ss(0.76, 0.97, k)))).add(_u.set(0, 0, 0.035 * jab));
    } else if (this.state === 'action') {
      const dur = d.pump || d.bolt || d.lever;
      const k = clamp(t / dur, 0, 1);
      if (d.pump && G.pump) {
        const back = ss(0.05, 0.3, k) * (1 - ss(0.4, 0.65, k));
        G.pump.position.z = R.pump.z + back * 0.085;
        rx += back * 0.06; py -= back * 0.006; rz += back * 0.05;
      }
      if (d.lever) {
        lev = ss(0.06, 0.4, k) * (1 - ss(0.5, 0.86, k));
        rx += lev * 0.09; rz -= lev * 0.12 * (1 - ax * 0.7); py -= lev * 0.012 * (1 - ax * 0.6); px += lev * 0.006;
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
    if (d.breaks && G.barrels) this._break(G, R, m, brk);
    if (d.tube && G.tube) this._tube(G, R, tubeW);
    if (G.fluid) G.fluid.scale.z = Math.max(0.015, this.serum);
    if (d.lever && G.lever) this._lever(G, R, m, lev, gate);
    if (d.drum && G.cyl) this._drum(G, R, gate, dt);
    if (d.belt && G.b0) this._belt(G, R, belt, magOff);
    if (!gate) this.gateK = 0;
    // a carrier that runs with every shot; its handle is pulled back once on an empty reload
    if (G.carrier) {
      const pull = this.state === 'reload' && this.reloadEmpty ? ss(0.77, 0.84, t / this.reloadDur) * (1 - ss(0.87, 0.9, t / this.reloadDur)) : 0;
      G.carrier.position.z = R.carrier.z + m.carrierRun * Math.max(pull, this.sinceShot < 0.09 ? bump(-0.012, 0.085, this.sinceShot) : 0);
    }
    if (G.mag) { G.mag.position.copy(R.mag).add(magOff || new THREE.Vector3()); G.mag.visible = magVis; if (m.magRock) G.mag.rotation.x = magRock; }
    if (G.lhand) G.lhand.position.copy(lhand || R.lhand);
    if (this.cur === 'sniper' && G.bolt && this.state !== 'reload' && this.state !== 'action') { G.bolt.rotation.z = 0; G.bolt.position.z = R.bolt.z; }

    { const k = this._signal(dt); if (k > 0) { py -= k * 0.34; px += k * 0.05; rx -= k * 0.5; } }   // the gun is out of the way while the signal pistol is up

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

  /** break-open guns: hinged barrels, top lever, fired cases, and the hand that brings fresh ones. w = { open, latch, k } while reloading */
  _break(G, R, m, w) {
    const k = w ? w.k : 1, a = this.ammo[this.cur], n = this.def.mag, spent = w ? this.spent ?? n - a.mag : n - a.mag;
    G.barrels.rotation.x = -(w ? w.open : 0) * m.drop;
    if (G.latch) G.latch.rotation.y = (w ? w.latch : 0) * -0.5;
    // chamber i was fired if i < shots gone; its case leaves with the extractor and comes back with the new one
    for (let i = 0; i < n; i++) {
      const c = G['case' + i], f = G['fresh' + i]; if (!c) continue;
      const fired = i < spent; c.visible = !w || !fired || k < 0.17 || k > 0.62;
      c.position.z = R['case' + i].z + (w && k < 0.62 ? 0.008 * ss(0.1, 0.17, k) : 0);
      if (f) f.visible = !!w && fired && k > 0.3 && k < 0.62;
    }
    const LH = G.loadhand, on = !!w && k > 0.3 && k < 0.76; if (!LH) return;
    LH.visible = on; if (!on) return;
    const come = ss(0.31, 0.47, k), push = ss(0.49, 0.6, k), leave = ss(0.63, 0.75, k), low = (1 - come) + leave, back = m.feed * (1 - push) + leave * 0.08;
    LH.position.copy(R.loadhand); LH.position.x -= low * 0.14; LH.position.y -= low * 0.2; LH.position.z += back + low * 0.05;
    const grip = m.hold * (1 - ss(0.5, 0.58, k));   // the fist holds the rear half, then slides back to push with the palm
    for (let i = 0; i < n; i++) { const f = G['fresh' + i]; if (f) f.position.copy(R['fresh' + i]).add(LH.position).sub(R.loadhand); }
    LH.position.z -= grip;
  }

  /** the launcher tube slides forward off its breech, the case drops, a hand sets the next round in the gap. w = { k, open } while loading */
  _tube(G, R, w) {
    const k = w ? w.k : 1, LH = G.loadhand; G.tube.position.z = R.tube.z - (w ? w.open : 0) * 0.115;
    if (w) G.lhand.position.z += G.tube.position.z - R.tube.z;   // it pushes the sleeve
    G.case0.visible = !!w && k < 0.2; G.fresh0.visible = !!w && k > 0.33;
    if (!LH) return; LH.visible = !!w && k > 0.33 && k < 0.74; if (!w) return;
    const come = ss(0.34, 0.5, k), push = ss(0.52, 0.62, k), leave = ss(0.63, 0.73, k), low = 1 - come + leave;
    LH.position.copy(R.loadhand); LH.position.x -= low * 0.13; LH.position.y -= low * 0.2; LH.position.z += low * 0.05 - push * 0.02 * (1 - leave);
    G.fresh0.position.copy(R.fresh0); if (k < 0.62) G.fresh0.position.add(LH.position).sub(R.loadhand); else G.fresh0.position.z -= 0.02 * (1 - ss(0.78, 0.86, k));
  }

  /** belt: b0 lies in the feedway, b8 in the mouth of the box. Every shot moves each round one place on; the last nine go one by one. w = { k, cover } while reloading */
  _belt(G, R, w, off) {
    const mag = this.ammo[this.cur].mag, k = w ? w.k : 1, step = 1 - ss(0, 0.075, this.sinceShot), lay = w ? ss(0.56, 0.68, k) : 1, fresh = w && k > 0.35 && k < 0.72;
    if (G.cover) G.cover.rotation.x = -1.18 * (w ? w.cover : 0);
    const n = !w || k < 0.35 || k >= 0.72 ? mag : Math.min(this.def.mag, mag + this.ammo[this.cur].res), L = R.b8;
    for (let i = 0; i < 9; i++) {
      const b = G['b' + i], a = R['b' + i], c = R['b' + Math.min(8, i + 1)], s = w ? 0 : step;
      b.visible = i < n && !(w && k > 0.35 && k < 0.42);
      b.position.set(a.x + (c.x - a.x) * s, a.y + (c.y - a.y) * s - (i === 8 ? 0.012 * s : 0), a.z);
      if (fresh && lay < 1) { const u = 8 - i; b.position.set(L.x - 0.004 * (u % 2) + (a.x - L.x) * lay, L.y + 0.0045 * u + (a.y - L.y - 0.0045 * u) * lay + Math.sin(lay * Math.PI) * 0.012 * u / 8, a.z); }   // it lies folded on the box, then a hand draws it over
      if (w && off && k < 0.56) b.position.add(k < 0.35 && i < 8 ? _v.copy(off).multiplyScalar(ss(0.25, 0.29, k)) : off);
    }
  }

  /** lever gun: the lever swings with the right hand in its loop, the bolt slides back, the hammer cocks; rounds go in at the gate */
  _lever(G, R, m, lev, gate) {
    const a = lev * 0.95, L = m.loop;   // the loop's centre, seen from the pivot: the hand follows it and turns with it by half
    G.lever.rotation.x = a;
    const y = L.y * Math.cos(a) - L.z * Math.sin(a) - L.y, z = L.y * Math.sin(a) + L.z * Math.cos(a) - L.z;
    G.rhand.position.set(R.rhand.x, R.rhand.y + y, R.rhand.z + z); G.rhand.rotation.x = a * 0.45;
    const off = gate ? this.gateK : 0; G.rhand.visible = off < 0.95; G.rhand.position.x += off * 0.1; G.rhand.position.y -= off * 0.3; G.rhand.position.z += off * 0.12;   // the same hand feeds the gate
    if (G.bolt) G.bolt.position.z = R.bolt.z + ss(0.15, 1, lev) * m.boltRun;
    if (G.hammer) G.hammer.rotation.x = this.ammo.lever.mag > 0 || lev > 0.3 || this.sinceShot > 0.3 ? (this.sinceShot < 0.12 ? 0 : Math.max(ss(0.2, 0.9, lev), this.needAction ? 0 : 1) * m.cock) : 0;
    const LH = G.loadhand; if (!LH) return;
    const k = gate ? gate.k : 0; LH.visible = !!gate; G.fresh0.visible = !!gate && k > 0.1 && k < 0.8;
    if (!gate) return;
    const come = ss(0.05, 0.42, k), push = ss(0.48, 0.74, k), low = 1 - come + ss(0.8, 1, k);
    LH.position.copy(R.loadhand).addScaledVector(m.gateDir, -m.gateRun * (1 - push)); LH.position.x += low * 0.025; LH.position.y -= low * 0.11; LH.position.z += low * 0.05;
    G.fresh0.position.copy(R.fresh0).add(LH.position).sub(R.loadhand);
  }

  /** drum launcher: the loaded chambers are drumN, drumN + 1 ... ; while loading, the first empty one waits at the port, two places on from the barrel */
  _drum(G, R, gate, dt) {
    const mag = this.ammo.m32.mag, n = this.drumN || 0, k = gate ? gate.k : 0, LH = G.loadhand;
    this.drumA = (this.drumA ?? n) - 6 * Math.round(((this.drumA ?? n) - n) / 6);   // a whole turn looks the same: take the short way
    this.drumA = damp(this.drumA, n + (gate ? mag - 2 : 0), gate ? 13 : 17, dt); G.cyl.rotation.z = -this.drumA * Math.PI / 3;
    for (let i = 0; i < 6; i++) G['r' + i].visible = (((i - n) % 6) + 6) % 6 < mag;
    if (!LH) return;
    LH.visible = !!gate; G.fresh0.visible = !!gate && k > 0.1; if (!gate) return;
    const come = ss(0.05, 0.42, k), push = ss(0.48, 0.74, k), leave = ss(0.8, 1, k), low = 1 - come + leave, back = 0.105 * (1 - push);
    LH.position.copy(R.loadhand); LH.position.x -= low * 0.07; LH.position.y -= low * 0.17; LH.position.z += back + low * 0.05;
    G.fresh0.position.copy(R.fresh0); G.fresh0.position.z += back; if (come < 1) { G.fresh0.position.x -= low * 0.07; G.fresh0.position.y -= low * 0.17; G.fresh0.position.z += low * 0.05; }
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
    const alt = this.def.tube ? `40 MM ${a.tube} / ${a.tres}` : this.def.inject ? `SERUM ${Math.round(this.serum * 100)}%` : '';
    return { alt, altLow: this.def.tube ? !a.tube : this.serum < 0.3, name: this.def.name, mag: a.mag, magMax: this.def.mag, res: a.res, slot: this.cur, owned: this.owned, nades: this.grenadesN, reloading: this.state === 'reload' };
  }
}

export { ORDER as WEAPON_ORDER };
