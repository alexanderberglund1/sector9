// Procedural audio: every sound is synthesized into AudioBuffers at startup
// (several random variants each), then played through HRTF panners with distance
// attenuation, occlusion low-pass and a shared convolution reverb whose send
// follows the size of the room the listener is in.

const SR = 44100;
const rnd = (a, b) => a + Math.random() * (b - a);

// ------------------------------------------------------------------ tiny DSP kit
function biquad(type, f, q = 0.707, gainDb = 0) {
  const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q), A = Math.pow(10, gainDb / 40);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
  else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
  else if (type === 'bp') { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
  else { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a1 = -2 * c; a2 = 1 - a / A; } // peak
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const mk = (dur) => new Float32Array(Math.max(1, Math.floor(dur * SR)));
function normalize(d, peak = 0.9) { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d; }
function fadeEdges(d, inS = 0.002, outS = 0.01) {
  const a = Math.floor(inS * SR), b = Math.floor(outS * SR);
  for (let i = 0; i < a && i < d.length; i++) d[i] *= i / a;
  for (let i = 0; i < b && i < d.length; i++) d[d.length - 1 - i] *= i / b;
  return d;
}
let _brown = 0;
const brown = () => { _brown = (_brown + (Math.random() * 2 - 1) * 0.02) * 0.998; return _brown * 3.5; };

// ------------------------------------------------------------------ generators
function gunshot(p) {
  const d = mk(p.tail + 0.1);
  const crackHP = biquad('hp', p.crackF), bodyLP = biquad('lp', p.bodyF, 0.9), tailLP = biquad('lp', p.tailF, 0.6), tailLP2 = biquad('lp', p.tailF * 0.5, 0.6);
  let ph = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    const crack = crackHP(n) * Math.exp(-t / 0.004) * p.crack;
    const body = bodyLP(n) * Math.exp(-t / p.bodyT) * p.body;
    const f = p.thumpF * (0.35 + 0.65 * Math.exp(-t / 0.03));
    ph += 2 * Math.PI * f / SR;
    const thump = Math.sin(ph) * Math.exp(-t / p.thumpT) * p.thump;
    const tail = tailLP2(tailLP(n)) * Math.exp(-t / (p.tail * 0.32)) * p.tailAmt * Math.min(1, t / 0.01);
    d[i] = Math.tanh((crack + body + thump + tail) * p.drive);
  }
  return fadeEdges(normalize(d, 0.95), 0.0003, 0.05);
}

function click(o = {}) {
  const dur = o.dur || 0.06;
  const d = mk(dur);
  const bp = biquad('bp', o.f || 3200, o.q || 4), bp2 = biquad('bp', (o.f || 3200) * 0.37, 6), lp = biquad('lp', 9000);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    const tr = Math.exp(-t / (o.decay || 0.006));
    d[i] = lp(bp(n) * tr * 1.0 + bp2(n) * Math.exp(-t / ((o.decay || 0.006) * 2.5)) * (o.low ?? 0.6));
    if (o.second && t > o.second) { const t2 = t - o.second; d[i] += bp(n) * Math.exp(-t2 / 0.005) * 0.7; }
  }
  return fadeEdges(normalize(d, o.vol || 0.7), 0.0002, 0.005);
}

function metalRing(freqs, dur, o = {}) {
  const d = mk(dur);
  const phs = freqs.map(() => Math.random() * 6.28);
  const hp = biquad('hp', 400);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    let v = 0;
    freqs.forEach((f, k) => { v += Math.sin(phs[k] + 2 * Math.PI * f * t) * Math.exp(-t / (o.decay || 0.15) * (1 + k * 0.4)) / (1 + k * 0.6); });
    v += (Math.random() * 2 - 1) * Math.exp(-t / 0.003) * (o.hit ?? 0.8);
    d[i] = hp(v);
  }
  return fadeEdges(normalize(d, o.vol || 0.6), 0.0002, 0.01);
}

/** a round into a polycarbonate riot shield: a hard plastic crack over a hollow, boomy knock */
function shieldKnock() {
  const d = mk(0.26);
  const crack = biquad('bp', rnd(2600, 3600), 2.5), body = biquad('bp', rnd(380, 520), 5), box = biquad('lp', rnd(160, 210), 0.8);
  const f = rnd(410, 520), ph = Math.random() * 6.28;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    d[i] = crack(n) * Math.exp(-t / 0.004) * 1.4 + body(n) * Math.exp(-t / 0.035) * 1.2 + box(n) * Math.exp(-t / 0.05) * 2.2
      + Math.sin(ph + 2 * Math.PI * f * t) * Math.exp(-t / 0.045) * 0.35;
  }
  return fadeEdges(normalize(d, 0.75), 0.0002, 0.01);
}

/** the shield giving way: a split, then plastic shards clattering down */
function shieldBreak() {
  const d = mk(0.9);
  const crack = biquad('hp', 1800), low = biquad('lp', 600, 0.8);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    d[i] = crack(n) * Math.exp(-t / 0.02) * 1.3 + low(n) * Math.exp(-t / 0.08) * 1.5;
  }
  // shards: short bright ticks scattered over the tail, thinning out
  for (let k = 0; k < 26; k++) {
    const t0 = 0.05 + Math.pow(Math.random(), 1.6) * 0.8, f = rnd(1800, 4800), a = rnd(0.15, 0.5) * (1 - t0);
    const bp = biquad('bp', f, 6), i0 = Math.floor(t0 * SR);
    for (let i = 0; i < 0.03 * SR && i0 + i < d.length; i++) d[i0 + i] += bp(Math.random() * 2 - 1) * Math.exp(-i / SR / 0.006) * a * 3;
  }
  return fadeEdges(normalize(d, 0.85), 0.0002, 0.05);
}

function impact(kind) {
  if (kind === 'metal') return metalRing([rnd(1800, 2600), rnd(3400, 4200), rnd(5100, 6100), rnd(900, 1200)], 0.35, { decay: 0.09, vol: 0.55 });
  const d = mk(0.18);
  const lp = biquad('lp', kind === 'flesh' ? 900 : kind === 'wood' ? 1800 : 3200, 0.8), lp2 = biquad('lp', 260, 0.9);
  let ph = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    ph += 2 * Math.PI * (kind === 'flesh' ? 110 : 180) * (0.5 + 0.5 * Math.exp(-t / 0.02)) / SR;
    let v = lp(n) * Math.exp(-t / (kind === 'flesh' ? 0.03 : 0.012)) + Math.sin(ph) * Math.exp(-t / 0.025) * 0.5;
    if (kind === 'flesh') v += lp2(n) * Math.exp(-t / 0.06) * 1.2 * (1 + Math.sin(t * 380) * 0.5);
    if (kind === 'concrete' || kind === 'floor') v += (Math.random() < 0.002 ? (Math.random() * 2 - 1) * 2 : 0) * Math.exp(-t / 0.08); // grit
    d[i] = v;
  }
  return fadeEdges(normalize(d, 0.75), 0.0002, 0.02);
}

/** source-filter "voice": jittered glottal pulse train through formant resonators */
function voice(o) {
  const d = mk(o.dur);
  const forms = o.formants.map(([f, q, g]) => ({ f: biquad('bp', f, q), g }));
  const hp = biquad('hp', 70), lp = biquad('lp', o.lp || 4500);
  let ph = 0, jit = 0, amp = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, k = t / o.dur;
    jit += ((Math.random() * 2 - 1) * 0.6 - jit * 0.02);
    const f0 = o.f0(k) * (1 + jit * o.jitter) * (1 + Math.sin(t * o.vibF * 6.28) * o.vib);
    ph += f0 / SR;
    if (ph > 1) ph -= 1;
    // LF-ish glottal pulse + aspiration noise + vocal-fry gating
    const g = Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 3) - 0.4 + (ph < 0.08 ? -1.6 * (1 - ph / 0.08) : 0);
    const fry = o.fry ? (Math.sin(t * 6.28 * o.fry) > -0.2 ? 1 : 0.25) : 1;
    const noise = (Math.random() * 2 - 1) * o.breath;
    const src = (g * (1 - o.breath) + noise) * fry;
    amp += (o.env(k) - amp) * 0.01;
    let v = 0;
    for (const fm of forms) v += fm.f(src) * fm.g;
    d[i] = Math.tanh(lp(hp(v)) * amp * (o.drive || 3));
  }
  return fadeEdges(normalize(d, o.vol || 0.8), 0.01, 0.06);
}

const env = (a, s, r) => (k) => (k < a ? k / a : k > 1 - r ? Math.max(0, (1 - k) / r) : 1) * (s ?? 1);

function groan(deep = 1) {
  const base = rnd(70, 110) / deep;
  const sh = Math.random();
  return voice({
    dur: rnd(1.2, 2.4), f0: (k) => base * (1 + Math.sin(k * 3.1 + sh * 6) * 0.18 - k * 0.15), jitter: 0.08, vib: 0.03, vibF: rnd(3, 6),
    breath: 0.45, fry: rnd(18, 34), formants: [[rnd(450, 650) / Math.sqrt(deep), 4, 1], [rnd(900, 1200) / Math.sqrt(deep), 5, 0.6], [2500, 7, 0.25]],
    env: env(0.15, 1, 0.35), drive: 4, lp: 3200, vol: 0.75,
  });
}
/** a groan through a throat full of water: the voice breaks up in bubbles */
function gurgle() {
  const base = rnd(58, 82), dur = rnd(1.3, 2.1);
  const d = voice({ dur, f0: (k) => base * (1.12 - k * 0.3 + Math.sin(k * 9) * 0.06), jitter: 0.12, vib: 0.05, vibF: rnd(4, 7), breath: 0.5, fry: rnd(14, 22), formants: [[rnd(330, 430), 4, 1], [rnd(720, 900), 5, 0.6], [1900, 7, 0.2]], env: env(0.12, 1, 0.4), drive: 4, lp: 1900, vol: 0.8 });
  const n = Math.round(dur * rnd(15, 21)), bub = Array.from({ length: n }, (_, i) => [(i + Math.random()) / n * dur * 0.94, rnd(210, 620), rnd(0.014, 0.034), rnd(0.25, 0.6)]);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR; let g = 1, b = 0;
    for (const [t0, f, dc, v] of bub) { const u = t - t0; if (u <= 0 || u > dc * 6) continue; const e = Math.exp(-u / dc); g -= 0.55 * e; b += Math.sin(6.283 * (f + f * u * 6) * u) * e * v; }   // each bubble closes the throat for a moment, then pops
    d[i] = d[i] * Math.max(0.12, g) + b * 0.34 * Math.min(1, t * 8) * Math.min(1, (d.length / SR - t) * 5);
  }
  return fadeEdges(normalize(d, 0.8), 0.01, 0.1);
}
function snarl() {
  const base = rnd(120, 180);
  return voice({
    dur: rnd(0.5, 0.9), f0: (k) => base * (1.2 - k * 0.4), jitter: 0.12, vib: 0.05, vibF: 9, breath: 0.6, fry: rnd(30, 45),
    formants: [[rnd(600, 800), 3, 1], [rnd(1300, 1700), 4, 0.8], [2800, 6, 0.4]], env: env(0.05, 1, 0.5), drive: 6, vol: 0.85,
  });
}
function scream(female = true) {
  const base = female ? rnd(480, 620) : rnd(250, 320);
  return voice({
    dur: rnd(1.6, 2.2), f0: (k) => base * (0.8 + 0.4 * Math.min(1, k * 4) - k * 0.2), jitter: 0.05, vib: 0.06, vibF: 7, breath: 0.35, fry: 0,
    formants: [[900, 3, 1], [1600, 4, 0.9], [3000, 5, 0.6], [4200, 6, 0.3]], env: env(0.06, 1, 0.3), drive: 8, lp: 7000, vol: 0.95,
  });
}
function roar() {
  const base = rnd(55, 70);
  return voice({
    dur: 2.4, f0: (k) => base * (0.9 + 0.5 * Math.sin(k * Math.PI)), jitter: 0.15, vib: 0.04, vibF: 5, breath: 0.55, fry: 22,
    formants: [[350, 3, 1], [800, 3, 0.9], [1900, 4, 0.5]], env: env(0.1, 1, 0.3), drive: 9, lp: 2600, vol: 1,
  });
}
function grunt() {
  const base = rnd(100, 130);
  return voice({ dur: rnd(0.22, 0.35), f0: (k) => base * (1.1 - k * 0.3), jitter: 0.04, vib: 0, vibF: 1, breath: 0.4, fry: 0,
    formants: [[550, 5, 1], [1100, 6, 0.5], [2400, 8, 0.2]], env: env(0.08, 1, 0.5), drive: 3, vol: 0.6 });
}

/** a leg pushed through knee-deep water: a rush that opens and closes, then loose drops */
function slosh(dur, heavy = 1) {
  const d = mk(dur + 0.25), lo = biquad('lp', 420 / Math.sqrt(heavy), 0.8), mid = biquad('bp', 900 / heavy, 0.9), hi = biquad('bp', 3400, 0.8);
  const bub = Array.from({ length: 7 + heavy * 4 | 0 }, () => [Math.random() * dur * 0.9, rnd(260, 1100) / Math.sqrt(heavy), rnd(0.012, 0.035)]);
  let wob = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1, k = Math.min(1, t / dur), env = Math.sin(Math.PI * Math.pow(k, 0.6)) ** 1.5;
    wob += (Math.random() - 0.5 - wob) * 0.004;
    let v = lo(n) * env * 2.4 + mid(n) * env * (1 + wob * 12) * 1.1 + hi(n) * env * env * 0.35;
    for (const [t0, f, dc] of bub) { const u = t - t0; if (u > 0 && u < dc * 6) v += Math.sin(6.283 * (f + f * u * 7) * u) * Math.exp(-u / dc) * 0.16; }
    d[i] = v;
  }
  return fadeEdges(normalize(d, 0.55), 0.004, 0.08);
}

/** something small and fast entering the water: a slap, then the cavity closing behind it */
function plunk(size) {
  const d = mk(0.3), bp = biquad('bp', 2600, 0.7), f0 = rnd(480, 720) / (0.55 + size * 0.45), f1 = rnd(1.5, 2.2);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1, u = t - 0.022;
    d[i] = bp(n) * Math.exp(-t / (0.012 + 0.03 * size)) * 0.9 * size + (u > 0 ? Math.sin(6.283 * f0 * (1 + f1 * u * 5) * u) * Math.exp(-u / 0.045) * 0.7 : 0);
  }
  return fadeEdges(normalize(d, 0.55), 0.0005, 0.04);
}

function footstep(surface, heavy = 1) {
  const d = mk(0.16);
  const lp = biquad('lp', surface === 'metal' ? 4000 : surface === 'wet' ? 2400 : 1500, 0.9), lp2 = biquad('lp', 180 / heavy, 0.7);
  const bp = biquad('bp', rnd(2400, 3200), 5);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    const heel = Math.exp(-t / 0.012), toe = t > 0.035 ? Math.exp(-(t - 0.035) / 0.02) * 0.6 : 0;
    let v = lp(n) * (heel + toe) * 0.6 + lp2(n) * Math.exp(-t / 0.03) * 2 * heavy;
    if (surface === 'metal') v += bp(n) * Math.exp(-t / 0.04) * 0.6;
    if (surface === 'wet') v += biquad('bp', 1200, 2)(n) * 0 + (Math.random() * 2 - 1) * Math.exp(-t / 0.05) * 0.25 * (Math.sin(t * 900) > 0.6 ? 1 : 0.2);
    d[i] = v;
  }
  return fadeEdges(normalize(d, 0.5), 0.0005, 0.02);
}

function explosion() {
  const d = mk(3.2);
  const lp = biquad('lp', 1400, 0.7), lp2 = biquad('lp', 90, 0.8), tail = biquad('lp', 400, 0.6);
  let ph = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    ph += 2 * Math.PI * (55 * (0.4 + 0.6 * Math.exp(-t / 0.15))) / SR;
    const v = lp(n) * Math.exp(-t / 0.07) * 1.5 + lp2(n) * Math.exp(-t / 0.5) * 5 + Math.sin(ph) * Math.exp(-t / 0.35) * 1.4 + tail(n) * Math.exp(-t / 0.9) * 0.8;
    d[i] = Math.tanh(v * 1.6);
  }
  return fadeEdges(normalize(d, 1), 0.0002, 0.2);
}

function swish() {
  const d = mk(0.22);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, k = t / 0.22;
    const f = biquad('bp', 600 + 2400 * Math.sin(k * Math.PI), 1.5);
    d[i] = (Math.random() * 2 - 1) * Math.sin(k * Math.PI) ** 2;
  }
  const bp = biquad('bp', 1600, 0.9);
  for (let i = 0; i < d.length; i++) d[i] = bp(d[i]);
  return fadeEdges(normalize(d, 0.5));
}

function heartbeat() {
  const d = mk(0.9);
  const lp = biquad('lp', 70, 1);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR;
    const p = (t < 0.12 ? Math.sin(t / 0.12 * Math.PI) : 0) + (t > 0.25 && t < 0.35 ? 0.7 * Math.sin((t - 0.25) / 0.1 * Math.PI) : 0);
    d[i] = lp((Math.random() * 2 - 1) * 0.3 + p * Math.sin(t * 2 * Math.PI * 48));
  }
  return normalize(d, 0.8);
}

function loopNoise(dur, fn) {
  const d = mk(dur);
  for (let i = 0; i < d.length; i++) d[i] = fn(i / SR, Math.random() * 2 - 1);
  // crossfade loop seam
  const x = Math.floor(0.3 * SR);
  for (let i = 0; i < x; i++) { const a = i / x; d[i] = d[i] * a + d[d.length - x + i] * (1 - a); }
  return normalize(d.subarray(0, d.length - x), 0.6);
}

// rain in the open: a broad hiss with thousands of small near drops in it
function rainLoop() {
  const hp = biquad('hp', 700, 0.5), lp = biquad('lp', 7800, 0.5), low = biquad('lp', 420, 0.5), pat = biquad('bp', 3100, 1.1), plop = biquad('bp', 900, 3); let e = 0, p = 0;
  return loopNoise(11, (t, n) => { e *= 0.985; p *= 0.9965; if (Math.random() < 0.0035) e += 0.25 + Math.random() * 0.75; if (Math.random() < 0.0004) p += 0.5 + Math.random(); return lp(hp(n)) * (0.5 + 0.06 * Math.sin(t * 1.14) + 0.04 * Math.sin(t * 2.86)) + low(n) * 0.5 + pat(n) * e * 0.75 + plop(n) * p * 0.8; });
}
// the same rain from under a roof: drumming on sheet metal overhead
function rainRoof() {
  const lp = biquad('lp', 900, 0.6), a = biquad('bp', 340, 4), b = biquad('bp', 780, 5), c = biquad('bp', 1500, 3); let e = 0, k = 0;
  return loopNoise(9, (t, n) => { e *= 0.992; k *= 0.975; if (Math.random() < 0.0022) e += Math.random(); if (Math.random() < 0.002) k += Math.random(); return lp(n) * 0.5 + a(n) * e * 1.5 + b(n) * e * 0.9 + c(n) * k * 0.7; });
}

// thunder: near, a crack torn open and a long roll; far, only the roll
function thunder(near) {
  const dur = near ? rnd(5.5, 7) : rnd(6, 9), d = mk(dur), lo = biquad('lp', near ? 150 : 95, 0.7), lo2 = biquad('lp', near ? 420 : 190, 0.6), mid = biquad('bp', 900, 0.5), hi = biquad('hp', 1800, 0.6);
  const rolls = Array.from({ length: near ? 9 : 7 }, (_, i) => [(near ? 0.05 : 0.4) + i * dur * 0.085 + rnd(0, 0.5), rnd(0.25, 0.9), rnd(0.4, 1) * (1 - i * 0.075)]), cr = Array.from({ length: 7 }, () => [rnd(0, 0.34), rnd(0.01, 0.05), rnd(0.4, 1)]); let b = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1; b = b * 0.996 + n * 0.09; let e = 0, c = 0; for (const [t0, l, a] of rolls) { const u = t - t0; if (u > 0) e += a * Math.min(1, u / (near ? 0.03 : 0.22)) * Math.exp(-u / l); }
    if (near && t < 0.9) for (const [t0, l, a] of cr) { const u = t - t0; if (u > 0) c += a * Math.exp(-u / l); }
    d[i] = Math.tanh((lo(b * 3) * 2.2 + lo2(n) * 0.55) * e * 1.5 + (mid(n) * 0.9 + hi(n) * 0.5) * c * 0.8);
  }
  return fadeEdges(normalize(d, 0.95), near ? 0.001 : 0.15, 1.2);
}
// a swell running into a quay wall: a dull slap, the rush up, and the water falling back
function surf() {
  const dur = rnd(1.9, 2.6), d = mk(dur), lp = biquad('lp', 240, 0.8), bp = biquad('bp', 620, 0.6), hi = biquad('bp', 2600, 0.5), h2 = biquad('hp', 3200, 0.5);
  for (let i = 0; i < d.length; i++) { const t = i / SR, n = Math.random() * 2 - 1, a = Math.min(1, t / 0.03) * Math.exp(-t / 0.16), r = Math.min(1, t / 0.18) * Math.exp(-Math.max(0, t - 0.18) / 0.5), f = Math.exp(-(((t - dur * 0.52) / 0.38) ** 2)); d[i] = lp(n) * a * 4 + bp(n) * (a * 0.6 + r * 0.9) + hi(n) * r * 0.55 + h2(n) * f * 0.22 * (0.6 + 0.4 * Math.random()); }
  return fadeEdges(normalize(d, 0.75), 0.002, 0.25);
}
// wind round steel: a low push that swells, with a whistle that comes and goes in the lashings
function windLoop() {
  const a = biquad('bp', 170, 0.7), b = biquad('bp', 420, 1.6), c = biquad('bp', 1180, 16), TAU = 6.28318; return loopNoise(16.3, (t, n) => { const g = 0.55 + 0.25 * Math.sin(TAU * t / 8) + 0.2 * Math.sin(TAU * t * 3 / 16 + 1); return a(n) * 2.2 * g + b(n) * 1.1 * g * g + c(n) * 0.9 * Math.max(0, g - 0.62); });
}
// a bell buoy, rocked by the swell: four clappers, never in time
function bell() {
  const dur = 4.5, d = mk(dur), f0 = rnd(505, 535), P = [[1, 1, 1.9], [0.5, 0.5, 2.6], [1.19, 0.5, 1.3], [2.0, 0.55, 0.9], [2.74, 0.3, 0.55], [3.9, 0.16, 0.3]], hits = [[0, 1], [rnd(0.7, 1.3), rnd(0.3, 0.7)]];
  for (let i = 0; i < d.length; i++) { const t = i / SR; for (const [t0, v] of hits) { const u = t - t0; if (u < 0) continue; for (const [r, a, l] of P) d[i] += Math.sin(6.28318 * f0 * r * u) * a * v * Math.exp(-u / l); d[i] += (Math.random() * 2 - 1) * 0.5 * v * Math.exp(-u / 0.006); } }
  return fadeEdges(normalize(d, 0.7), 0.0005, 0.6);
}

// zone power cut: a breaker drops, arcs crackle in time with the lamp stutter, the mains hum winds down
function powerDown() {
  const d = mk(1.8), lp = biquad('lp', 180, 0.8), bp = biquad('bp', 2400, 2.5), hp = biquad('hp', 1200);
  let ph = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    const clunk = lp(n) * Math.exp(-t / 0.05) * 2.2 + Math.sin(2 * Math.PI * 70 * t) * Math.exp(-t / 0.09) * 1.2;
    let arc = 0;
    for (const a of [0.07, 0.17, 0.23]) if (t > a && t < a + 0.05) arc += bp(n) * Math.exp(-(t - a) / 0.012) * 1.4 + hp(n) * Math.exp(-(t - a) / 0.004);
    const f = 100 * (0.25 + 0.75 * Math.exp(-t / 0.5));
    ph += 2 * Math.PI * f / SR;
    const hum = (Math.sin(ph) * 0.5 + Math.sin(ph * 2) * 0.25 + Math.sin(ph * 3) * 0.12) * Math.exp(-t / 0.45) * 0.5;
    d[i] = Math.tanh(clunk + arc + hum);
  }
  return fadeEdges(normalize(d, 0.9), 0.0005, 0.2);
}
// power back: the breaker closes, ballasts tick as the tubes strike, and the hum swells in
function powerUp() {
  const d = mk(2.0), lp = biquad('lp', 200, 0.8), bp = biquad('bp', 3200, 3);
  let ph = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, n = Math.random() * 2 - 1;
    const clunk = lp(n) * Math.exp(-t / 0.045) * 2 + Math.sin(2 * Math.PI * 85 * t) * Math.exp(-t / 0.08);
    let tick = 0;
    for (const a of [0.24, 0.3, 0.45, 0.66, 0.71]) if (t > a && t < a + 0.03) tick += bp(n) * Math.exp(-(t - a) / 0.004) * 1.2;
    const f = 100 * (1 - 0.18 * Math.exp(-Math.max(0, t - 0.65) / 0.25));
    ph += 2 * Math.PI * f / SR;
    const env = t < 0.65 ? 0 : Math.min(1, (t - 0.65) / 0.5) * Math.exp(-Math.max(0, t - 1.3) / 0.35);
    const hum = (Math.sin(ph) * 0.5 + Math.sin(ph * 2) * 0.28 + Math.sin(ph * 3) * 0.14) * env * 0.45;
    d[i] = Math.tanh(clunk + tick + hum);
  }
  return fadeEdges(normalize(d, 0.85), 0.0005, 0.2);
}
function ventilation() {
  const lp = biquad('lp', 220, 0.6), lp2 = biquad('lp', 900, 0.5), pk = biquad('peak', 120, 4, 9);
  return loopNoise(9, (t, n) => pk(lp(n) * (0.8 + 0.2 * Math.sin(t * 0.7 * 6.28)) + lp2(n) * 0.08) + Math.sin(t * 2 * Math.PI * 59) * 0.03);
}
// title-screen bed: a low detuned drone that swells and recedes, a cold high partial that bends
// in and out of tune, a breath of wind, and a far metallic toll every eight seconds. 16 s loop;
// every partial and LFO completes whole cycles in it, so the seam is clean before the crossfade.
function menuDrone() {
  const T = 16, lp = biquad('lp', 380, 0.7), lp2 = biquad('lp', 1400, 0.5), bp = biquad('bp', 900, 6), bpw = biquad('bp', 520, 0.9);
  const TAU = Math.PI * 2;
  let s1 = 0, s2 = 0, s3 = 0;
  return loopNoise(T + 0.3, (t, n) => {
    const sw = 0.62 + 0.38 * Math.sin(TAU * t / 16 - 1.2);                      // slow swell
    const sw2 = 0.5 + 0.5 * Math.sin(TAU * t / 8 + 0.4);
    s1 = (s1 + 41.25 / SR) % 1; s2 = (s2 + 41.5 / SR) % 1; s3 = (s3 + 61.875 / SR) % 1;
    const saw = (p) => 2 * p - 1;
    const low = lp(saw(s1) * 0.5 + saw(s2) * 0.5 + saw(s3) * 0.32) * sw;          // detuned fifth, filtered dark
    const sub = Math.sin(TAU * 27.5 * t) * 0.55 * sw;
    const bend = Math.sin(TAU * t / 16) * 1.5;                                     // the high voice drifts sharp and flat
    const high = (Math.sin(TAU * (466.25 + bend) * t) * 0.6 + Math.sin(TAU * (699.375 + bend * 1.5) * t) * 0.25) * 0.05 * sw2 * (0.5 + 0.5 * Math.sin(TAU * t / 4));
    const wind = bpw(n) * 0.22 * (0.6 + 0.4 * Math.sin(TAU * t / 16 * 3 + 1));
    const tt = t % 8, toll = tt < 4 ? bp(n * Math.exp(-tt * 40)) * 2 + (Math.sin(TAU * 196 * t) * 0.6 + Math.sin(TAU * 523.125 * t) * 0.25 + Math.sin(TAU * 737.5 * t) * 0.12) * Math.exp(-tt * 1.1) * 0.22 : 0;
    return lp2(low * 0.9 + sub) + high + wind + toll * (Math.floor(t / 8) % 2 ? 0.55 : 1);
  });
}
function uiTick() { return click({ f: 2400, decay: 0.006, low: 0.4, dur: 0.05, vol: 0.4 }); }
function uiSelect() {
  const d = mk(0.5), lp = biquad('lp', 600, 0.8);
  for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = lp(Math.random() * 2 - 1) * Math.exp(-t * 18) * 0.8 + Math.sin(2 * Math.PI * 82 * t) * Math.exp(-t * 7) * 0.9 + Math.sin(2 * Math.PI * 1240 * t) * Math.exp(-t * 30) * 0.15; }
  return fadeEdges(normalize(d, 0.8), 0.0005, 0.08);
}
function hum() {
  return loopNoise(4.3, (t, n) => {
    const h = Math.sin(t * 2 * Math.PI * 100) * 0.5 + Math.sin(t * 2 * Math.PI * 200) * 0.22 + Math.sin(t * 2 * Math.PI * 300) * 0.12 + Math.sin(t * 2 * Math.PI * 120) * 0.1;
    return h * (0.9 + 0.1 * Math.sin(t * 13)) + n * 0.015;
  });
}
// a two-bladed rotor close by: the slap of each blade over turbine whine and the rush of the wash (loops on whole blade passes)
function rotorLoop() {
  const N = 24, F = 10.7, lp = biquad('lp', 420, 0.7), lp2 = biquad('lp', 2600, 0.6), hp = biquad('hp', 900);
  const d = mk(N / F + 0.3), x = Math.floor(0.3 * SR);
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, b = (t * F) % 1, n = Math.random() * 2 - 1, odd = Math.floor(t * F) % 2 ? 0.86 : 1;
    const slap = Math.exp(-b * 13) * (1 - Math.exp(-b * 240)), sweep = 0.35 + 0.65 * Math.exp(-(((b - 0.12) / 0.2) ** 2));
    const thump = Math.sin(2 * Math.PI * (58 * b / F + 0.9 * (1 - Math.exp(-b * 9)))) * slap * odd;
    d[i] = Math.tanh(thump * 2.4 + lp(n) * slap * 5 * odd) * 0.8 + lp2(hp(n)) * 0.16 * sweep + (Math.sin(2 * Math.PI * 1470 * t) + 0.6 * Math.sin(2 * Math.PI * 2205 * t)) * 0.012;
  }
  for (let i = 0; i < x; i++) { const a = i / x; d[i] = d[i] * a + d[d.length - x + i] * (1 - a); }
  return normalize(d.subarray(0, d.length - x), 0.85);
}
function machinery() {
  const lp = biquad('lp', 160, 0.7), bp = biquad('bp', 640, 3);
  return loopNoise(6.4, (t, n) => {
    const thud = Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * 2.5)), 30);
    return lp(n) * 1.2 + Math.sin(t * 2 * Math.PI * 47) * 0.35 + bp(n) * thud * 2 + Math.sin(t * 2 * Math.PI * 94) * 0.1;
  });
}
/** a fire a few metres off: the low roar, and wood and plastic popping in it */
function fire() {
  const lp = biquad('lp', 240), hp = biquad('hp', 1500), pops = Array.from({ length: 46 }, () => [Math.random() * 6.6, rnd(0.15, 1) ** 2, rnd(0.004, 0.016), rnd(900, 3400)]);
  const d = loopNoise(6.8, (t, n) => lp(n) * (1.5 + 0.5 * Math.sin(t * 6.2832 / 6.8 * 8) + 0.35 * Math.sin(t * 6.2832 / 6.8 * 11)) + hp(n) * 0.035);
  for (const [at, a, len, f] of pops) { const s = Math.floor(at * SR); for (let i = 0; i < len * 6 * SR && s + i < d.length; i++) { const t = i / SR; d[s + i] += (Math.random() * 2 - 1) * Math.exp(-t / len) * a * 0.55 + Math.sin(6.2832 * f * t) * Math.exp(-t / len * 2) * a * 0.18; } }
  return normalize(d, 0.6);
}
/** inside a subway car at speed: the floor's rumble, both bogies over each rail joint, the motors' whine. Loops on whole rails */
function trainLoop() {
  const J = 1.06, N = 6, lp = biquad('lp', 150, 0.8), lp2 = biquad('lp', 900, 0.7), bp = biquad('bp', 1900, 5), T = J * N;
  const hits = []; for (let j = 0; j < N; j++) for (const [o, a] of [[0.02, 1], [0.15, 0.85], [0.62, 0.5], [0.75, 0.42]]) hits.push([j * J + o, a * rnd(0.8, 1)]);
  const d = loopNoise(T, (t, n) => {
    const sway = 0.8 + 0.2 * Math.sin(t / T * 6.2832 * 2) + 0.1 * Math.sin(t / T * 6.2832 * 5);
    return lp(n) * 2.4 * sway + lp2(n) * 0.24 * sway + bp(n) * 0.05 * (0.6 + 0.4 * Math.sin(t / T * 6.2832 * 3)) + (Math.sin(t * 6.2832 * 292) * 0.018 + Math.sin(t * 6.2832 * 438) * 0.01) * sway;
  });
  for (const [at, a] of hits) { const s = Math.floor(at * SR), k = biquad('lp', 1500, 0.8); for (let i = 0; i < 0.16 * SR && s + i < d.length; i++) { const t = i / SR; d[s + i] += (Math.sin(6.2832 * (74 * t - 90 * t * t)) * Math.exp(-t * 34) * 0.95 + k(Math.random() * 2 - 1) * Math.exp(-t * 70) * 0.8) * a * Math.min(1, t * 900); } }
  return normalize(d, 0.75);
}
/** the train stopping hard: steel on steel, three squeals sliding down against each other over the grinding of the shoes */
function brakes() {
  const T = 5.6, d = mk(T), bp = biquad('bp', 2100, 6), lp = biquad('lp', 320), ph = [0, 0, 0], F = [2380, 2960, 1610];
  for (let i = 0; i < d.length; i++) {
    const t = i / SR, k = t / T, n = Math.random() * 2 - 1, a = Math.min(1, t / 0.5) * Math.pow(1 - k, 0.8), chat = 0.75 + 0.25 * Math.sin(t * 6.2832 * (23 - 14 * k)); let q = 0;
    F.forEach((f, j) => { ph[j] += 6.2832 * f * (1 - 0.24 * k + 0.008 * Math.sin(t * (7 + j * 3))) / SR; q += Math.sin(ph[j] + 0.6 * Math.sin(ph[j] * 0.5)) * [0.4, 0.22, 0.3][j] * (0.6 + 0.4 * Math.sin(t * (2.1 + j) + j * 2)); });
    d[i] = Math.tanh((q * 0.55 + bp(n) * 1.1 + lp(n) * 2.2 * (1 - k * 0.5)) * a * chat);
  }
  const s0 = Math.floor((T - 0.35) * SR); for (let i = s0; i < d.length; i++) { const t = (i - s0) / SR; d[i] += Math.sin(6.2832 * 46 * t) * Math.exp(-t * 11) * 0.8; }
  return normalize(d, 0.6);
}
/** mains failing and couplings taking up the slack: one heavy clunk running down the train */
function clunk() {
  const d = mk(2.2), lp = biquad('lp', 420), bp = biquad('bp', 760, 4);
  for (const [at, a] of [[0.02, 1], [0.34, 0.75], [0.52, 0.6], [0.68, 0.45]]) { const s = Math.floor(at * SR); for (let i = 0; i < 0.7 * SR && s + i < d.length; i++) { const t = i / SR, n = Math.random() * 2 - 1; d[s + i] += (Math.sin(6.2832 * (58 * t - 22 * t * t)) * Math.exp(-t * 9) + lp(n) * 2 * Math.exp(-t * 16) + bp(n) * 1.4 * Math.exp(-t * 7)) * a * Math.min(1, t * 700); } }
  return normalize(d, 0.8);
}
function drips() {
  const d = mk(7);
  for (let k = 0; k < 9; k++) {
    const s = Math.floor(rnd(0, 6.6) * SR), f = rnd(900, 2200);
    for (let i = 0; i < 0.12 * SR && s + i < d.length; i++) { const t = i / SR; d[s + i] += Math.sin(2 * Math.PI * f * (1 + t * 6) * t) * Math.exp(-t / 0.02) * rnd(0.3, 1); }
  }
  const lp = biquad('lp', 400);
  for (let i = 0; i < d.length; i++) d[i] += lp(Math.random() * 2 - 1) * 0.15;
  return normalize(d, 0.5);
}
function distantMetal() {
  const base = rnd(120, 400);
  const d = metalRing([base, base * 2.76, base * 5.4, base * 1.47], 3, { decay: 0.6, hit: 0.3, vol: 0.5 });
  const lp = biquad('lp', 1200);
  for (let i = 0; i < d.length; i++) d[i] = lp(d[i]);
  return d;
}

function impulseResponse(ctx, dur, decay) {
  const len = Math.floor(dur * ctx.sampleRate);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    const lp = biquad('lp', 5000, 0.5);
    let lpk = 1;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      // early reflections + diffuse tail, darker over time
      const er = (t < 0.08 && Math.random() < 0.004) ? (Math.random() * 2 - 1) * 2 : 0;
      lpk = Math.exp(-t * 2.2);
      const v = (Math.random() * 2 - 1) * Math.pow(1 - t / dur, decay) * Math.exp(-t * 2.6);
      d[i] = lp(v) * (0.35 + 0.65 * lpk) + v * 0.15 * lpk + er;
    }
  }
  return buf;
}

// ------------------------------------------------------------------ engine
const WEAPON_SHOTS = {
  pistol:  { crack: 1.0, crackF: 2500, body: 1.0, bodyF: 3400, bodyT: 0.03, thump: 0.9, thumpF: 150, thumpT: 0.05, tail: 0.9, tailF: 900, tailAmt: 0.35, drive: 2.2 },
  smg:     { crack: 0.9, crackF: 2800, body: 0.9, bodyF: 3800, bodyT: 0.022, thump: 0.7, thumpF: 170, thumpT: 0.04, tail: 0.7, tailF: 1100, tailAmt: 0.3, drive: 2.0 },
  rifle:   { crack: 1.3, crackF: 2200, body: 1.2, bodyF: 3000, bodyT: 0.04, thump: 1.1, thumpF: 120, thumpT: 0.06, tail: 1.3, tailF: 800, tailAmt: 0.45, drive: 2.8 },
  shotgun: { crack: 1.0, crackF: 1500, body: 1.6, bodyF: 2200, bodyT: 0.07, thump: 1.6, thumpF: 85, thumpT: 0.11, tail: 1.6, tailF: 600, tailAmt: 0.55, drive: 3.2 },
  revolver: { crack: 1.5, crackF: 2000, body: 1.5, bodyF: 2500, bodyT: 0.05, thump: 1.6, thumpF: 95, thumpT: 0.09, tail: 1.7, tailF: 750, tailAmt: 0.5, drive: 3.3 },
  ak:      { crack: 1.4, crackF: 1700, body: 1.6, bodyF: 2300, bodyT: 0.05, thump: 1.5, thumpF: 98, thumpT: 0.075, tail: 1.5, tailF: 680, tailAmt: 0.5, drive: 3.3 },
  pdw:     { crack: 1.1, crackF: 3300, body: 0.85, bodyF: 4300, bodyT: 0.02, thump: 0.85, thumpF: 165, thumpT: 0.04, tail: 0.7, tailF: 1300, tailAmt: 0.28, drive: 2.1 },
  as20:    { crack: 1.1, crackF: 1650, body: 1.5, bodyF: 2300, bodyT: 0.055, thump: 1.6, thumpF: 90, thumpT: 0.085, tail: 1.3, tailF: 620, tailAmt: 0.45, drive: 3.2 },
  dbarrel: { crack: 1.1, crackF: 1250, body: 1.9, bodyF: 1900, bodyT: 0.085, thump: 1.9, thumpF: 72, thumpT: 0.13, tail: 1.9, tailF: 520, tailAmt: 0.6, drive: 3.6 },
  lever:   { crack: 1.5, crackF: 1950, body: 1.2, bodyF: 2700, bodyT: 0.045, thump: 1.3, thumpF: 105, thumpT: 0.08, tail: 1.9, tailF: 760, tailAmt: 0.55, drive: 3.0 },
  md7:     { crack: 0.95, crackF: 2900, body: 0.95, bodyF: 3500, bodyT: 0.024, thump: 0.85, thumpF: 158, thumpT: 0.042, tail: 0.7, tailF: 1100, tailAmt: 0.3, drive: 2.2 },
  r203:    { crack: 1.25, crackF: 2250, body: 1.2, bodyF: 2900, bodyT: 0.036, thump: 1.1, thumpF: 122, thumpT: 0.058, tail: 1.2, tailF: 860, tailAmt: 0.42, drive: 2.9 },
  launcher: { crack: 0.22, crackF: 700, body: 0.9, bodyF: 620, bodyT: 0.05, thump: 2.2, thumpF: 108, thumpT: 0.085, tail: 0.5, tailF: 380, tailAmt: 0.22, drive: 1.7 },   // a hollow thump, hardly a bang
  quiet:   { crack: 0.3, crackF: 3400, body: 1.1, bodyF: 1500, bodyT: 0.03, thump: 0.8, thumpF: 135, thumpT: 0.045, tail: 0.3, tailF: 520, tailAmt: 0.12, drive: 1.5 },   // any gun with a suppressor
  v45:     { crack: 0.85, crackF: 1700, body: 1.25, bodyF: 2100, bodyT: 0.038, thump: 1.25, thumpF: 112, thumpT: 0.06, tail: 0.9, tailF: 780, tailAmt: 0.34, drive: 2.7 },
  s17:     { crack: 1.5, crackF: 1900, body: 1.55, bodyF: 2500, bodyT: 0.052, thump: 1.45, thumpF: 94, thumpT: 0.08, tail: 1.7, tailF: 660, tailAmt: 0.54, drive: 3.4 },
  l60:     { crack: 1.35, crackF: 1800, body: 1.6, bodyF: 2350, bodyT: 0.046, thump: 1.6, thumpF: 88, thumpT: 0.07, tail: 1.35, tailF: 620, tailAmt: 0.48, drive: 3.4 },
  am50:    { crack: 1.7, crackF: 1450, body: 1.9, bodyF: 2100, bodyT: 0.08, thump: 2.1, thumpF: 68, thumpT: 0.14, tail: 2.4, tailF: 520, tailAmt: 0.7, drive: 3.9 },
  sniper:  { crack: 1.6, crackF: 1800, body: 1.4, bodyF: 2600, bodyT: 0.06, thump: 1.5, thumpF: 90, thumpT: 0.1, tail: 2.2, tailF: 650, tailAmt: 0.6, drive: 3.6 },
};

/** what a voice goes through on its way to the ear; also used by the voice test */
export function speechChain(ctx, src, mode) {
  const all = [], F = (type, f, q = 0.7, gain = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain; all.push(n); return n; };
  const join = (list) => { let n = src; for (const x of list) { n.connect(x); n = x; } return n; };
  if (mode === 'near') return { all, out: join([F('highpass', 90), F('peaking', 3200, 0.8, 2)]) };
  const sh = ctx.createWaveShaper(), k = mode === 'pa' ? 1.8 : 2.6, c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } sh.curve = c; sh.oversample = '2x'; all.push(sh);
  if (mode === 'radio') return { all, out: join([F('highpass', 360), F('highpass', 280), F('peaking', 1700, 0.9, 5), sh, F('lowpass', 3700), F('lowpass', 4600)]) };
  const out = ctx.createGain(); all.push(out);
  const last = join([F('highpass', 420), F('peaking', 1300, 1.1, 6), sh, F('lowpass', 4200)]); last.connect(out);
  for (const [t, a] of [[0.11, 0.34], [0.27, 0.2]]) { const d = ctx.createDelay(0.5), q = ctx.createGain(); d.delayTime.value = t; q.gain.value = a; last.connect(d); d.connect(q); q.connect(out); all.push(d, q); }
  return { all, out };
}

export class Audio {
  constructor() {
    this.ctx = null; this.buffers = {}; this.voices = []; this.volume = 0.8; this.ready = false;
    this.level = null; this.listenerPos = { x: 0, y: 0, z: 0 };
  }

  /** build buffers (CPU synthesis) — can run before the context exists */
  synthesize() {
    const B = this.buffers;
    const v = (n, f) => Array.from({ length: n }, f);
    for (const [k, p] of Object.entries(WEAPON_SHOTS)) B['shot_' + k] = v(3, () => gunshot({ ...p, bodyF: p.bodyF * rnd(0.9, 1.1), thumpF: p.thumpF * rnd(0.92, 1.08) }));
    B.sub = [(() => { const d = mk(0.22); let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; ph += 2 * Math.PI * (62 * (0.55 + 0.45 * Math.exp(-t / 0.04))) / SR; d[i] = Math.tanh(Math.sin(ph) * Math.exp(-t / 0.07) * 2.2); } return fadeEdges(normalize(d, 0.95), 0.0005, 0.03); })()];
    B.mech = v(3, () => click({ f: rnd(3500, 4500), decay: 0.004, low: 0.5, dur: 0.05, vol: 0.5 }));
    B.headshot = v(3, () => { const d = impact('flesh'); const c = click({ f: 2200, decay: 0.005, low: 1.2, dur: 0.06, vol: 0.9 }); for (let i = 0; i < c.length; i++) d[i] += c[i] * 1.2; return normalize(d, 0.9); });
    B.killconfirm = [click({ f: 900, decay: 0.03, low: 1.5, dur: 0.15, vol: 0.6 })];
    B.levelup = [loopNoise(1.6, (t) => [523, 659, 784].reduce((a, f, i) => a + Math.sin(2 * Math.PI * f * t) * Math.exp(-Math.max(0, t - i * 0.12) * 3) * (t > i * 0.12 ? 1 : 0), 0) * 0.4)];
    // radio key-up: squelch tone, then band-passed static that fades out
    B.radio = v(2, () => {
      const d = mk(0.42); let y1 = 0, y2 = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / SR, n = Math.random() * 2 - 1;
        y1 += (n - y1) * 0.35; y2 += (y1 - y2) * 0.35;          // crude band-pass
        const stat = (y1 - y2) * (t < 0.05 ? 0 : Math.exp(-(t - 0.05) * 7)) * 3;
        const tone = t < 0.06 ? Math.sin(2 * Math.PI * 1850 * t) * 0.5 * (1 - t / 0.06) : 0;
        d[i] = stat + tone;
      }
      return fadeEdges(normalize(d, 0.7), 0.002, 0.05);
    });
    B.dry = v(2, () => click({ f: 2600, decay: 0.004, vol: 0.5 }));
    B.magOut = v(2, () => click({ f: 1800, decay: 0.01, low: 1, second: 0.05, dur: 0.12 }));
    B.wheelOpen = v(2, () => click({ f: 2100, decay: 0.008, low: 0.7, second: 0.07, dur: 0.16, vol: 0.7 })); B.wheelShut = v(2, () => click({ f: 1700, decay: 0.014, low: 1.6, second: 0.025, dur: 0.16, vol: 0.95 }));
    B.wheelRod = v(2, () => click({ f: 2600, decay: 0.012, low: 1.1, second: 0.045, dur: 0.14, vol: 0.8 })); B.wheelLoad = v(2, () => click({ f: 1300, decay: 0.012, low: 1.3, second: 0.055, dur: 0.18, vol: 0.85 }));
    B.magIn = v(2, () => click({ f: 1400, decay: 0.012, low: 1.2, second: 0.04, dur: 0.14, vol: 0.8 }));
    B.boltBack = v(2, () => click({ f: 2200, decay: 0.008, low: 0.8, second: 0.07, dur: 0.14 }));
    B.boltFwd = v(2, () => click({ f: 2800, decay: 0.006, low: 1, dur: 0.08, vol: 0.8 }));
    B.pumpBack = v(2, () => click({ f: 1200, decay: 0.02, low: 1.4, dur: 0.12, vol: 0.8 }));
    B.pumpFwd = v(2, () => click({ f: 1600, decay: 0.012, low: 1.3, second: 0.03, dur: 0.12, vol: 0.85 }));
    B.leverDown = v(3, () => click({ f: 1900, decay: 0.01, low: 1, second: 0.06, dur: 0.15, vol: 0.8 })); B.leverUp = v(3, () => click({ f: 1500, decay: 0.012, low: 1.4, second: 0.03, dur: 0.14, vol: 0.9 }));
    // needle in, then the serum hisses through the hose
    B.inject = v(2, () => { const d = mk(0.75), c = click({ f: 2600, decay: 0.006, low: 0.8, dur: 0.06, vol: 0.7 }); let y = 0, z = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, n = Math.random() * 2 - 1; y += (n - y) * 0.55; z += (y - z) * 0.12; const e = Math.min(1, Math.max(0, t - 0.05) / 0.05) * Math.exp(-Math.max(0, t - 0.3) * 11); d[i] = (y - z) * e * 0.5 + (c[i] || 0) + Math.sin(2 * Math.PI * (210 + 260 * t) * t) * e * 0.06; } return normalize(d, 0.6); });
    B.breakOpen = v(2, () => click({ f: 1250, decay: 0.016, low: 1.4, second: 0.085, dur: 0.24, vol: 0.8 })); B.breakShut = v(2, () => click({ f: 1100, decay: 0.02, low: 2, second: 0.022, dur: 0.2, vol: 1 })); B.roundIn = v(2, () => click({ f: 700, decay: 0.025, low: 1.8, second: 0.09, dur: 0.24, vol: 0.85 }));
    // the belt gun: a stamped steel cover that swings up, loose links dragged over the feed tray, and a fist that slaps the cover down
    B.coverOpen = v(2, () => click({ f: 1500, decay: 0.014, low: 1.1, second: 0.11, dur: 0.26, vol: 0.8 })); B.coverShut = v(2, () => click({ f: 950, decay: 0.022, low: 2.2, second: 0.018, dur: 0.22, vol: 1 }));
    B.beltLay = v(3, () => { const d = mk(0.5); for (let n = 0; n < 9; n++) { const at = 0.02 + n * 0.042 + rnd(0, 0.014), c = click({ f: rnd(2600, 4200), decay: 0.006, low: 0.4, second: 0.012, dur: 0.06, vol: 0.5 }), o = Math.floor(at * SR), g = rnd(0.45, 1); for (let i = 0; i < c.length && o + i < d.length; i++) d[o + i] += c[i] * g; } return fadeEdges(normalize(d, 0.75), 0.001, 0.03); });
    // Pier 9: a tug's horn, her diesel, a flare burning on its way up, and the moment when everything in the harbor stands still
    B.horn = [(() => { const d = mk(3.4); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, e = Math.min(1, t / 0.12) * Math.min(1, Math.max(0, (2.5 - t) / 0.5)) + 0.0, w = 1 - 0.03 * Math.exp(-t / 0.09); let s = 0; for (const [f, a] of [[116.5, 1], [147, 0.85], [175, 0.5]]) for (let h = 1; h < 7; h++) s += a * Math.sin(2 * Math.PI * f * w * h * t + h * 0.7) / (h ** 1.15); y += (s + (Math.random() * 2 - 1) * 0.25 - y) * 0.16; d[i] = Math.tanh(y * 1.3) * e; } return fadeEdges(normalize(d, 0.9), 0.01, 0.3); })()];
    B.tugEngine = [loopNoise(4, (t, n) => { const r = 5.5, p = (t * r) % 1, b = Math.exp(-p * 7), q = (t * r * 3) % 1; return Math.sin(2 * Math.PI * 41.25 * t) * (0.35 + 0.65 * b) + 0.5 * Math.sin(2 * Math.PI * 82.5 * t) * b + 0.28 * Math.sin(2 * Math.PI * 123.75 * t) * Math.exp(-q * 5) + n * 0.10 * b; })];
    B.flare = [(() => { const d = mk(4.2); let y = 0, z = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, n = Math.random() * 2 - 1, k = Math.exp(-t / 1.1); y += (n - y) * (0.12 + 0.5 * k); z += (y - z) * 0.05; const pop = t > 2.55 ? Math.exp(-(t - 2.55) / 0.09) * 1.5 : 0; d[i] = (y - z) * (Math.min(1, t / 0.04) * k * (0.8 + 0.2 * Math.sin(t * 90)) + pop + 0.05); } return fadeEdges(normalize(d, 0.8), 0.002, 0.5); })()];
    B.stillness = [(() => { const d = mk(6.5); let p1 = 0, p2 = 0, y = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, e = Math.min(1, t / 0.9) * Math.min(1, Math.max(0, (6.5 - t) / 2.2)), f = 31 + 5 * Math.sin(t * 0.9); p1 += 2 * Math.PI * f / SR; p2 += 2 * Math.PI * f * 2.013 / SR; y += ((Math.random() * 2 - 1) - y) * 0.012; d[i] = Math.tanh((Math.sin(p1) + 0.55 * Math.sin(p2) + 0.3 * Math.sin(p1 * 3.02) * (0.5 + 0.5 * Math.sin(t * 7)) + y * 5) * 1.4) * e; } return fadeEdges(normalize(d, 0.95), 0.05, 0.4); })()];
    B.shellIn = v(3, () => click({ f: 900, decay: 0.015, low: 1.5, dur: 0.1, vol: 0.6 }));
    B.slide = v(2, () => click({ f: 3000, decay: 0.006, low: 0.6, second: 0.06, dur: 0.12 }));
    B.equip = v(2, () => click({ f: 1500, decay: 0.02, low: 0.7, second: 0.08, dur: 0.16, vol: 0.5 }));
    B.casing = v(4, () => metalRing([rnd(5200, 6800), rnd(8000, 9500), rnd(3000, 3800)], 0.18, { decay: 0.04, vol: 0.35, hit: 0.3 }));
    B.shell = v(3, () => { const d = impact('wood'); return d; });
    B.imp_concrete = v(3, () => impact('concrete'));
    B.imp_floor = B.imp_concrete;
    B.imp_wood = v(2, () => impact('wood'));
    B.imp_metal = v(4, () => impact('metal'));
    B.imp_flesh = v(4, () => impact('flesh'));
    B.imp_shield = v(4, () => shieldKnock());
    B.glassBreak = v(2, () => shieldBreak());
    B.gib = v(3, () => impact('flesh'));
    B.groan = v(8, () => groan(1));
    B.groanDeep = v(3, () => groan(1.6)); B.gurgle = v(5, () => gurgle()); B.thunder = v(2, () => thunder(true)); B.thunderFar = v(3, () => thunder(false)); B.surf = v(4, () => surf()); B.bell = v(3, () => bell()); B.wind = [windLoop()];
    B.snarl = v(5, () => snarl());
    B.scream = v(2, () => scream(true));
    B.roar = v(2, () => roar());
    B.grunt = v(4, () => grunt());
    B.step_concrete = v(4, () => footstep('concrete'));
    B.step_metal = v(4, () => footstep('metal'));
    B.step_wet = v(4, () => footstep('wet'));
    B.wade = v(5, () => slosh(rnd(0.32, 0.48), 1)); B.zwade = v(4, () => slosh(rnd(0.4, 0.6), 1.5)); B.plunk = v(4, () => plunk(1)); B.splash = v(3, () => slosh(0.75, 2.4)); B.drop = v(5, () => plunk(0.35));
    B.zstep = v(4, () => footstep('concrete', 1.4));
    B.zstepHeavy = v(3, () => footstep('concrete', 2.6));
    B.explosion = v(2, () => explosion());
    B.swish = v(2, () => swish());
    B.heartbeat = [heartbeat()];
    B.hitmark = [click({ f: 4200, decay: 0.003, vol: 0.35, low: 0.1 })];
    B.pin = [metalRing([3200, 5400], 0.25, { decay: 0.06, vol: 0.4 })];
    B.bounce = v(2, () => metalRing([rnd(700, 900), rnd(1800, 2300)], 0.2, { decay: 0.05, vol: 0.5 }));
    B.metalDistant = v(4, () => distantMetal());
    B.buy = [click({ f: 1800, decay: 0.03, dur: 0.2, vol: 0.4, second: 0.08 })];
    B.powerDown = [powerDown()]; B.powerUp = [powerUp()];
    B.menuDrone = [menuDrone()]; B.uiTick = [uiTick()]; B.uiSelect = [uiSelect()];
    B.vent = [ventilation()]; B.hum = [hum()]; B.machine = [machinery()]; B.heli = [rotorLoop()]; B.drips = [drips()]; B.fire = [fire()]; B.train = [trainLoop()]; B.rain = [rainLoop()]; B.rainRoof = [rainRoof()]; B.brakes = [brakes()]; B.clunk = [clunk()];
    // low warning drone for wave start (not music: a facility alarm tone)
    B.alarm = [loopNoise(2.4, (t) => (Math.sin(2 * Math.PI * 440 * t) * 0.5 + Math.sin(2 * Math.PI * 554 * t) * 0.3) * (Math.sin(t * Math.PI / 1.2) > 0 ? 1 : 0.0) * Math.min(1, (t % 1.2) * 20) * Math.min(1, (1.2 - t % 1.2) * 10))];
  }

  init(volume) {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    const ctx = this.ctx = new C({ latencyHint: 'interactive' });
    // convert sample arrays into AudioBuffers
    for (const [k, arr] of Object.entries(this.buffers)) {
      this.buffers[k] = arr.map((d) => { const b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; });
    }
    this.master = ctx.createGain();
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.knee.value = 10; this.comp.ratio.value = 5; this.comp.attack.value = 0.002; this.comp.release.value = 0.15;
    this.master.connect(this.comp); this.comp.connect(ctx.destination);
    this.dry = ctx.createGain(); this.dry.connect(this.master);
    this.verb = ctx.createConvolver(); this.verb.buffer = impulseResponse(ctx, 2.6, 2.2);
    this.verbIn = ctx.createGain(); this.verbIn.gain.value = 0.35;
    this.verbOut = ctx.createGain(); this.verbOut.gain.value = 0.9;
    this.verbIn.connect(this.verb); this.verb.connect(this.verbOut); this.verbOut.connect(this.master);
    this.setVolume(volume);
    this._startAmbience();
    this.ready = true;
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(v * 0.9, this.ctx.currentTime, 0.05); }

  suspend(on) { if (!this.ctx) return; if (on) this.ctx.suspend(); else this.ctx.resume(); }

  /** a sound somewhere that is no place: say once per sound who asked for it (never seen in tests, once in play) */
  _lost(name, pos) { const L = (this._lostN ||= {}); if (!L[name]) { L[name] = 1; console.warn(`[audio] ${name} at ${pos.x}, ${pos.y}, ${pos.z}`, new Error('from').stack); } }

  updateListener(pos, fwd, up, roomSize) {
    if (!this.ready) return;
    const L = this.ctx.listener, t = this.ctx.currentTime;
    if (!Number.isFinite(pos.x + pos.y + pos.z)) { this._lost('listener', pos); return; }
    this.listenerPos.x = pos.x; this.listenerPos.y = pos.y; this.listenerPos.z = pos.z;   // a copy: the camera moves on before the next sound
    if (L.positionX) {
      L.positionX.setTargetAtTime(pos.x, t, 0.01); L.positionY.setTargetAtTime(pos.y, t, 0.01); L.positionZ.setTargetAtTime(pos.z, t, 0.01);
      L.forwardX.setTargetAtTime(fwd.x, t, 0.01); L.forwardY.setTargetAtTime(fwd.y, t, 0.01); L.forwardZ.setTargetAtTime(fwd.z, t, 0.01);
      L.upX.setTargetAtTime(up.x, t, 0.01); L.upY.setTargetAtTime(up.y, t, 0.01); L.upZ.setTargetAtTime(up.z, t, 0.01);
    } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z); }
    // bigger rooms -> more reverb
    const send = 0.18 + Math.min(1, roomSize / 9) * 0.4;
    this.verbIn.gain.setTargetAtTime(send, t, 0.4);
  }

  /**
   * play(name, pos?, opts) — pos null = 2D (player-local).
   * opts: vol, rate, rateVar, ref (refDistance), occlude(bool), verb (send mul), loop
   */
  play(name, pos = null, o = {}) {
    if (!this.ready) return null;
    const list = this.buffers[name]; if (!list) return null;
    if (pos && !(Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z))) { this._lost(name, pos); return null; }   // one lost sound must not stop the frame
    const ctx = this.ctx;
    if (this.voices.length > 56) {   // steal the oldest one-shot; the ambience loops are never stolen
      const i = this.voices.findIndex((q) => !q.ambient);
      if (i >= 0) { const v = this.voices.splice(i, 1)[0]; try { v.src.stop(); } catch { /* */ } }
    }
    const src = ctx.createBufferSource();
    src.buffer = list[(Math.random() * list.length) | 0];
    src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * (o.rateVar ?? 0.06));
    src.loop = !!o.loop;
    const g = ctx.createGain(); g.gain.value = o.vol ?? 1;
    let node = src;
    let lp = null;
    if (pos) {
      lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      let occl = false;
      if (o.occlude !== false && this.level) {
        const lpPos = this.listenerPos;
        occl = this.level.multi ? !this.level.los3(pos.x, pos.y + 0.25, pos.z, lpPos.x, lpPos.y, lpPos.z)   // stacked floors: slabs occlude too
          : !this.level.los(pos.x, pos.z, lpPos.x, lpPos.z, Math.min(1.5, Math.max(0.4, pos.y)));
      }
      const dist = Math.hypot(pos.x - this.listenerPos.x, pos.z - this.listenerPos.z);
      lp.frequency.value = occl ? 700 : Math.max(2500, 20000 - dist * 400);
      if (occl) g.gain.value *= 0.55;
      const p = ctx.createPanner();
      p.panningModel = 'HRTF'; p.distanceModel = 'inverse';
      p.refDistance = o.ref || 2; p.rolloffFactor = o.rolloff ?? 1.1; p.maxDistance = 120;
      if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z);
      node.connect(lp); lp.connect(g); g.connect(p);
      p.connect(this.dry);
      const s = ctx.createGain(); s.gain.value = (o.verb ?? 1) * (occl ? 1.5 : 1); p.connect(s); s.connect(this.verbIn);
      node = p;
    } else {
      node.connect(g); g.connect(this.dry);
      const s = ctx.createGain(); s.gain.value = (o.verb ?? 0.6); g.connect(s); s.connect(this.verbIn);
    }
    src.start(ctx.currentTime + (o.delay || 0));
    const voice = { src, gain: g, panner: pos ? node : null, lp };
    this.voices.push(voice);
    src.onended = () => { const i = this.voices.indexOf(voice); if (i >= 0) this.voices.splice(i, 1); };
    return voice;
  }

  /**
   * a recorded line. mode: 'radio' (narrow band, a little overdriven), 'pa' (horn loudspeakers with their echo),
   * 'near' (someone standing at pos). Voices sit above the fight: they are never stolen and barely fade with distance.
   */
  speech(buf, { mode = 'radio', pos = null, delay = 0, vol = 1 } = {}) {
    const ctx = this.ctx, src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; let node = src, panner = null;
    const nodes = speechChain(ctx, src, mode); node = nodes.out; node.connect(g);
    g.gain.value = vol * (mode === 'near' ? 1.9 : mode === 'pa' ? 1.1 : 0.72);
    if (mode === 'near' && pos) {
      const p = panner = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 4; p.rolloffFactor = 0.55; p.maxDistance = 60;
      if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z);
      g.connect(p); p.connect(this.dry); p.connect(this.verbIn);
    } else { g.connect(this.dry); if (mode === 'pa') { const s = ctx.createGain(); s.gain.value = 1.5; g.connect(s); s.connect(this.verbIn); } }
    src.start(ctx.currentTime + delay);
    const v = { src, gain: g, panner, mode, ended: () => { for (const n of nodes.all) n.disconnect(); setTimeout(() => { g.disconnect(); panner?.disconnect(); }, 1500); } };
    return v;
  }
  stopSpeech(v) { const t = this.ctx.currentTime; v.src.onended = () => v.ended(); v.gain.gain.setTargetAtTime(0, t, 0.02); try { v.src.stop(t + 0.12); } catch { /* */ } }

  /** electrical ambience (mains hum, machinery) follows zone power: level(x, z) -> 0..1 */
  powerAmbience(level) {
    if (!this.ready || !this.ambient) return;
    const t = this.ctx.currentTime;
    for (const a of this.ambient) if (a.elec) a.v.gain.gain.setTargetAtTime(a.vol * level(a.x, a.z, a.y || 0), t, 0.12);
  }

  moveVoice(v, pos) { if (v && v.panner && v.panner.positionX) { const t = this.ctx.currentTime; v.panner.positionX.setTargetAtTime(pos.x, t, 0.03); v.panner.positionY.setTargetAtTime(pos.y, t, 0.03); v.panner.positionZ.setTargetAtTime(pos.z, t, 0.03); } }

  _startAmbience() {
    // global ventilation bed
    this.play('vent', null, { loop: true, vol: 0.16, verb: 0.2, rateVar: 0 });
    this._mapAmbience();
  }

  /** another map: its own machinery, hum and drips, and its walls for occlusion */
  setLevel(level) {
    this.level = level; if (!this.ready) return;
    for (const a of this.ambient || []) { const i = this.voices.indexOf(a.v); if (i >= 0) this.voices.splice(i, 1); try { a.v.src.stop(); } catch { /* */ } }
    this._mapAmbience();
  }

  /** positional machinery / hum / drips */
  _mapAmbience() {
    this.ambient = [];
    const L = (name, x, y, z, vol, ref = 3) => {
      const v = this.play(name, { x, y, z }, { loop: true, vol, ref, occlude: false, rateVar: 0.02, rolloff: 1.3 });
      if (v) { v.ambient = true; this.ambient.push({ v, x, y, z, vol, elec: name === 'hum' || name === 'machine' }); }
    };
    const own = this.level?.map?.ambience; if (own) { for (const a of own) L(...a); return; }
    L('machine', 8, 1.5, 42, 0.5, 4); L('machine', 12, 1.2, 50, 0.35, 3);
    L('hum', 30, 3, 27.5, 0.08, 2); L('hum', 50, 3, 40, 0.08, 2); L('hum', 22, 2.8, 34, 0.07, 2);
    L('drips', 64, 1, 12, 0.5, 3); L('drips', 10, 1, 10, 0.35, 3); L('drips', 63, 1, 44, 0.3, 3);
    L('machine', 64, 1.2, 6, 0.25, 3);
  }

  /** title-screen bed: fades in on the menu, out when a run starts */
  menuMusic(on) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    if (on && !this._menuV) { this._menuV = this.play('menuDrone', null, { loop: true, vol: 0, verb: 0.9, rateVar: 0 }); if (this._menuV) { this._menuV.ambient = true; this._menuV.gain.gain.setTargetAtTime(0.42, t, 1.2); } }
    else if (!on && this._menuV) { const v = this._menuV; this._menuV = null; v.gain.gain.setTargetAtTime(0, t, 0.35); setTimeout(() => { try { v.src.stop(); } catch { /* */ } }, 2000); }
  }

  /** on a moving train: k = speed (0 standing, 1 full), null = not on one */
  rideBed(k) {
    if (!this.ready) return;
    if (k == null) { const v = this._rideV; if (v) { this._rideV = null; v.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25); setTimeout(() => { try { v.src.stop(); } catch { /* */ } }, 1500); } return; }
    if (!this._rideV) { const v = this.play('train', null, { loop: true, vol: 0, verb: 0.05, rateVar: 0 }); if (!v) return; v.ambient = true; this._rideV = v; }
    const t = this.ctx.currentTime; this._rideV.gain.gain.setTargetAtTime(0.5 * Math.min(1, k * 1.6) * (0.45 + 0.55 * k), t, 0.2); this._rideV.src.playbackRate.setTargetAtTime(0.45 + 0.55 * k, t, 0.2);
  }

  /** rain: k = how much of the sky is open overhead (0 inside .. 1 out in it), null = no rain */
  rainBed(k) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    if (k == null) { const R = this._rainV; if (R) { this._rainV = null; for (const v of R) { v.gain.gain.setTargetAtTime(0, t, 0.3); setTimeout(() => { try { v.src.stop(); } catch { /* */ } }, 1800); } } return; }
    if (!this._rainV) { const V = ['rain', 'rainRoof', 'wind'].map((n) => this.play(n, null, { loop: true, vol: 0, verb: 0.05, rateVar: 0 })); if (V.some((v) => !v)) return; for (const v of V) v.ambient = true; this._rainV = V; }
    this._rainV[0].gain.gain.setTargetAtTime(0.03 + 0.27 * k, t, 0.25); this._rainV[1].gain.gain.setTargetAtTime(0.24 * (1 - k), t, 0.35); this._rainV[2].gain.gain.setTargetAtTime(0.05 + 0.15 * k, t, 0.6);
  }

  /** random distant metal clanks / creaks */
  ambientTick(dt, listener) {
    if (!this.ready) return;
    this._amb = (this._amb ?? 6) - dt;
    if (this._amb <= 0) {
      this._amb = rnd(7, 18);
      const a = Math.random() * 6.28, r = rnd(18, 35);
      this.play('metalDistant', { x: listener.x + Math.cos(a) * r, y: 3, z: listener.z + Math.sin(a) * r }, { vol: rnd(0.25, 0.5), ref: 6, occlude: false, verb: 2, rate: rnd(0.7, 1.1) });
    }
  }
}
