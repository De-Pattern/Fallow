// What can be sounded in the Burrow: the roots that cross the ways (slack and dull by the door, tight and singing at the heart), the pipes that run with them, and the wall itself, which answers
// for what is behind it wherever the hand falls.
import * as THREE from 'three';
import { objs, addObj } from '../world/things.js';
import { G, P } from '../game/state.js';
import { A, post } from '../core/audio.js';
import { pbr } from '../world/assets.js';
import { WAYS, HEART, floorY, field, depth, stone, nearest, dice, n3, clamp, mix, ss } from './plan.js';
import { cast } from './rock.js';
import { Bundle, smooth, V3 } from './strand.js';
import { GRIP, darkOf } from './skin.js';

const S = { list: [], strs: [], pipes: [], walls: null, at: null, pl: [], n: 0, hits: 0, last: 0, heard: [], drip: 3 }, _a = new V3(), _b = new V3(), _d = new V3();
const SINEW = 170;   // what the engine makes of a sinew of size 1 with nothing else said
const keep = o => { S.list.push(o); return o; };
// a string is drawn aside by the blow and rings down in the picture as it does in the ear
function pluck(id, amp, hold) { const q = S.pl.length < 6 ? (S.pl.push({}), S.pl[S.pl.length - 1]) : S.pl.reduce((a, b) => a.a < b.a ? a : b); q.id = id; q.a = amp; q.k = hold; q.ph = 0; q.w = Math.atan2(P.z - S.oz - 0, P.x - S.ox); }
function noise(v, k) { S.hits += v * k; S.last = performance.now(); if (S.onNoise) S.onNoise(v, k); }
const loud = () => { const b = G.beater ? G.beater() : null; return !b ? 0.3 : b.hard > 0.75 ? 1 : 0.55; };

function strings(at, strs) { for (const s of strs) { const L = s.line, m = L[L.length >> 1], q = s.q, heart = !!s.heart, pos = new V3(m.x + at.x, m.y + at.y, m.z + at.z);
    const o = keep(addObj({ own: 'bur-s' + s.k, name: heart ? 'a cord, drawn tight' : q < 0.3 ? 'a slack root' : q < 0.62 ? 'a root, stretched across' : 'a root, drawn tight', mat: 'sinew', size: mix(1, 2.4, ss(0.7, 1, q)), pos, r: 0.24, far: 2.9, verbs: 'sr', pri: 0.25, d: { tune: s.hz / SINEW * mix(1, 2.4, ss(0.7, 1, q)), ring: mix(0.32, 2.5, ss(0.05, 0.95, q)) } }));
    // slack: it hardly rings, bends down in pitch as it settles, and slaps. Tight: it holds its note
    if (o.d.m) Object.assign(o.d.m, { form: 'string', held: mix(0.35, 0.95, q), glide: mix(0.3, 0.015, ss(0, 0.6, q)), loose: mix(0.34, 0.02, ss(0, 0.45, q)), bright: mix(0.55, 0.95, q), bloom: mix(0.05, 0.22, q), split: mix(0.012, 0.0022, q), crack: 0, cav: heart ? 0.25 : 0.1 });
    o.str = s; o.hit = v => { pluck(s.id, (0.014 + 0.05 * (1 - q)) * (0.5 + v), mix(5.5, 1.5, q)); noise(v, 0.35 * loud()); if (heart && S.onCord) S.onCord(s, v); }; S.strs.push(o); } }

// ---------- pipes: iron, let into the rock by somebody, and since then held by what grew. In runs with collars, a cut end now and then, each a note of the same scale
const PW = ['ij', 'jk', 'de', 'eg', 'gh', 'op', 'pq', 'jm', 'ou', 'xy', 'ef', 'uH', 'hnh', 'kl'];
function pipes(parent, at) { const R = dice(515), iron = darkOf(pbr('rusty_metal_02', { rep: 1 }), 1), b = new Bundle(), N = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22]; let k = 0;
  for (const w of WAYS) { if (!PW.includes(w.a + w.b)) continue; const side = R() < 0.5 ? 0 : Math.PI, runs = w.L > 9 ? 2 : 1; for (let r = 0; r < runs; r++) { const u0 = (r + 0.16 + 0.1 * R()) / runs, len = Math.min(3.4, w.L * 0.36), hi = 0.95 + 0.6 * R(), rows = 1 + (R() < 0.6 ? 1 : 0) + (R() < 0.3 ? 1 : 0);
      for (let j = 0; j < rows; j++) { const pts = [], n = 9, L0 = len * (1 - 0.22 * j); for (let e = 0; e <= n; e += n) { const f = clamp(u0 + (e / n * L0 - L0 / 2 + 0.2) / w.L, 0.03, 0.97) * (w.pts.length - 1), i = Math.min(w.pts.length - 2, Math.floor(f)), t = f - i, A = w.pts[i], B = w.pts[i + 1], x = mix(A[0], B[0], t), z = mix(A[1], B[1], t), l = Math.hypot(B[0] - A[0], B[1] - A[1]), s = side ? -1 : 1, d = [-(B[1] - A[1]) / l * s, 0, (B[0] - A[0]) / l * s], y = floorY(x, z) + hi - j * 0.13, h = cast([x, y, z], d, 5); if (h) pts.push(new V3(h.p[0] - d[0] * 0.075, y, h.p[2] - d[2] * 0.075)); }
        if (pts.length < 2) continue; const a = pts[0], c = pts[1], D = c.clone().sub(a), L = D.length(); if (L < 0.8) continue; // where the wall swells out over it the pipe goes into the wall; where it would hang in his way it is left out
        const rad = 0.021 + 0.013 * R(), ln = []; const m = Math.max(6, Math.round(L / 0.12)); for (let e = 0; e <= m; e++) ln.push(a.clone().addScaledVector(D, e / m)); b.add(ln, () => rad, { ring: 14, id: 7000 + k, deep: 0, rough: 0.012 });
        for (const e of [0.02, 0.36, 0.7, 0.985]) { const p = a.clone().addScaledVector(D, e), q = p.clone().addScaledVector(D, 0.07 / L), o1 = p.clone().addScaledVector(D, 0.001), o2 = q.clone().addScaledVector(D, -0.001); b.add([p, o1, o2, q], u => u < 0.1 || u > 0.9 ? rad : rad * 1.34, { ring: 12, id: 7000 + k, deep: 0, rough: 0.02 }); }
        const mid = a.clone().addScaledVector(D, 0.5), o = keep(addObj({ own: 'bur-p' + k, name: rad > 0.029 ? 'a fat pipe in the wall' : 'a pipe in the wall', mat: 'pipe', size: 1, pos: mid.clone().add(_a.set(at.x, at.y, at.z)), r: 0.26, far: 2.8, verbs: 'sr', pri: 0.1, d: { tune: 62 * Math.pow(2, N[(k * 3 + j) % N.length] / 12) / 520 * (rad > 0.029 ? 0.66 : 1.2), ring: 1.15 } })); if (o.d.m) Object.assign(o.d.m, { form: 'main', held: 0.3, loose: k % 3 === 0 ? 0.26 : 0.05, cav: 0.14, patch: 0.75 + 0.25 * ((k * 0.618) % 1), wall: rad > 0.029 ? 0.24 : 0.42, asp: 0.3 + 0.5 * ((k * 0.37) % 1), crust: [['rust', 0.35 + 0.4 * ((k * 0.73) % 1)]] }); o.run = [a, c]; o.hit = v => noise(v, 0.8 * loud()); S.pipes.push(o); k++; } } }
  if (!b.i.length) return; // iron wants its pictures laid along it, by metres
  const uv = new Float32Array(b.c * 2); for (let i = 0; i < b.c; i++) { uv[i * 2] = b.r[i * 4 + 1] * 0.5; uv[i * 2 + 1] = b.r[i * 4] * 1.4 + b.r[i * 4 + 3] * 0.37; } const n = b.c; const m = b.mesh(iron, 'burrow-pipe'); m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); void n; parent.add(m); return m; }

// ---------- the wall. What it is, where the hand is: a block of stone, dead earth, earth with another way behind it, or a skin of roots over all of it
const KIND = { rock: { name: 'the wall, cut in stone', mat: 'slate', size: 1.7, d: { ring: 2.5 }, m: { form: 'bar', cav: 0.35, crack: 0, loose: 0, held: 0.2 } }, dirt: { name: 'the wall, packed earth', mat: 'earth', size: 1.1, d: { ring: 0.5 }, m: { cav: 0, loose: 0 } }, thin: { name: 'the wall, with something behind it', mat: 'skin', size: 1.5, d: { ring: 1.5, tune: 0.62 }, m: { form: 'box', cav: 0.95, loose: 0.1, bright: 0.5 } }, grown: { name: 'the wall, grown over', mat: 'flesh', size: 0.8, d: { ring: 2.2 }, m: { form: 'membrane', cav: 0.45, glide: 0.2 } } };
function walls(at) { S.walls = {}; for (const k in KIND) { const K = KIND[k], o = keep(addObj({ own: 'bur-w-' + k, name: K.name, mat: K.mat, size: K.size, pos: new V3(at.x, -9999, at.z), r: 0.3, far: 2.5, verbs: 'sr', pri: -0.45, d: Object.assign({ tune: 1 }, K.d) })); if (o.d.m) Object.assign(o.d.m, K.m); o.wall = k; o.hit = v => { noise(v, (k === 'rock' ? 0.8 : 0.5) * loud()); if (S.onWall) S.onWall(o, v, S.wn); }; S.walls[k] = o; } }
const behind = (p, n) => { for (let d = 0.5; d < 1.9; d += 0.12) { const x = p[0] - n[0] * d, y = p[1] - n[1] * d, z = p[2] - n[2] * d; if (field(x, y - floorY(x, z), z) > 0.1) return d; } return 0; };
// the wall comes to where he looks: called each frame before the thing under the hand is chosen
function look(eye, dir) { if (!G.burrow || !S.walls) return; const o = [eye.x - S.ox, eye.y - S.oy, eye.z - S.oz], h = cast(o, [dir.x, dir.y, dir.z], 2.7); for (const k in S.walls) S.walls[k].pos.y = -9999; if (h) { const st = stone(h.p[0], h.p[2]), q = depth(h.p[0], h.p[2]), th = Math.abs(h.n[1]) < 0.7 ? behind(h.p, h.n) : 0, k = th ? 'thin' : q > 0.72 && n3(h.p[0] * 1.3, h.p[1] * 1.3, h.p[2] * 1.3) > 0.72 - 0.35 * q ? 'grown' : st > 0.5 ? 'rock' : 'dirt', w = S.walls[k]; w.pos.set(h.p[0] + S.ox, h.p[1] + S.oy, h.p[2] + S.oz); S.wn = h.n; S.what = k; w.wn = h.n;
    // each place on it is itself: which stone, how near the next way, how far in
    const g = n3(Math.floor(h.p[0] * 1.5) + 3, Math.floor(h.p[1] * 1.9) + 5, Math.floor(h.p[2] * 1.5) + 7); w.d.tune = k === 'thin' ? mix(0.95, 0.42, th / 1.9) : k === 'grown' ? mix(0.8, 1.7, q) * (0.85 + 0.3 * g) : k === 'rock' ? Math.pow(2, (g - 0.5) * 1.3 + 0.5 * q) : 0.8 + 0.45 * g; }
  // a long thing is touched where he looks at it, not at its middle
  for (const L of [S.strs, S.pipes]) for (const s of L) { const dx = s.pos.x - eye.x, dz = s.pos.z - eye.z; if (dx * dx + dz * dz > 16) continue; const a = s.str ? s.str.line : s.run; let bt = 9, bx = null; for (let i = 0; i < a.length - 1; i += s.str ? 3 : 1) { const j = Math.min(a.length - 1, i + (s.str ? 3 : 1)); _a.set(a[i].x + S.ox - eye.x, a[i].y + S.oy - eye.y, a[i].z + S.oz - eye.z); _b.subVectors(a[j], a[i]); for (let e = 0; e <= 1.001; e += s.str ? 0.5 : 0.125) { _d.copy(_a).addScaledVector(_b, e); const l = _d.length(), g = 1 - _d.dot(dir) / l; if (g < bt) { if (!s.str) s.along = (i + e) / Math.max(1, a.length - 1); bt = g; bx = bx || new V3(); bx.copy(_d); } } } if (bx) s.pos.set(eye.x + bx.x, eye.y + bx.y, eye.z + bx.z); } }
function start(parent, at, strs) { S.ox = at.x; S.oy = at.y; S.oz = at.z; strings(at, strs); S.mesh = pipes(parent, at); walls(at); }
function stop() { for (const o of S.list) { const i = objs.indexOf(o); if (i >= 0) objs.splice(i, 1); } S.list = []; S.strs = []; S.pipes = []; S.walls = null; S.pl = []; }
function frame(dt) { for (let i = 0; i < 6; i++) { const u = GRIP.plk.value[i], q = S.pl[i]; if (!q || q.a < 2e-4) { u.x = -1; u.y = 0; continue; } q.a *= Math.exp(-dt * q.k); q.ph += dt * 47; u.set(q.id, q.a, q.ph, q.w); }
  // water: single drops, near him, off the roof. More of it in the stone
  if (A.ready && (S.drip -= dt) < 0) { S.drip = 0.7 + 3.4 * Math.random() * Math.random() * 2; const a = Math.random() * 6.283, r = 1.5 + 7 * Math.random(), x = P.x - S.ox + Math.cos(a) * r, z = P.z - S.oz + Math.sin(a) * r, q = nearest(x, z); if (q && q.d < q.w && z < -2) post({ type: 'bubble', f: 420 + 900 * Math.random(), a: 0.035 + 0.05 * Math.random(), p: [x + S.ox, floorY(x, z) + S.oy, z + S.oz], rf: 3 }); } }
export { S as PLAY, start, stop, look, frame, HEART };
