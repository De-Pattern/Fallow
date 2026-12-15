import * as THREE from 'three';
import { SITES, groundH } from '../world/land.js';
import { scene, MAT3, mesh, box, cyl, sph } from '../world/gfx.js';
import { colliders, addObj } from '../world/things.js';
import { prop, MODELS } from '../world/assets.js';

const CAMP = { x: SITES.camp[0], z: SITES.camp[1], y: SITES.camp[3], slots: [] };
(function camp() { const { x, z, y } = CAMP; { const pit = prop('stone_fire_pit', null, { wx: 1 }); pit.position.set(x, y - 0.06, z); pit.scale.setScalar(0.95); scene.add(pit); for (let i = 0; i < 5; i++) { const l = mesh(cyl(0.035, 0.045, 0.55, 6), MAT3.bark, x + Math.cos(i * 1.3) * 0.12, y + 0.14, z + Math.sin(i * 1.3) * 0.12, scene, false); l.rotation.set(1.2, i * 1.3, 0, 'YXZ'); } }
  CAMP.ember = mesh(sph(0.22, 8, 6), MAT3.ember, x, y + 0.12, z, scene, false); CAMP.light = new THREE.PointLight(0xff8a3c, 34, 22, 2); CAMP.light.position.set(x, y + 0.7, z); CAMP.light.castShadow = false; scene.add(CAMP.light);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39, sx = x + Math.cos(a) * 4.2, sz = z + Math.sin(a) * 4.2; mesh(new THREE.DodecahedronGeometry(0.2, 0).scale(1, 0.5, 1), MAT3.stone, sx, groundH(sx, sz) + 0.05, sz); const c = mesh(cyl(0.02, 0.025, 0.14, 6), MAT3.bone, sx + 0.3, groundH(sx, sz) + 0.1, sz + 0.2, scene, false), f = mesh(sph(0.018, 5, 4), MAT3.ember, sx + 0.3, groundH(sx, sz) + 0.19, sz + 0.2, scene, false); CAMP.slots.push({ x: sx, z: sz, a, inst: null, flame: f }); }
  const t = new THREE.Group(); t.position.set(x - 6.5, y, z + 3); t.rotation.y = 0.6; scene.add(t); if (MODELS.made_lean_to) { const lt = MODELS.made_lean_to; lt.position.set(0, 0, -0.7); lt.rotation.y = Math.PI; lt.scale.setScalar(1.15); lt.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); t.add(lt); CAMP.leanTo = lt; } else { const c1 = mesh(new THREE.PlaneGeometry(3.4, 2.6), MAT3.cloth, 0, 1.05, -0.7, t); c1.rotation.x = -0.95; mesh(cyl(0.03, 0.03, 2.2, 5), MAT3.bark, -1.6, 1.1, 0.3, t); mesh(cyl(0.03, 0.03, 2.2, 5), MAT3.bark, 1.6, 1.1, 0.3, t); } mesh(box(1.9, 0.12, 0.8), MAT3.cloth, 0, 0.08, -0.6, t);
  addObj({ name: 'bedroll', mat: 'skin', size: 2, pos: new THREE.Vector3(x - 6.5, y + 0.3, z + 3), r: 1.2, sleep: 1, verbs: 's' });
  { const c = prop('wooden_crate_02', null, { wx: 1 }); c.position.set(x + 2.2, y, z - 5.6); c.rotation.y = 1.57; c.scale.set(1.25, 1.33, 0.8); scene.add(c); const lg = prop('dead_tree_trunk', null, { wx: 1 }); lg.position.set(x + 2.6, y - 0.05, z + 2.4); lg.rotation.y = 0.5; lg.scale.setScalar(0.9); scene.add(lg); colliders.push({ x: x + 2.6, z: z + 2.4, r: 0.5 });
    const ol = prop('vintage_oil_lamp', null, { wx: 1 }); ol.position.set(x - 5.2, y, z + 2.2); scene.add(ol); const bk = prop('wooden_bucket_01', null, { wx: 1 }); bk.position.set(x - 4.6, y, z + 4.6); scene.add(bk); }
  // the fire is where the circle is worked from (the four-track is its own thing now: deck.js)
  addObj({ name: 'the fire', mat: 'stone', size: 2, pos: new THREE.Vector3(x, y + 0.3, z), r: 0.9, studio: 1, verbs: 's' }); })();

export { CAMP };
