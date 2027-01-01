// M10: the dead who were not buried. Skeletons the country has grown through: ribs with saplings up between them, a spine along a root,
// one sat against a tree that has closed over it. Every loose bone is its own thing: it sounds, and it can be taken to the table.
import * as THREE from 'three';
import { SITES, groundH } from '../world/land.js';
import { scene, MAT3, mesh, cyl, sph, still } from '../world/gfx.js';
import { addObj, part } from '../world/things.js';
import { snag } from '../world/oldtree.js';
import { U } from '../world/uniforms.js';
import { P, say } from './state.js';
import { skullModel, jawModel, ribModel, longBone, spineModel, pelvisModel, boneFlat } from './creature.js';

const R = (() => { let s = 90210; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(), RR = (a, b) => a + (b - a) * R();
const SK = [], leafMat = new THREE.MeshStandardMaterial({ color: 0x4d5a36, roughness: 0.9, side: THREE.DoubleSide }), mossMat = new THREE.MeshStandardMaterial({ color: 0x4f5c37, roughness: 1 });
const thing = (id, m, o) => { m.updateWorldMatrix(true, false); const ob = addObj(Object.assign({ mesh: m, world: 1 }, o)); ob.id = id; return ob; };
// a sapling come up through something: a thin stem, a few twigs, a few leaves that have not fallen
function sapling(g, x, z, h, lean) { const st = mesh(cyl(0.006, 0.013, h, 5), MAT3.wood, x, h / 2, z, g); st.rotation.z = lean; st.rotation.x = RR(-0.08, 0.08); for (let i = 0; i < 4; i++) { const y = h * RR(0.45, 0.95), a = R() * 6.283, L = RR(0.18, 0.4), tw = mesh(cyl(0.002, 0.005, L, 4), MAT3.wood, x - Math.sin(lean) * (y - h / 2) + Math.cos(a) * L * 0.4, y, z + Math.sin(a) * L * 0.4, g, false); tw.rotation.z = Math.cos(a) * -1.1; tw.rotation.x = Math.sin(a) * 1.1;
    for (let k = 0; k < 2; k++) { const lf = mesh(new THREE.PlaneGeometry(0.05, 0.028), leafMat, tw.position.x + Math.cos(a) * L * RR(0.2, 0.5), y + RR(0.02, 0.1), tw.position.z + Math.sin(a) * L * RR(0.2, 0.5), g, false); lf.rotation.set(R() * 3, R() * 3, R() * 3); } } }
// the cage: nine hoops over a spine. Returns the hoops (two in three can be pulled out)
function cage(g, id, open) { const sp = new THREE.Group(); g.add(sp); spineModel(sp, 13, 0.62); sp.position.y = 0.02; const out = []; for (let i = 0; i < 9; i++) { const r = 0.098 + 0.05 * Math.sin(Math.PI * (i + 0.6) / 9), h = new THREE.Group(); h.position.set(-0.2 + i * 0.052, r * 0.42 + 0.02, 0); h.rotation.y = RR(-0.07, 0.07); h.rotation.z = RR(-0.12, 0.05); g.add(h);
    const m = ribModel(h, r, open || 1.5); if (i % 3 !== 1) out.push(thing(id + 'r' + i, m, { name: 'rib', mat: 'bone', size: 0.9 + r * 3, r: 0.2, verbs: 'srb', take: part('rib', 'bone', 0.9 + r * 3, 'bar', { stick: 1 }) })); } return out; }
function loose(g, id, n) { for (let i = 0; i < n; i++) { const b = new THREE.Group(), L = RR(0.3, 0.46); b.position.set(RR(-0.9, -0.3), 0.022, RR(-0.5, 0.5)); b.rotation.y = R() * 6.283; b.rotation.z = RR(-0.08, 0.08); g.add(b); longBone(b, L, 0.014, i % 2 === 0); thing(id + 'l' + i, b.children[0], { name: 'long bone', mat: 'bone', size: 0.6 + L, r: 0.3, verbs: 'srw', take: part('hollow bone', 'bone', 0.6 + L, 'tube', { stick: 1 }) }); } }
function skull(g, id, x, y, z, rot, moss) { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.set(rot[0], rot[1], rot[2]); g.add(s); skullModel(s, moss); const m = s.children[0]; thing(id + 'sk', m, { name: 'skull', mat: 'bone', size: 0.85, r: 0.3, verbs: 'srw', d: { body: 'bone', bsize: 0.6 }, take: part('skull', 'bone', 0.85, 'body', { vessel: 1 }) });
  // what is fixed to the skull goes with it
  const ob = m.userData.obj; ob.also = s.children.slice(1); return s; }
function make(id, x, z, kind, yaw, line) { const g = new THREE.Group(), y = groundH(x, z); g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g); const e = { id, x, z, kind, line, told: 0, g }; SK.push(e);
  if (kind === 'lying') { const c = new THREE.Group(); c.position.y = -0.035; g.add(c); cage(c, id); sapling(g, -0.06, 0.03, RR(1.7, 2.3), 0.05); sapling(g, 0.1, -0.05, RR(1.1, 1.6), -0.09); sapling(g, 0.42, 0.2, RR(0.6, 0.9), 0.12); skull(g, id, 0.47, -0.02, 0.05, [0.5, 0.4, -0.2], 1);
    const j = new THREE.Group(); j.position.set(0.6, 0.005, -0.12); j.rotation.y = 1.1; g.add(j); jawModel(j); thing(id + 'j', j.children[0], { name: 'jawbone', mat: 'bone', size: 0.5, r: 0.2, verbs: 'sr', take: part('jawbone', 'bone', 0.5, 'bar', { stick: 1 }) });
    const pv = new THREE.Group(); pv.position.set(-0.42, 0.0, 0); pv.rotation.y = Math.PI / 2; g.add(pv); pelvisModel(pv); loose(g, id, 4); for (let i = 0; i < 5; i++) mesh(sph(RR(0.08, 0.16), 7, 5).scale(1, 0.3, 1), mossMat, RR(-0.5, 0.6), 0.0, RR(-0.25, 0.25), g, false); }
  else if (kind === 'tree') { // sat against a dead tree; the tree has closed over the chest
    const bs = []; for (let i = 0; i < 3; i++) { const l = RR(0.8, 1.6); RR(0, 1); const h = RR(2.6, 4.6); RR(0, 1); bs.push([h, 1.2 + i * 2.1 + RR(-1, 1) * 0.5, l, 0.28]); RR(0, 1); } const tr = snag({ seed: 411 + x % 7, r: 0.225, h: 5.2, lean: -0.02, stubs: bs }); tr.position.x = -0.26; g.add(tr);
    const c = new THREE.Group(); c.position.set(-0.03, 0.62, 0); c.rotation.z = Math.PI / 2 - 0.12; g.add(c); cage(c, id, 1.2); for (const s of [-1, 1]) { const lip = mesh(sph(0.2, 9, 7).scale(0.55, 1.5, 0.5), MAT3.wood, -0.1, 0.66, 0.17 * s, g); lip.rotation.y = 0.5 * s; } mesh(sph(0.16, 8, 6).scale(0.8, 0.6, 1.2), MAT3.wood, -0.08, 0.3, 0, g);
    skull(g, id, 0.0, 0.96, 0.02, [0.25, 0, -0.5], 0); const pv = new THREE.Group(); pv.position.set(0.06, 0.07, 0); pv.rotation.y = Math.PI / 2; g.add(pv); pelvisModel(pv);
    for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(0.3, 0.035, 0.1 * s); f.rotation.y = 0.12 * s; g.add(f); longBone(f, 0.44, 0.016, 1); thing(id + 'f' + s, f.children[0], { name: 'thigh bone', mat: 'bone', size: 1.1, r: 0.3, verbs: 'srw', take: part('hollow bone', 'bone', 1.1, 'tube', { stick: 1 }) }); const t = new THREE.Group(); t.position.set(0.72, 0.03, 0.13 * s + 0.03); t.rotation.y = -0.2 * s; g.add(t); longBone(t, 0.38, 0.012, 1); }
    sapling(g, 0.5, 0.12, RR(0.9, 1.3), 0.1); }
  else { // in the weeds: the spine lies along a root, the skull has moss to the eyes
    const root = mesh(cyl(0.035, 0.06, 1.9, 6), MAT3.wood, 0, 0.02, 0.05, g); root.rotation.z = Math.PI / 2 - 0.04; root.rotation.y = 0.12; const sp = new THREE.Group(); sp.position.set(0, 0.07, 0.05); sp.rotation.y = 0.12; g.add(sp); spineModel(sp, 17, 0.8); for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.position.set(-0.15 + i * 0.09, 0.03, 0.05 + RR(-0.02, 0.02)); h.rotation.set(RR(0.9, 1.3), RR(-0.2, 0.2), 0); g.add(h); const m = ribModel(h, 0.12, 0.8); thing(id + 'r' + i, m, { name: 'rib', mat: 'bone', size: 1.2, r: 0.2, verbs: 'srb', take: part('rib', 'bone', 1.2, 'bar', { stick: 1 }) }); }
    skull(g, id, 0.52, -0.03, 0.1, [0.9, 0.7, 0.2], 1); mesh(sph(0.13, 8, 6).scale(1.2, 0.45, 1), mossMat, 0.5, 0.02, 0.14, g, false); loose(g, id, 3); sapling(g, 0.1, 0.0, RR(1.2, 1.9), -0.06); }
  return e; }
const S = SITES;
make('bk1', S.growth[0] + 17, S.growth[1] - 11, 'lying', 0.7, 'Someone lay down here. A long time ago: the trees are through.');
make('bk2', S.church[0] - 21, S.church[1] + 19, 'tree', 2.2, 'They sat down against the tree, and the tree has taken them in to the ribs.');
make('bk3', S.pond[0] + 21, S.pond[1] - 8, 'weeds', 4.1, 'A root has run the length of a back.');
make('bk4', S.quarry[0] - 34, S.quarry[1] - 22, 'lying', 3.3, 'Another. The ribs stand up out of the ground like a small boat.');
make('bk5', S.mast[0] + 22, S.mast[1] - 30, 'weeds', 1.0, 'Bones in the grass, and something growing through the eyes.');
make('bk6', S.camp[0] - 46, S.camp[1] + 31, 'tree', 5.2, 'Not far from the fire, all this time.');
for (const e of SK) still(e.g); void boneFlat;
// the grass is thin where one lies, and where the cattle's bones and the stag are (THIN): the last free patch of cleared ground follows whichever is nearest
const THIN = [{ x: -134, z: -78, r: 2.1 }, { x: SITES.growth[0] + 10.5, z: SITES.growth[1] + 5.7, r: 2.3 }];
function updateBones() { let best = null, bd = 80; for (const e of SK) { const d = Math.hypot(P.x - e.x, P.z - e.z); e.g.visible = d < 110; if (d < bd) { bd = d; best = e; } } for (const q of THIN) { const d = Math.hypot(P.x - q.x, P.z - q.z); if (d < bd) { bd = d; best = q; } } if (best) U.clear.value[7].set(best.x, best.z, best.r || (best.kind === 'tree' ? 1.3 : 1.9));
  for (const e of SK) if (!e.told && Math.hypot(P.x - e.x, P.z - e.z) < 4.5) { e.told = 1; say(e.line, 5); } }
const bonesPlain = () => SK.filter(e => e.told).map(e => e.id), restoreBones = l => { if (l) for (const e of SK) if (l.includes(e.id)) e.told = 1; };

export { THIN, SK, updateBones, bonesPlain, restoreBones };
