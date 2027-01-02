// What moves at Pier 9 when the mission asks for it (level.events): the gantry crane lifts the box that shuts the
// pier, the storm chain sinks, a red flare climbs over the harbor, and the tug Kittiwake sails in (level.tug).
// Every event is f(on, now, audio, game): now = already done (a checkpoint behind it). f.rest(): as the map is without a mission.
import * as THREE from 'three';
import { SEA } from './index.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const PIER = 101.4;                                  // where the box stands across the pier

export function setPieces(kit, { crane, chain, own, P, K, T, M }) {
  const L = kit.level, E = (L.events ||= {});
  E.crane = craneEvent(kit, crane); E.chain = chainEvent(kit, chain); E.flare = flareEvent(kit);
  L.tug = new Tug(kit, P.tug(T, K, 91.3, 114.5, PI, SEA.y)); E.tug = (on, now, audio, g) => { if (!on) L.tug.hide(); else if (now) L.tug.moor(); else L.tug.arrive(44, audio, g); };
  const door = own(() => seaDoor(kit, P)); door.visible = false; L.seaDoor = door;
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('tug')) L.tug.moor();
}

function craneEvent(kit, C) {
  const L = kit.level, G = { z: C.tz, y: C.hy }, x = 101; let t = -1, box = null, held = true, audio = null, said = 0;
  const pose = (z, hook, loaded, mission) => {
    G.z = z; G.y = hook; const dz = z - C.tz, dy = hook - C.hy, s = (C.H1 - hook - 1.24) / (C.H1 - C.hy - 1.24);
    C.trolley.position.z = C.ropes.position.z = C.spreader.position.z = C.arms.position.z = dz; C.ropes.scale.y = s; C.ropes.position.y = C.H1 * (1 - s); C.spreader.position.y = C.arms.position.y = dy;
    C.load.visible = !mission; C.long.visible = C.arms.visible = !!mission;
    if (mission) C.long.position.set(0, loaded ? dy : -(C.hy - 2.62), loaded ? dz : PIER - C.tz);
  };
  const shut = (on) => { if (on === !!box) return; if (on) box = L.addBox(V(94.9, 0, PIER - 1.22), V(107.1, 2.6, PIER + 1.22), { kind: 'metal', nav: false }); else { L.removeBox(box); box = null; } L.setSealed(96, 100, 105, 102, on); };
  const f = (on, now, a) => {
    audio = a; said = 0; held = false; t = -1;
    if (!on) { shut(true); pose(C.tz, C.hy, false, true); } else if (now) { shut(false); pose(PIER, 16, true, true); held = true; }
    else { t = 0; audio?.play('machine', { x, y: 20, z: 90 }, { vol: 1.1, ref: 14, occlude: false }); }
  };
  f.rest = () => { t = -1; shut(false); pose(C.tz, C.hy, true, false); };
  const cue = (n, at, fn) => { if (said === n && t >= at) { said++; fn(); } };
  kit.dynamic.push({ update(dt, time) {
    if (t < 0) { if (held) { const q = 0.012 * Math.sin(time * 0.6); C.long.rotation.z = 0; C.long.position.x = C.arms.position.x = C.spreader.position.x = q * 6; } return; }
    t += dt; const z = C.tz + (PIER - C.tz) * ease(0, 6, t), down = ease(6, 11.5, t), up = ease(13, 25, t), hook = C.hy + (2.62 - C.hy) * down + (16 - 2.62) * up;
    pose(z, hook, t > 12.6, true); if (up > 0.16) shut(false);
    cue(0, 6, () => audio?.play('machine', { x, y: 16, z: PIER }, { vol: 1.1, ref: 14, occlude: false }));
    cue(1, 11.5, () => audio?.play('clunk', { x, y: 3, z: PIER }, { vol: 1.2, ref: 14, occlude: false }));
    cue(2, 13, () => { audio?.play('machine', { x, y: 8, z: PIER }, { vol: 1.2, ref: 14, occlude: false, rate: 0.85 }); audio?.play('clunk', { x, y: 3, z: PIER }, { vol: 1, ref: 12, occlude: false, rate: 0.7 }); });
    cue(3, 19, () => audio?.play('machine', { x, y: 14, z: PIER }, { vol: 0.9, ref: 14, occlude: false, rate: 0.9 }));
    if (t > 26) { t = -1; held = true; }
  } });
  f.rest(); return f;
}

/** the storm chain: slack off, and its own weight takes it down, from the winch outwards */
function chainEvent(kit, g) {
  let k = 0, to = 0, audio = null, n = 0;
  const f = (on, now, a) => { audio = a; to = on ? 1 : 0; n = 0; if (now) k = to; }; f.rest = () => f(false, true);
  kit.dynamic.push({ update(dt, t) {
    if (k !== to) { k = to > k ? Math.min(to, k + dt / 9) : to; if (Math.floor(k * 6) >= n) { n++; audio?.play(n % 2 ? 'clunk' : 'machine', { x: 22.5, y: 1, z: 130 }, { vol: 0.9, ref: 6, rate: 0.8 + n * 0.03 }); } }
    const e = k * k; g.position.y = 0.05 * Math.sin(t * 0.9) * (1 - k) - 4.2 * e; g.rotation.z = -0.02 * Math.sin(k * PI); g.visible = k < 0.999;
  } });
  return f;
}

/** a red parachute flare: up in three seconds, then it hangs over the harbor for most of a minute and paints it red */
function flareEvent(kit) {
  let t = -1, g = null, smoke = 0; const p = V(0, 0, 0), from = V(101, 1.7, 133.6), red = new THREE.Color(1, 0.13, 0.05), white = new THREE.Color();
  const stop = () => { if (t >= 0 && g) { g.world.moon.color.copy(white); g.world.moon.intensity = g.world.storm?.moon0 ?? g.world.moon.intensity; } t = -1; };
  const f = (on, now, audio, game) => { stop(); if (!on || now || !game) return; g = game; white.copy(g.world.moon.color); { const a = g.player.yaw; from.set(g.player.pos.x - Math.sin(a) * 0.45 + Math.cos(a) * 0.1, g.player.pos.y + 1.92, g.player.pos.z - Math.cos(a) * 0.45 - Math.sin(a) * 0.1); } t = 0; audio?.play('shot_launcher', null, { vol: 1, rate: 1.25 }); audio?.play('flare', null, { vol: 0.9, rateVar: 0 }); g.fx.add.emit({ pos: from.clone(), life: 0.12, size: 0.5, color: [1, 0.3, 0.12], glow: 9 }); };
  f.rest = stop;
  kit.dynamic.push({ update(dt) {
    if (t < 0) return; t += dt; const up = Math.min(1, t / 3.1), h = 78 * (1 - (1 - up) ** 2.2), d = Math.max(0, t - 3.1);
    p.set(from.x - 3 * up + d * 0.9 + Math.sin(d * 0.8) * 0.8, from.y + h - d * 1.1, from.z + 22 * up + d * 0.5);
    const lit = t < 2.6 ? 0.25 : Math.min(1, (t - 2.6) / 0.25) * Math.min(1, Math.max(0, (52 - t) / 5)), q = lit * (0.88 + 0.12 * Math.sin(t * 31) * Math.sin(t * 17));
    g.fx.add.emit({ pos: p.clone(), life: 0.09, size: (t < 2.6 ? 0.8 : 11) * (0.9 + Math.random() * 0.2), color: [1, 0.14, 0.05], glow: (t < 2.6 ? 10 : 2.6) * q }); if (t > 2.6) g.fx.add.emit({ pos: p.clone(), life: 0.09, size: 3.4 * (0.9 + Math.random() * 0.2), color: [1, 0.2, 0.08], glow: 12 * q }); if (t > 2.6) g.fx.add.emit({ pos: p.clone(), life: 0.09, size: 1.3, color: [1, 0.66, 0.5], glow: 20 * q });
    if ((smoke -= dt) <= 0) { smoke = t < 3.1 ? 0.025 : 0.11; g.fx.lit.emit({ pos: p.clone(), vel: V(0.5, t < 3.1 ? 1 : 0.9, 0.3), life: t < 3.1 ? 6 : 7, size: t < 3.1 ? 0.5 : 1.1, grow: 1.3, color: [0.66, 0.32, 0.28], alpha: 0.5, drag: 0.4, fade: 2 }); }
    if (t > 2.6 && Math.random() < dt * 14) g.fx.add.emit({ pos: p.clone(), vel: V(Math.random() - 0.5, -1, Math.random() - 0.5), life: 1.3, size: 0.09, color: [1, 0.3, 0.1], glow: 9, grav: 5 });
    const w = g.world, k = t < 2.6 ? 0 : q; w.moon.color.copy(white).lerp(red, k * 0.92); w.moon.intensity = (w.storm?.moon0 ?? 0.34) * (1 + 3.4 * k);
    if (t > 52) stop();
  } });
  return f;
}

/** the Kittiwake: hidden, sailing in through the harbor mouth, alongside, or out at sea with you on board (Mission._sail) */
class Tug {
  constructor(kit, res) {
    this.res = res; this.group = res.group; this.group.name = 'kittiwake'; this.t = 0; this.state = 'away'; this.speed = 0; this.group.visible = false; this.foam = 0; this._p = V(0, 0, 0);
    this.way = new THREE.CatmullRomCurve3([[-34, 178], [6, 166], [44, 148], [70, 136], [86, 128], [91.3, 120], [91.3, 114.5]].map(([x, z]) => V(x, 0, z)), false, 'centripetal');
    this.box = null; this.level = kit.level; kit.dynamic.push(this);
  }
  hide() { this.state = 'away'; this.group.visible = false; this.speed = 0; this._engine(false); }
  moor() { this.state = 'moored'; this.group.visible = true; this.speed = 0; this.place(91.3, 114.5, PI); }
  arrive(T, audio, g) { this.state = 'coming'; this.T = T; this.k = 0; this.g = g; this.audio = audio; this.group.visible = true; audio?.play('horn', { x: 60, y: 6, z: 140 }, { vol: 1.5, ref: 30, occlude: false, rateVar: 0 }); this._horn = 0; }
  place(x, z, yaw) { const G = this.group; G.position.x = x; G.position.z = z; G.rotation.y = yaw; }
  /** height of her deck over the waterline at z (sheer() in tools/blender/tug.py) */
  deck(z) { const t = z > -3 ? (z + 3) / 15 : (-3 - z) / 9; return 1.15 + (z > -3 ? 1.55 : 0.25) * t * t; }
  /** a point of the boat in the world: x to port with the bow on +z, y over the waterline */
  at(x, y, z, out) { this.group.updateMatrix(); return out.set(x, y, z).applyMatrix4(this.group.matrix); }
  _engine(on) { if (!on) { if (this._snd) { try { this._snd.src.stop(); } catch { /* it has ended */ } this._snd = null; } return; } const a = this.audio, P = this.group.position; if (!a?.ready) return; if (!this._snd) { this._snd = a.play('tugEngine', { x: P.x, y: 2, z: P.z }, { loop: true, vol: 0.9, ref: 9, occlude: false, rateVar: 0 }); if (this._snd) this._snd.ambient = true; } const p = this._snd?.panner; if (p?.positionX) { p.positionX.value = P.x; p.positionY.value = P.y + 2; p.positionZ.value = P.z; } }
  update(dt, time) {
    if (this.state === 'away') return; this.t += dt; this.res.update(this.t);
    if (this.state === 'coming') {
      const k0 = this.k; this.k = Math.min(1, k0 + dt / this.T); const u = this.k * (2 - this.k), p = this.way.getPointAt(u), d = this.way.getTangentAt(Math.min(0.999, u)), yaw = Math.atan2(d.x, d.z), e = ease(0.9, 1, u);
      let a = PI - yaw; while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; this.place(p.x, p.z, yaw + a * e); this.speed = 2 * (1 - this.k) * this.way.getLength() / this.T;
      if (!this._horn && this.k > 0.72) { this._horn = 1; this.audio?.play('horn', { x: p.x, y: 6, z: p.z }, { vol: 1.3, ref: 24, occlude: false, rateVar: 0 }); }
      if (this.k >= 1) { this.state = 'moored'; this.speed = 0; this.audio?.play('clunk', { x: 95, y: 1, z: 114 }, { vol: 1, ref: 8 }); }
    }
    if (this.g) this._engine(true);
    if (this.g && this.speed > 0.6 && (this.foam -= dt) <= 0) {   // her bow wave, and the wash behind her
      this.foam = 0.13; const k = Math.min(2.6, this.speed * 0.42);
      for (const s of [-1, 1]) { const q = this.at(s * 2.6, 0, 8.6, this._p); this.g.fx.splash(q.x, SEA.y + 0.05, q.z, k * 0.7); } const q = this.at((Math.random() - 0.5) * 4, 0, -12.6, this._p); this.g.fx.splash(q.x, SEA.y + 0.05, q.z, k);
    }
  }
}

/** the way down: Halvard's door at the water's edge, in a concrete block between the stones of the outer breakwater */
function seaDoor(kit, P) {
  const M = kit.M, f = P.F(-30, 0, 219, PI);           // +z of the frame looks at the harbor
  f.box(0, 1.2, -4.5, 15, 10.5, 9, M.slabDry, { cast: false, tile: 3 }); f.box(0, 6.6, -4.2, 15.6, 0.5, 9.4, M.slabDry, { cast: false, tile: 3 });
  for (const s of [-1, 1]) { f.box(s * 5.4, 1.2, 1.3, 1.1, 8.6, 2.6, M.slabDry, { cast: false, tile: 3 }); f.box(s * 7.0, -0.6, 0.6, 2.2, 3.4, 2.4, M.slabDry, { cast: false, tile: 3, rx: 0.1 }); for (let i = 0; i < 4; i++) f.box(s * 5.4, -1.3 + i * 0.55, 2.66, 0.5, 0.3, 0.14, M.plasticBlack, { cast: false }); }
  f.box(0, 5.0, 1.3, 11.9, 1.0, 2.6, M.slabDry, { cast: false, tile: 3 }); f.box(0, -1.35, 1.6, 10, 1.1, 3.2, M.slabDry, { cast: false, tile: 3 });   // lintel, landing
  f.box(0, 1.85, 0.06, 9.7, 5.3, 0.1, M.port.dark, { cast: false });
  for (const s of [-1, 1]) {                            // two leaves as thick as a safe's
    f.box(s * 2.2, 1.55, 0.3, 4.3, 4.6, 0.4, M.port.grey, { cast: false }); for (const y of [-0.3, 1.55, 3.4]) f.box(s * 2.2, y, 0.55, 4.2, 0.28, 0.14, M.galvanized, { cast: false }); for (const q of [0.35, 2.2, 4.05]) f.box(s * q, 1.55, 0.53, 0.22, 4.5, 0.1, M.galvanized, { cast: false });
    for (const y of [0.1, 2.9]) f.cyl(s * 4.5, y, 0.5, 0.2, 0.8, M.port.dark, { seg: 16, cast: false }); f.box(s * 4.75, 4.15, 1.1, 0.34, 0.2, 0.3, M.port.dark, { cast: false }); f.box(s * 4.75, 4.0, 1.1, 0.26, 0.14, 0.22, M.lampRed, { cast: false });
  }
  f.cyl(0, 1.5, 0.72, 0.62, 0.12, M.port.dark, { rx: PI / 2, seg: 28, cast: false }); for (let i = 0; i < 3; i++) f.box(0, 1.5, 0.82, 1.2, 0.07, 0.07, M.galvanized, { rz: i * PI / 3, cast: false });
  kit.sign(-30, 5.0, 216.38, PI, 'HALVARD BIOTECH\nMARINE ACCESS 2 — AUTHORISED VESSELS ONLY', { bg: '#d9d6cb', fg: '#20262a', pw: 5.2, ph: 0.72, w: 1024, h: 142, size: 46 });
  f.box(0, 7.4, -1, 0.12, 1.4, 0.12, M.galvanized, { cast: false }); f.cyl(0, 8.15, -1, 0.16, 0.24, M.lampRed, { seg: 14, cast: false });
}
