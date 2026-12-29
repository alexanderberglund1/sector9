// Desktop shell: one window, no browser menus or shortcuts, files served from the package.
const { app, BrowserWindow, Menu, protocol, session, ipcMain } = require('electron');
const fs = require('node:fs/promises'), path = require('node:path');

const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2', bin: 'application/octet-stream', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', wasm: 'application/wasm' };
const GAME = path.join(__dirname, 'game');

// the dedicated graphics card, full speed when another window has focus, sound from the first frame
for (const s of ['force_high_performance_gpu', 'ignore-gpu-blocklist', 'disable-renderer-backgrounding', 'disable-backgrounding-occluded-windows']) app.commandLine.appendSwitch(s);
app.commandLine.appendSwitch('use-angle', arg('angle') || 'd3d11');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.argv.includes('--uncapped')) { app.commandLine.appendSwitch('disable-frame-rate-limit'); app.commandLine.appendSwitch('disable-gpu-vsync'); }

protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('game', async (req) => {
    const file = path.normalize(path.join(GAME, decodeURIComponent(new URL(req.url).pathname)));
    if (!file.startsWith(GAME + path.sep)) return new Response('', { status: 403 });
    try { return new Response(await fs.readFile(file), { headers: { 'content-type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream' } }); } catch { return new Response('', { status: 404 }); }
  });
  // the game is offline: nothing may leave the machine
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) => cb({ cancel: true }));

  const windowed = process.argv.includes('--windowed');
  const win = new BrowserWindow({
    width: 1600, height: 900, fullscreen: !windowed, backgroundColor: '#000000', show: false, title: 'Sector 9', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());
  win.on('page-title-updated', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('game://sector9/')) e.preventDefault(); });
  // the game's "leave this page?" guard is for browser tabs: here closing the window means closing
  win.webContents.on('will-prevent-unload', (e) => e.preventDefault());
  ipcMain.on('quit', () => { win.destroy(); app.quit(); });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown' || i.isAutoRepeat) return;
    if (i.key === 'F11' || (i.key === 'Enter' && i.alt)) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (i.key === 'F12') win.webContents.toggleDevTools();
  });
  const map = arg('map');
  win.loadURL('game://sector9/index.html' + (map ? `?map=${encodeURIComponent(map)}` : ''));
});
app.on('window-all-closed', () => app.quit());
