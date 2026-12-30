// The way from the Pale to the Numb. A large piece of old ice left of the way in; on its far side, once it has been seen on the television (unplug.js), a mouth cut out of the ice, icicles hanging from its lip, and a
// passage that goes dark. Where it cannot be told any longer whether one is still walking, one is in the other place: there a mouth like it, under a bank of snow. Going in there leads back here.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { G, P } from '../game/state.js';
import { A, post } from '../core/audio.js';
import { pu } from '../game/postfx.js';
import { clamp, lerp, sstep } from '../core/util.js';
import { groundH } from '../world/land.js';
import { colliders } from '../world/things.js';
import { part, warmed } from '../island/index.js';
import { NP } from './place.js';
import { sq } from './plancore.js';
import { NORTH as N } from '../world/land.js';
import { iceMat } from './glacier.js';
import { skin, icicles, clearIce, n3, cup, smin, smax } from '../world/icebody.js';
import { NB, NUMB, MOUTH, BLOCK, numbH } from '../numb/index.js';
// open: has it been seen; T.yaw turns the mouth, which looks along -z as it is made, to the side nobody comes past
const BERG = [-36, 160], YAW = Math.PI / 2, LOW = Q.name === 'low', CELL = LOW ? 0.22 : Q.name === 'medium' ? 0.15 : 0.115, MO = { open: 0, made: 0, st: 0, t: 0, trips: 0, shut: null, wide: null, at: null }, V3 = THREE.Vector3;
const at = (x, z) => { const q = sq(x, z); return [N.x + q[0], N.z + q[1]]; };
const dice = s => { let q = (s * 7919 + 13) >>> 0; return () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; };

// ---------- the ice
function lobe(c, r, h, s, front) { const R = dice(s), L = [], n = 7, t = R() * 6; for (let i = 0; i < n; i++) { const a = t + (i + 0.5 * R()) / n * 6.283, u = 0.05 + 0.5 * R(), w = Math.sqrt(1 - u * u); if (front && Math.sin(a) < -0.45) continue; L.push([Math.cos(a) * w, u, Math.sin(a) * w, r * (0.84 + 0.3 * R())]); } if (front) L.push([0.10, -0.09, -0.99, r * 0.98], [-0.62, 0.05, -0.78, r * 1.02], [0.70, 0.10, -0.70, r * 1.04]); const k = 0.25 + 0.15 * R(), b = R() * 6; L.push([Math.cos(b) * k, Math.sqrt(1 - k * k), Math.sin(b) * k, h * 0.95], [-Math.cos(b) * 0.6, 0.8, -Math.sin(b) * 0.6, h * 0.93]);
  return (x, y, z) => { let d = -99; for (const p of L) d = smax(d, (x - c[0]) * p[0] + y * p[1] + (z - c[1]) * p[2] - p[3], 0.09); return d; }; }
const path = z => 0.30 * Math.sin(z * 0.75 + 1.1) + 0.55 * sstep(-1, 4, z) * sstep(-1, 4, z) * 2;
// the hollow: wider than a man with his arms out at the lip and torn there, then narrower, bending away
function bore(x, y, z) { const e = clamp((z + 5.4) / 8, 0, 1), w = lerp(1.62, 0.98, Math.sqrt(e)), h = lerp(3.05, 2.2, e), q = x - path(z), a = q / w, b = Math.max(0, y - 0.2) / (h - 0.2), d = (Math.pow(Math.pow(Math.abs(a), 2.3) + Math.pow(b, 2.3), 1 / 2.3) - 1) * w * 0.8, lip = 1 - sstep(-4.6, -2.2, z); return Math.max(d + 2.2 * Math.max(0, y - h + 0.05) + 0.34 * (n3(x * 1.1, y * 0.8, z * 1.1 + 9) - 0.5) - 0.15 * (0.55 - cup(x * 1.7, y * 1.7, z * 1.4)) + lip * 0.55 * (Math.abs(n3(x * 2.3 + 4, y * 1.1, z * 0.7) - 0.5) * 2 - 0.35), z - 4.4); }
const rough = (x, y, z, k) => k * (0.75 * (n3(x * 0.33, y * 0.27, z * 0.33) - 0.5) + 0.34 * (0.4 - Math.abs(n3(x * 0.8 + 7, y * 0.55, z * 0.8) - 0.5) * 2) + 0.10 * (n3(x * 2.6, y * 2.1, z * 2.6) - 0.5));
// a broad old piece, higher at the back and leaning, with two shoulders and broken heads; its faces meet in edges
const L0 = lobe([0.3, 1.2], 5.3, 7.6, 33, 1), L1 = lobe([-4.6, 2.4], 3.4, 5.2, 46), L2 = lobe([4.9, 1.9], 3.3, 4.4, 52), L3 = lobe([2.2, 5.2], 3.4, 9.6, 71), L4 = lobe([-1.6, 4.6], 2.7, 10.8, 83), L5 = lobe([-7.0, 4.4], 2.2, 3.1, 97), L6 = lobe([7.0, 4.2], 2.4, 5.9, 105);
const cleft = (x, y, z) => 0.55 * sstep(1.5, 6, y) * Math.pow(1 - Math.abs(n3(x * 0.42 + 3, y * 0.10, z * 0.42 + 8) - 0.5) * 2, 5);
const berg = (x, y, z) => { const lean = y * 0.09, X = x - lean, k = 0.16; return smin(smin(smin(L0(X, y, z), L1(X, y, z), k), smin(L2(X, y, z), L3(X, y, z), k), k), smin(smin(L4(X, y, z), L5(X, y, z), k), L6(X, y, z), k), k) + rough(x, y, z, 1.35) + cleft(x, y, z); };
// over there: slabs of the same ice, broken and leaning on one another where the wood ends, the snow blown up against them (that is the ground itself: numb/plan.js)
const S0 = lobe([0.2, 1.4], 4.2, 5.6, 133, 1), S1 = lobe([-3.9, 0.6], 2.3, 4.6, 146), S2 = lobe([3.8, 0.9], 2.5, 3.9, 158), S3 = lobe([1.2, 3.6], 3.0, 6.6, 171), S4 = lobe([-2.4, 3.6], 2.4, 5.6, 183);
const slabs = (x, y, z) => { const X = x + y * 0.12, k = 0.12; return smin(smin(S0(X, y, z), S1(x - y * 0.18, y, z), k), smin(S2(X, y, z), smin(S3(x, y, z), S4(X, y, z), k), k), k) + rough(x, y, z, 1.1) + cleft(x, y + 1, z) * 0.8; };
const bank = slabs;
const cutBy = f => (x, y, z) => smax(f(x, y, z), -bore(x, y, z), 0.09);
function tint(numb, opened) { return (p, n, open) => { const [x, y, z] = p, hf = clamp(y / 9, 0, 1), inside = opened ? sstep(0.9, 0.2, bore(x, y, z)) * sstep(-4.9, -3.6, z) : 0, up = (numb ? 0.02 : 0.62) + 0.4 * hf; let c = [lerp(0.13, 0.40, up), lerp(0.28, 0.56, up), lerp(0.37, 0.63, up)]; const band = n3(x * 0.3, y * 1.9 + n3(x * 0.5, y * 0.5, z * 0.5) * 2, z * 0.3); c = c.map((t, j) => lerp(t, [0.16, 0.31, 0.40][j], 0.42 * sstep(0.50, 0.72, band))); c = c.map((t, j) => lerp(t, [0.10, 0.27, 0.36][j], inside * 0.8)); const sn = sstep(0.42, 0.72, n[1] + 0.35 * (n3(x * 1.8, y * 1.8, z * 1.8) - 0.5)) * (1 - 0.92 * inside); c = c.map((t, j) => lerp(t, (numb ? [0.44, 0.49, 0.50] : [0.80, 0.86, 0.885])[j], numb ? Math.max(sn, (1 - inside) * Math.max(0.95 * sstep(0.20, 0.42, n[1] + 0.3 * (n3(x * 2, y * 2, z * 2) - 0.5)))) : sn)); const dark = 1 - inside * 0.985 * sstep(-4.2, 0.4, z), ao = 0.28 + 0.72 * open; return c.map(t => t * dark * ao * (numb ? 0.92 : 1)); }; }
// from the roof of the hollow, thickest at the lip: the roof is felt for from below
function teeth(f, s) { const R = dice(s), L = []; const n = LOW ? 90 : 300; for (let i = 0; i < n; i++) { const z = -5.6 + 4.4 * Math.pow(R(), 1.7), x = path(z) + (R() * 2 - 1) * 1.75; let y = 0.9, ok = 0; if (f(x, y, z) < 0) continue; for (; y < 5.5; y += 0.05) if (f(x, y, z) < 0) { ok = 1; break; } if (!ok || y < 1.35) continue; const lip = 1 - sstep(-4.8, -2.4, z), edge = Math.abs(x - path(z)) / 1.7, room = y - lerp(1.95, 0.35, sstep(0.45, 0.8, edge)); let len = (0.12 + 1.15 * Math.pow(R(), 2.0)) * (0.35 + 0.85 * lip); if (room < 0.08) len = Math.min(len, 0.10 + 0.1 * R()); else len = Math.min(len, room); L.push([x, y, z, len, R(), 0.7 + 0.8 * R(), 1 - 0.9 * sstep(-4.2, -0.6, z)]); for (let j = 0; j < 3; j++) if (R() < 0.45) L.push([x + 0.10 * (R() - 0.5), y, z + 0.12 * (R() - 0.5), len * (0.15 + 0.6 * R()), R(), 0.8 + 0.4 * R(), 1 - 0.9 * sstep(-4.2, -0.6, z)]); }
  // and off the ledges outside
  for (let i = 0; i < n * 0.5; i++) { const x = (R() - 0.5) * 9, z = -5.8 + 2 * R(); let y = 3.1, ok = 0; if (f(x, y, z) < 0) continue; for (; y < 8.5; y += 0.07) if (f(x, y, z) < 0) { ok = 1; break; } if (ok) L.push([x, y, z, 0.08 + 0.5 * R() * R(), R(), 0.8 + 0.5 * R()]); } // each has its root in the ice: as deep as there is ice above it on every side; where there is none to hang from, there is none
  const O = []; for (const q of L) { let bed = 0; const w = 0.05; for (let e = 0.03; e <= 0.3; e += 0.03) { if ([[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]].every(([a, b]) => f(q[0] + a, q[1] + e, q[2] + b) < -0.012)) bed = e; else break; } if (bed > 0.13) { q[6] = q[6] === undefined ? 1 : q[6]; q[7] = bed; O.push(q); } } return O; }
// over there the snow on it is the snow of that place, and dull
const dull = m => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', 'diffuseColor.rgb*=mix(.62,.34,iSn); roughnessFactor=mix(roughnessFactor,.97,iSn);\n#include <normal_fragment_maps>'); }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + '-dull'; m.envMapIntensity *= 0.6; return m; };
// far in no light comes back at all, neither from the ice nor from the haze before it: how dark a place was painted says how far in it lies
const swallow = m => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'float iIn=smoothstep(.0015,.030,vColor.g); outgoingLight*=iIn;\n#include <opaque_fragment>').replace('#include <fog_fragment>', 'vec3 iPf=gl_FragColor.rgb;\n#include <fog_fragment>\n gl_FragColor.rgb=mix(iPf,gl_FragColor.rgb,iIn);'); }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + '-swallow'; return m; };
async function body(f, numb, opened, rest, box) { const g = new THREE.Group(), geo = await skin(f, box, CELL * (numb ? 1.05 : 1), rest, tint(numb, opened)), felt = geo.userData.felt; delete geo.userData.felt; const m = new THREE.Mesh(geo, swallow(numb ? dull(iceMat(true)) : iceMat(true))); m.castShadow = m.receiveShadow = true; m.farKeep = 1; m.name = 'a large piece of old ice'; g.add(m); if (opened) { const q = new THREE.Mesh(icicles(teeth(felt, numb ? 5 : 3), LOW ? 7 : 14), clearIce()); q.castShadow = true; q.farKeep = 1; q.name = 'icicles'; g.add(q); await rest(); } return g; }

// the snow that is blown in goes dark with the walls: a shade laid on it, following it, thicker the farther in
let SHADE = null; function shade(b, high, up = 0.1) { SHADE = SHADE || new THREE.MeshBasicMaterial({ color: 0x010203, transparent: true, vertexColors: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); const nx = 14, nz = 40, p = [], c = [], ix = []; for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) { const z = lerp(-5.2, 4.6, k / nz), x = path(z) + (i / nx * 2 - 1) * 2.3, [X, Z] = b.out(x, z), q = i / nx * 2 - 1; p.push(x, high(X, Z) - b.o[1] + up * sstep(-5.2, -3.6, z) + 0.42 * sstep(-3.9, -1.2, z), z); c.push(1, 1, 1, sstep(-4.6 + 0.5 * q * q, -0.4, z) * 0.985); if (k < nz && i < nx) { const a = k * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, SHADE); m.renderOrder = 2; m.farKeep = 1; m.name = 'the dark in the ice'; return m; }

// ---------- where it is: from the thing's own room into the world and back
const place = (o, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { o, yaw, out: (x, z) => [o[0] + x * c + z * s, o[2] - x * s + z * c], in: (X, Z) => { const a = X - o[0], b = Z - o[2]; return [a * c - b * s, a * s + b * c]; } }; };
const HERE = (() => { const [x, z] = at(...BERG); return place([x, groundH(x, z) - 0.12, z], YAW); })(), THERE = place([NUMB.x + MOUTH[0], 0, NUMB.z + MOUTH[1] + 4.6], 0);
const ring = (f, add) => { for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; let r = 12; for (; r > 1; r -= 0.1) if (f(Math.cos(a) * r, 1.1, Math.sin(a) * r) < 0) break; const x = Math.cos(a) * (r - 0.35), z = Math.sin(a) * (r - 0.35); add(x, z, 0.42, Math.abs(x - path(z)) < 1.75 && z < -2); } };
const walls = add => { for (let z = -5.2; z < 3.8; z += 0.4) for (const s of [-1, 1]) { let w = 0.6; for (; w < 2.6; w += 0.05) if (bore(path(z) + s * w, 1.0, z) > 0) break; add(path(z) + s * (w + 0.28), z, 0.34); } add(path(4), 4.2, 0.9); };
const DOOR = []; let shutNow = () => {};
part({ name: 'north-mouth', stand: 1, at: [N.x, N.z], r: N.r + 20, near: () => !!(NP.play && NP.play.made) && P.z < -150 && P.z > -700 && Math.abs(P.x) < 110,
  async build(g, rest0) { const rest = rest0 || (() => new Promise(r => setTimeout(r, 0))); MO.made = 0; const q = new THREE.Group(); q.position.set(...HERE.o); q.rotation.y = YAW; g.add(q); MO.at = q; const box = [-9.8, -0.7, -7, 10.4, 12.2, 9.4]; if (MO.open) { MO.wide = await body(cutBy(berg), 0, 1, rest, box); MO.wide.add(shade(HERE, groundH)); q.add(MO.wide); } else { MO.shut = await body(berg, 0, 0, rest, box); q.add(MO.shut); }
    q.updateMatrixWorld(true); const put = (x, z, r, d) => { const [X, Z] = HERE.out(x, z), c = { x: X, z: Z, r }; if (d) { c.r0 = r; if (MO.open) c.r = 0; DOOR.push(c); } colliders.push(c); }; DOOR.length = 0; ring(berg, put); walls((x, z, r) => put(x, z, r)); MO.made = 1; } });
// the other shape of it is worked out while the film runs (or as soon as somebody asks), and they change places at once
let making = null; const both = () => making || (MO.wide ? Promise.resolve() : (making = body(cutBy(berg), 0, 1, () => new Promise(r => setTimeout(r, 0)), [-9.8, -0.7, -7, 10.4, 12.2, 9.4]).then(b => { b.add(shade(HERE, groundH)); b.visible = false; MO.wide = b; MO.at.add(b); making = null; })));
function show(open) { if (MO.wide) MO.wide.visible = !!open; if (MO.shut) MO.shut.visible = !open || !MO.wide; }
function opened() { MO.open = 1; for (const c of DOOR) c.r = 0; if (!MO.at) return; both().then(() => { show(1); if (MO.shut) { MO.at.remove(MO.shut); MO.shut.traverse(o => { if (o.geometry) o.geometry.dispose(); }); MO.shut = null; } }); }
shutNow = () => { MO.open = 0; for (const c of DOOR) c.r = c.r0; show(0); };
NB.near = () => MO.open && G.north && Math.hypot(P.x - HERE.o[0], P.z - HERE.o[2]) < 60;
{ const solid = (x, z, r, d) => { if (!d) BLOCK.push({ x: MOUTH[0] + x, z: MOUTH[1] + 4.6 + z, r }); }; ring(bank, solid); walls((x, z, r) => solid(x, z, r)); }
NB.hooks.push({ async make(g, rest) { const y = numbH(NUMB.x + MOUTH[0], NUMB.z + MOUTH[1]); THERE.o[1] = y - 0.18; const q = await body(cutBy(bank), 1, 1, rest, [-12, -1.2, -7, 12, 8, 11]); q.add(shade(THERE, numbH, 0.16)); q.position.set(...THERE.o); q.updateMatrixWorld(true); g.add(q); await warmed(q); } });

// ---------- going through: the dark closes over a few steps, and opens again over a few
const deep = p => { const b = NB.in ? THERE : HERE, [x, z] = b.in(p.x, p.z); return z > -6 && z < 6 && Math.abs(x - path(z)) < 2.2 ? z : -9; };
function cross() { const from = NB.in ? THERE : HERE, to = NB.in ? HERE : THERE, z = 0.5, [X, Z] = to.out(path(z), z); void from; P.x = X; P.z = Z; P.y = groundH(X, Z); P.vy = 0; const a = to.yaw; P.yaw = a; P.pitch *= 0.4; MO.trips++; MO.st = 2; MO.t = 0; }
function frame(dt) { if (!G.started || !MO.open) return; if (MO.st === 0) { const z = deep(P); MO.z = z; const k = sstep(-1.4, 1.35, z); if (z > -5.5 && !G.rapt && (NB.made || NB.in)) { pu.veil.value = k; MO.dim = 1; } else if (MO.dim) { MO.dim = 0; pu.veil.value = 0; } if (z > 1.45 && !G.rapt) { if (NB.in || NB.made) cross(); } }
  else { MO.t += dt; pu.veil.value = MO.t < 0.45 ? 1 : 1 - sstep(0.45, 3.2, MO.t); if (MO.t > 3.2) { const z = deep(P); if (z < 0.2) { MO.st = 0; } else pu.veil.value = 0; if (MO.t > 3.2 && z < 1.2) MO.st = 0; } } }
{ const was = G.airHook; G.airHook = (dt, w) => { if (was) was(dt, w); frame(dt); }; }
void V3; void A; void post;
const mouthPlain = () => ({ open: MO.open }), restoreMouth = s => { if (s && s.open) opened(); else if (MO.open) shutNow(); };
export { MO as MOUTHS, HERE, THERE, both, show, opened, path, mouthPlain, restoreMouth };
