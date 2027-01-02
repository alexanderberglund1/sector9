// Title-screen stage: one infected standing in the loaded map, back-lit by a red rim light that
// cuts a shaft through the haze, a cold fill from the camera side, a slow handheld camera that
// creeps in, and the occasional twitch of the head toward the lens. It borrows the flashlight
// (a red spot behind the figure) and the explosion light (the fill), so the title screen adds no
// lights and compiles no shaders of its own; leave() puts both back exactly as they were.
import * as THREE from 'three';

const _v = new THREE.Vector3(), _t = new THREE.Vector3();
const smooth = (x) => x * x * (3 - 2 * x);

export class MenuStage {
  constructor(game) {
    this.g = game; this.z = null; this.t = 0; this.on = false;
    this.look = 0; this.lookT = 2.5; this.lookTo = 0; this.groanT = 4;
  }

  /** stage from the map ({ at: [x, z], yaw, type, cam: [dist, side, height], aim, tilt, maxE, key, rimH }), or the best
   *  spot found near the player start: room for the camera in front, a long view behind */
  get stage() { return this._stage || (this._stage = this.g.map.menuStage || this._find()); }

  _find() {
    const L = this.g.level, st = this.g.map.playerStart || [L.W / 2, 0, L.D / 2];
    const free = (x, z) => L.walkable(Math.floor(x), Math.floor(z));
    const depth = (x, z, dx, dz, max) => { let d = 0; while (d < max && free(x + dx * (d + 0.5), z + dz * (d + 0.5))) d += 0.5; return d; };
    let best = null;
    for (let r = 0; r <= 14; r += 1) for (let k = 0; k < Math.max(1, r * 6); k++) {
      const a = (k / Math.max(1, r * 6)) * Math.PI * 2, x = Math.floor(st[0] + Math.cos(a) * r) + 0.5, z = Math.floor(st[2] + Math.sin(a) * r) + 0.5;
      if (!free(x, z)) continue;
      for (let j = 0; j < 8; j++) {
        const yaw = j * Math.PI / 4, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        const cx = x + fx * 3.3 + rx * 0.55, cz = z + fz * 3.3 + rz * 0.55;
        if (!free(cx, cz) || !L.los(cx, cz, x, z, 1.5)) continue;
        const behind = depth(x, z, -fx, -fz, 24), sides = Math.min(depth(x, z, rx, rz, 3), depth(x, z, -rx, -rz, 3));
        const score = behind + sides * 1.5 - r * 0.15;
        if (!best || score > best.score) best = { score, at: [x, z], yaw };
      }
    }
    return best || { at: [st[0], st[2]], yaw: 0 };
  }

  /** the second rim is a point light beside the figure: on the side with open space, and dimmer
   *  when a wall is close, so it outlines the silhouette instead of burning a hotspot on the wall */
  _rimSide() {
    const L = this.g.level, S = this.stage, rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
    // distance from a candidate light spot to the nearest solid cell, in any direction
    const near = (x, z) => { let m = 3; for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz; if (L.walkable(cx, cz)) continue;
      const qx = Math.max(cx, Math.min(cx + 1, x)), qz = Math.max(cz, Math.min(cz + 1, z)); m = Math.min(m, Math.hypot(qx - x, qz - z)); } return m; };
    let best = null;
    for (const sg of [1, -1]) for (const off of [1.05, 0.8, 0.55]) {
      const c = near(S.at[0] - fx * 1.1 + rx * sg * off, S.at[1] - fz * 1.1 + rz * sg * off), sc = c + off * 0.4 + (sg > 0 ? 0.05 : 0);
      if (!best || sc > best.sc) best = { sg, off, c, sc };
    }
    // a wall within ~2 m of a 3.4 m point light burns; fade it as the wall gets closer
    this.rim = { sg: best.sg, off: best.off, k: Math.min(1, Math.max(0.2, (best.c - 0.5) / 1.6)) };
  }

  enter() {
    if (this.on) return;
    const g = this.g, S = this.stage, Z = g.zombies;
    this.on = true; this.t = 0;
    // the figure: a pooled zombie taken off the AI list, animated here
    this._rimSide();
    const z = this.z = Z.spawn(S.type || 'walker', S.at[0], S.at[1], { yaw: S.yaw, decor: true });
    const i = Z.active.indexOf(z); if (i >= 0) Z.active.splice(i, 1);
    z.state = 'chase'; z.stateT = 9; z.distToPlayer = 99; z.target = null;
    z.headTilt = 0.18; z.deadArm = S.deadArm ?? 'L'; z.armStyle = 0.2;
    z.material.userData.local.zBlood.value = Math.max(z.material.userData.local.zBlood.value, 0.75);
    // borrow the lights
    const F = g.flash, E = g.weapons.explLight;
    this.saved = { fc: F.color.getHex(), fa: F.angle, fp: F.penumbra, fd: F.distance, fi: F.intensity, ec: E.color.getHex(), ei: E.intensity, ed: E.distance, p: { ...g.pipeline.params, ambFog: g.pipeline.params.ambFog.clone() } };
    F.color.setHex(0xff2412); F.angle = 0.42; F.penumbra = 0.55; F.distance = 26;
    E.color.setHex(0xff3418); E.distance = 3.4;
    const p = g.pipeline.params;
    p.density = (this.saved.p.density || 0.05) * 3.2;
    p.ambFog.setRGB(0.0009, 0.0007, 0.0007);
    p.minE = 0.18; p.maxE = this.stage.maxE ?? 0.55; p.key = this.stage.key ?? 0.032;   // a dark grade: the room falls away, the red rim carries the figure
    g.weapons.holder.visible = false; g.vmBounce.intensity = 0;
  }

  leave() {
    if (!this.on) return;
    this.on = false;
    const g = this.g, F = g.flash, E = g.weapons.explLight, s = this.saved;
    if (this.z) { g.zombies.release(this.z); this.z = null; }
    F.color.setHex(s.fc); F.angle = s.fa; F.penumbra = s.fp; F.distance = s.fd; F.intensity = 0;
    E.color.setHex(s.ec); E.intensity = 0; E.distance = s.ed;
    const p = g.pipeline.params; Object.assign(p, s.p); p.ambFog = s.p.ambFog;
    g.camera.fov = 70; g.camera.updateProjectionMatrix();
  }

  update(dt) {
    const g = this.g, z = this.z; if (!z) return;
    this.t += dt;
    const S = this.stage, T = this.t, cam = g.camera;
    const [dist, side, h] = S.cam || [2.55, 0.45, 1.52];
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw);   // figure forward / its left (camera's right)
    // camera: in front of the figure and off to its right, framing it on the right third of the
    // screen; it creeps 0.5 m closer over the first 20 s and breathes like a handheld shot
    const creep = 0.35 * smooth(Math.min(1, T / 20));
    const d = dist - creep;
    const hx = Math.sin(T * 0.37) * 0.04 + Math.sin(T * 0.83) * 0.015, hy = Math.sin(T * 0.51) * 0.03 + Math.sin(T * 1.3) * 0.008;
    cam.position.set(S.at[0] + fx * d + rx * (side + hx), h + hy, S.at[1] + fz * d + rz * (side + hx));
    // aim past the figure's left shoulder so it sits right of centre
    const aim = S.aim ?? 0.72;
    _t.set(S.at[0] - rx * aim, (S.tilt ?? 1.3) + Math.sin(T * 0.29) * 0.02, S.at[1] - rz * aim);
    cam.lookAt(_t);
    cam.rotateZ(Math.sin(T * 0.23) * 0.006);
    cam.fov = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();

    // the figure: standing idle; now and then the head snaps toward the lens and holds there
    this.lookT -= dt;
    if (this.lookT <= 0) { this.lookTo = this.lookTo ? 0 : 1; this.lookT = this.lookTo ? 3.5 + Math.random() * 3 : 2 + Math.random() * 3; }
    this.look += (this.lookTo - this.look) * Math.min(1, dt * (this.lookTo ? 7 : 2.2));
    z.pos.set(S.at[0], 0, S.at[1]); z.yaw = S.yaw + Math.sin(T * 0.21) * 0.06;
    z._animate(dt, 0, { time: g.time, level: g.level, player: g.player });
    const B = z.b;
    // head toward the camera (local yaw), with a slight cock of the neck
    _v.copy(cam.position).sub(z.pos); const want = Math.atan2(_v.x, _v.z) - z.yaw;
    const yawTo = Math.atan2(Math.sin(want), Math.cos(want));
    B.head.rotation.y += yawTo * 0.75 * this.look; B.neck.rotation.y += yawTo * 0.25 * this.look;
    B.head.rotation.z += 0.12 * this.look; B.head.rotation.x += -0.08 * this.look;
    // hunched and slack: spine curled forward, shoulders rolled in, arms hanging close with soft
    // elbows; the head lifts against the curl to find the lens. Breathing heaves the chest.
    const br = Math.sin(T * 1.6);
    B.spine.rotation.x += 0.2 + br * 0.012; B.chest.rotation.x += 0.14 + br * 0.03; B.neck.rotation.x += 0.02 - 0.2 * this.look;
    B.head.rotation.x += 0.0 - 0.18 * this.look;
    B.uarmL.rotation.z -= 0.16; B.uarmR.rotation.z += 0.16; B.uarmL.rotation.x -= 0.12; B.uarmR.rotation.x -= 0.18;
    B.farmL.rotation.x -= 0.32 + br * 0.02; B.farmR.rotation.x -= 0.22;
    z.mesh.updateMatrixWorld(true);
    z.setLOD(0, 1);   // always the full mesh on the title screen
    this.groanT -= dt;
    if (this.groanT <= 0 && g.audio.ready) {
      this.groanT = 7 + Math.random() * 7;
      g.audio.play(Math.random() < 0.3 ? 'snarl' : 'groan', { x: z.pos.x, y: 1.6, z: z.pos.z }, { vol: 0.32, ref: 3, verb: 1.2 });
    }

    // lights: the red rim from behind and above the figure, aimed back past it toward the camera
    // so the shaft reads in the haze; a cold fill low on the camera's left
    const F = g.flash, E = g.weapons.explLight;
    const flick = 1 - 0.06 * Math.max(0, Math.sin(T * 13.1) * Math.sin(T * 3.7));
    F.position.set(S.at[0] - fx * 2.0 - rx * 1.2, S.rimH ?? 3.1, S.at[1] - fz * 2.0 - rz * 1.2);
    F.target.position.set(S.at[0] + fx * 0.5 + rx * 0.35, 1.0, S.at[1] + fz * 0.5 + rz * 0.35); F.target.updateMatrixWorld();
    F.intensity = 420 * flick * smooth(Math.min(1, T / 1.6));
    g.flashDir.copy(F.target.position).sub(F.position).normalize();
    // second rim: behind and to the right, lower, so both edges of the silhouette burn
    const R = this.rim || { sg: 1, k: 1, off: 1.05 }, o = R.off * R.sg;
    E.position.set(S.at[0] - fx * 1.1 + rx * o, 1.75, S.at[1] - fz * 1.1 + rz * o);
    E.intensity = 13 * R.k * flick * smooth(Math.min(1, T / 2.5));
  }
}
