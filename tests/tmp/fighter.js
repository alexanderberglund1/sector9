// A player for the playtests: no god mode, turns at a human speed, fires the real guns, reloads, backs away, looks for supply crates.
// window.__bot: goal {x,z,run} | look [x,y,z] | use (hold F) ; accuracy: ERR radians of wobble, a reaction time, bursts.
(() => {
  const g = window.__game, V = g.player.pos.constructor, tmp = new V(), ERR = window.__botErr ?? 0.022;
  const B = window.__bot = { goal: null, look: null, use: false, stats: { shots: 0, hurt: 0, minHp: 100, melee: 0, nades: 0 }, seen: 0, tgt: null, near: 99, hold: null };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let last = performance.now(), wob = 0, wobP = 0, tw = 0, lastHp = 100, press = 0;
  const loop = () => {
    requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    const P = g.player, I = g.input, L = g.level, W = g.weapons, M = g.mission; if (g.state !== 'playing' || (!M && !window.__survival) || P.dead) { I.keys.clear(); I.mouse.left = I.mouse.right = false; lastHp = P.hp; return; }
    if (P.hp < lastHp) B.stats.hurt += lastHp - P.hp; lastHp = P.hp; B.stats.minHp = Math.min(B.stats.minHp, P.hp);
    if (document.body.classList.contains('riding')) { I.keys.clear(); I.mouse.left = false; return; }
    const ey = P.pos.y + P.eyeHeight; let best = null, bs = 1e9; B.near = 99; let close = 0;
    for (const z of g.zombies.active) {
      if (z.dead || z.decor) continue; const d = Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z); if (d > 26 || Math.abs(z.pos.y - P.pos.y) > 4) continue;
      const b = z.b.chest; b.getWorldPosition(tmp); if (!L.los3(P.pos.x, ey, P.pos.z, tmp.x, tmp.y + 0.1, tmp.z)) continue;
      if (z.state === 'lie' && d > 6) continue; B.near = Math.min(B.near, d); if (d < 3.2) close++;
      const off = Math.abs(wrap(Math.atan2(-(tmp.x - P.pos.x), -(tmp.z - P.pos.z)) - P.yaw)), s = d + off * 2.2 - (z === B.tgt ? 1.5 : 0); if (s < bs) { bs = s; best = z; }
    }
    if (best !== B.tgt) { B.tgt = best; B.seen = now; }
    // where to look
    tw -= dt; if (tw < 0) { tw = 0.25 + Math.random() * 0.3; wob = (Math.random() * 2 - 1) * ERR; wobP = (Math.random() * 2 - 1) * ERR; }
    let yaw = P.yaw, pitch = -0.03, dist = 0;
    if (best) { const head = best.type === 'riot' || Math.sin(now * 0.0013) > 0.35; (head ? best.b.head : best.b.chest).getWorldPosition(tmp); if (head) tmp.y += 0.06; dist = Math.hypot(tmp.x - P.pos.x, tmp.z - P.pos.z); yaw = Math.atan2(-(tmp.x - P.pos.x), -(tmp.z - P.pos.z)) + wob; pitch = Math.atan2(tmp.y - ey, dist) + wobP; }
    else if (B.look) { yaw = Math.atan2(-(B.look[0] - P.pos.x), -(B.look[2] - P.pos.z)); pitch = Math.atan2(B.look[1] - ey, Math.hypot(B.look[0] - P.pos.x, B.look[2] - P.pos.z)); }
    else if (B.goal) yaw = Math.atan2(-(B.goal.x - P.pos.x), -(B.goal.z - P.pos.z));
    else if (B.face != null) yaw = B.face;
    const dy = wrap(yaw - P.yaw), dp = pitch - P.pitch, st = Math.min(1, dt * 9); P.yaw += Math.max(-6 * dt, Math.min(6 * dt, dy * st * 1.6)); P.pitch += Math.max(-4 * dt, Math.min(4 * dt, dp * st * 1.6));
    // the trigger
    const a = W.ammo[W.cur], d = W.def; I.mouse.right = !!best && dist > 7 && !B.goal;
    const on = !!best && now - B.seen > 230 && Math.abs(dy) < 0.05 + 0.25 / Math.max(1, dist) && Math.abs(dp) < 0.05 + 0.25 / Math.max(1, dist) && a.mag > 0 && dist < (d.pellets > 1 ? 12 : 24);
    if (on) { if (d.auto) { const burst = (now % 620) < (dist < 6 ? 560 : 300); I.mouse.left = burst; if (burst) I.mouse.leftPressed = true; } else if (now - press > 210) { press = now; I.mouse.left = true; I.mouse.leftPressed = true; } else I.mouse.left = false; } else I.mouse.left = false;
    if (!on && W.state === 'ready' && a.res > 0 && a.mag < d.mag * (B.near > 8 ? 0.6 : 0.12)) I.pressed.add('KeyR');
    if (a.mag === 0 && a.res === 0 && W.state === 'ready') { const o = Object.keys(W.ammo).find((k) => W.owned[k] && W.ammo[k].mag + W.ammo[k].res > 0); if (o) W.switchTo(o); }
    else if (W.cur === 'pistol' && W.state === 'ready' && B.near > 6) { const o = Object.keys(W.ammo).find((k) => k !== 'pistol' && W.owned[k] && W.ammo[k].mag + W.ammo[k].res > 20); if (o) W.switchTo(o); }
    if (close && B.near < 1.6 && (W.state === 'reload' || a.mag === 0)) { I.pressed.add('KeyV'); B.stats.melee++; }
    // the feet
    let mx = 0, mz = 0, run = false;
    if (B.near < 3.4 && best) { let ax = P.pos.x - best.pos.x, az = P.pos.z - best.pos.z, l = Math.hypot(ax, az) || 1; mx = ax / l; mz = az / l; if (B.hold) { const hx = B.hold[0] - P.pos.x, hz = B.hold[1] - P.pos.z, hl = Math.hypot(hx, hz); if (hl > B.hold[2]) { mx += hx / hl * 1.3; mz += hz / hl * 1.3; } } const c = Math.sin(now * 0.0021) * 0.6; const tx = mx; mx -= mz * c; mz += tx * c; }
    else if (B.goal && !(best && dist < 9)) { const gx = B.goal.x - P.pos.x, gz = B.goal.z - P.pos.z, l = Math.hypot(gx, gz) || 1; mx = gx / l; mz = gz / l; run = B.goal.run && !best; }
    const f = -Math.sin(P.yaw) * mx - Math.cos(P.yaw) * mz, r = Math.cos(P.yaw) * mx - Math.sin(P.yaw) * mz, K = (c, v) => (v ? I.keys.add(c) : I.keys.delete(c));
    K('KeyW', f > 0.35); K('KeyS', f < -0.35); K('KeyD', r > 0.35); K('KeyA', r < -0.35); K('ShiftLeft', run && f > 0.8);
    K('KeyF', B.use && B.near > 3.4);
    if (P.hp < 45) I.pressed.add('KeyH');
    if (close >= 1 && W.grenadesN > 0 && g.zombies.active.filter((z) => !z.dead && !z.decor && Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z) < 12).length > 7 && now - (B.nadeT || 0) > 6000) { B.nadeT = now; B.stats.nades++; I.pressed.add('KeyG'); }
  };
  loop();
})();
