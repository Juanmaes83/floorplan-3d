import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import * as THREE from '../../vendor/three/build/three.module.js';
const capture = createRequire(import.meta.url)('../../js/scene-capture-core.js');

// Synthetic metres, Y up. Export in a fresh temporary directory only.
for (const [id, x, z, width, depth, height] of [
  ['narrow', 8, 6, 2.4, 5, 2.6],
  ['wide', -7, -4, 6, 3.8, 3.2],
]) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  function box(name, size, center, tag) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color: 0xe9e5db }));
    mesh.position.set(...center);
    mesh.userData[tag] = name;
    root.add(mesh);
    return mesh;
  }
  const floor = box('floor', [width,.1,depth], [0,-.05,0], 'roomId');
  box('ceiling', [width,.1,depth], [0,height+.05,0], 'wallId');
  for (const sign of [-1,1]) {
    box('x'+sign, [.1,height,depth], [sign*(width+.1)/2,height/2,0], 'wallId');
    box('z'+sign, [width,height,.1], [0,height/2,sign*(depth+.1)/2], 'wallId');
  }
  root.updateMatrixWorld(true);
  for (const [finish, color] of [['light',0xcfa474],['dark',0x604231]]) {
    floor.material.color.setHex(color);
    const doc = capture.capture(root, { unitsToMetres: 1 });
    writeFileSync(id+'-'+finish+'.glb',capture.toGLB(doc),{flag:'wx'});
  }
}
