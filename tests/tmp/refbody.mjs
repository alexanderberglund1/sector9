// today's generated body as a reference for the Blender sculpt: vertex counts per detail level and raw arrays. usage: node refbody.mjs <type> <out dir>
import { buildZombieData, jointPositions, VARIANTS, BONES } from '../../src/zombies/body.js'; import fs from 'node:fs';
const [, , type = 'walker', out] = process.argv, d = buildZombieData(type);
d.lods.forEach((l, i) => { console.log(type, 'lod', i, 'verts', l.pos.length / 3, 'tris', l.idx.length / 3, 'body verts', l.part.filter((p) => p === 0).length); if (out) { fs.writeFileSync(`${out}/${type}_${i}.pos`, Buffer.from(l.pos.buffer)); fs.writeFileSync(`${out}/${type}_${i}.idx`, Buffer.from(Uint32Array.from(l.idx).buffer)); } });
const J = jointPositions(VARIANTS[type]); console.log(JSON.stringify(J)); if (out) fs.writeFileSync(`${out}/${type}.json`, JSON.stringify({ J, bones: BONES.map((b) => b[0]) }));
