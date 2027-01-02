// First-person player: acceleration-based movement, sprint/crouch/jump with
// stamina, collision vs. level + props, step-up, head bob, landing dip,
// camera shake / roll, health + armor with directional damage feedback.
import * as THREE from 'three';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const LEAN_DIST = 0.42;   // metres the head shifts at full lean
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export class Player {
  constructor(level, camera) {
    this.level = level; this.camera = camera;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.eye = new THREE.Vector3();
    this.radius = 0.32;
    this.reset();
  }

  reset() {
    this.pos.fromArray(this.level.map.playerStart); this.vel.set(0, 0, 0);
    this.yaw = -Math.PI / 2; this.pitch = 0;
    this.hp = 100; this.maxHp = 100; this.armor = 25; this.dead = false;
    this.stamina = 1; this.crouch = 0; this.crouching = false; this.onGround = true; this.sprinting = false;
    this.bobPhase = 0; this.bobAmt = 0; this.land = 0; this.landV = 0; this.roll = 0;
    this.shake = 0; this.kickP = 0; this.kickY = 0; this.recoverP = 0;
    this.airTime = 0; this.lastStep = 0; this.speed = 0;
    this.hurtT = 0; this.hitDirs = [];
    this.medCharge = 1; // syringe 0..1
    this.ads = 0; this.fovMul = 1; this.knock = new THREE.Vector3();
    this.zoneSurf = 'concrete';
    this.punchP = 0; this.punchVP = 0; this.punchR = 0; this.punchVR = 0;
    this.buffT = 0; this.secondWindUsed = false;
    this.mods = this.mods || { resist: 0, armorAbsorb: 0.6, maxArmor: 100, speed: 1, aimMove: 1, regen: 0, secondWind: false, sway: 1 };
    this.lean = 0; this.leanMax = [1, 1];  // -1 left .. 1 right; per-side wall clearance
  }

  get eyeHeight() { return 1.62 - this.crouch * 0.55; }
  get height() { return 1.8 - this.crouch * 0.6; }

  /** pointer delta in pixels */
  look(dx, dy, sens) {
    const k = 0.0022 * sens * (1 - this.ads * 0.45) * this.fovMul;
    this.yaw -= dx * k; this.pitch -= dy * k;
    this.pitch = clamp(this.pitch, -1.5, 1.5);
  }

  /** recoil kick (radians); recovers over time */
  /** visual-only camera punch (springs back) */
  punch(p, r) { this.punchVP += p * 60; this.punchVR += r * 60; }

  kick(p, y) { this.kickP += p; this.kickY += y; this.recoverP += p * 0.7; }

  update(dt, input, opts) {
    const L = this.level;
    // ---- crouch
    const wantCrouch = input.down('ControlLeft') || input.down('KeyC');
    if (wantCrouch) this.crouching = true;
    else if (this.crouching) {
      // stand up only if headroom
      const ceil = L.ceilAt(this.pos.x, this.pos.z, this.pos.y);
      const box = [...L.boxesNear(this.pos.x, this.pos.z, this.radius)].some((b) => b.solid && b.min.y > this.pos.y + 1.15 && b.min.y < this.pos.y + 1.82 && this._overXZ(b));
      if (this.pos.y + 1.82 < ceil && !box) this.crouching = false;
    }
    this.crouch = damp(this.crouch, this.crouching ? 1 : 0, 12, dt);

    // ---- lean / peek (Q left, E right): limited by wall clearance at head height
    let leanWant = (input.down('KeyE') ? 1 : 0) - (input.down('KeyQ') ? 1 : 0);
    if (this.sprinting || opts.noLean) leanWant = 0;
    {
      const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      const o = new THREE.Vector3(this.pos.x, this.pos.y + this.eyeHeight - 0.05, this.pos.z);
      for (let i = 0; i < 2; i++) {
        const sgn = i ? 1 : -1;
        const h = L.raycast(o, new THREE.Vector3(rx * sgn, 0, rz * sgn), 0.7);
        this.leanMax[i] = h ? clamp((h.t - 0.2) / LEAN_DIST, 0, 1) : 1;
      }
    }
    const lim = leanWant > 0 ? this.leanMax[1] : leanWant < 0 ? this.leanMax[0] : 1;
    const leanTarget = leanWant * lim;
    this.lean = damp(this.lean, leanTarget, 9, dt);
    // never stay leaned into a wall that moved closer (e.g. turning)
    if (this.lean > this.leanMax[1]) this.lean = this.leanMax[1];
    if (this.lean < -this.leanMax[0]) this.lean = -this.leanMax[0];

    // ---- wish direction
    let fx = 0, fz = 0;
    if (input.down('KeyW')) fz -= 1; if (input.down('KeyS')) fz += 1;
    if (input.down('KeyA')) fx -= 1; if (input.down('KeyD')) fx += 1;
    const len = Math.hypot(fx, fz); if (len > 0) { fx /= len; fz /= len; }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const wx = fx * c + fz * s, wz = -fx * s + fz * c;
    const moving = len > 0;
    const forwardish = fz < -0.3;
    this.sprinting = moving && forwardish && input.down('ShiftLeft') && !this.crouching && this.stamina > 0.05 && !opts.blockSprint && this.ads < 0.3;
    const am = this.mods.aimMove;
    let target = this.crouching ? 4.1 - 2.0 * am : this.sprinting ? 6.4 : 4.1;
    target *= 1 - this.ads * 0.38 * am;
    target *= this.mods.speed * (this.buffT > 0 ? 1.25 : 1) * (opts.carry || 1);
    if (this.hp < 25) target *= 0.92;
    target *= 1 - Math.abs(this.lean) * 0.35;
    if (opts.slow) target *= opts.slow;
    const wade = L.water ? L.water.over(this.pos.x, this.pos.y, this.pos.z) : 0;   // up to the thighs: slow going, and no running start
    this.wade = wade;
    if (wade > 0) target *= 1 - 0.42 * Math.min(1, wade / 0.5);
    // stamina
    if (this.sprinting) this.stamina = Math.max(0, this.stamina - dt / 6);
    else this.stamina = Math.min(1, this.stamina + dt / (moving ? 7 : 4));

    // ---- horizontal accel / friction
    const accel = this.onGround ? (moving ? 42 : 0) : 7;
    const fric = this.onGround ? 11 : 0.3;
    const vh = Math.hypot(this.vel.x, this.vel.z);
    if (vh > 0) { const drop = vh * fric * dt * (moving ? 0.4 : 1); const k = Math.max(0, vh - drop) / vh; this.vel.x *= k; this.vel.z *= k; }
    if (moving) {
      const cur = this.vel.x * wx + this.vel.z * wz;
      const add = clamp(target - cur, 0, accel * dt);
      this.vel.x += wx * add; this.vel.z += wz * add;
      // cap
      const v2 = Math.hypot(this.vel.x, this.vel.z);
      const cap = target * 1.05 + this.knock.length();
      if (v2 > cap) { this.vel.x *= cap / v2; this.vel.z *= cap / v2; }
    }
    // knockback impulses
    this.vel.x += this.knock.x; this.vel.z += this.knock.z; this.knock.set(0, 0, 0);

    // ---- jump & gravity
    if (input.hit('Space') && this.onGround && !this.crouching && this.stamina > 0.08) {
      this.vel.y = 4.7; this.onGround = false; this.stamina = Math.max(0, this.stamina - 0.08);
      opts.onJump && opts.onJump();
    }
    this.vel.y -= 15.5 * dt;

    // ---- integrate with sub-steps
    const steps = Math.ceil(Math.max(Math.hypot(this.vel.x, this.vel.z) * dt / 0.15, 1));
    const sdt = dt / steps;
    const wasGround = this.onGround;
    let fallV = 0;
    for (let i = 0; i < steps; i++) {
      this.pos.x += this.vel.x * sdt; this.pos.z += this.vel.z * sdt;
      const before = this.pos.clone();
      L.collide(this.pos, this.radius, this.height, 0.42);
      // remove velocity into walls
      const px = this.pos.x - before.x, pz = this.pos.z - before.z;
      const pl = Math.hypot(px, pz);
      if (pl > 1e-5) { const nx = px / pl, nz = pz / pl; const vn = this.vel.x * nx + this.vel.z * nz; if (vn < 0) { this.vel.x -= vn * nx; this.vel.z -= vn * nz; } }
      // vertical
      this.pos.y += this.vel.y * sdt;
      const g = L.groundAt(this.pos.x, this.pos.z, this.radius, this.pos.y + 0.001, 0.42);
      if (this.pos.y <= g) {
        if (this.vel.y < 0) fallV = Math.min(fallV, this.vel.y);
        // smooth step up
        if (g - this.pos.y > 0.05 && this.onGround) this.stepOffset = (this.stepOffset || 0) - (g - this.pos.y);
        this.pos.y = g; this.vel.y = Math.max(0, this.vel.y); this.onGround = true;
      } else if (this.pos.y > g + 0.05) {
        this.onGround = this.vel.y <= 0 && this.pos.y - g < 0.06;
        if (!this.onGround && wasGround && this.vel.y <= 0 && this.pos.y - g < 0.45) { this.pos.y = g; this.onGround = true; } // step down
      }
      // ceiling
      const ceil = L.ceilAt(this.pos.x, this.pos.z, this.pos.y);
      if (this.pos.y + this.height > ceil) { this.pos.y = Math.max(g, ceil - this.height); if (this.vel.y > 0) this.vel.y = 0; }
    }
    if (!this.onGround) this.airTime += dt;
    else {
      if (!wasGround && this.airTime > 0.08) {
        const impact = clamp(-fallV / 8, 0.15, 1.2);
        this.landV -= impact * 1.6;
        opts.onLand && opts.onLand(impact);
        if (fallV < -11) this.damage((-fallV - 11) * 9, null, 0, true);
      }
      this.airTime = 0;
    }
    this.stepOffset = damp(this.stepOffset || 0, 0, 14, dt);

    // ---- head bob / landing spring
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    const bobTarget = this.onGround ? clamp(this.speed / 4.1, 0, 1.6) : 0;
    this.bobAmt = damp(this.bobAmt, bobTarget, 8, dt);
    const stride = this.sprinting ? 1.45 : this.crouching ? 0.9 : 1.05;
    const prev = this.bobPhase;
    this.bobPhase += this.speed * dt / stride * Math.PI;
    if (this.onGround && this.speed > 0.6 && Math.floor(prev / Math.PI) !== Math.floor(this.bobPhase / Math.PI)) opts.onStep && opts.onStep(this.sprinting, this.crouching);
    this.landV += (-this.land * 160 - this.landV * 16) * dt;
    this.land += this.landV * dt;
    this.roll = damp(this.roll, -fx * 0.012 * clamp(this.speed / 4, 0, 1.5), 6, dt);

    // ---- recoil recovery
    const rec = Math.min(1, dt * 9);
    const dp = this.kickP * rec, dy = this.kickY * rec;
    this.pitch += dp; this.yaw += dy; this.kickP -= dp; this.kickY -= dy;
    if (!opts.firing) { const r = this.recoverP * Math.min(1, dt * 5); this.pitch -= r; this.recoverP -= r; }
    else this.recoverP *= Math.max(0, 1 - dt * 0.5);
    this.pitch = clamp(this.pitch, -1.5, 1.5);

    // ---- effects decay
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.medCharge = Math.min(1, this.medCharge + dt / 18 * (this.mods.stimRecharge || 1));
    this.buffT = Math.max(0, this.buffT - dt);
    if (this.mods.regen && !this.dead) this.hp = Math.min(this.maxHp, this.hp + this.mods.regen * dt);
    // punch springs
    this.punchVP += (-this.punchP * 240 - this.punchVP * 22) * dt; this.punchP += this.punchVP * dt;
    this.punchVR += (-this.punchR * 200 - this.punchVR * 18) * dt; this.punchR += this.punchVR * dt;
  }

  _overXZ(b) { return this.pos.x + this.radius > b.min.x && this.pos.x - this.radius < b.max.x && this.pos.z + this.radius > b.min.z && this.pos.z - this.radius < b.max.z; }

  /** apply camera transform; returns bob values for the viewmodel */
  applyCamera(time) {
    const cam = this.camera;
    const b = this.bobAmt * (1 - this.ads * 0.85);
    const bx = Math.sin(this.bobPhase) * 0.035 * b;
    const by = -Math.abs(Math.cos(this.bobPhase)) * 0.045 * b + 0.02 * b;
    const sh = this.shake * this.shake;
    const t = time * 37;
    const shx = (Math.sin(t) + Math.sin(t * 1.7)) * 0.012 * sh, shy = (Math.cos(t * 1.3) + Math.sin(t * 2.1)) * 0.012 * sh;
    // breathing sway (stronger when hurt)
    const br = (0.003 + (this.hp < 30 ? 0.006 : 0)) * (1 - this.ads * 0.5) * (this.ads > 0.5 ? this.mods.sway : 1);
    const bp = Math.sin(time * 1.6) * br, byw = Math.sin(time * 0.8) * br * 0.7;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    // lean pivots around the hips: head moves sideways and slightly down, view rolls
    const ln = this.lean, lx = ln * LEAN_DIST, ly = -Math.abs(ln) * 0.07;
    this.eye.set(this.pos.x + c * (bx + lx), this.pos.y + this.eyeHeight + by + ly + this.land * 0.06 + (this.stepOffset || 0), this.pos.z - s * (bx + lx));
    cam.position.copy(this.eye);
    cam.rotation.set(this.pitch + this.punchP + shy + bp + Math.cos(this.bobPhase * 2) * 0.004 * b, this.yaw + shx + byw, this.roll - ln * 0.17 + this.punchR + Math.sin(this.bobPhase) * 0.004 * b + shx * 0.5, 'YXZ');
    cam.updateMatrixWorld();
    return { bx, by, b };
  }

  /** amount in hp; fromPos: world pos of attacker (for indicator); knock: impulse */
  damage(amount, fromPos, knock = 0, ignoreArmor = false) {
    if (this.dead || this.god) return 0;
    let a = amount * (1 - (this.mods.resist || 0)) * (this.buffT > 0 ? 0.6 : 1);
    if (!ignoreArmor && this.armor > 0) {
      const absorb = Math.min(this.armor, a * this.mods.armorAbsorb);
      this.armor -= absorb; a -= absorb;
    }
    this.hp -= a;
    this.hurtT = 0.4;
    this.shake = Math.min(1.2, this.shake + 0.3 + amount / 40);
    if (fromPos) {
      const dx = fromPos.x - this.pos.x, dz = fromPos.z - this.pos.z;
      const ang = Math.atan2(-dx, -dz) - this.yaw;
      this.hitDirs.push({ ang, t: 1.2, amt: amount });
      if (knock) { const l = Math.hypot(dx, dz) || 1; this.knock.x -= dx / l * knock; this.knock.z -= dz / l * knock; this.vel.y = Math.max(this.vel.y, knock > 4 ? 2.5 : 0); }
      // flinch
      this.kickP += (Math.random() - 0.3) * 0.03; this.kickY += (Math.random() - 0.5) * 0.04;
    }
    if (this.hp <= 0 && this.mods.secondWind && !this.secondWindUsed) { this.hp = 1; this.secondWindUsed = true; this.onSecondWind && this.onSecondWind(); }
    if (this.hp <= 0) { this.hp = 0; this.dead = true; }
    this.onDamage && this.onDamage(amount, fromPos);
    return a;
  }

  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }
}
