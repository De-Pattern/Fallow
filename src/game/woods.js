// M12: a house in the middle of the woods, with no path to it. Splintered, leaning, a tree up through its roof, things hung in the trees
// round it that the wind plays. Inside it does not agree with its outside: one passage, far longer than the house, and someone at the end of it.
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { scene, MAT3, mesh, box, cyl, sph, still } from '../world/gfx.js';
import { zones, colliders, addObj, part } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { G, P, fwd, say, rel } from './state.js';
import { sd, blowDef, touch } from './hands.js';
import { HOOKS } from './input.js';
import { pbr } from '../world/assets.js';
import { worn, room } from '../world/worn.js';
import { wallpaper, WIDE } from '../world/paper.js';
import { Kit, PROF, leaves, papers, web, strip, dice } from '../world/trim.js';
import { humanModel, shadowMat, figures, longBone } from './creature.js';

const WX = -150, WZ = -40, WY = groundH(WX, WZ), V3 = THREE.Vector3, R = (() => { let s = 1313; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(), RR = (a, b) => a + (b - a) * R();
const AGE = { grime: 0.6, wear: 0.9, dust: 0.3, stain: 0.35, nrm: 0.9 }, plank = worn(pbr('weathered_planks', { color: 0x7a6a5a, wx: 1 }), AGE), plank2 = worn(pbr('weathered_planks', { color: 0xa39380, wx: 1, rot: 0.02 }), AGE), pin = worn(pbr('weathered_planks', { color: 0x8a7a68 }), Object.assign({}, AGE, { dust: 0.6 })), pin2 = worn(pbr('old_wood_floor', { color: 0x9a8a78 }), Object.assign({}, AGE, { dust: 0.9 })), black = new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.BackSide }), glassM = new THREE.MeshStandardMaterial({ color: 0x55665e, roughness: 0.1, transparent: true, opacity: 0.55 });
// ---------- outside
const out = new THREE.Group(); out.position.set(WX, WY, WZ); out.rotation.y = 0.3; scene.add(out); const HWX = 2.6, HWZ = 2.1, WH = 2.3;
mesh(box(HWX * 2 - 0.2, WH + 0.6, HWZ * 2 - 0.2), black, 0, WH / 2 + 0.2, 0, out, false);
// walls of upright planks: some gone, some sprung
for (const [ax, az, bx, bz] of [[-HWX, -HWZ, HWX, -HWZ], [HWX, -HWZ, HWX, HWZ], [HWX, HWZ, -HWX, HWZ], [-HWX, HWZ, -HWX, -HWZ]]) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.17); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, door = az === HWZ && bz === HWZ && Math.abs(x - 0.6) < 0.45; if (door || R() < 0.07) continue;
    const h = WH * RR(0.86, 1.04), p = mesh(box(0.155, h, 0.028), R() < 0.3 ? plank2 : plank, x, h / 2 + 0.1 - (R() < 0.12 ? 0.3 : 0), z, out); p.rotation.y = Math.atan2(-(bz - az), bx - ax); p.rotation.z = RR(-0.035, 0.035) + (R() < 0.08 ? RR(-0.25, 0.25) : 0); p.rotation.x = R() < 0.1 ? RR(-0.12, 0.12) : 0; } }
// the roof: two slopes that have sagged, one with a hole a tree has come through
for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const x = -HWX - 0.3 + (i + 0.5) * (HWX * 2 + 0.6) / 16, hole = s > 0 && Math.abs(x + 0.9) < 0.6; if (hole || R() < 0.08) continue; const sag = 0.22 * Math.sin((i + 0.5) / 16 * Math.PI), p = mesh(box((HWX * 2 + 0.6) / 16 - 0.01, 0.03, 2.6), plank, x, WH + 0.75 - sag, s * 1.05, out); p.rotation.x = s * 0.52 + RR(-0.05, 0.05); }
{ const tr = mesh(cyl(0.11, 0.2, 7.5, 8), MAT3.bark || MAT3.wood, -0.9, 3.7, 0.7, out); tr.rotation.z = 0.06; for (let i = 0; i < 7; i++) { const b = mesh(cyl(0.015, 0.05, RR(1, 2.3), 5), MAT3.bark || MAT3.wood, -0.9 + RR(-0.5, 0.5), RR(3.6, 7), 0.7 + RR(-0.5, 0.5), out); b.rotation.z = RR(-1.3, 1.3); b.rotation.x = RR(-1, 1); } }
const doorM = mesh(box(0.8, 1.95, 0.04), plank2, 0.6 + 0.3, 1.07, HWZ + 0.33, out); doorM.rotation.y = -1.05; mesh(box(1.6, 0.12, 0.9), plank, 0.6, 0.06, HWZ + 0.5, out);
{ const c = Math.cos(0.3), s = Math.sin(0.3), w = (lx, lz) => [WX + lx * c + lz * s, WZ - lx * s + lz * c]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, [x, z] = w(Math.cos(a) * HWX * 0.86, Math.sin(a) * HWZ * 0.86); colliders.push({ x, z, r: 0.75 }); } }
const doorPos = (() => { const c = Math.cos(0.3), s = Math.sin(0.3), lx = 0.6, lz = HWZ + 0.9; return new V3(WX + lx * c + lz * s, WY + 1.1, WZ - lx * s + lz * c); })();
const doorOut = addObj({ name: 'a door, off one hinge', mat: 'wood', size: 1.6, pos: doorPos.clone(), r: 0.9, verbs: 'sr', far: 3.2, world: 1, field: () => ['[E] go in', '[LMB] knock'] }); doorOut.id = 'wdoor';
// ---------- what hangs in the trees round it: bottles, bones, lids, and things tied out of sticks. The wind has them already.
const HUNG = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + RR(-0.2, 0.2), r = RR(5.5, 11), x = WX + Math.cos(a) * r, z = WZ + Math.sin(a) * r, y = groundH(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const lean = RR(-0.16, 0.16), H = RR(3, 3.8);
  const pole = mesh(cyl(0.025, 0.05, H, 5), MAT3.bark || MAT3.wood, 0, H / 2, 0, g); pole.rotation.z = lean; const arm = mesh(cyl(0.012, 0.02, 1.1, 4), MAT3.bark || MAT3.wood, 0.35 - Math.sin(lean) * H, H - 0.25, 0, g); arm.rotation.z = Math.PI / 2 - 0.2; const hx = 0.75 - Math.sin(lean) * H, hy = H - 0.42, L = RR(0.5, 1.2), kind = i % 4;
  mesh(cyl(0.003, 0.003, L, 3), plank, hx, hy - L / 2, 0, g, false); const sw = new THREE.Group(); sw.position.set(hx, hy - L, 0); g.add(sw); let o = null;
  if (kind === 0) { const m = mesh(cyl(0.035, 0.04, 0.2, 8), glassM, 0, -0.1, 0, sw, false); mesh(cyl(0.012, 0.014, 0.08, 6), glassM, 0, 0.03, 0, sw, false); o = { name: 'a bottle on a string', mat: 'glass', size: RR(0.3, 0.6), mesh: m, verbs: 'srw' }; }
  else if (kind === 1) { const b = new THREE.Group(); b.rotation.z = Math.PI / 2; b.position.y = -0.2; sw.add(b); longBone(b, RR(0.28, 0.4), 0.012); o = { name: 'a bone on a string', mat: 'bone', size: RR(0.6, 1), mesh: b.children[0], verbs: 'srw' }; }
  else if (kind === 2) { const m = mesh(cyl(0.07, 0.07, 0.006, 12), MAT3.steel, 0, -0.07, 0, sw, false); m.rotation.x = Math.PI / 2; o = { name: 'a tin lid on a string', mat: 'metal', size: RR(0.25, 0.45), mesh: m, verbs: 'sr' }; }
  else { // a thing tied out of sticks: three in a triangle, one down the middle, two across
    const st = (x1, y1, x2, y2) => { const l = Math.hypot(x2 - x1, y2 - y1), m = mesh(cyl(0.006, 0.006, l, 4), MAT3.bark || MAT3.wood, (x1 + x2) / 2, (y1 + y2) / 2, 0, sw, false); m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; return m; }; st(-0.16, -0.36, 0.16, -0.36); st(-0.16, -0.36, 0, -0.02); const m = st(0.16, -0.36, 0, -0.02); st(0, -0.02, 0, -0.5); st(-0.13, -0.2, 0.13, -0.22); o = { name: 'a thing tied out of sticks', mat: 'wood', size: 0.4, mesh: m, verbs: 'sr' }; }
  const ob = addObj(Object.assign({ r: 0.35, far: 3.4, pos: new V3(x + hx * 1, y + hy - L - 0.15, z), world: 1 }, o)); ob.id = 'whang' + i; ob.auto = kind !== 3; HUNG.push({ sw, g, o: ob, ph: R() * 6, k: RR(0.7, 1.3) }); still(g, [sw]); }
// ---------- inside: far below, so that none of it is the house you saw
const IY = WY - 45, IX = WX, IZ = WZ, inn = new THREE.Group(); inn.position.set(IX, IY, IZ); scene.add(inn); const CL = 26, CW = 0.85, IH = 2.35;
const H0 = { day: null };
// where you can stand, in metres from the door: the passage, a room off it, the room at the end
const RECTS = [[-CW, -CL, CW, 0.2], [CW - 0.1, -9.5, 5.2, -5.5], [-3.2, -CL - 5.6, 3.2, -CL + 0.1]];
// walls of single boards with the dark behind them, a papered room off the passage and a papered one at its end; day comes in only where a board overhead has let go
{ const K = new Kit(), Rn = dice(664), rq = (a, b) => a + (b - a) * Rn(), W = CW + 0.03, paper = wallpaper('grey', { y: IY, H: IH, seed: 0.31, peel: 0.95 }), paper2 = wallpaper('damask', { y: IY, H: IH, seed: 0.77, peel: 1.0 }), back = worn(new THREE.MeshStandardMaterial({ color: 0x8b8472, roughness: 1 }), { grime: 0.2, wear: 0, dust: 0, stain: 0.4, nrm: 0.2 }), tint = new THREE.MeshBasicMaterial({ color: 0x010101 });
  // n: the way the wall faces. Boards stand from floor to ceiling, a few short, a few sprung
  const wall = (x0, z0, x1, z1, n) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), a = ax ? Math.min(x0, x1) : Math.min(z0, z1), b = ax ? Math.max(x0, x1) : Math.max(z0, z1), at = ax ? z0 : x0; let u = a; while (u < b - 0.01) { const w = Math.min(b - u, rq(0.11, 0.21)), short = Rn() < 0.05 ? rq(0.1, 0.5) : 0, h = IH - short, o = at - n * 0.012 + n * rq(-0.005, 0.005), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(!ax && 0, 0, 0)); if (Rn() < 0.06) q.setFromEuler(ax ? new THREE.Euler(0, rq(-0.05, 0.05), rq(-0.012, 0.012)) : new THREE.Euler(rq(-0.012, 0.012), rq(-0.05, 0.05), 0)); K.box(Rn() < 0.3 ? 'b' : 'a', ax ? u + w / 2 : o, h / 2 + (Rn() < 0.5 ? short : 0), ax ? o : u + w / 2, ax ? w - 0.006 : 0.024, h, ax ? 0.024 : w - 0.006, q, 1.5, 'y'); u += w; } K.box('k', ax ? (a + b) / 2 : at - n * 0.05, IH / 2, ax ? at - n * 0.05 : (a + b) / 2, ax ? b - a : 0.01, IH, ax ? 0.01 : b - a); };
  wall(-W, 0.25, -W, -CL, 1); wall(W, 0.25, W, -5.5, -1); wall(W, -6.4, W, -8.6, -1); wall(W, -9.5, W, -CL, -1); wall(-W, 0.25, W, 0.25, -1);   // the passage, with a doorway at 5.5 to 6.4 and another at 8.6 to 9.5
  wall(-W, -CL, -3.25, -CL, -1); wall(W, -CL, 3.25, -CL, -1);
  const X1 = W + 0.02, holes = [[-6.4, -5.5, 0, IH], [-9.5, -8.6, 0, IH]]; K.wall('p', 'x', -5.5, -1, X1, 5.25, 0, IH, [], WIDE); K.wall('p', 'z', 5.25, -1, -9.5, -5.5, 0, IH, [], WIDE); K.wall('p', 'x', -9.5, 1, X1, 5.25, 0, IH, [], WIDE); K.wall('p', 'z', X1, 1, -9.5, -5.5, 0, IH, holes, WIDE);
  K.wall('q', 'z', -3.25, 1, -CL - 5.7, -CL, 0, IH, [], WIDE); K.wall('q', 'z', 3.25, -1, -CL - 5.7, -CL, 0, IH, [], WIDE); K.wall('q', 'x', -CL - 5.7, 1, -3.25, 3.25, 0, IH, [], WIDE);
  for (const [a, b, n] of [[[X1, -5.5], [5.25, -5.5], [0, -1]], [[5.25, -9.5], [5.25, -5.5], [-1, 0]], [[X1, -9.5], [5.25, -9.5], [0, 1]], [[-3.25, -CL - 5.7], [-3.25, -CL], [1, 0]], [[3.25, -CL - 5.7], [3.25, -CL], [-1, 0]], [[-3.25, -CL - 5.7], [3.25, -CL - 5.7], [0, 1]]]) { K.run('a', a, b, 0, n, PROF.skirting, 1.4); K.run('a', a, b, IH - 0.045, n, PROF.rail, 1.4); }
  for (const z of [-5.95, -9.05]) for (const s of [-1, 1]) K.box('b', W, 1.03, z + s * 0.45, 0.12, 2.06, 0.06, null, 1.4, 'y'); for (const z of [-5.95, -9.05]) K.box('b', W, 2.2, z, 0.12, 0.3, 0.96, null, 1.4, 'z');
  // floors and ceilings: boards across, and the slots where one is gone overhead
  const SL = [-2.6, -4.9, -11.3, -15.2, -18.7, -23.4], wins = SL.map((z, i) => [IX + (i % 2 ? 0.2 : -0.15), IY + IH + 0.03, IZ + z, 0, -1, 0, 0.42 + (i % 3) * 0.12, 0.035 + (i % 2) * 0.02]); wins.push([IX + 3.6, IY + IH + 0.03, IZ - 7.2, 0, -1, 0, 0.6, 0.05], [IX + 1.4, IY + IH + 0.03, IZ - CL - 3.4, 0, -1, 0, 0.7, 0.05], [IX - 1.7, IY + IH + 0.03, IZ - CL - 1.6, 0, -1, 0, 0.4, 0.04]);
  for (const [x0, z0, x1, z1] of [[-W, -CL, W, 0.25], [W, -9.5, 5.25, -5.5], [-3.25, -CL - 5.7, 3.25, -CL]]) { const xm = (x0 + x1) / 2, wd = x1 - x0; for (let z = z0; z < z1; z += 0.2) { K.box(Rn() < 0.35 ? 'g' : 'f', xm, rq(-0.004, 0.004), Math.min(z1, z + 0.2) - 0.1, wd, 0.03, 0.192, new THREE.Quaternion().setFromEuler(new THREE.Euler(rq(-0.012, 0.012), 0, rq(-0.004, 0.004))), 1.5, 'x');
      const zc = z + 0.1, slot = wins.some(w => Math.abs(w[2] - IZ - zc) < 0.1 && w[0] - IX > x0 && w[0] - IX < x1); if (!slot) K.box(Rn() < 0.3 ? 'b' : 'a', xm, IH + 0.02 + rq(0, 0.012) - 0.02 * Math.sin((z - z0) * 1.7), zc, wd + 0.1, 0.025, 0.194, new THREE.Quaternion().setFromEuler(new THREE.Euler(rq(-0.01, 0.01), 0, rq(-0.006, 0.006))), 1.5, 'x'); }
    for (let z = z0 + 0.7; z < z1; z += 1.6) K.box('b', xm, IH - 0.05, z, wd, 0.13, 0.09, null, 1.4, 'x'); }
  // the paper hangs off
  for (const [m, x, z, nx, nz, y] of [[0, 2.1, -5.505, 0, -1, 1.9], [0, 4.1, -5.505, 0, -1, 1.5], [0, 5.245, -6.9, -1, 0, 1.8], [0, 5.245, -8.3, -1, 0, 1.4], [0, 2.4, -9.495, 0, 1, 2.0], [1, -3.245, -CL - 2.1, 1, 0, 1.9], [1, 3.245, -CL - 3.2, -1, 0, 1.7], [1, -1.9, -CL - 5.695, 0, 1, 2.0], [1, 2.1, -CL - 5.695, 0, 1, 1.6], [1, 3.245, -CL - 1.1, -1, 0, 2.1]]) strip(K, 'st' + m, 'back', x, y, z, nx, nz, rq(0.12, 0.3), rq(0.4, 1.0), rq(0.5, 1.2), WIDE);
  const mats = { a: pin, b: plank2, f: pin2, g: pin, k: tint, p: paper, q: paper2, back, st0: wallpaper('grey', { y: IY, H: IH, seed: 0.31, peel: 0 }), st1: wallpaper('damask', { y: IY, H: IH, seed: 0.77, peel: 0 }) }; K.done(mats, inn, { noShadow: 1 });
  // the slots themselves, and a sky of no colour over them
  const day = new THREE.MeshBasicMaterial({ color: 0x9aa09c, side: THREE.DoubleSide }); for (const w of wins) mesh(new THREE.PlaneGeometry(w[6] * 2, w[7] * 2).rotateX(Math.PI / 2), day, w[0] - IX, IH + 0.05, w[2] - IZ, inn, false); H0.day = day;
  room({ name: 'woods', box: [IX - 3.25, IZ - CL - 5.7, IX + 5.25, IZ + 0.25], y: IY, h: IH, wins, amb: 0.42, gain: 95 });
  // what has come in, and what somebody has kept: leaves along the walls, sheets of paper pinned in a row down the passage with nothing on them that can be read, a line of nails with one coat, webs
  const lv = []; for (let i = 0; i < 90; i++) { const z = -Rn() * CL; lv.push([(Rn() < 0.5 ? -1 : 1) * (CW - Rn() * Rn() * 0.5), 0.02, z]); } leaves(lv, inn); const pp = []; for (let i = 0; i < 22; i++) pp.push([rq(-2.8, 2.8), 0.02, -CL - rq(0.4, 5.2), 0.9]); papers(pp, inn);
  const pn = papers(Array.from({ length: 34 }, (_, i) => [0, 0, 0, 1 + i * 0]), inn), o = new THREE.Object3D(); for (let i = 0; i < 34; i++) { o.position.set(-CW + 0.012, 1.45 + rq(-0.14, 0.14), -10.6 - i * 0.44); o.rotation.set(0, 0, 0); o.rotateX(rq(-0.12, 0.12)); o.rotateZ(-Math.PI / 2); o.scale.setScalar(rq(0.55, 0.95)); o.updateMatrix(); pn.setMatrixAt(i, o.matrix); } pn.computeBoundingSphere();
  { const g = new THREE.PlaneGeometry(0.5, 1.15, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.25, y = 0.5 - p.getY(i) / 1.15, w = 0.28 + 0.75 * Math.min(1, y * 2.2) - 0.18 * y; p.setX(i, x * 0.25 * w); p.setZ(i, 0.07 * (1 - x * x) * (0.4 + y) + 0.022 * Math.sin(x * 9 + y * 2) * y); } g.computeVertexNormals(); const c = mesh(g, worn(new THREE.MeshStandardMaterial({ color: 0x23211c, roughness: 1, side: THREE.DoubleSide }), { grime: 0.2, dust: 0.5, wear: 0 }), CW - 0.03, 1.2, -13.1, inn, false); c.rotation.y = -Math.PI / 2; for (let i = 0; i < 7; i++) mesh(cyl(0.004, 0.004, 0.07, 5), MAT3.steel, CW - 0.03, 1.78, -12.2 - i * 0.3, inn, false).rotation.z = 1.4; }
  for (const [x, z, sx, sz, q] of [[-CW, 0.2, 1, -1, 0.5], [CW, -12, -1, -1, 0.5], [-CW, -17, 1, 1, 0.6], [5.24, -9.48, -1, 1, 0.8], [5.24, -5.52, -1, -1, 0.5], [-3.24, -CL - 5.68, 1, 1, 0.9], [3.24, -CL - 0.05, -1, -1, 0.7]]) web(x, IH - 0.03, z, sx, sz, q, inn);
  mesh(box(12, 0.1, 40), black, 0, -0.1, -15, inn, false); }
const doorIn = addObj({ name: 'the door you came in by', mat: 'wood', size: 1.6, pos: new V3(IX, IY + 1.1, IZ + 0.15), r: 0.8, verbs: 'sr', far: 3, world: 1, field: () => ['[E] go out'] }); doorIn.id = 'wdoorin'; mesh(box(0.8, 1.95, 0.04), plank2, 0, 1.0, 0.2, inn);
// the side room: a table laid for one, a chair pulled out, jars on a shelf
{ mesh(box(1.1, 0.04, 0.7), plank2, 3.2, 0.74, -7.6, inn); for (const [x, z] of [[2.72, -7.9], [3.68, -7.9], [2.72, -7.3], [3.68, -7.3]]) mesh(box(0.05, 0.74, 0.05), plank, x, 0.37, z, inn); mesh(box(0.42, 0.04, 0.42), plank, 3.1, 0.45, -6.7, inn).rotation.y = 0.5; mesh(box(0.42, 0.5, 0.04), plank, 3.0, 0.7, -6.52, inn).rotation.y = 0.5;
  const pl = mesh(cyl(0.11, 0.09, 0.015, 14), new THREE.MeshStandardMaterial({ color: 0xb9b4a6, roughness: 0.4 }), 3.2, 0.77, -7.6, inn); addObj({ name: 'a plate, set', mat: 'tile', size: 0.3, mesh: pl, r: 0.25, verbs: 'sr', world: 1, take: part('plate', 'tile', 0.3, 'bar') }).id = 'wplate';
  mesh(box(1.6, 0.03, 0.2), plank, 4.2, 1.3, -9.3, inn); for (let i = 0; i < 5; i++) { const s = 0.35 + i * 0.12, m = mesh(cyl(0.03 + i * 0.006, 0.035 + i * 0.006, 0.12 + i * 0.03, 8), glassM, 3.6 + i * 0.3, 1.38 + i * 0.015, -9.3, inn, false); addObj({ name: 'a jar', mat: 'glass', size: s, mesh: m, r: 0.2, verbs: 'srw', world: 1, take: part('jar', 'glass', s, 'body', { vessel: 1 }) }).id = 'wjar' + i; } }
// the end room: the iron harp out of a piano, stood against the wall, some of its wires still on it
const WIRES = []; { mesh(box(1.5, 1.3, 0.05), MAT3.steel, 0, 0.95, -CL - 5.5, inn).rotation.x = -0.12; for (let i = 0; i < 9; i++) { const L = 1.15 - i * 0.09, m = mesh(cyl(0.0022, 0.0022, L, 4), new THREE.MeshStandardMaterial({ color: 0x9a8f78, roughness: 0.35, metalness: 0.8 }), -0.6 + i * 0.15, 0.35 + L / 2, -CL - 5.42, inn, false); m.rotation.x = -0.12;
    const o = addObj({ name: 'a wire of the harp', mat: 'cable', size: 0.5 + L, mesh: m, r: 0.12, verbs: 'psb', far: 2.4, world: 1, d: { ring: 0.9 } }); o.id = 'wwire' + i; WIRES.push(o); } }
// someone at the end of the passage
const fig = new THREE.Group(), figIn = new THREE.Group(); figIn.rotation.y = -Math.PI / 2; fig.add(figIn); const FJ = humanModel(figIn, shadowMat(), { tall: 1.14, lean: 0.03, arm: 0.04, head: [0.3, 0] }); figures.push(FJ); fig.position.set(0, 0, -CL + 1.2); inn.add(fig); fig.traverse(o => { o.castShadow = false; });
zones.push({ x0: IX - 3.6, z0: IZ - CL - 6, x1: IX + 5.6, z1: IZ + 0.6, indoor: 1, need: 'inWoods', y: IY + 0.03, ground: 'wood', size: 0.5, damp: 0.42, wet: 0.42, h: IH, name: 'the house in the woods' });
still(out); still(inn, [fig], [figIn]);
const H = { told: 0, inT: 0, far: 0, behind: 0, knock: 30, knocks: 0, lx: 0, lz: -0.5, sent: 0, seen: 0 };
function goIn() { G.inWoods = true; P.x = IX; P.z = IZ - 0.6; P.y = -1e4; P.vy = 0; P.yaw = 0; H.lx = 0; H.lz = -0.6; H.inT = 0; H.behind = 0; fig.position.set(0, 0, -CL + 1.2); fig.rotation.y = 0; fig.visible = true; say(H.told ? 'In.' : 'It is one passage, and it goes on. The house was not this long.', 6); H.told = 1; }
function goOut() { G.inWoods = false; P.x = doorPos.x + 0.4; P.z = doorPos.z + 0.6; P.y = -50; say('Outside it is the same small house.', 5); }
HOOKS.key.push(e => { if (e.code !== 'KeyE' || !G.target) return false; if (G.target === doorOut) { goIn(); return true; } if (G.target === doorIn) { goOut(); return true; } return false; });
const inside = (x, z) => RECTS.some(r => x > r[0] + 0.28 && x < r[2] - 0.28 && z > r[1] + 0.28 && z < r[3] - 0.28);
function updateWoods(dt, t) {
  // the wind has the hung things from the start
  if (!H.sent && A.ready && G.started) { H.sent = 1; for (const h of HUNG) if (h.o.auto && h.o.d) { const d = sd(h.o); post({ type: 'sus', key: h.o.id, d, kind: 4, amt: 1 }); post({ type: 'sus', key: h.o.id + '~', d: Object.assign({}, h.o.verbs.includes('w') ? blowDef(h.o) : d), kind: 5, amt: 1 }); touch(h.o.id, h.o); touch(h.o.id + '~', h.o); } }
  const dO = Math.hypot(P.x - WX, P.z - WZ), see = dO < 160 && !G.inWoods; if (see !== H.see) { H.see = see; out.visible = see; for (const h of HUNG) h.g.visible = see; } if (dO < 60 && !G.inWoods) { const w = G.windNow === undefined ? 0.4 : G.windNow; for (const h of HUNG) { h.sw.rotation.z = Math.sin(t * 1.1 * h.k + h.ph) * 0.16 * (0.4 + w); h.sw.rotation.x = Math.sin(t * 0.83 * h.k + h.ph * 2) * 0.12 * (0.4 + w); } if (!H.seen && dO < 16) { H.seen = 1; say('A house. Nothing leads to it. There are things in the trees.', 6); } }
  inn.visible = !!G.inWoods; if (!G.inWoods) { if (G.dark && G.dark.woods) { G.dark.woods = 0; G.dark.fog = 1; G.dark.tint.setRGB(1, 1, 1); } return; }
  let x = P.x - IX, z = P.z - IZ; if (!inside(x, z)) { if (inside(x, H.lz)) z = H.lz; else if (inside(H.lx, z)) x = H.lx; else { x = H.lx; z = H.lz; } P.x = IX + x; P.z = IZ + z; } H.lx = x; H.lz = z; H.far = Math.max(H.far, -z);
  G.dark = G.dark || { fog: 1, tint: new THREE.Color(1, 1, 1) }; G.dark.woods = 1; G.dark.fog = 2.3; G.dark.tint.setRGB(0.1, 0.092, 0.08); if (H0.day) H0.day.color.setRGB(0.62, 0.66, 0.64).multiplyScalar(Math.max(0.05, 1 - (G.night || 0)));
  // whoever it is: at the far end while you come on, gone when you are near, and then at the door behind you once you have looked away
  const df = Math.hypot(x - fig.position.x, z - fig.position.z), facing = (fig.position.x - x) * fwd.x + (fig.position.z - z) * fwd.z > 0; if (!H.behind && df < 8) { fig.visible = false; H.behind = 1; H.wait = 1.5; }
  else if (H.behind === 1 && !fig.visible) { H.wait -= dt; if (H.wait < 0 && fwd.z < -0.3 && -z > 9) { fig.position.set(0, 0, -0.9); fig.rotation.y = Math.PI; fig.visible = true; H.behind = 2; } }
  else if (H.behind === 2 && fig.visible && df < 7 && facing) { fig.visible = false; H.behind = 3; say('There was someone between you and the door.', 5); }
  // knocking, in the wall, three and then nothing
  H.knock -= dt; if (H.knock < 0) { H.knock = rr(26, 55); H.knocks++; const kx = IX + (Math.random() < 0.5 ? -1.4 : 1.4), kz = IZ - clamp(-z + rr(-5, 5), 1, CL), r = rel(new V3(kx, IY + 1.3, kz)); for (let i = 0; i < 3; i++) setTimeout(() => post({ type: 'strike', key: 'wknock', d: Object.assign({ mat: 'wood', size: 1.6, ring: 0.3 }, r), vel: 0.5, hard: 0.6 }), i * 330); }
  void doorM; void sph; }
const woodsPlain = () => ({ inside: !!G.inWoods, told: H.told, seen: H.seen, behind: H.behind }), restoreWoods = s => { if (!s) return; H.told = s.told; H.seen = s.seen; if (s.inside) goIn(); };

export { H as WOODS, WX, WZ, HUNG, WIRES, fig as woodsFig, goIn, goOut, updateWoods, woodsPlain, restoreWoods };
