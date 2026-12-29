// Frame recorder for the real game, added to the page before a run starts: window.__perfReport() gives
// frame time per mission step (or wave) and the slowest frames with what happened in them.
(() => {
  const g = window.__game, R = g.pipeline.renderer, now = () => performance.now(), F = [], T = {}; let cur = {};
  const wrap = (o, k, name) => { const f = o[k]; if (!f) return; o[k] = function (...a) { const t = now(); try { return f.apply(this, a); } finally { cur[name] = (cur[name] || 0) + now() - t; } }; };
  wrap(g, '_update', 'update'); wrap(g, '_render', 'render'); wrap(g, '_hud', 'hud'); wrap(g.zombies, 'update', 'zombies'); wrap(g.zombies, 'spawn', 'spawn'); wrap(g.world.gi, 'applyPower', 'power'); wrap(g.world, 'update', 'world');
  wrap(g.flow, 'update', 'flow'); wrap(g.fx, 'update', 'fx'); wrap(g.refl, 'render', 'mirror'); wrap(R.shadowMap, 'render', 'shadow'); wrap(g.weapons, 'update', 'weapons'); wrap(g.audio, 'play', 'audio'); wrap(R, 'compile', 'compile');
  wrap(g.level, '_finalize', 'level'); if (g.world.vis) wrap(g.world.vis, 'look', 'vis');
  const P = Object.getPrototypeOf(g.mission || {}); let hooked = null;
  const gl = R.getContext(); for (const k of ['linkProgram', 'getProgramParameter', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'texStorage3D', 'bufferData', 'generateMipmap', 'readPixels', 'finish', 'compileShader']) { const f = gl[k]; if (!f) continue; gl[k] = function (...a) { const t = now(), r = f.apply(gl, a), d = now() - t; const c = 'gl.' + k; cur[c + '#'] = (cur[c + '#'] || 0) + 1; cur[c] = (cur[c] || 0) + d; if (d > 4 && k.startsWith('tex')) (cur.big ||= []).push(k + ' ' + a.slice(0, 8).filter((q) => typeof q === 'number' && q < 5000).join('x') + ' ' + d.toFixed(0) + 'ms'); return r; }; }
  let last = 0, frame = 0, np = R.info.programs.length;
  const tick = () => {
    const t = now(), M = g.mission; if (M && M !== hooked) { hooked = M; wrap(M, 'update', 'mission'); wrap(M, '_next', 'nextStep'); wrap(M, '_use', 'use'); wrap(M, '_blast', 'blast'); wrap(M, '_spawnHorde', 'horde'); }
    if (last && g.state === 'playing') F.push({ ms: t - last, at: M ? 'step ' + M.i : 'wave ' + g.waves.wave + ' ' + g.waves.phase, t: g.time, x: +g.player.pos.x.toFixed(0), z: +g.player.pos.z.toFixed(0), z_: g.zombies.alive, prog: R.info.programs.length, tex: R.info.memory.textures, geo: R.info.memory.geometries, calls: R.info.render.calls, tris: R.info.render.triangles, c: cur });
    if (R.info.programs.length > np) { for (const p of R.info.programs.slice(np)) (cur.big ||= []).push('program ' + (p.name || p.type) + ' ' + String(p.cacheKey).split(',').slice(0, 2).join(',').slice(0, 40) + '…' + String(p.cacheKey).slice(-30)); } np = R.info.programs.length;
    cur = {}; last = t; frame++; requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__perfReset = () => { F.length = 0; };
  window.__perfReport = () => {
    const by = new Map(), out = []; for (const f of F) { if (!by.has(f.at)) by.set(f.at, []); by.get(f.at).push(f); }
    const st = (n, L) => { const s = L.map((f) => f.ms).sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1), av = (k) => (L.reduce((a, f) => a + (f[k] ?? f.c[k] ?? 0), 0) / L.length); const over = L.filter((f) => f.ms > 16.7).length, big = L.filter((f) => f.ms > 33).length;
      return `${n.padEnd(16)} n ${String(L.length).padStart(6)}  avg ${av('ms').toFixed(1).padStart(5)}  p95 ${q(.95).padStart(5)}  p99 ${q(.99).padStart(5)}  max ${q(1).padStart(6)}  >16.7ms ${String(over).padStart(4)}  >33ms ${String(big).padStart(3)} | cpu update ${av('update').toFixed(1)} render ${av('render').toFixed(1)} hud ${av('hud').toFixed(2)} power ${av('power').toFixed(2)} shadow ${av('shadow').toFixed(1)} mirror ${av('mirror').toFixed(1)} | calls ${Math.round(av('calls'))} tris ${Math.round(av('tris') / 1000)}k zombies ${av('z_').toFixed(1)}`; };
    for (const [n, L] of by) out.push(st(n, L)); out.push(st('ALL', F));
    out.push('--- slowest frames'); const S = F.map((f, i) => ({ ...f, i })).sort((a, b) => b.ms - a.ms).slice(0, 28);
    for (const f of S) { const p = F[f.i - 1] || f, d = (k) => (f[k] !== p[k] ? ` ${k} ${f[k] - p[k] > 0 ? '+' : ''}${f[k] - p[k]}` : ''); const c = Object.entries({ ...f.c }).filter(([k, v]) => (k.endsWith('#') || k === 'big' ? 0 : v > 1.2)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v.toFixed(1)}${f.c[k + '#'] ? 'x' + f.c[k + '#'] : ''}`).join(', '); out.push(`${f.ms.toFixed(0).padStart(5)} ms  ${f.at} t ${f.t.toFixed(1)} @${f.x},${f.z}${d('prog')}${d('tex')}${d('geo')} | ${c}${f.c.big ? ' || ' + f.c.big.slice(0, 6).join('; ') : ''}`); }
    return out.join('\n');
  };
})();
