// Windows test build: bundles the game with everything it needs (three.js, fonts) and wraps it in Electron.
//   cd desktop && npm install && npm run build      ->  ../dist-desktop/Sector 9-win32-x64/Sector 9.exe
import { build } from 'vite';
import { packager } from '@electron/packager';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here);
const stage = path.join(root, 'dist-desktop', '.stage'), out = path.join(root, 'dist-desktop');
fs.rmSync(stage, { recursive: true, force: true });

// menu entries only the desktop build has: maps in testing, and a way out
const MENU = `<button class="mi" data-hint="Chapter 2, work in progress. Survival waves on the hospital map." onclick="location.href=location.pathname+'?map=staldric&panel=survival'"><span class="mi-t">ST. ALDRIC</span><span class="mi-flag">TEST</span></button>
        <button class="mi" data-hint="Close the game. Progress is saved." onclick="desktop.quit()"><span class="mi-t">QUIT</span></button>`;
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('desktop build: not found: ' + a); return s.replace(a, b); };

await build({
  configFile: false, root, base: './', logLevel: 'warn',
  plugins: [{
    name: 'desktop', enforce: 'pre',
    transformIndexHtml: { order: 'pre', handler: (h) => {
      h = h.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '');
      const id = h.indexOf('id="btn-controls"'); if (id < 0) throw new Error('desktop build: menu not found');
      const end = h.indexOf('</button>', id) + 9;
      return h.slice(0, end) + '\n        ' + MENU + h.slice(end);
    } },
    transform(code, id) { if (/src[\\/]ui[\\/]style\.css$/.test(id)) return code.replace(/@import url\('https:\/\/fonts[^;]*;[^;]*;[^;]*;[^)]*\);|@import url\('https:\/\/fonts[^']*'\);/, `@import url('../../desktop/fonts/fonts.css');`); },
  }],
  build: { outDir: path.join(stage, 'game'), emptyOutDir: true, target: 'esnext', chunkSizeWarningLimit: 9000, minify: false },
  worker: { format: 'es' },
});
const html = fs.readFileSync(path.join(stage, 'game', 'index.html'), 'utf8');
const css = fs.readdirSync(path.join(stage, 'game', 'assets')).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(stage, 'game', 'assets', f), 'utf8')).join('');
if (/https?:\/\/(cdn|fonts)/.test(html + css)) throw new Error('desktop build: something still loads from the network');

const pkg = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'));
for (const f of ['main.cjs', 'preload.cjs']) fs.copyFileSync(path.join(here, f), path.join(stage, f));
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: pkg.name, productName: pkg.productName, version: pkg.version, main: 'main.cjs' }));
const electronVersion = JSON.parse(fs.readFileSync(path.join(here, 'node_modules', 'electron', 'package.json'), 'utf8')).version;
const [dir] = await packager({
  dir: stage, out, name: pkg.productName, platform: 'win32', arch: 'x64', electronVersion, overwrite: true, asar: true, prune: false,
  icon: path.join(here, 'icon.ico'), win32metadata: { ProductName: pkg.productName, FileDescription: pkg.productName },
  afterExtract: [({ buildPath }) => { for (const f of fs.readdirSync(path.join(buildPath, 'locales'))) if (f !== 'en-US.pak') fs.rmSync(path.join(buildPath, 'locales', f)); }],
});
fs.rmSync(stage, { recursive: true, force: true });
console.log('built', path.join(dir, pkg.productName + '.exe'));
