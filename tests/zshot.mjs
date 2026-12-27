import { chromium } from 'playwright';
const browser = await chromium.launchPersistentContext('test-profile', { headless: true, viewport: { width: 1280, height: 720 }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = browser.pages()[0] || await browser.newPage();
page.on('console', (m) => { if (!/GPU stall|X3595|f_pick/.test(m.text())) console.log(`[${m.type()}] ${m.text().slice(0, 800)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack));
await page.goto('http://127.0.0.1:5173/?quality=high');
await page.waitForFunction(() => window.__dbg && window.__dbg.ready, null, { timeout: 400000, polling: 500 });
const shots = JSON.parse(process.argv[2] || '[]');
for (const s of shots) {
  await page.evaluate((s) => { if (s.lineup) window.__spawnLineup(...s.lineup); if (s.one) window.__spawnOne(...s.one); window.__freeze = !!s.freeze; window.__dbg.look(...s.cam); }, s);
  await page.waitForTimeout(s.wait || 1500);
  await page.screenshot({ path: `test-shots/${s.name}.png` });
  console.log('shot', s.name);
}
await browser.close();
