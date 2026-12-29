// The city around an openSky roof: streets, blocks of buildings and the lights still burning in
// them. Scenery only (no colliders, no shadows, not in the GI bake), drawn by one small shader:
// moonlight and sky glow on the walls, a window grid that fades to its average before it can
// alias, dead and powered districts, street lamps, and haze that settles every distance into the
// same horizon colour as the sky dome. Everything past the camera's far plane is depth-clamped,
// so buildings are laid out far to near and paint over each other.
import * as THREE from 'three';
import { SHARED } from '../render/materials.js';
import { rng } from './props.js';

const VS = /* glsl */`
attribute vec4 aB;                       // seed, height, kind (0 wall, 1 roof, 2 street), share of lit windows
varying vec3 vP, vN; varying vec2 vF; flat varying vec4 vB;   // flat: the seed feeds hashes
void main(){
  vP = position; vN = normal; vF = uv; vB = aB;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.999995);
}`;

const COMMON = /* glsl */`
precision highp float;
uniform sampler2D uNoise;
uniform vec3 uMoonDir, uMoonCol, uHorizon, uGlow;
uniform float uTime;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 haze(vec3 c, vec3 p){
  float d = length(p - cameraPosition);
  return mix(c, (uHorizon + uGlow * 0.55) * 0.55, 1.0 - exp(-d * 0.0021));
}`;

const FS = COMMON + /* glsl */`
uniform vec2 uGrid, uGridO; uniform float uStreet;
varying vec3 vP, vN; varying vec2 vF; flat varying vec4 vB;
void main(){
  float seed = vB.x, H = vB.y;
  vec3 n = normalize(vN);
  float moon = max(dot(n, uMoonDir), 0.0);
  vec3 amb = (uHorizon * 1.3 + uGlow * 0.55) * (0.55 + 0.45 * n.y) + vec3(0.004, 0.005, 0.008);
  vec3 col;
  if (vB.z < 0.5) {
    float grime = texture2D(uNoise, vec2(vF.x * 0.02 + seed, vF.y * 0.03)).r;
    vec3 brick = mix(vec3(0.17, 0.10, 0.075), vec3(0.23, 0.215, 0.19), step(0.45, fract(seed * 7.13)));
    brick = mix(brick, vec3(0.10, 0.115, 0.13), step(0.78, fract(seed * 3.71)));
    if (H < 0.5) brick = seed > 0.849 && seed < 0.901 ? vec3(0.15, 0.155, 0.16) : 0.5 * (0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.2, 0.33) + seed * 23.0))) * 0.4 + 0.03;   // plant boxes, car paint
    vec3 alb = brick * (0.65 + 0.7 * grime);
    // window grid: storeys of 3.4 m, bays of 2.4 - 3.8 m
    float bay = 2.4 + 1.4 * fract(seed * 5.3);
    vec2 g = vec2(vF.x / bay, (vF.y - 1.0) / 3.4), c = floor(g), f = fract(g);
    vec2 w = max(fwidth(g), 1e-4);
    vec2 half_ = vec2(0.27 + 0.16 * fract(seed * 11.7), 0.27);
    vec2 a = smoothstep(half_ + w, half_ - w, abs(f - vec2(0.5, 0.52)));
    float win = mix(a.x * a.y, 4.0 * half_.x * half_.y, smoothstep(0.35, 0.9, max(w.x, w.y)));
    win *= step(1.0, vF.y) * step(vF.y, H - 1.2);
    float r = h21(c + seed * 91.0), rf = h21(vec2(c.y, seed * 57.0));
    float share = vB.w * (rf > 0.86 ? 5.0 : 1.0);                     // now and then a whole floor was left on
    float on = step(r, share);
    on = mix(on, min(share, 1.0), smoothstep(0.35, 0.9, max(w.x, w.y)));
    float r2 = h21(c * 1.7 + seed * 13.0);
    vec3 lamp = mix(vec3(1.0, 0.62, 0.30), vec3(0.78, 0.92, 1.0), step(0.72, r2));
    float flick = r2 > 0.93 ? 0.55 + 0.45 * sin(uTime * (3.0 + 9.0 * r)) * sin(uTime * 1.7 + r * 40.0) : 1.0;
    vec3 light = lamp * (0.10 + 0.32 * r2) * flick * (0.7 + 0.3 * f.y);
    float glint = 0.5 + 0.5 * n.y + moon;
    vec3 glass = (uHorizon + uGlow * 0.5) * 0.22 * glint;
    vec3 lit = uMoonCol * moon * 0.30 + amb;
    // close blocks get real openings; every detail is gone before it is a pixel wide
    float det = H < 0.5 ? 0.0 : 1.0 - smoothstep(0.035, 0.11, max(w.x, w.y));
    vec2 cell = vec2(bay, 3.4), ctr = vec2(0.5, 0.52), px = w * cell;
    float body = step(1.0, vF.y) * step(vF.y, H - 1.2);
    col = alb * lit;
    if (det > 0.0) {
      vec2 m = (abs(f - ctr) - half_) * cell;                          // metres outside the opening
      float below = (ctr.y - half_.y - f.y) * cell.y, side = m.x;
      // rain streaks under the sills, joints between the panels of the newer blocks
      float streak = texture2D(uNoise, vec2(vF.x * 0.9 + seed, vF.y * 0.02)).r;
      col *= 1.0 - det * body * 0.45 * smoothstep(0.35, 0.7, streak) * smoothstep(0.1, -0.1, side) * smoothstep(1.3, 0.1, below) * step(0.0, below);
      float joint = step(0.55, fract(seed * 17.3)) * (1.0 - smoothstep(0.02, 0.02 + px.x, abs(f.x - 0.5) * bay - bay * 0.5 + 0.03 + px.x));
      col *= mix(1.0, 0.93 + 0.14 * h21(c + 5.0), det);
      col *= 1.0 - det * 0.25 * (1.0 - joint) * step(0.55, fract(seed * 17.3));
      // a stone sill that catches the light, and its shadow
      float sill = smoothstep(0.1 + px.x, 0.1, side) * smoothstep(-px.y, 0.0, below) * smoothstep(0.13 + px.y, 0.13, below);
      float under = smoothstep(0.1 + px.x, 0.1, side) * step(0.13, below) * smoothstep(0.34, 0.13, below);
      col = mix(col, (alb * 0.5 + 0.09) * (lit * 1.25 + uMoonCol * uMoonDir.y * 0.08), sill * det * body);
      col *= 1.0 - 0.45 * under * det * body;
      // the glass sits 0.22 m behind the wall: slide it along the view ray, what is left is the reveal
      vec3 V = normalize(vP - cameraPosition), T = vec3(n.z, 0.0, -n.x);
      float vn = max(-dot(V, n), 0.12);
      vec2 f2 = f + vec2(dot(V, T), V.y) / vn * 0.22 / cell, e = (half_ - abs(f2 - ctr)) * cell;
      float in2 = smoothstep(-px.x, px.x, e.x) * smoothstep(-px.y, px.y, e.y);
      vec3 reveal = alb * lit * (f2.y < ctr.y - half_.y ? 1.15 : f2.y > ctr.y + half_.y ? 0.3 : 0.55) + light * on * 0.12;
      // reflection: every pane leans a little, so the sky breaks up over the facade
      vec3 R = reflect(V, normalize(n + (vec3(h21(c + 1.3), h21(c + 2.7), h21(c + 4.1)) - 0.5) * 0.09));
      float cl = texture2D(uNoise, R.xz * 0.5 / (0.35 + abs(R.y))).r;
      vec3 sky = mix((uHorizon + uGlow) * 0.75, vec3(0.018, 0.026, 0.05) + uGlow * 0.25 * cl, smoothstep(-0.05, 0.5, R.y));
      float fres = 0.09 + 0.91 * pow(1.0 - vn, 4.0);
      // behind it: a room fading into the dark, or a lit one with a ceiling, a back wall and clutter
      float r3 = h21(c * 2.3 + seed * 41.0), yy = (f2.y - ctr.y) / half_.y * 0.5 + 0.5;
      float clutter = step(yy, 0.18 + 0.3 * texture2D(uNoise, vec2(f2.x * 0.35 + r3 * 7.0, r3)).r);
      vec3 room = mix(vec3(0.0035, 0.004, 0.005), light * (0.65 + 0.7 * yy) * (1.0 - 0.72 * clutter), on);
      // blinds and curtains at every height
      float drop = r3 < 0.42 ? 0.25 + 1.5 * fract(r3 * 9.7) : 0.0, slat = 0.82 + 0.18 * sin(f2.y * cell.y * 70.0) * (1.0 - smoothstep(0.02, 0.05, px.y));
      vec3 cloth = vec3(0.30, 0.28, 0.24) * slat * (lit * 0.55) + light * on * 0.55 * slat;
      room = mix(room, cloth, step(1.0 - drop, yy));
      vec3 pane = room + sky * fres;
      // frame, mullion and sash rail
      float mul = min(abs(f2.x - 0.5) * bay, r3 > 0.0 && fract(seed * 23.0) > 0.5 ? abs(yy - 0.55) * half_.y * 2.0 * cell.y : 9.0);
      float fr = max(1.0 - smoothstep(0.07, 0.07 + px.x, min(e.x, e.y)), 1.0 - smoothstep(0.032, 0.032 + px.x, mul));
      vec3 paint = mix(vec3(0.05, 0.052, 0.055), vec3(0.34, 0.33, 0.30), step(0.5, fract(seed * 31.0)));
      pane = mix(pane, paint * lit * 0.8, fr);
      // boarded up, more often near the street
      float brd = step(0.93 - 0.12 * step(vF.y, 5.0), h21(c * 3.1 + seed * 7.0)) * (1.0 - on);
      pane = mix(pane, vec3(0.20, 0.145, 0.085) * (0.6 + 0.6 * texture2D(uNoise, vec2(vF.x * 0.05 + r3, vF.y * 0.6)).r) * lit * (0.75 + 0.25 * step(0.03, abs(fract(yy * 3.0) - 0.5))), brd);
      vec3 near = mix(reveal, pane, in2);
      glass = mix(glass, near, det); light = mix(light, near, det);
    }
    // string courses, and a cornice with its shadow
    col *= 1.0 - 0.3 * smoothstep(0.06, 0.0, abs(f.y - 0.02)) * (1.0 - smoothstep(0.2, 0.6, w.y));
    col *= 1.0 + 0.5 * step(H - 0.6, vF.y);
    col *= 1.0 - 0.5 * det * step(vF.y, H - 0.6) * smoothstep(H - 1.25, H - 0.6, vF.y);
    col = mix(col, mix(glass, light, on), win);
    // the street lamps wash the lowest floors
    col += alb * vec3(1.0, 0.56, 0.24) * 0.34 * exp(-max(vP.y, 0.0) * 0.36) * step(0.25, fract(seed * 2.9));
  } else if (vB.z < 1.5) {
    float grime = texture2D(uNoise, vP.xz * 0.03 + seed).g;
    col = vec3(0.13, 0.13, 0.135) * (0.6 + 0.8 * grime) * (uMoonCol * moon * 0.30 + amb);
  } else {
    // street grid: carriageway, pavements, centre dashes, pools of sodium light at the lamps
    vec2 q = mod(vP.xz - uGridO + uGrid * 0.5, uGrid) - uGrid * 0.5;     // 0 on a street's centre line
    vec2 aq = abs(q);
    float road = min(aq.x, aq.y), walk = smoothstep(uStreet * 0.33, uStreet * 0.33 + 0.25, road);
    float nn = texture2D(uNoise, vP.xz * 0.05).r;
    vec3 alb = mix(vec3(0.055, 0.056, 0.06), vec3(0.19, 0.185, 0.175), walk) * (0.6 + 0.8 * nn);
    // the hospital's own block: car park bays, drive aisles, a kerbed island
    vec2 hb = abs(vP.xz - uGridO - uGrid * 0.5) - (uGrid * 0.5 - uStreet * 0.5);
    float own = step(max(hb.x, hb.y), 0.0);
    if (own > 0.5) {
      vec2 l = vP.xz - uGridO; float inb = smoothstep(2.2, 2.0, -max(hb.x, hb.y));
      alb = mix(vec3(0.062, 0.062, 0.066) * (0.55 + 0.9 * nn), alb, inb);
      float bx = abs(fract(l.x / 2.6) - 0.5) * 2.6, rowz = mod(l.y - 9.0, 17.0);
      float line = (1.0 - smoothstep(0.05, 0.09, bx)) * step(rowz, 5.0) + (1.0 - smoothstep(0.05, 0.09, abs(rowz - 5.0)));
      alb = mix(alb, vec3(0.5, 0.5, 0.47), clamp(line, 0.0, 1.0) * (1.0 - inb) * 0.65);
    }
    float along = aq.x < aq.y ? vP.z : vP.x;
    float dash = (1.0 - smoothstep(0.07, 0.16, road)) * step(0.5, fract(along / 6.0)) * step(uStreet * 0.5, max(aq.x, aq.y));
    alb = mix(alb, vec3(0.42, 0.36, 0.2), dash * 0.7);
    col = alb * (uMoonCol * moon * 0.30 + amb);
    vec2 lampCell = floor((vP.xz - uGridO) / uGrid);
    float alive = step(0.35, h21(lampCell + 3.0));
    float k = fract(along / 21.0) - 0.5;
    float pool = exp(-(k * k * 21.0 * 21.0 + pow(road - uStreet * 0.36, 2.0)) / 30.0) * alive;
    if (own > 0.5) { vec2 lp = mod(vP.xz - uGridO - vec2(6.0, 14.0), vec2(26.0, 34.0)) - 13.0; pool = exp(-dot(lp, lp) / 46.0) * 0.8; }
    col += alb * vec3(1.0, 0.52, 0.2) * pool * 1.7;
  }
  gl_FragColor = vec4(max(haze(col, vP), 0.0), 1.0);
}`;

// camera-facing sprites: 0 lamp or beacon glow, 1 smoke column lit by its fire, 2 police strobe, 3 searchlight
const SVS = /* glsl */`
attribute vec3 aC; attribute vec4 aS;    // centre (base for columns), [kind, width, height, seed]
varying vec2 vQ; varying vec4 vS; varying vec3 vP;
uniform float uTime;
void main(){
  vQ = uv; vS = aS;
  vec3 to = cameraPosition - aC; vec3 r = normalize(vec3(to.z, 0.0, -to.x)), u = vec3(0.0, 1.0, 0.0);
  if (aS.x < 0.5 || (aS.x > 1.5 && aS.x < 2.5)) { r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); }
  vec2 q = uv - vec2(0.5, aS.x > 0.5 && aS.x < 1.5 || aS.x > 2.5 ? 0.0 : 0.5);
  vec3 p = aC;
  if (aS.x > 2.5) {                      // the beam leans and sweeps
    float a = sin(uTime * 0.11 + aS.w * 6.3) * 0.55 + 0.12 * sin(uTime * 0.31 + aS.w);
    u = normalize(u + r * a); r = normalize(cross(u, normalize(to)));
    p += r * q.x * aS.y * (0.12 + 0.88 * uv.y) + u * q.y * aS.z;
  } else {
    if (aS.x > 0.5 && aS.x < 1.5) p.x += uv.y * uv.y * aS.z * 0.35;      // wind drift
    p += r * q.x * aS.y * (aS.x > 0.5 && aS.x < 1.5 ? 0.35 + 0.95 * uv.y : 1.0) + u * q.y * aS.z;
  }
  vP = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);
}`;
const SFS = COMMON + /* glsl */`
varying vec2 vQ; varying vec4 vS; varying vec3 vP;
void main(){
  // premultiplied output: rgb adds, a covers
  vec2 q = vQ - 0.5; float seed = vS.w;
  float far = exp(-length(vP - cameraPosition) * 0.0022);
  if (vS.x < 0.5) {
    float g = exp(-dot(q, q) * 60.0) + 0.25 * exp(-dot(q, q) * 14.0);
    g *= smoothstep(0.5, 0.3, length(q));
    float on = seed < 1.0 ? 1.0 : smoothstep(0.55, 0.75, sin(uTime * 2.1 + seed * 5.0));
    vec3 c = seed < 1.0 ? vec3(1.0, 0.55, 0.22) * 0.8 : vec3(1.0, 0.06, 0.03) * 1.6;
    gl_FragColor = vec4(c * g * on * far, 0.0);
  } else if (vS.x < 1.5) {
    float y = vQ.y;
    // billows: low-contrast noise stretched, warped sideways more the higher it climbs
    float wob = (texture2D(uNoise, vec2(seed * 3.0, y * 0.22 - uTime * 0.004)).r - 0.5) * 1.5 * y;
    vec2 p = vec2((vQ.x + wob) * 0.16 + seed, y * 0.42 - uTime * 0.0075);
    float n = texture2D(uNoise, p).g * 0.55 + texture2D(uNoise, p * 2.3 + vec2(0.31, -uTime * 0.006)).g * 0.45;
    n = clamp((n - 0.5) * 3.4 + 0.5, 0.0, 1.0);
    float body = smoothstep(0.42, 0.12, abs(q.x + wob * 0.55) + (0.5 - n) * 0.42) * smoothstep(1.0, 0.35, y) * smoothstep(0.0, 0.03, y);
    float a = clamp(body * (0.45 + 0.9 * n), 0.0, 0.9);
    float fl = 0.8 + 0.2 * sin(uTime * 9.0 + seed * 20.0) * sin(uTime * 5.3);
    vec3 c = (vec3(0.011, 0.010, 0.011) + uGlow * 0.10) * (0.35 + 1.1 * n) + vec3(1.0, 0.34, 0.07) * (exp(-y * 20.0) * 1.3 + exp(-y * 7.0) * 0.10) * fl * n;
    c = mix(c, haze(c, vP), 0.5);
    gl_FragColor = vec4(c * a, a);
  } else if (vS.x < 2.5) {
    float g = exp(-dot(q, q) * 30.0) * smoothstep(0.5, 0.3, length(q));
    float t = fract(uTime * 1.3 + seed), b = fract(t * 6.0);
    vec3 c = t < 0.5 ? vec3(1.0, 0.05, 0.03) : vec3(0.08, 0.2, 1.0);
    gl_FragColor = vec4(c * g * step(b, 0.55) * 0.9 * far, 0.0);
  } else {
    float x = abs(q.x) * 2.0;
    gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * 0.05 * pow(max(1.0 - x, 0.0), 1.5) * pow(max(1.0 - vQ.y, 0.0), 1.2) * far, 0.0);
  }
}`;

export class City {
  /**
   * level.map: { W, D, groundY, city: { seed, block: [x, z], street, radius, downtown: [x, z] } }.
   * The hospital's own block is the cell of the street grid around the map's centre, left empty.
   */
  constructor(level, sky) {
    const map = level.map;
    const C = { seed: 7, block: [84, 78], street: 15, radius: 460, downtown: [260, 200], ...(map.city || {}) };
    const g0 = map.groundY ?? 0, [bx, bz] = C.block, cx = map.W / 2, cz = map.D / 2, r = rng(C.seed);
    const grid = new THREE.Vector2(bx, bz), org = new THREE.Vector2(cx - bx / 2, cz - bz / 2);
    const boxes = [], sprites = [];
    const n = Math.ceil(C.radius / Math.min(bx, bz));
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const x0 = org.x + i * bx + C.street / 2, z0 = org.y + j * bz + C.street / 2, w = bx - C.street, d = bz - C.street;
      const mx = x0 + w / 2, mz = z0 + d / 2, dist = Math.hypot(mx - cx, mz - cz);
      if (dist > C.radius || (!i && !j)) continue;
      const near = Math.max(Math.abs(i), Math.abs(j)) === 1;
      const down = Math.exp(-(((mx - cx - C.downtown[0]) / 190) ** 2 + ((mz - cz - C.downtown[1]) / 190) ** 2));
      // power: most districts are dark, a few still run
      const power = r() < 0.45 ? 0.012 : 0.05 + 0.16 * r();
      const nx = down > 0.4 ? 2 : 2 + (r() < 0.5 ? 1 : 0), nz = 2;
      for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
        if (r() < (near ? 0.02 : 0.06)) continue;        // an empty lot
        const cw = w / nx, cd = d / nz, gap = 1 + r() * 2.5;
        const h = near ? 6.5 + r() * r() * 17 : 7 + r() * r() * 22 + down * (18 + r() * 75);
        const bw = cw - gap * (r() < 0.5 ? 1 : 2.4), bd = cd - gap;
        const x = x0 + cw * (a + 0.5), z = z0 + cd * (b + 0.5), seed = r();
        boxes.push({ x, z, w: bw, d: bd, y: g0, h, seed, lit: power, dist: Math.hypot(x - cx, z - cz) });
        // setbacks on towers, plant rooms and water tanks on the rest
        if (h > 34) {
          const k = 0.55 + r() * 0.2, h2 = h * (0.2 + r() * 0.3);
          boxes.push({ x, z, w: bw * k, d: bd * k, y: g0 + h, h: h2, seed, lit: power, dist: Math.hypot(x - cx, z - cz) - 0.01 });
          if (h > 55 || r() < 0.4) {
            boxes.push({ x, z, w: 0.7, d: 0.7, y: g0 + h + h2, h: 9 + r() * 8, seed: 0.9, lit: 0, dist: Math.hypot(x - cx, z - cz) - 0.02 });
            sprites.push([x, g0 + h + h2 + 9, z, 0, 9, 9, 1 + r() * 3]);
          }
        } else for (let q = 0; q < 2 + r() * 3; q++) {
          const s = 1.2 + r() * 3;
          boxes.push({ x: x + (r() - 0.5) * (bw - s - 1), z: z + (r() - 0.5) * (bd - s - 1), w: s, d: s * (0.6 + r() * 0.6), y: g0 + h, h: 0.9 + r() * 2.2, seed: 0.85, lit: 0, dist: Math.hypot(x - cx, z - cz) - 0.02 });
        }
      }
      // street furniture near enough to read: stalled cars, a patrol car still flashing
      if (dist < 230) {
        for (let q = 0; q < 9; q++) {
          const alongX = r() < 0.5, u = r() - 0.5, side = r() < 0.5 ? -1 : 1, off = C.street * (0.12 + r() * 0.16);
          const x = alongX ? mx + u * w : org.x + i * bx + side * off, z = alongX ? org.y + j * bz + side * off : mz + u * d;
          const L = 4.4, Wd = 1.8, sd = 0.8 + r() * 0.15, dc = Math.hypot(x - cx, z - cz);
          boxes.push({ x, z, w: alongX ? L : Wd, d: alongX ? Wd : L, y: g0 + 0.25, h: 0.65, seed: sd, lit: 0, dist: dc, car: true });
          boxes.push({ x, z, w: alongX ? L * 0.5 : Wd * 0.86, d: alongX ? Wd * 0.86 : L * 0.5, y: g0 + 0.9, h: 0.5, seed: sd, lit: 0, dist: dc - 0.01, car: true });
          if (r() < 0.06) sprites.push([x, g0 + 1.7, z, 2, 6, 6, r()]);
        }
        for (let q = -1; q <= 1; q++) if (r() < 0.55) {
          // a street lamp: pole on the pavement, arm over the road, head, glow
          const x = mx + q * 21, zl = org.y + j * bz + C.street * 0.36, zp = zl + 1.5, dc = Math.hypot(x - cx, zl - cz);
          boxes.push({ x, z: zp, w: 0.16, d: 0.16, y: g0, h: 7.7, seed: 0.9, lit: 0, dist: dc }, { x, z: zl + 0.75, w: 0.1, d: 1.5, y: g0 + 7.6, h: 0.1, seed: 0.9, lit: 0, dist: dc },
            { x, z: zl - 0.1, w: 0.3, d: 0.75, y: g0 + 7.5, h: 0.16, seed: 0.9, lit: 0, dist: dc });
          sprites.push([x, g0 + 7.4, zl - 0.1, 0, 3, 3, r() * 0.9]);
        }
      }
    }
    // the hospital's car park: abandoned cars, two ambulances nose to tail by the bay
    for (let q = 0; q < 46; q++) {
      const x = org.x + C.street / 2 + 3 + Math.floor(r() * (bx - C.street - 6) / 2.6) * 2.6, z = org.y + 11.5 + Math.floor(r() * 5) * 17 + (r() - 0.5) * 0.5;
      if ((x > -2 && x < map.W + 2 && z > 10 && z < map.D + 2) || z > org.y + bz - C.street / 2 - 3) continue;
      const sd = 0.8 + r() * 0.045, dc = Math.hypot(x - cx, z - cz);
      boxes.push({ x, z, w: 1.8, d: 4.3, y: g0 + 0.25, h: 0.65, seed: sd, lit: 0, dist: dc, car: true }, { x, z: z + 0.2, w: 1.55, d: 2.2, y: g0 + 0.9, h: 0.5, seed: sd, lit: 0, dist: dc - 0.01, car: true });
    }
    for (const [x, z, w, h, y = 12] of C.fires || [[170, -70, 24, 120], [-150, 40, 30, 150], [40, 190, 20, 110], [-70, -190, 28, 140]]) {
      const sd = r(); sprites.push([cx + x, g0 + y, cz + z, 1, w, h, sd], [cx + x, g0 + y + 5, cz + z, 0, w * 2.6, w * 2.0, sd * 0.9]);
    }
    for (const [x, z] of C.beams || [[330, 40], [-150, 330]]) sprites.push([cx + x, g0 + 10, cz + z, 3, 60, 380, r()]);
    boxes.sort((a, b) => b.dist - a.dist);

    const pos = [], nrm = [], uv = [], at = [], idx = [];
    const quad = (p, nn, uvs, A) => { const b = pos.length / 3; for (let k = 0; k < 4; k++) { pos.push(...p[k]); nrm.push(...nn); uv.push(...uvs[k]); at.push(...A); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    // the street, in tiles: the depth clamp is per vertex, so one huge quad would bend its near part
    // toward the camera. Inside the map only the cells outside the building get ground
    const O4 = [[0, 0], [0, 0], [0, 0], [0, 0]], flat = (x0, z0, x1, z1) => quad([[x0, g0 - 0.02, z1], [x1, g0 - 0.02, z1], [x1, g0 - 0.02, z0], [x0, g0 - 0.02, z0]], [0, 1, 0], O4, [0, 0, 2, 0]);
    const cuts = (n) => { const a = [0, n]; for (let q = 16, s = 16; q < 900; s *= 1.35, q += s) { a.push(n + q); a.unshift(-q); } return a; };
    const xs = cuts(map.W), zs = cuts(map.D);
    for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < xs.length; i++) if (xs[i] !== 0 || zs[j] !== 0) flat(xs[i], zs[j], xs[i + 1], zs[j + 1]);
    for (let z = 0; z < map.D; z++) for (let x = 0; x < map.W; x++) {
      if (level.capAt(x, z) > g0 + 0.01) continue;
      const a = x; while (x + 1 < map.W && level.capAt(x + 1, z) <= g0 + 0.01) x++;
      flat(a, z, x + 1, z + 1);
    }
    for (const b of boxes) {
      const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, y0 = b.y, y1 = b.y + b.h;
      const plain = b.car || b.seed === 0.85 || b.seed === 0.9;
      const A = [b.seed, plain ? 0 : b.h, 0, b.lit], uw = (L) => [[-L / 2, 0], [L / 2, 0], [L / 2, b.h], [-L / 2, b.h]];
      const side = (p, nn, L) => quad(p, nn, plain ? uw(L).map(([u, v]) => [u, v]) : uw(L), A);
      side([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], b.w);
      side([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], b.w);
      side([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], b.d);
      side([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], b.d);
      quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], [b.seed, b.h, 1, 0]);
    }
    const U = sky.uniforms, uniforms = { uNoise: SHARED.uNoise, uTime: SHARED.uTime, uMoonDir: U.uMoonDir, uMoonCol: U.uMoonCol, uHorizon: U.uHorizon, uGlow: U.uGlow, uGrid: { value: grid }, uGridO: { value: org }, uStreet: { value: C.street } };
    const F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', F(pos, 3)); geo.setAttribute('normal', F(nrm, 3)); geo.setAttribute('uv', F(uv, 2)); geo.setAttribute('aB', F(at, 4));
    geo.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
    const solid = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms }));
    solid.renderOrder = -900;

    const sp = [], sc = [], su = [], ss = [], si = [];
    sprites.sort((a, b) => Math.hypot(b[0] - cx, b[2] - cz) - Math.hypot(a[0] - cx, a[2] - cz));
    for (const [x, y, z, k, w, h, seed] of sprites) {
      const b = sp.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { sp.push(x, y, z); sc.push(x, y, z); su.push(u, v); ss.push(k, w, h, seed); }
      si.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', F(sp, 3)); sg.setAttribute('aC', F(sc, 3)); sg.setAttribute('uv', F(su, 2)); sg.setAttribute('aS', F(ss, 4)); sg.setIndex(si);
    const glow = new THREE.Mesh(sg, new THREE.ShaderMaterial({
      vertexShader: SVS, fragmentShader: SFS, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    glow.renderOrder = -800;
    this.group = new THREE.Group(); this.group.name = 'city';
    for (const m of [solid, glow]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; this.group.add(m); }
  }
}
