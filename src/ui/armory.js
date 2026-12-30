// The Armory (title screen): every gun turning in front of you in the finish you pick, and the service record that earns the finishes.
// It shows the game's own viewmodel without hands, lit by the lights that pass already has, so it compiles and loads nothing extra.
import * as THREE from 'three';
import { WEAPONS, WEAPON_ORDER as ORDER } from '../weapons/weapons.js';
import { FINISHES, FINISH_ORDER } from '../weapons/finishes.js';
import { CLASSES, CLASS_ORDER, WEAPON_CLASS } from '../game/perks.js';
import { ACHIEVEMENTS, record, sourceOf, hasFinish, progressOf, looks, saveRecord } from '../game/achievements.js';
import { swatch } from './swatch.js';

const $ = (id) => document.getElementById(id), num = (v) => Math.floor(v).toLocaleString('en-US');
const GROUPS = { CAMPAIGN: 'CONTAINMENT BREACH', SURVIVAL: 'SURVIVAL', SKILL: 'SKILL', SERVICE: 'SERVICE' };
const GUNS = [['', ['pistol']], ...CLASS_ORDER.map((c) => [c, ORDER.filter((k) => k !== 'pistol' && WEAPON_CLASS[k] === c)])], FLAT = GUNS.flatMap((g) => g[1]);
const HAND = ['glove', 'palm', 'knuckle', 'sleeve', 'nylon', 'skin'];   // materials of the arms, which are partly built into the guns
const FOV = 26, _b = new THREE.Box3(), _c = new THREE.Box3(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Vector3();

export class Armory {
  constructor(game) {
    this.g = game; this.on = false; this.gun = 'pistol'; this.fin = 'factory'; this.tab = 'finishes'; this.yaw = 0; this.pitch = 0;
    $('btn-armory').onclick = () => this.open(); $('btn-ar-back').onclick = () => this.close();
    const el = $('armory');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-gun],[data-fin],[data-tab],[data-all]'); if (!b) return; const d = b.dataset;
      if (d.gun) this.pick(d.gun); else if (d.fin) this.wear(d.fin); else if (d.tab) this.show(d.tab); else if (!b.disabled) this.all();
    });
    // drag to turn it
    const pad = $('ar-pad'); let from = null;
    pad.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; pad.setPointerCapture(e.pointerId); this.held = true; });
    pad.addEventListener('pointermove', (e) => { if (!from) return; this.yaw += (e.clientX - from[0]) * 0.007; this.pitch = Math.max(-0.9, Math.min(0.9, this.pitch + (e.clientY - from[1]) * 0.005)); from = [e.clientX, e.clientY]; });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, () => { from = null; this.held = false; this.idle = 0; });
    addEventListener('keydown', (e) => {
      if (!this.on || this.tab !== 'finishes') return; const dx = { ArrowRight: 1, ArrowLeft: -1 }[e.code], dy = { ArrowDown: 1, ArrowUp: -1 }[e.code]; if (!dx && !dy) return; e.preventDefault();
      const step = (l, v, d) => l[(l.indexOf(v) + d + l.length) % l.length]; if (dx) this.wear(step(FINISH_ORDER, this.fin, dx)); else this.pick(step(FLAT, this.gun, dy));
    });
  }
  _tick(n = 'uiTick', v = 0.35) { const A = this.g.audio; if (A.ready) A.play(n, null, { vol: v, verb: 0.1, rateVar: 0.03 }); }

  open() {
    const g = this.g, W = g.weapons; if (this.on || g._switching) return;
    this.on = true; g.show('menu', false); g.show('armory', true); if (g.stage.z) g.stage.z.mesh.visible = false;
    const B = W.vmMuzzleLight, F = g.vmBounce; this.saved = { bc: B.color.getHex(), bd: B.distance, fc: F.color.getHex(), fd: F.distance, rd: W.explLight.distance, p: { ...g.pipeline.params } };
    this.arms = []; W.explLight.layers.set(1);   // on the gun only, not on the wall behind it
    this.swing = 0; this.idle = 9; this.pick(CLASSES[g.classId?.() || '']?.start?.[0] || this.gun, true); this.show(record.fresh.length ? 'record' : 'finishes');
  }
  close() {
    if (!this.on) return; const g = this.g, W = g.weapons, s = this.saved; this.on = false;
    W.setLooks(looks()); for (const o of this.arms) o.visible = true; W.explLight.layers.enableAll(); for (const k of ORDER) W.models[k].groups.body.visible = k === W.cur;
    W.vmMuzzleLight.color.setHex(s.bc); W.vmMuzzleLight.distance = s.bd; W.vmMuzzleLight.intensity = 0; g.vmBounce.color.setHex(s.fc); g.vmBounce.distance = s.fd; g.vmBounce.intensity = 0;
    W.explLight.distance = s.rd; Object.assign(g.pipeline.params, s.p); W.holder.visible = false; if (g.stage.z) g.stage.z.mesh.visible = true;
    g.show('armory', false); g.show('menu', true); g._refreshMenu();
  }

  show(tab) {
    if (tab !== this.tab) this._tick(); this.tab = tab; $('armory').dataset.tab = tab;
    if (tab === 'record') this._record(); this._render();
    if (tab === 'record' && record.fresh.length) { record.fresh = []; saveRecord(); }   // seen; the marks stay until the screen is drawn again
  }
  pick(k, quiet) {
    const W = this.g.weapons; if (!quiet) this._tick(); this.gun = k; this.fin = looks()[k] || 'factory'; this.swing = 1; this.yaw = 0; this.pitch = 0; W.need([k]); this.fit = null; this._look(); this._render();
    $('ar-guns').querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  }
  /** look at a finish; one you have earned is on the gun from then on */
  wear(f) {
    this.fin = f; const own = hasFinish(f); this._tick(own ? 'uiSelect' : 'uiTick', 0.35);
    if (own) { if (f === 'factory') delete record.looks[this.gun]; else record.looks[this.gun] = f; saveRecord(); }
    this._look(); this._render();
  }
  all() { for (const k of ORDER) if (this.fin === 'factory') delete record.looks[k]; else record.looks[k] = this.fin; saveRecord(); this._tick('uiSelect', 0.5); this._look(); this._render(); }
  _look() { const L = looks(); if (this.fin === 'factory') delete L[this.gun]; else L[this.gun] = this.fin; this.g.weapons.setLooks(L); }

  // ---------------------------------------------------------------- the pages
  _render() {
    const L = looks(), k = this.gun, f = this.fin, F = FINISHES[f], own = hasFinish(f), A = sourceOf(f), got = ACHIEVEMENTS.filter((a) => record.got[a.id]).length, fins = FINISH_ORDER.filter(hasFinish).length;
    $('ar-tabs').innerHTML = [['finishes', 'FINISHES', `${fins}/${FINISH_ORDER.length}`], ['record', 'SERVICE RECORD', `${got}/${ACHIEVEMENTS.length}`]].map(([t, n, c]) => `<button data-tab="${t}" class="${t === this.tab ? 'on' : ''}">${n}<i>${c}</i></button>`).join('');
    if (this.tab !== 'finishes') return;
    $('ar-guns').innerHTML = GUNS.map(([c, l]) => `<div class="ar-cls" style="--c:${CLASSES[c]?.color || '#a39d93'}">${CLASSES[c]?.name || 'EVERY CLASS'}</div>` + l.map((q) => { const [a, ...r] = WEAPONS[q].name.split(' '); return `<button data-gun="${q}" class="${q === k ? 'sel' : ''}"><b>${a}</b><span>${r.join(' ')}</span>${L[q] ? `<img src="${swatch(L[q], 44, 22)}" alt="">` : ''}</button>`; }).join('')).join('');
    $('ar-name').innerHTML = `<b>${WEAPONS[k].name}</b><span>${WEAPONS[k].desc}</span>`;
    $('ar-fins').innerHTML = FINISH_ORDER.map((q) => { const o = hasFinish(q); return `<button data-fin="${q}" class="${q === f ? 'sel' : ''} ${o ? '' : 'no'} ${(L[k] || 'factory') === q ? 'worn' : ''}"><img src="${swatch(q)}" alt=""><span>${FINISHES[q].name}</span></button>`; }).join('');
    const p = A ? progressOf(A) : 0;
    $('ar-fin').innerHTML = `<div class="ar-fn"><b>${F.name}</b><span>${F.desc}</span></div>` + (own ? `<button data-all="1">USE ON ALL GUNS</button>`
      : `<div class="ar-how"><div><em>LOCKED</em>${A.name}</div><span>${A.desc}</span>${A.goal > 1 ? `<div class="ar-bar"><i style="width:${(p / A.goal * 100).toFixed(1)}%"></i></div><small>${num(p)} / ${num(A.goal)}</small>` : ''}</div>`);
  }
  _record() {
    const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    $('ar-record').innerHTML = Object.entries(GROUPS).map(([gr, title]) => { const l = ACHIEVEMENTS.filter((a) => a.group === gr); return `<section><h3>${title}<i>${l.filter((a) => record.got[a.id]).length}/${l.length}</i></h3>${l.map((a) => {
      const t = record.got[a.id], p = progressOf(a); return `<div class="ar-a ${t ? 'got' : ''} ${record.fresh.includes(a.id) ? 'new' : ''}"><div class="ar-t"><b>${a.name}</b><p>${a.desc}</p>${t ? `<small>${day(t)}</small>` : a.goal > 1 ? `<div class="ar-bar"><i style="width:${(p / a.goal * 100).toFixed(1)}%"></i></div><small>${num(p)} / ${num(a.goal)}</small>` : ''}</div>${a.finish ? `<div class="ar-r"><img src="${swatch(a.finish)}" alt=""><span>${FINISHES[a.finish].name}</span></div>` : ''}</div>`; }).join('')}</section>`; }).join('');
  }

  // ---------------------------------------------------------------- the gun on its turntable
  /** size and middle of the gun without hands, in its own space */
  _measure(m) {
    const body = m.groups.body, inv = _m.copy(body.matrixWorld).invert().clone(); _b.makeEmpty();
    const arms = new Set(HAND.map((n) => this.g.weapons.M[n])), walk = (o) => { if (o === m.groups.shellIn) return; if (o.isMesh && arms.has(o.material)) { o.visible = false; this.arms.push(o); } else if (o.isMesh) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); _b.union(_c.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } for (const c of o.children) walk(c); };
    walk(body); return _b.isEmpty() ? null : { mid: _b.getCenter(new THREE.Vector3()), len: _b.max.z - _b.min.z, h: _b.max.y - _b.min.y, of: m };
  }
  update(dt) {
    const g = this.g, W = g.weapons, cam = g.camera, m = W.models[this.gun], G = m.groups, C = W.vmCam, show = this.tab === 'finishes' && G.body.children.length > 0;
    for (const k of ORDER) W.models[k].groups.body.visible = k === this.gun; if (G.shellIn) G.shellIn.visible = false; W.flash.visible = W.throwHand.visible = false;
    W.holder.visible = show; W.root.position.copy(cam.position); W.root.quaternion.copy(cam.quaternion); C.position.copy(cam.position); C.quaternion.copy(cam.quaternion); C.fov = FOV; C.aspect = cam.aspect; C.updateProjectionMatrix();
    if (!this.held) { this.idle = (this.idle || 0) + dt; if (this.idle > 2.5) { const k = Math.min(1, dt * 1.6); this.pitch -= this.pitch * k; this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)); this.yaw -= this.yaw * k; } }
    this.swing *= Math.exp(-dt * 4.5);
    if (show) {
      if (this.fit?.of !== m) { W.root.updateMatrixWorld(true); this.fit = this._measure(m); }
      const f = this.fit, H = W.holder, th = Math.tan(FOV * Math.PI / 360), d = Math.max(Math.max(f.len, 0.5) / (2 * th * C.aspect * 0.56), f.h / (2 * th * 0.42)), T = g.time;
      H.rotation.set(this.pitch + 0.1 + Math.sin(T * 0.5) * 0.02, 1.27 + this.yaw + Math.sin(T * 0.32) * 0.16 + this.swing * 1.1, 0, 'YXZ');
      H.position.set(th * C.aspect * d * 0.21, th * d * 0.13 + Math.sin(T * 0.9) * 0.002, -d - this.swing * 0.15); H.position.sub(_v.copy(f.mid).applyEuler(H.rotation));
      // a big soft key from above, a cold fill from below on the left, the red of the title screen along the back
      const at = (l, x, y, z) => l.position.copy(_q.set(x, y, z).applyQuaternion(cam.quaternion)).add(cam.position), K = g.vmBounce, L = W.vmMuzzleLight, R = W.explLight, s = d * d;
      at(K, 0.55 * d, 0.75 * d, -0.35 * d); K.color.setHex(0xfff0dc); K.distance = 0; K.intensity = 80 * s;
      at(L, -0.75 * d, -0.15 * d, -0.3 * d); L.color.setHex(0x9fc0ff); L.distance = 0; L.intensity = 30 * s;
      at(R, -0.4 * d, 0.5 * d, -1.7 * d); R.color.setHex(0xff3418); R.intensity = 90 * s; R.distance = 0;
    } else { g.vmBounce.intensity = 0; W.vmMuzzleLight.intensity = 0; W.explLight.intensity = 0; }
    g.flash.intensity = 0; const p = g.pipeline.params; p.minE = p.maxE = 0.3; p.density = 0.02; p.grain = 0.06;
    W.root.updateMatrixWorld(); C.updateMatrixWorld();
  }
}
