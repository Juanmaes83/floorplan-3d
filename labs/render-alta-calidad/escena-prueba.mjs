// Escena de prueba del laboratorio: un salón sintético de 5 × 4 m (suelo, cuatro muros con un hueco de ventana, sofá, mesa y
// una pieza de vidrio), capturada con OP-10 (js/scene-capture-core.js) y escrita en GLB con su cámara y su luz, igual que
// «Escena para Blender». Sin datos reales.
import * as THREE from 'three';

export const VIEW = {
  camera: { position: [3.6, 2.4, 4.2], quaternion: null, target: [0, 0.6, 0], fov: 50, aspect: 16 / 9, source: 'viewer' },
  light: { night: false, hour: 10, exposure: 1, sun: { direction: [0.45, 0.8, 0.4], color: '#fff4e5', intensity: 2.2 },
    hemi: { sky: '#eef3f8', ground: '#cbbfae', intensity: 1.1 }, background: '#f2f2f0', lamps: { on: false, intensity: 0, distance: null, color: null } },
};

export function salon() {
  const root = new THREE.Group(), box = (w, h, d, color, x, y, z, ud, extra = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra }));
    m.position.set(x, y, z); Object.assign(m.userData, ud); root.add(m); return m; };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9875a', roughness: 0.55 }));
  floor.userData.roomId = 'room_lab'; root.add(floor);
  box(5, 2.6, 0.12, '#efebe4', 0, 1.3, -2.06, { wallId: 'wal_n' });
  box(0.12, 2.6, 4, '#efebe4', -2.56, 1.3, 0, { wallId: 'wal_w' });
  // Muro este con hueco de ventana (dos machones, dintel y antepecho) y un vidrio.
  box(0.12, 2.6, 1.2, '#efebe4', 2.56, 1.3, -1.4, { wallId: 'wal_e' }); box(0.12, 2.6, 1.2, '#efebe4', 2.56, 1.3, 1.4, { wallId: 'wal_e' });
  box(0.12, 0.6, 1.6, '#efebe4', 2.56, 2.3, 0, { wallId: 'wal_e' }); box(0.12, 0.9, 1.6, '#efebe4', 2.56, 0.45, 0, { wallId: 'wal_e' });
  box(0.02, 1.1, 1.6, '#cfe3ea', 2.56, 1.45, 0, { openingId: 'win_e' }, { transparent: true, opacity: 0.3, roughness: 0.1 });
  box(2.2, 0.45, 0.9, '#6f7d8c', -0.6, 0.225, -1.3, { objectId: 'obj_sofa' }); box(2.2, 0.5, 0.2, '#6f7d8c', -0.6, 0.7, -1.7, { objectId: 'obj_sofa' });
  box(1.0, 0.4, 0.6, '#8a6a4a', -0.6, 0.2, 0.1, { objectId: 'obj_mesa' });
  box(0.5, 0.5, 0.5, '#c9a86a', 1.2, 0.25, 0.9, { objectId: 'obj_puf' }, { metalness: 0.6, roughness: 0.3 });
  root.updateMatrixWorld(true); return root;
}

/** GLB de OP-10 con la cámara y la luz de VIEW. */
export function glb(C = globalThis.RubikSceneCapture) {
  const cam = new THREE.PerspectiveCamera(VIEW.camera.fov, VIEW.camera.aspect, 0.05, 200);
  cam.position.fromArray(VIEW.camera.position); cam.lookAt(new THREE.Vector3(...VIEW.camera.target)); cam.updateMatrixWorld(true);
  const view = { camera: { ...VIEW.camera, quaternion: cam.quaternion.toArray().map(v => Math.round(v * 1e6) / 1e6) }, light: VIEW.light };
  const doc = C.capture(salon(), { unitsToMetres: 1, scope: 'lab', view });
  return { bytes: C.toGLB(doc), view: doc.view, doc };
}
