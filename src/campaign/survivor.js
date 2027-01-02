// A living survivor for escort objectives. Built from the same SDF body pipeline as the
// infected (human variant, healthy shader path), with its own upright animation and a small
// follow / lead / flee brain. Zombies may switch targets to it (zombie.js), so it can die.
import * as THREE from 'three';
import { Zombie } from '../zombies/zombie.js';
import { buildZombieGeometry, armAngle } from '../zombies/body.js';
import { createZombieMaterial, survivorLook } from '../zombies/zmaterial.js';
import { loadZombieModel } from '../zombies/zmodel.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const _wp = { x: 0, z: 0 };

const DEF = { hp: 1, speed: [1.45, 1.45], dmg: 0, reach: 0, atkTime: 1, scale: [1, 1], gait: 'walk', stride: 1.38, mass: 1.2, radius: 0.3, score: 0, cash: 0 };

const GRIP = { along: 0.117, up: 0.055 };     // where the sidearm lies in the hand

const assets = {};
/** geometry is built once per variant and kept for the session (about a second of work) */
export function survivorAssets(variant) { return assets[variant] || (assets[variant] = buildZombieGeometry(variant)); }
/** people sculpted in Blender (tools/blender/human.py) are fetched while the game loads; without the files the generated body is used */
const SCULPTED = ['nurse', 'captain'];
export async function loadSurvivors(variants) {
  await Promise.all(variants.filter((v) => SCULPTED.includes(v) && !assets[v]).map(async (v) => { const m = await loadZombieModel(v); if (m) { m.variant.jaw = 0; assets[v] = m; } }));
}
// the colours of a sculpted person are in its picture: these cancel the tints that vary the infected
const AS_PAINTED = { skin: [0.139, 0.106, 0.050], shirt: [0.2778, 0.2778, 0.2778], pants: [0.1333, 0.1333, 0.1333], age: 0, seed: 7 };

export class Survivor extends Zombie {
  /**
   * variant: a human body variant ('soldier'); look: survivorLook options;
   * o: { name, hp, walk, jog, lead (m the player may fall behind before it waits) }
   */
  constructor(variant, look = {}, o = {}) {
    const A = survivorAssets(variant);
    super('walker', A, A.makeMaterial ? A.makeMaterial() : createZombieMaterial());
    this.def = { ...DEF };
    this.survivor = true;
    this.name = o.name || 'SURVIVOR';
    this.look = A.sculpted ? { ...look, ...AS_PAINTED } : look;
    this.opts = { hp: 260, walk: 1.45, jog: 3.4, lead: 7, wounded: 0 };
    for (const [k, v] of Object.entries(o)) if (v !== undefined) this.opts[k] = v;   // unset options keep their defaults
    this.material.userData.local.zH.value = A.height;
    // friendly marker: a green chemlight taped to the left shoulder strap (HDR, so it blooms)
    if (o.chemlight !== false) {
      const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 3.2, 0.6), toneMapped: true });
      const stick = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.05, 2, 8), cm);
      const r = this.b.chest.userData.rest;
      stick.position.set(0.1, 1.47 * A.height - r.y, 0.11 - r.z); stick.rotation.set(0.3, 0, 0.15);
      this.b.chest.add(stick); this.chem = stick;
    }
    if (o.gunMat) this._slungRifle(o.gunMat, A.height);
  }

  /** carbine on a two-point sling, hanging diagonally across the chest (muzzle down-left) */
  _slungRifle(mat, H) {
    const g = new THREE.Group();
    const box = (w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); };
    // built along +x (muzzle), then tilted
    box(0.2, 0.05, 0.034, 0, 0, 0);                 // receiver
    box(0.16, 0.04, 0.042, 0.17, 0.0, 0);           // handguard
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), mat); bar.rotation.z = Math.PI / 2; bar.position.set(0.32, 0.005, 0); g.add(bar);
    box(0.035, 0.1, 0.026, 0.02, -0.07, 0, 0); g.children[g.children.length - 1].rotation.z = -0.12;   // magazine
    box(0.028, 0.06, 0.024, -0.07, -0.05, 0); g.children[g.children.length - 1].rotation.z = 0.35;     // grip
    box(0.16, 0.045, 0.03, -0.17, -0.012, 0);       // stock
    box(0.09, 0.022, 0.03, 0.0, 0.037, 0);          // optic rail / sight
    const r = this.b.chest.userData.rest;
    g.position.set(-0.015, 1.24 * H - r.y, 0.175 - r.z);
    g.rotation.set(0.12, 0.1, -0.92);
    this.b.chest.add(g); this.rifle = g;
  }

  /** a sidearm in the right hand: the barrel runs on along the forearm, its top towards where the arm points when raised */
  holdGun(gun) {
    const a = armAngle(this.assets.variant), D = new THREE.Vector3(-Math.sin(a), -Math.cos(a), 0), Y = new THREE.Vector3(0, 0, 1), Z = D.clone().negate(), X = new THREE.Vector3().crossVectors(Y, Z);
    gun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    gun.position.copy(D).multiplyScalar(GRIP.along).addScaledVector(Y, GRIP.up); gun.traverse((o) => { if (o.isMesh) o.castShadow = true; }); this.b.handR.add(gun); this.gun = gun;
  }

  spawn(x, z, opts = {}) {
    super.spawn(x, z, { riseDur: 0, ...opts });
    survivorLook(this.material, this.look);
    this.maxHp = this.hp = this.opts.hp;
    this.state = 'idle'; this.stateT = 0;
    this.drive = null;
    this.mode = opts.mode || 'follow';     // 'follow' the player | 'path' lead along waypoints | 'hold' stay put
    this.path = opts.path || null; this.pathI = 0;
    this.hurtT = 0; this.fear = 0; this.look_ = 0; this.lookT = 0;
    this.waiting = false; this.arrived = false; this.sit = 0; this.aim = 0; this.aimK = 0; this.seat = null;
    this.mesh.visible = true;
  }

  /** sitting dead against something behind: legs out, chin on the chest, hands open in the lap */
  slump(y = 0) {
    const B = this.b; for (const b of this.bones) b.rotation.set(0, 0, 0); const a0 = armAngle(this.assets.variant), R = (n, x, yy = 0, z = 0) => B[n].rotation.set(x, yy, z);
    B.hips.position.copy(B.hips.userData.restLocal); B.hips.position.y -= B.hips.userData.restLocal.y - 0.13;
    R('hips', -0.28, 0, 0.03); R('spine', 0.14, 0.04, 0.05); R('chest', 0.16, 0.05, 0.06); R('neck', 0.42, 0.1, 0.1); R('head', 0.38, 0.18, 0.14);
    R('thighL', -1.24, 0.1, 0.2); R('shinL', 0.16); R('footL', 0.3, 0.3, 0); R('thighR', -1.42, -0.1, -0.16); R('shinR', 0.72); R('footR', 0.2, -0.3, 0);
    R('uarmL', -0.28, 0, -a0 * 0.72); R('farmL', -0.95, -0.35, 0); R('uarmR', -0.05, 0, a0 * 0.6); R('farmR', -0.35, 0.2, 0);
    this.mesh.position.set(this.pos.x, y, this.pos.z); this.mesh.rotation.set(0, this.yaw, 0); this.mesh.visible = true; this.mesh.updateMatrixWorld(true);
  }

  get done() { return this.mode === 'path' && this.arrived; }

  /** zombie attack landed (zombie.js) */
  hurt(amount, from, z) {
    if (this.dead) return;
    this.hp -= amount;
    this.hurtT = 0.45;
    const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
    this.vel.x += (dx / l) * 2.2; this.vel.z += (dz / l) * 2.2;
    this.springs.svx -= 3; this.springs.svz += (Math.random() - 0.5) * 4;
    this.onHurt && this.onHurt(this, amount, z);
    if (this.hp <= 0) {
      this.hp = 0;
      this._die('torso', new THREE.Vector3(dx / l, 0, dz / l), { force: 1 });
      this.onDeath && this.onDeath(this);
    }
  }

  update(dt, ctx) {
    if (!this.active) return;
    this.stateT += dt;
    if (this.dead) { this._updateDeath(dt, ctx); return; }
    const P = ctx.player.pos, me = this.pos;
    if (this.seat || this.mode === 'deck') {   // sitting wounded in a room, or standing on a deck: the mission places them
      const S = this.seat; this.sit += ((S ? 1 : 0) - this.sit) * Math.min(1, dt * 6); if (S) { me.set(S[0], S[1], S[2]); this.yaw = S[3]; }
      const dx = P.x - me.x, dz = P.z - me.z; this.distToPlayer = Math.hypot(dx, dz); this.fear += (0.1 - this.fear) * Math.min(1, dt); this.look_ += (clamp(this.distToPlayer < 9 ? angDiff(this.yaw, Math.atan2(dx, dz)) : 0, -1.1, 1.1) - this.look_) * Math.min(1, dt * 4); this._animate(dt, 0, ctx); return;
    }
    if (this.mode === 'ride') { this.sit += (1 - this.sit) * Math.min(1, dt * 6); this.fear = 0.3; this._animate(dt, 0, ctx); return; }   // strapped in: the mission places it
    const L = ctx.level, fl = L.multi ? L.floorAt(me.x, me.y, me.z) : 0, same = !L.multi || L.floorAt(P.x, P.y, P.z) === fl;
    const pdx = P.x - me.x, pdz = P.z - me.z;
    // on another storey the player is as far away as the stairs make them
    const pd = same ? Math.hypot(pdx, pdz) : Math.max(8, Math.min(60, ctx.flow.distAt(me.x, me.z, fl)));
    this.distToPlayer = pd;
    this.hurtT = Math.max(0, this.hurtT - dt);

    // nearest threat
    let thr = null, td = 1e9;
    for (const z of ctx.zombies) {
      if (z.dead || z.decor || !z.active || z.state === 'lie' || Math.abs(z.pos.y - me.y) > 1.9) continue;
      const d = Math.hypot(z.pos.x - me.x, z.pos.z - me.z);
      if (d < td) { td = d; thr = z; }
    }
    this.fear += ((td < 3.2 ? 1 : td < 7 ? 0.45 : 0) - this.fear) * Math.min(1, dt * 3);

    // ---- where to go
    let tx = me.x, tz = me.z, speed = 0;
    this.waiting = false;
    const W = this.opts.wounded;
    if (this.mode === 'follow') {
      // stay a few metres off the player's shoulder; jog to catch up
      if (pd > 3.2) {
        const f = fl;
        if (same && L.walkLine(me.x, me.z, P.x, P.z, f)) { tx = P.x; tz = P.z; }
        else { ctx.flow.waypoint(me.x, me.z, _wp, f); tx = _wp.x; tz = _wp.z; }
        speed = pd > 7 ? this.opts.jog : this.opts.walk * clamp((pd - 2.6) / 1.6, 0.35, 1.25);
      }
    } else if (this.mode === 'path' && this.path && !this.arrived) {
      const wp = this.path[this.pathI];
      const d = Math.hypot(wp[0] - me.x, wp[1] - me.z);
      // no progress toward a waypoint it is already close to (blocked by a prop): take the next one
      if (d < (this._wpBest ?? 1e9) - 0.2) { this._wpBest = d; this._wpStuck = 0; } else if (!this.waiting) this._wpStuck = (this._wpStuck || 0) + dt;
      const skip = this._wpStuck > 1.5 && d < 2.5;
      if (d < 0.6 || skip) { this._wpBest = 1e9; this._wpStuck = 0; if (++this.pathI >= this.path.length) { this.arrived = true; this.onArrive && this.onArrive(this); } }
      else if (pd > this.opts.lead) this.waiting = true;     // don't run ahead of the player
      else { tx = wp[0]; tz = wp[1]; speed = this.fear > 0.6 ? this.opts.jog * 0.8 : this.opts.walk; }
    }
    // a zombie right on top of it: back away (it cannot outrun them, it needs you), toward the player
    let fx = 0, fz = 0;
    if (thr && td < 2.4) {
      const ax = me.x - thr.pos.x, az = me.z - thr.pos.z, al = Math.hypot(ax, az) || 1;
      const k = (2.4 - td) / 2.4 * (W ? 0.75 : 1);
      fx = (ax / al) * k * 0.8 + (pdx / (pd || 1)) * k * 0.35; fz = (az / al) * k * 0.8 + (pdz / (pd || 1)) * k * 0.35;
    }
    // personal space: the player and zombies push it aside
    let sx = 0, sz = 0;
    const push = (ox, oz, rr, w) => {
      const ex = me.x - ox, ez = me.z - oz, d2 = ex * ex + ez * ez;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2); sx += (ex / d) * (rr - d) / rr * w; sz += (ez / d) * (rr - d) / rr * w; }
    };
    if (Math.abs(P.y - me.y) < 1.7) push(P.x, P.z, 0.85, 3);
    for (const q of ctx.people || []) if (q !== this && q.active && !q.dead && Math.abs(q.pos.y - me.y) < 1.7) push(q.pos.x, q.pos.z, 1.15, 2.6);
    for (const z of ctx.zombies) if (!z.dead && z.active && !z.decor && Math.abs(z.pos.y - me.y) < 1.7) push(z.pos.x, z.pos.z, this.radius + z.radius + 0.1, 3);

    let ddx = tx - me.x, ddz = tz - me.z;
    const dl = Math.hypot(ddx, ddz);
    if (dl > 1e-3) { ddx /= dl; ddz /= dl; } else { ddx = 0; ddz = 0; }
    if (this.hurtT > 0) speed *= 0.3;
    if (W) speed *= 1 - 0.3 * W;
    const desX = ddx * speed + fx + sx, desZ = ddz * speed + fz + sz;
    const acc = 5;
    this.vel.x += (desX - this.vel.x) * Math.min(1, acc * dt);
    this.vel.z += (desZ - this.vel.z) * Math.min(1, acc * dt);
    this._integrate(dt, ctx);
    const vlen = Math.hypot(this.vel.x, this.vel.z);

    // ---- facing and head: watch the nearest threat, else the way it walks, else the player
    let face = this.yaw;
    if (thr && td < 6 && vlen < 1.8) face = Math.atan2(thr.pos.x - me.x, thr.pos.z - me.z);
    else if (vlen > 0.25) face = Math.atan2(this.vel.x, this.vel.z);
    else if (pd < 6 && same) face = Math.atan2(pdx, pdz);
    if (this.drive != null) face = this.drive;   // at the controls: eyes on the line, whoever stands behind
    this.yaw += angDiff(this.yaw, face) * Math.min(1, (vlen > 2 ? 7 : 3.2) * dt);
    // glance: head turns toward threats or the player, idle looks around
    this.lookT -= dt;
    let lookTo = 0;
    if (thr && td < 9) lookTo = angDiff(this.yaw, Math.atan2(thr.pos.x - me.x, thr.pos.z - me.z));
    else if (pd < 5) lookTo = angDiff(this.yaw, Math.atan2(pdx, pdz));
    else { if (this.lookT <= 0) { this.lookT = 1.5 + Math.random() * 3; this._idleLook = (Math.random() - 0.5) * 1.2; } lookTo = this._idleLook || 0; }
    this.look_ += (clamp(lookTo, -1.1, 1.1) - this.look_) * Math.min(1, dt * 5);
    if (this.opts.armed) this._cover(dt, ctx, vlen);
    this._animate(dt, vlen, ctx);
  }

  /** opts.armed: { dmg, every, range } — too hurt to fight in the yard, but her sidearm still works */
  _cover(dt, ctx, vlen) {
    const A = this.opts.armed, me = this.pos; this.aim = Math.max(0, (this.aim || 0) - dt); this.shotT = (this.shotT ?? 1) - dt;
    let t = null, td = A.range; for (const z of ctx.zombies) { if (z.dead || z.decor || !z.active || z.state === 'lie' || z.state === 'swim' || z.state === 'climb' || Math.abs(z.pos.y - me.y) > 2.5) continue; const d = Math.hypot(z.pos.x - me.x, z.pos.z - me.z); if (d < td) { td = d; t = z; } }
    if (!t) return; this.aim = 0.7; const to = Math.atan2(t.pos.x - me.x, t.pos.z - me.z); this.yaw += angDiff(this.yaw, to) * Math.min(1, 7 * dt);
    if (this.shotT > 0 || vlen > 2.4 || Math.abs(angDiff(this.yaw, to)) > 0.2 || !ctx.level.los(me.x, me.z, t.pos.x, t.pos.z, 1.5, me.y, t.pos.y)) return;
    this.shotT = A.every * (0.8 + Math.random() * 0.5); this.kick = 1; ctx.onCover?.(this, t, A);
  }

  // ================================================================== human animation
  _animate(dt, speed, ctx) {
    const B = this.b, sp = this.springs, T = ctx.time ?? 0;
    sp.svx += (-60 * sp.sx - 9 * sp.svx) * dt; sp.sx += sp.svx * dt;
    sp.svz += (-60 * sp.sz - 9 * sp.svz) * dt; sp.sz += sp.svz * dt;
    if (this.dead) return super._animate(dt, speed, ctx);
    const run = clamp((speed - 2.0) / 1.2, 0, 1);
    const stride = (1.38 + run * 0.9) * this.scale;
    this.phase = (this.phase + (speed * dt) / stride) % 1;
    const ph = this.phase * TAU, s = Math.sin(ph), c = Math.cos(ph), s2 = Math.cos(ph * 2);
    const mv = clamp(speed / 1.4, 0, 1.25);
    for (const b of this.bones) b.rotation.set(0, 0, 0);
    const a0 = this.armA ?? (this.armA = armAngle(this.assets.variant));
    B.uarmL.rotation.z = -a0 * 0.97; B.uarmR.rotation.z = a0 * 0.97;   // arms hang from the A-pose
    const hips = B.hips;
    hips.position.copy(hips.userData.restLocal);
    const A = (n, x, y, z) => { const r = B[n].rotation; r.x += x; r.y += y; r.z += z; };
    const breathe = Math.sin(T * (1.6 + this.fear * 1.6) + this.noiseSeed);
    const fear = this.fear, crouch = fear * 0.6 * (1 - mv * 0.5);
    // legs: a heel-to-toe walk; jogging lifts the knees and bends the arms
    const thA = (0.36 + run * 0.4) * Math.min(1, mv), knA = (0.55 + run * 0.75) * Math.min(1, mv + 0.1);
    hips.position.y -= (0.022 + run * 0.03) * (1 - s2) * 0.5 * mv + crouch * 0.09;
    A('hips', 0.02 + crouch * 0.1, 0.1 * s * mv, 0.045 * s * mv);
    A('spine', 0.05 + run * 0.12 + crouch * 0.18 + sp.sx * 0.5 + breathe * 0.008, -0.05 * s * mv, -0.03 * s * mv + sp.sz * 0.5);
    A('chest', 0.02 + run * 0.06 + crouch * 0.1 + sp.sx * 0.3 + breathe * 0.012, -0.11 * s * mv, sp.sz * 0.3);
    A('neck', -0.05 - run * 0.08 - crouch * 0.15, this.look_ * 0.35, 0);
    A('head', -0.04 - run * 0.06 - crouch * 0.12 + sp.sx * 0.3 + 0.02 * Math.sin(T * 0.7 + this.noiseSeed), this.look_ * 0.55, 0.03 * Math.sin(T * 0.43 + this.noiseSeed));
    // wounded right leg: shorter, stiffer swing, the body dips onto the good leg
    const Wd = this.opts.wounded * Math.min(1, mv), lR = 1 - 0.45 * Wd;
    hips.position.y -= Wd * 0.03 * Math.max(0, -s);
    A('hips', 0, 0, Wd * 0.06 * s);
    A('thighL', -thA * s - 0.03 - crouch * 0.35, 0, 0.02);
    A('thighR', thA * s * lR - 0.03 - crouch * 0.35, 0, -0.02);
    A('shinL', 0.06 + knA * Math.max(0, c) + crouch * 0.6, 0, 0);
    A('shinR', 0.06 + knA * Math.max(0, -c) * lR * 0.7 + crouch * 0.6, 0, 0);
    A('footL', -(B.thighL.rotation.x + B.shinL.rotation.x) * 0.85, 0, 0);
    A('footR', -(B.thighR.rotation.x + B.shinR.rotation.x) * 0.85, 0, 0);
    // idle weight shift when standing
    if (mv < 0.2) {
      const w = Math.sin(T * 0.35 + this.noiseSeed) * (1 - mv * 5);
      A('hips', 0, 0, 0.035 * w); A('spine', 0, 0, -0.03 * w);
      A('thighL', 0, 0, -0.03 * w); A('thighR', 0, 0, -0.03 * w);
      A('shinL', Math.max(0, w) * 0.12, 0, 0); A('shinR', Math.max(0, -w) * 0.12, 0, 0);
    }
    for (const [L, sg] of [['L', 1], ['R', -1]]) {
      const sw = (sg > 0 ? s : -s) * (0.32 + run * 0.5) * mv;
      if (fear > 0.55 && mv < 0.8) {
        // guarded: forearms up in front of the chest
        const k = (fear - 0.55) / 0.45;
        A('uarm' + L, -0.55 * k + sw * 0.4, 0, sg * (0.25 * k));
        A('farm' + L, -1.55 * k - 0.15, -sg * 0.5 * k, 0);
        A('hand' + L, 0.3 * k, 0, 0);
      } else {
        A('uarm' + L, -sw - 0.04 - run * 0.15, 0, sg * (0.05 + run * 0.1));
        A('farm' + L, -0.22 - run * 1.05 - 0.18 * Math.max(0, -sw), 0, 0);
        A('hand' + L, 0.08, 0, 0);
      }
    }
    if (this.drive != null && !(fear > 0.8)) {   // one hand on the handle, the other on the edge of the desk
      B.uarmR.rotation.x = -0.62; B.farmR.rotation.x = -0.75; B.uarmL.rotation.x = -0.5; B.farmL.rotation.x = -0.6; B.uarmL.rotation.z += 0.12; A('spine', 0.08, 0, 0);
    }
    if (this.opts.armed) {   // the sidearm held out in both hands
      const k = this.aimK = (this.aimK || 0) + ((this.aim > 0 ? 1 : 0) - (this.aimK || 0)) * Math.min(1, dt * 9); this.kick = Math.max(0, (this.kick || 0) - dt * 6);
      if (k > 0.01) for (const [L, sg] of [['L', 1], ['R', -1]]) { const u = B['uarm' + L].rotation, f = B['farm' + L].rotation; u.x += (-1.28 - this.kick * 0.12 - u.x) * k; u.z += (sg * -0.12 - u.z) * k; u.y += (sg * -0.42 - u.y) * k; f.x += (-0.28 - f.x) * k; f.y += (0 - f.y) * k; }
    }
    if (this.sit > 0) {   // on a bench: thighs level, feet down, hands on the edge
      const k = this.sit; A('spine', 0.1 * k, 0, 0); for (const L of ['L', 'R']) { A('thigh' + L, -1.5 * k, 0, 0); A('shin' + L, 1.45 * k, 0, 0); A('uarm' + L, -0.35 * k, 0, 0); A('farm' + L, -0.7 * k, 0, 0); }
    }
    // wounded: the right hand stays pressed to the thigh wound instead of swinging
    const Wa = this.opts.wounded * (fear > 0.55 ? 0 : 1);
    if (Wa > 0 && this.opts.armed) {   // shot in the side: the left hand holds the dressing, unless she needs it to aim
      const k = Wa * (1 - (this.aimK || 0)) / 0.75, u = B.uarmL.rotation, f = B.farmL.rotation; u.x += (0.18 - u.x) * k; u.z += (-a0 * 0.55 - u.z) * k; u.y += (-0.35 - u.y) * k; f.x += (-1.25 - f.x) * k; f.z += (-0.95 - f.z) * k; B.handL.rotation.x += -0.1 * k; A('spine', 0.05 * k, 0, -0.06 * k);
    } else if (Wa > 0) { const r = B.uarmR.rotation; r.x = r.x * (1 - Wa) + 0.12 * Wa; B.farmR.rotation.x = B.farmR.rotation.x * (1 - Wa) - 0.55 * Wa; B.handR.rotation.x += 0.4 * Wa; }
    A('jaw', 0.01 + (fear > 0.7 ? 0.04 : 0), 0, 0);
    if (this.hurtT > 0) { const k = Math.sin((this.hurtT / 0.45) * Math.PI); A('spine', -0.25 * k, 0.2 * k, 0); A('head', -0.2 * k, 0, 0.15 * k); A('uarmL', -0.7 * k, 0, 0); A('uarmR', -0.7 * k, 0, 0); }
    this.mesh.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.mesh.rotation.set(0, this.yaw, 0);
  }
}
