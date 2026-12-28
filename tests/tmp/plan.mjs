// top-down plan of a grid map -> test-shots/plan_<map>.png (via a raw RGB dump + PIL)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Level, AIR, DOOR, WINDOW } from '../../src/world/level.js';
const id = process.argv[2] || 'marrow';
const map = (await import(`../../src/maps/${id}/index.js`)).default;
const L = new Level(map), S = 5, W = L.W, D = L.D;
const buf = Buffer.alloc(W * S * D * S * 3);
const col = { lawn: [52, 74, 44], asphalt: [44, 44, 48], asphaltDry: [70, 70, 72] };
const wallC = (w) => ({ brick: [140, 64, 46], brickDark: [96, 48, 40], brickPainted: [170, 150, 120], block: [150, 150, 145], sidingWhite: [215, 215, 205], sidingBlue: [90, 120, 160], sidingGreen: [90, 130, 90], sidingYellow: [200, 180, 100], sidingRed: [150, 60, 50] }[w] || [120, 120, 120]);
for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
  const i = L.idx(x, z), c = L.cells[i], zi = L.zone[i];
  let rgb;
  if (c === AIR) {
    const zn = map.zones[zi];
    if (!zn.sky) rgb = [205, 185, 150];
    else { const g = L.groundOf[i]; rgb = col[g >= 0 ? map.ground[g][4] : zn.floor] || [60, 60, 60]; }
  } else if (c === DOOR) rgb = [240, 60, 40];
  else if (c === WINDOW) rgb = [80, 170, 240];
  else { const b = L.blockOf[i]; rgb = b >= 0 ? wallC(map.blocks[b].wall) : [20, 20, 20]; }
  for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const o = ((z * S + v) * W * S + x * S + u) * 3; buf[o] = rgb[0]; buf[o + 1] = rgb[1]; buf[o + 2] = rgb[2]; }
}
const raw = 'test-shots/plan.raw'; fs.writeFileSync(raw, buf);
const marks = JSON.stringify({ start: map.playerStart, spawns: map.spawns, S });
execFileSync('python', ['-c', `
import sys, json
from PIL import Image, ImageDraw
W,D,S=${W},${D},${S}
im=Image.frombytes('RGB',(W*S,D*S),open('${raw}','rb').read())
d=ImageDraw.Draw(im); m=json.loads(sys.argv[1])
for x,z in m['spawns']: d.ellipse([x*S-4,z*S-4,x*S+4,z*S+4],outline=(255,40,40),width=2)
x,_,z=m['start']; d.ellipse([x*S-6,z*S-6,x*S+6,z*S+6],fill=(60,255,90))
for z in range(0,D,20): d.text((2,z*S+1),str(z),fill=(255,255,255))
for x in range(0,W,20): d.text((x*S+2,2),str(x),fill=(255,255,255))
im.save('test-shots/plan_${id}.png')
`, marks]);
fs.unlinkSync(raw);
console.log('test-shots/plan_' + id + '.png');
