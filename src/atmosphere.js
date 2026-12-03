import * as THREE from 'three';
import { mat } from './props.js';
import { settings } from './settings.js';

// Atmosphère : caméras de surveillance qui suivent le joueur, néons qui grésillent (< 3 Hz).
export function createAtmosphere(world) {
  const cams = [];
  for (const r of world.rooms) {
    if (r.data.id === 'shop') continue;
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * (r.w / 2 - 0.6), 5.2, r.z0 - 0.8);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, 0.55), mat('#2d2d2d'));
      body.position.z = 0.15; pivot.add(body);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), mat('#e74c3c', 1.5));
      lens.rotation.x = Math.PI / 2; lens.position.z = 0.44; pivot.add(lens);
      world.decor.add(pivot);
      cams.push({ room: r.index, pivot, q: new THREE.Quaternion() });
    }
  }
  const tmp = new THREE.Object3D();
  let flickerT = 0, dimT = 0;

  return {
    update(dt, p, roomIdx, tension) {
      for (const c of cams) {
        if (c.room !== roomIdx) continue;
        tmp.position.copy(c.pivot.position);
        tmp.lookAt(p.x, p.y + 1.4, p.z);
        c.pivot.quaternion.slerp(tmp.quaternion, Math.min(1, dt * (1 + tension * 3)));
      }
      const room = world.rooms[roomIdx];
      if (!room || !room.light) return;
      const calm = settings.calm || settings.reducedMotion;
      const base = room.baseIntensity * (calm ? 1 : 1 - tension * 0.35);
      flickerT -= dt; dimT -= dt;
      if (!calm && flickerT <= 0) {
        flickerT = 0.4;
        if (Math.random() < 0.04 + tension * 0.18) dimT = 0.12;
      }
      room.light.intensity = dimT > 0 ? base * 0.35 : base;
    },
  };
}
