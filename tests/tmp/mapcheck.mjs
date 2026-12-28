// static map validation: spawns walkable, everything reachable from the start, zone sizes
import { Level, AIR, DOOR, SOLID } from '../../src/world/level.js';
const mod = await import('../../src/maps/' + (process.argv[2] || 'marrow') + '/index.js');
const map = mod.default;
const L = new Level(map);
const { W, D } = L;
const walk = (x, z) => { const c = L.cell(x, z); return c === AIR || c === DOOR; };
const seen = new Uint8Array(W * D);
const [sx, , sz] = map.playerStart;
const q = [[Math.floor(sx), Math.floor(sz)]]; seen[L.idx(q[0][0], q[0][1])] = 1;
while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x+dx, nz = z+dz; if (!L.inside(nx,nz) || seen[L.idx(nx,nz)] || !walk(nx,nz)) continue; seen[L.idx(nx,nz)] = 1; q.push([nx,nz]); } }
let walkable = 0, reach = 0; for (let z=0;z<D;z++) for (let x=0;x<W;x++) if (walk(x,z)) { walkable++; if (seen[L.idx(x,z)]) reach++; }
console.log('walkable', walkable, 'reachable', reach);
const chk = (name, list) => { for (const p of list) { const x = Math.floor(p[0]), z = Math.floor(p.length === 3 && typeof p[2] === 'number' ? p[2] : p[1]); if (!walk(x,z)) console.log('BAD', name, p, 'cell', L.cell(x,z)); else if (!seen[L.idx(x,z)]) console.log('UNREACH', name, p); } };
chk('start', [map.playerStart]); chk('spawn', map.spawns); chk('corpse', map.corpses);
// zones: cell count and reachability
map.zones.forEach((zn, i) => { let n = 0, r = 0; for (let z=0;z<D;z++) for (let x=0;x<W;x++) if (L.zone[L.idx(x,z)] === i && L.cell(x,z) === AIR) { n++; if (seen[L.idx(x,z)]) r++; } if (r < n) console.log('zone', zn.key, 'cells', n, 'reach', r); });
// unreachable pockets
const pockets = []; const vis = new Uint8Array(W*D);
for (let z=0;z<D;z++) for (let x=0;x<W;x++) { const i = L.idx(x,z); if (!walk(x,z) || seen[i] || vis[i]) continue; let n = 0; const st=[[x,z]]; vis[i]=1; while (st.length) { const [a,b]=st.pop(); n++; for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const na=a+dx, nb=b+dz; if (!L.inside(na,nb)) continue; const j=L.idx(na,nb); if (vis[j]||seen[j]||!walk(na,nb)) continue; vis[j]=1; st.push([na,nb]); } } pockets.push([x,z,n,map.zones[L.zone[i]]?.key]); }
console.log('pockets', JSON.stringify(pockets));
console.log('zones', map.zones.length, 'blocks', map.blocks.length);
