import { buildZombieGeometry, BONES, jointPositions, VARIANTS } from '../../src/zombies/body.js';
for (const name of ['walker','brute','boss']) {
  const t = Date.now();
  const { lods } = buildZombieGeometry(name);
  const g = lods[0]; const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const J = jointPositions(VARIANTS[name]);
  let bad = 0, ex = null; const bb = [1e9,1e9,1e9,-1e9,-1e9,-1e9];
  for (let i = 0; i < p.count; i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    bb[0]=Math.min(bb[0],x);bb[1]=Math.min(bb[1],y);bb[2]=Math.min(bb[2],z);bb[3]=Math.max(bb[3],x);bb[4]=Math.max(bb[4],y);bb[5]=Math.max(bb[5],z);
    for (let k=0;k<4;k++){ const w=sw.getComponent(i,k); if (w<0.05) continue; const b=si.getComponent(i,k); const j=J[BONES[b][0]];
      const d=Math.hypot(x-j[0],y-j[1],z-j[2]); if (d>0.75){bad++; if(!ex) ex=[x,y,z,BONES[b][0],w,d];} }
  }
  console.log(name, 'verts', p.count, 'tris', g.index.count/3, 'bad', bad, ex, 'bbox', bb.map(v=>v.toFixed(2)).join(','), (Date.now()-t)+'ms');
}
