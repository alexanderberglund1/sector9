// Esc opens and closes the pause menu, with the browser's real mouse capture (HEAD=1: a visible window, which must be in front or Windows refuses the capture); then the class screen
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('test-profile', { headless: process.env.HEAD !== '1', viewport: { width: 1600, height: 900 }, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(), errs = [];
page.on('pageerror', (e) => errs.push('[pageerror] ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/X4000|X3557|X3595|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 200)); });
page.on('response', (r) => { if (r.status() === 404) errs.push('404 ' + r.url()); });
page.on('dialog', (d) => d.accept());
await page.goto('http://127.0.0.1:5173/?map=' + (process.env.MAP || 'sector9'));
await page.waitForFunction(() => window.__game?.state === 'menu', null, { timeout: 300000, polling: 300 }); await page.waitForTimeout(1500);
const st = (n) => page.evaluate(() => { const g = window.__game, v = (i) => !document.getElementById(i).classList.contains('hidden'); return { state: g.state, locked: g.input.locked, resuming: !!g._resuming, pause: v('pause'), hint: v('click-resume'), settings: v('settings'), t: +g.stats?.time.toFixed(2) }; }).then((s) => console.log(n.padEnd(34), JSON.stringify(s)));
const W = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: `test-shots/pm_${n}.png` });
await page.click('#btn-survival'); await W(400); await page.click('#btn-play'); await W(900); await st('started');
// Playwright's own Escape goes to the page and not to the browser: let go of the mouse the way the browser does, with the key press alongside
const esc = async (browser) => { if (browser) await page.evaluate(() => document.exitPointerLock()); await page.keyboard.press('Escape'); };
await esc(true); await W(500); await st('Esc 1 (browser frees the mouse)'); await shot('paused');
await W(1500); await esc(false); await W(60); await st('Esc 2, right after'); await W(700); await st('Esc 2, 0.7 s later'); await shot('resuming');
await page.keyboard.down('KeyW'); await W(500); await st('W pressed'); await page.keyboard.up('KeyW');
await esc(true); await W(600); await st('Esc again'); await page.click('#btn-resume'); await W(1600); await st('RESUME clicked'); 
await esc(true); await W(500); await page.click('#btn-settings2'); await W(300); await st('settings'); await esc(false); await W(300); await st('Esc: back to pause'); await esc(false); await W(500); await st('Esc: goes on / waits'); await esc(false); await W(300); await st('Esc while waiting: menu again');
await page.click('#btn-savequit'); await W(1200); await st('save & quit');
// classes
await page.click('#btn-class'); await W(700); await shot('cls_a');
const cs = (n) => page.evaluate(() => ({ active: document.querySelector('.cls-card.sel .cls-name').textContent, viewed: document.querySelector('.cls-card.view .cls-name').textContent, btn: document.getElementById('btn-cls-apply').textContent, stored: JSON.parse(localStorage.getItem('sector9.classes.v1') || '{}').selected })).then((s) => console.log(n.padEnd(34), JSON.stringify(s)));
await cs('class screen'); await page.click('.cls-card[data-id="demolisher"]').catch(() => page.click('.cls-card:nth-child(4)')); await W(400); await cs('looked at another'); await shot('cls_b');
await page.click('#btn-cls-apply'); await W(900); await cs('applied'); await shot('cls_c');
await page.keyboard.press('ArrowRight'); await W(200); await cs('arrow right'); await page.keyboard.press('Escape'); await W(500);
console.log('menu says', await page.evaluate(() => document.getElementById('menu-class').textContent)); await shot('menu');
await page.click('#btn-class'); await W(300); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter'); await W(300); await cs('arrows and Enter');
console.log(errs.length ? errs.join('\n') : 'no errors'); await ctx.close();
