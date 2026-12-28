import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:5173/');
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
const r = await page.evaluate(async () => {
  const g = window.__game; const S = window.speechSynthesis;
  const voices = S ? S.getVoices().filter((v) => /^en/i.test(v.lang)).map((v) => v.name) : null;
  document.getElementById('btn-settings').click(); await new Promise((r) => setTimeout(r, 200));
  const cb = document.getElementById('set-voices'); cb.click();
  const on = cb.checked;
  const spoke = [];
  const orig = S && S.speak.bind(S); if (S) S.speak = (u) => { spoke.push([u.text.slice(0, 30), u.voice?.name, u.pitch]); };
  g.radio.say([['VALE', 'Test line one.'], ['PA', 'Test line two.']]);
  for (let i = 0; i < 50; i++) { g.radio.update(0.1); await new Promise((r) => setTimeout(r, 20)); }
  cb.click(); document.getElementById('btn-set-back').click();
  return { voices, on, spoke };
});
console.log(JSON.stringify(r), errs.join('\n') || 'no errors');
await ctx.close();
