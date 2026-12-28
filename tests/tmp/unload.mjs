import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: true, args: ['--use-angle=d3d11'] });
for (const play of [true, false]) {
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:5173/');
  await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 400000, polling: 500 });
  await page.mouse.click(5, 5); // user activation, as a real player has
  if (play) await page.evaluate(() => { const g = window.__game; g.testMode = true; g.startRun('standard'); });
  await page.waitForTimeout(800);
  let prompted = false;
  page.on('dialog', async (d) => { prompted = d.type() === 'beforeunload'; await d.dismiss(); });
  await page.close({ runBeforeUnload: true });
  await new Promise((r) => setTimeout(r, 1000));
  console.log(play ? 'in run:' : 'in menu:', prompted ? 'asked before closing' : 'closed without asking', '| page still open:', !page.isClosed());
}
await ctx.close();
