import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  server: { port: 5173, host: '127.0.0.1' },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 4000, minify: false,
    // three.js loads from its CDN via the import map in index.html
    rollupOptions: { external: ['three', /^three\/addons\//] },
  },
  // workers get no import map, so the body-mesh worker bundles the parts of three.js it uses
  worker: { format: 'es' },
});
