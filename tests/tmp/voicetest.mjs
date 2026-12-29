// recorded voices in the real game: every line of the chapter has its file, the voice can be heard, someone present speaks from
// where they stand, pausing stops the clock, the setting turns it off, and a browser with old saved settings gets voices too.
// env CH (ch0 to ch3), OUT=<folder>: also writes what radio, loudspeaker and direct speech sound like (32-bit float files, 24 kHz)
import { chromium } from 'playwright'; import fs from 'node:fs';
const CH = process.env.CH || 'ch0', MAP = { ch0: 'sector9', ch1: 'marrow', ch2: 'staldric', ch3: 'metro' }[CH], URL_ = process.env.URL || 'http://127.0.0.1:5173/';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message)); page.on('response', (r) => { if (r.status() >= 400 && /voice/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
await page.addInitScript(() => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('sector9.settings.v1', JSON.stringify({ quality: 'low', volume: 0.8, voices: false })); } });   // saved before voices existed
await page.goto(URL_ + '?map=' + MAP); await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 150000, polling: 300 });
const r = await page.evaluate(async ([CH, wav]) => {
  const g = window.__game, out = {}, sleep = (ms) => new Promise((q) => setTimeout(q, ms));
  g.testMode = true; g.startChapter(CH, false); g.player.god = true; g.input.locked = true; const R = g.radio, A = g.audio;
  await R.ready; out.lines = Object.keys(R.index).length; out.context = A.ctx.state; g._syncSettings(); out.onByDefault = document.getElementById('set-voices').checked;
  // every line of this chapter
  const S = new Set(), walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) for (let i = 0; i + 1 < o.length; i++) if (/^(VALE|OKOYE|PA|REYES|HOLLIS|PILOT|HARKER)$/.test(o[i]) && typeof o[i + 1] === 'string') S.add(o[i] + '|' + o[i + 1]); for (const v of Object.values(o)) walk(v); };
  walk({ s: g.mission.ch.steps, n: g.mission.ch.npcs }); const all = [...S].map((x) => x.split('|')); out.chapter = all.length; out.missing = [];
  for (const [w, t] of all) { const b = await R._load(w, t); if (!b || b.byteLength < 2000) out.missing.push(w + ' ' + t); }
  // heard: level at the output while a line plays
  const an = A.ctx.createAnalyser(); an.fftSize = 2048; const d = new Float32Array(2048), hear = async (v, ms) => { v.gain.connect(an); let s = 0, n = 0; const t0 = performance.now(); while (performance.now() - t0 < ms) { an.getFloatTimeDomainData(d); for (const x of d) s += x * x; n += d.length; await sleep(25); } return +(10 * Math.log10(s / n + 1e-12)).toFixed(1); };
  const speak = async (l) => { R.clear(); R.gap = 0; R.say([l]); const t0 = performance.now(); while (!R._v && performance.now() - t0 < 3000) await sleep(10); return R._v; };
  const pick = (w) => all.find((l) => l[0] === w && l[1].length > 40) || all.find((l) => l[0] === w);
  out.heard = {}; for (const w of new Set(all.map((l) => l[0]))) { const v = await speak(pick(w)); out.heard[w] = v ? [v.mode, await hear(v, 1500), 'subtitle ' + document.querySelector('#radio .r-who')?.textContent] : 'SILENT'; }
  // in person
  const id = Object.keys(g.mission.npcs)[0];
  if (id) { const n = g.mission.npcs[id], P = g.player.pos; const was = [n.active, n.pos.clone()]; n.active = true; n.pos.set(P.x + 3, P.y, P.z); const v = await speak(pick(id.toUpperCase())); out.inPerson = [v?.mode, v?.panner?.positionX.value.toFixed(1), n.pos.x.toFixed(1), v && await hear(v, 1200)]; n.active = was[0]; n.pos.copy(was[1]); }
  // pause and resume
  const long = all.slice().sort((a, b) => b[1].length - a[1].length)[0]; await speak(long); await sleep(500); g.pause?.(); await sleep(300); const c0 = A.ctx.currentTime, t0 = R.t; await sleep(600); out.paused = [g.state, A.ctx.currentTime - c0 < 0.02, R.t === t0]; g.resume?.(); await sleep(400); out.resumed = [g.state, !!R._v, R.speaking];
  // skip, the end of a line, off
  R.skip(); out.skipped = !R._v && !R.speaking; const sh = all.slice().sort((a, b) => a[1].length - b[1].length)[0]; await speak(sh); await sleep(6500); out.ended = [sh[1], !R.busy, !R.speaking];
  const s = (await import('/src/core/settings.js').catch(() => null))?.settings; const box = document.getElementById('set-voices'); box.checked = false; box.dispatchEvent(new Event('change')); box.dispatchEvent(new Event('input')); const off = await speak(sh); out.off = [!off, s ? s.voice : 'n/a', R.cur?.text === sh[1]]; box.checked = true; box.dispatchEvent(new Event('change')); box.dispatchEvent(new Event('input'));
  const wavs = []; if (wav) { const { speechChain } = await import('/src/audio/audio.js'); for (const [mode, w] of [['radio', 'OKOYE'], ['radio', 'VALE'], ['pa', 'PA'], ['near', 'REYES'], ['near', 'HOLLIS'], ['radio', 'PILOT'], ['radio', 'HARKER']]) { const l = pick(w); if (!l) continue; const b = await A.ctx.decodeAudioData((await R._load(...l)).slice(0)), o = new OfflineAudioContext(1, Math.ceil((b.duration + 0.6) * 24000), 24000), q = o.createBufferSource(); q.buffer = b; const c = speechChain(o, q, mode); c.out.connect(o.destination); q.start(); const x = (await o.startRendering()).getChannelData(0); let s = ''; const u = new Uint8Array(x.buffer); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); wavs.push([mode, w, l[1], btoa(s)]); } }
  return { out, wavs };
}, [CH, !!process.env.OUT]);
console.log(JSON.stringify(r.out, null, 1)); if (process.env.OUT) { fs.mkdirSync(process.env.OUT, { recursive: true }); fs.writeFileSync(`${process.env.OUT}/${CH}.json`, JSON.stringify(r.wavs.map((w) => w.slice(0, 3)))); r.wavs.forEach((w, i) => fs.writeFileSync(`${process.env.OUT}/${CH}_${i}.f32`, Buffer.from(w[3], 'base64'))); }
console.log(errs.length ? errs.slice(0, 6).join('\n') : 'no errors'); await ctx.close();
