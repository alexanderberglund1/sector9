// What is painted and printed in the harbor: shipping-line names, container marks and the plates on their doors.
// The names are stencilled on steel, so they live on a sheet of their own with alpha, worn by salt and scrapes.
import * as THREE from 'three';
import { Sheet, std, rnd, face } from './wardart.js';

export function shipSheet(M) {
  if (M.shipSheet) return M.shipSheet;
  M.shipSheet = new Sheet(2048, 3072, (s) => std({ map: s.tex, roughness: 0.58, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { mapAlpha: true }));
  // everything of one height first: in rows like these it all fits, in the order of use it did not
  const L = Object.keys(LINES); for (const l of L) shipName(M, l); for (const l of L) shipLoad(M, l); for (const l of L) for (const n of [1, 2, 3]) shipMark(M, l, n); shipWarn(M, 'haz'); shipWarn(M, 'warn');
  return M.shipSheet;
}
/** flakes, scratches and runs taken out of fresh paint */
const wear = (g, w, h, seed, k = 1) => {
  const r = rnd(seed); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260 * k; i++) { const x = r() * w, y = r() * h, q = 0.6 + r() ** 4 * 9; g.globalAlpha = 0.35 + r() * 0.6; g.beginPath(); g.ellipse(x, y, q, q * (0.5 + r()), r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 26 * k; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.lineWidth = 0.6 + r() * 1.6; const x = r() * w, y = r() * h, l = 20 + r() * w * 0.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 10); g.stroke(); }
  for (let i = 0; i < 40 * k; i++) { g.globalAlpha = 0.05 + r() * 0.16; g.fillRect(r() * w, r() * h * 0.5, 1 + r() * 7, h * (0.2 + r() * 0.8)); }
  g.globalAlpha = 0.14; g.fillRect(-9, -9, w + 18, h + 18); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
};
const mid = (g, s, x, y, max) => { g.textAlign = 'center'; g.fillText(s, x, y, max); g.textAlign = 'left'; };
const fnt = (g, px, fam, wt = 900, st = '') => { g.font = `${st} ${wt} ${px}px ${fam}`; };
const SANS = '"Arial Black", Impact, Arial, sans-serif', NARROW = 'Rajdhani, "Arial Narrow", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
const W = '#dfe1da', K = '#1c2226';

/** the lines: [colours their boxes come in, owner code, ink, drawing on 880 x 200] */
export const LINES = {
  halvard: [['white', 'gray'], 'HLVU', '#1f4a3c', (g, w, h) => { g.beginPath(); g.moveTo(20, h - 34); g.lineTo(82, 30); g.lineTo(144, h - 34); g.lineTo(112, h - 34); g.lineTo(82, 96); g.lineTo(52, h - 34); g.fill(); fnt(g, 128, NARROW, 700); g.fillText('HALVARD', 176, 146, 690); }],
  nordvik: [['blue', 'navy'], 'NVKU', W, (g, w) => { fnt(g, 122, SANS); mid(g, 'NORDVIK', w / 2, 128, w - 20); g.fillRect(14, 156, w - 28, 14); g.fillRect(14, 178, w - 28, 6); }],
  kestrel: [['red', 'maroon'], 'KSTU', W, (g, w) => { g.beginPath(); g.moveTo(14, 60); g.quadraticCurveTo(90, 40, 150, 100); g.quadraticCurveTo(190, 50, 250, 26); g.quadraticCurveTo(214, 90, 168, 168); g.quadraticCurveTo(118, 96, 14, 60); g.fill(); fnt(g, 112, SERIF, 700, 'italic'); g.fillText('Kestrel', 262, 140, 600); }],
  baltara: [['green', 'teal'], 'BLTU', W, (g, w) => { fnt(g, 150, NARROW, 700); mid(g, 'BALTARA', w / 2, 150, w - 30); }],
  osterlin: [['orange', 'cream'], 'OSTU', K, (g, w) => { g.lineWidth = 20; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(104, 100, 68, 0, 7); g.stroke(); g.fillRect(40, 92, 128, 16); fnt(g, 96, SANS); g.fillText('osterlin', 200, 134, 660); }],
  panora: [['teal', 'blue'], 'PNRU', '#d9c27a', (g, w) => { for (let i = 0; i < 4; i++) g.fillRect(16 + i * 8, 46 + i * 30, 150 - i * 16, 16); fnt(g, 118, SANS); g.fillText('PANORA', 196, 142, 670); }],
  tarn: [['gray', 'maroon', 'green'], 'TRNU', W, (g, w) => { g.lineWidth = 12; g.strokeStyle = g.fillStyle; g.strokeRect(20, 22, 320, 156); fnt(g, 118, SANS); mid(g, 'TARN', 180, 142, 290); fnt(g, 62, NARROW, 700); g.fillText('CONTAINER LEASING', 366, 122, 500); }],
  coldreach: [['white'], 'CRHU', '#1d5c8c', (g, w) => { g.save(); g.translate(98, 100); g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 76); g.moveTo(-20, 62); g.lineTo(0, 42); g.lineTo(20, 62); g.stroke(); } g.restore(); fnt(g, 100, NARROW, 700); g.fillText('COLDREACH', 200, 134, 660); }],
};
const ink = (line) => LINES[line][2];
export const shipName = (M, line) => shipSheet(M).put('n_' + line, 880, 200, (g, w, h) => { g.fillStyle = ink(line); LINES[line][3](g, w, h); wear(g, w, h, line.length * 7 + line.charCodeAt(0), 1.3); });
/** owner code, number and type, as on every box: top right of each side and on the door */
export const shipMark = (M, line, n) => shipSheet(M).put(`m_${line}${n}`, 330, 96, (g, w, h) => {
  const r = rnd(n * 31 + line.length); let d = ''; for (let i = 0; i < 6; i++) d += (r() * 10) | 0;
  g.fillStyle = ink(line); fnt(g, 46, NARROW, 700); g.fillText(`${LINES[line][1]} ${d}`, 2, 40, 268); g.lineWidth = 3; g.strokeStyle = g.fillStyle; g.strokeRect(282, 5, 38, 38); g.fillText(String((r() * 10) | 0), 290, 40); fnt(g, 40, NARROW, 700); g.fillText(line === 'coldreach' ? '45R1' : r() < 0.5 ? '22G1' : '42G1', 220, 88); wear(g, w, h, n + 5, 0.5);
});
export const shipLoad = (M, line) => shipSheet(M).put('l_' + line, 300, 300, (g, w, h) => {
  g.fillStyle = ink(line); fnt(g, 27, NARROW, 700);
  [['MAX. GROSS', '30,480 KG', '67,200 LB'], ['TARE', '2,230 KG', '4,920 LB'], ['NET', '28,250 KG', '62,280 LB'], ['CU. CAP.', '33.2 CU.M', '1,172 CU.FT']].forEach(([a, b, c], i) => { g.fillText(a, 4, 30 + i * 72); g.textAlign = 'right'; g.fillText(b, 292, 30 + i * 72); g.fillText(c, 292, 58 + i * 72); g.textAlign = 'left'; });
  wear(g, w, h, 77, 0.6);
});
export const shipWarn = (M, k) => shipSheet(M).put('w_' + k, 150, 150, (g, w, h) => {
  if (k === 'haz') { g.save(); g.translate(75, 75); g.rotate(Math.PI / 4); g.fillStyle = '#c8651c'; g.fillRect(-50, -50, 100, 100); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(-44, -44, 88, 88); g.restore(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(75, 34); g.quadraticCurveTo(104, 66, 88, 92); g.lineTo(62, 92); g.quadraticCurveTo(44, 66, 75, 34); g.fill(); fnt(g, 30, NARROW, 700); mid(g, '3', 75, 128); }
  else { g.fillStyle = '#c9a318'; g.beginPath(); g.moveTo(75, 10); g.lineTo(144, 134); g.lineTo(6, 134); g.fill(); g.fillStyle = '#16171a'; fnt(g, 92, SANS); mid(g, '!', 75, 122); }
  wear(g, w, h, 9, 0.35);
});
/** sprayed by hand: numbers of the army and words of whoever hid here */
export const spray = (M, s, col = '#c5431f') => shipSheet(M).put('s_' + s + col, Math.min(900, 60 + s.length * 62), 130, (g, w, h) => {
  const r = rnd(s.length * 13 + 3); g.textBaseline = 'alphabetic'; let x = 14;
  for (const ch of s) { fnt(g, 96, '"Segoe Print", "Comic Sans MS", cursive', 700); const cw = g.measureText(ch).width; g.save(); g.translate(x, 96 + (r() - 0.5) * 12); g.rotate((r() - 0.5) * 0.12); g.fillStyle = g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 9; g.lineWidth = 5; g.globalAlpha = 0.9; g.fillText(ch, 0, 0); g.strokeText(ch, 0, 0); g.restore(); if (r() < 0.3) { g.fillStyle = col; g.globalAlpha = 0.75; g.fillRect(x + cw * 0.5, 84, 3, 10 + r() * 34); g.globalAlpha = 1; } x += Math.min(cw, 64) * 0.94; }
});
void face; void THREE;

// ------------------------------------------------------------------ signs and papers, on the same sheet as the hospital's and the subway's prints
const P2 = 6, fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(-P2, -P2, w + P2 * 2, h + P2 * 2); };
const grime = (g, w, h, seed, k = 1) => { const r = rnd(seed); for (let i = 0; i < 60 * k; i++) { g.fillStyle = `rgba(${60 + r() * 40},${34 + r() * 20},14,${0.03 + r() * 0.1})`; const x = r() * w, y = r() < 0.5 ? r() * 14 : r() * h; g.fillRect(x, y, 1 + r() * 4, r() * h * 0.6); } for (let i = 0; i < 90 * k; i++) { g.fillStyle = `rgba(30,24,18,${r() * 0.16})`; g.beginPath(); g.arc(r() * w, r() * h, r() * 5, 0, 7); g.fill(); } for (let i = 0; i < 8 * k; i++) { const e = (r() * 4) | 0; g.fillStyle = '#5a3018'; g.globalAlpha = 0.7; g.beginPath(); g.arc(e < 2 ? e * w : r() * w, e < 2 ? r() * h : (e - 2) * h, 2 + r() * 8, 0, 7); g.fill(); g.globalAlpha = 1; } };
const plate = (w, h, bg, fg, lines, o = {}) => ['print', w, h, (g) => {
  fill(g, w, h, bg); if (o.frame !== 0) { g.strokeStyle = fg; g.lineWidth = o.frame || 5; g.strokeRect(9, 9, w - 18, h - 18); } g.fillStyle = fg;
  const n = lines.length, H = h - 40 - (o.bar ? 46 : 0); if (o.bar) { g.fillStyle = o.bar; g.fillRect(-P2, -P2, w + 12, 62); g.fillStyle = o.barFg || '#fff'; face(g, 42, 700); mid(g, o.head, w / 2, 44, w - 30); g.fillStyle = fg; }
  lines.forEach((l, i) => { const px = (l[1] || 1) * Math.min(92, H / n * 0.86); face(g, px, 700); mid(g, l[0], w / 2, 20 + (o.bar ? 46 : 0) + (i + 0.5) * H / n + px * 0.34, w - 44); }); grime(g, w, h, w + lines[0][0].length * 17, o.grime ?? 1);
}];
const sheetPaper = (w, h, seed, draw, col = '#cfc8b2') => ['print', w, h, (g) => { fill(g, w, h, col); draw(g, w, h); const r = rnd(seed); for (let i = 0; i < 9; i++) { const q = g.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 60 + r() * 120); q.addColorStop(0, 'rgba(70,52,26,0.14)'); q.addColorStop(1, 'rgba(70,52,26,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } }];
const row = (c) => ['print', 180, 180, (g, w, h) => { fill(g, w, h, '#c99a16'); g.fillStyle = '#14161a'; fnt(g, 150, SANS); mid(g, c, w / 2, 142); grime(g, w, h, c.charCodeAt(0)); }];
export const PORT = {
  pier: ['print', 900, 170, (g, w, h) => { fill(g, w, h, '#16324a'); g.strokeStyle = '#b98a2a'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); face(g, 112, 700); g.fillStyle = '#e6e0cc'; mid(g, 'PIER 9', w / 2, 124); const r = rnd(4); g.fillStyle = 'rgba(40,36,30,0.55)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1); for (let i = 0; i < 46; i++) g.fillRect(((r() * w / 6) | 0) * 6, ((r() * h / 6) | 0) * 6, 6, 6); }],
  up: plate(420, 120, '#16324a', '#e6e0cc', [['HARBOR  →']]),
  yard: plate(1040, 120, '#c99a16', '#15150f', [['PIER 9   CONTAINER YARD']], { frame: 7 }),
  gate: plate(420, 420, '#d9d6ca', '#1b1d1f', [['HARD HAT AND VEST'], ['REPORT TO GATEHOUSE'], ['SPEED LIMIT 10'], ['NO PEDESTRIANS', 0.95]], { bar: '#1d4d84', head: 'PORT AUTHORITY' }),
  army: plate(560, 360, '#d8b21c', '#14140e', [['MILITARY CHECKPOINT', 1], ['STOP. ENGINES OFF.', 0.9], ['STAY IN YOUR VEHICLE', 0.8], ['DEADLY FORCE AUTHORIZED', 0.7]], { bar: '#7c1712', head: 'RESTRICTED AREA' }),
  boat: sheetPaper(300, 420, 3, (g, w) => { g.fillStyle = '#1a1c1e'; face(g, 46, 700); mid(g, 'EVACUATION', w / 2, 62); mid(g, 'BY SEA', w / 2, 108); g.fillRect(30, 126, w - 60, 4); face(g, 27, 700); ['BOATS LEAVE PIER 9', 'DAILY 06:00 AND 18:00', '', 'ONE BAG PER PERSON', 'NO ANIMALS', 'FEVER = NO BOARDING'].forEach((s, i) => mid(g, s, w / 2, 172 + i * 34)); g.save(); g.translate(w / 2, 360); g.rotate(-0.16); g.strokeStyle = g.fillStyle = '#a11d14'; g.lineWidth = 6; g.strokeRect(-118, -34, 236, 62); face(g, 46, 700); mid(g, 'SUSPENDED', 0, 14); g.restore(); }),
  volts: plate(300, 300, '#d8b21c', '#14140e', [['DANGER'], ['11 000 V'], ['KEEP OUT', 0.8]], {}),
  sub: plate(520, 130, '#d9d6ca', '#1b1d1f', [['SUBSTATION P9-2']]),
  workshop: plate(760, 130, '#274a5c', '#e2ddcc', [['CRANE WORKSHOP']]),
  office: plate(900, 120, '#20313c', '#e6e4da', [['HARBOR OFFICE']]),
  cold: plate(820, 150, '#d3d6d2', '#1d5c8c', [['COLD STORE 2']]),
  pump: plate(520, 120, '#d9d6ca', '#1b1d1f', [['FIRE WATER PUMPS']]),
  shed: plate(820, 150, '#26323a', '#d6cfb8', [['TRANSIT SHED 9']]),
  crane: plate(520, 220, '#c99a16', '#14140e', [['CRANE 9A'], ['SWL 45 T UNDER SPREADER', 0.55]]),
  load: plate(420, 220, '#d9d6ca', '#8a1c14', [['OVERHEAD LOADS', 0.9], ['DO NOT STAND UNDER', 0.7]], { bar: '#8a1c14', head: 'WARNING' }),
  water: plate(420, 220, '#d9d6ca', '#1b1d1f', [['DEEP WATER', 1], ['LIFE RINGS EVERY 50 M', 0.7]], { bar: '#1d4d84', head: 'NOTICE' }),
  A: row('A'), B: row('B'), C: row('C'), D: row('D'), n1: row('1'), n2: row('2'), n3: row('3'), n4: row('4'), n5: row('5'),
  chart: sheetPaper(700, 500, 8, (g, w, h) => {
    g.fillStyle = '#b9ccd0'; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#d8caa0'; g.beginPath(); g.moveTo(14, 14); g.lineTo(w - 14, 14); g.lineTo(w - 14, 190); g.lineTo(560, 196); g.lineTo(552, 290); g.lineTo(500, 290); g.lineTo(500, 200); g.lineTo(150, 204); g.lineTo(146, 300); g.lineTo(110, 300); g.lineTo(108, 210); g.lineTo(14, 220); g.fill(); g.strokeStyle = '#53646a'; g.lineWidth = 2; g.stroke();
    g.fillRect(60, 410, 250, 14); g.fillRect(390, 410, 250, 14); const r = rnd(12); face(g, 15, 600); g.fillStyle = '#42565c'; for (let i = 0; i < 70; i++) g.fillText((3 + r() * 14).toFixed(1), 20 + r() * (w - 60), 310 + r() * 170); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(350, 360, 90 + k * 60, 20 + k * 16, 0, 0, 7); g.stroke(); }
    g.fillStyle = '#1a2226'; face(g, 30, 700); g.fillText('PIER 9 AND APPROACHES', 30, 54); face(g, 18, 600); g.fillText('SOUNDINGS IN METRES', 30, 80); g.fillText('BREAKWATER', 130, 402); g.strokeStyle = g.fillStyle = '#a11d14'; g.lineWidth = 4; g.beginPath(); g.ellipse(215, 418, 46, 26, 0, 0, 7); g.stroke(); fnt(g, 22, '"Segoe Print", "Comic Sans MS", cursive', 700); g.fillText('what goes in here?', 270, 462);
  }),
  tides: sheetPaper(260, 360, 9, (g, w) => { g.fillStyle = '#1b2226'; face(g, 28, 700); mid(g, 'TIDE TABLE', w / 2, 40); face(g, 18, 600); for (let i = 0; i < 13; i++) { const r = rnd(i + 2); g.fillText(String(i + 9).padStart(2, '0'), 20, 76 + i * 21); for (let k = 0; k < 4; k++) g.fillText(`${String((k * 6 + r() * 5) | 0).padStart(2, '0')}:${String((r() * 59) | 0).padStart(2, '0')}`, 58 + k * 49, 76 + i * 21); } }),
  roster: sheetPaper(420, 300, 10, (g, w, h) => { g.fillStyle = '#1b2226'; face(g, 30, 700); g.fillText('CRANE CREW  DAY SHIFT', 18, 42); g.strokeStyle = '#6a6a60'; g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(14, 62 + i * 34); g.lineTo(w - 14, 62 + i * 34); g.stroke(); } face(g, 22, 600); ['OSMAN', 'LINDQVIST', 'PETERS', 'ARONSEN, J.', 'DUBOIS', 'WARD'].forEach((s, i) => { g.fillText(s, 22, 87 + i * 34); g.fillText(['sick', 'sick', 'ok', 'moved to Line 4', 'sick', '?'][i], 230, 87 + i * 34); }); void h; }),
  halvard: sheetPaper(300, 400, 11, (g, w) => { g.fillStyle = '#1f4a3c'; g.fillRect(-6, -6, w + 12, 74); g.fillStyle = '#e8e6da'; face(g, 44, 700); mid(g, 'HALVARD', w / 2, 48); g.fillStyle = '#1b2226'; face(g, 24, 700); ['TEMPORARY HOLDING AREA', 'SEALED CARGO', '', 'DO NOT OPEN', 'DO NOT LISTEN AT DOORS', 'REPORT ANY SOUND', 'TO YOUR SUPERVISOR'].forEach((s, i) => mid(g, s, w / 2, 112 + i * 38, w - 24)); }),
  kitty: ['ink', 620, 120, (g, w, h) => { g.fillStyle = '#e8dcb8'; face(g, 104, 700); mid(g, 'KITTIWAKE', w / 2, 98, w - 10); void h; }],
  home: ['ink', 620, 190, (g, w) => { g.fillStyle = '#e8dcb8'; face(g, 104, 700); mid(g, 'KITTIWAKE', w / 2, 92, w - 10); face(g, 60, 700); mid(g, 'HARBOR TUG 4', w / 2, 166); }],
};
