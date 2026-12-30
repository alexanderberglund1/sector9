// one gun held on aim over time, without any test light: does the sight picture glow? args: gun; env X,Z,YAW, MAP
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.PROFILE || 'test-profile', { headless: true, viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = ctx.pages()[0] || await ctx.newPage(); const gun = process.argv[2] || 'dbarrel';
await page.goto('http://127.0.0.1:5173/'); await page.waitForFunction((k) => window.__game?.state === 'menu' && !!window.__game.weapons.loadLate() && window.__game.weapons.models[k].groups.lhand, gun, { timeout: 100000, polling: 300 });
await page.evaluate(([k, x, z, y]) => { const g = window.__game; g.testMode = true; g.startRun('standard'); g.input.locked = true; g.player.god = true; g.waves.prepT = 1e9; g.player.pos.set(x, 0, z); g.player.yaw = y; g.player.pitch = 0; g.weapons.give(k); g.input.mouse.right = true; }, [gun, +(process.env.X || 24.5), +(process.env.Z || 27.5), +(process.env.YAW || -1.5708)]);
await page.addStyleTag({ content: '#hud{display:none!important}' }); await page.waitForTimeout(1500);
for (let i = 0; i < +(process.env.N || 12); i++) { await page.screenshot({ path: `test-shots/ag${process.env.T || ''}_${i}.png`, clip: JSON.parse(process.env.CLIP || '{"x":240,"y":135,"width":480,"height":405}') }); if (i === 0 || i === 6) console.log(await page.evaluate(() => { const g = window.__game, W = g.weapons; return JSON.stringify({ muzzleI: W.muzzleLight?.intensity, vm: W.vmMuzzleLight?.intensity, flash: W.flash?.visible }); })); await page.waitForTimeout(170); }
await ctx.close();
