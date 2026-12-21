// The office: three storeys a little off the main street. Long corridors under a low tiled ceiling, pale bluish tube light with one tube failing on the second floor, 1990s carpet,
// rows of doors, open rooms of desks, cellular offices, a stair at each end, a lift that comes empty. Everything in it sounds, and the machines move when used: a dot-matrix printer,
// a laser printer, a fax, desk phones, a photocopier, typewriters, a shredder, a water cooler, clocks, an adding machine, an intercom, a rolodex, a vending machine, drawers, blinds, chairs.
// One computer on the third floor is still on, and shows a slow walk down this corridor drawn as a computer of 1994 would have drawn it.
// No light is added to the scene: the tubes' light is worked out once for every point of every surface (baked into the shapes), and only the failing tube's share of it, and the
// daylight's, change as the game goes. Everything that does not move is one shape per floor and material; what moves is moved inside those shapes, so the building costs few draw calls.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { renderer } from '../world/gfx.js';
import { MODELS, CLIPS, askModel } from '../world/assets.js';
import { addObj, zones, walls, objs } from '../world/things.js';
import { groundH } from '../world/land.js';
import { G, P, say } from '../game/state.js';
import { post, A } from '../core/audio.js';
import { light, wx } from '../game/weather.js';
import { part, model, node, rest, emit, keep } from './index.js';
import * as L from './layout.js';

L.TAKEN.add('office');
const B = L.OFFICE, V3 = THREE.Vector3, M4 = THREE.Matrix4, low = Q.name === 'low', FH = 3.6, PI = Math.PI;
// ---------- the plan, in the building's own metres: x along it (-15 to 15), z across (-8 the front with the way in, 8 the back), y up from the ground floor
// The corridor is 1.84 m wide between its walls (their faces at 0.918, their backs at 1.062); thirteen openings a side, the middle one wider; the stair halls are past x = 12.2
const CW = 0.918, CO = 1.062, CEC = 2.5, CER = 2.82, SOF = 3.45, WIN = 7.835, HX = 12.2, FLX = [12.9, 14.3], FZ = [0.605, -5.8], VZ = [-5.83, 0.62], SILL = 1.12;
const ED = [-12.2, -11.926, -10.974, -10.025, -9.076, -8.124, -7.175, -6.225, -5.274, -4.325, -3.375, -2.424, -1.475, -0.949];
const opening = i => i === 0 ? [-0.949, 0.949] : i < 0 ? [ED[1 + 2 * (i + 6)], ED[2 + 2 * (i + 6)]] : opening(-i).map(v => -v).reverse();
// what fills each opening from x = -12 to 12, the front side (z < 0) and then the back: i a panel of wall, d a door shut, D a door open, o open, W double doors, L the lift
const FILL = [['iDidiioidiiDi', 'iDidiiLiiDidi'], ['DididiWiiDidi', 'iDidiiLiiDiDi'], ['DiDidiWiidiDi', 'iDidiiLiidiDi']];
// rooms: the corridor, the lift and its shaft, then the rooms each side, then the two stair halls. The first that holds a point is the one it is in
function roomsOf(s) { const r = [['corr', -HX, -CW, HX, CW], ['lift', -1.05, 1.12, 1.05, 3.3], ['shaft', -2.9, CO, 2.9, 3.42]], add = (k, x0, x1, sd) => r.push([k, x0, sd < 0 ? -WIN : CO, x1, sd < 0 ? -CO : WIN]);
  if (s === 0) { add('open', -HX, -2.9, -1); add('lobby', -2.9, 2.9, -1); add('cell', 2.9, 6.7, -1); add('cell', 6.7, HX, -1); } else { add('cell', -HX, -8.6, -1); add('cell', -8.6, -4.8, -1); add('cell', -4.8, -1.21, -1); add('open', -1.21, HX, -1); }
  add('open', -HX, 2.9, 1); add('cell', 2.9, 6.7, 1); add('cell', 6.7, HX, 1); r.push(['hall', -15, -8, -HX, 8], ['hall', HX, -8, 15, 8]);
  return r.map((q, i) => ({ id: s * 100 + i, s, kind: q[0], x0: q[1], z0: q[2], x1: q[3], z1: q[4], lit: 0 })); }
const ROOMS = [0, 1, 2].map(roomsOf), roomAt = (s, x, z) => ROOMS[s].find(r => x >= r.x0 - 0.01 && x <= r.x1 + 0.01 && z >= r.z0 - 0.01 && z <= r.z1 + 0.01) || ROOMS[s][0];
const fillAt = (s, sd, i) => FILL[s][sd < 0 ? 0 : 1][i + 6];
const NAMES = { corr: 'the office corridor', lift: 'the lift', shaft: 'the lift', open: 'the open office', cell: 'an office', lobby: 'the office lobby', hall: 'the office stairs' };
// how each kind of room answers a clap: the corridor is narrow and dead (carpet under, soft tiles over), the stairs are bare concrete
const AIR = { corr: [0.42, 0.62, 0.3, 2.5], lift: [0.1, 0.35, 0.25, 2.3], shaft: [0.1, 0.35, 0.25, 2.3], open: [0.55, 0.6, 0.32, 2.8], cell: [0.3, 0.6, 0.26, 2.8], lobby: [0.5, 0.5, 0.36, 2.8], hall: [0.72, 0.18, 0.55, 3.4], out: [0.3, 0.55, 0.2, 4] };

// ---------- the building's own frame and the world's
const OF = { y0: 0, band: 0, room: null, inside: false, flicker: 1, ready: false, made: 0, last: null, vis: '', t: 0 }, ca = Math.cos(B.face), sa = Math.sin(B.face);
const toW = (x, z) => [B.at[0] + x * ca + z * sa, B.at[1] - x * sa + z * ca], toL = (x, z) => { const dx = x - B.at[0], dz = z - B.at[1]; return [dx * ca - dz * sa, dx * sa + dz * ca]; };
const rectW = (x0, z0, x1, z1) => { const a = toW(x0, z0), b = toW(x1, z1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
const wpos = (x, y, z) => { const [a, b] = toW(x, z); return new V3(a, OF.y0 + y, b); };

// ---------- pictures drawn in code
function cv(w, h, draw, srgb) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 2 : 4; if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace; return t; }
const dots = (g, w, h, n, cols, s0, s1, a0, a1, R) => { for (let i = 0; i < n; i++) { g.globalAlpha = a0 + (a1 - a0) * R(); g.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + (s1 - s0) * R(); g.fillRect(R() * w, R() * h, s, s * (0.5 + R())); } g.globalAlpha = 1; };
// the carpet: a cut pile of blue-grey with flecks of teal and magenta and a small repeating figure, one metre to a picture
const carpetT = () => cv(512, 512, (g, w, h) => { const R = L.rng(77); g.fillStyle = '#3b4553'; g.fillRect(0, 0, w, h); dots(g, w, h, 26000, ['#2f3846', '#46505f', '#353f4c', '#4c5666', '#28303b'], 1, 2.2, 0.4, 0.9, R);
  for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const ox = x + ((y / 32) % 2) * 16; g.fillStyle = 'rgba(30,38,50,.55)'; g.fillRect(ox + 6, y + 12, 9, 2); g.fillRect(ox + 10, y + 8, 2, 9); g.fillStyle = 'rgba(92,104,120,.35)'; g.fillRect(ox + 21, y + 24, 3, 3); }
  dots(g, w, h, 900, ['#2f8d8f', '#3fa4a2', '#277173'], 1.2, 2.6, 0.55, 0.95, R); dots(g, w, h, 700, ['#a0457f', '#b65a92', '#7d3462'], 1.2, 2.6, 0.5, 0.9, R); dots(g, w, h, 400, ['#8c96a6', '#a9b1bd'], 1, 2, 0.4, 0.8, R); });
// putty walls: a paint gone flat, faint rollers and scuffs, two metres to a picture
const puttyT = () => cv(512, 512, (g, w, h) => { const R = L.rng(78); g.fillStyle = '#b7b09a'; g.fillRect(0, 0, w, h); dots(g, w, h, 9000, ['#aea78f', '#bdb6a1', '#b3ad97', '#a49d86'], 1, 3, 0.15, 0.4, R);
  for (let i = 0; i < 40; i++) { g.globalAlpha = 0.05 + R() * 0.06; g.fillStyle = R() < 0.5 ? '#9c9580' : '#c4bda9'; g.fillRect(R() * w, 0, 18 + R() * 40, h); } g.globalAlpha = 1;
  for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(70,64,52,' + (0.08 + R() * 0.15) + ')'; g.lineWidth = 1 + R() * 2; g.beginPath(); const x = R() * w, y = h * (0.55 + R() * 0.4); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 60, y + (R() - 0.5) * 8); g.stroke(); } });
// ceiling tiles: mineral fibre with fissures, the white bars of the grid at the edges; four kinds side by side (clean, a ring of water, a large brown stain, grey with dust)
const ceilT = () => cv(512, 512, (g, w) => { const R = L.rng(79), T = w / 2; for (let k = 0; k < 4; k++) { const ox = (k % 2) * T, oy = (k >> 1) * T; g.save(); g.beginPath(); g.rect(ox, oy, T, T); g.clip(); g.fillStyle = k === 3 ? '#b9b8b0' : '#cfcdc4'; g.fillRect(ox, oy, T, T); dots(g, T, T, 3000, ['#bdbbb2', '#a9a79f', '#dad8cf'], 1, 2.5, 0.3, 0.7, () => R()); g.translate(ox, oy);
    for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(120,118,108,' + (0.25 + R() * 0.35) + ')'; g.lineWidth = 1; g.beginPath(); const x = R() * T, y = R() * T; g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 7, y + (R() - 0.5) * 7); g.stroke(); }
    if (k === 1 || k === 2) { const x0 = T * (0.25 + R() * 0.5), y0 = T * (0.25 + R() * 0.5), rr = T * (k === 2 ? 0.36 : 0.16); for (let j = 0; j < 26; j++) { const a = R() * 6.28, d = R() * rr * 0.6, x = x0 + Math.cos(a) * d, y = y0 + Math.sin(a) * d, r = rr * (0.3 + R() * 0.5), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(128,98,58,' + (k === 2 ? 0.14 : 0.09) + ')'); gr.addColorStop(0.75, 'rgba(118,88,48,' + (k === 2 ? 0.1 : 0.06) + ')'); gr.addColorStop(1, 'rgba(118,88,48,0)'); g.fillStyle = gr; g.fillRect(0, 0, T, T); }
      g.strokeStyle = 'rgba(105,78,42,' + (k === 2 ? 0.35 : 0.22) + ')'; g.lineWidth = 1.5; g.beginPath(); for (let j = 0; j <= 40; j++) { const a = j / 40 * 6.283, r = rr * (0.8 + 0.25 * Math.sin(a * 3 + x0) + 0.12 * Math.sin(a * 7)); g[j ? 'lineTo' : 'moveTo'](x0 + Math.cos(a) * r, y0 + Math.sin(a) * r); } g.stroke(); }
    if (k === 3) { g.fillStyle = 'rgba(90,88,80,.07)'; g.fillRect(0, 0, T, T); }
    g.fillStyle = '#d9d7ce'; g.fillRect(0, 0, T, 4); g.fillRect(0, 0, 4, T); g.fillRect(0, T - 4, T, 4); g.fillRect(T - 4, 0, 4, T); g.fillStyle = 'rgba(80,78,70,.25)'; g.fillRect(4, 4, T - 8, 1.5); g.fillRect(4, 4, 1.5, T - 8); g.restore(); } });
// concrete for the stairs and the soffits, and the stair halls' floor tiles
const concT = () => cv(512, 512, (g, w, h) => { const R = L.rng(80); g.fillStyle = '#8c8c86'; g.fillRect(0, 0, w, h); dots(g, w, h, 16000, ['#7f7f79', '#9a9a93', '#74746e', '#a6a59d'], 1, 3, 0.2, 0.6, R); for (let i = 0; i < 25; i++) { const gr = g.createRadialGradient(R() * w, R() * h, 2, R() * w, R() * h, 30 + R() * 60); gr.addColorStop(0, 'rgba(50,50,46,.18)'); gr.addColorStop(1, 'rgba(50,50,46,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
const tileT = () => cv(512, 512, (g, w, h) => { const R = L.rng(81), T = w / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const c = 150 + R() * 22; g.fillStyle = `rgb(${c},${c - 4},${c - 14})`; g.fillRect(i * T, j * T, T, T); } dots(g, w, h, 12000, ['#6f6d66', '#a9a69a', '#58564f', '#c2bfb3'], 1, 2.4, 0.3, 0.8, R); g.strokeStyle = 'rgba(60,58,52,.7)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, h); g.stroke(); g.beginPath(); g.moveTo(0, i * T); g.lineTo(w, i * T); g.stroke(); } });

// ---------- light. Three numbers on every point: the tubes' light, the failing tube's, the daylight's. They are multiplied in the material by the tubes' colour, how lit the failing tube is
// this moment, and the colour of the day, so that only three numbers change as the game goes
const UL = { uTube: { value: new THREE.Color(0.66, 0.76, 0.86) }, uFlick: { value: 1 }, uDay: { value: new THREE.Color(0.5, 0.54, 0.58) }, uFog: { value: 1 } };
function litMat(map, o) { o = o || {}; const m = new THREE.MeshBasicMaterial({ map: map || null, vertexColors: true, transparent: !!o.tr, opacity: o.op || 1, depthWrite: !o.tr, side: o.side || THREE.FrontSide, color: o.color || 0xffffff });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, UL); sh.vertexShader = 'attribute vec3 lit; varying vec3 vLit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLit = lit;');
    sh.fragmentShader = 'uniform vec3 uTube, uDay; uniform float uFlick, uFog; varying vec3 vLit;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vLit.x * uTube + vLit.y * uFlick * uTube + vLit.z * uDay;').replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace(/fogNear/g, '(fogNear * uFog)')); };
  m.customProgramCacheKey = () => 'office-lit' + (o.tr ? 't' : '') + (map ? 'm' : ''); return m; }

// ---------- shapes gathered into one per floor and material. A bucket keeps points, their colour and texture place, their facing (for the light only), and what is to be forced on them
// Keys: f0..f2 the floors' rooms, h0..h2 the stair halls by floor, lift the car. Moving parts are ranges inside a bucket, moved by writing their points again
const BK = new Map(); let MATS = null;
const bucket = (key, mat) => { const k = key + '|' + mat; let b = BK.get(k); if (!b) { b = { key, mat, s: +key.slice(1) || 0, p: [], n: [], uv: [], c: [], f: [], ix: [], nv: 0, geo: null, mesh: null }; BK.set(k, b); } return b; };
const NO = [-1, 0, 0];
// add a three geometry through a matrix. o.col multiplies its colours, o.force sets its light outright, o.uvm a function giving texture places from the point and its facing
function addGeo(b, geo, M, o) { o = o || {}; const p = geo.attributes.position, nr = geo.attributes.normal, uv = geo.attributes.uv, c = geo.attributes.color, nm = new THREE.Matrix3().getNormalMatrix(M), v = new V3(), n = new V3(), st = b.nv, k = o.col || [1, 1, 1], fo = o.force || NO;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); b.p.push(v.x, v.y, v.z); if (nr) n.fromBufferAttribute(nr, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0); b.n.push(n.x, n.y, n.z);
    if (o.uvm) { const q = o.uvm(v, n); b.uv.push(q[0], q[1]); } else b.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); if (c) b.c.push(c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]); else b.c.push(k[0], k[1], k[2]); b.f.push(fo[0], fo[1], fo[2]); }
  const ix = geo.index; if (ix) for (let i = 0; i < ix.count; i++) b.ix.push(st + ix.getX(i)); else for (let i = 0; i < p.count; i++) b.ix.push(st + i); b.nv += p.count; return { b, start: st, count: p.count }; }
// texture places in metres from where a point is and which way it faces (walls: along and up; floors and ceilings: across)
const uvW = sc => (v, n) => Math.abs(n.y) > 0.7 ? [v.x / sc, v.z / sc] : Math.abs(n.x) > Math.abs(n.z) ? [v.z / sc, v.y / sc] : [v.x / sc, v.y / sc];
// a flat rectangle cut into cells of at most `st` metres (the light is worked out at their corners). up: 1 facing up, -1 down
function flat(b, x0, z0, x1, z1, y, up, st, o) { const nx = Math.max(1, Math.ceil((x1 - x0) / st)), nz = Math.max(1, Math.ceil((z1 - z0) / st)), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(up > 0 ? -PI / 2 : PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const r = addGeo(b, g, new M4(), Object.assign({ uvm: (o && o.uvm) || uvW(o && o.sc || 1) }, o)); g.dispose(); return r; }
// a box, its faces cut into cells; skip: faces left out ('b' bottom, 't' top)
function boxG(b, x0, y0, z0, x1, y1, z1, st, o) { o = o || {}; const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, Math.max(1, Math.ceil((x1 - x0) / st)), Math.max(1, Math.ceil((y1 - y0) / st)), Math.max(1, Math.ceil((z1 - z0) / st))); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (o.skip) { const keep = []; const ix = g.index.array, gr = g.groups; for (const q of gr) { const face = ['px', 'nx', 'py', 'ny', 'pz', 'nz'][q.materialIndex]; if ((o.skip.includes('b') && face === 'ny') || (o.skip.includes('t') && face === 'py')) continue; for (let i = q.start; i < q.start + q.count; i++) keep.push(ix[i]); } g.setIndex(keep); }
  const r = addGeo(b, g, o.M || new M4(), Object.assign({ uvm: o.uvm || uvW(o.sc || 2) }, o)); g.dispose(); return r; }

// ---------- the light at a point. Each tube shines down from its fitting, falling off with distance and with how the surface faces it; a tube in another room reaches a point only through an
// open doorway the two rooms share (and then only if no wall stands between). Then the room's own soft fill, daylight by the windows, and less of everything in the corners
let TROF = [[], [], []], LIGHTS = [[], [], []], WR = [[], [], []], LINK = new Set(), FOOT = [[], [], []];
const segHit = (ax, az, bx, bz, r) => { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; for (const [p, d, lo, hi] of [[ax, dx, r[0], r[2]], [az, dz, r[1], r[3]]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; } else { let u = (lo - p) / d, v = (hi - p) / d; if (u > v) { const q = u; u = v; v = q; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; } } return t1 > 0.02 && t0 < 0.98; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function lightAt(s, x, y, z, nx, ny, nz, out) { const rm = roomAt(s, x, z), ly = y - s * FH, ceil = rm.kind === 'corr' ? CEC : rm.kind === 'hall' ? SOF : CER; let Lt = 0, F = 0, D = 0;
  if (ly > ceil + 0.02 && rm.kind !== 'hall') { out[0] = 0.025; out[1] = 0; out[2] = 0; return out; }
  for (const t of LIGHTS[s]) { if (t.dead) continue; const dx = t.x - x, dy = t.y - y, dz = t.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 90 || dy < -0.01) continue; if (t.room !== rm) { if (!LINK.has(t.room.id + ':' + rm.id) && !(t.room.kind === 'hall' && rm.kind === 'hall')) continue; let hit = false; for (const r of WR[s]) if (segHit(x + nx * 0.05, z + nz * 0.05, t.x, t.z, r)) { hit = true; break; } if (hit) continue; }
    const d = Math.sqrt(d2) || 1e-3, w = Math.max(0, (nx * dx + ny * dy + nz * dz) / d * 0.75 + 0.25), e = w * (0.3 + 0.7 * Math.max(0, dy / d)) / (1 + d2 / 1.5) * t.k * 1.15; if (t.fail) F += e; else Lt += e; }
  const fill = rm.lit ? 0.045 + 0.035 * Math.min(1, rm.lit / 4) : rm.kind === 'hall' ? 0.04 : 0.018; Lt += fill * (0.7 + 0.3 * Math.max(0, ny)); if (rm.kind === 'corr' && LIGHTS[s].some(t => t.fail)) { const ft = LIGHTS[s].find(t => t.fail), dd = Math.abs(x - ft.x); F += 0.05 * Math.max(0, 1 - dd / 6); }
  if (rm.kind !== 'corr' && rm.kind !== 'lift' && rm.kind !== 'shaft') { const dw = WIN - Math.abs(z), toward = Math.sign(z) * nz; D = (0.08 + 0.75 * Math.exp(-dw / 1.8)) * (0.55 + 0.45 * Math.max(-0.2, toward)) * (ly > CER ? 0 : 1); } else D = 0.012;
  // corners: near the floor where it meets a wall, near the ceiling, and under what stands on the floor
  let ao = 1; if (ny > 0.7 && ly < 0.05) { let dm = 9; for (const r of WR[s]) { const ex = Math.max(r[0] - x, 0, x - r[2]), ez = Math.max(r[1] - z, 0, z - r[3]); dm = Math.min(dm, Math.hypot(ex, ez)); } ao *= 0.6 + 0.4 * ss(0, 0.45, dm); for (const f of FOOT[s]) { const ex = Math.max(f[0] - x, 0, x - f[2]), ez = Math.max(f[1] - z, 0, z - f[3]); const dd = Math.hypot(ex, ez); if (dd < 0.25) ao *= 0.45 + 0.55 * ss(0, 0.25, dd); } }
  else if (Math.abs(ny) < 0.5) { ao *= (0.62 + 0.38 * ss(0, 0.35, ly)) * (0.75 + 0.25 * ss(0, 0.25, ceil - ly)); }
  out[0] = Lt * ao; out[1] = F * ao; out[2] = D * ao; return out; }

// ---------- the made models. One thing out of a set, stood on its own origin: its fixed shapes, and its moving parts each with the place it turns or slides about
const KIT = new Map(), SRC = {};
function kit(set, name) { const k = set + '/' + name; if (KIT.has(k)) return KIT.get(k); const src = MODELS['made_' + set]; if (!src) return null; let n = null; src.traverse(c => { if (!n && !c.isMesh && (c.userData.name === name || c.name === name)) n = c; }); if (!n) return null;
  src.updateMatrixWorld(true); const inv = new M4().copy(n.matrixWorld).invert(), bx = new THREE.Box3(), meshes = [], parts = {}, rel = c => new M4().multiplyMatrices(inv, c.matrixWorld);
  n.traverse(c => { if (c.isMesh) { c.geometry.computeBoundingBox(); bx.union(c.geometry.boundingBox.clone().applyMatrix4(rel(c))); } });
  const seat = new M4().makeTranslation(-(bx.min.x + bx.max.x) / 2, -bx.min.y, -(bx.min.z + bx.max.z) / 2);
  for (const ch of n.children) { if (ch.isMesh || /_mesh(_\d+)?$/.test(ch.name)) continue; parts[ch.userData.name || ch.name] = { pivot: new M4().multiplyMatrices(seat, rel(ch)), meshes: [] }; }
  n.traverse(c => { if (!c.isMesh) return; let q = c, pn = null; while (q && q !== n) { if (q.parent === n && !q.isMesh && !/_mesh(_\d+)?$/.test(q.name)) pn = q.userData.name || q.name; q = q.parent; } const mt = c.material.name || 'base', R0 = new M4().multiplyMatrices(seat, rel(c)); if (!SRC[mt] && c.material.map) SRC[mt] = c.material.map;
    if (pn) parts[pn].meshes.push({ geo: c.geometry, mat: mt, M: new M4().multiplyMatrices(new M4().copy(parts[pn].pivot).invert(), R0) }); else meshes.push({ geo: c.geometry, mat: mt, M: R0 }); });
  const r = { meshes, parts, size: bx.getSize(new V3()) }; KIT.set(k, r); return r; }
const MB = { base: 'm-base', wood: 'm-wood', metal: 'm-metal', cloth: 'm-cloth', lens: 'lens', glass: 'glass', screen: 'scr', flat: 'm-base' };
// a range of points that can be moved: kept as they are in the part's own frame, written again through its rest place and its pose
const PIECES = [], DIRTY = new Set();
function range(b, geo, M, o) { const r = addGeo(b, geo, M, o), p = geo.attributes.position, base = new Float32Array(p.count * 3), v = new V3(), L0 = o && o.local || new M4(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(L0); base[i * 3] = v.x; base[i * 3 + 1] = v.y; base[i * 3 + 2] = v.z; } r.base = base; return r; }
function piece(W0, ranges) { const pc = { W0, ranges, pose: new M4(), k: 0 }; PIECES.push(pc); return pc; }
const pose = (pc, M) => { if (!pc) return; pc.pose.copy(M); DIRTY.add(pc); };
const _m = new M4(), _v = new V3();
function flush() { for (const pc of DIRTY) { if (pc.custom) { pc.custom(); continue; } _m.multiplyMatrices(pc.W0, pc.pose); for (const r of pc.ranges) { const g = r.b.geo; if (!g) continue; const a = g.attributes.position, arr = a.array; for (let i = 0; i < r.count; i++) { _v.set(r.base[i * 3], r.base[i * 3 + 1], r.base[i * 3 + 2]).applyMatrix4(_m); const j = (r.start + i) * 3; arr[j] = _v.x; arr[j + 1] = _v.y; arr[j + 2] = _v.z; } a.addUpdateRange(r.start * 3, r.count * 3); a.needsUpdate = true; } } DIRTY.clear(); }
// the light of a range forced (a lamp on a button, a lit panel), written again
function glow(r, l) { const a = r.b.geo && r.b.geo.attributes.lit; if (!a) return; for (let i = 0; i < r.count; i++) { a.array[(r.start + i) * 3] = l[0]; a.array[(r.start + i) * 3 + 1] = l[1]; a.array[(r.start + i) * 3 + 2] = l[2]; } a.addUpdateRange(r.start * 3, r.count * 3); a.needsUpdate = true; }
// stand a thing of a set at x, y, z (the building's metres) turned by yaw. o.whole: all of it moves (a chair); o.foot: it stands on the floor and keeps the walker off; o.col: its colours multiplied
const STAND = [];
function place(key, set, name, x, y, z, yaw, o) { o = o || {}; const K = kit(set, name), W = new M4().makeRotationY(yaw || 0).setPosition(x, y, z); if (o.tilt) W.multiply(new M4().makeRotationZ(o.tilt)); if (o.lean) W.multiply(new M4().makeRotationX(o.lean));
  if (!K) { const g = node(set, name, o.size || [0.6, 0.6, 0.6]); g.position.set(x, y, z); g.rotation.y = yaw || 0; STAND.push(g); return { parts: {}, size: new V3(...(o.size || [0.6, 0.6, 0.6])), stand: g, at: [x, y, z], yaw }; }
  const s = +key.slice(1) || 0, sz = K.size, out = { parts: {}, size: sz, at: [x, y, z], yaw, s, ranges: [] };
  if (o.foot !== false && y - s * FH < 0.05) { const c = Math.abs(Math.cos(yaw || 0)), sn = Math.abs(Math.sin(yaw || 0)), hw = (sz.x * c + sz.z * sn) / 2, hd = (sz.x * sn + sz.z * c) / 2; FOOT[s].push([x - hw, z - hd, x + hw, z + hd]); if (o.block !== false) BLOCK.push([s, x - hw, z - hd, x + hw, z + hd]); }
  if (o.whole) { const rs = []; for (const m of K.meshes) { if (o.screen && m.mat === 'screen') { o.screen.push(m); continue; } rs.push(range(bucket(key, MB[m.mat] || 'm-base'), m.geo, new M4().multiplyMatrices(W, m.M), { col: o.col, local: m.M })); } out.whole = piece(W, rs); }
  else for (const m of K.meshes) { if (o.screen && m.mat === 'screen') { o.screen.push({ geo: m.geo, M: new M4().multiplyMatrices(W, m.M) }); continue; } out.ranges.push(addGeo(bucket(key, MB[m.mat] || 'm-base'), m.geo, new M4().multiplyMatrices(W, m.M), { col: o.col })); }
  for (const pn in K.parts) { const pt = K.parts[pn], W0 = new M4().multiplyMatrices(W, pt.pivot), rs = pt.meshes.map(m => range(bucket(key, MB[m.mat] || 'm-base'), m.geo, new M4().multiplyMatrices(W0, m.M), { col: o.col, local: m.M })); out.parts[pn] = piece(W0, rs); if (o.whole) out.parts[pn].W0 = W0, out.parts[pn].rel = pt.pivot; }
  return out; }
// moving a whole thing moves its parts with it: parts posed from the thing's pose
const poseWhole = (t, M, partPose) => { pose(t.whole, M); for (const pn in t.parts) { const pc = t.parts[pn]; pc.W0 = new M4().multiplyMatrices(new M4().multiplyMatrices(t.whole.W0, M), pc.rel); pose(pc, partPose && partPose[pn] || pc.pose); } };

// ---------- the shapes made into meshes: the light worked out for every point, colours packed small
async function finish(b, parent) { const n = b.nv; if (!n) return; const g = new THREE.BufferGeometry(), lit = new Float32Array(n * 3), o = [0, 0, 0], col = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) { const k = i * 3; if (b.f[k] >= 0) { lit[k] = b.f[k]; lit[k + 1] = b.f[k + 1]; lit[k + 2] = b.f[k + 2]; } else { lightAt(b.s, b.p[k], b.p[k + 1], b.p[k + 2], b.n[k], b.n[k + 1], b.n[k + 2], o); lit[k] = o[0]; lit[k + 1] = o[1]; lit[k + 2] = o[2]; }
    col[k] = Math.min(255, b.c[k] * 255); col[k + 1] = Math.min(255, b.c[k + 1] * 255); col[k + 2] = Math.min(255, b.c[k + 2] * 255); if (!(i % 4000)) await rest(); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); g.setAttribute('lit', new THREE.BufferAttribute(lit, 3)); g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(b.ix, 1) : new THREE.Uint16BufferAttribute(b.ix, 1)); g.computeBoundingSphere();
  b.p = b.n = b.uv = b.c = b.f = b.ix = null; b.geo = g; const m = new THREE.Mesh(g, MATS[b.mat]); m.name = 'office ' + b.key + ' ' + b.mat; m.matrixAutoUpdate = false; m.renderOrder = b.mat === 'glass' ? 2 : 0; b.mesh = m; parent.add(m); m.updateMatrix(); }

// ---------- what keeps the walker off: lines from the shell cut through at chest height on each floor, and the rooms' own walls, doors and what stands on the floor, in a tenth-of-a-metre grid
const BLOCK = [], BLOCKL = [], GX0 = -15.6, GZ0 = -11, GD = 0.1, GNX = 312, GNZ = 200, GRID = [0, 1, 2].map(() => new Uint8Array(GNX * GNZ));
const gcell = (x, z) => { const i = Math.floor((x - GX0) / GD), j = Math.floor((z - GZ0) / GD); return i < 0 || j < 0 || i >= GNX || j >= GNZ ? -1 : j * GNX + i; };
function gline(s, ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (GD * 0.5)) + 1; for (let k = 0; k <= n; k++) { const c = gcell(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (c >= 0) GRID[s][c] = 1; } }
// a rectangle marks the cells whose middles are in it (a thin wall marks every cell it touches, so that nothing slips through it)
function grect(s, x0, z0, x1, z1) { const th = x1 - x0 < 0.25 || z1 - z0 < 0.25; if (th) { for (let x = x0; x <= x1 + 1e-6; x += GD * 0.5) for (let z = z0; z <= z1 + 1e-6; z += GD * 0.5) { const c = gcell(x, z); if (c >= 0) GRID[s][c] = 1; } return; }
  for (let i = Math.ceil((x0 - GX0) / GD - 0.5); (i + 0.5) * GD + GX0 <= x1; i++) for (let j = Math.ceil((z0 - GZ0) / GD - 0.5); (j + 0.5) * GD + GZ0 <= z1; j++) if (i >= 0 && j >= 0 && i < GNX && j < GNZ) GRID[s][j * GNX + i] = 1; }
const inFlight = (x, z) => { const a = Math.abs(x); return a >= FLX[0] && a <= FLX[1] && z <= FZ[0] && z >= FZ[1]; };
// every floor there is at a point (heights above the ground floor): the three floors, the two flights as even slopes, the bridges past the corridor's ends, the lift's car, the front steps
const LIFT = { y: 0, at: 0, to: 0, open: 0, want: 0, phase: 'idle', hold: 0, q: [], v: 0 };
function surfs(x, z, out) { out.length = 0; const a = Math.abs(x);
  if (a > 15 || z < -8 || z > 8) { const [wx0, wz0] = toW(x, z), gl = groundH(wx0, wz0) - OF.y0; if (a < 2.3 && z >= -10.06) out.push(z >= -9.7 ? 0 : -0.17); else out.push(gl); return out; }
  if (a < 1.05 && z >= 1.12 && z < 3.3) { out.push(LIFT.y); return out; } if (a < 2.9 && z > 1.11 && z < 3.42) return out;
  if (a > HX) { if (inFlight(x, z)) { const t = (FZ[0] - z) / (FZ[0] - FZ[1]); out.push(t * FH, FH + t * FH); return out; } if (z > VZ[0] && z < VZ[1]) { out.push(0); if (a < FLX[0] && z > -CW - 0.03) out.push(FH, 2 * FH); return out; } }
  out.push(0, FH, 2 * FH); return out; }
const _S = [];
// the floor under a point for someone whose feet are at y: the highest that is not more than a step above them, or the lowest
function floorUnder(x, z, y) { surfs(x, z, _S); let best = null, lo = 1e9; for (const h of _S) { if (h <= y + 0.45 && (best === null || h > best)) best = h; lo = Math.min(lo, h); } return best === null ? (lo < 1e8 ? lo : y) : best; }
// can a walker whose feet are at y stand at x, z: the floor there must be within a step of y, and its floor's grid free
function stand(x, z, y) { surfs(x, z, _S); let h = null; for (const c of _S) if (Math.abs(c - y) <= 0.5 && (h === null || Math.abs(c - y) < Math.abs(h - y))) h = c; if (h === null) return NaN; const inside = Math.abs(x) <= 15 && z >= -8 && z <= 8, b = inside ? Math.max(0, Math.min(2, Math.floor((h + 0.3) / FH))) : 0, c = gcell(x, z);
  if (c >= 0 && GRID[b][c]) return NaN; if (z > 0.98 && z < 1.12 && Math.abs(x) < 0.95 && !(LIFT.open > 0.85 && Math.abs(LIFT.y - h) < 0.05)) return NaN; return h; }
const RING = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.cos(i * PI / 4) * 0.25, Math.sin(i * PI / 4) * 0.25]);
function free(x, z, y) { const h = stand(x, z, y); if (isNaN(h)) return NaN; for (const [dx, dz] of RING) if (isNaN(stand(x + dx, z + dz, h))) return NaN; return h; }

// ---------- the tubes: where each fitting hangs, which room it lights, which are dead and which one fails
function fittings(R) { LIGHTS = [[], [], []]; TROF = [[], [], []]; for (let s = 0; s < 3; s++) { const y = s * FH, add = (x, z, ceil, rm, o) => { const t = Object.assign({ x, z, y: y + ceil + (rm.kind === 'hall' ? -0.08 : 0.05), ceil, room: rm, k: 1, s }, o); LIGHTS[s].push(t); if (!t.dead) rm.lit++; if (rm.kind !== 'hall') TROF[s].push([x - 0.6, z - 0.3, x + 0.6, z + 0.3]); return t; };
    const corr = ROOMS[s][0]; for (let k = 0; k < 7; k++) add(-10.4 + k * 3.6, -0.018, CEC, corr, { fail: s === 1 && k === 3 });
    for (const rm of ROOMS[s]) { if (!['open', 'cell', 'lobby'].includes(rm.kind)) continue; for (const c of ceilRects(rm)) { const w = c[2] - c[0], d = c[3] - c[1], nx = Math.max(1, Math.round(w / 2.6)), nz = Math.max(1, Math.round(d / 2.8)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = Math.min(c[2] - 0.6, Math.max(c[0] + 0.6, c[0] + 0.6 * Math.round((w * (i + 0.5) / nx) / 0.6))), z = Math.min(c[3] - 0.3, c[1] + 0.3 + 0.6 * Math.floor((d * (j + 0.5) / nz) / 0.6)); add(x, z, CER, rm, { dead: R() < (rm.kind === 'cell' ? 0.3 : 0.14) }); } } }
    for (const sx of [-1, 1]) { const hall = roomAt(s, sx * 13.6, 4); add(sx * 13.6, -7, SOF, hall, { k: 1.3 }); add(sx * 13.6, 4.6, SOF, hall, { k: 1.3, dead: s === 2 && sx > 0 }); } } }
// the parts of a room under a ceiling (the back room round the lift's shaft is two)
const ceilRects = rm => rm.kind === 'open' && rm.z0 > 0 && rm.x1 > 0 ? [[rm.x0, rm.z0, -2.9, rm.z1], [-2.9, 3.42, rm.x1, rm.z1]] : [[rm.x0, rm.z0, rm.x1, rm.z1]];
// which rooms see into each other through an open doorway; and the wall rectangles that stop light (and sound)
function joins() { LINK = new Set(); WR = [[], [], []]; const ln = (a, b) => { LINK.add(a.id + ':' + b.id); LINK.add(b.id + ':' + a.id); };
  for (let s = 0; s < 3; s++) { const corr = ROOMS[s][0], W = WR[s]; for (const sd of [-1, 1]) { let run = -HX; for (let i = -6; i <= 6; i++) { const f = fillAt(s, sd, i), [o0, o1] = opening(i); if ('DoW'.includes(f)) { if (o0 > run) W.push([run, sd < 0 ? -CO : CW, o0, sd < 0 ? -CW : CO]); run = o1; ln(corr, roomAt(s, (o0 + o1) / 2, sd * 2)); } } W.push([run, sd < 0 ? -CO : CW, HX, sd < 0 ? -CW : CO]); }
    for (const sx of [-1, 1]) { const hall = roomAt(s, sx * 13.6, 4); ln(corr, hall); ln(hall, roomAt(s, sx * 11.5, -6.9)); }
    for (const [x, z0, z1] of partitions(s)) W.push([x - 0.06, Math.min(z0, z1), x + 0.06, Math.max(z0, z1)]); W.push([-2.96, 3.36, 2.96, 3.48], [-15, -8.2, 15, -WIN], [-15, WIN, 15, 8.2]); } }
// the walls between rooms: x, and from z0 to z1 (the shaft's west wall too; the hall walls are apart)
function partitions(s) { const out = []; for (const sd of [-1, 1]) { const rs = ROOMS[s].filter(r => ['open', 'cell', 'lobby'].includes(r.kind) && Math.sign(r.z0 + r.z1) === sd).sort((a, b) => a.x0 - b.x0); for (let i = 0; i < rs.length - 1; i++) out.push([rs[i].x1, sd * CO, sd * WIN]); } out.push([-2.9, CO, 3.42]); return out; }
const COL = { door: [0.56, 0.6, 0.63], frame: [0.3, 0.3, 0.29], dado: [0.58, 0.55, 0.48], skirt: [0.17, 0.16, 0.16], kick: [0.68, 0.68, 0.66], handle: [0.78, 0.77, 0.72], vision: [0.06, 0.07, 0.08], rail: [0.3, 0.31, 0.31], sign: [0.12, 0.12, 0.13] };

// ---------- the shell as it came: its outside stays as it is, lit by the sky; what faces inward is taken into the floors' shapes and lit by the tubes; the slabs' tops under the rooms go (the carpet is laid there)
function splitShell(m) { const out = [], v = [new V3(), new V3(), new V3()], e1 = new V3(), e2 = new V3(), nn = new V3(), maxE = low ? 1.1 : 0.75; m.updateMatrixWorld(true); const inv = new M4().copy(m.matrixWorld).invert();
  m.traverse(c => { if (!c.isMesh) return; let q = c, ok = false; while (q) { if (/office_shell_mesh/.test(q.name)) ok = true; q = q.parent; } if (!ok) return; const g = c.geometry, p = g.attributes.position, ix = g.index, Mr = new M4().multiplyMatrices(inv, c.matrixWorld), keep = [], mt = c.material.name, nt = ix ? ix.count / 3 : p.count / 3;
    for (let t = 0; t < nt; t++) { const id = [0, 1, 2].map(k => ix ? ix.getX(t * 3 + k) : t * 3 + k); for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, id[k]).applyMatrix4(Mr); const cx = (v[0].x + v[1].x + v[2].x) / 3, cy = (v[0].y + v[1].y + v[2].y) / 3, cz = (v[0].z + v[1].z + v[2].z) / 3;
      nn.crossVectors(e1.subVectors(v[1], v[0]), e2.subVectors(v[2], v[0])).normalize(); const inside = Math.abs(cx) < 14.985 && Math.abs(cz) < 7.85 && cy > -0.05 && cy < 10.86 && mt !== 'glass';
      if (!inside) { keep.push(...id); continue; } const s = Math.max(0, Math.min(2, Math.floor((cy + 0.25) / FH))), hall = Math.abs(cx) > HX - 0.01, ny = nn.y;
      if (!hall && ny > 0.9 && Math.abs(cy - Math.round(cy / FH) * FH) < 0.02) continue;
      const bm = mt === 'metal' ? 'm-metal' : ny > 0.7 ? (hall && !inFlight(cx, cz) ? 'tile' : 'conc') : ny < -0.7 ? 'conc' : hall && Math.abs(Math.abs(cx) - 13.6) < 0.72 && cz < FZ[0] + 0.02 && cz > FZ[1] - 0.02 ? 'conc' : 'putty';
      out.push([(hall ? 'h' : 'f') + s, bm, v[0].toArray(), v[1].toArray(), v[2].toArray(), nn.toArray()]); }
    const ng = new THREE.BufferGeometry(); for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]); ng.setIndex(keep); ng.boundingSphere = g.boundingSphere; c.geometry = ng; });
  // inward faces cut small enough for the light to be worked out across them
  const tri = [], sub = (a, b, c, n, key, bm) => { const l0 = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), l1 = Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]), l2 = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), mx = Math.max(l0, l1, l2); if (mx <= maxE) { tri.push([key, bm, a, b, c, n]); return; } const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    if (mx === l0) { const m0 = mid(a, b); sub(a, m0, c, n, key, bm); sub(m0, b, c, n, key, bm); } else if (mx === l1) { const m0 = mid(b, c); sub(a, b, m0, n, key, bm); sub(a, m0, c, n, key, bm); } else { const m0 = mid(c, a); sub(a, b, m0, n, key, bm); sub(m0, b, c, n, key, bm); } };
  for (const [key, bm, a, b, c, n] of out) sub(a, b, c, n, key, bm); const g = new THREE.BufferGeometry(), u = uvW(2), ut = uvW(2.4), vv = new V3(), nv = new V3();
  const groups = new Map(); for (const t of tri) { const k = t[0] + '|' + t[1]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
  for (const [k, ts] of groups) { const [key, bm] = k.split('|'), pos = new Float32Array(ts.length * 9), nor = new Float32Array(ts.length * 9); ts.forEach((t, i) => { for (let j = 0; j < 3; j++) { pos.set(t[2 + j], i * 9 + j * 3); nor.set(t[5], i * 9 + j * 3); } }); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(null);
    addGeo(bucket(key, bm), g, new M4(), { uvm: bm === 'tile' ? ut : u, col: bm === 'conc' ? [0.82, 0.82, 0.8] : bm === 'm-metal' ? [0.42, 0.43, 0.44] : [1, 1, 1] }); } void vv; void nv; }

// ---------- one floor's own walls, doors, trims, ceilings, carpet and fittings
function doorLeaf(key, hx, y, zc, w, h, ang, right) { const b = bucket(key, 'putty'), t = bucket(key, 'trim'), M = new M4().makeTranslation(hx, y, zc).multiply(new M4().makeRotationY(ang)), x0 = right ? -w : 0, x1 = right ? 0 : w, hz = 0.022, lx = right ? -w + 0.09 : w - 0.09;
  boxG(b, x0, 0.004, -hz, x1, h, hz, 0.7, { M, col: COL.door, sc: 2 }); for (const sz of [-1, 1]) { boxG(t, x0 + 0.03, 0.02, sz * hz, x1 - 0.03, 0.24, sz * (hz + 0.003), 1, { M, col: COL.kick }); boxG(t, lx - (right ? -0.06 : 0.06) - 0.06, 1.25, sz * hz, lx - (right ? -0.06 : 0.06) + 0.06, 1.85, sz * (hz + 0.002), 1, { M, col: COL.vision }); boxG(t, lx - 0.012, 0.98, sz * (hz + 0.002), lx + 0.012, 1.08, sz * (hz + 0.012), 1, { M, col: COL.handle }); boxG(t, Math.min(lx, lx + (right ? 0.11 : -0.11)), 1.02, sz * (hz + 0.04), Math.max(lx, lx + (right ? 0.11 : -0.11)), 1.045, sz * (hz + 0.06), 1, { M, col: COL.handle }); boxG(t, lx - 0.014, 1.02, sz * (hz + 0.01), lx + 0.014, 1.045, sz * (hz + 0.05), 1, { M, col: COL.handle }); } }
function floorShapes(s, R) { const key = 'f' + s, y = s * FH, pu = bucket(key, 'putty'), tr = bucket(key, 'trim'), cp = bucket(key, 'carpet'), st = low ? 0.55 : 0.32;
  // the openings: a panel of wall, a door shut or open, double doors, the lift
  for (const sd of [-1, 1]) for (let i = -6; i <= 6; i++) { const f = fillAt(s, sd, i), [o0, o1] = opening(i), zf = sd * CW, zb = sd * CO, zc = sd * (CW + CO) / 2, hd = i === 0 ? (sd < 0 ? 2.401 : 2.25) : 2.051;
    if (f === 'i') { boxG(pu, o0, y, Math.min(zf, zb), o1, y + hd + 0.002, Math.max(zf, zb), 0.5, { col: [0.97, 0.96, 0.95] }); BLOCK.push([s, o0, Math.min(zf, zb), o1, Math.max(zf, zb)]); continue; }
    if (f !== 'L') flat(cp, o0, Math.min(zf, zb), o1, Math.max(zf, zb), y + 0.006, 1, st);
    // a steel frame round it, both faces
    for (const zz of [zf, zb]) { const out = zz === zf ? -sd : sd, z0 = zz, z1 = zz + out * 0.012; boxG(tr, o0 - 0.05, y, Math.min(z0, z1), o0, y + hd + 0.05, Math.max(z0, z1), 1, { col: COL.frame }); boxG(tr, o1, y, Math.min(z0, z1), o1 + 0.05, y + hd + 0.05, Math.max(z0, z1), 1, { col: COL.frame }); boxG(tr, o0, y + hd, Math.min(z0, z1), o1, y + hd + 0.05, Math.max(z0, z1), 1, { col: COL.frame }); }
    if (f === 'd' || f === 'D') { const right = (i + 6 + s) % 2 === 1, hx = right ? o1 - 0.003 : o0 + 0.003, w = o1 - o0 - 0.008, ang = f === 'D' ? (right ? sd : -sd) * (1.65 + R() * 0.25) : 0; doorLeaf(key, hx, y, f === 'D' ? sd * (CO - 0.03) : zc, w, 2.03, ang, right);
      if (f === 'd') BLOCK.push([s, o0, Math.min(zf, zb), o1, Math.max(zf, zb)]); else { const dx = Math.cos(ang) * (right ? -w : w), dz = -Math.sin(ang) * (right ? -w : w); BLOCKL.push([s, hx, sd * CO, hx + dx, sd * CO + dz]); }
      DOORS.push({ s, sd, i, x: (o0 + o1) / 2, open: f === 'D' });
      // a number by the door, as there was
      boxG(tr, (right ? o0 - 0.24 : o1 + 0.1), y + 1.52, Math.min(zf, zf - sd * 0.01), (right ? o0 - 0.1 : o1 + 0.24), y + 1.6, Math.max(zf, zf - sd * 0.01), 1, { col: COL.sign }); }
    if (f === 'W') { const w = (o1 - o0) / 2 - 0.006; doorLeaf(key, o0 + 0.003, y, sd * (CO - 0.03), w, 2.38, -sd * 1.5, false); doorLeaf(key, o1 - 0.003, y, zc, w, 2.38, 0, true); BLOCK.push([s, 0, Math.min(zf, zb), o1, Math.max(zf, zb)]); BLOCKL.push([s, o0, sd * CO, o0 + Math.cos(-sd * 1.5) * w, sd * CO - Math.sin(-sd * 1.5) * w]); DOORS.push({ s, sd, i, x: 0, open: true, double: true }); } }
  // walls between the rooms, the lift's shaft, and the stair halls' walls with a doorway onto each landing
  for (const [x, z0, z1] of partitions(s)) { const a = Math.min(z0, z1), b = Math.max(z0, z1); boxG(pu, x - 0.06, y, a, x + 0.06, y + SOF, b, 0.45, { skip: 'b' }); BLOCK.push([s, x - 0.06, a, x + 0.06, b]); if (Math.abs(b) > 7 || Math.abs(a) > 7) { const zw = Math.abs(b) > 7 ? [WIN, 7.975] : [-7.975, -WIN]; boxG(pu, x - 0.06, y + SILL - 0.01, zw[0], x + 0.06, y + CER + 0.02, zw[1], 0.5, {}); boxG(tr, x - 0.075, y + SILL - 0.01, zw[0] + 0.01, x + 0.075, y + CER + 0.02, zw[1], 1, { col: COL.frame }); } }
  boxG(pu, -2.96, y, 3.36, 2.96, y + SOF, 3.48, 0.45, { skip: 'b' }); BLOCK.push([s, -2.96, 3.36, 2.96, 3.48]);
  for (const sx of [-1, 1]) { const x0 = sx < 0 ? -HX - 0.12 : HX, x1 = x0 + 0.12; for (const [a, b] of [[-WIN, -7.6], [-6.2, -CO], [CO, WIN]]) { boxG(pu, x0, y, a, x1, y + SOF, b, 0.45, { skip: 'b' }); BLOCK.push([s, x0, a, x1, b]); } boxG(pu, x0, y + 2.2, -7.6, x1, y + SOF, -6.2, 0.45, {});
    for (const zw of [[-7.975, -WIN], [WIN, 7.975]]) boxG(pu, x0, y + SILL - 0.01, zw[0], x1, y + CER + 0.02, zw[1], 0.5, {});
    // the corridor's end: a bulkhead from its ceiling up to the slab, so the space over the ceiling is not seen from the stairs
    boxG(pu, x0, y + CEC - 0.01, -CW, x1, y + SOF, CW, 0.45, {});
    for (const [z0, z1] of [[-7.6, -7.55], [-6.25, -6.2]]) for (const xx of [x0 - 0.012, x1]) boxG(tr, xx, y, z0, xx + 0.012, y + 2.25, z1, 1, { col: COL.frame }); }
  // the dado rail and the skirting along the corridor, broken at every doorway; skirting round the rooms
  for (const sd of [-1, 1]) { let run = -HX; const seg = (a, b) => { if (b - a < 0.02) return; for (const [zz, dir] of [[sd * CW, -sd], [sd * CO, sd]]) { const z1 = zz + dir * 0.014; boxG(tr, a, y, Math.min(zz, z1), b, y + 0.1, Math.max(zz, z1), 1.2, { col: COL.skirt }); if (dir === -sd) { const z2 = zz + dir * 0.02; boxG(tr, a, y + 0.88, Math.min(zz, z2), b, y + 0.95, Math.max(zz, z2), 1.2, { col: COL.dado }); } } };
    for (let i = -6; i <= 6; i++) { const f = fillAt(s, sd, i), [o0, o1] = opening(i); if (f !== 'i') { seg(run, o0 - 0.05); run = o1 + 0.05; } } seg(run, HX); }
  for (const [x, z0, z1] of partitions(s)) for (const xx of [x - 0.06 - 0.012, x + 0.06]) boxG(tr, xx, y, Math.min(z0, z1), xx + 0.012, y + 0.1, Math.max(z0, z1), 1.2, { col: COL.skirt });
  for (const sd of [-1, 1]) { const z0 = sd * WIN, z1 = z0 - sd * 0.014; boxG(tr, -HX, y, Math.min(z0, z1), HX, y + 0.1, Math.max(z0, z1), 1.2, { col: COL.skirt }); boxG(tr, -HX, y + SILL - 0.03, Math.min(z0, z0 - sd * 0.06), HX, y + SILL, Math.max(z0, z0 - sd * 0.06), 1.2, { col: [0.5, 0.48, 0.44] }); }
  // carpet: every room but the stairs and the lift, worn pale down the corridor's middle, darker by the walls, here and there a stain
  for (const rm of ROOMS[s]) { if (!['corr', 'open', 'cell', 'lobby'].includes(rm.kind)) continue; for (const c of ceilRects(rm)) { const r = flat(cp, c[0], c[1], c[2], c[3], y + 0.006, 1, st, { sc: 1 }); tint(cp, r, (x, z) => { let k = 0.9 + 0.12 * Math.sin(x * 0.7 + z * 1.3 + s) * Math.sin(x * 0.23 - s); if (rm.kind === 'corr') k += 0.14 * Math.exp(-z * z * 4); for (const st0 of STAINS[s]) { const d = Math.hypot(x - st0[0], z - st0[1]); if (d < st0[2]) k *= 1 - 0.38 * ss(st0[2], 0, d); } return [k, k, k * 1.02]; }); } }
  flat(bucket(key, 'tile'), -0.95, -8.0, 0.95, -WIN, y + 0.004, 1, 1, { sc: 2.4 });
  // the suspended ceilings: tiles of 0.6 m in their grid, some stained, a few fallen (the hole shows the dark above)
  const cb = bucket(key, 'ceil'); for (const rm of ROOMS[s]) { if (!['corr', 'open', 'cell', 'lobby'].includes(rm.kind)) continue; const ch = rm.kind === 'corr' ? CEC : CER;
    for (const c of ceilRects(rm)) { const nx = Math.ceil((c[2] - c[0]) / 0.6 - 1e-6), nz = Math.ceil((c[3] - c[1]) / 0.6 - 1e-6); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = c[0] + i * 0.6, z0 = c[1] + j * 0.6, x1 = Math.min(c[2], x0 + 0.6), z1 = Math.min(c[3], z0 + 0.6), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (TROF[s].some(q => mx > q[0] && mx < q[2] && mz > q[1] && mz < q[3])) continue; if (FALLEN.some(f => f.s === s && Math.abs(f.x - mx) < 0.3 && Math.abs(f.z - mz) < 0.3)) { HOLES.push([s, x0, z0, x1, z1, ch]); continue; } const r = R(), k = r < 0.05 ? 2 : r < 0.13 ? 1 : r < 0.3 ? 3 : 0, u0 = (k % 2) * 0.5, v0 = 0.5 - (k >> 1) * 0.5, fu = (x1 - x0) / 0.6 * 0.5, fv = (z1 - z0) / 0.6 * 0.5, sag = k === 2 ? 0.012 : 0;
        const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(PI / 2); g.translate(mx, y + ch - sag, mz); const uv = g.attributes.uv; for (let q = 0; q < 4; q++) uv.setXY(q, u0 + uv.getX(q) * fu, v0 + 0.5 - (1 - uv.getY(q)) * fv); addGeo(cb, g, new M4(), { col: [1, 1, 1] }); g.dispose(); } } } }
// the walls aged: paint a shade different room to room, darker where feet and mops reached, and here and there a brown run of water down from the ceiling
const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
function grime(b) { for (let i = 0; i < b.nv; i++) { const k = i * 3, x = b.p[k], y = b.p[k + 1], z = b.p[k + 2], s = Math.floor(y / FH + 0.02), ly = y - s * FH, cell = Math.floor(x / 3.8), side = z < 0 ? 0 : 1; let r = 0.95 + 0.07 * hsh(cell + s * 7, side), g = r, bl = r;
    if (ly < 0.32) { const d = 0.8 + 0.2 * ly / 0.32; r *= d; g *= d; bl *= d * 0.98; } const cx = Math.floor(x / 0.9 + z * 0.37), w = hsh(cx, s * 3 + side); if (w > 0.82 && ly > 1.1 && ly < 3.4) { const f = Math.min(1, (ly - 1.1) / 1.3) * (0.5 + 0.5 * hsh(cx + 1, s)) * (1 - Math.abs((x / 0.9 + z * 0.37) - cx - 0.5) * 1.6); if (f > 0) { r *= 1 - 0.12 * f; g *= 1 - 0.17 * f; bl *= 1 - 0.27 * f; } }
    b.c[k] *= r; b.c[k + 1] *= g; b.c[k + 2] *= bl; } }
function tint(b, r, fn) { for (let i = 0; i < r.count; i++) { const k = (r.start + i) * 3, c = fn(b.p[k], b.p[k + 2]); b.c[k] *= c[0]; b.c[k + 1] *= c[1]; b.c[k + 2] *= c[2]; } }
const DOORS = [], FALLEN = [], HOLES = [], STAINS = [[], [], []];

// ---------- the fittings, the bridges past the corridors' ends, rails at the stair holes, the front step and canopy's landing
function fitShapes() { const K = kit('office_set', 'tube_light'); for (let s = 0; s < 3; s++) for (const t of LIGHTS[s]) { const hall = t.room.kind === 'hall', key = (hall ? 'h' : 'f') + s, yc = s * FH + t.ceil, tube = t.fail ? [0.12, 2.6, 0] : t.dead ? [0.1, 0, 0.02] : [2.6, 0, 0];
    // a recess in the grid: an enamelled tray lit by its own tubes, a thin white rim where it meets the tiles
    if (!hall) { boxG(bucket(key, 'trof'), t.x - 0.6, yc, t.z - 0.3, t.x + 0.6, yc + 0.13, t.z + 0.3, 0.6, { col: [0.93, 0.93, 0.9], force: t.fail ? [0.1, 1.25, 0] : t.dead ? [0.2, 0, 0.05] : [1.25, 0, 0] }); const tr = bucket(key, 'trim'); for (const [a0, b0, a1, b1] of [[-0.62, -0.32, 0.62, -0.29], [-0.62, 0.29, 0.62, 0.32], [-0.62, -0.29, -0.59, 0.29], [0.59, -0.29, 0.62, 0.29]]) boxG(tr, t.x + a0, yc - 0.008, t.z + b0, t.x + a1, yc, t.z + b1, 1, { col: [0.86, 0.86, 0.83] }); }
    if (!K) continue; const W = new M4().makeTranslation(t.x, hall ? yc - 0.11 : yc + 0.02, t.z); for (const m of K.meshes) addGeo(bucket(key, m.mat === 'lens' ? 'lens' : 'm-base'), m.geo, new M4().multiplyMatrices(W, m.M), m.mat === 'lens' ? { col: [0.92, 0.97, 1], force: tube } : { col: [0.9, 0.9, 0.88], force: hall ? undefined : t.dead ? [0.2, 0, 0.04] : tube.map(v => v * 0.7) }); } }
function stairShapes() { for (let s = 1; s < 3; s++) { const y = s * FH; for (const sx of [-1, 1]) { const key = 'h' + s, cb = bucket(key, 'conc'), rl = bucket(key, 'trim'), x0 = sx < 0 ? -FLX[0] : HX, x1 = sx < 0 ? -HX : FLX[0];
      // a slab across from the corridor's end to the landing at the back, with its edge and a rail along the hole
      boxG(cb, x0, y - 0.15, -CW - 0.02, x1, y, VZ[1] + 0.01, 0.5, { col: [0.82, 0.82, 0.8] }); flat(bucket(key, 'tile'), x0, -CW - 0.02, x1, VZ[1] + 0.01, y + 0.002, 1, 0.5, { sc: 2.4 });
      const rail = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 1.1)), M = new M4().makeRotationY(Math.atan2(-dz, dx)).setPosition(ax, y, az); boxG(rl, 0, 0.96, -0.025, l, 1.0, 0.025, 1, { M, col: COL.rail }); boxG(rl, 0, 0.45, -0.012, l, 0.48, 0.012, 1, { M, col: COL.rail }); for (let k = 0; k <= n; k++) boxG(rl, k * l / n - 0.02, 0, -0.02, k * l / n + 0.02, 0.96, 0.02, 1, { M, col: COL.rail }); };
      rail(x0, -CW - 0.03, x1, -CW - 0.03); for (const [a, b] of [[-15, -FLX[1]], [-FLX[0], -HX]]) rail(sx * a, VZ[0] + 0.03, sx * b, VZ[0] + 0.03);
      rail(sx * 14.97, VZ[1] - 0.03, sx * FLX[1], VZ[1] - 0.03); if (s === 2) rail(sx * FLX[1], VZ[1] - 0.03, sx * FLX[0], VZ[1] - 0.03); } } }
function frontShapes(g, y0) { const st = new THREE.MeshStandardMaterial({ color: 0x8a8984, roughness: 0.95 }), w = 4.6, c = bucket('h0', 'conc');
  void c; const land = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, 1.7).translate(0, -0.6, -8.85), st); land.receiveShadow = true; g.add(land); const step = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, 0.36).translate(0, -0.77, -9.88), st); step.receiveShadow = true; g.add(step); void y0; }

// ---------- the machines: what each is called, what it sounds as, and what E does to it
const ANIM = [], anim = (dur, fn) => ANIM.push({ t: 0, dur, fn }), mt = (x, y, z) => new M4().makeTranslation(x, y, z), mrx = a => new M4().makeRotationX(a), mry = a => new M4().makeRotationY(a), mrz = a => new M4().makeRotationZ(a), HIDE = new M4().makeScale(1e-5, 1e-5, 1e-5);
const THINGS = [], evt = (st, what) => emit('office', { what, kind: st.kind, at: st.o ? [st.o.pos.x, st.o.pos.y, st.o.pos.z] : null, floor: st.s });
const ease = k => k * k * (3 - 2 * k);
function line(st) { st = st || THINGS.find(t => t.kind === 'dotmatrix'); if (!st || !st.T.parts.head) return false; const T = st.T, n = ++st.n; anim(0.9, k => { const a = Math.min(1, k / 0.72), hx = k < 0.72 ? -0.13 + 0.26 * a : 0.13 - 0.26 * (k - 0.72) / 0.28; pose(T.parts.head, mt(hx, 0, 0)); pose(T.parts.platen, mrx(-((n - 1) + a) * 0.21)); pose(T.parts.paper, mt(0, (((n - 1) % 40) + a) * 0.0042, 0)); }); evt(st, 'line'); return true; }
function send(st) { st = st || THINGS.find(t => t.kind === 'fax'); if (!st || !st.T.parts.paper) return false; const f0 = st.fed || 0, f1 = f0 >= 0.149 ? 0.03 : f0 + 0.03; st.fed = f1; const d = new V3(0, 0.4, 0.92).normalize(); anim(2.4, k => { const f = f1 < f0 ? f1 * ease(k) : f0 + (f1 - f0) * ease(k); pose(st.T.parts.paper, mt(0, d.y * f, d.z * f)); }); evt(st, 'send'); return true; }
const HANDS = { hand_h: 0.25, hand_m: 0.5, hand_s: 0.833 };
function setClock(st, h, m, sec) { const p = st.T.parts; if (!p.hand_h) return; pose(p.hand_h, mrz(2 * PI * (((h % 12) + m / 60) / 12 - HANDS.hand_h))); pose(p.hand_m, mrz(2 * PI * (m / 60 - HANDS.hand_m))); pose(p.hand_s, mrz(2 * PI * (sec / 60 - HANDS.hand_s))); }
const DEF = {
  dotmatrix: { n: 'printer_dotmatrix', name: 'a dot-matrix printer', mat: 'plastic', size: 0.7, isle: 'dot matrix', un: () => 'feed a line', use: st => line(st) },
  laser: { n: 'printer_laser', name: 'a laser printer', mat: 'plastic', size: 0.85, isle: 'laser printer', un: () => 'print a page', use: st => { anim(1.8, k => pose(st.T.parts.tray, mt(0, 0, -0.04 * Math.sin(k * PI)))); evt(st, 'page'); } },
  fax: { n: 'fax', name: 'a fax machine', mat: 'plastic', size: 0.6, isle: 'fax', un: st => st.up ? 'hang up and send' : 'lift the handset', use: st => { st.up = !st.up; const up = st.up; anim(0.5, k => pose(st.T.parts.handset, up ? mt(0, 0.07 * ease(k), -0.04 * ease(k)).multiply(mrx(0.5 * ease(k))) : mt(0, 0.07 * (1 - ease(k)), -0.04 * (1 - ease(k))).multiply(mrx(0.5 * (1 - ease(k)))))); if (!up) send(st); else evt(st, 'lift'); } },
  phone: { n: 'desk_phone', name: 'a desk phone', mat: 'plastic', size: 0.45, isle: 'desk phone', un: st => st.up ? 'put the handset down' : 'lift the handset', use: st => { st.up = !st.up; const up = st.up, b = st.T.parts['button_' + (1 + (st.n++ % 6))]; anim(0.45, k => pose(st.T.parts.handset, up ? mt(0, 0.09 * ease(k), 0).multiply(mrx(0.35 * ease(k))) : mt(0, 0.09 * (1 - ease(k)), 0).multiply(mrx(0.35 * (1 - ease(k)))))); if (up && b) anim(0.3, k => pose(b, mt(0, -0.003 * Math.sin(k * PI), 0))); evt(st, up ? 'lift' : 'hang'); } },
  copier: { n: 'photocopier', name: 'a photocopier', mat: 'metal', size: 1.6, isle: 'photocopier', un: () => 'copy', use: st => { if (st.lid) { st.lid = 0; anim(0.6, k => pose(st.T.parts.lid, mrx(1.1 * (1 - ease(k))))); } anim(2.2, k => { const q = Math.max(0, (k - 0.25) / 0.75); pose(st.bar, q <= 0 || q >= 1 ? HIDE : mt(0, 0, -0.27 + 0.54 * (q < 0.6 ? q / 0.6 : 1 - (q - 0.6) / 0.4))); }); evt(st, 'copy'); } },
  computer: { n: 'computer', name: 'a computer', mat: 'plastic', size: 0.9, isle: 'computer', un: () => 'type', use: st => { anim(1.5, k => pose(st.T.parts.keys, mt(0, k < 1 && Math.sin(k * 90 + st.n) > 0.2 ? -0.0028 : 0, 0))); st.n++; evt(st, 'type'); } },
  typewriter: { n: 'typewriter_electric', name: 'an electric typewriter', mat: 'plastic', size: 0.7, isle: 'electric typewriter', un: () => 'type a line', use: st => { anim(2.6, k => pose(st.T.parts.carriage, mt(k < 0.82 ? -0.0105 * Math.floor(k / 0.82 * 17) : -0.18 * (1 - ease((k - 0.82) / 0.18)), 0, 0))); evt(st, 'type'); } },
  shredder: { n: 'shredder', name: 'a shredder', mat: 'plastic', size: 0.8, isle: 'shredder', un: () => 'feed it a sheet', use: st => { anim(2, k => pose(st.sheet, k >= 1 ? HIDE : mt(0, -0.3 * ease(Math.max(0, k - 0.15) / 0.85), 0))); evt(st, 'shred'); } },
  cooler: { n: 'water_cooler', name: 'a water cooler', mat: 'plastic', size: 1.2, isle: 'water cooler', un: () => 'draw a cup', use: st => { const ph = st.n++; anim(1.8, k => pose(st.bubble, k >= 1 ? HIDE : mt(0.02 * Math.sin(k * 19 + ph), 0.38 * ease(k), 0).multiply(new M4().makeScale(0.6 + k, 0.6 + k, 0.6 + k)))); evt(st, 'glug'); } },
  clock: { n: 'wall_clock', name: 'a wall clock', mat: 'plastic', size: 0.5, isle: 'wall clock', un: st => st.runs ? 'listen to it' : 'turn the hands on', use: st => { if (st.runs) return evt(st, 'tick'); const m0 = st.m; st.m += 5; anim(0.8, k => setClock(st, st.h, m0 + 5 * ease(k), st.sec)); evt(st, 'set'); } },
  adding: { n: 'adding_machine', name: 'an adding machine', mat: 'plastic', size: 0.5, isle: 'adding machine', un: () => 'pull the lever', use: st => { anim(0.9, k => pose(st.T.parts.lever, mrx(-0.75 * Math.sin(Math.min(1, k * 1.3) * PI)))); evt(st, 'lever'); } },
  intercom: { n: 'intercom', name: 'an intercom', mat: 'plastic', size: 0.35, isle: 'intercom', un: () => 'press to speak', use: st => { st.on = 2.2; evt(st, 'speak'); } },
  rolodex: { set: 'office_set', n: 'rolodex', name: 'a card file', mat: 'plastic', size: 0.35, isle: 'card file', un: () => 'turn the cards', use: st => { const a0 = st.a || 0; st.a = a0 + 5 + Math.random() * 3; anim(2.4, k => pose(st.T.parts.wheel, mrx(a0 + (st.a - a0) * (1 - (1 - k) * (1 - k))))); evt(st, 'cards'); } },
  vending: { set: 'office_set', n: 'vending_machine', name: 'a vending machine', mat: 'metal', size: 2.2, isle: 'vending machine', un: () => 'push the flap', use: st => { anim(1.1, k => pose(st.T.parts.flap, mrx(-0.95 * Math.sin(k * PI)))); evt(st, 'flap'); } },
  cabinet: { set: 'office_set', n: 'filing_cabinet', name: 'a filing cabinet', mat: 'metal', size: 1.5, isle: 'filing cabinet', un: st => st.open ? 'shut the drawer' : 'open a drawer', use: st => { const was = st.open; if (was) { const p = st.T.parts['drawer_' + was]; anim(0.5, k => pose(p, mt(0, 0, -0.32 * (1 - ease(k))))); st.open = 0; } else { st.open = 1 + (st.n++ % 4); const p = st.T.parts['drawer_' + st.open]; anim(0.6, k => pose(p, mt(0, 0, -0.32 * ease(k)))); } evt(st, 'drawer'); } },
  blind: { set: 'office_set', n: 'venetian_blind', name: 'a blind', mat: 'metal', size: 0.9, isle: 'venetian blind', un: () => 'tilt the slats', use: st => { const a0 = st.tilt || 0, a1 = [0.75, 1.35, 0][(st.n++) % 3]; st.tilt = a1; anim(0.9, k => { st.ang = a0 + (a1 - a0) * ease(k); DIRTY.add(st.T.parts.slats); }); evt(st, 'slats'); } },
  chair: { set: 'office_set', n: 'office_chair', name: 'an office chair', mat: 'plastic', size: 1, isle: 'office chair', un: () => 'push it', use: st => push(st) },
};
// a chair given a push: it rolls the way you face until something stops it, and its seat goes round
function push(st) { const [lx, lz] = toL(P.x - Math.sin(P.yaw), P.z - Math.cos(P.yaw)), [px, pz] = toL(P.x, P.z), d = Math.hypot(lx - px, lz - pz) || 1, dx = (lx - px) / d, dz = (lz - pz) / d, y = st.s * FH; let go = 0; for (let k = 1; k <= 8; k++) { const t = k * 0.1, x = st.x + dx * t, z = st.z + dz * t, c = gcell(x, z); if (c < 0 || GRID[st.s][c] || isNaN(floorUnder(x, z, y))) break; go = t; }
  const x0 = st.x, z0 = st.z, s0 = st.spin, sp = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2.5), W = new M4().makeRotationY(st.T.yaw).setPosition(st.T.at[0], st.T.at[1], st.T.at[2]), Wi = new M4().copy(W).invert(); st.x += dx * go; st.z += dz * go; st.spin += sp; const x1 = st.x, z1 = st.z;
  anim(1.3, k => { const e = 1 - (1 - k) * (1 - k), x = x0 + (x1 - x0) * e, z = z0 + (z1 - z0) * e, M = new M4().multiplyMatrices(Wi, mt(x, st.T.at[1], z).multiply(mry(st.T.yaw + (s0 + sp * e) * 0.25))); poseWhole(st.T, M, { seat: mry((s0 + sp * e) * 0.75) }); st.o.pos.copy(wpos(x, y + 0.6, z)); }); evt(st, 'roll'); }
// the slats of a blind turned each about its own length: which slat each point is on is found once, from where the points lie
function slatsOf(pc) { for (const r of pc.ranges) { const n = r.count, ys = []; for (let i = 0; i < n; i++) ys.push([r.base[i * 3 + 1], i]); ys.sort((a, b) => a[0] - b[0]); const cl = new Float32Array(n), cz = new Float32Array(n); let g0 = 0; for (let i = 1; i <= n; i++) { if (i === n || ys[i][0] - ys[i - 1][0] > 0.006) { let my = 0, mz = 0; for (let j = g0; j < i; j++) { my += ys[j][0]; mz += r.base[ys[j][1] * 3 + 2]; } my /= i - g0; mz /= i - g0; for (let j = g0; j < i; j++) { cl[ys[j][1]] = my; cz[ys[j][1]] = mz; } g0 = i; } } r.cy = cl; r.cz = cz; } }
function slatWrite(pc, a) { const c = Math.cos(a), s = Math.sin(a), M = new M4().multiplyMatrices(pc.W0, pc.pose); for (const r of pc.ranges) { const g = r.b.geo; if (!g) continue; const arr = g.attributes.position.array; for (let i = 0; i < r.count; i++) { const by = r.base[i * 3 + 1] - r.cy[i], bz = r.base[i * 3 + 2] - r.cz[i]; _v.set(r.base[i * 3], r.cy[i] + by * c - bz * s, r.cz[i] + by * s + bz * c).applyMatrix4(M); const j = (r.start + i) * 3; arr[j] = _v.x; arr[j + 1] = _v.y; arr[j + 2] = _v.z; } g.attributes.position.addUpdateRange(r.start * 3, r.count * 3); g.attributes.position.needsUpdate = true; } }
// one machine stood in a room: its shapes, any small moving thing it needs of its own, and the thing you strike and use
function mach(kind, s, x, y, z, yaw, o) { o = o || {}; const D = DEF[kind], key = (o.hall ? 'h' : 'f') + s, T = place(key, D.set || 'office_machines', D.n, x, y, z, yaw, { whole: kind === 'chair', foot: o.foot, block: o.block, col: o.col, screen: o.screen, tilt: o.tilt }); if (!T) return null;
  const st = { kind, T, s, x, z, n: 0, spin: 0 }, sz = T.size, W = new M4().makeRotationY(yaw).setPosition(x, y, z);
  if (kind === 'copier') { const g = new THREE.BoxGeometry(0.62, 0.004, 0.035); st.bar = piece(new M4().multiplyMatrices(W, mt(0, sz.y - 0.075, 0)), [range(bucket(key, 'lens'), g, new M4().multiplyMatrices(W, mt(0, sz.y - 0.075, 0)), { col: [0.75, 1, 0.82], force: [3.2, 0, 0] })]); pose(st.bar, HIDE); }
  if (kind === 'shredder') { const g = new THREE.BoxGeometry(0.21, 0.29, 0.003).translate(0, 0.145, 0); st.sheet = piece(new M4().multiplyMatrices(W, mt(0, sz.y - 0.02, 0)), [range(bucket(key, 'trim'), g, new M4().multiplyMatrices(W, mt(0, sz.y - 0.02, 0)), { col: [0.92, 0.92, 0.88] })]); pose(st.sheet, HIDE); }
  if (kind === 'cooler') { const g = new THREE.SphereGeometry(0.022, 8, 6); st.bubble = piece(new M4().multiplyMatrices(W, mt(0, 1.04, 0.02)), [range(bucket(key, 'lens'), g, new M4().multiplyMatrices(W, mt(0, 1.04, 0.02)), { col: [0.75, 0.85, 0.95], force: [0.7, 0, 0.1] })]); pose(st.bubble, HIDE); }
  if (kind === 'intercom') { const g = new THREE.BoxGeometry(0.014, 0.014, 0.006); st.led = range(bucket(key, 'lens'), g, new M4().multiplyMatrices(W, mt(0.05, sz.y * 0.82, -sz.z / 2 - 0.002)), { col: [1, 0.3, 0.25], force: [0.12, 0, 0] }); }
  if (kind === 'blind') { const pc = T.parts.slats; if (pc) { slatsOf(pc); pc.custom = () => slatWrite(pc, st.ang || 0); } }
  if (kind === 'chair') { st.x = x; st.z = z; }
  if (kind === 'clock') { st.runs = !!o.runs; st.h = o.h === undefined ? Math.floor(Math.random() * 12) : o.h; st.m = Math.floor(Math.random() * 60); st.sec = Math.floor(Math.random() * 60); setClock(st, st.h, st.m, st.sec); }
  const hy = kind === 'clock' || kind === 'intercom' ? sz.y * 0.5 : kind === 'blind' ? 0.9 : Math.min(1.2, sz.y * 0.7);
  st.o = addObj({ name: D.name, mat: D.mat, size: D.size, pos: wpos(x, y + hy, z), r: Math.max(0.2, Math.min(0.6, Math.max(sz.x, sz.z) * 0.55)), verbs: 'sr', far: 2.8, isle: D.isle, use: () => D.use(st), get useName() { return D.un(st); } });
  st.o.ofs = s; st.o.room = roomAt(s, x, z).id; st.o.far0 = 2.8; st.o.kind = kind; THINGS.push(st); return st; }

// ---------- furnishing. Desks in back-to-back pairs with a fabric screen between, in the open rooms; one desk to an office; the lobby's counter and bench. Not every desk has its chair
const ON_DESK = ['computer', 'phone', 'computer', 'typewriter', 'phone', 'adding', 'rolodex', null, 'phone', null, 'fax', 'dotmatrix', 'laser'];
function desk(s, x, z, yaw, R, items, o) { o = o || {}; const key = 'f' + s, y = s * FH, d = place(key, 'office_set', 'desk_steel', x, y, z, yaw, { col: o.col }); if (!d) return null; const top = y + d.size.y, at = (lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
  Object.assign(addObj({ name: 'a steel desk', mat: 'metal', size: 1.8, pos: wpos(x, y + 0.6, z), r: 0.75, verbs: 'sr', far: 2.6, isle: 'steel desk' }), { ofs: s, room: roomAt(s, x, z).id, far0: 2.6 });
  if (R() < (o.chair === undefined ? (low ? 0.45 : 0.68) : o.chair)) { const [cx, cz] = at((R() - 0.5) * 0.3, -0.62 - R() * 0.35); mach('chair', s, cx, y, cz, yaw + PI + (R() - 0.5) * 1.2, { foot: false, block: false }); }
  let k = 0; for (const it of items) { if (!it || (!o.lit && BUD[it] !== undefined && BUD[it]-- <= 0)) { k++; continue; } const [lx, lz] = [[-0.42, 0.06], [0.45, -0.05], [0.05, 0.1]][k++ % 3], [ix, iz] = at(lx, lz); { const iy = yaw + (it === 'computer' && o.lit ? 0 : (R() - 0.5) * 0.3); if (it === 'computer' && o.lit) SCREENS.yaw = iy; mach(it, s, ix, top, iz, iy, { foot: false, block: false, screen: it === 'computer' && o.lit ? (SCREENS.list = []) : null }); } }
  SPOTS.push({ s, x: at(0.15, 0.2)[0], y: top, z: at(0.15, 0.2)[1], on: 'desk' }); return d; }
const SPOTS = [], SCREENS = { list: null };
// how many of the heavier machines a floor may have (a keyboard alone is thousands of triangles)
let BUD = {};
function furnish(s, R) { const y = s * FH, key = 'f' + s; BUD = { computer: low ? 2 : 4, typewriter: low ? 1 : 2, phone: low ? 4 : 6, fax: 1, dotmatrix: 1, laser: 1, adding: 2, rolodex: 2, intercom: low ? 1 : 2, clock: 2 };
  for (const rm of ROOMS[s]) { const sd = Math.sign(rm.z0 + rm.z1);
    if (rm.kind === 'open') { const rows = low ? [3.25] : [3.25, 6.3]; for (const zr of rows) { let x0 = rm.x0 + 0.7, x1 = rm.x1 - 0.7; if (sd > 0 && zr < 3.6 && rm.x1 > 0) x1 = Math.min(x1, -3.3); const n = Math.min(low ? 2 : 9, Math.max(0, Math.floor((x1 - x0 + 1.1) / 4.35))), w = n * 4.35 - 1.1; let px = x0 + (x1 - x0 - w) / 2 + 1.62;
        for (let p = 0; p < n; p++, px += 4.35) { const zc = sd * zr; for (const dx of [-0.81, 0.81]) { for (const side of [-1, 1]) { const zz = zc - side * sd * 0.43, yaw = (side * sd > 0 ? 0 : PI), lit = s === 2 && sd > 0 && p === 0 && zr === rows[rows.length - 1] && dx < 0 && side < 0; desk(s, px + dx, zz, yaw, R, lit ? ['computer', 'phone'] : [ON_DESK[(R() * ON_DESK.length) | 0], R() < 0.5 ? 'phone' : null], { lit }); }
            place(key, 'office_set', 'cubicle_panel', px + dx, y, zc, 0, { block: true }); } for (const ex of [-1.66, 1.66]) place(key, 'office_set', 'cubicle_panel', px + ex, y, zc, PI / 2, { block: true }); } }
      // along the wall to the corridor: cabinets in front of the panels of wall; a copier, a cooler, a clock
      const zw = sd * (CO + 0.3); let c = 0; for (let i = -6; i <= 6; i++) { const [o0, o1] = opening(i), mx = (o0 + o1) / 2; if (mx < rm.x0 + 0.4 || mx > rm.x1 - 0.4 || fillAt(s, sd, i) !== 'i' || (sd > 0 && Math.abs(mx) < 2.9)) continue; const k = c++ % 4; if (k === 1) mach('copier', s, mx, y, sd * (CO + 0.42), sd > 0 ? PI : 0); else if (k === 3) mach('cooler', s, mx, y, sd * (CO + 0.33), sd > 0 ? PI : 0); else mach('cabinet', s, mx, y, zw, sd > 0 ? PI : 0); }
      if (BUD.clock-- > 0) mach('clock', s, (rm.x0 + rm.x1) / 2 + 0.6, y + 2.05, sd * (CO + 0.016), sd > 0 ? PI : 0, { foot: false });
      if (!low) for (let x = Math.ceil((rm.x0 + 1) / 2) * 2; x < rm.x1 - 0.9; x += 2) if (R() < 0.45) mach('blind', s, x, y + CER - 1.55, sd * 7.9, sd > 0 ? PI : 0, { foot: false, tilt: R() < 0.2 ? (R() - 0.5) * 0.05 : 0 });
      if (sd > 0 || rm.x0 > -2) mach('shredder', s, rm.x1 - 0.5, y, sd * (WIN - 0.45), sd > 0 ? PI : 0); }
    else if (rm.kind === 'cell') { const cx = (rm.x0 + rm.x1) / 2 + (R() - 0.5) * 0.4, zz = sd * (WIN - 1.55); desk(s, cx, zz, sd > 0 ? PI : 0, R, [R() < 0.5 ? 'typewriter' : 'computer', 'phone', R() < 0.5 ? 'adding' : 'rolodex'], { chair: 0.9 });
      const dr = DOORS.find(d => d.s === s && d.sd === sd && d.x > rm.x0 && d.x < rm.x1), cxs = dr ? (dr.x - rm.x0 > rm.x1 - dr.x ? rm.x0 + 0.42 : rm.x1 - 0.42) : R() < 0.5 ? rm.x0 + 0.42 : rm.x1 - 0.42; mach('cabinet', s, cxs, y, sd * (CO + 0.45), cxs < cx ? -PI / 2 : PI / 2); SPOTS.push({ s, x: cxs, y: y + 0.55, z: sd * (CO + 0.45), on: 'drawer' });
      for (let x = Math.ceil((rm.x0 + 0.95) / 2) * 2; x < rm.x1 - 0.9; x += 2) mach('blind', s, x, y + CER - 1.55, sd * 7.9, sd > 0 ? PI : 0, { foot: false });
      const door = DOORS.find(d => d.s === s && d.sd === sd && d.x > rm.x0 && d.x < rm.x1); if (door && BUD.intercom-- > 0) mach('intercom', s, door.x + (door.x - rm.x0 > 1.2 ? -0.75 : 0.75), y + 1.35, sd * (CO + 0.008), sd > 0 ? PI : 0, { foot: false }); }
    else if (rm.kind === 'lobby') { desk(s, -1.62, -3.9, PI, R, ['computer', 'phone'], { chair: 1 }); place(key, 'office_set', 'waiting_bench', -2.45, y, -5.2, PI / 2, {}); mach('vending', s, 2.38, y, -6.6, -PI / 2); mach('clock', s, -2.9 + 0.076, y + 2.1, -4.4, PI / 2, { foot: false, runs: true }); mach('cooler', s, 2.5, y, -4.6, -PI / 2); } }
  // the lift's lobby in the corridor: a bench against the wall facing the lift
  place(key, 'office_set', 'waiting_bench', 2.18, y, -CW + 0.29, PI, {});
  mach('clock', s, -6.7, y + 2.0, -CW + 0.016, PI, { foot: false, h: [7, 3, 11][s] });
  // the stair halls: an extinguisher by each corridor's end, a vending machine on the ground floor's south landing
  for (const sx of [-1, 1]) place('h' + s, 'office_set', 'fire_extinguisher', sx * 12.45, y, 3.4, sx * PI / 2, {}); if (s === 0) mach('vending', s, -14.45, y, 4.2, PI / 2, { hall: 1 }); if (s === 1) mach('cooler', s, 14.6, y, 3.5, -PI / 2, { hall: 1 });
  // fallen tiles: on the floor below their holes, one face down, one on its edge against what is near
  for (const f of FALLEN.filter(f => f.s === s)) { const T = place((roomAt(s, f.x, f.z).kind === 'hall' ? 'h' : 'f') + s, 'office_set', 'ceiling_tile', f.x + f.dx, y + 0.008, f.z + f.dz, f.yaw, { foot: false, block: false, tilt: 0.015 }); if (!T) continue;
    const o = addObj({ name: 'a fallen ceiling tile', mat: 'cardboard', size: 0.6, pos: wpos(f.x + f.dx, y + 0.05, f.z + f.dz), r: 0.35, verbs: 'sr', far: 2.6, isle: 'ceiling tile' }); Object.assign(o, { ofs: s, room: roomAt(s, f.x, f.z).id, far0: 2.6 }); } }

// ---------- the lift: a car of brushed steel lit green-white from its ceiling, its own doors sliding with the landing's, a panel of three buttons; a call button by each landing door
const CAR = { g: null, doors: [], btn: [], panel: null, calls: [] }, LGREEN = [0.3, 0, 0];
function liftShapes() { const b = bucket('lift', 'trim'), ln = bucket('lift', 'lens'), f = (x0, y0, z0, x1, y1, z1, col, force) => boxG(b, x0, y0, z0, x1, y1, z1, 0.6, { col, force: force || LGREEN }), steel = [0.5, 0.6, 0.52], dark = [0.12, 0.13, 0.12];
  f(-1.06, -0.12, 1.14, 1.06, 0.005, 3.32, dark); f(-1.06, 0.005, 3.28, 1.06, 2.32, 3.32, steel); for (const sx of [-1, 1]) { f(sx < 0 ? -1.08 : 1.04, 0.005, 1.14, sx < 0 ? -1.04 : 1.08, 2.32, 3.32, steel); f(sx < 0 ? -1.05 : 0.95, 0.005, 1.14, sx < 0 ? -0.95 : 1.05, 2.32, 1.18, steel); }
  f(-1.06, 2.32, 1.14, 1.06, 2.42, 3.32, [0.3, 0.33, 0.31], [0.4, 0, 0]); f(-0.95, 2.1, 1.14, 0.95, 2.32, 1.18, steel); boxG(ln, -0.7, 2.305, 1.5, 0.7, 2.315, 3.0, 1, { col: [0.7, 1, 0.78], force: [1.9, 0, 0] });
  f(-0.9, 0.9, 3.2, 0.9, 0.94, 3.24, [0.7, 0.72, 0.7]); f(0.96, 0.95, 1.3, 1.03, 1.45, 1.52, [0.2, 0.21, 0.2]); for (let k = 0; k < 3; k++) CAR.btn.push(boxG(ln, 0.955, 1.05 + k * 0.12, 1.37, 0.962, 1.09 + k * 0.12, 1.43, 1, { col: [1, 0.95, 0.8], force: [0.25, 0, 0] }));
  for (const sx of [-1, 1]) { const g = new THREE.BoxGeometry(0.95, 2.08, 0.025).translate(sx * 0.475, 1.045, 0), M = mt(0, 0.005, 1.165); CAR.doors.push(piece(M, [range(b, g, M, { col: steel, force: LGREEN })])); } }
function callShapes() { for (let s = 0; s < 3; s++) { const key = 'f' + s, y = s * FH; boxG(bucket(key, 'trim'), 1.16, y + 1.0, CW - 0.008, 1.28, y + 1.24, CW, 1, { col: [0.62, 0.62, 0.6] }); CAR.calls.push(boxG(bucket(key, 'lens'), 1.2, y + 1.09, CW - 0.014, 1.24, y + 1.13, CW - 0.008, 1, { col: [1, 0.9, 0.7], force: [0.2, 0, 0] })); } }
function liftCall(s) { emit('lift', { e: 'call', floor: s }); if (CAR.calls[s]) glow(CAR.calls[s], [2.4, 0, 0]); if (LIFT.phase === 'idle' && LIFT.at === s) return liftOpen(); if (!LIFT.q.includes(s)) LIFT.q.push(s); return true; }
function liftOpen() { LIFT.phase = 'opening'; emit('lift', { e: 'open', floor: LIFT.at }); if (CAR.calls[LIFT.at]) glow(CAR.calls[LIFT.at], [0.2, 0, 0]); return true; }
function liftGo(s) { if (s === LIFT.at && LIFT.phase !== 'move') return liftOpen(); if (!LIFT.q.includes(s)) LIFT.q.push(s); if (LIFT.phase === 'open') LIFT.hold = 0; return true; }
function updateLift(dt) { const L0 = LIFT; if (L0.phase === 'opening') { L0.open = Math.min(1, L0.open + dt / 1.6); if (L0.open >= 1) { L0.phase = 'open'; L0.hold = 6; } }
  else if (L0.phase === 'open') { L0.hold -= dt; const [px, pz] = toL(P.x, P.z), inCar = OF.inside && Math.abs(px) < 1.1 && pz > 0.98 && pz < 3.3; if (L0.hold <= 0 && !(inCar && !L0.q.length) && !(pz > 0.9 && pz < 1.2 && Math.abs(px) < 1)) L0.phase = 'closing'; }
  else if (L0.phase === 'closing') { L0.open = Math.max(0, L0.open - dt / 1.6); if (L0.open <= 0) L0.phase = 'idle'; }
  else if (L0.phase === 'idle' && L0.q.length) { const n = L0.q.shift(); if (n === L0.at) liftOpen(); else { L0.to = n; L0.phase = 'move'; L0.v = 0; emit('lift', { e: 'move', floor: L0.at, to: n }); } }
  else if (L0.phase === 'move') { const ty = L0.to * FH, d = ty - L0.y, dir = Math.sign(d); L0.v = Math.min(1.0, L0.v + dt * 0.8, Math.sqrt(Math.abs(d) * 1.4) + 0.05); L0.y += dir * Math.min(Math.abs(d), L0.v * dt); L0.at = -1; if (Math.abs(ty - L0.y) < 1e-3) { L0.y = ty; L0.at = L0.to; emit('lift', { e: 'arrive', floor: L0.at }); liftOpen(); } }
  if (CAR.g) CAR.g.position.y = L0.y; const k = ease(L0.open); CAR.doors.forEach((d, i) => pose(d, mt((i ? 1 : -1) * 0.9 * k, 0, 0))); LDOORS.forEach((d, i) => { const s = i >> 1, on = s === L0.at ? k : 0; d.position.x = (i % 2 ? 1 : -1) * 0.9 * on; });
  CAR.btn.forEach((r, i) => { const lit = L0.phase === 'move' && L0.to === i; if (r.lit !== lit) { r.lit = lit; glow(r, lit ? [2.4, 0, 0] : [0.25, 0, 0]); } }); }
const LDOORS = [];

// ---------- the screen that is on: a walk down this corridor drawn as a computer of 1994 would, 160 by 120, twelve pictures a second, the figure always walking away; it stops when you do
const SCR = { rt: null, scene: null, cam: null, fig: null, mixer: null, z: 0, acc: 0, frames: 0, mesh: null, at: null, buf: null };
function miniCorridor() { if (SCR.scene) return; const sc = new THREE.Scene(), pos = [], col = [], c = new THREE.Color(), L0 = 34, Wd = 0.92, H = 2.5, sun = new V3(0.3, 0.8, 0.5).normalize();
  const quad = (a, b, cc, d, hex) => { const n = new V3().subVectors(b, a).cross(new V3().subVectors(d, a)).normalize(), k = 0.55 + 0.45 * Math.abs(n.dot(sun)); c.set(hex).multiplyScalar(k); for (const p of [a, b, cc, a, cc, d]) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); } };
  for (let z = 0; z > -L0; z -= 1.9) { const z1 = z - 1.9, door = Math.round(-z / 1.9) % 2 === 1; quad(new V3(-Wd, 0, z), new V3(Wd, 0, z), new V3(Wd, 0, z1), new V3(-Wd, 0, z1), '#2e3747'); quad(new V3(-Wd, H, z1), new V3(Wd, H, z1), new V3(Wd, H, z), new V3(-Wd, H, z), '#8f8f88');
    for (const sx of [-1, 1]) { const x = sx * Wd, a = new V3(x, 0, sx < 0 ? z1 : z), b = new V3(x, 0, sx < 0 ? z : z1); if (door) { const m0 = z - 0.45, m1 = z - 1.4; quad(new V3(x, 0, sx < 0 ? m1 : m0), new V3(x, 0, sx < 0 ? m0 : m1), new V3(x, 2.05, sx < 0 ? m0 : m1), new V3(x, 2.05, sx < 0 ? m1 : m0), '#5f6a74'); }
      quad(a, b, new V3(x, door ? 0.0 : H, b.z), new V3(x, door ? 0.0 : H, a.z), '#a49c84'); if (door) { quad(new V3(x, 2.05, a.z), new V3(x, 2.05, b.z), new V3(x, H, b.z), new V3(x, H, a.z), '#a49c84'); for (const [p0, p1] of [[z, z - 0.45], [z - 1.4, z1]]) quad(new V3(x, 0, sx < 0 ? p1 : p0), new V3(x, 0, sx < 0 ? p0 : p1), new V3(x, 2.05, sx < 0 ? p0 : p1), new V3(x, 2.05, sx < 0 ? p1 : p0), '#a49c84'); } } }
  for (let z = -1.8; z > -L0; z -= 3.6) quad(new V3(-0.15, H - 0.01, z + 0.6), new V3(0.15, H - 0.01, z + 0.6), new V3(0.15, H - 0.01, z - 0.6), new V3(-0.15, H - 0.01, z - 0.6), '#f2f6f6');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); sc.add(m); sc.background = new THREE.Color(0x05070a); sc.fog = new THREE.Fog(0x05070a, 0.075, 0);
  SCR.scene = sc; SCR.cam = new THREE.PerspectiveCamera(58, 4 / 3, 0.1, 60); SCR.rt = new THREE.WebGLRenderTarget(160, 120, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true }); SCR.buf = new Uint8Array(160 * 120 * 4);
  const fig = model('office_screen_figure', [0.6, 1.87, 0.27]); SCR.fig = fig; sc.add(fig); fig.ready.then(() => { fig.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ vertexColors: !!o.geometry.attributes.color, color: 0xb7a58c }); o.frustumCulled = false; } }); const clip = (fig.clips || []).find(c => /walk/i.test(c.name)) || (fig.clips || [])[0]; if (clip) { SCR.mixer = new THREE.AnimationMixer(fig); SCR.mixer.clipAction(clip).play(); } }); }
function screenMesh(list, root) { if (!list || !list.length) return; miniCorridor(); const pos = [], uv = [], n = new V3(), v = new V3(), all = []; for (const { geo, M } of list) { const p = geo.attributes.position, ix = geo.index, nt = ix ? ix.count : p.count; for (let i = 0; i < nt; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(M); all.push(v.clone()); } }
  n.set(-Math.sin(SCREENS.yaw || 0), 0, -Math.cos(SCREENS.yaw || 0)); const rt = new V3(0, 1, 0).cross(n).normalize(), us = all.map(p => p.dot(rt)), vs = all.map(p => p.y), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  all.forEach((p, i) => { pos.push(p.x + n.x * 0.0015, p.y + n.y * 0.0015, p.z + n.z * 0.0015); uv.push((us[i] - u0) / (u1 - u0 || 1), (vs[i] - v0) / (v1 - v0 || 1)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: SCR.rt.texture, color: new THREE.Color(0.95, 1.05, 1.0).multiplyScalar(1.15) })); m.name = 'office screen'; root.add(m); SCR.mesh = m; SCR.n = n.clone(); SCR.at = all.reduce((a, p) => a.add(p), new V3()).multiplyScalar(1 / all.length); SCR.z = 0; drawScreen(0.1); }
function drawScreen(step) { if (!SCR.rt) return; SCR.z -= 1.15 * step; if (SCR.z < -26) SCR.z = 0; if (SCR.mixer) SCR.mixer.update(step); SCR.fig.position.set(0.12 * Math.sin(SCR.z * 0.4), 0, SCR.z); SCR.fig.rotation.y = 0; SCR.cam.position.set(0.15, 1.55, SCR.z + 2.6); SCR.cam.lookAt(0, 1.2, SCR.z - 6);
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(SCR.rt); renderer.render(SCR.scene, SCR.cam); renderer.setRenderTarget(was); SCR.frames++; }
const screenSum = () => { if (!SCR.rt) return -1; renderer.readRenderTargetPixels(SCR.rt, 0, 0, 160, 120, SCR.buf); let s = 0; for (let i = 0; i < SCR.buf.length; i += 4) s += SCR.buf[i] * 3 + SCR.buf[i + 1] * 7 + SCR.buf[i + 2] * 11 + (i % 97) * SCR.buf[i + 1]; return s; };

// ---------- the failing tube: mostly on; now and then it stutters, sometimes it goes out a while. Never the same twice
const FL = { on: 1, mode: 'steady', left: 2.5, tog: 0 };
function flicker(dt) { FL.left -= dt; if (FL.mode === 'steady') { FL.on = 1; if (FL.left <= 0) { FL.mode = 'burst'; FL.left = 0.35 + Math.random() * 1.4; FL.tog = 0; } }
  else if (FL.mode === 'burst') { FL.tog -= dt; if (FL.tog <= 0) { FL.on = FL.on ? 0 : 1; FL.tog = (FL.on ? 0.02 : 0.03) + Math.random() * (FL.on ? 0.14 : 0.09); } if (FL.left <= 0) { if (Math.random() < 0.4) { FL.mode = 'dark'; FL.on = 0; FL.left = 0.25 + Math.random() * 1.8; } else { FL.mode = 'steady'; FL.left = 1.2 + Math.random() * 5.5; } } }
  else if (FL.left <= 0) { FL.mode = 'burst'; FL.left = 0.2 + Math.random() * 0.6; FL.tog = 0; } OF.flicker = FL.on; return FL.on; }

// ---------- the sound world's walls (as boxes, a doorway being a gap), and the one zone that tells the feet, the ears and the weather where they are
function soundWalls() { const out = []; for (let s = 0; s < 3; s++) { const y = OF.y0 + s * FH; for (const r of WR[s]) { const w = rectW(r[0], r[1], r[2], r[3]); out.push([w[0], w[1], w[2], w[3], y, y + SOF]); } for (const sx of [-1, 1]) { const w = rectW(sx < 0 ? -15.1 : 14.9, -8, sx < 0 ? -14.9 : 15.1, 8); out.push([w[0], w[1], w[2], w[3], y, y + FH]); } }
  for (let s = 1; s <= 3; s++) { const y = OF.y0 + s * FH; for (const r of [[-HX, -8, HX, 8], [-15, -8, -HX, VZ[0]], [-15, VZ[1], -HX, 8], [HX, -8, 15, VZ[0]], [HX, VZ[1], 15, 8]]) { if (s === 3 && r[0] !== -HX) { const w = rectW(r[0], -8, r[2], 8); out.push([w[0], w[1], w[2], w[3], y - 0.2, y]); continue; } const w = rectW(...r); out.push([w[0], w[1], w[2], w[3], y - 0.15, y]); } } return out; }
const ZONE = { x0: 0, z0: 0, x1: 0, z1: 0, get indoor() { return OF.inside ? 1 : 0; }, get y() { const [x, z] = toL(P.x, P.z); return OF.y0 + floorUnder(x, z, P.y - OF.y0); }, get ground() { const k = OF.room ? OF.room.kind : 'out'; return k === 'hall' || k === 'out' ? 'stone' : k === 'lift' ? 'metal' : 'earth'; },
  get kind() { return OF.room && OF.room.kind !== 'hall' && OF.room.kind !== 'lift' ? 'carpet' : 'concrete'; }, get size() { return AIR[OF.room ? OF.room.kind : 'out'][0]; }, get damp() { return AIR[OF.room ? OF.room.kind : 'out'][1]; }, get wet() { return AIR[OF.room ? OF.room.kind : 'out'][2]; }, get h() { return AIR[OF.room ? OF.room.kind : 'out'][3]; },
  get name() { return OF.room ? NAMES[OF.room.kind] : 'the office steps'; } };
// what you can strike that is the building itself: walls, doors, fittings, ceilings, windows
function buildingThings() { const tag = (o, s, x, z) => Object.assign(o, { ofs: s, room: roomAt(s, x, z).id, far0: o.far }), A0 = (n, mat, size, s, x, y, z, r, isle, far) => tag(addObj({ name: n, mat, size, pos: wpos(x, s * FH + y, z), r, verbs: 'sr', far: far || 3, isle }), s, x, z);
  for (let s = 0; s < 3; s++) { for (const sd of [-1, 1]) for (let x = -10.5; x <= 10.6; x += 4.2) { A0('a corridor wall', 'concrete', 3, s, x, 1.3, sd * (CW - 0.05), 0.8, 'plasterboard partition'); }
    for (const d of DOORS) if (d.s === s) A0(d.double ? 'double doors' : 'a door', 'wood', 2.2, s, d.x, 1.1, d.sd * (d.open ? CO + 0.25 : (CW + CO) / 2), 0.55, 'office door');
    for (const t of LIGHTS[s]) if (t.room.kind === 'corr' || t.room.kind === 'hall' || Math.random() < 0.35) A0('a light fitting', 'metal', 0.8, s, t.x, t.ceil - 0.06, t.z, 0.4, 'fluorescent fitting', 2.2);
    for (const rm of ROOMS[s]) { if (!['open', 'cell', 'lobby'].includes(rm.kind)) continue; const sd = Math.sign(rm.z0 + rm.z1), mx = (rm.x0 + rm.x1) / 2; A0('the ceiling', 'tile', 3, s, mx, CER, (rm.z0 + rm.z1) / 2, 1.2, 'ceiling tile', 1.6); A0('a window', 'glass', 2.5, s, mx, 1.9, sd * 7.9, 0.8, 'plate glass'); A0('a partition', 'concrete', 2.6, s, rm.x0 + 0.1, 1.3, (rm.z0 + rm.z1) / 2, 0.7, 'plasterboard partition'); }
    A0('the ceiling', 'tile', 2, s, 5, CEC, 0, 1, 'ceiling tile', 1.3); A0('the lift doors', 'metal', 2.4, s, 0, 1.1, CW - 0.03, 0.7, 'lift door');
    const cb = A0('the lift button', 'metal', 0.3, s, 1.22, 1.11, CW - 0.03, 0.15, 'lift button', 2.2); cb.use = () => liftCall(s); cb.useName = 'call the lift'; cb.pri = 0.3;
    for (const sx of [-1, 1]) A0('a concrete stair', 'concrete', 3, s, sx * 13.6, 0.4, -2.5, 1, 'concrete stair'); }
  const pn = addObj({ name: "the lift's buttons", mat: 'metal', size: 0.4, pos: wpos(0.96, 1.25, 1.41), r: 0.18, verbs: 'sr', far: 1.8, isle: 'lift panel', use: () => liftGo(LIFT.at >= 2 ? 0 : LIFT.at < 0 ? LIFT.to : LIFT.at + 1), get useName() { return LIFT.at >= 2 ? 'go down to the ground' : 'go up a floor'; } }); Object.assign(pn, { ofs: -2, far0: 1.8, car: 1, pri: 0.3 }); CAR.panel = pn;
  const ex = addObj({ name: "the office's wall", mat: 'concrete', size: 4, pos: wpos(4, 1.5, -8.3), r: 3, verbs: 'sr', far: 3.4, isle: 'concrete panel' }); Object.assign(ex, { ofs: -1, far0: 3.4 }); }

// ---------- the part
const S = { root: null, shell: null, objs: [] }, VIS = { key: '' };
function reset() { BK.clear(); KIT.clear(); PIECES.length = 0; DIRTY.clear(); THINGS.length = 0; BLOCK.length = 0; BLOCKL.length = 0; DOORS.length = 0; FALLEN.length = 0; HOLES.length = 0; SPOTS.length = 0; ANIM.length = 0; LDOORS.length = 0; STAND.length = 0; CAR.doors = []; CAR.btn = []; CAR.calls = []; SCREENS.list = null; SCR.mesh = null; FOOT = [[], [], []]; for (const g of GRID) g.fill(0); for (const r of ROOMS.flat()) r.lit = 0; OF.ready = false; OF.last = null; VIS.key = ''; }
function sliceShell(m) { const v = [new V3(), new V3(), new V3()], inv = new M4().copy(m.matrixWorld).invert(); m.traverse(c => { if (!c.isMesh) return; let q = c, ok = false; while (q) { if (/office_shell_mesh/.test(q.name)) ok = true; q = q.parent; } if (!ok) return; const g = c.geometry, p = g.attributes.position, ix = g.index, Mr = new M4().multiplyMatrices(inv, c.matrixWorld), nt = ix ? ix.count / 3 : p.count / 3;
  for (let s = 0; s < 3; s++) { const h = s * FH + 1.0; for (let t = 0; t < nt; t++) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix.getX(t * 3 + k) : t * 3 + k).applyMatrix4(Mr); const q2 = []; for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if ((a.y - h) * (b.y - h) < 0) { const u = (h - a.y) / (b.y - a.y); q2.push([a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u]); } }
      if (q2.length !== 2) continue; const mx = (q2[0][0] + q2[1][0]) / 2, mz = (q2[0][1] + q2[1][1]) / 2, ax = Math.abs(mx); if (ax > FLX[0] - 0.06 && ax < FLX[1] + 0.06 && mz < FZ[0] + 0.06 && mz > FZ[1] - 0.06) continue; gline(s, q2[0][0], q2[0][1], q2[1][0], q2[1][1]); } } }); }
part({ name: 'office', at: B.at, r: 40,
  async build(g) { reset(); const R = L.rng(4404), r = B.rect; OF.y0 = Math.max(groundH(B.at[0], B.at[1]), groundH(r[0], r[1]), groundH(r[2], r[1]), groundH(r[0], r[3]), groundH(r[2], r[3])) + 0.03;
    const root = new THREE.Group(); root.position.set(B.at[0], OF.y0, B.at[1]); root.rotation.y = B.face; g.add(root); S.root = root; root.updateMatrixWorld(true);
    { const ft = new THREE.Mesh(new THREE.BoxGeometry(30.0, 1.6, 16.2).translate(0, -0.81, 0), new THREE.MeshStandardMaterial({ color: 0x6b6b64, roughness: 0.95 })); ft.receiveShadow = true; root.add(ft); frontShapes(root, OF.y0); }
    await Promise.all(['office_shell', 'office_set', 'office_machines', 'office_screen_figure'].map(askModel)); await rest();
    const sh = model('office_shell', [30.2, 11.06, 18.3], { wx: 1 }); S.shell = sh; root.add(sh); await sh.ready; sh.updateMatrixWorld(true);
    if (sh.made) { sliceShell(sh); splitShell(sh); for (let s = 0; s < 3; s++) for (const lr of ['r', 'l']) LDOORS.push(node(sh, 'lift_door_' + s + lr)); const el = node(sh, 'entrance_door_l'), er = node(sh, 'entrance_door_r'), a = -1.52, b = 1.48; el.rotation.y = a; el.position.set(0.95 * (1 - Math.cos(a)), 0, 0.95 * Math.sin(a)); er.rotation.y = b; BLOCKL.push([0, 0.95, -8, 0.95 * (1 - Math.cos(a)), -8 + 0.95 * Math.sin(a)], [0, -0.96, -8, -0.96 + 0.96 * Math.cos(b), -8 - 0.96 * Math.sin(b)]); }
    await rest();
    // fallen tiles and stains, the same every time
    for (const [s, x, z] of [[0, 4.1, -0.02], [0, -7.6, 4.8], [1, -3.4, -0.02], [1, 6.4, -4.4], [1, -9.9, 5.6], [2, 7.9, -0.02], [2, -5.6, 3.9]]) { const rm = roomAt(s, x, z), c = ceilRects(rm).find(q => x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3]) || ceilRects(rm)[0], tx = c[0] + 0.3 + 0.6 * Math.round((x - c[0] - 0.3) / 0.6), tz = c[1] + 0.3 + 0.6 * Math.round((z - c[1] - 0.3) / 0.6); FALLEN.push({ s, x: tx, z: tz, dx: (R() - 0.5) * 0.5, dz: (R() - 0.5) * (rm.kind === 'corr' ? 0.2 : 0.6), yaw: R() * PI }); }
    for (let s = 0; s < 3; s++) for (let i = 0; i < 7; i++) STAINS[s].push([(R() - 0.5) * 22, (R() - 0.5) * 14, 0.3 + R() * 0.7]); STAINS.forEach(l => l.splice(0, l.length - 7));
    fittings(R); joins(); for (let s = 0; s < 3; s++) { floorShapes(s, R); await rest(); furnish(s, R); await rest(); } stairShapes(); fitShapes(); liftShapes(); callShapes();
    CAR.g = new THREE.Group(); CAR.g.name = 'office lift'; root.add(CAR.g);
    // the grid of where the walker may not go
    for (const [s, x0, z0, x1, z1] of BLOCK) grect(s, x0, z0, x1, z1); for (const [s, ax, az, bx, bz] of BLOCKL) gline(s, ax, az, bx, bz); for (let s = 0; s < 3; s++) { gline(s, -2.9, CO, -2.9, 3.42); gline(s, 2.9, CO, 2.9, 3.42); }
    { const a = rectW(-15.6, -10.2, 15.6, 8.3); Object.assign(ZONE, { x0: a[0], z0: a[1], x1: a[2], z1: a[3] }); zones.push(ZONE); } for (const w of soundWalls()) walls.push(w); buildingThings();
    MATS = { putty: litMat(puttyT()), carpet: litMat(carpetT()), ceil: litMat(ceilT()), conc: litMat(concT()), tile: litMat(tileT()), trim: litMat(null), 'm-base': litMat(SRC.base), 'm-wood': litMat(SRC.wood || SRC.base), 'm-metal': litMat(SRC.metal || SRC.base), 'm-cloth': litMat(SRC.cloth || SRC.base), lens: litMat(null), trof: litMat(null, { side: THREE.BackSide }), glass: litMat(SRC.base, { tr: 1, op: 0.32 }), scr: litMat(null, { color: 0x1c2321 }) };
    for (const b of BK.values()) if (b.mat === 'putty') grime(b);
    for (const b of BK.values()) { await finish(b, b.key === 'lift' ? CAR.g : root); } screenMesh(SCREENS.list, root); for (const st of STAND) root.add(st);
    for (const st of THINGS) if (st.kind === 'phone' && !THINGS.some(t => t.blink && t.s === st.s)) st.blink = st.T.parts.button_3 && st.T.parts.button_3.ranges[0];
    MINE.length = 0; for (const o of objs) if (o.ofs !== undefined && o.pos.x >= ZONE.x0 - 1 && o.pos.x <= ZONE.x1 + 1 && o.pos.z >= ZONE.z0 - 1 && o.pos.z <= ZONE.z1 + 1) MINE.push(o); OBJV.clear();
    OF.ready = true; OF.made++; LIFT.y = LIFT.at * FH; flush(); },
  wake() { post({ type: 'walls', list: walls }); }, sleep() { post({ type: 'walls', list: walls }); OF.inside = false; OF.room = null; },
  frame(dt, t) { if (!OF.ready) return; frame(dt, t); } });

const OBJV = new Map();
function frame(dt, t) { OF.t += dt; const [lx, lz] = toL(P.x, P.z), ly = P.y - OF.y0;
  // keep the walker out of walls, off the stair holes, and on the stairs' slope going down
  if (!G.afloat && gcell(lx, lz) >= 0 && OF.last) { const L0 = OF.last, dx = lx - L0[0], dz = lz - L0[1]; if ((dx || dz) && Math.hypot(dx, dz) < 1.5) { let nx = lx, nz = lz, h = free(nx, nz, ly); if (isNaN(h) && !isNaN(free(L0[0], L0[1], L0[2]))) { nx = lx; nz = L0[1]; h = free(nx, nz, ly); if (isNaN(h)) { nx = L0[0]; nz = lz; h = free(nx, nz, ly); } if (isNaN(h)) { nx = L0[0]; nz = L0[1]; h = L0[2]; } const w = toW(nx, nz); P.x = w[0]; P.z = w[1]; }
      if (!isNaN(h) && P.vy <= 0 && ly - h > 0.001 && ly - h < 0.4) { P.y = OF.y0 + h; P.vy = 0; } } }
  { const [x, z] = toL(P.x, P.z); OF.last = [x, z, P.y - OF.y0]; const y = P.y - OF.y0, ins = Math.abs(x) <= 15.05 && z >= -8.02 && z <= 8.05 && y > -1 && y < 10.8; OF.inside = ins; OF.band = Math.max(0, Math.min(2, Math.floor((y + 0.3) / FH))); OF.room = ins ? roomAt(OF.band, x, z) : null; OF.lx = x; OF.lz = z; }
  // what is drawn: from outside all of it; inside, your own floor, the stairs, and the floors next to yours when you are near the stairs
  const nearHall = OF.inside && Math.abs(OF.lx) > 10.2, vk = OF.inside ? 'in' + OF.band + (nearHall ? 'h' : '') : 'out'; if (vk !== VIS.key) { VIS.key = vk; for (const b of BK.values()) if (b.mesh && b.key[0] === 'f') b.mesh.visible = !OF.inside || b.s === OF.band || (nearHall && Math.abs(b.s - OF.band) === 1); }
  // what can be reached: only what is on your floor and in your room or one open to it
  const rk = OF.inside ? OF.band + ':' + (OF.room ? OF.room.id : '') : 'out'; if (rk !== OBJV.get('k')) { OBJV.set('k', rk); for (const st of objsMine()) { if (st.car) continue; st.far = st.ofs === -1 ? (OF.inside ? -9 : st.far0) : OF.inside && st.ofs === OF.band && OF.room && (st.room === OF.room.id || LINK.has(st.room + ':' + OF.room.id)) ? st.far0 : -9; } }
  if (CAR.panel) { CAR.panel.pos.copy(wpos(0.96, LIFT.y + 1.25, 1.41)); CAR.panel.far = OF.inside && OF.lz > 1.0 && Math.abs(OF.lx) < 1.1 ? 1.8 : -9; }
  UL.uFlick.value = flicker(dt) ? 1 : 0.035; const day = Math.max(0, 1 - (light.night || 0)) * (1 - 0.25 * (wx.fog || 0)); UL.uDay.value.setRGB(0.5 * day, 0.54 * day, 0.58 * day); UL.uFog.value = OF.inside ? 0.1 : 1;
  updateLift(dt); for (let i = ANIM.length - 1; i >= 0; i--) { const a = ANIM[i]; a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) ANIM.splice(i, 1); }
  for (const st of THINGS) { if (st.blink && OF.inside && st.s === OF.band) { const on = (t % 1.2) < 0.6; if (st.bon !== on) { st.bon = on; glow(st.blink, on ? [3, 0, 0] : st.blink.lit0 || [0.2, 0, 0]); } } if (st.kind === 'intercom' && st.on !== undefined) { const on = st.on > 0; st.on -= dt; if (st.lon !== on) { st.lon = on; glow(st.led, on ? [2.6, 0, 0] : [0.12, 0, 0]); } } if (st.runs) { const h = G.tod * 24, s0 = Math.floor(t) % 60; if (st.lastS !== s0) { st.lastS = s0; setClock(st, Math.floor(h), Math.floor((h % 1) * 60), s0); } } }
  if (DIRTY.size) flush();
  // the screen: drawn twelve times a second while you walk, on its floor, near it
  if (SCR.mesh && OF.inside && OF.band === 2 && Math.hypot(OF.lx - SCR.at.x, OF.lz - SCR.at.z) < 16) { SCR.acc += dt; if (SCR.acc >= 1 / 12) { const step = SCR.acc; SCR.acc = 0; if (P.speed > 0.1) drawScreen(Math.min(step, 0.2)); } } }
const MINE = [], objsMine = () => MINE;

// ---------- spots for found things: on desks, in a drawer, on the copier's glass. In the world's own metres
function spots() { const out = []; const pick = (on, n) => SPOTS.filter(s => s.on === on).slice(0, n); for (const s of [...pick('desk', 5), ...pick('drawer', 2)]) out.push({ floor: s.s, on: s.on, at: wpos(s.x, s.y, s.z).toArray() }); const cp = THINGS.find(t => t.kind === 'copier'); if (cp) out.push({ floor: cp.s, on: 'the copier glass', at: wpos(cp.x, cp.s * FH + cp.T.size.y - 0.07, cp.z).toArray() }); return out; }
// kept: where the lift is, and which chairs have been pushed where
keep('office', () => OF.made ? { lift: LIFT.at < 0 ? LIFT.to : LIFT.at } : undefined, v => { if (v && v.lift >= 0 && v.lift <= 2) { LIFT.at = LIFT.to = v.lift; LIFT.y = v.lift * FH; } });
const OFFICE = { OF, LIFT, THINGS, LIGHTS: () => LIGHTS, line, send, spots, lift: { call: liftCall, go: liftGo }, get flicker() { return OF.flicker; }, toL, toW, free: (x, z, y) => free(x, z, y), blocked: (s, x, z) => { const c = gcell(x, z); return c < 0 ? -1 : GRID[s][c]; }, BLOCK, stand: (x, z, y) => stand(x, z, y), floorUnder, SCR, screenSum, roomAt, ZONE, BK, FH };
export { OFFICE, line, send, spots, OF };
