// The fourth list (M26 to M29). Trees are things: every trunk, stump and fallen log near the walker can be struck, scraped, leant on, and each is itself
// (its pitch from its girth; living wood low and short, dead wood brighter and longer, a hollow one a drum, a rotten one dull; all of them duller when wet).
// Glass: a table of it in the house (three stemmed glasses whose rims sing, two bulbs, a jar, a cloche), a cracked pane in the greenhouse that buzzes, shards
// on its floor that crunch underfoot; the small things break, rarely, when struck hard with something hard. The bare hand has shapes (1 again and again):
// the hand as it was, a fingertip, a knuckle, the palm, a fingernail; each strikes its own way and holds on its own way (scrape, scrape, lean, rub, scratch),
// and leaves or a branch in the hand brush. And the edge: how often a struck thing does something a little wrong, by the hour, the fog, the growth and the day.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { groundH, SITES } from '../world/land.js';
import '../world/sites.js';
import '../world/places.js';
import { scene, MAT3, SM, mesh, box, cyl, sph } from '../world/gfx.js';
import { flora } from '../world/flora.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { brokenPane, splinter, glassSkin } from '../world/oldglass.js';
import { objs, addObj, removeObj, colliders } from '../world/things.js';
import { post, A } from '../core/audio.js';
import { G, P, eye, say, hasStick } from './state.js';
import { wx } from './weather.js';

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, V3 = THREE.Vector3;
const F4 = { trunks: 0, near: 0, shape: 0, breaks: 0, crunch: 0, unp: 0, kinds: {}, glass: [] }, SHAPES = ['hand', 'fingertip', 'knuckle', 'palm', 'fingernail'], HELD = ['scrape', 'scrape', 'lean on it', 'rub', 'scratch'];
G.shape = 0;

// ---- wood that was drawn as one wood: what is sawn is a plank, what fell is dead wood
for (const o of objs) { if (!o.d || o.d.mat !== 'wood' || o.inst) continue; const n = o.name || ''; if (/plank|board|pallet|door|shelf|pew|crate|table|chair|wardrobe|floor|oar|boat|wagon/.test(n)) o.d.mat = 'plank'; else if (/log|stump|branch|post|stick|root|driftwood/.test(n)) o.d.mat = 'deadwood'; }

// ---- trees. There are hundreds; only those within reach are things, made as the walker comes near and let go as he leaves.
const CELL = 8, grid = new Map(), cellOf = (x, z) => Math.floor(x / CELL) + ':' + Math.floor(z / CELL), LIVE = new Map();
function trunkObj(T, i) { const h1 = hash(T.x, T.z), h2 = hash(T.z + 3.1, T.x - 1.7); let name, mat, size, ring = 1, x = {};
  if (T.kind === 't') { const dead = T.k === 3 || T.k === 4, hollow = h1 < 0.1, girth = T.r / 0.3; if (hollow) { name = 'a hollow trunk'; mat = 'hollow'; size = girth * 1.15; x = { body: 'airc', bsize: girth * 1.6, bmix: 0.3 }; } else if (dead) { name = 'a dead spruce'; mat = 'deadwood'; size = girth * 1.5; } else { name = T.k < 3 ? 'a spruce' : 'a bare tree'; mat = 'livewood'; size = girth; ring = 0.8 + 0.5 * h2; } }
  else if (T.kind === 's') { const rot = h1 < 0.45; name = rot ? 'a rotten stump' : 'a stump'; mat = rot ? 'rotwood' : 'deadwood'; size = T.r / 0.3 * (rot ? 1 : 1.3); ring = 0.7; }
  else { const hollow = h1 < 0.3; name = hollow ? 'a hollow log' : 'a fallen trunk'; mat = hollow ? 'hollow' : 'deadwood'; size = T.r / 0.22 * 1.2; if (hollow) x = { body: 'airc', bsize: size * 1.8, bmix: 0.38 }; else ring = 1.2; }
  const o = { id: 'tr' + i, name, mat, size, r: Math.max(0.4, T.r + 0.25), far: 2.2 + T.r, verbs: 'sr', trunk: T, pos: new V3(T.x, groundH(T.x, T.z) + 1, T.z), d: Object.assign({ mat, size, ring, sid: 1 + ((h1 * 1e6) | 0) + ((h2 * 997) | 0) * 1000 }, x) }; F4.kinds[mat] = (F4.kinds[mat] || 0) + 1; return o; }
function build() { let i = 0; for (const T of flora.trunks || []) { T.i = i++; const k = cellOf(T.x, T.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(T); } F4.trunks = i; }
build();
let scanT = 0;
function trees(dt) { scanT -= dt; if (scanT <= 0) { scanT = 0.25; const cx = Math.floor(P.x / CELL), cz = Math.floor(P.z / CELL), want = new Set(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const T of grid.get((cx + a) + ':' + (cz + b)) || []) { if (Math.hypot(T.x - P.x, T.z - P.z) < 4.5 + T.r) want.add(T); }
    for (const T of want) if (!LIVE.has(T)) { const o = trunkObj(T, T.i); LIVE.set(T, o); objs.push(o); } for (const [T, o] of LIVE) if (!want.has(T) && Math.hypot(T.x - P.x, T.z - P.z) > 6.5 + T.r) { LIVE.delete(T); const j = objs.indexOf(o); if (j >= 0) objs.splice(j, 1); } F4.near = LIVE.size; }
  // a trunk is struck where the look meets it: its thing rides at the height of the eye, between knee and reach; a log or a stump lies where it lies
  for (const [T, o] of LIVE) { const g = groundH(T.x, T.z); o.pos.y = T.kind === 't' ? clamp(eye.y + Math.sin(P.pitch) * Math.hypot(T.x - eye.x, T.z - eye.z), g + 0.35, g + 2.1) : g + (T.kind === 's' ? 0.3 : T.r); } }

// ---- glass, and a few more pieces of wood
const glassM = SM({ color: 0xb4c9c2, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, envMapIntensity: 1.7 }), FRAG = [];
function stem(x, y, z, s) { const pts = [[0.03, 0], [0.004, 0.004], [0.004, 0.07], [0.012, 0.078], [0.036, 0.1], [0.042, 0.135], [0.038, 0.17]].map(p => new THREE.Vector2(p[0] * s, p[1] * s)), m = mesh(new THREE.LatheGeometry(pts, 14), glassM, x, y, z, scene, false); return m; }
function bulb(x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = 1.45; scene.add(g); mesh(sph(0.03, 10, 8), glassM, 0, 0.03, 0, g, false); mesh(cyl(0.013, 0.013, 0.028, 8), MAT3.steel || MAT3.dark, 0, -0.008, 0, g, false); return g; }
(function glassTable() { const [cx, cz] = SITES.manor, y0 = (SITES.manor[3] !== undefined ? SITES.manor[3] : groundH(cx, cz)) + 0.18, tx = cx + 1.0, tz = cz - 2.2, top = y0 + 0.72; mesh(box(0.42, 0.035, 0.95), MAT3.wood, tx, top - 0.018, tz); for (const [a, b] of [[-0.17, -0.42], [0.17, -0.42], [-0.17, 0.42], [0.17, 0.42]]) mesh(box(0.04, 0.7, 0.04), MAT3.wood, tx + a, y0 + 0.35, tz + b); colliders.push({ x0: tx - 0.3, z0: tz - 0.55, x1: tx + 0.3, z1: tz + 0.55 });
  [0.9, 1.15, 1.45].forEach((s, i) => { const m = stem(tx - 0.05 + i * 0.03, top, tz - 0.34 + i * 0.16, s); FRAG.push(addObj({ name: 'a stemmed glass', mat: 'glass', size: 0.85 + 0.25 * i, mesh: m, verbs: 'srq', r: 0.16, frag: 1, pos: new V3(m.position.x, top + 0.13 * s, m.position.z), d: { ring: 1.7 } })); });
  [0, 1].forEach(i => { const g = bulb(tx + 0.1, top + 0.03, tz + 0.16 + i * 0.1); FRAG.push(addObj({ name: 'a dead bulb', mat: 'glass', size: 0.34 + i * 0.05, mesh: g, verbs: 's', r: 0.14, frag: 1, pos: new V3(tx + 0.1, top + 0.03, tz + 0.16 + i * 0.1), d: { ring: 0.35, buzz: 0.25 }, take: null })); });
  const jar = mesh(cyl(0.05, 0.05, 0.13, 12, 1, true), glassM, tx - 0.06, top + 0.065, tz + 0.36, scene, false); addObj({ name: 'jar', mat: 'glass', size: 0.48, mesh: jar, verbs: 'srw', r: 0.18, vessel: 1, d: { ring: 0.7 } });
  const cl = mesh(sph(0.11, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), glassM, tx + 0.02, top, tz - 0.02, scene, false); cl.scale.y = 1.5; addObj({ name: 'glass cloche', mat: 'glass', size: 0.55, mesh: cl, verbs: 'srq', r: 0.22, pos: new V3(tx + 0.02, top + 0.1, tz - 0.02), d: { ring: 1.5, tune: 0.8 } }); F4.table = [tx, top, tz]; })();
const SHARDS = [];
(function greenGlass() { const [cx, cz] = SITES.green, y = SITES.green[3] !== undefined ? SITES.green[3] : groundH(cx, cz), W = 3.2, L = 7; const pane = mesh(box(0.012, 0.9, 0.6), glassM, cx + 0.9, y + 0.5, cz - L + 0.22, scene, false); pane.rotation.set(0, Math.PI / 2, 0); pane.rotateZ(-0.2);
  pane.material = new THREE.MeshBasicMaterial({ visible: false }); pane.add(brokenPane(0.6, 0.9, 41));   // the plain sheet is only what a hand finds; what is seen is the broken one
  addObj({ name: 'a cracked pane', mat: 'glass', size: 1.1, mesh: pane, verbs: 'srq', r: 0.5, d: { ring: 0.6, buzz: 0.9 } }); F4.pane = [cx + 0.9, y + 0.5, cz - L + 0.22]; F4.strip = [cx - W + 0.75, cz + L - 1.5];
  // what fell out of the roof lies along both sides
  const bits = []; let n = 0; for (const s of [-1, 1]) { SHARDS.push({ x0: cx + (s < 0 ? -W + 0.2 : W - 1.3), x1: cx + (s < 0 ? -W + 1.3 : W - 0.2), z0: cz - L + 0.5, z1: cz + L - 0.5, y }); for (let i = 0; i < 70; i++) { const x = cx + s * (W - 0.25 - hash(i, s) * 1.0), z = cz - L + 0.6 + hash(s, i * 1.3) * (L * 2 - 1.2), g = splinter(0.02 + 0.07 * hash(i * 3, s), i * 7 + s + 2); g.rotateX((hash(i, 21) - 0.5) * 0.16); g.rotateY(hash(i, 7 + s) * 6.3); g.translate(x, y + 0.084, z); bits.push(g); n++; } }
  const m = new THREE.Mesh(mergeGeometries(bits), glassSkin()); m.receiveShadow = true; scene.add(m); F4.shards = n; })();
(function moreWood() { const put = (name, mat, size, geo, x, z, up, ry, rz, extra) => { const y = groundH(x, z), m = mesh(geo, MAT3.wood, x, y + up, z); m.rotation.set(0, ry || 0, rz || 0); return addObj(Object.assign({ name, mat: 'wood', size, mesh: m, verbs: 'sr', r: Math.max(0.35, size * 0.4), d: { mat, size } }, extra || {})); };
  // a run of old fence posts by the path east of camp, no two the same height
  for (let i = 0; i < 6; i++) { const h = 0.9 + 0.5 * hash(i, 4), x = 19 + i * 1.7, z = -13 - i * 0.5; put('fence post', i === 3 ? 'rotwood' : 'deadwood', 0.5 + h * 0.5, cyl(0.055, 0.07, h, 7), x, z, h / 2 - 0.08, 0, (hash(i, 9) - 0.5) * 0.2); colliders.push({ x, z, r: 0.12 }); }
  const lg = put('hollow log', 'hollow', 1.6, cyl(0.2, 0.23, 1.7, 12, 1, true), 9.5, 12.5, 0.2, 0.6, Math.PI / 2, { r: 0.7 }); lg.d.body = 'airc'; lg.d.bsize = 2.6; lg.d.bmix = 0.4; lg.mesh.material = MAT3.wood; colliders.push({ x: 9.5, z: 12.5, r: 0.35 });
  put('fallen branch', 'deadwood', 0.8, cyl(0.025, 0.045, 1.5, 6), 6.5, 14.2, 0.05, 1.9, Math.PI / 2 - 0.05, { r: 0.6 }); put('resin stump', 'livewood', 1.2, cyl(0.2, 0.26, 0.45, 12), 12.6, 10.4, 0.2, 0, 0, { r: 0.5 }); colliders.push({ x: 12.6, z: 10.4, r: 0.27 }); })();

// ---- the hand's shapes, and what holding on does with each
function cycleShape() { if (G.tool !== 0) { G.tool = 0; return; } G.shape = F4.shape = (G.shape + 1) % SHAPES.length; say(['The hand, as it comes.', 'A fingertip: light and short.  Held: scrape.', 'A knuckle: a knock.  Held: lean on it.', 'The palm: wide, and it damps.  Held: rub.', 'A fingernail: a click.  Held: scratch.'][G.shape], 4); }
const brushy = () => G.hand && /leaf|leaves|branch|fern|reed|twig|feather|grass/.test((G.hand.name || '') + ' ' + (G.hand.mat || ''));
function heldKind() { if (G.tool !== 0) return 1; if (brushy()) return 15; return [1, 1, 16, 14, 13][G.shape | 0] || 1; }
const heldName = () => G.tool === 1 && G.heldHand && G.heldHand() ? (G.heldHand() > 7 && G.heldHand() < 11 ? 'drag its side along' : 'drag it along') : G.tool !== 0 ? 'scrape' : brushy() ? 'brush' : HELD[G.shape | 0], toolName = () => G.tool === 0 && G.shape ? 'hands: ' + SHAPES[G.shape] : '';
// what the hand's speed and way along the thing are, for the ridges it meets
function heldD(d) { d.sp = clamp((G.mouseSp || 0) * 0.0013, 0.012, 1.6); d.dir = (G.mdx || 0) < 0 ? -1 : 1; if (G.tool === 1 && G.heldHand) d.hand = G.heldHand(); return d; }

// ---- breaking. A small glass thing struck hard with something hard goes, one time in six.
function struck(o, vel, hard) { if (!o || !o.frag || o.broken || !(hard > 0.8) || !(vel > 0.7) || Math.random() > 1 / 6) return false; o.broken = 1; F4.breaks++; post({ type: 'smash', p: [o.pos.x, o.pos.y, o.pos.z], n: 70, span: 1.2, size: clamp(o.d.size * 0.5, 0.2, 0.6), vel: 0.8 }); removeObj(o); SHARDS.push({ x0: o.pos.x - 0.7, x1: o.pos.x + 0.7, z0: o.pos.z - 0.7, z1: o.pos.z + 0.7, y: o.pos.y - 1 }); say('It goes. There is nothing to put back.', 4); return true; }

// ---- the edge, and shards underfoot
let unT = 0, lx = 0, lz = 0, walked = 0;
function updateFourth(dt) { if (!G.started) return; trees(dt);
  unT -= dt; if (unT <= 0 && A.ready) { unT = 2; const day = G.day || 1, g = SITES.growth, near = clamp(1 - Math.hypot(P.x - g[0], P.z - g[1]) / 60, 0, 1), night = clamp(Math.abs((G.tod || 0.5) - 0.5) * 4 - 0.9, 0, 1), p = +((1 / 22) * (0.6 + 0.8 * hash(day, 5.5)) * (1 + 0.9 * night + 0.6 * clamp(wx.fog || 0, 0, 1) + 1.2 * near)).toFixed(4); if (p !== F4.unp && !F4.unFix) { F4.unp = p; post({ type: 'uncanny', p, seed: (day * 7919 + 13) | 0 }); } }
  const d = Math.hypot(P.x - lx, P.z - lz); lx = P.x; lz = P.z; if (d < 1) walked += d; if (walked > 0.8) { walked = 0; for (const s of SHARDS) if (P.x > s.x0 && P.x < s.x1 && P.z > s.z0 && P.z < s.z1 && Math.abs(P.y - s.y) < 1.2) { F4.crunch++; if (A.ready) post({ type: 'smash', quiet: 1, p: [P.x, s.y + 0.05, P.z], n: 5 + ((Math.random() * 5) | 0), span: 0.09, size: 0.2, vel: 0.3 * clamp(P.speed / 3, 0.4, 1), spread: 0.25 }); break; } } }
const fourthPlain = () => ({ shape: G.shape }), restoreFourth = s => { if (s && s.shape >= 0) G.shape = F4.shape = s.shape | 0; };
void hasStick;

export { F4, SHAPES, cycleShape, heldKind, heldName, heldD, toolName, struck, updateFourth, fourthPlain, restoreFourth, LIVE as TRUNKS };
