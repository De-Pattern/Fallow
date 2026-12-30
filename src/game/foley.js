// M40. Things to be pressed, wrung, snapped, trodden and broken for the sound of it. Hold the right button and the mouse is the hand (bowarm.js): how hard and how
// fast are heard as they happen, and what is handled wears: a pumpkin creaks, splits, and goes soft; a stalk bends and goes. A patch of pumpkins and gourds and a stand
// of stalks on the west side of the camp; a bench there with a tray to fill, a wet cloth, a strap, a saw to bow, and two mouthpieces; a heap of gravel; a tarn frozen
// through, with icicles on a rail, which answers a knock, a thrown stone, a step, and hot water from the kettle. Loaded last, with names of its own.
import * as THREE from 'three';
import { clamp, rr } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { scene, camera, MAT3, SM, mesh, box, cyl, tex } from '../world/gfx.js';
import { groundH, TARN } from '../world/land.js';
import { MODELS, lateModels } from '../world/assets.js';
import { U, wxPatch } from '../world/uniforms.js';
import { addObj, colliders, part } from '../world/things.js';
import { CAMP } from './camp.js';
import { G, P, bag, say, eye, rel } from './state.js';
import { sd, touch, give, blowDefs, postEvent } from './hands.js';
import { HOOKS } from './input.js';
import { kettle } from './first.js';
import { BOW } from './bowarm.js';
import { block as sawBlock, limber, lean } from './sawcut.js';

const V3 = THREE.Vector3, FO = { things: [], holders: [], n: 0, hits: 0, splits: 0, snaps: 0, cracks: 0, pours: 0, tray: null, ice: null, day: 0 };
const hash = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return s - Math.floor(s); };

// ---- a place for a model, filled when the model has come
const wet = new Map();
function look(m, id) {
  if (!wet.has(m)) {
    const ice = /^ice|icicle/.test(id);
    if (ice) { m.transparent = true; m.opacity = 0.86; m.depthWrite = true; m.roughness = 0.16; m.envMapIntensity = 1.1; }
    wet.set(m, ice ? m : wxPatch(m.clone()));
  }
  return wet.get(m);
}
function put(h, id) {
  h.id = id; if (h.m) { h.g.remove(h.m); h.m = null; }
  const src = id && MODELS['made_' + id]; if (!src) return;
  const c = src.clone(true); c.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; q.material = look(q.material, id); } }); h.g.add(c); h.m = c;
}
function holder(id, x, y, z, yaw, s, parent) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw || 0; if (s) g.scale.setScalar(s); (parent || scene).add(g);
  const h = { g, id: null, m: null, s: s || 1 }; FO.holders.push(h); put(h, id); return h;
}
lateModels(id => { for (const h of FO.holders) if (h.id === id && !h.m) put(h, id); });
const thing = (id, o) => { const ob = addObj(Object.assign({ dyn: 1, verbs: 's', far: 3 }, o)); ob.id = 'fol' + id; FO.things.push(ob); return ob; };
const pt = o => [o.pos.x, o.pos.y, o.pos.z];
const once = (o, ev, x) => { if (A.ready) post(Object.assign({ type: 'fol1', id: o.id, kind: o.fol.kind, p: pt(o), ev, soft: o.fol.soft || 0, size: o.fol.size || 1 }, x || {})); };

// ---- pumpkins and gourds: [x, z, size, turn] from the middle of the patch
const PATCH = { x: CAMP.x - 13, z: CAMP.z + 6.5 }, SQ = []; U.clear.value[13].set(PATCH.x, PATCH.z, 3.6);
const PKS = [[0, 0, 1.05, 0.3], [1.5, 0.9, 0.82, 2], [-1.4, 1.1, 1.2, 4], [0.5, -1.7, 0.7, 1], [-1.2, -1.3, 0.95, 5]], GDS = [[2.2, -0.7, 1, 0.6], [1.7, -1.9, 0.8, 3], [-2.5, -0.2, 1.1, 1.8]], DRY = [[2.6, 0.7, 1, 2.2], [-0.4, 2.3, 0.85, 4.4]];
// how much working it takes to come to each state
const LIM = { pumpkin: [['whole', 0], ['dented', 0.3], ['split', 1], ['collapsed', 2]], gourd: [['whole', 0], ['split', 0.75]] };
function squash(kind, i, a) {
  const x = PATCH.x + a[0], z = PATCH.z + a[1], y = groundH(x, z) - 0.015, h = holder(kind + '_whole', x, y, z, a[3], a[2]), tall = (kind === 'gourd' ? 0.17 : 0.15) * a[2];
  const o = thing(kind + i, { name: kind === 'gourd' ? 'a green gourd' : 'a pumpkin', mat: 'flesh', size: a[2], pos: new V3(x, y + tall, z), r: (kind === 'gourd' ? 0.15 : 0.22) * a[2] + 0.05, fol: { kind, soft: 0, size: a[2] } });
  o.sq = { kind, h, w: 0, st: 0, pulp: 3, day: 0 };
  o.field = () => ['[LMB] thump', '[hold RMB] press and knead', open(o) ? (o.sq.pulp ? '[F] pull out the insides' : 'nothing left in it') : ''].filter(Boolean);
  SQ.push(o); return o;
}
const open = o => o.sq.st >= (o.sq.kind === 'gourd' ? 1 : 2);
function wear(o, dw, quiet) {
  const q = o.sq, L = LIM[q.kind]; if (!dw) return; q.w = clamp(q.w + dw, 0, 2.6); o.fol.soft = clamp(q.w / (q.kind === 'gourd' ? 1.1 : 1.35), 0, 1);
  let st = 0; for (let i = 0; i < L.length; i++) if (q.w >= L[i][1]) st = i; if (st === q.st) return;
  const went = L[st][0]; q.st = st; q.day = G.day; put(q.h, q.kind + '_' + went); if (quiet) return;
  if (went === 'split' || went === 'collapsed') { FO.splits++; once(o, 'split', { vel: went === 'split' ? 1 : 0.8 }); if (went === 'split') say(q.kind === 'gourd' ? 'The gourd splits.' : 'It splits. The inside is wet.'); }
}
function anew(o) { const q = o.sq; q.w = 0; q.st = 0; q.pulp = 3; o.fol.soft = 0; put(q.h, q.kind + '_whole'); }
PKS.forEach((a, i) => squash('pumpkin', i, a)); GDS.forEach((a, i) => squash('gourd', i, a));
DRY.forEach((a, i) => {
  const x = PATCH.x + a[0], z = PATCH.z + a[1], y = groundH(x, z) - 0.01, h = holder('gourd_hollow', x, y, z, a[3], a[2]);
  thing('dry' + i, { name: 'a dried gourd', mat: 'hollow', size: 0.5 * a[2], pos: new V3(x, y + 0.15, z), r: 0.2, verbs: 'srwb', vessel: 1, mesh: h.g, dyn: 0, take: { name: 'dried gourd', mat: 'gourd', size: 0.75 * a[2], role: 'vessel' }, d: { tune: 1.5, ring: 0.7 } });
});
(function vines() {
  const m = SM({ color: 0x39421f, roughness: 0.95 }), lm = SM({ color: 0x46522a, roughness: 0.9, side: THREE.DoubleSide }), sh = new THREE.Shape();
  for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.283, r = 0.13 * (1 + 0.22 * Math.cos(a * 5)) * (a < 0.25 || a > 6.03 ? 0.5 : 1); if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const lg = new THREE.ShapeGeometry(sh), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) lp.setZ(i, 0.25 * Math.hypot(lp.getX(i), lp.getY(i)) - 0.02); lg.computeVertexNormals();
  const all = PKS.concat(GDS, DRY), LV = new THREE.InstancedMesh(lg, lm, all.length * 5), o3 = new THREE.Object3D(); LV.castShadow = LV.receiveShadow = true; LV.frustumCulled = false; let n = 0;
  all.forEach((a, i) => {
    const x0 = PATCH.x + a[0], z0 = PATCH.z + a[1], b = all[(i + 3) % all.length], pts = [];
    for (let k = 0; k <= 8; k++) { const u = k / 8, x = x0 + (PATCH.x + b[0] - x0) * u * 0.7 + 0.35 * Math.sin(u * 9 + i), z = z0 + (PATCH.z + b[1] - z0) * u * 0.7 + 0.35 * Math.cos(u * 7 + i * 2); pts.push(new V3(x, groundH(x, z) + 0.015 + 0.02 * Math.sin(k * 2.1), z)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.009, 5), m, 0, 0, 0);
    for (let k = 0; k < 5; k++) { const p = pts[1 + k], a2 = hash(i, k) * 6.3; if (all.some(q => Math.hypot(PATCH.x + q[0] - p.x, PATCH.z + q[1] - p.z) < 0.4)) continue; o3.position.set(p.x + Math.cos(a2) * 0.12, p.y + 0.05 + 0.09 * hash(k, i), p.z + Math.sin(a2) * 0.12); o3.rotation.set(-1.35 + 0.5 * hash(i + 2, k), a2, 0, 'YXZ'); o3.scale.setScalar(0.7 + 0.9 * hash(i, k + 9)); o3.updateMatrix(); LV.setMatrixAt(n++, o3.matrix); }
  });
  LV.count = n; scene.add(LV);
})();

// ---- stalks: a stand of them, and bunches tied to be broken together
const ST = [];
for (let i = 0; i < 18; i++) {
  const a = i * 2.4, r = 0.28 * Math.sqrt(i), x = PATCH.x + 3.6 + Math.cos(a) * r, z = PATCH.z + 2.9 + Math.sin(a) * r, y = groundH(x, z) - 0.02, s = 0.85 + 0.5 * hash(i, 3), h = holder('stalk_single', x, y, z, hash(i, 1) * 6.3, s);
  const o = thing('stalk' + i, { name: 'a dry stalk', mat: 'reed', size: 0.4, pos: new V3(x, y + 0.5 * s, z), r: 0.15, fol: { kind: 'stalk', soft: 0, size: 0.8 + 0.5 * hash(i, 5) }, pri: -0.1 });
  o.sk = { h, b: 0, gone: 0, n: 1 }; o.field = () => o.sk.taken ? ['the stump of it'] : o.sk.gone ? ['broken', '[hold RMB] work what is left'] : ['[LMB] snap it', '[hold RMB] bend it until it goes', '[F] take it']; ST.push(o);
}
for (let i = 0; i < 2; i++) {
  const x = PATCH.x + 4.9 + i * 0.7, z = PATCH.z + 1.5 + i * 0.5, y = groundH(x, z) - 0.02, h = holder('stalk_bunch', x, y, z, i * 2, 1), o = thing('bunch' + i, { name: 'a tied bunch of stalks', mat: 'reed', size: 0.8, pos: new V3(x, y + 0.45, z), r: 0.22, fol: { kind: 'stalk', soft: 0, size: 1 } });
  o.sk = { h, b: 0, gone: 0, n: 8, left: 4 }; o.field = () => o.sk.gone ? ['all broken', '[hold RMB] twist it'] : ['[LMB] break some', '[hold RMB] twist and bend it']; ST.push(o);
}
function snap(o, v) {
  const s = o.sk; if (s.taken) return; if (s.gone) { once(o, 'hit', { vel: 0.5 * v }); return; }
  FO.snaps++; once(o, 'snap', { vel: v, n: s.n, size: o.fol.size * (0.85 + 0.3 * Math.random()) }); s.b = 0; if (s.left > 1) { s.left--; return; }
  s.gone = 1; s.day = G.day; if (s.n === 1) put(s.h, 'stalk_snapped'); else s.h.g.scale.y = 0.55;
}

// ---- gravel
const GX = CAMP.x - 8.6, GZ = CAMP.z - 11.2; U.clear.value[15].set(GX, GZ, 2.3);
{ const gy = groundH(GX, GZ); for (let i = 0; i < 5; i++) holder('gravel_pile', GX + [0, 0.42, -0.4, 0.15, -0.1][i], gy - 0.015 + (i ? 0 : 0.035), GZ + [0, 0.2, 0.15, -0.42, 0.45][i], i * 1.3, i ? 1.5 : 2.1);
  const o = thing('gravel', { name: 'a heap of gravel', mat: 'gravel', size: 1, pos: new V3(GX, gy + 0.1, GZ), r: 0.75, fol: { kind: 'gravel', soft: 0, size: 1 } }); o.field = () => ['[LMB] slap it', '[hold RMB] press and grind', '[F] take a handful', 'or walk on it']; FO.gravel = o; }
const onGravel = (x, z) => Math.hypot(x - GX, z - GZ) < 1.15;

// ---- the bench: a tray, a cloth, a strap, two mouthpieces; and the saw in its stump
const BX = CAMP.x - 8.4, BZ = CAMP.z - 5.9, BY = groundH(BX, BZ) + 0.66; U.clear.value[14].set(BX, BZ + 0.3, 2);
{ mesh(box(2.1, 0.045, 0.66), MAT3.wood, BX, BY - 0.023, BZ);
  for (const [a, b] of [[-0.95, -0.25], [0.95, -0.25], [-0.95, 0.25], [0.95, 0.25]]) { const x = BX + a, z = BZ + b, g = groundH(x, z) - 0.1; mesh(box(0.06, BY - 0.04 - g, 0.06), MAT3.wood, x, (BY - 0.04 + g) / 2, z); }
  colliders.push({ x0: BX - 1.05, z0: BZ - 0.33, x1: BX + 1.05, z1: BZ + 0.33 }); }
const FILL = { 'handful of gravel': 'gravel', 'pumpkin pulp': 'pulp', 'dry stalk': 'stalk', 'shard of ice': 'ice', icicle: 'ice' }, isLeaf = p => p.mat === 'leaves' || /^(oak )?lea(f|ves)/.test(p.name || '');
const fillOf = p => FILL[p.name] || (isLeaf(p) ? 'leaves' : null), WORD = { gravel: 'gravel', pulp: 'pulp', stalk: 'stalks', ice: 'ice', leaves: 'leaves' };
{ holder('foley_tray', BX, BY, BZ, 0, 1);
  const o = thing('tray', { name: 'a shallow tray', mat: 'plank', size: 0.7, pos: new V3(BX, BY + 0.05, BZ), r: 0.34, verbs: 'sr' }); o.tr = { kind: null, item: null, n: 0, hs: [] }; FO.tray = o;
  o.in = new THREE.Group(); o.in.position.set(BX, BY, BZ); scene.add(o.in);
  o.field = () => { const t = o.tr, nx = t.n < 4 && bag.find(p => fillOf(p) && (!t.kind || fillOf(p) === t.kind)); return t.kind ? ['[LMB] pat the ' + WORD[t.kind], '[hold RMB] press and grind', nx ? '[E] add more' : '', '[F] empty it'].filter(Boolean) : ['[LMB] knock', '[hold RMB] scrape', nx ? '[E] put in the ' + WORD[fillOf(nx)] : 'it wants gravel, leaves, stalks, pulp or ice from your bag']; }; }
const FILLM = { gravel: ['gravel_handful'], pulp: ['pumpkin_pulp'], stalk: ['stalk_snapped'], ice: ['ice_shard_01', 'ice_shard_02', 'ice_shard_03', 'ice_shard_04'], leaves: ['oakleaf_umber', 'oakleaf_ochre', 'oakleaf_russet'] };
function drawTray() {
  const o = FO.tray, t = o.tr; for (const h of t.hs) { o.in.remove(h.g); FO.holders.splice(FO.holders.indexOf(h), 1); } t.hs = [];
  o.name = t.kind ? 'a tray of ' + WORD[t.kind] : 'a shallow tray'; o.fol = t.kind ? { kind: t.kind, soft: 1, size: 0.8 + 0.1 * t.n } : null; if (!t.kind) return;
  const N = { gravel: 5, pulp: 3, stalk: 3, ice: 2, leaves: 7 }[t.kind] * t.n, ids = FILLM[t.kind], st = t.kind === 'stalk';
  for (let i = 0; i < N; i++) { const h = holder(ids[i % ids.length], (hash(i, 2) - 0.5) * (st ? 0.1 : 0.56), 0.018 + 0.012 * Math.floor(i / 6), (hash(i, 6) - 0.5) * 0.28, hash(i, 4) * 6.3, t.kind === 'gravel' ? 1.9 : t.kind === 'ice' ? 0.55 : st ? 0.8 : 1.3, o.in); if (st) { h.g.rotation.set(0, 0.2 * hash(i, 8), Math.PI / 2); h.g.position.x += 0.25; } t.hs.push(h); }
}
function fillTray() {
  const t = FO.tray.tr; if (t.n >= 4) { say('It is full.'); return; } const i = bag.findIndex(p => fillOf(p) && (!t.kind || fillOf(p) === t.kind)); if (i < 0) { say(t.kind ? 'You carry no more of it.' : 'Nothing in the bag to put in it: gravel, leaves, stalks, pulp, ice.'); return; }
  const p = bag.splice(i, 1)[0]; t.kind = fillOf(p); t.item = Object.assign({}, p); t.n++; drawTray(); once(FO.tray, 'drop', { vel: 0.8 }); A.hark('the tray');
}
function emptyTray() { const t = FO.tray.tr; if (!t.kind) return; for (let i = 0; i < t.n; i++) give(Object.assign({}, t.item, { many: 0 })); once(FO.tray, 'drop', { vel: 0.4 }); t.kind = null; t.item = null; t.n = 0; drawTray(); say('Emptied back into the bag.'); }
const flat = (id, name, model, x, y, z, yaw, s, r, o) => { const h = holder(model, x, y, z, yaw, s), q = thing(id, Object.assign({ name, pos: new V3(x, y + 0.05, z), r }, o)); q.lay = h; return q; };
flat('cloth', 'a wet cloth', 'wet_cloth', BX + 0.72, BY + 0.002, BZ, 0.5, 0.85, 0.2, { mat: 'flesh', size: 0.5, fol: { kind: 'cloth', soft: 1, size: 1 } }).field = () => ['[LMB] slap it down', '[hold RMB] wring it'];
flat('strap', 'a leather strap', 'leather_strap', BX - 0.74, BY + 0.002, BZ - 0.06, 0.2, 1, 0.18, { mat: 'skin', size: 0.5, fol: { kind: 'leather', soft: 0, size: 1 } }).field = () => ['[LMB] crack it', '[hold RMB] bend it: it creaks'];
const MTH = [['reed', 'cane reed', 'cane_reed', -0.52, { name: 'cane reed', mat: 'reed', size: 0.2, role: 'mouth', mouth: 'reed' }], ['cup', 'cup mouthpiece', 'cup_mouthpiece', 0.48, { name: 'cup mouthpiece', mat: 'brass', size: 0.2, role: 'mouth', mouth: 'cup' }]]
  .map(([id, name, m, x, take]) => flat(id, 'a ' + name, m, BX + x, BY + 0.012, BZ + 0.26, 0.4, 1, 0.09, { mat: take.mat, size: 0.2, pri: 0.25, fol: { kind: 'mouth' }, mouth: take }));
for (const o of MTH) o.field = () => ['[F] take one: it goes on the end of a pipe, at the table', '[LMB] buzz it'];
{ const x = BX + 1.75, z = BZ - 0.5, y = groundH(x, z), B = sawBlock(x, y, z, 0.3); colliders.push({ x, z, r: 0.25 });
  const h = holder('hand_saw', B.off[0], B.off[1], B.off[2], 0, 1, B.tilt);
  FO.saw = thing('saw', { name: 'a saw, stuck fast in a stump', mat: 'tine', size: 0.9, mesh: h.g, pos: B.hand, r: 0.32, verbs: 'srb', saw: 1, d: { ring: 0.6 } }); FO.sawH = h; }

// ---- the tarn
const ICE = { y: TARN.y + 0.035, n: 0, N: 2600, q: [], strain: 0, groan: 6, after: 0 }, TX = TARN.x, TZ = TARN.z; U.clear.value[12].set(TX, TZ, TARN.r + 0.5);
// The ice runs in under the bank, so its edge is wherever the earth happens to come up through it. What is seen is inside it: dark clear ice with the bed gone from sight, old cracks standing
// down through it as pale sheets (each looked for at several depths, so they lean as one walks), strings of bubbles stopped where they rose, cloudy ice toward the rim, scoured snow on top
const ICEM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, envMapIntensity: 0.9 });
ICEM.onBeforeCompile = sh => { sh.uniforms.snowAmt = U.snow; sh.vertexShader = 'varying vec3 vIw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vIw=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader = `varying vec3 vIw; uniform float snowAmt; float iR=.2, iMir=.5; vec3 iN=vec3(0.,1.,0.);
    float ih(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float in2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ih(i),ih(i+vec2(1.,0.)),f.x),mix(ih(i+vec2(0.,1.)),ih(i+1.),f.x),f.y); }
    float iff(vec2 p){ return in2(p)*.5+in2(p*2.03+7.1)*.25+in2(p*4.1+3.7)*.125+in2(p*8.3+1.9)*.0625; }
    // how near the nearest crack is: the line between two cells whose walls wander
    float crk(vec2 p, float w){ p+=.5*(vec2(iff(p*.9),iff(p*.9+31.))-.47); vec2 g=floor(p),f=fract(p); float a=9.,b=9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)), c=o+vec2(ih(g+o),ih(g+o+57.))-f; float d=dot(c,c); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return 1.-smoothstep(0.,w,sqrt(b)-sqrt(a)); }
    ` + sh.fragmentShader.replace('#include <map_fragment>', `{
      vec2 p=vIw.xz, c=p-vec2(${TX.toFixed(2)},${TZ.toFixed(2)}); vec3 V=normalize(cameraPosition-vIw); vec2 lean=V.xz/max(V.y,.3); float gd=length(cameraPosition-vIw), px=clamp(gd*.004,.0,.08);
      float rim=smoothstep(4.2,8.4,length(c)+(iff(p*.8+4.)-.47)*3.6), cloud=iff(p*.55+9.);
      vec3 deepc=mix(vec3(.012,.022,.024),vec3(.03,.052,.054),cloud*1.2);
      float sheets=0., fine2=0.; for(int k=0;k<5;k++){ float z=float(k)*.045; vec2 q=p-lean*z+vec2(z*.35,-z*.2); float s=1.-float(k)*.17; sheets+=crk(q*.34,.012+px*.34+.01*float(k))*s*.24*smoothstep(.25,.6,iff(q*1.3+2.)); } fine2=crk(p*1.25+17.,.012+px*1.2)*smoothstep(.42,.66,iff(p*.7+51.));
      // bubbles that stopped where they rose: columns of flat milky discs, one over another, none quite round, a few wide and most small; pinpricks between them
      float bub=0., flock=smoothstep(.44,.62,iff(p*.62+3.)), more=smoothstep(.40,.60,iff(p*2.3+40.)); for(int k=5;k>=0;k--){ float fk=float(k), z=.018+fk*.034; vec2 q=(p-lean*z)*3.6; vec2 i=floor(q); float r=ih(i+5.), rk=ih(i+fk*13.+2.); vec2 o=fract(q)-.5-.42*(vec2(ih(i+3.),ih(i+8.))-.5)-.07*(vec2(rk,ih(i+fk*7.))-.5); float R=(.030+.20*r*r*r*r)*(.55+.75*rk), an=6.283*rk; o=vec2(o.x*cos(an)-o.y*sin(an),o.x*sin(an)+o.y*cos(an)); float l=length(o*vec2(1.,1.12+.5*ih(i+fk+21.)))+R*.62*(iff(o/R*.95+rk*50.)-.47), soft=R*(.16+.09*fk)+px*2.; float in_=(1.-smoothstep(R-soft,R+soft*.6,l))*step(.34,rk)*step(.40,r)*flock; float milk=.16+.62*iff(o/R*1.7+rk*31.)+.26*smoothstep(R*.35,R,l)*(.5+.5*dot(o/max(length(o),.001),vec2(.6,.8))); bub=mix(bub,milk*(1.-fk*.13),in_*.86); }
      for(int k=0;k<3;k++){ float z=.02+float(k)*.05; vec2 q=(p-lean*z)*(23.+9.*float(k)); vec2 i=floor(q); float r=ih(i+float(k)*17.); vec2 o=fract(q)-.5-.6*(vec2(ih(i+3.),ih(i+8.))-.5); float R=.04+.13*fract(r*57.); bub=max(bub,step(.80,r)*flock*more*(1.-smoothstep(R*.4,R+px*6.,length(o)))*(.62-.15*float(k))); }
      float scour=smoothstep(.5,.62,iff(p*vec2(1.1,2.3)+19.)+.16*iff(p*9.)+rim*.12-.03), frost=in2(p*170.)*.5+in2(p*61.)*.5; float snow=clamp(max(scour*.62*(.55+.6*frost),smoothstep(.3,.75,snowAmt*1.25+iff(p*.9+70.)*.5-.1)*snowAmt*1.2),0.,1.);
      vec3 col=deepc; col=mix(col,vec3(.17,.215,.22)*(.75+.5*cloud),rim*.72); col+=vec3(.42,.5,.51)*sheets*(1.-rim*.4); col=mix(col,vec3(.47,.55,.56),clamp(bub,0.,1.)*.8*(1.-rim*.5)); col=mix(col,vec3(.5,.56,.57),fine2*.5); col=mix(col,vec3(.56,.6,.61)*(.8+.3*frost),snow);
      float silt=smoothstep(.55,.9,rim+iff(p*3.1+5.)*.5-.2); col=mix(col,col*vec3(.62,.55,.45),silt*.55);
      vec2 nx=(vec2(in2(p*2.1),in2(p*2.1+9.))-.5)*.05+(vec2(in2(p*26.),in2(p*26.+5.))-.5)*(.03+.3*snow)*(1.-smoothstep(4.,14.,gd)); iN=normalize(vec3(nx.x,1.,nx.y)); iR=mix(mix(.07,.3,rim),.85,snow); iR=max(iR,fine2*.4); iMir=(1.-snow)*mix(.85,.35,rim); diffuseColor.rgb=col; }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=iR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(iN,0.)).xyz);').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=1.-iMir*.9;'); };
{ ICE.mesh = mesh(new THREE.CircleGeometry(TARN.r + 2.2, 48).rotateX(-Math.PI / 2), ICEM, TX, ICE.y, TZ, scene, false);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ICE.N * 6), 3).setUsage(THREE.DynamicDrawUsage)); cg.setDrawRange(0, 0); ICE.lines = new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0xa9bcc2, transparent: true, opacity: 0.4, depthWrite: false })); ICE.lines.frustumCulled = false; scene.add(ICE.lines);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.35 * hash(i, 3), r = TARN.r + 0.1 + 0.5 * hash(i, 4), x = TX + Math.cos(a) * r, z = TZ + Math.sin(a) * r, big = i % 3 === 0, h = holder(big ? 'ice_slab' : 'ice_shard_0' + (1 + i % 4), x, groundH(x, z) - 0.01, z, hash(i, 5) * 6.3, big ? 1.2 : 1.3); h.g.rotation.x = 0.18 * (hash(i, 8) - 0.5);
    if (!big) thing('shard' + i, { name: 'a shard of ice', mat: 'ice', size: 0.5 + 0.4 * hash(i, 6), mesh: h.g, dyn: 0, pos: new V3(x, groundH(x, z) + 0.08, z), r: 0.18, verbs: 'srb', take: { name: 'shard of ice', mat: 'ice', size: 0.4, role: 'bar' } }); } }
// a crack: lines that wander outward from where it was asked for, with branches
function crackAt(x, z, size) {
  FO.cracks++;
  const walk = (x, z, a, len, t, d) => { let k = 0; while (len > 0 && k++ < 40) { const s = 0.07 + 0.16 * Math.random(), a2 = a + (Math.random() - 0.5) * 0.9, nx = x + Math.cos(a2) * s, nz = z + Math.sin(a2) * s; if (Math.hypot(nx - TX, nz - TZ) > TARN.r - 0.25) return; ICE.q.push([t, x, z, nx, nz]); x = nx; z = nz; a += (a2 - a) * 0.4; len -= s; t += 0.012 + 0.012 * Math.random(); if (d < 2 && Math.random() < 0.14) walk(x, z, a + (Math.random() < 0.5 ? 1 : -1) * (0.5 + 0.6 * Math.random()), len * 0.5, t, d + 1); } };
  const n = 2 + ((Math.random() * 3 * size) | 0), a0 = Math.random() * 6.3; for (let i = 0; i < n; i++) walk(x, z, a0 + i * 6.283 / n + 0.6 * (Math.random() - 0.5), size * (0.5 + Math.random()), 0, 0);
}
function drawCracks(dt) {
  if (!ICE.q.length) return; const pos = ICE.lines.geometry.attributes.position; let w = 0;
  for (const s of ICE.q) { s[0] -= dt; if (s[0] > 0) { ICE.q[w++] = s; continue; } const i = ICE.n++ % ICE.N; pos.setXYZ(i * 2, s[1], ICE.y + 0.006, s[2]); pos.setXYZ(i * 2 + 1, s[3], ICE.y + 0.006, s[4]); }
  ICE.q.length = w; pos.needsUpdate = true; ICE.lines.geometry.setDrawRange(0, Math.min(ICE.n, ICE.N) * 2);
}
const onIce = (x, z) => Math.hypot(x - TX, z - TZ) < TARN.r - 0.15, iceEv = (ev, x, z, e) => { if (A.ready) post(Object.assign({ type: 'fol1', id: 'folice', kind: 'ice', ev, p: [x, ICE.y, z] }, e)); };
{ const o = FO.ice = thing('ice', { name: 'the ice', mat: 'ice', size: 3.2, pos: new V3(TX, -999, TZ), r: 0.5, far: 3.4, pri: -0.35, fol: { kind: 'ice', soft: 0, size: 1.6 }, d: { mat: 'ice', size: 3.2, tune: 0.9, ring: 1.6 } });
  o.field = () => ['[LMB] knock on it', '[hold RMB] lean on it', K.held ? (K.heat > 0.15 ? '[E] pour the hot water' : 'the kettle has gone cold') : 'hot water would make it talk']; }
function iceHit(x, z, v) { iceEv('hit', x, z, { vel: v, size: 1.6, ring: clamp(0.35 + v, 0, 1) }); if (v > 0.3) { iceEv('crack', x, z, { vel: 0.7 * v, size: 0.8 + v }); crackAt(x, z, 0.5 + v * 1.4); } }
G.iceHit = iceHit;
// icicles along a rail on the near side, each a note by its length
const ICI = [];
{ const a = -0.5, x0 = TX + Math.cos(a) * (TARN.r - 1.1), z0 = TZ + Math.sin(a) * (TARN.r - 1.1), dx = -Math.sin(a), dz = Math.cos(a), y = TARN.y;
  for (const k of [-1.25, 1.25]) { mesh(cyl(0.045, 0.06, 1.75, 7), MAT3.bark, x0 + dx * k, y + 0.8, z0 + dz * k); colliders.push({ x: x0 + dx * k, z: z0 + dz * k, r: 0.1 }); }
  const r = mesh(cyl(0.035, 0.04, 2.8, 7), MAT3.bark, x0, y + 1.62, z0); r.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(dx, 0, dz).normalize());
  [1.3, 1.12, 0.98, 0.86, 0.74, 0.62, 0.52].forEach((s, i) => { const k = -0.96 + i * 0.32, x = x0 + dx * k, z = z0 + dz * k, h = holder('icicle', x, y + 1.595, z, i * 1.1, s);
    const o = thing('icicle' + i, { name: 'an icicle', mat: 'ice', size: 1, mesh: h.g, pos: new V3(x, y + 1.6 - 0.2 * s, z), r: 0.12, verbs: 'sb', d: { tune: 0.42 * Math.pow(1.3 / s, 1.15), ring: 2.2, plain: 1 } }); o.ic = { h, s, gone: 0, y: o.pos.y }; o.field = () => ['[LMB] strike', G.tool === 2 ? '[hold RMB] bow' : '', '[F] snap it off'].filter(Boolean); ICI.push(o); }); }

// ---- the kettle: hot from the fire, carried to the ice, poured out
const K = { held: false, heat: 1, pour: 0, at: null, back: 0, ct: 0 }, kg = new THREE.Group(); G.kettle = K; camera.add(kg); kg.visible = false; kg.position.set(0.2, -0.24, -0.62);
kettle.use = () => {
  if (!K.held) { if (K.back > 0) { say('It is not hot yet.'); return; } K.held = true; K.heat = 1; if (kettle.mesh) kettle.mesh.visible = false; kettle.name = 'where the kettle stands'; say('The kettle, full and hot. It will not stay so for ever. There is a frozen tarn west of here.', 6); postEvent('pour', rel(kettle.pos), { f: 340 }); }
  else { K.held = false; K.pour = 0; K.back = K.heat > 0.9 ? 0 : 20; K.heat = 1; if (kettle.mesh) kettle.mesh.visible = true; kettle.name = 'kettle'; say(K.back ? 'Filled, and back by the fire.' : 'Back by the fire.'); }
};
Object.defineProperty(kettle, 'useName', { get: () => K.held ? 'put the kettle back' : K.back > 0 ? 'wait for it to heat' : 'take the kettle', configurable: true });
const steamT = tex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, w, w); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const PUFF = new THREE.PlaneGeometry(1, 1), STEAM = Array.from({ length: 22 }, () => { const s = new THREE.Mesh(PUFF, new THREE.MeshBasicMaterial({ map: steamT, transparent: true, depthWrite: false, opacity: 0, color: 0xcfd9da })); s.visible = false; scene.add(s); return { s, t: 9 }; }); let stmT = 0;
const jet = mesh(cyl(0.006, 0.013, 1, 6), SM({ color: 0xc8dde0, roughness: 0.05, transparent: true, opacity: 0.6 }), 0, 0, 0, scene, false), spot = mesh(new THREE.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2), SM({ color: 0x31474e, roughness: 0.02, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, -50, 0, scene, false); jet.visible = false;
function pour() { if (!K.held || K.pour > 0) return; if (K.heat <= 0.15) { say('It has gone cold. It heats by the fire.'); return; } const p = FO.ice.pos; K.pour = 7; K.at = [p.x, ICE.y, p.z]; K.ct = 0.2; FO.pours++; spot.position.set(p.x, ICE.y + 0.008, p.z); A.hark('hot water on ice'); crackAt(p.x, p.z, 1); }
const _a = new V3(), _b = new V3(), UP = new V3(0, 1, 0);
function updateKettle(dt) {
  if (K.back > 0) K.back -= dt; if (K.held && K.pour <= 0) K.heat = Math.max(0, K.heat - dt / 260);
  if (K.held && !kg.children.length && MODELS.made_kettle) { const m = MODELS.made_kettle.clone(true), b = new THREE.Box3().setFromObject(m), s = 0.24 / Math.max(0.01, b.max.y - b.min.y), c = b.getCenter(new V3()); m.traverse(q => { if (q.isMesh) { q.castShadow = false; q.frustumCulled = false; } }); const t = new THREE.Group(); m.scale.multiplyScalar(s); m.position.sub(c.multiplyScalar(s)); t.add(m); t.rotation.y = Math.PI; kg.add(t); }
  kg.visible = K.held && !G.panel && !G.photo; kg.rotation.set(0, 0.4, K.pour > 0 ? 0.75 : 0.05); kg.position.y += ((K.pour > 0 ? -0.13 : -0.24) - kg.position.y) * Math.min(1, dt * 6);
  if (K.pour > 0) {
    K.pour -= dt; const flow = clamp(Math.min(K.pour * 1.2, (7 - K.pour) * 2.5), 0, 1); if (A.ready) post({ type: 'fol', id: 'folpour', kind: 'pour', p: K.at, press: flow, v: 0.5 });
    K.ct -= dt; if (K.ct < 0) { K.ct = 0.35 + 0.7 * Math.random(); crackAt(K.at[0] + rr(-0.25, 0.25), K.at[2] + rr(-0.25, 0.25), 0.5 + 1.3 * Math.random()); } spot.material.opacity = Math.min(0.75, spot.material.opacity + dt * 0.5); spot.scale.setScalar(0.4 + 0.9 * (1 - K.pour / 7));
    _a.set(-0.16, 0.03, 0).applyEuler(kg.rotation).add(kg.position); camera.localToWorld(_a); _b.set(K.at[0], K.at[1], K.at[2]); jet.visible = flow > 0.05; jet.position.copy(_a).add(_b).multiplyScalar(0.5); jet.scale.set(flow, _a.distanceTo(_b), flow); jet.quaternion.setFromUnitVectors(UP, _a.sub(_b).normalize());
    stmT -= dt; if (stmT < 0) { stmT = 0.11; const e = STEAM.find(e => e.t > 2.4); if (e) { e.t = 0; e.s.visible = true; e.s.position.set(K.at[0] + rr(-0.2, 0.2), K.at[1] + 0.06, K.at[2] + rr(-0.2, 0.2)); } }
    if (K.pour <= 0) { K.heat = 0; jet.visible = false; post({ type: 'fol', id: 'folpour', on: 0 }); ICE.after = 9; say('The kettle is empty. The ice goes on for a while.'); }
  } else { jet.visible = false; if (spot.material.opacity > 0) spot.material.opacity = Math.max(0, spot.material.opacity - dt * 0.03); }
  if (ICE.after > 0) { ICE.after -= dt; if (Math.random() < dt * 0.9) { const x = K.at[0] + rr(-1.5, 1.5), z = K.at[2] + rr(-1.5, 1.5); if (onIce(x, z)) { iceEv(Math.random() < 0.6 ? 'crack' : 'pew', x, z, { vel: 0.2 + 0.4 * Math.random(), size: 0.7, ring: 0.4 }); crackAt(x, z, 0.6); } } }
  for (const e of STEAM) if (e.t < 2.4) { e.t += dt; e.s.quaternion.copy(camera.quaternion); e.s.position.y += dt * 0.35; e.s.position.x += dt * 0.08; e.s.scale.setScalar(0.15 + 0.35 * e.t); e.s.material.opacity = 0.3 * Math.sin(Math.PI * Math.min(1, e.t / 2.4)); if (e.t >= 2.4) e.s.visible = false; }
}

// ---- the hand: a blow, the keys, a hold
function hit(o, v) {
  FO.hits++; A.hark(o.name); touch(o.id, o);
  if (o.sq) { once(o, 'hit', { vel: v }); wear(o, 0.2 * v * (G.tool === 1 ? 1.6 : 1)); } else if (o.sk) snap(o, v);
  else if (o === FO.ice) { const bt = G.beater ? G.beater() : null, hard = bt ? bt.hard : G.tool === 1 ? 0.95 : 0.6; post({ type: 'strike', key: o.id, d: Object.assign(sd(o, blowDefs(o, v, hard)), bt ? { hand: bt.hand } : {}), vel: v * 0.7, hard }); iceHit(o.pos.x, o.pos.z, v * (G.tool === 1 ? 1 : 0.6)); }
  else if (o.mouth) buzz(o); else once(o, 'hit', { vel: v });
  o.bt = 0.22; o.bv = v; if (G.beater && G.beater()) G.beaterSpeaks(v, o);   // whatever is in the hand is what lands
}
function buzz(o) { const reed = o.mouth.mouth === 'reed', f = reed ? 780 : 190, key = o.id + 'z', kind = reed ? 18 : 19; post({ type: 'sus', key, d: { mat: 'air', modes: { f: [f, f * 2, f * 3, f * 4], t: [0.03, 0.02, 0.02, 0.01], g: [1, 0.6, 0.4, 0.3] }, p: pt(o), retune: 1 }, kind, amt: 0.6 }); setTimeout(() => post({ type: 'sus', key, d: { mat: 'air' }, kind, amt: 0 }), 420); }
HOOKS.mouse.push(b => { const o = G.target; if (b !== 0 || !o || !o.fol || G.hand) return false; hit(o, clamp(0.55 + (G.mouseSp || 0) / 700 + rr(-0.06, 0.06), 0.35, 1)); return true; });
HOOKS.key.push(e => {
  const o = G.target, c = e.code; if (!o || G.panel) return false;
  if (c === 'KeyE') { if (o === FO.ice) { if (K.held) pour(); return true; } if (o === FO.tray) { fillTray(); return true; } return false; } if (c !== 'KeyF') return false;
  if (o === FO.tray) { emptyTray(); return true; } if (o === FO.gravel) { give(part('handful of gravel', 'gravel', 0.3, 'lump')); once(o, 'hit', { vel: 0.5 }); say('Taken: a handful of gravel.'); return true; }
  if (o.mouth) { give(o.mouth); say('Taken: ' + o.mouth.name + '. On the table, drop it on a pipe.'); postEvent('twig', rel(o.pos)); return true; }
  if (o.sq) { if (!open(o)) { say('It is whole. Press it, or hit it, until it splits.'); return true; } if (!o.sq.pulp) { say('Nothing left in it.'); return true; } o.sq.pulp--; give(part('pumpkin pulp', 'flesh', 0.3, 'lump')); post({ type: 'fol', id: o.id, kind: 'pulp', p: pt(o), press: 1, v: 1, soft: 1 }); setTimeout(() => post({ type: 'fol', id: o.id, on: 0 }), 380); say('A handful of the wet inside.'); return true; }
  if (o.sk) { if (o.sk.gone || o.sk.n > 1) return true; snap(o, 0.8); o.sk.h.g.visible = false; o.sk.taken = 1; give(part('dry stalk', 'reed', 0.55, 'bar')); say('Taken: dry stalk.'); return true; }
  if (o.ic) { if (o.ic.gone) return true; o.ic.gone = 1; o.ic.day = G.day; o.ic.h.g.visible = false; o.pos.y = -999; FO.snaps++; if (A.ready) post({ type: 'fol1', id: o.id, kind: 'ice', ev: 'snap', p: [o.pos.x, o.ic.y, o.pos.z], vel: 0.9, size: o.ic.s }); give(part('icicle', 'ice', 0.2 + 0.4 * o.ic.s, 'bar')); say('It comes away clean.'); return true; }
  return false;
});
let was = null;
function held(dt) {
  const o = BOW.on && BOW.kind === 'fol' && BOW.o && BOW.o.fol && BOW.o.fol.kind !== 'mouth' && !(BOW.o.sk && BOW.o.sk.taken) ? BOW.o : null; if (was && was !== o) { post({ type: 'fol', id: was.id, on: 0 }); was = null; } if (!o) return; if (!was) { A.hark(o.name); FO.n++; } was = o; touch(o.id, o);
  const f = o.fol, v = Math.abs(BOW.v), p = BOW.p; let press = p;
  if (o.sq) { wear(o, dt * p * (0.1 + 0.55 * v)); o.sqz = p; }
  else if (o.sk && !o.sk.gone) { const k = o.sk; k.b = clamp(k.b + dt * (p * 0.55 + v * 0.25), 0, 1.02); press = k.b * 0.9; k.h.g.rotation.z = 0.75 * k.b; if (k.b >= 1) { snap(o, 0.95); k.h.g.rotation.z = k.gone ? 0.15 : 0.3; } }
  else if (o === FO.ice) { ICE.strain += dt * p * p * (0.5 + v); if (ICE.strain > 0.9 + Math.random()) { ICE.strain = 0; iceEv(Math.random() < 0.5 ? 'groan' : 'crack', o.pos.x, o.pos.z, { vel: 0.4 + 0.5 * p, size: 1 + p, ring: 0.5 }); crackAt(o.pos.x, o.pos.z, 0.5 + p); } }
  if (A.ready) post({ type: 'fol', id: o.id, kind: f.kind, p: pt(o), press, v, soft: f.soft || 0, size: f.size || 1 });
}

// ---- every frame
let dayT = 0, sway = 0;
function updateFoley(dt) {
  if (!G.started) return; held(dt); updateKettle(dt); drawCracks(dt);
  const dent = o => { if (o.bt > 0) o.bt -= dt; return o.bt > 0 ? o.bv * Math.sin(o.bt / 0.22 * Math.PI) : 0; };
  for (const o of SQ) { const h = o.sq.h, tgt = was === o ? 1 - 0.09 * (o.sqz || 0) * (0.4 + 0.6 * o.fol.soft) : 1, b = 0.07 * dent(o); let y = h.g.scale.y / h.s; y += (tgt * (1 - b) - y) * Math.min(1, dt * 14); const w = Math.sqrt(2 - y); h.g.scale.set(h.s * w, h.s * y, h.s * w); }
  for (const o of FO.things) if (o.lay) { const g = o.lay.g, k = was === o ? BOW.p : 0, b = 0.12 * dent(o), s = o.lay.s; g.scale.set(s * (1 - 0.12 * k), s * (1 - 0.25 * k + b), s * (1 + 0.05 * k)); if (k) g.rotation.y += BOW.v * dt * 0.6; }
  for (const o of ST) if (was !== o && o.sk.b > 0) { o.sk.b = Math.max(0, o.sk.b - dt * 2.5); if (!o.sk.gone) o.sk.h.g.rotation.z = 0.75 * o.sk.b; }
  if (FO.sawH.m) { if (FO.sawH.bent !== FO.sawH.m) { FO.sawH.bent = FO.sawH.m; limber(FO.sawH.m); } sway += ((BOW.on && BOW.o === FO.saw ? BOW.p : 0) - sway) * Math.min(1, dt * 8); lean.value = sway; }
  // the ice is wherever the look meets it
  const o = FO.ice; if (!(BOW.on && BOW.o === o)) { const cp = Math.cos(P.pitch), dy = Math.sin(P.pitch), t = dy < -0.12 ? (ICE.y - eye.y) / dy : 99, x = eye.x - Math.sin(P.yaw) * cp * t, z = eye.z - Math.cos(P.yaw) * cp * t; if (t < 3.4 && onIce(x, z)) o.pos.set(x, ICE.y, z); else o.pos.y = -999; }
  if (onIce(P.x, P.z)) { ICE.groan -= dt * (P.speed > 1 ? 2 : 0.6); if (ICE.groan < 0) { ICE.groan = 5 + 9 * Math.random(); const a = Math.random() * 6.3, r = 2 + 4 * Math.random(); iceEv(Math.random() < 0.55 ? 'groan' : 'pew', P.x + Math.cos(a) * r, P.z + Math.sin(a) * r, { vel: 0.35 + 0.4 * Math.random() }); if (P.speed > 4) crackAt(P.x, P.z, 0.7); } }
  dayT -= dt; if (dayT < 0) { dayT = 4; if (G.day !== FO.day) { FO.day = G.day; newDay(G.day); } }
}
// what was broken grows back: the patch in two days, the icicles and the ice by the next
function newDay(d) {
  for (const o of SQ) if (o.sq.st && d - o.sq.day >= 2) anew(o);
  for (const o of ST) { const k = o.sk; if (k.gone && d - (k.day || 0) >= 2) { k.gone = k.taken = k.b = 0; k.left = k.n > 1 ? 4 : 0; k.h.g.visible = true; k.h.g.scale.setScalar(k.h.s); k.h.g.rotation.z = 0; put(k.h, k.n > 1 ? 'stalk_bunch' : 'stalk_single'); } }
  for (const o of ICI) if (o.ic.gone && d > (o.ic.day || 0)) { o.ic.gone = 0; o.ic.h.g.visible = true; o.pos.y = o.ic.y; }
  ICE.n = 0; ICE.lines.geometry.setDrawRange(0, 0);
}
// what is underfoot here, where it is not what the land says
const footOf = (x, z) => onGravel(x, z) ? 'gravel' : null;
const foleyPlain = () => ({ sq: SQ.map(o => [+o.sq.w.toFixed(3), o.sq.pulp, o.sq.day]), st: ST.map(o => [o.sk.gone ? 1 : 0, o.sk.taken ? 1 : 0, o.sk.left || 0, o.sk.day || 0]), ic: ICI.map(o => [o.ic.gone, o.ic.day || 0]), tray: [FO.tray.tr.kind, FO.tray.tr.item, FO.tray.tr.n], day: FO.day });
function restoreFoley(s) {
  if (!s) return; FO.day = s.day || 0;
  (s.sq || []).forEach((a, i) => { const o = SQ[i]; if (!o) return; anew(o); wear(o, a[0], true); o.sq.pulp = a[1]; o.sq.day = a[2]; });
  (s.st || []).forEach((a, i) => { const o = ST[i]; if (!o) return; const k = o.sk; k.left = a[2]; k.day = a[3]; if (a[0]) { k.gone = 1; if (k.n === 1) put(k.h, 'stalk_snapped'); else k.h.g.scale.y = 0.55; } if (a[1]) { k.taken = 1; k.h.g.visible = false; } });
  (s.ic || []).forEach((a, i) => { const o = ICI[i]; if (o && a[0]) { o.ic.gone = 1; o.ic.day = a[1]; o.ic.h.g.visible = false; o.pos.y = -999; } });
  if (s.tray && s.tray[0]) { Object.assign(FO.tray.tr, { kind: s.tray[0], item: s.tray[1], n: s.tray[2] }); drawTray(); }
}
export { FO as FOLEY, ICE, SQ as SQUASH, ST as STALKS, ICI as ICICLES, PATCH, K as KETTLE, hit as foleyHit, updateFoley, footOf, crackAt, onIce, pour, foleyPlain, restoreFoley };
