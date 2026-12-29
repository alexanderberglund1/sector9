// Printed matter for Line 4: station name mosaics, the line map, route signs, adverts, notices and what
// the stranded wrote on the walls. Same sheets as the hospital's artwork (wardart.js).
import { PAD, rnd, face, paper, age, lines, text, daub, cross } from './wardart.js';

const GREEN = '#1d5240', CREAM = '#e4dcc4', GOLD = '#b98a2a', INK = '#16201c', RED = '#8e1b14', SOOT = '#1c1714';
const fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2); };
const mid = (g, s, x, y, c, max) => { g.textAlign = 'center'; g.fillStyle = c; g.fillText(s, x, y, max); g.textAlign = 'left'; };
/** redraw a finished picture as mosaic: small tesserae with grout and a little colour drift */
const mosaic = (g, w, h, n = 5) => {
  const c = g.canvas, m = g.getTransform(), src = g.getImageData(m.e, m.f, w, h).data, r = rnd(17); void c;
  g.fillStyle = '#4a453b'; g.fillRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
  for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) {
    const i = (Math.min(h - 1, y + (n >> 1)) * w + Math.min(w - 1, x + (n >> 1))) * 4, k = 0.86 + r() * 0.24;
    if (r() < 0.004) continue;
    g.fillStyle = `rgb(${src[i] * k | 0},${src[i + 1] * k | 0},${src[i + 2] * k | 0})`; g.fillRect(x + 0.4, y + 0.4, n - 0.9, n - 0.9);
  }
};
const bullet = (g, x, y, r) => { g.fillStyle = GREEN; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); face(g, r * 1.55, 700); mid(g, '4', x, y + r * 0.54, CREAM); };
const STOPS = ['ST. ALDRIC', 'CIVIC HALL', 'HARBOUR ST', 'PIER 9', 'EASTBANK', 'HALVARD PARK', 'AIRPORT'];

/** [sheet, pixel width, pixel height, draw] */
export const METRO = {
  name: ['print', 800, 150, (g, w, h) => {
    fill(g, w, h, GREEN); g.strokeStyle = GOLD; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.strokeStyle = CREAM; g.lineWidth = 3; g.strokeRect(22, 22, w - 44, h - 44);
    face(g, 96, 700); mid(g, 'HARBOUR STREET', w / 2, h / 2 + 33, CREAM, w - 90); mosaic(g, w, h, 5); age(g, w, h, 5);
  }],
  four: ['print', 150, 150, (g, w, h) => { fill(g, w, h, CREAM); g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); bullet(g, w / 2, h / 2, 54); mosaic(g, w, h, 5); }],
  post: ['print', 300, 84, (g, w, h) => { fill(g, w, h, '#12241d'); g.fillStyle = GOLD; g.fillRect(-PAD, h - 12, w + PAD * 2, 5); face(g, 40, 700); mid(g, 'HARBOUR ST', w / 2, 50, CREAM, w - 24); age(g, w, h, 8); }],
  map: ['print', 760, 80, (g, w, h) => {
    fill(g, w, h, '#ddd6c2'); bullet(g, 34, h / 2, 24); g.strokeStyle = GREEN; g.lineWidth = 9; g.beginPath(); g.moveTo(80, 52); g.lineTo(w - 20, 52); g.stroke();
    STOPS.forEach((s, i) => { const x = 110 + i * 98, here = i === 2; g.fillStyle = here ? RED : '#f2ecd8'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(x, 52, here ? 9 : 7, 0, 7); g.fill(); g.stroke(); face(g, 15, 700); mid(g, s, x, 28, here ? RED : INK, 92); });
    g.strokeStyle = RED; g.lineWidth = 4; for (const x of [502, 600, 698]) { g.beginPath(); g.moveTo(x - 11, 41); g.lineTo(x + 11, 63); g.moveTo(x + 11, 41); g.lineTo(x - 11, 63); g.stroke(); } age(g, w, h, 12);
  }],
  network: ['print', 420, 560, (g, w, h) => {
    fill(g, w, h, '#ddd9ca'); g.fillStyle = GREEN; g.fillRect(-PAD, -PAD, w + PAD * 2, 64); face(g, 36, 700); text(g, 'CITY TRANSIT', 16, 42, CREAM);
    g.fillStyle = '#a9bfc4'; g.beginPath(); g.moveTo(-PAD, 340); g.bezierCurveTo(140, 290, 220, 400, w + PAD, 320); g.lineTo(w + PAD, 384); g.bezierCurveTo(220, 460, 140, 350, -PAD, 400); g.fill();
    const L = (c, p) => { g.strokeStyle = c; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); for (const [x, y] of p) { g.fillStyle = '#f4efe0'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke(); } };
    L('#8c2f28', [[40, 120], [120, 160], [210, 230], [210, 300], [330, 420], [380, 500]]); L('#2b4f86', [[380, 110], [300, 160], [210, 230], [110, 270], [40, 470]]); L(GREEN, [[60, 210], [120, 230], [210, 230], [280, 300], [280, 440], [180, 500], [60, 520]]);
    face(g, 17, 700); text(g, 'HARBOUR ST', 224, 226, RED); g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.ellipse(262, 221, 66, 20, 0, 0, 7); g.stroke(); face(g, 13); text(g, 'PIER 9', 292, 304, INK); text(g, 'HALVARD PARK', 296, 446, INK); text(g, 'AIRPORT', 26, 544, INK); age(g, w, h, 31, 2);
  }],
  dest: ['lit', 300, 62, (g, w, h) => { fill(g, w, h, '#050403'); g.fillStyle = '#e0a030'; face(g, 52, 700); text(g, '4', 14, 48, '#e8a83a'); text(g, 'PIER 9', 74, 48, '#e8a83a'); g.fillStyle = 'rgba(0,0,0,0.55)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1.4, h); }],
  destOff: ['print', 300, 62, (g, w, h) => { fill(g, w, h, '#0a0a09'); face(g, 52, 700); text(g, '4', 14, 48, '#3a2f1c'); text(g, 'PIER 9', 74, 48, '#3a2f1c'); }],
  board: ['lit', 420, 130, (g, w, h) => { fill(g, w, h, '#050403'); face(g, 34, 700); text(g, 'LINE 4   PIER 9', 16, 42, '#d8922c'); text(g, 'ALL SERVICE SUSPENDED', 16, 78, '#d8922c', w - 30); text(g, 'STAY WHERE YOU ARE', 16, 114, '#d8922c', w - 30); g.fillStyle = 'rgba(0,0,0,0.5)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4); }],
  // ---- adverts: car cards 2 : 1-ish, posters 2 : 3
  adHalvard: ['print', 500, 96, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#d7dedb'); q.addColorStop(1, '#7ea1ac'); fill(g, w, h, q); face(g, 40, 700); text(g, 'TOMORROW, WITHOUT ILLNESS.', 16, 44, '#17394c', w - 120); face(g, 20); text(g, 'Join the Halvard volunteer programme. Paid. Safe. Proud.', 16, 76, '#17394c', w - 130); g.fillStyle = '#17394c'; g.beginPath(); g.arc(w - 52, h / 2, 32, 0, 7); g.fill(); cross(g, w - 52, h / 2, 36, '#d7dedb'); age(g, w, h, 3); }],
  adCoffee: ['print', 500, 96, (g, w, h) => { fill(g, w, h, '#5a3420'); g.fillStyle = '#d9a13a'; g.fillRect(-PAD, h - 16, w + PAD * 2, 16 + PAD); face(g, 50, 700); text(g, 'STILL AWAKE?', 18, 52, '#efe0c4'); face(g, 21); text(g, 'Dockside Coffee. All night, every night.', 20, 76, '#efe0c4'); g.strokeStyle = '#efe0c4'; g.lineWidth = 5; g.strokeRect(410, 34, 40, 38); g.beginPath(); g.arc(454, 52, 11, -1.5, 1.5); g.stroke(); age(g, w, h, 7); }],
  adLaw: ['print', 500, 96, (g, w, h) => { fill(g, w, h, '#d8bf38'); face(g, 46, 700); text(g, 'HURT AT WORK?', 16, 48, '#1b1a14'); face(g, 26, 700); text(g, 'CALL BRANDT & COLE  555-0144', 16, 80, '#8e1b14'); age(g, w, h, 11); }],
  adMask: ['print', 500, 96, (g, w, h) => { fill(g, w, h, '#c9d3d0'); g.fillStyle = RED; g.fillRect(-PAD, -PAD, 96, h + PAD * 2); face(g, 70, 700); mid(g, '!', 42, 74, '#eee'); face(g, 30, 700); text(g, 'FEVER? DO NOT TRAVEL.', 110, 42, INK, 380); face(g, 21); text(g, 'Tell a member of staff. Stay in your seat.', 110, 74, INK, 380); age(g, w, h, 13); }],
  posterPier: ['print', 300, 440, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e6b566'); q.addColorStop(0.5, '#c96b3c'); q.addColorStop(0.52, '#24586a'); q.addColorStop(1, '#123240'); fill(g, w, h, q);
    g.fillStyle = '#f2ddb0'; g.beginPath(); g.arc(w * 0.62, h * 0.4, 44, 0, 7); g.fill(); g.fillStyle = '#1d1a1e'; g.fillRect(-PAD, h * 0.5, w * 0.7, 8); for (let i = 0; i < 6; i++) g.fillRect(16 + i * 36, h * 0.5, 5, 60); g.beginPath(); g.arc(70, h * 0.4, 48, 0, 7); g.lineWidth = 5; g.strokeStyle = '#1d1a1e'; g.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8; g.beginPath(); g.moveTo(70 + Math.cos(a) * 48, h * 0.4 + Math.sin(a) * 48); g.lineTo(70 - Math.cos(a) * 48, h * 0.4 - Math.sin(a) * 48); g.lineWidth = 2; g.stroke(); }
    face(g, 72, 700); mid(g, 'PIER 9', w / 2, 74, '#2a1d1a'); face(g, 26, 700); mid(g, 'SUMMER STARTS AT THE', w / 2, h - 66, '#efe0c4', w - 30); mid(g, 'END OF LINE 4', w / 2, h - 34, '#efe0c4', w - 30); age(g, w, h, 21, 2);
  }],
  posterHalvard: ['print', 300, 440, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#dfe6e3'); q.addColorStop(1, '#6f97a4'); fill(g, w, h, q); { // a man in profile, one flat dark shape against the light
      g.fillStyle = '#f0e2bd'; g.beginPath(); g.arc(w * 0.56, 178, 104, 0, 7); g.fill(); g.fillStyle = '#17394c'; g.beginPath(); g.moveTo(34, 340);
      for (const [x1, y1, x2, y2, x, y] of [[40, 286, 84, 274, 112, 262], [122, 256, 120, 238, 116, 226], [84, 206, 82, 128, 126, 104], [166, 84, 208, 104, 206, 144], [206, 152, 210, 158, 216, 170], [222, 180, 218, 184, 208, 186], [212, 194, 208, 198, 206, 202], [208, 210, 204, 214, 202, 218], [200, 236, 180, 236, 170, 236], [168, 252, 176, 262, 190, 268], [234, 280, 262, 296, 266, 340]]) g.bezierCurveTo(x1, y1, x2, y2, x, y);
      g.closePath(); g.fill(); } face(g, 34, 700); mid(g, 'I VOLUNTEERED.', w / 2, 366, '#17394c', w - 24); face(g, 20); mid(g, 'Halvard Biosciences clinical trials', w / 2, 398, '#17394c', w - 24); age(g, w, h, 27, 2); }],
  posterCurfew: ['print', 300, 440, (g, w, h) => { fill(g, w, h, '#d9d4c0'); g.fillStyle = RED; g.fillRect(-PAD, -PAD, w + PAD * 2, 92); face(g, 60, 700); mid(g, 'CURFEW', w / 2, 66, '#efe8d8'); face(g, 28, 700); mid(g, '20:00 – 06:00', w / 2, 132, INK); face(g, 18); ['No travel without a pass.', 'Stations close at 19:30.', 'Report anyone with a fever.', 'Do not approach the sick.', 'Do not hide the sick.'].forEach((s, i) => text(g, '•  ' + s, 24, 178 + i * 30, INK, w - 40)); lines(g, 24, 344, 240, 4, 15, 9, 'rgba(30,30,30,0.5)'); age(g, w, h, 33, 2); }],
  closed: ['print', 300, 200, (g, w, h) => { paper(g, w, h, '#d9d4c4'); face(g, 42, 700); mid(g, 'STATION', w / 2, 56, RED); mid(g, 'CLOSED', w / 2, 98, RED); face(g, 18); mid(g, 'by order of the Civil Defence', w / 2, 134, INK); mid(g, 'Trains do not stop here', w / 2, 160, INK); age(g, w, h, 41, 2); }],
  volts: ['print', 170, 150, (g, w, h) => { fill(g, w, h, '#c79a1c'); g.strokeStyle = SOOT; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = SOOT; g.beginPath(); g.moveTo(92, 16); g.lineTo(62, 62); g.lineTo(82, 62); g.lineTo(70, 98); g.lineTo(108, 48); g.lineTo(88, 48); g.fill(); face(g, 26, 700); mid(g, '750 V DC', w / 2, 122, SOOT); age(g, w, h, 3); }],
  river: ['print', 420, 110, (g, w, h) => { fill(g, w, h, '#c08f1f'); for (let i = -2; i < 18; i++) { g.fillStyle = SOOT; g.beginPath(); g.moveTo(i * 28, h + PAD); g.lineTo(i * 28 + 14, h + PAD); g.lineTo(i * 28 + 28, h - 14); g.lineTo(i * 28 + 14, h - 14); g.fill(); } face(g, 44, 700); mid(g, 'RIVER FLOODGATE', w / 2, 46, SOOT, w - 20); face(g, 20, 700); mid(g, 'KEEP CLEAR OF THE CLOSING LINE', w / 2, 76, SOOT, w - 20); age(g, w, h, 5); }],
  // ---- written by those who hid down here
  dontRide: ['ink', 560, 200, (g) => { daub(g, 'NO TRAINS', 12, 78, 74, '#7d2413', 61); daub(g, 'WE COUNTED', 90, 164, 60, '#7d2413', 67, 0.6); }],
  tracks: ['ink', 560, 190, (g) => { daub(g, 'THEY CLIMB', 10, 78, 78, SOOT, 71); daub(g, 'stay off the edge', 40, 156, 46, SOOT, 73, 0.4); }],
  zero: ['ink', 520, 180, (g) => { daub(g, 'HE CAME', 10, 74, 72, '#4a0806', 83); daub(g, 'BY TRAIN', 110, 152, 72, '#4a0806', 89); }],
  tag1: ['ink', 420, 170, (g) => { g.lineJoin = 'round'; g.font = 'italic 900 120px Impact, "Arial Black", sans-serif'; g.lineWidth = 20; g.strokeStyle = 'rgba(16,16,18,0.9)'; g.strokeText('RUSK', 16, 126); g.fillStyle = 'rgba(178,74,40,0.92)'; g.fillText('RUSK', 16, 126); g.lineWidth = 3; g.strokeStyle = 'rgba(232,220,196,0.85)'; g.strokeText('RUSK', 12, 122); }],
  tag2: ['ink', 420, 150, (g) => { g.lineJoin = 'round'; g.font = 'italic 900 104px Impact, "Arial Black", sans-serif'; g.lineWidth = 16; g.strokeStyle = 'rgba(12,20,24,0.9)'; g.strokeText('NVR 9', 14, 110); g.fillStyle = 'rgba(66,128,136,0.9)'; g.fillText('NVR 9', 14, 110); }],
};
export const CARDS = ['adHalvard', 'adCoffee', 'adMask', 'adLaw'];
