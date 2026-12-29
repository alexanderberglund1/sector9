// does memory grow while a map is played? every 15 s: exact JS heap after a forced collection, renderer counts, and the memory of the browser's processes.
// env MAP, SECS, SHOTS=1 (takes a picture every second, as the picture tests do), MOVE=1 (jumps between spawn points)
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
const E = process.env, SECS = +(E.SECS || 150);
const b = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: 1280, height: 720 } });
page.on('crash', () => { console.log('PAGE CRASHED at', ((Date.now() - t0) / 1000).toFixed(0), 's'); process.exit(1); });
const cdp = await page.context().newCDPSession(page), bcdp = await b.newBrowserCDPSession(); let t0 = Date.now();
await page.goto(`http://127.0.0.1:5173/?map=${E.MAP || 'metro'}&quality=${E.Q || 'medium'}`); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 600000, polling: 500 });
await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.player.god = true; g.input.locked = true; g.waves.prepT = 1e9; });
t0 = Date.now(); let next = 0;
while (Date.now() - t0 < SECS * 1000) {
  await page.evaluate((move) => { const g = window.__game, P = g.player.pos, S = g.map.spawns; if (move) { const s = S[Math.floor(Math.random() * S.length)]; P.set(s[0], g.level.multi ? g.level.floorH(s[0], s[1], s[2] || 0) : 0, s[1]); g.player.yaw = Math.random() * 6.28; }
    for (const z of g.zombies.active) if (!z.dead && Math.random() < 0.25) z.damage(999, 'head', z.pos, z.lastHitDir, {}); if (g.zombies.alive < 10) { const p = g.waves.spawnPoint(6); if (p) g.spawnZombie(['walker', 'runner', 'lineman', 'brute'][Math.floor(Math.random() * 4)], p.x, p.z, {}, p.y); } }, !!E.MOVE);
  if (E.SHOTS) await page.screenshot(); await page.waitForTimeout(1000);
  if (Date.now() - t0 > next) { next += 15000; await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics.map((q) => [q.name, q.value]));
    const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize, info = await page.evaluate(() => { const r = window.__game.pipeline.renderer.info; return [r.memory.geometries, r.memory.textures, r.programs.length, window.__game.audio.voices?.length]; });
    const pr = (await bcdp.send('SystemInfo.getProcessInfo')).processInfo, ws = pr.filter((p) => /renderer|GPU/i.test(p.type)).map((p) => { try { return p.type[0] + Math.round(+execSync(`powershell -NoProfile -Command "(Get-Process -Id ${p.id}).PrivateMemorySize64"`).toString() / 1e6); } catch { return p.type[0] + '?'; } });
    console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4), 's heap', (heap / 1e6).toFixed(1), 'MB | geometries, textures, programs, voices', info.join(' '), '| private MB', ws.join(' ')); void m; }
}
await b.close();
