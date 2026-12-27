// Entry point.
import { loadSettings } from './core/settings.js';
import { Game } from './game/game.js';

// Visible error reporting so playtesters can screenshot problems.
const errBox = document.createElement('div');
errBox.style.cssText = 'position:fixed;left:8px;bottom:8px;max-width:46vw;z-index:99;font:12px monospace;color:#ffb3a8;background:rgba(40,0,0,.75);padding:6px 8px;white-space:pre-wrap;display:none;pointer-events:none';
document.body.appendChild(errBox);
let errN = 0;
const report = (msg) => { errN++; errBox.style.display = 'block'; errBox.textContent = `Error ${errN} (please screenshot): ${String(msg).slice(0, 300)}`; };
addEventListener('error', (e) => report(e.message + (e.filename ? ` @${e.filename.split('/').pop()}:${e.lineno}` : '')));
addEventListener('unhandledrejection', (e) => report(e.reason?.message || e.reason));

// GPU context loss (driver reset / out of video memory): tell the player and reload.
const canvas = document.getElementById('view');
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  const m = document.createElement('div');
  m.style.cssText = 'position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;background:#000;color:#ddd;font:20px sans-serif;text-align:center';
  m.textContent = 'The graphics driver reset (often low video memory). Reloading… — if this repeats, choose a lower Graphics Quality in Settings.';
  document.body.appendChild(m);
  setTimeout(() => location.reload(), 2500);
});

loadSettings();
const game = new Game();
window.__game = game;
game.load().catch((e) => {
  console.error(e);
  document.getElementById('load-label').textContent = 'Failed to start: ' + e.message;
  report(e.stack || e.message);
});
