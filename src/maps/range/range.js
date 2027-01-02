// What happens on the firing range: the gun wall, the dummies and their numbers, live infected on call, and the console (B).
// It runs instead of the waves: no credits, no experience, no achievements, no saved run. Only the dev server has it.
import * as THREE from 'three';
import { WEAPONS, WEAPON_ORDER as ORDER } from '../../weapons/weapons.js';
import { PARTS, FIT } from '../../weapons/attach.js';
import { FINISHES, FINISH_ORDER } from '../../weapons/finishes.js';
import { swatch } from '../../ui/swatch.js';
import { CLASSES, CLASS_ORDER, WEAPON_CLASS, MAX_LEVEL, progress, computeMods, unlockLevel, xpToNext } from '../../game/perks.js';
import { ZTYPES } from '../../zombies/zombie.js';
import { Dummy } from './dummy.js';
import { LINE, DUMMIES, RACK, GRADE } from './index.js';

const _v = new THREE.Vector3(), HAND = ['glove', 'palm', 'knuckle', 'sleeve', 'nylon', 'skin'];
const xpForLevel = (l) => { let s = 0; for (let i = 0; i < l; i++) s += xpToNext(i); return s; };
const NAMES = { walker: 'Walker', runner: 'Sprinter', crawler: 'Crawler', screamer: 'Shrieker', brute: 'Brute', patient: 'Patient', lineman: 'Track Worker', drowned: 'Drowned', riot: 'Riot', boss: 'Subject Zero' };
const CSS = `
#rg-read { position: absolute; right: 26px; top: 92px; width: 250px; padding: 12px 14px; background: linear-gradient(180deg, rgba(14,12,11,.72), rgba(8,8,8,.78)); border: 1px solid rgba(255,255,255,.07); border-left: 2px solid #b0332a; color: #cfc9bd; font-size: 13px; }
#rg-read h4 { margin: 0 0 6px; font: 400 11px 'Share Tech Mono', monospace; letter-spacing: 2.5px; color: #b8483a; } #rg-read .r { display: flex; justify-content: space-between; line-height: 1.6; } #rg-read .r b { color: #fff; font-weight: 600; font-variant-numeric: tabular-nums; } #rg-read .big b { font-size: 22px; line-height: 1.1; }
.rg-num { position: absolute; left: 0; top: 0; font-weight: 700; font-size: 17px; color: #f0e9db; text-shadow: 0 1px 3px #000, 0 0 8px rgba(0,0,0,.8); pointer-events: none; will-change: transform, opacity; } .rg-num.head { color: #ff8a5a; font-size: 21px; }
#rg-panel { position: absolute; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; background: rgba(2,2,2,.55); } #rg-panel.hidden { display: none; }
#rg-panel .in { width: min(1180px, 94vw); max-height: 90vh; overflow-y: auto; display: grid; grid-template-columns: 1.15fr 1fr .95fr; gap: 0 26px; padding: 22px 26px 18px; background: linear-gradient(180deg, rgba(14,13,12,.96), rgba(7,7,7,.97)); border: 1px solid rgba(255,255,255,.07); border-left: 2px solid #b0332a; box-shadow: 0 30px 90px #000; pointer-events: auto; scrollbar-width: thin; scrollbar-color: #3a2a26 transparent; }
#rg-panel header { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; } #rg-panel h2 { margin: 0; font-size: 26px; letter-spacing: 7px; color: #e9e3d8; } #rg-panel header span { color: #6f6a62; font-size: 13px; }
#rg-panel h3 { margin: 10px 0 6px; font: 400 11px 'Share Tech Mono', monospace; letter-spacing: 2.5px; color: #b8483a; } #rg-panel .g { display: grid; gap: 5px; } #rg-panel .g2 { grid-template-columns: 1fr 1fr; } #rg-panel .g3 { grid-template-columns: repeat(3, 1fr); } #rg-panel .g6 { grid-template-columns: repeat(6, 1fr); }
#rg-panel button { width: auto; margin: 0; padding: 5px 8px; font-size: 13px; letter-spacing: 1px; text-align: left; color: #c9c3b8; background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.08); cursor: pointer; } #rg-panel button:hover { background: rgba(255,255,255,.08); color: #fff; } #rg-panel button.on { border-color: rgba(230,80,55,.7); background: rgba(150,30,20,.24); color: #fff; } #rg-panel button:disabled { opacity: .3; cursor: default; }
#rg-panel button small { display: block; font-size: 10px; letter-spacing: 1px; color: #77726a; } #rg-panel .c { text-align: center; } #rg-panel .cls { display: grid; grid-template-columns: 92px 1fr; gap: 6px; align-items: center; margin-bottom: 5px; } #rg-panel .cls > span { font-size: 11px; letter-spacing: 1.5px; color: var(--c); } #rg-panel .cls > div { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
#rg-panel .sw { padding: 0 0 4px; font-size: 11px; text-align: center; overflow: hidden; } #rg-panel .sw img { display: block; width: 100%; height: 34px; object-fit: cover; margin-bottom: 4px; } #rg-panel .sheet { display: grid; grid-template-columns: auto auto auto auto; gap: 1px 12px; font-size: 13px; color: #8f897f; } #rg-panel .sheet b { text-align: right; color: #efe9de; font-weight: 600; } #rg-panel .row { display: flex; align-items: center; gap: 8px; } #rg-panel input[type=range] { flex: 1; accent-color: #c0392b; }`;

export class Range {
  constructor(game) {
    this.g = game; this.opt = { god: true, ammo: true, still: false, slow: 1, light: 'normal', at: 'pen', n: 1, cls: progress.selected, level: 0 };
    this.looks = {}; this.sel = 'pistol'; this.nums = []; this.pend = new Map(); this.rack = new Map(); this.usable = null; this.prompt = '';
    this.root = new THREE.Group(); this.root.name = 'range'; this.on = false; this._reset();
  }

  /** a run on the range starts */
  start() {
    const g = this.g, W = g.weapons;
    if (!this.made) {
      this.made = true; g.scene.add(this.root); this.dummies = DUMMIES.map(([d, z]) => { const q = new Dummy(g.world.mats, LINE + d, z, -Math.PI / 2); q.dist = d; q.onDamage = (...a) => this._hit(...a); this.root.add(q.group); return q; });
      const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      this.read = Object.assign(document.createElement('div'), { id: 'rg-read' }); this.panel = Object.assign(document.createElement('div'), { id: 'rg-panel', className: 'hidden' });
      this.panel.addEventListener('click', (e) => this._click(e)); this.panel.addEventListener('input', (e) => { if (e.target.id === 'rg-lv') { this.opt.level = +e.target.value; g.applyMods(); this._render(); } });
      W.need(ORDER).then(() => { for (const k of ORDER) this._hang(k); });
    }
    this.on = true; g.flashOn = false; g.applyMods(); document.getElementById('hud').appendChild(this.read); document.getElementById('hud').parentElement.appendChild(this.panel);
    g.zombies.targets = this.dummies; W.setLooks(this.looks); this.sel = g.weapons.cur; g.weapons.owned = { pistol: true, [this.sel]: true }; this._reset(); this._options(); this._readout();
  }
  /** back to the menu: everything as it was */
  stop(looks) {
    if (!this.on) return; const g = this.g; this.on = false; this.close(); this.read.remove(); this.panel.remove(); for (const n of this.nums) n.el.remove(); this.nums = [];
    g.zombies.targets = []; g.player.god = false; g.timeScale = 0; g.weapons.setLooks(looks); g.world.lights.resetPower?.(); g.applyMods();
  }
  /** class bonuses as if this class were at this level, without touching the player's own progress */
  mods() {
    const id = this.opt.cls, own = progress.xp[id]; progress.xp[id] = xpForLevel(this.opt.level); try { return computeMods(id); } finally { if (own === undefined) delete progress.xp[id]; else progress.xp[id] = own; }
  }

  // ---------------------------------------------------------------- the gun wall
  _place(k) { const i = ORDER.indexOf(k); return [RACK.x + 0.13, RACK.rows[i / RACK.n | 0], RACK.z0 + (i % RACK.n) * RACK.step]; }
  /** gun k as it looks now (finish and upgrades), without hands, on its hooks */
  _hang(k) {
    const g = this.g, m = g.weapons.models[k], [x, y, z] = this._place(k), old = this.rack.get(k), hands = new Set(HAND.map((n) => g.weapons.M[n])), grp = new THREE.Group();
    if (old) this.root.remove(old); const body = m.groups.body, inv = new THREE.Matrix4(); body.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
    const walk = (o) => { if (o === m.groups.shellIn || o.name === 'lhand' || o.name === 'rhand') return; if (o.isMesh && !hands.has(o.material)) { const q = new THREE.Mesh(o.geometry, o.material); q.matrixAutoUpdate = false; q.matrix.multiplyMatrices(inv, o.matrixWorld); grp.add(q); } for (const c of o.children) walk(c); };
    walk(body); const bb = new THREE.Box3().setFromObject(grp), c = bb.getCenter(_v); grp.position.set(x - bb.min.x + 0.01, y - c.y, z - c.z); this.root.add(grp); this.rack.set(k, grp);
    if (!old) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.1), g.world.mats.signMaker(`${WEAPONS[k].name}  ·  ${k === 'pistol' ? 'SIDEARM' : CLASSES[WEAPON_CLASS[k]].name}`, { w: 1024, h: 97, size: 62 })); s.rotation.y = Math.PI / 2; s.position.set(RACK.x + 0.12, y - 0.3, z); this.root.add(s);
      for (const o of [-0.16, 0.12]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.12, 8).rotateZ(Math.PI / 2), g.world.mats.steel); h.position.set(RACK.x + 0.12, y - c.y + bb.min.y + 0.05, z + o); this.root.add(h); }
    }
  }
  take(k) {
    const W = this.g.weapons, keep = this.sel; for (const q of Object.keys(W.owned)) if (q !== 'pistol' && q !== keep && q !== k) delete W.owned[q];
    this.sel = k; if (W.owned[k]) W.switchTo(k); else W.give(k); this.g.audio.play('magIn', null, { vol: 0.6 }); this._reset();
  }
  look(f, all) { const W = this.g.weapons; for (const k of all ? ORDER : [this.sel]) { if (f === 'factory') delete this.looks[k]; else this.looks[k] = f; } W.setLooks(this.looks); for (const k of all ? ORDER : [this.sel]) if (this.rack.has(k)) this._hang(k); }

  // ---------------------------------------------------------------- targets and numbers
  _reset() { this.tot = 0; this.t0 = this.t1 = 0; this.nHit = 0; this.last = null; }
  _hit(d, amt, zone, p) { const q = this.pend.get(d) || { amt: 0, zone, p: p.clone(), n: 0 }; q.amt += amt; q.n++; if (zone === 'head') q.zone = 'head'; this.pend.set(d, q); }
  /** also called for hits on live infected */
  log(amt, zone, p, dist) {
    const t = this.g.time; if (t - this.t1 > 2.5) this._reset(); if (!this.nHit) this.t0 = t; this.t1 = t; this.tot += amt; this.nHit++; this.last = { amt, zone, dist };
    const el = Object.assign(document.createElement('div'), { className: 'rg-num' + (zone === 'head' ? ' head' : ''), textContent: Math.round(amt) }); this.read.parentElement.appendChild(el); this.nums.push({ el, p: p.clone(), t: 0, x: (Math.random() - 0.5) * 34 });
    while (this.nums.length > 24) this.nums.shift().el.remove(); this._readout();
  }
  _readout() {
    const L = this.last, T = this.t1 - this.t0, d = this.g.weapons.defs[this.g.weapons.cur], one = L ? L.amt : 0, need = (k) => Math.max(1, Math.ceil(ZTYPES[k].hp / one));
    this.read.innerHTML = `<h4>${d.name}</h4>` + (L ? `<div class="r big"><span>${L.zone.toUpperCase()}</span><b>${Math.round(one)}</b></div><div class="r"><span>Distance</span><b>${L.dist.toFixed(1)} m</b></div><div class="r"><span>This burst</span><b>${Math.round(this.tot)} in ${this.nHit} hit${this.nHit > 1 ? 's' : ''}</b></div>
      <div class="r"><span>Damage per second</span><b>${T > 0.15 ? Math.round(this.tot / (T + 60 / d.rpm)) : '–'}</b></div><div class="r"><span>Hits like this for a Walker</span><b>${need('walker')}</b></div><div class="r"><span>… a Riot / a Brute</span><b>${need('riot')} / ${need('brute')}</b></div>` : '<div class="r"><span>Shoot a dummy. B: console</span></div>');
  }

  // ---------------------------------------------------------------- live infected
  spawn(type) {
    const g = this.g, P = g.player.pos, n = type === 'boss' ? 1 : this.opt.n, free = (x, z) => g.level.walkable(Math.floor(x), Math.floor(z));
    for (let i = 0; i < n; i++) {
      let x, z, k = 0; do { if (this.opt.at === 'pen') { x = 20 + Math.random() * 24; z = 24 + Math.random() * 13; } else { x = Math.min(64, Math.max(LINE + 3, P.x + 12 + Math.random() * 8)); z = 3 + Math.random() * 16; } } while ((!free(x, z) || Math.hypot(x - P.x, z - P.z) < 5) && ++k < 30);
      const q = g.spawnZombie(type, x, z, {}); q.aggro = 5;
    }
  }
  _options() {
    const g = this.g, o = this.opt; Object.assign(g.pipeline.params, g._params0, { ambFog: g._params0.ambFog.clone(), bright: g.pipeline.params.bright }, o.light === 'normal' ? GRADE : null); g.player.god = o.god; g.timeScale = o.slow === 1 ? 0 : o.slow;
    for (const k of ['armory', 'lane', 'pen']) g.world.lights.setZonePower(k, o.light, { instant: true });
  }
  revive() { const P = this.g.player; P.dead = false; P.roll = 0; P.hp = P.maxHp; this.g.deadT = 0; this.g.zombies.clear(); this.g.message('YOU WOULD BE DEAD', 'THE INFECTED ARE CLEARED — GOD MODE IS IN THE CONSOLE', 3, true); }

  // ---------------------------------------------------------------- every frame
  update(dt, I) {
    const g = this.g, W = g.weapons, P = g.player, cam = g.camera; let use = null;
    for (const [d, q] of this.pend) this.log(q.amt, q.zone, q.p, Math.hypot(d.pos.x - P.pos.x, d.pos.z - P.pos.z)); this.pend.clear();
    for (const d of this.dummies) { d.update(dt); const dx = P.pos.x - d.pos.x, dz = P.pos.z - d.pos.z, r = Math.hypot(dx, dz), m = d.radius + P.radius; if (r < m && r > 1e-4) { P.pos.x += dx / r * (m - r); P.pos.z += dz / r * (m - r); } }
    if (this.opt.ammo) { for (const k of Object.keys(W.owned)) { const a = W.ammo[k], d = W.defs[k]; a.res = d.maxReserve; if (d.tube) a.tres = d.tube.max; } W.grenadesN = g.mods.maxNades; W.serum = 1; }
    for (const z of g.zombies.active) if (!!z._pace !== this.opt.still) { if (this.opt.still) { z._pace = z.speedBase; z.speedBase = 0; } else { z.speedBase = z._pace; z._pace = 0; } }   // they turn, flinch and die, but stay where they are
    if (P.pos.x < 4.2 && !g.shopOpen) {   // the gun you are looking at on the wall
      const f = _v.set(0, 0, -1).applyQuaternion(cam.quaternion); if (f.x < -0.35) { const t = (RACK.x + 0.13 - cam.position.x) / f.x, y = cam.position.y + f.y * t, z = cam.position.z + f.z * t; for (const k of ORDER) { const [, gy, gz] = this._place(k); if (Math.abs(y - gy) < 0.33 && Math.abs(z - gz) < RACK.step / 2) use = k; } }
    }
    this.usable = use; this.prompt = use ? `[F] TAKE ${WEAPONS[use].name}` : '[B] RANGE CONSOLE'; if (use && I.hit('KeyF')) this.take(use);
    if (W.cur !== this._cur) { this._cur = W.cur; this.sel = W.cur; this._reset(); this._readout(); }
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i]; n.t += dt / (this.opt.slow || 1); _v.copy(n.p).project(cam); const k = n.t / 0.9; if (k >= 1) { n.el.remove(); this.nums.splice(i, 1); continue; }
      n.el.style.opacity = _v.z > 1 ? 0 : Math.min(1, 2.2 - 2.2 * k); n.el.style.transform = `translate(${((_v.x * 0.5 + 0.5) * innerWidth + n.x).toFixed(1)}px, ${((0.5 - _v.y * 0.5) * innerHeight - 26 - 46 * Math.sqrt(k)).toFixed(1)}px)`;
    }
  }

  // ---------------------------------------------------------------- the console
  open() { this.g.shopOpen = true; this.sel = this.g.weapons.cur; this._render(); this.panel.classList.remove('hidden'); this.g.input.unlock(); }
  close() { this.panel?.classList.add('hidden'); }
  _click(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) { if (e.target === this.panel) this.g.closeShop(); return; }
    const { a, v } = b.dataset, g = this.g, W = g.weapons, o = this.opt; g.audio.play('uiTick', null, { vol: 0.4, verb: 0.1 });
    if (a === 'gun') this.take(v); else if (a === 'fin') this.look(v); else if (a === 'finall') this.look(this.looks[this.sel] || 'factory', true);
    else if (a === 'part') { W.togglePart(this.sel, v); this._hang(this.sel); } else if (a === 'cls') { o.cls = v; g.applyMods(); }
    else if (a === 'spawn') this.spawn(v); else if (a === 'clear') g.zombies.clear(); else if (a === 'dummies') { for (const d of this.dummies) d.clear(); this._reset(); this._readout(); }
    else if (a === 'n') o.n = +v; else if (a === 'at') o.at = v; else if (a === 'god') o.god = !o.god; else if (a === 'ammo') o.ammo = !o.ammo; else if (a === 'still') o.still = !o.still; else if (a === 'slow') o.slow = +v; else if (a === 'light') o.light = v; else if (a === 'close') { g.closeShop(); return; }
    this._options(); this._render();
  }
  _render() {
    const W = this.g.weapons, o = this.opt, k = this.sel, d = W.defs[k], f = this.looks[k] || 'factory', btn = (a, v, t, on, x = '') => `<button data-a="${a}" data-v="${v}" class="${on ? 'on' : ''} ${x}">${t}</button>`, C = CLASSES[o.cls];
    const guns = [['', ['pistol']], ...CLASS_ORDER.map((c) => [c, ORDER.filter((q) => q !== 'pistol' && WEAPON_CLASS[q] === c)])].map(([c, l]) => `<div class="cls" style="--c:${CLASSES[c]?.color || '#a39d93'}"><span>${CLASSES[c]?.name || 'EVERYONE'}</span><div>${l.map((q) => btn('gun', q, `${WEAPONS[q].name.split(' ')[0]}<small>${c ? (unlockLevel(c, q) ? 'LEVEL ' + unlockLevel(c, q) : 'START') : 'SIDEARM'}</small>`, q === k)).join('')}</div></div>`).join('');
    const shots = d.pellets || 1, per = d.dmg * shots, cyc = 60 / d.rpm, sheet = [['Damage', shots > 1 ? `${d.dmg.toFixed(0)} × ${shots}` : d.dmg.toFixed(0)], ['Headshot', `× ${d.head.toFixed(2)}`], ['Rounds a minute', Math.round(d.rpm)], ['Magazine', d.mag], ['Reload', d.shellReload ? `${d.shellTime.toFixed(2)} s a shell` : `${d.reload.toFixed(1)} s`], ['Reserve', d.maxReserve], ['Pierces', `${d.pen}`], ['Damage a second', Math.round(per * d.mag / Math.max(cyc, d.mag * (cyc + (d.pump || d.bolt || d.lever || 0))))], ['Price', d.price ? `${d.price}` : '–']];
    this.panel.innerHTML = `<div class="in"><header><h2>RANGE CONSOLE</h2><span>B or ESC closes · nothing here counts for your progress</span></header>
      <section><h3>GUNS</h3>${guns}<h3>${d.name}, AS SET UP NOW</h3><div class="sheet">${sheet.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}</div></section>
      <section><h3>FINISH</h3><div class="g g3">${FINISH_ORDER.map((q) => btn('fin', q, `<img src="${swatch(q)}" alt="">${FINISHES[q].name}`, q === f, 'sw')).join('')}</div><div class="g" style="margin-top:5px">${btn('finall', '', 'USE THIS FINISH ON ALL GUNS', false, 'c')}</div>
        <h3>UPGRADES</h3><div class="g g2">${(FIT[k]?.parts || []).map((p) => btn('part', p, PARTS[p].name, W.fitted(k, p))).join('') || '<span>None for this gun</span>'}</div></section>
      <section><h3>CLASS BONUSES</h3><div class="g g3">${CLASS_ORDER.map((c) => btn('cls', c, CLASSES[c].name, c === o.cls)).join('')}</div><div class="row" style="margin-top:8px"><span style="font-size:13px;color:${C.color}">LEVEL ${o.level}</span><input id="rg-lv" type="range" min="0" max="${MAX_LEVEL}" value="${o.level}"></div>
        <h3>INFECTED</h3><div class="g g3">${Object.keys(NAMES).map((t) => btn('spawn', t, `${NAMES[t]}<small>${ZTYPES[t].hp} HP</small>`)).join('')}</div><div class="g g2" style="margin-top:5px">${btn('at', 'pen', 'IN THE PEN', o.at === 'pen', 'c')}${btn('at', 'lane', 'DOWN THE LANE', o.at === 'lane', 'c')}</div><div class="g g3" style="margin-top:5px">${[1, 3, 10].map((n) => btn('n', n, `× ${n}`, o.n === n, 'c')).join('')}</div>
        <div class="g g2" style="margin-top:5px">${btn('still', '', 'STAND STILL', o.still, 'c')}${btn('clear', '', 'REMOVE ALL', false, 'c')}</div>
        <h3>RANGE</h3><div class="g g2">${btn('god', '', 'GOD MODE', o.god, 'c')}${btn('ammo', '', 'ENDLESS AMMO', o.ammo, 'c')}</div><div class="g g3" style="margin-top:5px">${[1, 0.4, 0.12].map((s) => btn('slow', s, s === 1 ? 'NORMAL' : s === 0.4 ? 'SLOW' : 'VERY SLOW', o.slow === s, 'c')).join('')}</div>
        <div class="g g3" style="margin-top:5px">${[['normal', 'LIGHTS ON'], ['red', 'EMERGENCY'], ['off', 'DARK']].map(([v, t]) => btn('light', v, t, o.light === v, 'c')).join('')}</div><div class="g g2" style="margin-top:5px">${btn('dummies', '', 'CLEAN DUMMIES', false, 'c')}${btn('close', '', 'BACK TO SHOOTING', false, 'c')}</div></section></div>`;
  }
}
