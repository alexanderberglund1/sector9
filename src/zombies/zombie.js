// Zombie entity: procedural animation + AI.
import * as THREE from 'three';
import { PARTS, addStub } from './limbs.js';
import { SHADOW_PROXY_LAYER } from '../render/lightpatch.js';
const SHADOW_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
import { createSkeleton, BONE_INDEX, armAngle } from './body.js';
import { MAX_HITS } from './zmaterial.js';
import { SOLID } from '../world/level.js';
import { Ragdoll } from './ragdoll.js';
import { RiotKit, SHIELD_HP } from './riotgear.js';
import { CapLamp } from './caplamp.js';

export const ZTYPES = {
  walker:   { hp: 110, speed: [0.85, 1.35], dmg: 11, reach: 1.15, atkTime: 1.15, scale: [0.94, 1.06], score: 10, cash: 14, gait: 'walk', stride: 1.15, mass: 1, radius: 0.32 },
  runner:   { hp: 75, speed: [4.3, 5.3], dmg: 8, reach: 1.1, atkTime: 0.75, scale: [0.95, 1.04], score: 20, cash: 20, gait: 'sprint', stride: 2.5, mass: 0.8, radius: 0.3 },
  brute:    { hp: 720, speed: [1.5, 1.8], rage: 4.8, dmg: 32, reach: 1.55, atkTime: 1.45, scale: [1.14, 1.2], score: 90, cash: 70, gait: 'heavy', stride: 1.55, mass: 5, radius: 0.48 },
  crawler:  { hp: 65, speed: [1.7, 2.3], dmg: 9, reach: 1.0, atkTime: 0.85, scale: [0.95, 1.05], score: 15, cash: 16, gait: 'crawl', stride: 0.9, mass: 0.8, radius: 0.34 },
  screamer: { hp: 150, speed: [1.9, 2.3], dmg: 10, reach: 1.1, atkTime: 1.0, scale: [1.0, 1.04], score: 45, cash: 40, gait: 'walk', stride: 1.3, mass: 1, radius: 0.3, scream: true },
  // the ward's patients: weak, but they lie still on their beds until you are close (opts.ambush), and they lunge
  patient:  { hp: 90, speed: [1.8, 2.4], lunge: 5.4, dmg: 12, reach: 1.15, atkTime: 0.85, scale: [0.96, 1.04], score: 25, cash: 24, gait: 'walk', stride: 1.25, mass: 0.8, radius: 0.3 },
  // Line 4's night shift: strong and steady; hat: the hard hat takes the first round to the head (damage multiplier), and the cap lamp breaks with it
  lineman:  { hp: 165, speed: [1.25, 1.75], dmg: 15, reach: 1.2, atkTime: 1.0, scale: [1.0, 1.05], score: 25, cash: 24, gait: 'walk', stride: 1.22, mass: 1.3, radius: 0.33, hat: 0.45, lamp: true },
  // the harbor's drowned come up out of the sea at the quay (opts.swim). soak: the foam jacket and the water in it take part of every round to the body
  drowned:  { hp: 145, speed: [0.95, 1.4], dmg: 15, reach: 1.2, atkTime: 1.15, scale: [0.98, 1.06], score: 25, cash: 24, gait: 'walk', stride: 1.08, mass: 1.5, radius: 0.35, soak: 0.62, wet: true },
  // armor: torso damage multiplier (plate carrier); shield: carries a riot shield that blocks from the front
  riot:     { hp: 230, speed: [0.95, 1.25], dmg: 17, reach: 1.25, atkTime: 1.25, scale: [1.0, 1.05], score: 45, cash: 40, gait: 'walk', stride: 1.2, mass: 1.7, radius: 0.36, armor: 0.4, shield: true },
  boss:     { hp: 9000, speed: [2.0, 2.1], rage: 3.4, dmg: 38, reach: 2.4, atkTime: 1.5, scale: [1.5, 1.5], score: 1500, cash: 600, gait: 'heavy', stride: 2.0, mass: 30, radius: 0.85, boss: true },
};

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _wp = { x: 0, z: 0 };
const TAU = Math.PI * 2;
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };

const FALL = 0.62;   // seconds from the lost leg to the floor

let ZID = 0;

export class Zombie {
  constructor(type, assets, material) {
    this.id = ZID++;
    this.type = type;
    this.def = ZTYPES[type];
    this.assets = assets;           // { lods, variant, height }
    this.material = material;
    const bones = createSkeleton(assets.variant);
    this.bones = bones;
    this.b = Object.fromEntries(bones.map((b) => [b.name, b]));
    this.skeleton = new THREE.Skeleton(bones);
    this.mesh = new THREE.SkinnedMesh(assets.lods[0], material);
    this.mesh.add(bones[0]);
    this.mesh.bind(this.skeleton);
    // shadows come from a low-poly proxy sharing the skeleton, seen only by shadow cameras
    this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    this.shadow = new THREE.SkinnedMesh(assets.lods[2], SHADOW_MAT);
    this.shadow.layers.set(SHADOW_PROXY_LAYER); this.shadow.castShadow = true;
    this.mesh.add(this.shadow);
    this.shadow.bind(this.skeleton, this.mesh.bindMatrix);
    // cull bounds, for the camera and for every shadow camera: a sphere that rides on the hips bone (a direct
    // child of the mesh, so its position is in mesh space) and holds any pose or ragdoll
    this.mesh.boundingSphere = this.shadow.boundingSphere = Object.assign(new THREE.Sphere(new THREE.Vector3(), 1.5), { center: bones[0].position });
    this.mesh.userData.zombie = this;
    this.lod = 0;
    if (this.def.shield) {
      // the shield rides on the chest, held up in front; the baton in the right fist
      this.kit = new RiotKit();
      const H = assets.variant.height, cr = this.b.chest.userData.rest;
      this.kit.shield.position.set(0.075 - cr.x, 1.04 * H - cr.y, 0.44 - cr.z);
      this.kit.baton.position.set(-0.005, -0.06, 0.01); this.kit.baton.rotation.set(0.95, 0, 0);
    }
    if (this.def.lamp) this.lamp = new CapLamp(this);
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.alive = false;
    this.active = false;
  }

  spawn(x, z, opts = {}) {
    const d = this.def;
    this.pos.set(x, opts.y || 0, z);
    this.vel.set(0, 0, 0);
    this.yaw = opts.yaw ?? Math.random() * TAU;
    this.scale = d.scale[0] + Math.random() * (d.scale[1] - d.scale[0]);
    this.mesh.scale.setScalar(this.scale); this.mesh.layers.mask = 1;   // a pooled body may have been out of sight when it was put away
    this.maxHp = d.hp * (opts.hpMul || 1);
    this.hp = this.maxHp;
    this.speedBase = (d.speed[0] + Math.random() * (d.speed[1] - d.speed[0])) * (opts.speedMul || 1);
    this.dmgMul = opts.dmgMul || 1;
    this.atkMul = opts.atkMul || 1;
    this.alive = true; this.active = true; this.dead = false;
    this.state = 'rise'; this.stateT = 0;
    this.lunge = 0; this.lungeCd = 2 + Math.random() * 3; this.lie = 0; this.sit = 0; this.ambush = null;
    if (opts.ambush) { this.state = 'lie'; this.lie = 1; this.ambush = { r: 3.1, back: 0.1, ...opts.ambush }; }
    this.phase = Math.random();
    this.atk = -1; this.atkCd = 0.5 + Math.random();
    this.springs = { sx: 0, sz: 0, svx: 0, svz: 0, hx: 0, hz: 0, hvx: 0, hvz: 0 };
    this.stagger = 0; this.stumble = 0;
    this.limp = 0.55 + Math.random() * 0.45;
    this.limpSide = Math.random() < 0.5 ? 1 : -1;
    this.armStyle = Math.random();         // reach styles
    this.deadArm = Math.random() < 0.3 ? (Math.random() < 0.5 ? 'L' : 'R') : null;
    this.headTilt = (Math.random() - 0.5) * 0.7;
    this.twitchT = 0; this.twitch = 0;
    this.noiseSeed = Math.random() * 100;
    this.waypoint = { x, z }; this.wpT = 0;
    this.losT = 0; this.hasLOS = false;
    this.aggro = 0;
    this.screamCd = 4 + Math.random() * 4; this.screaming = 0;
    this.chargeCd = 6; this.charging = 0;
    this.enraged = false;
    this.pauseT = 0;
    this.lastProgress = 0; this.stuckT = 0; this.bestDist = Infinity; this.safeX = this.safeZ = NaN; this.squeeze = Infinity;
    this.deathT = 0; this.corpseT = 0;
    this.spawnN = (this.spawnN || 0) + 1; this.trail = 0; this.bled = 0;
    this.off = {}; this.limbHit = {}; this.legsOff = 0; this.armsOff = 0; this.legless = false; this.fallT = 0; this.bleed = 0; this.rag = null; this.dropStubs();
    this.material.userData.local.zOff?.value.fill(0);
    this.hitN = 0;
    this.lastHitDir = new THREE.Vector3(0, 0, 1);
    this.material.userData.local.zHitN.value = 0;
    for (const b of this.bones) { b.position.copy(b.userData.restLocal); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1); }
    this.mesh.visible = true;
    this.mesh.position.copy(this.pos);
    if (this.kit) {
      this.kit.reset(); this.kit.reattach(this.b.chest, this.b.handR);
      this.shieldMax = this.shieldHp = SHIELD_HP * Math.sqrt(opts.hpMul || 1); this.shieldUp = true;
    }
    this.lamp?.reset(); this.hatOn = !!d.hat; this.wetT = d.wet ? 5 : 0;
    this.swim = opts.swim || null; if (this.swim) { this.state = 'swim'; this.stateT = 0; }
    this.riseDur = opts.riseDur ?? 1.2;
    this.footT = 0;
    this.groanT = 1 + Math.random() * 5;
  }

  get crawls() { return this.legless || this.def.gait === 'crawl'; }
  get headless() { return !!this.off.head; }
  dropStubs() { if (this.stubs) for (const o of this.stubs) o.removeFromParent(); this.stubs = null; }

  get radius() { return this.def.radius * this.scale; }
  /** how close to walls it can get: the boss is wider than a service door, so it turns a shoulder and squeezes through */
  get wallR() { return Math.min(this.radius, this.squeeze); }

  // ================================================================== AI
  update(dt, ctx) {
    if (!this.active) return;
    const d = this.def;
    this.stateT += dt;
    if (this.kit) this.kit.update(dt, (x, z, y) => ctx.level.groundAt(x, z, 0.15, y, 0.3));
    if (this.dead) { this._updateDeath(dt, ctx); return; }
    // target: the player, or an escorted survivor when it is the closer, reachable meal
    this.distToPlayer = Math.hypot(ctx.player.pos.x - this.pos.x, ctx.player.pos.z - this.pos.z);
    let T = ctx.player;
    const E = ctx.escort;
    if (E && !E.dead && E.active && !d.boss) {
      this.tgtT = (this.tgtT ?? 0) - dt;
      if (this.tgtT <= 0) {
        this.tgtT = 0.35 + Math.random() * 0.3;
        const de = Math.hypot(E.pos.x - this.pos.x, E.pos.z - this.pos.z);
        this.onEscort = de < (this.onEscort ? 6 : 4.5) && de < this.distToPlayer * (this.onEscort ? 1.1 : 0.85) && Math.abs(E.pos.y - this.pos.y) < 1.9 && ctx.level.walkLine(this.pos.x, this.pos.z, E.pos.x, E.pos.z, ctx.level.multi ? ctx.level.floorAt(this.pos.x, this.pos.y, this.pos.z) : 0);
      }
      if (this.onEscort) T = E;
    } else this.onEscort = false;
    this.target = T;
    const P = T.pos;
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    // stacked maps: a target on another storey (straight above or below) is not 'right here'
    const sameLevel = !ctx.level.multi || Math.abs(P.y - this.pos.y) < 1.9;

    // perception (staggered)
    this.losT -= dt;
    if (this.losT <= 0) {
      this.losT = 0.18 + Math.random() * 0.12;
      const L = ctx.level;
      this.floor = L.multi ? L.floorAt(this.pos.x, this.pos.y, this.pos.z) : 0;
      this.hasLOS = dist < 30 && L.los(this.pos.x, this.pos.z, P.x, P.z, 1.5, this.pos.y, P.y);
      // straight at the target only on the same storey (otherwise the stairs are the way)
      this.directOK = this.hasLOS && dist < 14 && (!L.multi || L.floorAt(P.x, P.y, P.z) === this.floor) && L.walkLine(this.pos.x, this.pos.z, P.x, P.z, this.floor);
    }
    this.aggro = Math.max(0, this.aggro - dt * 0.2);
    this.stagger = Math.max(0, this.stagger - dt);
    this.stumble = Math.max(0, this.stumble - dt);
    this.atkCd -= dt;

    // ---------------- lying in wait on a bed, then up and off it
    if (this.state === 'lie' || this.state === 'wake') { this._ambush(dt, ctx, dist, sameLevel); return; }

    if (this.state === 'swim') { this._swim(dt, ctx); return; }
    if (this.state === 'climb') { this._climb(dt, ctx); return; }

    // ---------------- rise from spawn
    if (this.state === 'rise') {
      if (this.stateT > this.riseDur) this.state = 'chase';
      this._animate(dt, 0, ctx);
      return;
    }

    // ---------------- the stillness: something under the harbor moves, and every one of them turns to the sea and listens
    if (ctx.still > 0 && !d.boss) {
      this.atk = -1; this.lunge = 0; this.crouch = 0; this.screaming = 0; if (this.state !== 'chase') this.state = 'chase'; this.vel.multiplyScalar(Math.max(0, 1 - dt * 7));
      this._face(ctx.stillYaw + Math.sin(this.noiseSeed * 7) * 0.16, dt, 2.6 + Math.sin(this.noiseSeed) * 0.8); this._integrate(dt, ctx); this._animate(dt, 0, ctx); return;
    }

    // ---------------- screamer
    if (d.scream) {
      this.screamCd -= dt;
      if (this.screaming > 0) {
        this.screaming -= dt;
        if (this.screaming <= 0) { this.state = 'chase'; this.screamCd = 9 + Math.random() * 4; }
        else ctx.onScream && ctx.onScream(this, dt);
        this.vel.multiplyScalar(Math.max(0, 1 - dt * 8));
        this._face(Math.atan2(dx, dz), dt, 4);
        this._integrate(dt, ctx);
        this._animate(dt, 0, ctx);
        return;
      }
      if (this.screamCd <= 0 && this.hasLOS && dist < 13 && dist > 3) {
        this.screaming = 2.2; this.state = 'scream'; ctx.onScreamStart && ctx.onScreamStart(this);
      }
    }

    // ---------------- boss charge
    if (d.boss) {
      this.chargeCd -= dt;
      if (!this.enraged && this.hp < this.maxHp * 0.5) { this.enraged = true; ctx.onBossRage && ctx.onBossRage(this); }
      if (this.charging > 0) {
        this.charging -= dt;
        const sp = 9.5;
        this.vel.set(Math.sin(this.yaw) * sp, 0, Math.cos(this.yaw) * sp);
        this._integrate(dt, ctx);
        if (dist < 2.2 && !this.chargeHit) { this.chargeHit = true; ctx.player.damage(d.dmg * 1.2 * this.dmgMul, this.pos, 9); }
        if (this.hitWall || this.charging <= 0) { this.charging = 0; this.stagger = this.hitWall ? 1.4 : 0.3; this.chargeCd = 7 + Math.random() * 4; if (this.hitWall) ctx.onBossSlam && ctx.onBossSlam(this); }
        this._animate(dt, sp, ctx);
        return;
      }
      if (this.chargeCd <= 0 && this.directOK && dist > 6 && dist < 22 && this.atk < 0) {
        this.charging = Math.min(2.2, dist / 9.5 + 0.4); this.chargeHit = false;
        this.yaw = Math.atan2(dx, dz);
        ctx.onBossCharge && ctx.onBossCharge(this);
      }
    }

    // ---------------- brute rage
    if (d.rage && !this.enraged && !d.boss && (this.hp < this.maxHp * 0.55)) { this.enraged = true; ctx.onRage && ctx.onRage(this); }

    // ---------------- lunge: a crouch and a snarl, then a dash
    if (d.lunge) {
      this.lungeCd -= dt; this.lunge = Math.max(0, this.lunge - dt);
      if (this.lunge <= 0 && this.lungeCd <= 0 && this.directOK && dist > 2.2 && dist < 6.5 && this.atk < 0 && this.stagger <= 0) { this.lunge = 1.35; this.lungeCd = 5 + Math.random() * 4; this.crouch = 0.32; ctx.onLunge && ctx.onLunge(this); }
      if (this.crouch > 0) this.crouch -= dt;
    }

    // ---------------- navigation target
    let tx, tz;
    if (this.directOK || (dist < 1.5 && sameLevel)) { tx = P.x; tz = P.z; }
    else {
      this.wpT -= dt;
      if (this.wpT <= 0) {
        this.wpT = 0.25 + Math.random() * 0.15;
        ctx.flow.waypoint(this.pos.x, this.pos.z, _wp, ctx.level.multi ? ctx.level.floorAt(this.pos.x, this.pos.y, this.pos.z) : 0, Math.max(0, this.wallR - 0.4) * 2);
        this.waypoint.x = _wp.x; this.waypoint.z = _wp.z;
      }
      tx = this.waypoint.x; tz = this.waypoint.z;
    }

    // ---------------- speed
    let speed = this.speedBase * (1 + this.aggro * 0.18) * (ctx.speedBoost?.(this) || 1);
    if (this.enraged && d.rage) speed = d.rage * (d.boss ? 1 : 1) * (0.95 + 0.1 * Math.sin(this.noiseSeed));
    const W = ctx.level?.water, wade = W ? W.over(this.pos.x, this.pos.y, this.pos.z) : 0;
    if (wade > 0) { speed *= 1 - (this.crawls ? 0.12 : 0.24) * Math.min(1, wade / 0.5); W.walker(this, dt, Math.hypot(this.vel.x, this.vel.z)); }
    if (this.lunge > 0) speed = this.crouch > 0 ? 0.2 : d.lunge * (wade > 0 ? 0.7 : 1);
    if (this.stagger > 0) speed *= 0.15;
    if (this.stumble > 0) speed *= 0.4;
    if (this.type === 'walker') {
      this.pauseT -= dt;
      if (this.pauseT < -6 - Math.random() * 6 && dist > 8) this.pauseT = 0.6 + Math.random() * 0.8;
      if (this.pauseT > 0) speed *= 0.1;
    }

    if (this.legless) speed = Math.min(speed, this.legsOff > 1 ? 0.62 : 0.88) * (this.armsOff ? 0.55 : 1);
    if (this.fallT > 0) { this.fallT -= dt; speed = 0; }

    // ---------------- a ledge in the way (a station platform seen from its track): up and over it
    if (this.hitWall && ctx.level.map.climb && this.atk < 0 && this.stagger <= 0 && dist > 1.1 && this._ledge(tx, tz, ctx)) return;

    // ---------------- attack
    const reach = d.reach * this.scale;
    const dy = Math.abs(P.y - this.pos.y);
    if (this.atk >= 0) {
      const prev = this.atk;
      this.atk += dt / (d.atkTime / this.atkMul);
      if (prev < 0.5 && this.atk >= 0.5) {
        const facing = Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) < 1.1;
        if (dist < reach * 1.3 + 0.2 && dy < 1.9 && facing) {
          if (T === ctx.player) ctx.player.damage(d.dmg * this.dmgMul * this.weak, this.pos, d.mass > 3 ? 5 : 1.5);
          else T.hurt(d.dmg * this.dmgMul * this.weak, this.pos, this);
        }
        ctx.onAttackSwing && ctx.onAttackSwing(this, dist < reach * 1.3);
      }
      if (this.atk >= 1) { this.atk = -1; this.atkCd = 0.25 + Math.random() * 0.5; }
      speed *= d.gait === 'sprint' ? 0.5 : 0.25;
    } else if (dist < reach && dy < 1.9 && this.atkCd <= 0 && this.stagger <= 0 && this.fallT <= 0) {
      this.atk = 0;
      ctx.onAttackStart && ctx.onAttackStart(this);
    }

    // ---------------- steering
    let ddx = tx - this.pos.x, ddz = tz - this.pos.z;
    const dl = Math.hypot(ddx, ddz) || 1;
    ddx /= dl; ddz /= dl;
    const stopDist = reach * 0.75;
    if (dist < stopDist && (this.directOK || (dist < 1.2 && sameLevel))) speed *= clamp((dist - stopDist * 0.6) / (stopDist * 0.4), 0, 1);
    // separation
    let sx = 0, sz = 0;
    for (const o of ctx.neighbors(this)) {
      if (o === this || o.dead || !o.active) continue;
      if (Math.abs(o.pos.y - this.pos.y) > 1.6) continue;   // stacked maps: no shoving through a floor slab
      const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z;
      const rr = this.radius + o.radius + 0.15;
      const d2 = ox * ox + oz * oz;
      if (d2 < rr * rr && d2 > 1e-6) {
        const dd = Math.sqrt(d2), push = (rr - dd) / rr;
        const w = o.def.mass / (o.def.mass + d.mass);
        sx += (ox / dd) * push * 2.2 * w; sz += (oz / dd) * push * 2.2 * w;
      }
    }
    const desX = ddx * speed + sx * Math.max(1.2, speed), desZ = ddz * speed + sz * Math.max(1.2, speed);
    const acc = d.gait === 'sprint' || this.lunge > 0 ? 7 : d.mass > 3 ? 2.5 : 4.5;
    this.vel.x += (desX - this.vel.x) * Math.min(1, acc * dt);
    this.vel.z += (desZ - this.vel.z) * Math.min(1, acc * dt);
    this._integrate(dt, ctx);

    // facing
    const vlen = Math.hypot(this.vel.x, this.vel.z);
    // a riot unit keeps its shield turned to you while it can see you, but it turns slowly: flank it
    const brace = this.shieldUp && this.hasLOS && dist < 16;
    const faceYaw = (dist < 3.5 && this.hasLOS) || this.atk >= 0 || brace ? Math.atan2(dx, dz) : (vlen > 0.15 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw);
    this._face(faceYaw, dt, brace ? 1.6 : d.gait === 'sprint' ? 7 : d.mass > 3 ? 2.2 : 3.5);

    // stuck detection
    const fd = ctx.flow.distAt(this.pos.x, this.pos.z, ctx.level.multi ? ctx.level.floorAt(this.pos.x, this.pos.y, this.pos.z) : 0);
    if (fd < this.bestDist - 0.5) { this.bestDist = fd; this.stuckT = 0; } else this.stuckT += dt;
    if (this.stuckT > 4 && (dist > 3 || !sameLevel) && this.atk < 0) {
      this.stuckT = 0; this.bestDist = Infinity;
      ctx.unstick && ctx.unstick(this);
    }
    this._animate(dt, vlen, ctx);
  }

  /** the bed ambush: still as a corpse until the prey is close, a shot rings out or it is hurt; then it sits bolt upright, drops off the bed and lunges */
  _ambush(dt, ctx, dist, sameLevel) {
    const A = this.ambush, L = ctx.level, P = ctx.player;
    if (this.state === 'lie') {
      const near = sameLevel && dist < A.r && !P.dead && this.hasLOS, loud = ctx.noise > 0 && dist < 10 && sameLevel;
      if (loud && !(A.fuse > 0)) A.fuse = 0.15 + Math.random() * 0.9;
      if (A.fuse > 0 && (A.fuse -= dt) <= 0) A.go = true;
      if (near || this.aggro > 0 || A.go) {
        this.state = 'wake'; this.stateT = 0; A.x0 = this.pos.x; A.y0 = this.pos.y; A.z0 = this.pos.z; A.yaw0 = this.yaw;
        // get off on the side nearest the prey: left, right or over the foot end
        const s = Math.sin(this.yaw), c = Math.cos(this.yaw), f = L.multi ? L.floorAt(this.pos.x, this.pos.y, this.pos.z) : 0; let best = 1e9; A.x1 = this.pos.x; A.z1 = this.pos.z;
        for (const [side, along] of [[0.95, 0.1], [-0.95, 0.1], [1.0, 0.7], [-1.0, 0.7], [0, 1.6], [1.4, 0], [-1.4, 0]]) {
          const x = this.pos.x + c * side + s * along, z = this.pos.z - s * side + c * along, q = Math.hypot(P.pos.x - x, P.pos.z - z) + (Math.abs(side) > 1.2 ? 1.5 : 0);
          if (q < best && L.walkable(Math.floor(x), Math.floor(z), f)) { best = q; A.x1 = x; A.z1 = z; }
        }
        A.y1 = A.floorY ?? (L.multi ? L.floorH(A.x1, A.z1, f) : 0);
        ctx.onWake && ctx.onWake(this);
      }
      this._animate(dt, 0, ctx); return;
    }
    // 0-0.32 s: upright in one jerk. 0.32-0.75 s: off the bed
    const t = this.stateT, k = ease(clamp((t - 0.38) / 0.42, 0, 1));
    this.sit = 1 - (1 - clamp(t / 0.24, 0, 1)) ** 3; this.lie = 1 - k;
    this.pos.x = A.x0 + (A.x1 - A.x0) * k; this.pos.z = A.z0 + (A.z1 - A.z0) * k; this.pos.y = A.y0 + (A.y1 - A.y0) * k * k + 0.22 * Math.sin(k * Math.PI);
    if (k > 0) this.yaw = A.yaw0 + angDiff(A.yaw0, Math.atan2(ctx.player.pos.x - this.pos.x, ctx.player.pos.z - this.pos.z)) * k;
    if (k >= 1) { this.lie = 0; this.state = 'chase'; this.stateT = 0; this.lunge = 1.7; this.crouch = 0; this.atkCd = 0.1; this.lungeCd = 5 + Math.random() * 3; this.vel.set(0, 0, 0); this.ambush = null; L.collide(this.pos, this.radius, 1.6, 0.25); }
    this._animate(dt, 0, ctx);
  }

  /** pressed against a ledge on the way to (tx, tz): start climbing if it is low enough and there is room on top */
  _ledge(tx, tz, ctx) {
    const L = ctx.level, dx = tx - this.pos.x, dz = tz - this.pos.z;
    // square to the edge: along the axis that leads there
    const X = Math.abs(dx) > Math.abs(dz), ux = X ? Math.sign(dx) : 0, uz = X ? 0 : Math.sign(dz), go = this.radius + 0.5;
    const x = this.pos.x + ux * go, z = this.pos.z + uz * go, f = L.floorAt(this.pos.x, this.pos.y, this.pos.z);
    if (!L.walkable(Math.floor(x), Math.floor(z), f) || L.fits(x, z, f) === 0) return false;
    const y = L.floorH(x, z, f), rise = y - this.pos.y;
    if (rise < 0.4 || rise > L.map.climb) return false;
    if (this.target === ctx.player && ctx.flow.distAt(x, z, f) >= ctx.flow.distAt(this.pos.x, this.pos.z, f)) return false;   // shoved off the edge with an old waypoint: the way is not up here
    const g = this.legless ? 'crawl' : this.def.gait;
    this.climb = { x0: this.pos.x, y0: this.pos.y, z0: this.pos.z, x, y, z, yaw: Math.atan2(ux, uz), len: (g === 'sprint' ? 0.6 : g === 'crawl' ? 1.5 : g === 'heavy' ? 1.35 : 1.1) * (0.9 + Math.random() * 0.25) };
    if (rise > 1.35) { this.climb.tall = true; this.climb.hang = Math.max(0.25, rise - (g === 'crawl' ? 1.1 : 1.75)); this.climb.len *= 1.25 + rise * 0.3; }   // over its head: jump, hang, haul itself up
    this.state = 'climb'; this.stateT = 0; this.vel.set(0, 0, 0); this.lunge = 0;
    ctx.onClimb && ctx.onClimb(this);
    return true;
  }
  /** out in the basin, under the surface; it comes up a few metres off, paddles to the wall and hauls itself out */
  _swim(dt, ctx) {
    const S = this.swim, E = S.edge, sea = ctx.level.sea, r = this.radius + 0.5; S.d = Math.max(r, S.d - dt * (S.d > S.up ? 2.1 : 1.15) * (0.8 + 0.2 * Math.sin(this.stateT * 3.1)));
    const low = sea.y - 2.5 * this.scale, high = sea.y - 1.36 * this.scale, k = ease(clamp((S.up + 1.4 - S.d) / 1.8, 0, 1));
    this.pos.set(E.x + E.nx * S.d, low + (high - low) * k + Math.sin(ctx.time * 1.7 + this.noiseSeed) * 0.05 * k, E.z + E.nz * S.d);
    if (k > 0.55 && !S.out) { S.out = true; ctx.onSurface && ctx.onSurface(this); }
    if (S.out && (S.pad = (S.pad ?? 0.4) - dt) <= 0) { S.pad = 0.62; ctx.onPaddle && ctx.onPaddle(this); }
    this._face(Math.atan2(-E.nx, -E.nz), dt, 6); this.safeX = E.x; this.safeZ = E.z;
    if (S.d <= r && k >= 1 && !S.wait) {
      const rise = E.y - this.pos.y; this.climb = { x0: this.pos.x, y0: this.pos.y, z0: this.pos.z, x: E.x, y: E.y, z: E.z, yaw: Math.atan2(-E.nx, -E.nz), len: 2.5 + Math.random() * 0.5, tall: true, lip: 0.24, hang: Math.max(0.25, rise - 1.75) };   // lip: the curb along the quay
      this.swim = null; this.state = 'climb'; this.stateT = 0; this.wetT = 9; this.vel.set(0, 0, 0); ctx.onClimbOut && ctx.onClimbOut(this);
    }
    this._animate(dt, 0, ctx);
  }
  /** hands on the edge, chest over it, a knee up: rises first, then rolls forward onto the top */
  _climb(dt, ctx) {
    const C = this.climb, t = clamp(this.stateT / C.len, 0, 1), up = ease(clamp((t - 0.12) / 0.6, 0, 1)), on = ease(clamp((t - (C.tall ? 0.58 : 0.45)) / (C.tall ? 0.34 : 0.55), 0, 1));
    let y = C.y0 + (C.y - C.y0) * up;
    if (C.tall) { const j = clamp((t - 0.08) / 0.12, 0, 1), sag = Math.sin(clamp((t - 0.2) / 0.16, 0, 1) * Math.PI) * 0.1, haul = ease(clamp((t - 0.33) / 0.27, 0, 1)), last = ease(clamp((t - 0.6) / 0.28, 0, 1)), belt = C.y - C.y0 - 0.92;   // belt: the edge at its hips
      y = C.y0 + C.hang * (1 - (1 - j) * (1 - j)) - sag + Math.max(0, belt - C.hang) * haul + (C.y - C.y0 - Math.max(belt, C.hang)) * last + (C.lip || 0) * ease(clamp((t - 0.36) / 0.2, 0, 1)) * (1 - ease(clamp((t - 0.84) / 0.16, 0, 1))); }
    this.pos.set(C.x0 + (C.x - C.x0) * on, y, C.z0 + (C.z - C.z0) * on);
    this._face(C.yaw, dt, 12);
    if (t >= 1) { this.state = 'chase'; this.stateT = 0; this.climb = null; this.hitWall = false; this.stuckT = 0; this.wpT = 0; this.losT = 0; ctx.level.collide(this.pos, this.wallR, 1.6, 0.25); }
    this._animate(dt, 0, ctx);
  }

  _face(target, dt, rate) { this.yaw += angDiff(this.yaw, target) * Math.min(1, rate * dt); }

  /** never inside solid ground: collision pushes a body that starts in a wall out the wrong way, metre by metre, off the map */
  _keepIn(L) {
    const p = this.pos, f = L.floorAt(p.x, p.y, p.z), cx = Math.floor(p.x), cz = Math.floor(p.z);
    if (L.cell(cx, cz, f) !== SOLID) { this.safeX = p.x; this.safeZ = p.z; return; }   // (a position that is not a number reads as solid too)
    if (!isFinite(this.safeX)) {
      const sx = isFinite(p.x) ? cx : 0, sz = isFinite(p.z) ? cz : 0;
      let best = Infinity;
      for (let r = 1; r < 40 && best === Infinity; r++) for (let z = sz - r; z <= sz + r; z++) for (let x = sx - r; x <= sx + r; x++) {
        if (Math.max(Math.abs(x - sx), Math.abs(z - sz)) !== r || !L.walkable(x, z, f)) continue;
        const d = (x + 0.5 - p.x) ** 2 + (z + 0.5 - p.z) ** 2; if (d < best || best === Infinity) { best = isFinite(d) ? d : 0; this.safeX = x + 0.5; this.safeZ = z + 0.5; }
      }
      if (best === Infinity) return;
    }
    p.x = this.safeX; p.z = this.safeZ; this.vel.set(0, 0, 0);
  }

  _integrate(dt, ctx) {
    const ox = this.pos.x, oz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.hitWall = ctx.level.collide(this.pos, this.wallR, 1.6, 0.25);
    if (this.radius > 0.6) this.squeeze = this.hitWall ? Math.max(0.33, Math.min(this.squeeze, 1) - dt * 1.1) : Math.min(1, this.squeeze + dt * 0.25);
    if (this.hitWall) { this.vel.x = (this.pos.x - ox) / Math.max(dt, 1e-4); this.vel.z = (this.pos.z - oz) / Math.max(dt, 1e-4); }
    this._keepIn(ctx.level);
    // walkable ground props (kerbs, sidewalks, steps): follow their top, eased so a kerb is a step not a pop
    if (ctx.level.hasGround) {
      const g = ctx.level.groundAt(this.pos.x, this.pos.z, this.radius, this.pos.y + 0.001, 0.32);
      if (ctx.level.relief && (this.fallV > 0 || this.pos.y - g > 0.5) && !this.dead) {   // stepped off a container: a real fall, and it costs the landing a moment
        this.fallV = (this.fallV || 0) + 17 * dt; this.pos.y -= this.fallV * dt;
        if (this.pos.y <= g) { if (this.fallV > 5) { this.stagger = Math.max(this.stagger, 0.12 + this.fallV * 0.035); this.springs.hvx += this.fallV * 0.6; ctx.onFall && ctx.onFall(this); } this.pos.y = g; this.fallV = 0; }
      } else this.pos.y += (g - this.pos.y) * Math.min(1, dt * (g > this.pos.y ? 16 : 11));
    }
  }

  // ================================================================== damage
  /** apply damage; returns { killed, zone } */
  damage(amount, zone, hitPoint, dir, opts = {}) {
    if (this.dead) return { killed: false };
    this.hp -= amount;
    this.aggro = 1;
    this.lastHitDir.copy(dir);
    // hit reaction springs (local frame)
    const lx = dir.x * Math.cos(this.yaw) - dir.z * Math.sin(this.yaw);
    const lz = dir.x * Math.sin(this.yaw) + dir.z * Math.cos(this.yaw);
    const k = clamp(amount / (25 * this.def.mass), 0.15, 2.2);
    if (zone === 'head') { this.springs.hvx += -lz * 17 * k; this.springs.hvz += lx * 17 * k; }
    this.springs.svx += -lz * (zone === 'torso' ? 9 : 6) * k; this.springs.svz += lx * 8 * k;
    if (amount > 45 * this.def.mass || (opts.stagger && this.def.mass < 3)) this.stagger = Math.max(this.stagger, 0.35 + Math.min(0.5, amount / 200));
    if (zone === 'legs' && this.def.mass < 3 && Math.random() < 0.35) this.stumble = 0.7;
    // knockback
    this.vel.x += dir.x * amount * 0.02 / this.def.mass; this.vel.z += dir.z * amount * 0.02 / this.def.mass;
    // wound decal in rest space
    if (hitPoint && opts.bone) this._addWound(hitPoint, opts.bone, zone === 'head' ? 0.025 : 0.035, dir);
    if (this.hp <= 0) { this._die(zone, dir, opts); return { killed: true, zone }; }
    return { killed: false, zone };
  }

  /** a hit on the riot shield: chips it, cracks it, and at zero it shatters and drops */
  shieldHit(amount, dir, opts = {}) {
    if (!this.shieldUp) return false;
    this.shieldHp -= amount;
    this.aggro = 1;
    const lx = dir.x * Math.cos(this.yaw) - dir.z * Math.sin(this.yaw), lz = dir.x * Math.sin(this.yaw) + dir.z * Math.cos(this.yaw);
    const k = clamp(amount / 60, 0.1, 1.2);
    this.springs.svx += -lz * 1.4 * k; this.springs.svz += lx * 1.1 * k;   // braced behind the shield: a small flinch
    this.shieldKick = Math.min(1, (this.shieldKick || 0) + k * 0.6);
    if (opts.stagger) this.stagger = Math.max(this.stagger, 0.25);
    this.vel.x += dir.x * amount * 0.008; this.vel.z += dir.z * amount * 0.008;
    this.kit.setDamage(Math.max(0, this.shieldHp) / this.shieldMax);
    if (this.shieldHp <= 0) { this.dropShield(dir, true); return true; }
    return false;
  }

  /** lose the shield (shattered, or on death): it falls away; a living riot gets angry and faster */
  dropShield(dir, broken) {
    if (!this.shieldUp) return;
    this.shieldUp = false;
    const sc = this.mesh.parent; if (!sc) return;
    const v = new THREE.Vector3(dir.x * 1.6 + Math.sin(this.yaw) * 0.6, 1.2, dir.z * 1.6 + Math.cos(this.yaw) * 0.6);
    this.kit.drop(this.kit.shield, sc, v, new THREE.Vector3(2 + Math.random() * 2, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4));
    if (broken) { this.stagger = Math.max(this.stagger, 0.6); this.speedBase *= 1.3; this.aggro = 1; this.shieldBroke = true; }
  }

  _addWound(hitPoint, boneName, r, dir = null) {
    const bone = this.b[boneName];
    if (!bone) return;
    bone.updateWorldMatrix(true, false);
    bone.getWorldPosition(_v);
    bone.getWorldQuaternion(_q).invert();
    _v2.copy(hitPoint).sub(_v).applyQuaternion(_q).divideScalar(this.scale);
    const rest = bone.userData.rest;
    const u = this.material.userData.local;
    const i = this.hitN % MAX_HITS;
    _v2.add(rest);
    // a sculpted body is leaner than its hit shapes: slide the wound along the shot onto the real surface
    if (dir && this.assets.sculpted) {
      _v.copy(dir).applyQuaternion(_q).normalize();
      const P = this.mesh.geometry === this.assets.lods[0] ? this.assets.lods[1].attributes.position.array : this.mesh.geometry.attributes.position.array;
      let best = 1e9, move = 0;
      for (let k = 0; k < P.length; k += 3) {
        const x = P[k] - _v2.x, y = P[k + 1] - _v2.y, z = P[k + 2] - _v2.z, a = x * _v.x + y * _v.y + z * _v.z;
        if (a < -0.03 || a > 0.16) continue;
        const d = (x * x + y * y + z * z - a * a) + 0.12 * a * a;
        if (d < best) { best = d; move = a; }
      }
      if (best < 0.003) _v2.addScaledVector(_v, move);
    }
    u.zHits.value[i].set(_v2.x, _v2.y, _v2.z, r);
    this.hitN++;
    u.zHitN.value = Math.min(this.hitN, MAX_HITS);
  }

  /** how much of its bite is left */
  get weak() { return this.armsOff > 1 ? 0.5 : this.armsOff ? 0.75 : 1; }

  /** how much a limb takes before it comes off (part: 'farmL', 'shinR', ...); Infinity: never */
  limbHp(part) {
    if (this.def.boss || this.survivor) return Infinity;
    const leg = /shin|thigh/.test(part); if (leg && this.assets.variant.legsMissing) return Infinity;
    const f = this.type === 'brute' ? (leg ? 0.8 : 0.55) : this.type === 'riot' ? 0.75 : leg ? 0.6 : 0.42;
    return this.maxHp * f * (/uarm|thigh/.test(part) ? 1.5 : 1);
  }

  /**
   * take a part off. Returns the lost bone's world matrix as it was (to throw the limb from), or null when it is gone
   * already or cannot go now. A living zombie that loses a leg goes down and drags itself on.
   */
  sever(part) {
    const P = PARTS[part]; if (!P || this.def.boss || this.survivor || P.lost.some((b) => this.off[b])) return null;
    const leg = /shin|thigh/.test(part), arm = /arm/.test(part);
    if (leg && this.assets.variant.legsMissing) return null;
    if (!this.dead && (part === 'head' || this.lie > 0 || ['lie', 'wake', 'rise', 'swim', 'climb'].includes(this.state))) return null;
    const bone = this.b[P.lost[0]]; bone.updateWorldMatrix(true, false); const M = bone.matrixWorld.clone(), off = this.material.userData.local.zOff;
    for (const b of P.lost) { this.off[b] = true; if (off) off.value[BONE_INDEX[b]] = 1; }
    if (!this.dead && leg && !this.legless) {
      this.fallFrom = { q: this.bones.map((b) => b.quaternion.clone()), p: this.b.hips.position.clone() };
      this.fallT = FALL; this.legless = true; this.atk = -1; this.lunge = this.crouch = 0; this.screaming = 0; if (this.state === 'scream') this.state = 'chase';
      if (this.type !== 'brute') this.bleed = 15 + Math.random() * 8;   // it does not last long like this
      if (this.kit) this.dropShield(this.lastHitDir, false);
    }
    bone.scale.setScalar(0.001);
    if (leg) this.legsOff++; if (arm) this.armsOff++;
    if (arm && this.kit && !this.dead) { if (part.endsWith('L')) this.dropShield(this.lastHitDir, false); else if (this.kit.baton.parent === this.b.handR && this.mesh.parent) this.kit.drop(this.kit.baton, this.mesh.parent, new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(5, 2, 3)); }
    if (!this.dead) this.stagger = Math.max(this.stagger, 0.5);
    this.deadArm = this.deadArm && this.off['farm' + this.deadArm] ? null : this.deadArm;
    if (this.assets.sculpted) addStub(this, part);
    return M;
  }

  _die(zone, dir, opts) {
    this.dead = true; this.alive = false;
    this.hp = 0;
    this.deathT = 0;
    const lz = dir.x * Math.sin(this.yaw) + dir.z * Math.cos(this.yaw);
    const r = Math.random();
    this.deathStyle = this.type === 'crawler' ? 'flat' : opts.explosive ? 'blast' : zone === 'legs' ? 'crumple' : lz < -0.2 ? (r < 0.75 ? 'back' : 'crumple') : (r < 0.7 ? 'forward' : 'crumple');
    if (this.def.mass > 3 && this.deathStyle !== 'blast') this.deathStyle = r < 0.5 ? 'kneel' : 'back';
    this.deathSide = Math.random() < 0.5 ? -1 : 1;
    this.deathArms = [Math.random(), Math.random(), Math.random(), Math.random()];
    this.vel.x += dir.x * (opts.explosive ? 5 : 1.2); this.vel.z += dir.z * (opts.explosive ? 5 : 1.2);
    this.atk = -1; this.screaming = 0; this.charging = 0;
    if (this.kit) {
      this.dropShield(dir, false);
      if (this.kit.baton.parent && this.mesh.parent) this.kit.drop(this.kit.baton, this.mesh.parent, new THREE.Vector3(dir.x, 1.5, dir.z), new THREE.Vector3(6, 2, 3));
    }
    this.material.userData.local.zBlood.value = Math.min(1, this.material.userData.local.zBlood.value + 0.3);
    // physical death: the body falls from the pose it died in
    if (!opts.noRagdoll) this.rag = new Ragdoll(this, { dir, zone, explosive: opts.explosive, strength: opts.force ?? 1 });
  }

  _updateDeath(dt, ctx) {
    this.deathT += dt;
    if (this.rag) {
      const R = this.rag;
      if (R.presettle) { R.presettle = false; for (let i = 0; i < 700 && !R.asleep; i++) R.step(1 / 90, ctx.level); R.apply(); }
      else if (R.step(dt, ctx.level)) R.apply();
      if (this.deathT > 1.6) this.corpseT += dt;
      this.mesh.position.y = this.pos.y - (this.corpseT > 18 ? (this.corpseT - 18) * 0.12 : 0);
      return;
    }
    this.vel.multiplyScalar(Math.max(0, 1 - dt * 4));
    this._integrate(dt, ctx);
    if (this.deathT > 1.6) this.corpseT += dt;
    this._animate(dt, 0, ctx);
  }

  // ================================================================== animation
  _animate(dt, speed, ctx) {
    const d = this.def, B = this.b, sp = this.springs;
    const T = ctx.time;
    // springs
    const kS = 60, cS = 9;
    sp.svx += (-kS * sp.sx - cS * sp.svx) * dt; sp.sx += sp.svx * dt;
    sp.svz += (-kS * sp.sz - cS * sp.svz) * dt; sp.sz += sp.svz * dt;
    sp.hvx += (-80 * sp.hx - 10 * sp.hvx) * dt; sp.hx += sp.hvx * dt;
    sp.hvz += (-80 * sp.hz - 10 * sp.hvz) * dt; sp.hz += sp.hvz * dt;
    if (this.shieldUp) { sp.sx = clamp(sp.sx, -0.35, 0.35); sp.sz = clamp(sp.sz, -0.35, 0.35); }   // a braced stance never folds back off its shield
    // distance-driven gait phase -> no foot sliding
    const stride = (this.legless ? 0.9 : d.stride * (this.enraged && d.rage ? 1.6 : 1)) * this.scale;
    this.phase = (this.phase + (speed * dt) / stride) % 1;
    const ph = this.phase * TAU;
    const s = Math.sin(ph), c = Math.cos(ph), s2 = Math.cos(ph * 2);
    const mv = clamp(speed / Math.max(0.5, this.speedBase * 0.8), 0, 1.2);
    // twitch noise
    this.twitchT -= dt;
    if (this.twitchT <= 0) { this.twitchT = 0.4 + Math.random() * 2.5; this.twitch = (Math.random() - 0.5) * 0.6; }
    const tw = this.twitch * Math.exp(-Math.max(0, this.twitchT - 0.2) * 0);
    const n1 = Math.sin(T * 1.3 + this.noiseSeed) * 0.5 + Math.sin(T * 2.7 + this.noiseSeed * 2) * 0.3;

    // reset (arms modelled in A-pose: rotate them down to hang)
    for (const b of this.bones) b.rotation.set(0, 0, 0);
    const a0 = this.armA ?? (this.armA = armAngle(this.assets.variant));
    B.uarmL.rotation.z = -a0 * 0.92; B.uarmR.rotation.z = a0 * 0.92;
    const hips = B.hips;
    hips.position.copy(hips.userData.restLocal);
    let rootY = 0;

    let gait = d.gait;
    if ((this.enraged && d.rage) || this.lunge > 0) gait = 'run';
    if (this.legless) gait = 'crawl';
    const A = (n, x, y, z) => { const r = B[n].rotation; r.x += x; r.y += y; r.z += z; };

    if (gait === 'crawl') {
      hips.position.y = 0.3; hips.position.z = -0.35;
      A('hips', 1.42, 0, 0.08 * s);
      A('spine', -0.12, 0.1 * s, 0); A('chest', -0.15, 0.12 * s, 0);
      A('neck', -0.5, 0, 0); A('head', -0.75 + sp.hx, 0.2 * n1, this.headTilt * 0.4 + sp.hz);
      for (const [L, sg] of [['L', 1], ['R', -1]]) {
        const p = sg > 0 ? s : -s, cc = sg > 0 ? c : -c;
        A('uarm' + L, -2.35 + 0.55 * p, 0, sg * (0.25 + 0.1 * cc));
        A('farm' + L, -0.5 - 0.5 * Math.max(0, cc), 0, 0);
        A('hand' + L, 0.7, 0, 0);
        A('thigh' + L, 0.15 + 0.12 * p, 0, sg * 0.15);
        A('shin' + L, 0.4, 0, 0);
        if (this.legless && !this.off['shin' + L] && !this.off['thigh' + L]) { A('thigh' + L, -0.55 * Math.max(0, p) * mv, 0, sg * 0.35 * Math.max(0, p) * mv); A('shin' + L, 0.8 * Math.max(0, p) * mv, 0, 0); }   // the leg it still has pushes
      }
      A('jaw', 0.25 + 0.1 * Math.sin(T * 9 + this.noiseSeed), 0, 0);
    } else {
      // ---------------- upright gaits
      let thA, knA, lean, bob, armSw, roll;
      if (gait === 'sprint' || gait === 'run') { thA = 0.85; knA = 1.35; lean = 0.42; bob = 0.055; armSw = 0.85; roll = 0.05; }
      else if (gait === 'heavy') { thA = 0.42; knA = 0.55; lean = 0.32; bob = 0.035; armSw = 0.3; roll = 0.09; }
      else { thA = 0.42; knA = 0.6; lean = 0.24; bob = 0.025; armSw = 0.25; roll = 0.07; }
      thA *= mv; knA *= Math.min(1, mv + 0.15); bob *= mv;
      const limpL = this.limpSide > 0 ? this.limp : 1, limpR = this.limpSide < 0 ? this.limp : 1;
      hips.position.y -= bob * (1 - s2) * 0.5 + (gait === 'heavy' ? 0.04 : 0.015);
      A('hips', 0.04, 0.12 * s * mv, roll * s * mv);
      A('spine', lean * 0.5 + 0.03 * s2 * mv + sp.sx * 0.6, -0.06 * s * mv, -roll * 0.6 * s * mv + sp.sz * 0.6);
      A('chest', lean * 0.5 + sp.sx * 0.4, -0.14 * s * mv, sp.sz * 0.4);
      A('neck', -lean * 0.4, 0, 0);
      A('head', -lean * 0.35 + sp.hx + tw * 0.4 + 0.05 * n1, 0.25 * n1 + tw, this.headTilt + sp.hz + 0.1 * n1);
      // legs
      A('thighL', -thA * s * limpL - 0.05, 0, 0.03);
      A('thighR', thA * s * limpR - 0.05, 0, -0.03);
      A('shinL', 0.12 + knA * Math.max(0, c) * limpL, 0, 0);
      A('shinR', 0.12 + knA * Math.max(0, -c) * limpR, 0, 0);
      A('footL', -(B.thighL.rotation.x + B.shinL.rotation.x) * 0.7 + (this.limpSide > 0 ? 0.25 : 0), 0, 0);
      A('footR', -(B.thighR.rotation.x + B.shinR.rotation.x) * 0.7 + (this.limpSide < 0 ? 0.25 : 0), 0, 0);
      // arms
      const reachD = this.target && this.target !== ctx.player ? Math.hypot(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z) : this.distToPlayer ?? 99;
      const reach = (gait === 'walk' || gait === 'heavy') ? clamp((6 - reachD) / 4, 0, 1) * (this.type === 'screamer' ? 0.4 : 1) : 0;
      for (const [L, sg] of [['L', 1], ['R', -1]]) {
        const sw = (sg > 0 ? s : -s) * armSw * mv;
        const dead = this.deadArm === L;
        if (gait === 'sprint' || gait === 'run') {
          A('uarm' + L, -0.35 - sw * 1.1, 0, sg * 0.35);
          A('farm' + L, -1.1 - 0.3 * Math.max(0, sw), 0, 0);
          A('hand' + L, 0.3, 0, 0);
        } else if (dead) {
          A('uarm' + L, 0.05 + sw * 0.3, 0, sg * 0.08);
          A('farm' + L, -0.1, 0, 0);
        } else {
          const style = this.armStyle;
          const r = style < 0.5 ? reach : reach * (sg > 0 ? 1 : 0.35);
          const lift = -1.25 * r - 0.15 * (1 - r) + sw * (1 - r);
          A('uarm' + L, lift + 0.08 * Math.sin(T * 2 + this.noiseSeed + sg), 0, sg * (0.12 + 0.15 * r));
          A('farm' + L, -0.25 - 0.35 * r + 0.1 * Math.sin(T * 3 + sg), 0, 0);
          A('hand' + L, 0.15 + 0.1 * r, 0, 0);
        }
      }
      if (this.kit && !this.dead) this._riotArms(A, B, a0, s, mv, reach, T);
      A('jaw', 0.12 + 0.12 * Math.max(0, Math.sin(T * 1.7 + this.noiseSeed)) + (reach > 0.5 ? 0.15 : 0), 0, 0);
      // stumble overlay
      if (this.stumble > 0) {
        const k = Math.sin((this.stumble / 0.7) * Math.PI);
        A('spine', 0.5 * k, 0, 0.2 * k * this.limpSide); A('uarmL', -0.8 * k, 0, 0.5 * k); A('uarmR', -0.8 * k, 0, -0.5 * k);
        A('thighL', -0.4 * k, 0, 0); A('shinL', 0.6 * k, 0, 0);
        hips.position.y -= 0.08 * k;
      }
      if (this.stagger > 0) { const k = Math.min(1, this.stagger * 3); A('spine', -0.25 * k, 0, 0); A('head', -0.25 * k, 0, 0); }
      // scream pose
      if (this.screaming > 0 || this.state === 'scream') {
        const p = clamp(1 - this.screaming / 2.2, 0, 1), k = Math.sin(p * Math.PI) ** 0.5;
        A('spine', -0.35 * k, 0, 0); A('chest', -0.3 * k, 0, 0);
        A('neck', -0.35 * k, 0, 0); A('head', -0.4 * k + 0.08 * Math.sin(T * 40) * k, 0.06 * Math.sin(T * 31) * k, 0);
        A('jaw', 0.75 * k, 0, 0);
        for (const [L, sg] of [['L', 1], ['R', -1]]) { A('uarm' + L, 0.5 * k, 0, sg * 1.1 * k); A('farm' + L, -0.6 * k, 0, 0); A('hand' + L, -0.6 * k, 0, 0); }
      }
      // boss charge pose
      if (this.charging > 0) { A('spine', 0.4, 0, 0); A('chest', 0.25, 0, 0); A('head', -0.3, 0, 0); A('uarmL', 0.6, 0, 0.5); A('uarmR', 0.6, 0, -0.5); }
    }

    // ---------------- attack overlay
    if (this.atk >= 0 && !this.dead) this._attackPose(this.atk, A, gait);

    // ---------------- rise from vent / floor
    if (this.state === 'rise') {
      const p = ease(clamp(this.stateT / this.riseDur, 0, 1));
      if (gait !== 'crawl') {
        hips.position.y = hips.userData.restLocal.y * (0.35 + 0.65 * p);
        A('thighL', -1.5 * (1 - p), 0, 0.2 * (1 - p)); A('thighR', -1.4 * (1 - p), 0, -0.2 * (1 - p));
        A('shinL', 2.2 * (1 - p), 0, 0); A('shinR', 2.1 * (1 - p), 0, 0);
        A('footL', -0.6 * (1 - p), 0, 0); A('footR', -0.6 * (1 - p), 0, 0);
        A('spine', 0.6 * (1 - p), 0, 0); A('head', 0.5 * (1 - p), 0, 0);
        A('uarmL', -0.6 * (1 - p), 0, 0); A('uarmR', -0.6 * (1 - p), 0, 0);
      }
    }

    // ---------------- over a ledge: arms reach for the edge and push down, one knee comes up, then the other
    if (this.state === 'climb' && this.climb?.tall && !this.dead) {
      const t = clamp(this.stateT / this.climb.len, 0, 1), s = (a, b) => ease(clamp((t - a) / (b - a), 0, 1));
      // both arms up at the edge, the body hanging and kicking; the elbows fold as it hauls, then push down past the hips
      const reach = s(0, 0.16) * (1 - s(0.86, 1)), haul = s(0.33, 0.6), over = s(0.54, 0.70) * (1 - s(0.84, 1)), knee = s(0.6, 0.72) * (1 - s(0.8, 0.96)), dip = s(0, 0.06) * (1 - s(0.08, 0.16)), kick = Math.sin(t * 34) * reach * (1 - s(0.55, 0.65));
      hips.position.y -= 0.2 * dip; A('thighL', -0.8 * dip, 0, 0); A('thighR', -0.8 * dip, 0, 0); A('shinL', 1.3 * dip, 0, 0); A('shinR', 1.3 * dip, 0, 0);
      for (const [L, sg] of [['L', 1], ['R', -1]]) { A('uarm' + L, (-2.75 + 2.5 * haul) * reach, 0, sg * 0.12 * reach); A('farm' + L, -1.5 * Math.sin(haul * Math.PI) * reach - 0.15 * reach, 0, 0); A('hand' + L, 0.7 * reach, 0, 0); }
      A('hips', 0.34 * over, 0, 0); A('spine', 0.40 * over - 0.1 * reach * (1 - haul), 0, kick * 0.05); A('chest', 0.18 * over, 0, 0); A('head', -0.5 * reach * (1 - over) - 0.35 * over, 0, 0);
      A('thighL', -0.35 * reach * haul - 0.45 * kick - 0.2 * over - 1.5 * knee, 0, 0.35 * knee); A('shinL', 0.5 * reach + 0.5 * Math.abs(kick) + 1.5 * knee, 0, 0); A('thighR', 0.4 * kick - 0.3 * over - 0.3 * knee, 0, 0); A('shinR', 0.4 * reach + 0.4 * Math.abs(kick) + 0.5 * over, 0, 0);
      A('jaw', 0.35 * haul, 0, 0);
    } else if (this.state === 'climb' && this.climb && !this.dead) {
      const t = clamp(this.stateT / this.climb.len, 0, 1), bell = (a, b, c) => ease(clamp((t - a) / (b - a), 0, 1)) * (1 - ease(clamp((t - b) / (c - b), 0, 1)));
      const grab = bell(0, 0.22, 0.95), fold = bell(0.1, 0.55, 1), kl = bell(0.25, 0.55, 0.85), kr = bell(0.45, 0.72, 1);
      if (gait === 'crawl') { A('hips', -0.75 * bell(0, 0.35, 0.9), 0, 0); }
      else {
        A('spine', 0.55 * fold, 0, 0); A('chest', 0.35 * fold, 0, 0); A('neck', -0.4 * fold, 0, 0); A('head', -0.35 * fold, 0, 0);
        for (const [L, sg] of [['L', 1], ['R', -1]]) { A('uarm' + L, (-1.75 + 1.35 * ease(clamp((t - 0.3) / 0.5, 0, 1))) * grab, 0, sg * 0.18 * grab); A('farm' + L, -0.45 * grab, 0, 0); A('hand' + L, 0.8 * grab, 0, 0); }
        A('thighL', -1.55 * kl, 0, 0.25 * kl); A('shinL', 1.7 * kl, 0, 0); A('thighR', -1.45 * kr, 0, -0.25 * kr); A('shinR', 1.6 * kr, 0, 0);
        hips.position.y -= 0.22 * fold;
      }
      A('jaw', 0.3 * fold, 0, 0);
    }

    // ---------------- treading water: chest forward, one arm after the other over the surface, the head thrown back
    if (this.state === 'swim' && !this.dead) {
      const a = T * 5.1 + this.noiseSeed;
      A('hips', 0.30, 0, Math.sin(a) * 0.05); A('chest', 0.16, Math.sin(a) * 0.16, 0); A('neck', -0.22, 0, 0); A('head', -0.24, 0, Math.sin(a * 0.5) * 0.10); A('jaw', 0.28, 0, 0);
      for (const [L, sg] of [['L', 1], ['R', -1]]) { const s = Math.sin(a) * sg; A('uarm' + L, -1.65 - 0.75 * s, 0, sg * (0.25 + 0.15 * s)); A('farm' + L, -0.45 - 0.35 * s, 0, 0); A('hand' + L, 0.35, 0, 0); A('thigh' + L, 0.35 * s, 0, 0); A('shin' + L, 0.5 - 0.3 * s, 0, 0); }
    }

    // ---------------- winding up for a lunge
    if (this.lunge > 0 && this.crouch > 0) { const k = Math.sin((this.crouch / 0.32) * Math.PI); hips.position.y -= 0.16 * k; A('spine', 0.35 * k, 0, 0); A('thighL', -0.7 * k, 0, 0); A('thighR', -0.6 * k, 0, 0); A('shinL', 1.1 * k, 0, 0); A('shinR', 1.0 * k, 0, 0); A('uarmL', 0.7 * k, 0, 0.3 * k); A('uarmR', 0.7 * k, 0, -0.3 * k); }
    // ---------------- on its back on a bed; sit = 1 is bolt upright
    if (this.lie > 0 && !this.dead) {
      const w = this.lie, u = this.sit, bk = this.ambush?.back ?? 0.1, br = Math.sin(T * 1.1 + this.noiseSeed) * 0.012 * (1 - u), shake = u * w * Math.sin(T * 47) * 0.05;
      const to = (n, x, y, z) => { const r = B[n].rotation; r.x += (x - r.x) * w; r.y += (y - r.y) * w; r.z += (z - r.z) * w; };
      hips.position.y += (0.115 - hips.position.y) * w; hips.position.z += (-0.04 - hips.position.z) * w;
      to('hips', -1.5, 0, 0); to('spine', bk * 0.6 + 0.62 * u, 0, 0); to('chest', bk * 0.4 + br + 0.66 * u, 0, shake); to('neck', 0.05 + 0.1 * u, 0, 0); to('head', 0.1 * (1 - u) + shake, (1 - u) * this.headTilt * 0.9, shake);
      to('thighL', -0.03, 0, 0.05); to('thighR', -0.05, 0, -0.05); to('shinL', 0.05, 0, 0); to('shinR', 0.08, 0, 0); to('footL', 0.35, 0, 0.1); to('footR', 0.35, 0, -0.1);
      to('uarmL', -0.05 - 1.1 * u, 0, -a0 * 0.85); to('uarmR', -0.05 - 0.9 * u, 0, a0 * 0.85); to('farmL', -0.12 - 0.3 * u, 0, 0); to('farmR', -0.25 - 0.4 * u, 0, 0); to('handL', 0.1, 0, 0); to('handR', 0.1, 0, 0); to('jaw', 0.9 * u, 0, 0);
    }

    // ---------------- a leg shot away: from the step it was in, down onto its hands
    if (this.fallT > 0 && this.fallFrom && !this.dead) {
      const k = ease(clamp(1 - this.fallT / FALL, 0, 1)), F = this.fallFrom;
      for (let i = 0; i < this.bones.length; i++) this.bones[i].quaternion.slerpQuaternions(F.q[i], _q.copy(this.bones[i].quaternion), k);
      hips.position.lerpVectors(F.p, _v.copy(hips.position), k * k);
    }

    // ---------------- death
    if (this.dead) this._deathPose(A, hips);
    if (this.assets.variant.jaw) B.jaw.rotation.x *= this.assets.variant.jaw;   // sculpted with the jaw already hanging

    this.mesh.position.set(this.pos.x, this.pos.y + rootY - (this.corpseT > 18 ? (this.corpseT - 18) * 0.12 : 0), this.pos.z);
    this.mesh.rotation.set(0, this.yaw, 0);
  }

  /** riot: shield arm up and braced in front of the chest, baton low in the right fist */
  _riotArms(A, B, a0, s, mv, reach, T) {
    const sh = this.kit.shield;
    if (this.shieldUp) {
      B.uarmL.rotation.set(0, 0, -a0 * 0.92); B.farmL.rotation.set(0, 0, 0); B.handL.rotation.set(0, 0, 0);
      A('uarmL', -0.38 + 0.04 * s * mv, 0.0, -0.28); A('farmL', -1.05, 0, 0); A('handL', 0.1, 0, 0);
      // keep the panel upright against the lean, with a little sway and a kick when it takes hits
      const kick = this.shieldKick || 0;
      this.shieldKick = Math.max(0, kick - 0.12);
      sh.rotation.set(-(B.hips.rotation.x + B.spine.rotation.x + B.chest.rotation.x) - kick * 0.1, 0.06 * s * mv + 0.04 * Math.sin(T * 1.3 + this.noiseSeed), 0.03 * s * mv);
      sh.position.z = (sh.userData.z0 ??= sh.position.z) - kick * 0.03;
    }
    // baton: carried low, raised as it closes in
    B.uarmR.rotation.set(0, 0, a0 * 0.92); B.farmR.rotation.set(0, 0, 0); B.handR.rotation.set(0, 0, 0);
    const r = reach;
    A('uarmR', -0.25 * r - 0.08 + (-s) * 0.22 * mv * (1 - r), 0, 0.04 + 0.08 * r);
    A('farmR', -0.55 - 0.7 * r, 0, 0); A('handR', -0.2 + 0.3 * r, 0, 0);
  }

  _attackPose(p, A, gait) {
    const t = gait === 'crawl' ? 'crawler' : this.type;
    if (t === 'riot') {
      // overhead baton strike, with a shove of the shield on the hit
      const up = ease(clamp(p / 0.45, 0, 1)) * (1 - clamp((p - 0.4) / 0.2, 0, 1));
      const strike = clamp((p - 0.4) / 0.2, 0, 1), rec = clamp((p - 0.6) / 0.4, 0, 1);
      A('uarmR', -2.4 * up - 1.0 * strike * (1 - rec), 0, -0.3 * up);
      A('farmR', -0.9 * up - 0.2 * strike * (1 - rec), 0, 0);
      A('chest', 0, 0.35 * up - 0.45 * strike * (1 - rec), 0); A('spine', 0.25 * strike * (1 - rec), 0, 0);
      if (this.shieldUp) this.kit.shield.position.z = (this.kit.shield.userData.z0 ?? 0) + 0.12 * strike * (1 - rec);
      A('jaw', 0.5 * up, 0, 0);
      return;
    }
    const wind = clamp(p / 0.45, 0, 1), strike = clamp((p - 0.4) / 0.2, 0, 1), rec = clamp((p - 0.6) / 0.4, 0, 1);
    const w = ease(wind) * (1 - ease(rec));
    if (t === 'crawler') {
      A('chest', -0.5 * w + 0.4 * strike * (1 - rec), 0, 0); A('head', -0.4 * w, 0, 0); A('jaw', 0.6 * w, 0, 0);
      A('uarmL', -0.4 * w, 0, 0); A('uarmR', -0.4 * w, 0, 0);
      return;
    }
    if (t === 'runner') {
      const side = (this.id % 2) ? 'L' : 'R', sg = side === 'L' ? 1 : -1;
      A('uarm' + side, -2.3 * ease(wind) * (1 - strike) + (-0.7) * strike * (1 - rec), 0, sg * (0.7 * (1 - strike)));
      A('farm' + side, -1.0 * (1 - strike) - 0.2, 0, 0);
      A('chest', 0.0, -sg * 0.5 * w + sg * 0.6 * strike * (1 - rec), 0); A('spine', 0.2 * strike * (1 - rec), 0, 0);
      A('jaw', 0.4 * w, 0, 0);
      return;
    }
    if (t === 'brute' || t === 'boss') {
      const up = ease(wind) * (1 - strike);
      for (const [L, sg] of [['L', 1], ['R', -1]]) {
        A('uarm' + L, -2.7 * up - 0.9 * strike * (1 - rec), 0, sg * 0.25 * up);
        A('farm' + L, -0.9 * up - 0.2, 0, 0);
      }
      A('spine', -0.3 * up + 0.55 * strike * (1 - rec), 0, 0); A('chest', -0.2 * up + 0.3 * strike * (1 - rec), 0, 0);
      A('head', 0.2 * up, 0, 0); A('jaw', 0.5 * w, 0, 0);
      return;
    }
    // walker / screamer: two-armed grab + lunge bite
    for (const [L, sg] of [['L', 1], ['R', -1]]) {
      A('uarm' + L, -1.9 * ease(wind) * (1 - strike) - 1.1 * strike * (1 - rec), 0, sg * 0.25 * w);
      A('farm' + L, -0.6 * w, 0, 0);
      A('hand' + L, 0.5 * strike * (1 - rec), 0, 0);
    }
    A('spine', 0.35 * strike * (1 - rec) - 0.1 * ease(wind) * (1 - strike), 0, 0);
    A('head', 0.25 * strike * (1 - rec), 0, 0); A('jaw', 0.55 * w, 0, 0);
  }

  _deathPose(A, hips) {
    const t = this.deathT;
    const style = this.deathStyle, sd = this.deathSide, R = this.deathArms;
    const dur = style === 'kneel' ? 1.5 : style === 'blast' ? 0.7 : 1.0;
    let p = clamp(t / dur, 0, 1);
    // gravity-like ease-in with a small settle bounce
    let f = p * p;
    if (p >= 1) f = 1 + Math.sin(Math.min(1, (t - dur) / 0.25) * Math.PI) * 0.04 * Math.exp(-(t - dur) * 6);
    const restY = hips.userData.restLocal.y;
    const limp = clamp((t - 0.1) * 2, 0, 1);
    if (style === 'flat') {
      hips.position.y = 0.3 - 0.15 * f; hips.position.z = -0.35;
      A('hips', 1.5, 0, 0.3 * sd * f); A('head', -0.2 * (1 - f), 0, 0.6 * sd * f);
      A('uarmL', -2.0 + 0.6 * f, 0, 0.6 * f); A('uarmR', -2.0 + 0.5 * f, 0, -0.6 * f);
      return;
    }
    if (style === 'back' || style === 'blast') {
      hips.position.y = restY - (restY - 0.16) * f;
      hips.position.z = -0.25 * f - (style === 'blast' ? 0.3 * f : 0);
      A('hips', -1.48 * f, 0.15 * sd * f, 0.1 * sd * f);
      A('spine', -0.1 * f, 0, 0); A('chest', -0.1 * f, 0, 0);
      A('head', -0.4 * f + 0.2 * Math.sin(t * 8) * (1 - p), 0.3 * sd * limp, 0.5 * sd * limp);
      A('thighL', 0.2 * (1 - f) + 1.3 * Math.sin(p * Math.PI) * 0.5, 0, 0.15 * f); A('thighR', 0.5 * Math.sin(p * Math.PI), 0, -0.2 * f);
      A('shinL', 0.6 * Math.sin(p * Math.PI) + 0.1, 0, 0); A('shinR', 0.9 * Math.sin(p * Math.PI) + 0.2 * f, 0, 0);
    } else if (style === 'forward') {
      hips.position.y = restY - (restY - 0.18) * f;
      hips.position.z = 0.35 * f;
      A('hips', 1.48 * f, 0.1 * sd * f, 0.08 * sd * f);
      A('head', -0.3 * f, 0.9 * sd * limp, 0);
      A('thighL', -0.4 * Math.sin(p * Math.PI), 0, 0.1 * f); A('thighR', -0.2 * Math.sin(p * Math.PI), 0, -0.12 * f);
      A('shinL', 0.5 * Math.sin(p * Math.PI) + 0.15 * f, 0, 0); A('shinR', 0.3 * f, 0, 0);
    } else {
      // crumple / kneel: knees buckle, then topple sideways/forward
      const k1 = ease(clamp(p / 0.45, 0, 1)), k2 = ease(clamp((p - 0.4) / 0.6, 0, 1));
      hips.position.y = restY - (restY - 0.5) * k1 - 0.34 * k2;
      hips.position.z = 0.15 * k2;
      A('thighL', -1.4 * k1 + 0.6 * k2, 0, 0.2 * k1); A('thighR', -1.3 * k1 + 0.5 * k2, 0, -0.2 * k1);
      A('shinL', 2.3 * k1 - 0.8 * k2, 0, 0); A('shinR', 2.2 * k1 - 0.7 * k2, 0, 0);
      A('footL', 0.6 * k1, 0, 0); A('footR', 0.6 * k1, 0, 0);
      A('hips', 0.25 * k1 + 1.1 * k2, 0, 0.9 * sd * k2);
      A('spine', 0.35 * k1, 0, 0); A('head', 0.5 * k1, 0.3 * sd * limp, 0.4 * sd * limp);
    }
    // limp arms
    for (const [L, sg, i] of [['L', 1, 0], ['R', -1, 2]]) {
      A('uarm' + L, (-0.6 + R[i] * 1.6) * limp, 0, sg * (0.3 + R[i + 1] * 1.1) * limp);
      A('farm' + L, -(0.2 + R[i + 1] * 0.9) * limp, 0, 0);
      A('hand' + L, 0.4 * limp, 0, 0);
    }
    A('jaw', 0.4 * limp, 0, 0);
  }

  setLOD(camDist, bias) {
    const l = camDist < 4.5 * bias ? 0 : camDist < 10 * bias ? 1 : camDist < 22 * bias ? 2 : 3;
    if (l !== this.lod) { this.lod = l; this.mesh.geometry = this.assets.lods[l]; }
  }

  // ================================================================== hitboxes
  /** returns array of {a:Vector3, b:Vector3, r, zone, bone} (cached per frame) */
  hitboxes(frame) {
    if (this._hbFrame === frame) return this._hb;
    this._hbFrame = frame;
    const B = this.b, s = this.scale, g = this.assets.variant.girth;
    if (!this._hb) {
      this._hb = [];
      const mk = (zone, bone) => { const o = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0.1, zone, bone }; this._hb.push(o); return o; };
      this._hbH = mk('head', 'head'); this._hbT = mk('torso', 'chest'); this._hbP = mk('torso', 'hips');
      this._hbArms = ['L', 'R'].flatMap((L) => [mk('arms', 'uarm' + L), mk('arms', 'farm' + L)]);
      this._hbLegs = ['L', 'R'].flatMap((L) => [mk('legs', 'thigh' + L), mk('legs', 'shin' + L)]);
    }
    const wp = (n, o) => B[n].getWorldPosition(o);
    // head
    wp('head', this._hbH.a); this._hbH.b.set(0, 0.11, 0.03).applyQuaternion(B.head.getWorldQuaternion(_q)).multiplyScalar(s).add(this._hbH.a);
    this._hbH.r = this.off.head ? 0 : 0.105 * s;
    wp('spine', this._hbT.a); wp('neck', this._hbT.b); this._hbT.r = 0.17 * s * Math.max(1, g * 0.9);
    wp('hips', this._hbP.a); wp('spine', this._hbP.b); this._hbP.r = 0.16 * s * Math.max(1, g * 0.85);
    let i = 0;
    for (const L of ['L', 'R']) {
      const ua = this._hbArms[i++], fa = this._hbArms[i++];
      wp('uarm' + L, ua.a); wp('farm' + L, ua.b); ua.r = this.off['uarm' + L] ? 0 : 0.055 * s * g;
      wp('farm' + L, fa.a); wp('hand' + L, fa.b); fa.b.sub(fa.a).multiplyScalar(1.35).add(fa.a); fa.r = this.off['farm' + L] ? 0 : 0.045 * s * g;
    }
    i = 0;
    for (const L of ['L', 'R']) {
      const th = this._hbLegs[i++], sh = this._hbLegs[i++];
      wp('thigh' + L, th.a); wp('shin' + L, th.b); th.r = this.off['thigh' + L] ? 0 : 0.085 * s * g;
      wp('shin' + L, sh.a); wp('foot' + L, sh.b); sh.r = this.off['shin' + L] ? 0 : this.assets.variant.legsMissing ? 0.05 * s : 0.06 * s;
      if (this.assets.variant.legsMissing) sh.b.lerpVectors(sh.a, sh.b, 0.3);
    }
    return this._hb;
  }
}

export { BONE_INDEX };
