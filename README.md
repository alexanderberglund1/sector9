# Sector 9: Outbreak

A browser first-person zombie survival shooter: fight waves of infected through an abandoned
research facility, buy gear between waves, level up a class and take down the final boss.

**Play:** https://alexanderberglund1.github.io/sector9/

Built with Three.js, Vite and Web Audio. Every texture, model and sound is generated in code.

## Controls
WASD move · Shift sprint · Ctrl/C crouch · Space jump · Q/E lean · LMB fire · RMB aim · R reload ·
F flashlight · G grenade · V melee · H stim · 1–5 / wheel weapons · B supply terminal (between waves) · Enter start wave early

## Develop
```
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # static site in dist/
```
Pushing to `main` builds and deploys to GitHub Pages automatically (`.github/workflows/deploy.yml`).
