import * as THREE from 'three';
import { buildZombieGeometry, createSkeleton, BONES } from '../../src/zombies/body.js';
const a = buildZombieGeometry('boss');
const bones = createSkeleton(a.variant);
const sk = new THREE.Skeleton(bones);
const mesh = new THREE.SkinnedMesh(a.lods[0], new THREE.MeshBasicMaterial());
mesh.add(bones[0]); mesh.bind(sk);
const B = Object.fromEntries(bones.map(b=>[b.name,b]));
B.uarmL.rotation.x = -1.2; B.farmL.rotation.x = -0.5; B.spine.rotation.x = 0.3;
mesh.updateMatrixWorld(true); sk.update();
const p = a.lods[0].attributes.position, v = new THREE.Vector3(), si = a.lods[0].attributes.skinIndex, sw=a.lods[0].attributes.skinWeight;
let worst = 0, wi = -1;
for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const o = v.clone(); mesh.applyBoneTransform(i, v); const d = v.distanceTo(o); if (d > worst) { worst = d; wi = i; } }
console.log('worst move', worst.toFixed(3), 'vertex', wi, [p.getX(wi),p.getY(wi),p.getZ(wi)].map(x=>x.toFixed(3)), [0,1,2,3].map(k=>BONES[si.getComponent(wi,k)][0]+':'+sw.getComponent(wi,k).toFixed(2)));
console.log('bone uarmL world', B.uarmL.getWorldPosition(new THREE.Vector3()), 'rest', B.uarmL.userData.rest);
