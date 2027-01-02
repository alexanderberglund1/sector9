// Wave director: per-wave composition & scaling, spawn point selection out of
// the player's sight, trickle spawning under a concurrency cap, prep phases,
// boss wave, endless mode, stuck/straggler recovery.

const rnd = (a, b) => a + Math.random() * (b - a);

export const STANDARD_WAVES = 10;

/** composition weights per wave */
function mix(w, map) {
  const m = { walker: 1 };
  // maps add their own specimens (Marrow Creek: turned riot police from wave 3)
  for (const [t, from, base, grow, max] of map?.waveTypes || []) if (w >= from) m[t] = base + Math.min(max, (w - from) * grow);
  if (w >= 2) m.crawler = 0.18 + Math.min(0.12, (w - 2) * 0.02);
  if (w >= 3) m.runner = 0.12 + Math.min(0.25, (w - 3) * 0.035);
  if (w >= 4) m.screamer = 0.05 + Math.min(0.06, (w - 4) * 0.01);
  if (w >= 5) m.brute = 0.035 + Math.min(0.07, (w - 5) * 0.012);
  return m;
}

export class WaveDirector {
  constructor(game) {
    this.g = game;
    this.reset('standard');
  }

  reset(mode) {
    this.mode = mode;
    this.wave = 0;
    this.phase = 'prep';
    this.prepT = 25;
    this.queue = [];
    this.spawnCd = 0;
    this.total = 0; this.killed = 0;
    this.bossAlive = false;
    this.maxWaves = mode === 'endless' ? Infinity : STANDARD_WAVES + 1;
  }

  get isBossWave() { return this.mode === 'standard' ? this.wave === STANDARD_WAVES + 1 : this.wave % 8 === 0; }
  get remaining() { return this.queue.length + this.g.zombies.alive; }

  startWave() {
    this.wave++;
    this.phase = 'combat';
    const w = this.wave;
    const endlessK = this.mode === 'endless' ? 1 + Math.max(0, w - 10) * 0.08 : 1;
    const hpMul = (1 + (w - 1) * 0.07) * endlessK;
    const speedMul = 1 + Math.min(0.18, (w - 1) * 0.02);
    const dmgMul = 1 + (w - 1) * 0.05;
    this.mods = { hpMul, speedMul, dmgMul };
    const q = [];
    if (this.isBossWave) {
      q.push('boss');
      for (let i = 0; i < 14 + Math.floor(w * 0.8); i++) q.push(this._pick(mix(Math.min(w, 9), this.g.map)));
    } else {
      const n = Math.round((7 + w * 4.2 + w * w * 0.32) * (this.mode === 'endless' && w > 10 ? 1 + (w - 10) * 0.05 : 1));
      for (let i = 0; i < n; i++) q.push(this._pick(mix(w, this.g.map)));
      // guarantee showcase of a newly introduced type
      const intro = { 2: 'crawler', 3: 'runner', 4: 'screamer', 5: 'brute' }[w];
      if (intro) { q.splice(3, 0, intro); if (intro !== 'brute') q.splice(6, 0, intro); }
      for (const [t, from] of this.g.map?.waveTypes || []) if (w === from) { q.splice(5, 0, t); q.splice(9, 0, t); }
      // late waves: brute pairs
      if (w >= 8) q.splice(Math.floor(q.length * 0.6), 0, 'brute');
    }
    this.queue = q;
    this.total = q.length; this.killed = 0;
    this.cap = Math.min(this.g.q.maxZombies, 10 + w * 3);
    this.spawnCd = 1.5;
    let intro = { 2: 'CRAWLERS DETECTED', 3: 'FAST MOVERS INBOUND', 4: 'SHRIEKER SIGNATURE', 5: 'HEAVY SPECIMENS' }[w];
    for (const [, from, , , , label] of this.g.map?.waveTypes || []) if (w === from && label) intro = intro ? `${intro} · ${label}` : label;
    this.g.onWaveStart(w, this.isBossWave, intro);
  }

  _pick(m) {
    let s = 0; for (const v of Object.values(m)) s += v;
    let r = Math.random() * s;
    for (const [k, v] of Object.entries(m)) { r -= v; if (r <= 0) return k; }
    return 'walker';
  }

  /** choose a spawn point: reachable, not too close, preferably not visible */
  spawnPoint(minD = 13) {
    const g = this.g, P = g.player.pos, L = g.level, F = g.flow;
    const cands = [];
    for (const [x, z, f = 0] of this.g.level.map.spawns) {
      const y = L.multi ? L.floorH(x, z, f) : 0;
      const d = Math.hypot(x - P.x, z - P.z, (y - P.y) * 2);
      if (d < minD || g.mission?.avoids(x, z, f)) continue;
      const fd = F.distAt(x, z, f);
      if (!isFinite(fd)) continue;
      const vis = d < 40 && L.los(P.x, P.z, x, z, 1.5, P.y, y) && g.inView(x, y + 1, z);
      // closer (by path) is better, but not visible
      const score = fd + (vis ? 60 : 0) + Math.random() * 12;
      cands.push({ x, z, f, score });
    }
    if (!cands.length) return null;
    cands.sort((a, b) => a.score - b.score);
    const c = cands[Math.floor(Math.random() * Math.min(3, cands.length))];
    const x = c.x + rnd(-0.6, 0.6), z = c.z + rnd(-0.6, 0.6);
    return { x, z, f: c.f, y: L.multi ? L.floorH(x, z, c.f) : 0 };
  }

  update(dt) {
    const g = this.g;
    if (this.phase === 'prep') {
      this.prepT -= dt;
      if (this.prepT <= 0) this.startWave();
      return;
    }
    if (this.phase !== 'combat') return;
    this.spawnCd -= dt;
    const alive = g.zombies.alive;
    if (this.queue.length && this.spawnCd <= 0 && alive < this.cap) {
      const burst = Math.max(this.burstN || 0, Math.random() < 0.3 ? 3 : 1); this.burstN = 0;
      for (let i = 0; i < burst && this.queue.length && g.zombies.alive < this.cap; i++) {
        const p = this.spawnPoint();
        if (!p) break;
        const type = this.queue.shift();
        if (type === 'drowned' && g.fromSea(1, this.mods).length) continue;
        g.spawnZombie(type, p.x + i * 0.7, p.z, this.mods, p.y);
      }
      this.spawnCd = Math.max(0.35, 2.2 - this.wave * 0.13) * rnd(0.6, 1.3);
    }
    if (!this.queue.length && alive === 0) {
      if (this.wave >= this.maxWaves) { this.phase = 'done'; g.onVictory(); return; }
      this.phase = 'prep';
      this.prepT = 30;
      g.onWaveCleared(this.wave);
    }
  }

  /** a shrieker's scream brings the next ones of the wave in at once, a little over the usual crowd */
  onScream() { if (this.phase === 'combat' && this.queue.length) { this.spawnCd = 0; this.burstN = Math.min(this.queue.length, 3 + Math.floor(this.wave / 4)); } }

  onKill() { this.killed++; }

  /** last few stragglers get faster so a wave never stalls */
  speedBoost(z) {
    const r = this.remaining;
    if (r <= 3 && !z.def.boss) return 1.25;
    return 1;
  }
}
