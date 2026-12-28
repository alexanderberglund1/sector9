import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 640, height: 360 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
if (process.env.FLAT) await page.addInitScript(() => { window.__flat = 1; });
await page.addInitScript(([a,b]) => { window.__d0 = a; window.__d1 = b; window.__parts = ['pelvis','spine','chest','hipL','knL','anL','toL','hipR','knR','anR','toR']; }, [+(process.env.D0||-1), +(process.env.D1||-1)]);
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async ([type, noh]) => {
  const g = window.__game; g.testMode = true; g.startRun('standard'); g.waves.prepT = 1e9; g.player.god = true;
  await new Promise((r) => setTimeout(r, 1000));
  const m = await import('/src/zombies/ragdoll.js'); m.Ragdoll.noHinge = noh;
  { let sd = 12345; Math.random = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); }
  const z = g.spawnZombie(type, 14, 19, {}); z.state = 'chase'; z.stateT = 9; z.yaw = 0;
  await new Promise((r) => setTimeout(r, 500));
  z.damage(z.hp + 5, 'torso', z.pos.clone().setY(1.3), z.pos.clone().set(0, 0, -1), {});
  const R = z.rag; R.constructor.noHinge = noh; const same = R.constructor === m.Ragdoll; const NAMES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'skull', 'shL', 'elL', 'wrL', 'tipL', 'shR', 'elR', 'wrR', 'tipR', 'hipL', 'knL', 'anL', 'toL', 'hipR', 'knR', 'anR', 'toR'];
  const out = []; let prevKE = 0;
  const lvl = window.__flat ? { collide() { return false; }, groundAt() { return 0; } } : g.level;
  for (let s = 0; s < 220; s++) {
    R.step(1 / 90, lvl);
    let ke = 0, mx = 0, mi = 0;
    for (let i = 0; i < NAMES.length; i++) { const v2 = (R.v[i*3]**2 + R.v[i*3+1]**2 + R.v[i*3+2]**2)/8100; ke += v2; if (v2 > mx) { mx = v2; mi = i; } }
    if (s >= window.__d0 && s <= window.__d1) { const P=(n)=>{const i=NAMES.indexOf(n);return n+':'+[R.p[i*3],R.p[i*3+1],R.p[i*3+2]].map(v=>v.toFixed(3)).join(',')+' v'+Math.hypot(R.v[i*3],R.v[i*3+1],R.v[i*3+2]).toFixed(2)+' c'+R.contact[i];}; out.push([s, (window.__parts||['chest','neck','shR','elR','wrR','tipR','shL','skull']).map(P).join(' | ')]); }
    if (s % 10 === 0 || ke > prevKE * 1.6 + 1e-5) out.push([s, +(ke * 8100).toFixed(2), NAMES[mi], +(Math.sqrt(mx) * 90).toFixed(2), +R.p[1].toFixed(2), +R.p[mi*3+1].toFixed(2)]);
    prevKE = ke;
  }
  out.unshift(['same', same]); return out;
}, [process.argv[2] || 'brute', !!process.env.NOH]);
for (const l of r) console.log(JSON.stringify(l));
await ctx.close();
