import * as THREE from 'three';
import { SITES, groundH } from '../world/land.js';
import { scene, MAT3, mesh, box, cyl, sph } from '../world/gfx.js';
import { colliders, addObj } from '../world/things.js';

const CAMP = { x: SITES.camp[0], z: SITES.camp[1], y: SITES.camp[3], slots: [] };
(function camp() { const { x, z, y } = CAMP; for (let i = 0; i < 9; i++) mesh(new THREE.DodecahedronGeometry(0.16, 0), MAT3.stone, x + Math.cos(i * 0.7) * 0.55, y + 0.08, z + Math.sin(i * 0.7) * 0.55);
  CAMP.ember = mesh(sph(0.22, 8, 6), MAT3.ember, x, y + 0.12, z, scene, false); CAMP.light = new THREE.PointLight(0xff8a3c, 34, 22, 2); CAMP.light.position.set(x, y + 0.7, z); CAMP.light.castShadow = false; scene.add(CAMP.light);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39, sx = x + Math.cos(a) * 4.2, sz = z + Math.sin(a) * 4.2; mesh(new THREE.DodecahedronGeometry(0.2, 0).scale(1, 0.5, 1), MAT3.stone, sx, groundH(sx, sz) + 0.05, sz); const c = mesh(cyl(0.02, 0.025, 0.14, 6), MAT3.bone, sx + 0.3, groundH(sx, sz) + 0.1, sz + 0.2, scene, false), f = mesh(sph(0.018, 5, 4), MAT3.ember, sx + 0.3, groundH(sx, sz) + 0.19, sz + 0.2, scene, false); CAMP.slots.push({ x: sx, z: sz, a, inst: null, flame: f }); }
  const t = new THREE.Group(); t.position.set(x - 6.5, y, z + 3); t.rotation.y = 0.6; scene.add(t); const c1 = mesh(new THREE.PlaneGeometry(3.4, 2.6), MAT3.cloth, 0, 1.05, -0.7, t); c1.rotation.x = -0.95; mesh(cyl(0.03, 0.03, 2.2, 5), MAT3.bark, -1.6, 1.1, 0.3, t); mesh(cyl(0.03, 0.03, 2.2, 5), MAT3.bark, 1.6, 1.1, 0.3, t); mesh(box(1.9, 0.12, 0.8), MAT3.cloth, 0, 0.08, -0.6, t);
  addObj({ name: 'bedroll', mat: 'skin', size: 2, pos: new THREE.Vector3(x - 6.5, y + 0.3, z + 3), r: 1.2, sleep: 1, verbs: 's' });
  const cr = mesh(box(0.9, 0.6, 0.6), MAT3.wood, x + 2.2, y + 0.3, z - 5.6), deck = mesh(box(0.55, 0.07, 0.38), MAT3.dark, x + 2.2, y + 0.64, z - 5.6); for (let i = 0; i < 4; i++) mesh(box(0.03, 0.02, 0.16), MAT3.steel, x + 2.02 + i * 0.09, y + 0.685, z - 5.55, scene, false); colliders.push({ x: x + 2.2, z: z - 5.6, r: 0.7 });
  addObj({ name: 'four-track', mat: 'wood', size: 1.5, mesh: deck, r: 0.6, studio: 1, verbs: 's' }); })();

export { CAMP };
