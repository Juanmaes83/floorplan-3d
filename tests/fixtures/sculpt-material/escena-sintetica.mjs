// Escena sintética del corte SCULPT «Material board → Render»: un suelo de 4 × 3 m con mapa (UV en metros × repetición
// 1/0,6 m), un muro sin mapa y un mueble instanciado. Sin datos reales. La usan la fijación de la versión anterior y las pruebas.
import * as THREE from '../../../vendor/three/build/three.module.js';
export function escena(tono = [205, 170, 120], o = {}) {
  const root = new THREE.Group();
  const tex = new THREE.DataTexture(new Uint8Array([...tono, 255, ...tono.map(v => v - 40), 255, ...tono.map(v => v - 40), 255, ...tono, 255]), 2, 2);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1 / 0.6, 1 / 0.6); tex.needsUpdate = true; tex.name = 'tablero-qa';
  tex.colorSpace = o.colorSpace || THREE.SRGBColorSpace; if (o.tile) tex.repeat.set(1 / o.tile, 1 / o.tile); // como floorMat en index.html
  const g = new THREE.PlaneGeometry(4, 3); g.rotateX(-Math.PI / 2);
  const uv = g.getAttribute('uv'), pos = g.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), -pos.getZ(i)); // UV en metros, como el visor
  const floor = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); floor.userData.roomId = 'room_salon'; root.add(floor);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 0.2), new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.9 }));
  wall.position.set(0, 1.3, -1.6); wall.userData.wallId = 'wal_qa'; root.add(wall);
  const sofa = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.4, 0.8), new THREE.MeshStandardMaterial({ color: 0x8899aa }), 2);
  sofa.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-1, 0.2, 0)); sofa.setMatrixAt(1, new THREE.Matrix4().makeTranslation(1, 0.2, 0));
  sofa.userData.objectId = 'obj_qa'; root.add(sofa);
  root.updateMatrixWorld(true); return root;
}
