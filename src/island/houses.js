// Three houses on the island that can be gone into: a ranch house on LINDEN with its garage door stuck half up, a split-level on 4TH with a den half a flight down where the
// television still shows snow, and a two-storey on 4TH with a porch and a swing, whose wall phone will one day ring. Each is a few rooms with the furniture of the time, every
// piece of it a thing, every door, drawer and lid opening on E. Nobody has lived in them for years: the ceilings are stained, a carpet has gone dark by a window, leaves have
// blown in at the doors. The fridge in the ranch still hums.
// The shells are built here, not taken from the house models (those came without ceilings): every room is a closed box of its own, cut only where a door, an arch or a window
// joins it to the next room or to the outside, and every cut is lined. So no ceiling can have a gap and no wall a slit of daylight. The models give the doors and the furniture.
// No real lights: the daylight from each window is worked out once into the colour of the walls, floor and ceiling round it; the television is a lamp of lamps.js.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { tex, speck, SM, MAT3 } from '../world/gfx.js';
import { wxPatch } from '../world/uniforms.js';
import { share } from '../world/assets.js';
import { worn } from '../world/worn.js';
import { pictures } from '../world/paper.js';
import { leaves as fallen, papers, web, many, strip as peel, Kit } from '../world/trim.js';
import { addObj, colliders, zones, walls } from '../world/things.js';
import { groundH, STEP_AS } from '../world/land.js';
import { sstep, fbm } from '../core/util.js';
import { G, P } from '../game/state.js';
import { post, A } from '../core/audio.js';
import { sd, touch } from '../game/hands.js';
import { part, node, emit, keep } from './index.js';
import * as L from './layout.js';
import * as lamps from './lamps.js';
import { coldOn, coldOff, coldSet } from '../core/cold.js';

const V3 = THREE.Vector3, low = () => Q.name === 'low', T = 0.12, OPP = { x0: 'x1', x1: 'x0', z0: 'z1', z1: 'z0' }, PI = Math.PI, H2 = PI / 2;
// which way a thing faces (a model's own front is -z): toward +x, -x, +z, -z
const YAW = { 'x+': -H2, 'x-': H2, 'z+': PI, 'z-': 0 };

// ---------- the plans, in metres from the middle of the lot: x across the front, z from the front (-z, toward the street) to the back, y up from where the house stands.
// A room: [id, name, x0, z0, x1, z1, floor, ceiling, floor covering, walls], and for a flight of stairs { up: [floor at z0, floor at z1], n: treads }.
// An opening: [room, side, middle along that side, width, bottom, top, kind, the room on the other side]. Kinds: door, arch, front and back (doors to the outside, shut), win, garage.
const F = 0.3, C = 2.7, DW = 0.95, DH = 2.05, WB = F + 0.95, WT = F + 2.05, LD = 0.05, LM = 1.35, LU = 2.6;
const PLANS = {
  house_ranch: { tint: [0.93, 0.89, 0.74], paper: [0.95, 0.9, 0.8], trimC: [0.86, 0.84, 0.78],
    wet: 'front', rooms: [['front', 'the front room', -0.6, -4.28, 3.48, 0.6, F, C, 'carpet', 'paper'], ['kitchen', 'the kitchen', -2.28, 0.72, 3.48, 4.28, F, C, 'lino', 'paper'], ['hall', 'the hall', -6.88, -0.6, -0.72, 0.6, F, C, 'carpet', 'paper'],
      ['bed1', 'the front bedroom', -6.88, -4.28, -3.4, -0.72, F, C, 'carpet', 'paper'], ['bath', 'the bathroom', -3.28, -4.28, -0.72, -0.72, F, C, 'lino', 'paint'], ['bed2', 'the back bedroom', -6.88, 0.72, -2.4, 4.28, F, C, 'carpet', 'paper'],
      ['garage', 'the garage', 3.6, -4.28, 6.88, 4.28, 0.1, C, 'conc', 'block']],
    open: [['front', 'z0', 1.4, DW, F, F + DH, 'front'], ['kitchen', 'z1', -1.75, DW, F, F + DH, 'back'], ['hall', 'x1', 0, 1.0, F, F + 2.1, 'arch', 'front'], ['hall', 'z0', -5.0, DW, F, F + DH, 'door', 'bed1'], ['hall', 'z0', -1.6, DW, F, F + DH, 'door', 'bath'],
      ['hall', 'z1', -4.4, DW, F, F + DH, 'door', 'bed2'], ['hall', 'z1', -1.4, DW, F, F + 2.1, 'arch', 'kitchen'], ['front', 'z1', 1.6, 1.8, F, F + 2.1, 'arch', 'kitchen'], ['kitchen', 'x1', 1.6, DW, F, F + DH, 'door', 'garage'], ['garage', 'z0', 5.24, 2.7, 0.1, 2.25, 'garage'],
      ['front', 'z0', 0, 1.0, WB, WT, 'win'], ['front', 'z0', 2.75, 1.2, WB - 0.3, WT, 'win'], ['bed1', 'z0', -5.1, 1.2, WB, WT, 'win'], ['bed1', 'x0', -2.5, 1.0, WB, WT, 'win'], ['bath', 'z0', -2.0, 0.6, F + 1.4, WT, 'win'], ['bed2', 'z1', -4.6, 1.2, WB, WT, 'win'],
      ['bed2', 'x0', 2.5, 1.0, WB, WT, 'win'], ['kitchen', 'z1', 1.4, 1.2, WB, WT, 'win'], ['garage', 'x1', 1.5, 0.9, WB, WT, 'win']],
    wings: [{ r: [-7, -4.4, 7, 4.4], eave: 2.85, axis: 'x', p: 0.4, oh: [0.3, 0.3, 0.45, 0.45] }], chimney: [-7.65, -0.55, -7.0, 0.55, 5.35], stoop: [0.85, -5.3, 1.95, -4.4], leafOut: [1.6, -6.4] },
  // the split-level stands on a raised base: the den is at the ground, the entry, living room and kitchen half a flight up from it (and up steps from the path), the bedrooms half a flight higher
  house_split: { tint: [0.68, 0.76, 0.8], paper: [0.88, 0.92, 0.86], trimC: [0.88, 0.88, 0.84], stoopTop: LM, leafOut: [0.9, -9.2],
    wet: 'living', rooms: [['living', 'the living room', -5.88, -5.48, -0.72, 0, LM, LM + 2.4, 'carpet', 'paper'], ['kitchen', 'the kitchen', -5.88, 0.12, -0.72, 5.48, LM, LM + 2.4, 'lino', 'paper'], ['entry', 'the entry', -0.6, -5.48, 1.6, -2.8, LM, LM + 2.4, 'lino', 'paper'],
      ['up', 'the stairs up', 0.52, -2.68, 1.6, -0.68, LM, LU + 2.4, 'wood', 'paper', { up: [LM, LU], n: 7 }], ['down', 'the stairs down', -0.6, -2.68, 0.4, -0.68, LM, LM + 2.4, 'wood', 'paper', { up: [LM, LD], n: 7 }],
      ['uhall', 'the landing', -0.6, -0.56, 1.6, 2.4, LU, LU + 2.4, 'carpet', 'paper'], ['ubath', 'the bathroom', -0.6, 2.52, 1.6, 5.48, LU, LU + 2.4, 'lino', 'paint'], ['bed1', 'the front bedroom', 1.72, -5.48, 5.88, 0.5, LU, LU + 2.4, 'carpet', 'paper'],
      ['bed2', 'the back bedroom', 1.72, 0.62, 5.88, 5.48, LU, LU + 2.4, 'carpet', 'paper'], ['dhall', 'the bottom of the stairs', -0.6, -0.56, 1.6, 5.48, LD, LD + 2.4, 'carpet', 'paint'], ['den', 'the den', 1.72, -5.48, 5.88, 5.48, LD, LD + 2.4, 'carpet', 'panel']],
    open: [['entry', 'z0', 0.5, DW, LM, LM + DH, 'front'], ['entry', 'x0', -4.2, 1.4, LM, LM + 2.1, 'arch', 'living'], ['entry', 'z1', 1.06, 1.08, LM, LM + 2.1, 'arch', 'up'], ['entry', 'z1', -0.1, 1.0, LM, LM + 2.1, 'arch', 'down'], ['up', 'z1', 1.06, 1.08, LU, LU + 2.1, 'arch', 'uhall'],
      ['down', 'z1', -0.1, 1.0, LD, LD + 2.05, 'arch', 'dhall'], ['living', 'z1', -3.3, 1.8, LM, LM + 2.1, 'arch', 'kitchen'], ['uhall', 'x1', -0.03, DW, LU, LU + DH, 'door', 'bed1'], ['uhall', 'x1', 1.5, DW, LU, LU + DH, 'door', 'bed2'], ['uhall', 'z1', 1.0, DW, LU, LU + DH, 'door', 'ubath'],
      ['dhall', 'x1', 1.8, 2.6, LD, LD + 2.05, 'arch', 'den'],
      ['living', 'z0', -3.3, 2.2, LM + 0.7, LM + 2.05, 'win'], ['kitchen', 'z1', -4.3, 1.2, LM + 0.95, LM + 2.05, 'win'], ['kitchen', 'z1', -2.0, 1.0, LM + 0.95, LM + 2.05, 'win'], ['kitchen', 'x0', 2.8, 1.0, LM + 0.95, LM + 2.05, 'win'], ['bed1', 'z0', 3.8, 1.4, LU + 0.95, LU + 2.05, 'win'], ['bed1', 'x1', -2.5, 1.0, LU + 0.95, LU + 2.05, 'win'],
      ['bed2', 'z1', 3.8, 1.4, LU + 0.95, LU + 2.05, 'win'], ['bed2', 'x1', 3.0, 1.0, LU + 0.95, LU + 2.05, 'win'], ['ubath', 'z1', 0.5, 0.6, LU + 1.3, LU + 2.0, 'win'], ['den', 'x1', -2.5, 1.2, LD + 0.95, LD + 2.05, 'win'], ['den', 'x1', 2.5, 1.2, LD + 0.95, LD + 2.05, 'win'], ['den', 'z0', 3.8, 1.2, LD + 0.95, LD + 2.05, 'win'], ['den', 'z1', 3.8, 1.4, LD + 0.95, LD + 2.05, 'win']],
    wings: [{ r: [-6, -5.6, -0.66, 5.6], eave: LM + 2.55, axis: 'z', p: 0.36, oh: [0.45, 0, 0.3, 0.3], skip: ['x1'] }, { r: [-0.66, -5.6, 6, 5.6], eave: LU + 2.55, axis: 'z', p: 0.45, oh: [0.3, 0.45, 0.3, 0.3], from: { x0: LM + 2.25 } }], stoop: [-0.05, -6.5, 1.05, -5.6] },
  house_twostorey: { tint: [0.82, 0.8, 0.72], paper: [0.92, 0.86, 0.86], trimC: [0.9, 0.89, 0.85],
    wet: 'bed1', rooms: [['front', 'the front room', -4.88, -3.88, 0.5, 1.6, F, C, 'carpet', 'paper'], ['hall', 'the hall', 0.62, -3.88, 4.88, -1.6, F, C, 'wood', 'paper'], ['dining', 'the dining room', 0.62, -1.48, 3.66, 1.6, F, C, 'carpet', 'paper'],
      ['stair', 'the stairs', 3.78, -1.48, 4.88, 1.6, F, 5.35, 'wood', 'paper', { up: [F, 2.95], n: 13 }], ['kitchen', 'the kitchen', -4.88, 1.72, 4.88, 5.48, F, C, 'lino', 'paper'],
      ['bed1', 'the front bedroom', -4.88, -3.88, -0.6, 1.6, 2.95, 5.35, 'carpet', 'paper'], ['bed2', 'the second bedroom', -0.48, -3.88, 3.66, 1.6, 2.95, 5.35, 'carpet', 'paper'], ['uhall', 'the landing', -1.8, 1.72, 4.88, 3.0, 2.95, 5.35, 'carpet', 'paper'],
      ['ubath', 'the bathroom', -4.88, 1.72, -1.92, 5.48, 2.95, 5.35, 'lino', 'paint'], ['child', 'the small room', -1.8, 3.12, 4.88, 5.48, 2.95, 5.35, 'carpet', 'paper']],
    open: [['hall', 'z0', 2.0, DW, F, F + DH, 'front'], ['hall', 'x0', -2.7, 1.2, F, F + 2.1, 'arch', 'front'], ['hall', 'z1', 1.6, DW, F, F + DH, 'door', 'dining'], ['hall', 'z1', 4.33, 1.1, F, F + 2.1, 'arch', 'stair'], ['front', 'x1', 0.4, 1.6, F, F + 2.1, 'arch', 'dining'],
      ['dining', 'z1', 2.1, 1.4, F, F + 2.1, 'arch', 'kitchen'], ['stair', 'z1', 4.33, 1.1, 2.95, 5.05, 'arch', 'uhall'], ['uhall', 'z0', -1.2, DW, 2.95, 2.95 + DH, 'door', 'bed1'], ['uhall', 'z0', 1.5, DW, 2.95, 2.95 + DH, 'door', 'bed2'],
      ['uhall', 'x0', 2.36, DW, 2.95, 2.95 + DH, 'door', 'ubath'], ['uhall', 'z1', 0.6, DW, 2.95, 2.95 + DH, 'door', 'child'], ['kitchen', 'z1', -3.0, DW, F, F + DH, 'back'],
      ['front', 'z0', -3.4, 1.2, WB, WT, 'win'], ['front', 'z0', -1.4, 1.2, WB, WT, 'win'], ['front', 'x0', -1.0, 1.0, WB, WT, 'win'], ['kitchen', 'z1', 1.6, 1.2, WB, WT, 'win'], ['kitchen', 'z1', -1.0, 1.0, WB, WT, 'win'], ['kitchen', 'x1', 3.6, 1.0, WB, WT, 'win'],
      ['kitchen', 'x0', 3.6, 1.0, WB, WT, 'win'], ['bed1', 'z0', -2.7, 1.1, 3.9, 5.0, 'win'], ['bed1', 'x0', -1.2, 1.0, 3.9, 5.0, 'win'], ['bed2', 'z0', 1.5, 1.1, 3.9, 5.0, 'win'], ['ubath', 'x0', 3.6, 0.6, 4.25, 4.95, 'win'], ['child', 'z1', 1.5, 1.2, 3.9, 5.0, 'win'],
      ['child', 'x1', 4.3, 0.9, 3.9, 5.0, 'win'], ['stair', 'x1', 0, 0.8, 3.55, 4.55, 'win']],
    wings: [{ r: [-5, -4.0, 5, 5.6], eave: 5.5, axis: 'x', p: 0.42, oh: [0.3, 0.3, 0.45, 0.45] }], porch: [-5, -6.4, 5, -4.0] } };

// ---------- pictures drawn in code: the siding, the shingles, the carpet, the lino, the ceiling
const TX = {}, rnd = L.rng(4404), rr = (a, b) => a + (b - a) * rnd();
function textures() { if (TX.siding) return TX;
  // lapped boards 0.2 m high, 2.4 m to a picture: a shadow under each lap, a lighter edge on top, mould running down from the laps and splashed up from the ground
  TX.siding = tex(512, 512, (g, w, h) => { g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, w, h); const lap = h / 12; for (let i = 0; i < 12; i++) { const y = i * lap, gr = g.createLinearGradient(0, y, 0, y + lap); gr.addColorStop(0, '#bdb9ae'); gr.addColorStop(0.12, '#e4e1d8'); gr.addColorStop(0.85, '#d2cfc5'); gr.addColorStop(1, '#8f8b80'); g.fillStyle = gr; g.fillRect(0, y, w, lap); }
    speck(g, w, h, 2600, ['#b9b5aa', '#e9e6de', '#a7a397', '#c9c5ba'], 2); for (let i = 0; i < 34; i++) { const x = rnd() * w, y = Math.floor(rnd() * 12) * lap + lap * 0.85, gr = g.createLinearGradient(0, y, 0, y + rr(20, 110)); gr.addColorStop(0, 'rgba(58,66,52,' + rr(0.15, 0.4) + ')'); gr.addColorStop(1, 'rgba(58,66,52,0)'); g.fillStyle = gr; g.fillRect(x, y, rr(2, 9), rr(20, 110)); }
    for (let i = 0; i < 5; i++) { const x = rnd() * w; g.fillStyle = 'rgba(30,30,28,.45)'; g.fillRect(x, 0, 1.5, h); } });
  TX.shingle = tex(256, 256, (g, w, h) => { g.fillStyle = '#3b3c3c'; g.fillRect(0, 0, w, h); const row = h / 8; for (let j = 0; j < 8; j++) { const o = j % 2 ? 16 : 0; for (let i = -1; i < 9; i++) { const v = rr(48, 72) | 0; g.fillStyle = `rgb(${v},${v + 1},${v})`; g.fillRect(i * 32 + o + 1, j * row + 1, 30, row - 3); } g.fillStyle = 'rgba(12,12,12,.8)'; g.fillRect(0, j * row + row - 3, w, 3); }
    speck(g, w, h, 4000, ['#2a2b2b', '#5a5b58', '#4a4d46', '#6a6b66'], 1.6); for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${rr(60, 80) | 0},${rr(78, 92) | 0},${rr(48, 60) | 0},${rr(0.25, 0.55)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(4, 18), rr(3, 9), 0, 0, 7); g.fill(); } });
  TX.carpet = tex(256, 256, (g, w, h) => { g.fillStyle = '#9a9a96'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#8a8a86', '#aaaaa5', '#7d7d79', '#b4b4ae'], 1.4); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(60,52,40,${rr(0.04, 0.14)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(6, 30), rr(5, 20), rnd() * 3, 0, 7); g.fill(); } });
  TX.lino = tex(256, 256, (g, w, h) => { const c = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#c8c0a8' : '#8d7f66'; g.fillRect(i * c, j * c, c, c); } speck(g, w, h, 3000, ['#6f6553', '#d9d2bd', '#a39880', '#5c5345'], 1.8);
    for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(40,34,26,${rr(0.1, 0.3)})`; g.lineWidth = 1; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rr(-20, 20); y += rr(-20, 20); g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(30,26,20,.35)'; for (let k = 0; k <= 4; k++) { g.fillRect(k * c - 1, 0, 2, h); g.fillRect(0, k * c - 1, w, 2); } });
  // the ceiling: sprayed plaster, and brown rings where water came through and dried, more than once
  TX.ceil = tex(512, 512, (g, w, h) => { g.fillStyle = '#dedad0'; g.fillRect(0, 0, w, h); speck(g, w, h, 26000, ['#cfcbc0', '#e9e6de', '#c2beb3', '#f2f0ea'], 1.6); for (let i = 0; i < 2; i++) { const x = rnd() * w, y = rnd() * h, r = rr(14, 50); for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(122,92,52,${rr(0.18, 0.4)})`; g.lineWidth = rr(1.5, 4); g.beginPath(); g.ellipse(x + rr(-6, 6), y + rr(-6, 6), r * (1 - k * 0.22), r * (0.8 - k * 0.15), rnd() * 3, 0, 7); g.stroke(); } g.fillStyle = 'rgba(150,120,80,.12)'; g.beginPath(); g.ellipse(x, y, r * 0.8, r * 0.6, 0, 0, 7); g.fill(); } });
  // wood-grain panelling, for the den
  TX.panel = tex(256, 256, (g, w, h) => { const b = w / 6; for (let i = 0; i < 6; i++) { const v = rr(0.85, 1.1); g.fillStyle = `rgb(${92 * v | 0},${66 * v | 0},${42 * v | 0})`; g.fillRect(i * b, 0, b, h); for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(40,26,14,${rr(0.15, 0.4)})`; g.lineWidth = rr(0.5, 1.6); g.beginPath(); const x = i * b + rr(2, b - 2); g.moveTo(x, 0); g.bezierCurveTo(x + rr(-6, 6), h * 0.3, x + rr(-6, 6), h * 0.7, x + rr(-4, 4), h); g.stroke(); } g.fillStyle = 'rgba(16,10,6,.85)'; g.fillRect(i * b, 0, 2, h); } });
  // wallpaper: a faded cream ground, a thin stripe, a small sprig between, foxed, streaked where water ran, a seam every half metre lifting
  TX.paper = tex(512, 512, (g, w, h) => { g.fillStyle = '#e6dcc6'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(150,128,96,.1)'; g.fillRect(x + 30, 0, 2, h); g.fillStyle = 'rgba(120,140,110,.08)'; g.fillRect(x + 34, 0, 1, h); }
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + 2 + (j % 2) * 32, y = j * 32 + 16; g.strokeStyle = 'rgba(122,110,84,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 5); g.quadraticCurveTo(x + 1, y, x - 2, y - 4); g.moveTo(x, y + 2); g.quadraticCurveTo(x + 3, y - 1, x + 4, y - 4); g.stroke(); g.fillStyle = 'rgba(160,96,84,.2)'; g.beginPath(); g.arc(x - 2, y - 5, 1.6, 0, 7); g.arc(x + 4, y - 5, 1.3, 0, 7); g.fill(); }
    speck(g, w, h, 3000, ['#d6cbb3', '#efe7d6', '#c9bda2', '#b8ab8e'], 2); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(140,108,60,${rr(0.04, 0.12)})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(2, 7), 0, 7); g.fill(); }
    g.fillStyle = 'rgba(60,50,36,.18)'; g.fillRect(0, 0, 1.5, h); g.fillRect(w / 2, 0, 1.5, h); });
  // a faded photograph: a pale sky, a line of hills, a field, browned at the edges
  TX.photo = tex(128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b9b7a6'); gr.addColorStop(0.55, '#d6ccb0'); gr.addColorStop(0.56, '#7d7a5e'); gr.addColorStop(1, '#5d5a44'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#8a8670'; g.beginPath(); g.moveTo(0, 74); for (let x = 0; x <= w; x += 8) g.lineTo(x, 66 + 8 * Math.sin(x * 0.07) + rr(-2, 2)); g.lineTo(w, 74); g.fill();
    speck(g, w, h, 600, ['#3e3b30', '#e0d8c0'], 1.5); const vg = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72); vg.addColorStop(0, 'rgba(120,90,50,0)'); vg.addColorStop(1, 'rgba(120,90,50,.55)'); g.fillStyle = vg; g.fillRect(0, 0, w, h); });
  TX.paint = tex(256, 256, (g, w, h) => { g.fillStyle = '#d9d8cf'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#cfcec4', '#e3e2da', '#c3c2b8', '#bab9ae'], 2.5); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${rr(90, 120) | 0},${rr(100, 120) | 0},${rr(80, 96) | 0},${rr(0.04, 0.14)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(8, 40), rr(6, 30), rnd() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(70,66,58,.35)'; g.lineWidth = 0.8; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rr(-12, 12); y += rr(4, 16); g.lineTo(x, y); } g.stroke(); } });
  TX.leaf = tex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2); g.rotate(0.6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -28); g.bezierCurveTo(16, -20, 20, 6, 0, 26); g.bezierCurveTo(-20, 6, -16, -20, 0, -28); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 30); g.stroke(); for (let k = -18; k < 18; k += 7) { g.beginPath(); g.moveTo(0, k); g.lineTo(10, k - 8); g.moveTo(0, k); g.lineTo(-10, k - 8); g.stroke(); } });
  TX.leaf.wrapS = TX.leaf.wrapT = THREE.ClampToEdgeWrapping; return TX; }

// ---------- indoors: the sun does not come through the roof, and the sky's light is what the windows let in (worked out into each surface's colour, see bake)
const IU = { hsK: { value: 0.9 } };
function indoor(m) { if (m.userData.indoor) return m; m.userData.indoor = 1; const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.hsK = IU.hsK; sh.fragmentShader = 'uniform float hsK;\n' + sh.fragmentShader.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= 0.;')
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n irradiance *= hsK; iblIrradiance *= hsK; radiance *= hsK * .5;'); };
  m.customProgramCacheKey = () => key + '|indoor'; m.needsUpdate = true; return lamps.lit(m); }
const MT = {};
function mats() { if (MT.paper) return MT; textures(); const pb = (id, o) => { const src = MAT3[id]; share(src); const m = src.clone(); Object.assign(m, o || {}); return m; }, D = THREE.DoubleSide;
  Object.assign(MT, { paper: SM({ map: TX.paper, vertexColors: true, roughness: 0.85 }), paint: SM({ map: TX.paint, vertexColors: true, roughness: 0.9 }), block: pb('conc', { vertexColors: true }), wood: pb('floorwood', { vertexColors: true }), conc: pb('concfloor', { vertexColors: true }),
    carpet: SM({ map: TX.carpet, vertexColors: true, roughness: 1 }), lino: SM({ map: TX.lino, vertexColors: true, roughness: 0.55 }), ceil: SM({ map: TX.ceil, vertexColors: true, roughness: 0.95 }), panel: SM({ map: TX.panel, vertexColors: true, roughness: 0.6 }),
    trim: SM({ color: 0xffffff, vertexColors: true, roughness: 0.6 }), cab: SM({ color: 0x7a5a3c, vertexColors: true, roughness: 0.7 }), top: SM({ color: 0xc9bfa2, vertexColors: true, roughness: 0.4 }), enamel: SM({ color: 0xe8e6de, vertexColors: true, roughness: 0.25 }),
    steelIn: SM({ color: 0x9a9c9a, metalness: 0.7, roughness: 0.35, vertexColors: true }), cloth: SM({ color: 0xffffff, vertexColors: true, roughness: 1, side: D }), photo: SM({ map: TX.photo, roughness: 0.3 }), dark: SM({ color: 0x0c0c0c, roughness: 0.9 }) });
  if (!low()) { const p = pictures('cream'); MT.paper.map = p.map; MT.paper.roughnessMap = p.rough; MT.paper.roughness = 0.95; }
  // years with the doors open: damp along the foot of things, brown runs, the lino polished where it is still whole
  const WO = { paper: { grime: 0.8, stain: 0.9, dust: 0, nrm: 0.35 }, paint: { grime: 0.8, stain: 0.7, nrm: 0.4 }, block: { grime: 0.7, stain: 0.6, brk: 0.4 }, wood: { dust: 0.7, stain: 0.3, mir: 0.4 }, conc: { brk: 0.5, dust: 0.6, stain: 0.3, mir: 0.3 }, carpet: { grime: 0.8, stain: 0.5, dust: 0.4, nrm: 0.5 }, lino: { grime: 0.8, stain: 0.3, dust: 0.5, nrm: 0.5, mir: 0.75 }, ceil: { grime: 0.5, stain: 1.1, dust: 0, nrm: 0.5 }, panel: { grime: 0.6, stain: 0.3, nrm: 0.5 }, trim: { grime: 0.9, stain: 0.3, dust: 0.5, nrm: 0.6 }, cab: { grime: 0.7, dust: 0.6, nrm: 0.6 }, top: { grime: 0.6, dust: 0.6, stain: 0.5 }, enamel: { grime: 0.7, stain: 0.6, dust: 0.4 }, steelIn: { grime: 0.6, stain: 0.3, nrm: 0.7 }, cloth: { grime: 0.6, stain: 0.8, nrm: 0.2, dust: 0 } };
  if (!low()) for (const k in WO) worn(MT[k], Object.assign({ room: 0, wear: 0 }, WO[k]));
  for (const k in MT) indoor(MT[k]);
  Object.assign(MT, { siding: wxPatch(SM({ map: TX.siding, vertexColors: true, roughness: 0.75 })), shingle: wxPatch(SM({ map: TX.shingle, vertexColors: true, roughness: 0.92, side: D })), found: wxPatch(pb('conc', { vertexColors: true })), fascia: wxPatch(SM({ color: 0xffffff, vertexColors: true, roughness: 0.7, side: D })),
    alu: wxPatch(SM({ color: 0xb8bab6, metalness: 0.6, roughness: 0.45, vertexColors: true })), brick: wxPatch(pb('brick', { vertexColors: true })), deck: wxPatch(pb('wood', { vertexColors: true })), drive: wxPatch(pb('concfloor', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })) });
  if (!low()) for (const [k, o] of Object.entries({ siding: { stain: 0.7, grime: 0.8 }, shingle: { stain: 0.3 }, found: { stain: 0.5, brk: 0.5 }, fascia: { stain: 0.6, grime: 0.9 }, alu: { stain: 0.6 }, brick: { brk: 0.3 }, deck: { stain: 0.4 }, drive: { brk: 0.6 } })) worn(MT[k], Object.assign({ room: 0, wear: 0, dust: 0.15 }, o));
  for (const k of ['siding', 'shingle', 'found', 'fascia', 'alu', 'brick', 'deck', 'drive']) lamps.lit(MT[k]);
  MT.glass = SM({ color: 0x8fa09a, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.2, depthWrite: false, side: D }); lamps.lit(MT.glass);
  MT.leaf = indoor(SM({ map: TX.leaf, alphaTest: 0.5, side: D, roughness: 0.9 })); MT.leafOut = lamps.lit(wxPatch(SM({ map: TX.leaf, alphaTest: 0.5, side: D, roughness: 0.9 })));
  for (const k in MT) share(MT[k]); return MT; }
// the models' own materials, read indoors (each copied once and kept: the same copy serves all three houses)
const INM = new Map(), inOf = m => { let c = INM.get(m); if (!c) { c = indoor(m.clone()); share(c); INM.set(m, c); } return c; };
const inAll = g => { g.traverse(c => { if (c.isMesh) { c.material = Array.isArray(c.material) ? c.material.map(inOf) : inOf(c.material); c.castShadow = false; c.receiveShadow = true; } }); return g; };

// ---------- shapes gathered by material, in the house's own frame, and made into one mesh each
const US = { paper: 1.1, paint: 1.6, block: 2, wood: 2, conc: 2.5, carpet: 1.2, lino: 1.2, ceil: 3.4, panel: 1.22, trim: 1, cab: 1, top: 1, enamel: 1, steelIn: 1, siding: 2.4, shingle: 1.6, found: 2, fascia: 1, alu: 1, brick: 1.5, deck: 1.5, drive: 3, glass: 1, cloth: 1, dark: 1, photo: 1 };
const WH = [1, 1, 1], _v = new V3(), _w = new V3(), _m = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), UB = new THREE.BoxGeometry(1, 1, 1);
let ACC = null; const acc = k => { let a = ACC.get(k); if (!a) ACC.set(k, a = { p: [], n: [], u: [], c: [], i: [] }); return a; };
const uvOf = (k, x, y, z, nx, ny, nz) => { const s = 1 / (US[k] || 1), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); return ay >= ax && ay >= az ? [x * s, z * s] : ax >= az ? [z * s, y * s] : [x * s, y * s]; };
// a flat face of 3 or 4 corners turned to look along n; col: a colour or a function of the corner
function poly(k, pts, n, col) { const a = acc(k), o = a.p.length / 3; _a.set(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]); _b.set(pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]); const fn = _c.crossVectors(_a, _b).normalize(); if (fn.dot(n) < 0) pts = pts.slice().reverse();
  for (const p of pts) { a.p.push(p[0], p[1], p[2]); a.n.push(n.x, n.y, n.z); const c = typeof col === 'function' ? col(p) : col || WH; a.c.push(c[0], c[1], c[2]); const uv = uvOf(k, p[0], p[1], p[2], n.x, n.y, n.z); a.u.push(uv[0], uv[1]); } if (pts.length === 4) a.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else a.i.push(o, o + 1, o + 2); }
const _a = new V3(), _b = new V3(), _c = new V3();
function put(k, geo, m, col) { const a = acc(k), Pn = geo.attributes.position, Nn = geo.attributes.normal, o = a.p.length / 3; _n3.getNormalMatrix(m); col = col || WH; for (let i = 0; i < Pn.count; i++) { _v.fromBufferAttribute(Pn, i).applyMatrix4(m); _w.fromBufferAttribute(Nn, i).applyMatrix3(_n3).normalize(); a.p.push(_v.x, _v.y, _v.z); a.n.push(_w.x, _w.y, _w.z); a.c.push(col[0], col[1], col[2]); const uv = uvOf(k, _v.x, _v.y, _v.z, _w.x, _w.y, _w.z); a.u.push(uv[0], uv[1]); }
  if (geo.index) for (let i = 0; i < geo.index.count; i++) a.i.push(o + geo.index.getX(i)); else for (let i = 0; i < Pn.count; i++) a.i.push(o + i); }
// a bar from a to b, w across and t deep (up is up)
const _x = new V3(), _y = new V3(), _z = new V3(), UPV = new V3(0, 1, 0);
function bar(k, a, b, w, t, col) { _x.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _x.length(); _x.divideScalar(l); _z.crossVectors(UPV, _x); if (_z.lengthSq() < 1e-6) _z.set(1, 0, 0); _z.normalize(); _y.crossVectors(_x, _z).normalize(); put(k, UB, _m.makeBasis(_x.clone().multiplyScalar(l), _y.clone().multiplyScalar(t), _z.clone().multiplyScalar(w)).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), col); }
// a box between two corners
const B = (k, x0, y0, z0, x1, y1, z1, col) => { if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || z1 - z0 < 1e-3) return; put(k, UB, _m.makeScale(x1 - x0, y1 - y0, z1 - z0).setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), col); };
function meshes(g, out) { for (const [k, a] of ACC) { if (!a.i.length) continue; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(a.c, 3)); geo.setIndex(a.i); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, MT[k]); m.name = 'house ' + k; const ext = out.has(k); m.castShadow = ext && !low() && k !== 'glass'; m.receiveShadow = true; m.matrixAutoUpdate = false; (ext ? g.out : g.inner).add(m); } ACC.clear(); }
const OUTK = new Set(['siding', 'shingle', 'found', 'fascia', 'alu', 'brick', 'deck', 'drive', 'glass']);

// ---------- the walls of a room: where it is, which way in, and the holes in it
const sideOf = (r, s) => s === 'x0' ? { ax: 'x', at: r.x0, n: 1, u0: r.z0, u1: r.z1 } : s === 'x1' ? { ax: 'x', at: r.x1, n: -1, u0: r.z0, u1: r.z1 } : s === 'z0' ? { ax: 'z', at: r.z0, n: 1, u0: r.x0, u1: r.x1 } : { ax: 'z', at: r.z1, n: -1, u0: r.x0, u1: r.x1 };
const PT = (ax, at, u, v) => ax === 'x' ? [at, v, u] : [u, v, at], NV = (ax, n) => ax === 'x' ? new V3(n, 0, 0) : new V3(0, 0, n);
const holesOf = (h, r, s) => h.open.filter(o => (o.a === r && o.s === s) || (o.b === r && OPP[o.s] === s));
// the cuts along u and v: the edges of the face, of each hole, and every so often between, so that the worked-out light has corners to sit on
function cuts(a0, a1, extra, step) { const l = [a0, a1]; for (const e of extra) if (e > a0 + 1e-3 && e < a1 - 1e-3) l.push(e); const n = Math.ceil((a1 - a0) / step); for (let i = 1; i < n; i++) l.push(a0 + (a1 - a0) * i / n); l.sort((p, q) => p - q); return l.filter((v, i) => !i || v - l[i - 1] > 0.02); }
const inHole = (hs, u, v) => hs.some(o => u > o.u0 && u < o.u1 && v > o.v0 && v < o.v1);
// a face with holes, in cells: k is the material, col(p) the colour at a corner
function holed(k, ax, at, n, u0, u1, v0, v1, hs, col, su, sv) { const us = cuts(u0, u1, hs.flatMap(o => [o.u0, o.u1]), su || 0.8), vs = cuts(v0, v1, hs.flatMap(o => [o.v0, o.v1]), sv || 0.9), nv = NV(ax, n);
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const a = us[i], b = us[i + 1], c = vs[j], d = vs[j + 1]; if (inHole(hs, (a + b) / 2, (c + d) / 2)) continue; poly(k, [PT(ax, at, a, c), PT(ax, at, b, c), PT(ax, at, b, d), PT(ax, at, a, d)], nv, col); } }
// the solid stretches of a side at a height band (for what stops the walker and what stops sound): holes tall enough to walk through are gaps
function solid(u0, u1, hs) { const out = []; let a = u0; for (const o of hs.slice().sort((p, q) => p.u0 - q.u0)) { if (o.u0 > a) out.push([a, Math.min(o.u0, u1)]); a = Math.max(a, o.u1); } if (a < u1) out.push([a, u1]); return out.filter(s => s[1] - s[0] > 0.02); }

// ---------- the light in a room, worked out once: what the sky gives through its windows and its doorways, falling off across the room, darker in the corners
function lightAt(h, r, p, nrm) { let s = r.amb; for (const w of r.lights) { const dx = p[0] - w.x, dy = p[1] - w.y, dz = p[2] - w.z, d = Math.hypot(dx, dy, dz) || 0.01, go = Math.max(0, (dx * w.nx + dz * w.nz) / d) * 0.8 + 0.2, see = Math.max(0.15, -(dx * nrm.x + dy * nrm.y + dz * nrm.z) / d); s += w.k * go * see / (1 + d * d * 0.32); }
  const e = Math.min(p[0] - r.x0, r.x1 - p[0], p[2] - r.z0, r.z1 - p[2]), ev = Math.min(p[1] - r.lo, r.c - p[1]), ao = (0.72 + 0.28 * sstep(0, 0.7, e)) * (0.8 + 0.2 * sstep(0, 0.5, ev)); return Math.min(1.35, s * ao); }
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- one house
// H: { kind, lot, y0 (where it stands), x, z, face, rooms, open, group, ... }; l2w: a point of the house's frame in the world
function l2w(h, x, y, z) { const c = Math.cos(h.face), s = Math.sin(h.face); return new V3(h.x + x * c + z * s, h.y0 + y, h.z - x * s + z * c); }
function rectW(h, x0, z0, x1, z1) { const a = l2w(h, x0, 0, z0), b = l2w(h, x1, 0, z1); return { x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z) }; }
// standing as the streets would have stood it, and no lower than any ground under it
function plan(lot) { const sz = L.SIZE[lot.kind], r = lot.rect; let y = Math.max(groundH(lot.at[0], lot.at[1]), groundH(r[0], r[1]), groundH(r[2], r[1]), groundH(r[0], r[3]), groundH(r[2], r[3])) + 0.03; for (let x = r[0]; x <= r[2]; x += 1) for (let z = r[1]; z <= r[3]; z += 1) y = Math.max(y, groundH(x, z) + 0.05);
  const d = PLANS[lot.kind], h = { kind: lot.kind, lot, n: lot.n, x: lot.at[0], z: lot.at[1], face: lot.face, y0: y, sz, d, mv: [], cols: [], keyed: [], things: [], lights: [], key: lot.kind.replace('house_', '') };
  h.rooms = d.rooms.map(q => { const o = q[10] || {}, r0 = { id: q[0], name: q[1], x0: q[2], z0: q[3], x1: q[4], z1: q[5], f: q[6], c: q[7], fl: q[8], wl: q[9], up: o.up, n: o.n }; r0.lo = r0.up ? Math.min(r0.up[0], r0.up[1]) : r0.f; r0.key = 'hz' + h.key + r0.id; return r0; });
  const R = id => h.rooms.find(q => q.id === id); h.R = R; for (const r of h.rooms) r.bottom = !h.rooms.some(q => q !== r && q.lo < r.lo && q.x0 < r.x1 && q.x1 > r.x0 && q.z0 < r.z1 && q.z1 > r.z0);
  h.open = d.open.map(q => ({ a: R(q[0]), s: q[1], c: q[2], w: q[3], v0: q[4], v1: q[5], kind: q[6], b: q[7] ? R(q[7]) : null })).map(o => Object.assign(o, { u0: o.c - o.w / 2, u1: o.c + o.w / 2, walk: o.v1 - o.v0 > 1.9 }));
  // the daylight: each window into its room; each doorway between rooms passes a little on
  for (const r0 of h.rooms) { r0.lights = []; r0.amb = 0.34; }
  for (const o of h.open) { const sd0 = sideOf(o.a, o.s), m = (o.v0 + o.v1) / 2, area = o.w * (o.v1 - o.v0); if (o.kind === 'win' || o.kind === 'garage') { const p = PT(sd0.ax, sd0.at, o.c, m), n = NV(sd0.ax, sd0.n); o.a.lights.push({ x: p[0], y: p[1], z: p[2], nx: n.x, nz: n.z, k: 0.95 * Math.min(2.2, area) }); o.a.amb += 0.08 * Math.min(2, area); }
    else if (o.b) { for (const [rr0, sg] of [[o.a, 1], [o.b, -1]]) { const p = PT(sd0.ax, sd0.at - sd0.n * (sg < 0 ? T : 0), o.c, m), n = NV(sd0.ax, sd0.n * sg); rr0.lights.push({ x: p[0], y: p[1], z: p[2], nx: n.x, nz: n.z, k: 0.22 * area, door: 1 }); } } }
  return h; }

// the walls, floor and ceiling of each room, the lining of each opening, the trim; the outside: siding, foundation, roofs, gutters, the chimney; what stops the walker and what stops sound
function shell(h, g) { const d = h.d, tint = d.paper, fx = (x, z, sc) => fbm(x * sc + h.n * 7.1, z * sc + h.n * 3.3, 3);
  for (const r of h.rooms) { const wk = r.wl === 'paper' ? 'paper' : r.wl, wt = r.wl === 'paper' ? tint : r.wl === 'panel' ? [0.9, 0.86, 0.8] : r.wl === 'block' ? [0.78, 0.78, 0.76] : [0.86, 0.85, 0.8];
    // walls: rising damp along the foot, a grey-green bloom where the stain is
    for (const s of ['x0', 'x1', 'z0', 'z1']) { const sd0 = sideOf(r, s), hs = holesOf(h, r, s), nv = NV(sd0.ax, sd0.n);
      holed(wk, sd0.ax, sd0.at, sd0.n, sd0.u0, sd0.u1, r.lo, r.c, hs, p => { const lt = lightAt(h, r, p, nv), up = p[1] - r.lo, st = sstep(0.45, 0.75, fx(p[0] + p[2], p[1], 0.7)) * 0.35, damp = 1 - 0.3 * (1 - sstep(0, 0.6, up)); return [wt[0] * lt * damp * (1 - st * 0.9), wt[1] * lt * damp * (1 - st * 0.7), wt[2] * lt * damp * (1 - st)]; });
      if (!r.up && r.fl !== 'conc') for (const [a, b] of solid(sd0.u0, sd0.u1, hs.filter(o => o.v0 < r.f + 0.15))) { const p0 = PT(sd0.ax, sd0.at, a, r.f), p1 = PT(sd0.ax, sd0.at + sd0.n * 0.016, b, r.f + 0.09), k = lightAt(h, r, PT(sd0.ax, sd0.at, (a + b) / 2, r.f + 0.05), nv); B('trim', Math.min(p0[0], p1[0]), r.f, Math.min(p0[2], p1[2]), Math.max(p0[0], p1[0]), r.f + 0.09, Math.max(p0[2], p1[2]), mul(d.trimC, k * 0.9)); }
      // what stops the walker and sound, along the solid stretches
      const band = hs.filter(o => o.walk), wa = sd0.at - sd0.n * 0.06; for (const [a, b] of solid(sd0.u0, sd0.u1, band)) { const q = sd0.ax === 'x' ? rectW(h, Math.min(sd0.at, wa), a, Math.max(sd0.at, wa), b) : rectW(h, a, Math.min(sd0.at, wa), b, Math.max(sd0.at, wa)); h.cols.push(Object.assign(q, { y0: r.lo, y1: r.c })); walls.push([q.x0, q.z0, q.x1, q.z1, h.y0 + r.lo, h.y0 + r.c]); } }
    // the floor, and a carpet gone dark from a window left open
    if (!r.up) { const fk = r.fl, ft = fk === 'carpet' ? (r.id === 'den' ? [0.62, 0.5, 0.38] : r.id.startsWith('bed') || r.id === 'child' ? [0.66, 0.62, 0.7] : [0.74, 0.6, 0.46]) : fk === 'wood' ? [0.85, 0.8, 0.72] : WH, wet = r.id === d.wet ? r.lights.find(w => !w.door) : null;
      const us = cuts(r.x0, r.x1, [], 0.6), vs = cuts(r.z0, r.z1, [], 0.6), up = new V3(0, 1, 0); for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const a = us[i], b = us[i + 1], c = vs[j], e = vs[j + 1];
        poly(fk, [[a, r.f, c], [b, r.f, c], [b, r.f, e], [a, r.f, e]], up, p => { let k = lightAt(h, r, p, up) * (0.9 + 0.2 * fx(p[0], p[2], 0.9)); if (wet) { const dd = Math.hypot(p[0] - wet.x, p[2] - wet.z) + 0.6 * fx(p[0], p[2], 1.7); k *= 0.42 + 0.58 * sstep(0.6, 2.4, dd); } return mul(ft, k); }); } }
    // where the water had its way with it, a piece of it is down: the joists and the dark over them
    if (r.id === d.wet || r.id === 'kitchen') { const w = r.lights.find(q => !q.door); if (w && r.x1 - r.x0 > 2.6 && r.z1 - r.z0 > 2.6) { const cl = (v, p, q) => Math.min(q, Math.max(p, v)); r.gap = [cl(w.x + w.nx * 1.5 + 0.2, r.x0 + 1.1, r.x1 - 1.1), cl(w.z + w.nz * 1.5, r.z0 + 1.1, r.z1 - 1.1)]; const [gx, gz] = r.gap; B('dark', gx - 1.05, r.c + 0.13, gz - 1.05, gx + 1.05, r.c + 0.14, gz + 1.05); for (const [p, q, u, v] of [[-1.05, -1.04, -1.05, 1.05], [1.04, 1.05, -1.05, 1.05], [-1.05, 1.05, -1.05, -1.04], [-1.05, 1.05, 1.04, 1.05]]) B('dark', gx + p, r.c + 0.001, gz + u, gx + q, r.c + 0.13, gz + v); for (let k = -1; k <= 1; k++) B('wood', gx - 1.04, r.c + 0.012, gz + k * 0.42 - 0.02, gx + 1.04, r.c + 0.12, gz + k * 0.42 + 0.02, [0.3, 0.27, 0.23]); } }
    // the ceiling, with the water's rings in its picture and a broad stain where the roof has let go
    { const us = cuts(r.x0, r.x1, [], 0.7), vs = cuts(r.z0, r.z1, [], 0.7), dn = new V3(0, -1, 0); for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const a = us[i], b = us[i + 1], c = vs[j], e = vs[j + 1]; if (r.gap && Math.hypot((a + b) / 2 - r.gap[0], (c + e) / 2 - r.gap[1]) < 0.62) continue;
      poly('ceil', [[a, r.c, c], [b, r.c, c], [b, r.c, e], [a, r.c, e]], dn, p => { const k = lightAt(h, r, p, dn) * 0.92, st = sstep(0.5, 0.72, fx(p[0], p[2], 0.45)); return [k * (1 - 0.25 * st), k * (1 - 0.33 * st), k * (1 - 0.5 * st)]; }); } }
    // a flight of stairs: treads and risers on a solid under them, a rail along the wall
    if (r.up) { const [a0, a1] = r.up, n = r.n, run = (r.z1 - r.z0) / n; for (let i = 0; i < n; i++) { const y = a0 + (a1 - a0) * (i + 1) / n, z0 = r.z0 + i * run, k = lightAt(h, r, [(r.x0 + r.x1) / 2, y, z0 + run / 2], new V3(0, 1, 0)); B('wood', r.x0, r.lo - 0.02, z0, r.x1, y, z0 + run + (i < n - 1 ? 0 : 0), mul([0.8, 0.74, 0.66], k)); B('trim', r.x0, y - 0.004, z0 - 0.02, r.x1, y + 0.012, z0 + 0.03, mul(d.trimC, k)); }
      const rx = r.x1 - 0.07, ya = a0 + (a1 - a0) / n + 0.88, yb = a1 + 0.88, za = r.z0 + 0.1, zb = r.z1 - 0.1; bar('cab', [rx, ya, za], [rx, yb - (a1 - a0) / n * 0.4, zb], 0.05, 0.045, [0.5, 0.4, 0.3]); for (const t of [0.12, 0.5, 0.88]) { const z = za + (zb - za) * t, y = ya + (yb - ya) * t - 0.05; B('steelIn', rx, y - 0.02, z - 0.012, r.x1, y + 0.005, z + 0.012, [0.5, 0.5, 0.48]); } } }
  // the linings: each opening's sides, head and sill from one face of the wall to the other; casings round doors on both faces
  for (const o of h.open) { const sd0 = sideOf(o.a, o.s), a = sd0.at, b = sd0.at - sd0.n * T, ax = sd0.ax, mn = Math.min(a, b), mx = Math.max(a, b), k = lightAt(h, o.a, PT(ax, a, o.c, (o.v0 + o.v1) / 2), NV(ax, -sd0.n)) * 0.9, col = mul(d.trimC, k), ext = !o.b;
    const box = (u0, v0, w0, u1, v1, w1, kk, cc) => ax === 'x' ? B(kk || 'trim', w0, v0, u0, w1, v1, u1, cc || col) : B(kk || 'trim', u0, v0, w0, u1, v1, w1, cc || col);
    // the lining is a thin board on each side of the hole, so the cut never shows the inside of the wall
    box(o.u0 - 0.02, o.v0, mn, o.u0, o.v1, mx); box(o.u1, o.v0, mn, o.u1 + 0.02, o.v1, mx); box(o.u0 - 0.02, o.v1, mn, o.u1 + 0.02, o.v1 + 0.02, mx); if (o.v0 > Math.max(o.a.f, o.b ? o.b.f : -9) + 0.05 || ext || o.kind === 'arch') box(o.u0, o.v0 - 0.02, mn, o.u1, o.v0, mx, o.kind === 'win' ? 'trim' : o.a.fl === 'conc' ? 'conc' : 'wood');
    if (o.kind !== 'win' && o.kind !== 'garage') for (const [w, sg] of [[a, sd0.n], ...(o.b ? [[b, -sd0.n]] : [])]) { const w1 = w + sg * 0.018; box(o.u0 - 0.08, o.v0, Math.min(w, w1), o.u0 - 0.01, o.v1 + 0.07, Math.max(w, w1)); box(o.u1 + 0.01, o.v0, Math.min(w, w1), o.u1 + 0.08, o.v1 + 0.07, Math.max(w, w1)); box(o.u0 - 0.08, o.v1 + 0.01, Math.min(w, w1), o.u1 + 0.08, o.v1 + 0.08, Math.max(w, w1)); }
    if (o.kind === 'win') { const wo = sd0.at - sd0.n * (T + 0.01), wi = sd0.at - sd0.n * 0.04, f = 0.045;
      // inside: a sill board; in the hole: an aluminium frame near the outer face, a rail across the middle, the glass
      box(o.u0 - 0.06, o.v0 - 0.03, Math.min(a, a + sd0.n * 0.05), o.u1 + 0.06, o.v0 + 0.005, Math.max(a, a + sd0.n * 0.05)); const lo2 = Math.min(wo, wi + sd0.n * 0.0), hi2 = Math.max(wo, wo + sd0.n * 0.05), ac = [0.86, 0.86, 0.84];
      box(o.u0, o.v0, lo2, o.u0 + f, o.v1, hi2, 'alu', ac); box(o.u1 - f, o.v0, lo2, o.u1, o.v1, hi2, 'alu', ac); box(o.u0, o.v0, lo2, o.u1, o.v0 + f, hi2, 'alu', ac); box(o.u0, o.v1 - f, lo2, o.u1, o.v1, hi2, 'alu', ac); box(o.u0, (o.v0 + o.v1) / 2 - 0.02, lo2, o.u1, (o.v0 + o.v1) / 2 + 0.02, hi2, 'alu', ac); if (o.w > 1.3) box(o.c - 0.02, o.v0, lo2, o.c + 0.02, o.v1, hi2, 'alu', ac);
      const gw = (lo2 + hi2) / 2; poly('glass', [PT(ax, gw, o.u0 + f, o.v0 + f), PT(ax, gw, o.u1 - f, o.v0 + f), PT(ax, gw, o.u1 - f, o.v1 - f), PT(ax, gw, o.u0 + f, o.v1 - f)], NV(ax, -sd0.n), [0.8, 0.82, 0.8]); } }
  // curtains at the windows of the rooms people sat and slept in: two panels drawn back, folded, faded, on a rod
  const CUR = { house_ranch: [0.66, 0.56, 0.38], house_split: [0.5, 0.56, 0.52], house_twostorey: [0.62, 0.46, 0.44] }[h.kind];
  for (const o of h.open) { if (o.kind !== 'win' || o.w < 0.9 || /bath|garage|den/.test(o.a.id) && o.a.id !== 'den') continue; const sd0 = sideOf(o.a, o.s), ax = sd0.ax, n = sd0.n, w0 = sd0.at + n * 0.08, top = Math.min(o.a.c - 0.04, o.v1 + 0.14), bot = /kitchen|bath/.test(o.a.id) ? o.v0 + 0.03 : o.v0 - o.a.f < 1.0 ? o.a.f + 0.03 : o.v0 - 0.18, cu0 = sd0.u0 + 0.03, cu1 = sd0.u1 - 0.03, k = lightAt(h, o.a, PT(ax, sd0.at, o.c, (o.v0 + o.v1) / 2), NV(ax, n)) * 0.85;
    for (const [a, b] of [[Math.max(cu0, o.u0 - 0.28), o.u0 + 0.16 + rnd() * 0.12], [o.u1 - 0.16 - rnd() * 0.12, Math.min(cu1, o.u1 + 0.28)]]) { const N = 9, hang = bot + (rnd() < 0.2 ? rr(0.05, 0.25) : 0); for (let i = 0; i < N; i++) { const u0 = a + (b - a) * i / N, u1 = a + (b - a) * (i + 1) / N, d0 = 0.035 * Math.sin(i * 1.9), d1 = 0.035 * Math.sin((i + 1) * 1.9), c = mul(CUR, k * (0.85 + 0.25 * ((i % 2) ? 1 : 0.7)));
        poly('cloth', [PT(ax, w0 + n * d0, u0, hang), PT(ax, w0 + n * d1, u1, hang + 0.01), PT(ax, w0 + n * d1, u1, top), PT(ax, w0 + n * d0, u0, top)], NV(ax, -n), p0 => mul(c, 0.75 + 0.25 * sstep(hang, top, p0[1]))); } }
    { const r0 = PT(ax, w0 + n * 0.01, Math.max(cu0, o.u0 - 0.34), top + 0.02), r1 = PT(ax, w0 + n * 0.03, Math.min(cu1, o.u1 + 0.34), top + 0.05); B('steelIn', Math.min(r0[0], r1[0]), r0[1], Math.min(r0[2], r1[2]), Math.max(r0[0], r1[0]), r1[1], Math.max(r0[2], r1[2]), [0.55, 0.52, 0.45]); } }
  // a picture or two on the walls, hung where there is wall to hang them, not quite straight; and papers on the floors
  for (const r of h.rooms) { if (r.up || /garage|bath|hall|entry|landing/.test(r.id + r.name)) continue; let n0 = 0; for (const s of ['x0', 'x1', 'z0', 'z1']) { if (n0 >= 2 || rnd() < 0.35) continue; const sd0 = sideOf(r, s), hs = holesOf(h, r, s).filter(o => o.v1 > r.f + 1.1), st = solid(sd0.u0 + 0.3, sd0.u1 - 0.3, hs.map(o => ({ u0: o.u0 - 0.3, u1: o.u1 + 0.3 }))).sort((p0, q0) => (q0[1] - q0[0]) - (p0[1] - p0[0]))[0]; if (!st || st[1] - st[0] < 0.7) continue; n0++;
      const u = (st[0] + st[1]) / 2 + rr(-0.2, 0.2), y = r.f + rr(1.45, 1.6), fw = rr(0.32, 0.5), fh = fw * rr(0.75, 1.3), tilt = rr(-0.06, 0.06), nv = NV(sd0.ax, sd0.n), at = sd0.at + sd0.n * 0.02, c = PT(sd0.ax, at, u, y), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), nv).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), tilt)), k = lightAt(h, r, c, nv);
      const M4 = (lx, ly, lz, sx, sy, sz) => new THREE.Matrix4().compose(new V3(lx, ly, lz).applyQuaternion(q).add(new V3(c[0], c[1], c[2])), q, new V3(sx, sy, sz)); for (const [lx, ly, sx, sy] of [[-fw / 2, 0, 0.03, fh + 0.03], [fw / 2, 0, 0.03, fh + 0.03], [0, fh / 2, fw, 0.03], [0, -fh / 2, fw, 0.03]]) put('cab', UB, M4(lx, ly, 0, sx, sy, 0.025), mul([0.42, 0.3, 0.2], k)); put('photo', new THREE.PlaneGeometry(1, 1), M4(0, 0, 0.004, fw - 0.02, fh - 0.02, 1), WH); }
    if (r.fl === 'carpet' || r.fl === 'lino') for (let i = 0; i < 3; i++) { if (rnd() < 0.4) continue; const x = rr(r.x0 + 0.4, r.x1 - 0.4), z = rr(r.z0 + 0.4, r.z1 - 0.4), m4 = new THREE.Matrix4().compose(new V3(x, r.f + 0.004 + i * 0.002, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-0.03, 0.03), rnd() * 6.28, rr(-0.03, 0.03))), new V3(0.21, 0.002, 0.297)); put('trim', UB, m4, mul([0.86, 0.82, 0.72], lightAt(h, r, [x, r.f, z], new V3(0, 1, 0)) * rr(0.8, 1))); } }
  // ---------- outside
  for (const w of d.wings) { const [x0, z0, x1, z1] = w.r, e = w.eave, sides = ['x0', 'x1', 'z0', 'z1'].filter(s => !(w.skip || []).includes(s)), tintS = d.tint;
    for (const s of sides) { const sd0 = sideOf({ x0, z0, x1, z1 }, s), out = -sd0.n, ax = sd0.ax, at = sd0.at, from = (w.from && w.from[s] !== undefined) ? w.from[s] : -1.2;
      // the holes of this face: openings to the outside whose wall is this one
      const hs = h.open.filter(o => !o.b && (() => { const q = sideOf(o.a, o.s); return q.ax === ax && Math.abs(q.at - q.n * T - at) < 0.02; })()).map(o => ({ u0: o.u0, u1: o.u1, v0: o.v0, v1: o.v1 }));
      const col = p => { const uu = ax === 'x' ? p[2] : p[0], dr = hs.reduce((m, o) => uu > o.u0 - 0.1 && uu < o.u1 + 0.1 && p[1] < o.v0 ? Math.max(m, 1 - (o.v0 - p[1]) / 1.4) : m, 0), gr = (1 - 0.42 * (1 - sstep(0.2, 1.3, p[1]))) * (1 - 0.22 * Math.max(0, dr)), st = 0.78 + 0.3 * fx(p[0] + p[2] + 17 * out, p[1] * 1.6, 0.45), ev = sstep(e - 1.2, e, p[1]) * 0.25, mo = sstep(0.5, 0.75, fx(p[0] * 1.3 + p[2], p[1] * 0.6, 0.8)) * 0.35 + ev; return [tintS[0] * gr * st * (1 - mo * 0.7), tintS[1] * gr * st * (1 - mo * 0.45), tintS[2] * gr * st * (1 - mo * 0.8)]; };
      if (from < 0.25) holed('found', ax, at, out, sd0.u0, sd0.u1, from, 0.25, hs, [0.72, 0.72, 0.7], 2, 1); holed('siding', ax, at, out, sd0.u0, sd0.u1, Math.max(from, 0.25), e, hs, col, 1.2, 1.2);
      // what stops the walker outside: the solid stretches at the height of a door
      // (a door whose sill is up some steps is a door too: under it the wall is solid only as high as the sill. Before the walker moved in short steps this 6 cm of wall was
      // stepped through without anyone knowing it stood across such a door)
      if (from < 0.25) { const doors = hs.filter(q => q.v1 - q.v0 > 1.6), mk = (a, b, y1) => { const wa = at + out * 0.06, q = ax === 'x' ? rectW(h, Math.min(at, wa), a, Math.max(at, wa), b) : rectW(h, a, Math.min(at, wa), b, Math.max(at, wa)); h.cols.push(Object.assign(q, { y0: -99, y1 })); }; for (const [a, b] of solid(sd0.u0, sd0.u1, doors)) mk(a, b, 99); for (const q of doors) if (q.v0 >= 0.4) mk(q.u0, q.u1, q.v0 - 0.12); }
      // the gable: a triangle of siding up to where the roof is
      if ((w.axis === 'x' && ax === 'x') || (w.axis === 'z' && ax === 'z')) { const half = (sd0.u1 - sd0.u0) / 2, rid = e + half * w.p; poly('siding', [PT(ax, at, sd0.u0, e), PT(ax, at, sd0.u1, e), PT(ax, at, (sd0.u0 + sd0.u1) / 2, rid)], NV(ax, out), col); } }
    roof(h, w); }
  if (d.chimney) { const [a0, b0, a1, b1, top] = d.chimney, bc = [0.8, 0.72, 0.68]; B('brick', a0, -0.5, b0, a1, top, b1, bc); B('found', a0 - 0.05, top, b0 - 0.05, a1 + 0.05, top + 0.1, b1 + 0.05, [0.6, 0.6, 0.58]); B('dark', a0 + 0.12, top + 0.1, b0 + 0.25, a1 - 0.12, top + 0.12, b1 - 0.25); h.cols.push(Object.assign(rectW(h, a0, b0, a1, b1), { y0: -99, y1: 99 })); }
  if (d.stoop) { const [a0, b0, a1, b1] = d.stoop, top = (d.stoopTop || F) - 0.02, n = Math.max(2, Math.round(top / 0.19)), rise = top / n, run = 0.3; B('found', a0, -1.2, b0, a1, top, b1, [0.7, 0.7, 0.68]); zones.push(Object.assign(rectW(h, a0, b0, a1, b1), { y: h.y0 + top, indoor: 0, ground: 'stone', name: 'the front step' }));
    for (let i = 1; i < n; i++) { const y = top - i * rise, z1 = b0 - (i - 1) * run, z0 = z1 - run; B('found', a0, -1.2, z0, a1, y, z1, mul([0.68, 0.68, 0.66], 1 - 0.03 * i)); zones.push(Object.assign(rectW(h, a0, z0, a1, z1), { y: h.y0 + y, indoor: 0, ground: 'stone', name: 'the front steps' })); }
    if (n > 3) for (const x of [a0 + 0.04, a1 - 0.04]) { const zf = b0 - (n - 1) * run + 0.1; for (const [z, y] of [[b1 - 0.05, top], [b0, top], [zf, rise]]) B('alu', x - 0.015, y, z - 0.015, x + 0.015, y + 0.9, z + 0.015, [0.25, 0.25, 0.24]); bar('alu', [x, top + 0.9, b1 - 0.05], [x, top + 0.9, b0], 0.035, 0.035, [0.25, 0.25, 0.24]); bar('alu', [x, top + 0.9, b0], [x, rise + 0.9, zf], 0.035, 0.035, [0.25, 0.25, 0.24]); h.cols.push(Object.assign(rectW(h, x - 0.04, zf, x + 0.04, b1), { y0: -99, y1: 99 })); } }
  if (d.porch) porch(h, d.porch);
  // the drive, from the street to the garage or the front step
  { const dx = h.kind === 'house_ranch' ? 5.24 : h.kind === 'house_split' ? 0.5 : 2.0, dw = h.kind === 'house_ranch' ? 1.6 : 0.7, z0 = { house_ranch: -4.45, house_split: -8.4, house_twostorey: -6.95 }[h.kind], zr = -Math.abs(h.lot.road - h.z) + 3.2, n = 8; for (let i = 0; i < n; i++) { const za = z0 + (zr - z0) * i / n, zb = z0 + (zr - z0) * (i + 1) / n, pts = [[dx - dw, za], [dx + dw, za], [dx + dw, zb], [dx - dw, zb]].map(([x, z]) => { const p = l2w(h, x, 0, z); return [x, groundH(p.x, p.z) - h.y0 + 0.04, z]; }); poly('drive', pts, new V3(0, 1, 0), [0.62, 0.62, 0.6]); } } }

// a gable roof over a wing: shingles on both slopes, the eaves and rakes closed underneath and boarded at the edge, a ridge cap, gutters and downpipes
function roof(h, w) { const [x0, z0, x1, z1] = w.r, e = w.eave, p = w.p, [ox0, ox1, oz0, oz1] = w.oh, th = 0.16, alongX = w.axis === 'x', sc = [0.92, 0.92, 0.9], fc = [0.86, 0.86, 0.82];
  // in the slope's own terms: a runs along the ridge, b across it; a point is turned back into x and z
  const A0 = alongX ? x0 - ox0 : z0 - oz0, A1 = alongX ? x1 + ox1 : z1 + oz1, b0 = alongX ? z0 : x0, b1 = alongX ? z1 : x1, ob0 = alongX ? oz0 : ox0, ob1 = alongX ? oz1 : ox1, bm = (b0 + b1) / 2, ridge = e + (bm - b0) * p, Q = (a, y, b) => alongX ? [a, y, b] : [b, y, a];
  for (const [bw, ob, sg] of [[b0, ob0, -1], [b1, ob1, 1]]) { const be = bw + sg * ob, ye = e - ob * p, nUp = alongX ? new V3(0, 1, sg * p).normalize() : new V3(sg * p, 1, 0).normalize(), nDn = nUp.clone().negate();
    poly('shingle', [Q(A0, ye, be), Q(A1, ye, be), Q(A1, ridge, bm), Q(A0, ridge, bm)], nUp, p2 => { const k = 0.85 + 0.25 * fbm(p2[0] * 0.3 + h.n, p2[2] * 0.3, 2); return mul(sc, k); });
    // underneath the overhang, parallel to the slope, from the edge to the wall (and over the rakes)
    if (ob > 0) poly('fascia', [Q(A0, ye - th, be), Q(A1, ye - th, be), Q(A1, e - th, bw), Q(A0, e - th, bw)], nDn, mul(fc, 0.7));
    for (const [aa, oa] of [[A0, alongX ? ox0 : oz0], [A1, alongX ? ox1 : oz1]]) if (oa > 0) { const ain = aa === A0 ? aa + oa : aa - oa; poly('fascia', [Q(aa, ye - th, be), Q(ain, ye - th, be), Q(ain, ridge - th, bm), Q(aa, ridge - th, bm)], nDn, mul(fc, 0.7)); }
    // the board along the eave and up each rake
    if (ob > 0) poly('fascia', [Q(A0, ye - th - 0.04, be), Q(A1, ye - th - 0.04, be), Q(A1, ye + 0.01, be), Q(A0, ye + 0.01, be)], alongX ? new V3(0, 0, sg) : new V3(sg, 0, 0), fc);
    for (const aa of [A0, A1]) poly('fascia', [Q(aa, ye - th - 0.04, be), Q(aa, ye + 0.01, be), Q(aa, ridge + 0.01, bm), Q(aa, ridge - th - 0.04, bm)], alongX ? new V3(aa === A0 ? -1 : 1, 0, 0) : new V3(0, 0, aa === A0 ? -1 : 1), fc);
    // a gutter under the eave, sagging, with a downpipe at one end
    if (ob > 0) { const gb = be + sg * 0.06, gy = ye - th - 0.02; for (let i = 0; i < 6; i++) { const a = A0 + (A1 - A0) * i / 6, b = A0 + (A1 - A0) * (i + 1) / 6, sag = 0.03 * Math.sin((i + 0.5) / 6 * PI), lo = Q(a, gy - 0.11 - sag, gb - 0.06), hi = Q(b, gy - sag, gb + 0.06); B('alu', Math.min(lo[0], hi[0]), lo[1], Math.min(lo[2], hi[2]), Math.max(lo[0], hi[0]), hi[1], Math.max(lo[2], hi[2]), [0.78, 0.78, 0.74]); }
      const da = (sg < 0 ? A1 : A0) + (sg < 0 ? -0.35 : 0.35), wallB = bw + sg * 0.07, q0 = Q(da - 0.04, -0.3, wallB - 0.04), q1 = Q(da + 0.04, gy - 0.1, wallB + 0.04); B('alu', Math.min(q0[0], q1[0]), -0.3, Math.min(q0[2], q1[2]), Math.max(q0[0], q1[0]), gy - 0.1, Math.max(q0[2], q1[2]), [0.76, 0.76, 0.72]); } }
  { const r0 = Q(A0, ridge - 0.02, bm - 0.13), r1 = Q(A1, ridge + 0.05, bm + 0.13); B('shingle', Math.min(r0[0], r1[0]), r0[1], Math.min(r0[2], r1[2]), Math.max(r0[0], r1[0]), r1[1], Math.max(r0[2], r1[2]), mul(sc, 0.8)); } }

// the porch of the two-storey: a deck on posts, a ceiling of boards, a shed roof, a rail with spindles, two steps down, and the swing
function porch(h, [x0, z0, x1, z1]) { const top = F, ce = C, fc = [0.86, 0.85, 0.8];
  B('deck', x0, -0.5, z0, x1, top, z1, [0.62, 0.6, 0.56]); B('found', x0, -0.5, z0 - 0.01, x1, 0.05, z0 + 0.06, [0.6, 0.6, 0.58]);
  poly('fascia', [[x0, ce, z0], [x1, ce, z0], [x1, ce, z1], [x0, ce, z1]], new V3(0, -1, 0), mul(fc, 0.7)); B('fascia', x0 - 0.05, ce - 0.02, z0 - 0.12, x1 + 0.05, ce + 0.22, z0 + 0.02, fc); for (const x of [x0, x1]) B('fascia', x - 0.04, ce - 0.02, z0, x + 0.04, ce + 0.22, z1, fc);
  const ye = ce + 0.2, yr = 3.4, n = new V3(0, 1, 0.18).normalize(); poly('shingle', [[x0 - 0.15, ye, z0 - 0.18], [x1 + 0.15, ye, z0 - 0.18], [x1 + 0.15, yr, z1], [x0 - 0.15, yr, z1]], n, [0.86, 0.86, 0.84]);
  for (const x of [x0 - 0.15, x1 + 0.15]) poly('fascia', [[x, ye - 0.05, z0 - 0.18], [x, yr - 0.05, z1], [x, yr + 0.01, z1], [x, ye + 0.01, z0 - 0.18]], new V3(Math.sign(x), 0, 0), fc);
  for (const x of [x0, x1]) poly('fascia', [[x, ce, z0], [x, ce, z1], [x, yr, z1], [x, ye, z0]], new V3(Math.sign(x), 0, 0), fc);
  // posts, rail and spindles, open at the steps
  const posts = [x0 + 0.12, -1.0, 1.1, 3.0, x1 - 0.12], gap = [1.25, 2.85], pz = z0 + 0.15; for (const x of posts) { B('fascia', x - 0.07, top, pz - 0.07, x + 0.07, ce, pz + 0.07, fc); h.cols.push(Object.assign(rectW(h, x - 0.08, pz - 0.08, x + 0.08, pz + 0.08), { y0: -99, y1: 99 })); }
  for (let i = 0; i < posts.length - 1; i++) { const a = posts[i] + 0.07, b = posts[i + 1] - 0.07; if (a > gap[0] - 0.2 && b < gap[1] + 0.2) continue; B('fascia', a, top + 0.84, pz - 0.04, b, top + 0.9, pz + 0.04, fc); B('fascia', a, top + 0.08, pz - 0.03, b, top + 0.13, pz + 0.03, fc); for (let x = a + 0.06; x < b - 0.03; x += 0.12) B('fascia', x - 0.017, top + 0.13, pz - 0.017, x + 0.017, top + 0.84, pz + 0.017, mul(fc, 0.95)); h.cols.push(Object.assign(rectW(h, a, pz - 0.05, b, pz + 0.05), { y0: -99, y1: 99 })); }
  for (const x of [x0 + 0.08, x1 - 0.08]) { B('fascia', x - 0.04, top + 0.84, z0 + 0.15, x + 0.04, top + 0.9, z1, fc); for (let z = z0 + 0.3; z < z1 - 0.05; z += 0.12) B('fascia', x - 0.017, top + 0.13, z - 0.017, x + 0.017, top + 0.84, z + 0.017, mul(fc, 0.95)); h.cols.push(Object.assign(rectW(h, x - 0.05, z0 + 0.15, x + 0.05, z1), { y0: -99, y1: 99 })); }
  B('deck', gap[0], -0.5, z0 - 0.3, gap[1], 0.2, z0, [0.58, 0.56, 0.52]); B('deck', gap[0], -0.5, z0 - 0.6, gap[1], 0.1, z0 - 0.3, [0.56, 0.54, 0.5]);
  zones.push(Object.assign(rectW(h, x0, z0, x1, z1), { y: h.y0 + top, indoor: 0, ground: 'wood', floor: 'deck', name: 'the porch', size: 0.4, damp: 0.5, wet: 0.3, h: ce }), Object.assign(rectW(h, gap[0], z0 - 0.3, gap[1], z0), { y: h.y0 + 0.2, indoor: 0, ground: 'wood', name: 'the porch steps' }), Object.assign(rectW(h, gap[0], z0 - 0.6, gap[1], z0 - 0.3), { y: h.y0 + 0.1, indoor: 0, ground: 'wood', name: 'the porch steps' })); }

// ---------- the zones that say where the floor is and what it is: each room, each tread, and the gap of each opening. Rooms over rooms are told apart by the walker's height (see frame)
const GROUND = { carpet: STEP_AS.carpet, lino: STEP_AS.lino, wood: 'wood', conc: STEP_AS.concrete };
function floors(h) { const stacked = h.kind !== 'house_ranch';
  for (const r of h.rooms) { const air = { size: Math.min(0.6, 0.2 + (r.x1 - r.x0) * (r.z1 - r.z0) / 90), damp: r.fl === 'carpet' ? 0.62 : 0.4, wet: r.fl === 'conc' ? 0.55 : 0.35, h: r.c - r.lo, indoor: 1, ground: GROUND[r.fl], floor: r.fl, name: r.name, house: h.kind };
    if (r.up) { const [a0, a1] = r.up, run = (r.z1 - r.z0) / r.n; for (let i = 0; i < r.n; i++) zones.push(Object.assign(rectW(h, r.x0, r.z0 + i * run, r.x1, r.z0 + (i + 1) * run), air, { y: h.y0 + a0 + (a1 - a0) * (i + 1) / r.n, ground: 'wood', floor: 'wood' })); continue; }
    zones.push(Object.assign(rectW(h, r.x0, r.z0, r.x1, r.z1), air, { y: h.y0 + r.f }, stacked ? { need: r.key } : {})); }
  for (const o of h.open) { if (!o.walk) continue; const sd0 = sideOf(o.a, o.s), w0 = sd0.at, w1 = sd0.at - sd0.n * (T + 0.01), q = sd0.ax === 'x' ? rectW(h, Math.min(w0, w1), o.u0, Math.max(w0, w1), o.u1) : rectW(h, o.u0, Math.min(w0, w1), o.u1, Math.max(w0, w1)), r = o.a.up ? o.b : o.a;
    zones.push(Object.assign(q, { y: h.y0 + o.v0, indoor: o.b ? 1 : 0, ground: GROUND[r.fl], floor: r.fl, name: r.name, house: h.kind }, stacked && !r.up ? { need: r.key } : {})); } }

// ---------- things that move: a door on its hinge, a drawer on its runners, a lid, a handset. k goes from 0 (shut) to 1 (open)
function mover(h, o) { o.k = o.k || 0; o.to = o.to === undefined ? o.k : o.to; h.mv.push(o); o.apply(); return o; }
const strike = (o, v, hard) => { if (!A.ready) return; post({ type: 'strike', key: o.id, d: sd(o), vel: v, hard: hard === undefined ? 0.4 : hard }); touch(o.id, o); };
// E on a thing: what it opens, and its name in the option line
function opens(o, mv, says) { o.use = () => { mv.to = mv.to > 0.5 ? 0 : 1; strike(o, 0.22, 0.3); if (mv.on) mv.on(mv.to); }; Object.defineProperty(o, 'useName', { get: () => mv.to > 0.5 ? says[1] : says[0], configurable: true }); o.mv = mv; return o; }
const objAt = (h, name, mat, size, x, y, z, o) => { const ob = addObj(Object.assign({ name, mat, size, pos: l2w(h, x, y, z), r: 0.5, verbs: 'sr', far: 2.8, house: h.kind }, o)); h.things.push(ob); return ob; };

// doors from the house models: the leaf hangs from a hinge on one side of its opening and swings into the room the opening belongs to
function doors(h, inner) { let n = 0; for (const o of h.open) { if (!['door', 'front', 'back'].includes(o.kind)) continue; const sd0 = sideOf(o.a, o.s), ax = sd0.ax, w = sd0.at - sd0.n * T / 2, pv = new THREE.Group(), name = o.kind === 'front' ? 'front_door' : o.kind === 'back' ? 'back_door' : 'inner_door_' + (1 + (n++ % 4));
    const leaf = node(h.kind, name, [0.96, 2.04, 0.045]); leaf.position.set(o.w / 2, 0, 0); leaf.scale.x = o.w / 0.96; pv.add(leaf); const hp = PT(ax, w, o.u0, o.v0); pv.position.set(hp[0], hp[1], hp[2]); const base = ax === 'z' ? 0 : -H2; pv.rotation.y = base; inner.add(pv); inAll(leaf);
    const into = ax === 'z' ? -sd0.n : sd0.n, ext = !o.b, shut = ext || (rnd() < 0.18), ajar = shut ? 0 : rr(0.55, 1), col = Object.assign(ax === 'z' ? rectW(h, o.u0, Math.min(w - 0.03, w + 0.03), o.u1, Math.max(w - 0.03, w + 0.03)) : rectW(h, Math.min(w - 0.03, w + 0.03), o.u0, Math.max(w - 0.03, w + 0.03), o.u1), { y0: o.v0 - 0.5, y1: o.v1, door: 1 });
    const mv = mover(h, { g: pv, k: ajar, to: ajar, col, apply() { pv.rotation.y = base + into * this.k * 1.75; this.col.off = this.k > 0.25; } }); h.cols.push(col);
    const mid = PT(ax, w, o.c, o.v0 + 1.05), th = objAt(h, ext ? (o.kind === 'front' ? 'the front door' : 'the back door') : 'a door', 'wood', 1.6, mid[0], mid[1], mid[2], { r: 0.55, isle: ext ? 'hollow-core door, swollen' : 'hollow-core door', mesh: leaf }); th.pos.copy(l2w(h, mid[0], mid[1], mid[2])); opens(th, mv, ['open it', 'shut it']); o.leaf = mv; } }

// the garage door, half up: panels of ribbed steel, the lower two hanging in the opening, the upper two run back on their tracks under the ceiling
function garageDoor(h, o) { const sd0 = sideOf(o.a, o.s), z = sd0.at - T / 2, ph = (o.v1 - o.v0) / 4, c = [0.78, 0.78, 0.74], g0 = o.v1 - 2 * ph;
  for (let i = 0; i < 2; i++) { const y0 = g0 + i * ph; B('alu', o.u0 + 0.02, y0 + 0.01, z - 0.02, o.u1 - 0.02, y0 + ph - 0.01, z + 0.02, mul(c, 0.95 - i * 0.05)); for (let k = 1; k < 3; k++) B('alu', o.u0 + 0.05, y0 + k * ph / 3 - 0.008, z - 0.03, o.u1 - 0.05, y0 + k * ph / 3 + 0.008, z - 0.02, mul(c, 0.8)); }
  for (let i = 0; i < 2; i++) { const z0 = sd0.at + 0.05 + i * ph; B('alu', o.u0 + 0.02, o.v1 - 0.03, z0, o.u1 - 0.02, o.v1 + 0.01, z0 + ph - 0.02, mul(c, 0.85)); }
  for (const x of [o.u0 - 0.04, o.u1 + 0.01]) { B('steelIn', x, o.v0, z - 0.02, x + 0.03, o.v1 + 0.05, z + 0.06, [0.6, 0.6, 0.6]); B('steelIn', x, o.v1 + 0.02, sd0.at, x + 0.03, o.v1 + 0.06, sd0.at + 2.6, [0.6, 0.6, 0.6]); }
  B('steelIn', o.c - 0.1, o.v1 + 0.02, sd0.at + 2.4, o.c + 0.1, o.v1 + 0.12, sd0.at + 2.9, [0.5, 0.5, 0.5]);
  // it stops the walker: there is room under it only for a dog
  h.cols.push(Object.assign(rectW(h, o.u0, z - 0.06, o.u1, z + 0.06), { y0: -99, y1: 99 }));
  const mid = l2w(h, o.c, g0 + ph, z); h.things.push(addObj({ name: 'the garage door', mat: 'corrugated', size: 2.6, pos: mid, r: 1.3, verbs: 'sr', far: 3.4, isle: 'steel sectional door', house: h.kind })); }

// ---------- the furniture. fit(): a thing out of the set, standing in a room, read indoors, taking the walker's way where it stands
const SETSIZE = { tv_console: [0.98, 0.75, 0.6], sofa: [2.2, 0.95, 0.86], armchair: [0.95, 0.98, 0.9], coffee_table: [1.3, 0.42, 0.64], fridge: [0.78, 1.78, 0.69], stove: [0.76, 0.9, 0.73], kitchen_table: [1.54, 0.8, 0.82], chair: [0.47, 0.94, 0.47], wall_phone: [0.17, 0.34, 0.11],
  stereo_stack: [0.56, 0.56, 0.43], vcr: [0.46, 0.11, 0.35], bed_single: [1.0, 0.78, 2.0], dresser: [1.2, 0.84, 0.5], toy_keyboard: [0.64, 0.11, 0.27], ceiling_fan: [1.38, 0.38, 1.38], washing_line: [2.5, 2.0, 1.33], piano_upright: [1.5, 1.4, 0.6] };
function fit(h, inner, part0, x, y, z, yaw, o) { o = o || {}; const m = node('home_set', part0, SETSIZE[part0]); m.position.set(x, y, z); m.rotation.y = yaw || 0; if (o.tilt) m.rotation.z = o.tilt; if (o.pitch) m.rotation.x = o.pitch; inner.add(m); inAll(m);
  if (o.block) { const [w, d] = SETSIZE[part0], c = Math.abs(Math.sin(yaw || 0)) > 0.5, hw = (c ? d : w) / 2, hd = (c ? w : d) / 2; h.cols.push(Object.assign(rectW(h, x - hw + 0.06, z - hd + 0.06, x + hw - 0.06, z + hd - 0.06), { y0: y - 0.6, y1: y + 2 })); }
  if (o.obj) { const s = SETSIZE[part0], ob = objAt(h, o.obj.name, o.obj.mat, o.obj.size || Math.max(...s), x, y + s[1] * 0.6, z, Object.assign({ r: Math.max(0.3, Math.max(s[0], s[2]) * 0.5), mesh: m }, o.obj)); ob.pos.copy(l2w(h, x, y + s[1] * 0.6, z)); m.obj = ob; } return m; }
// the hinged part of a piece already standing: turned about its own hinge, slid along its own front
function hingeOf(h, m, part0, apply) { const g = node(m, part0); return mover(h, { g, apply() { apply(g, this.k); } }); }

// counters and cupboards along a wall, with a sink, made here (the set has none): a carcass on a dark kick, doors with handles, a laminate top. side: the wall they stand against
function counter(h, r, side, u0, u1, sinkAt) { const sd0 = sideOf(r, side), ax = sd0.ax, n = sd0.n, d0 = sd0.at, d1 = sd0.at + n * 0.6, lo = Math.min(d0, d1), hi = Math.max(d0, d1), f = r.f, k = lightAt(h, r, PT(ax, (d0 + d1) / 2, (u0 + u1) / 2, f + 0.9), NV(ax, -n)) * 0.95;
  const bx = (a0, y0, b0, a1, y1, b1, kk, c) => ax === 'x' ? B(kk, b0, y0, a0, b1, y1, a1, c) : B(kk, a0, y0, b0, a1, y1, b1, c); const fr = n > 0 ? hi : lo, fw = (w0, w1) => [Math.min(w0, w1), Math.max(w0, w1)];
  bx(u0, f, lo, u1, f + 0.1, hi, 'dark'); bx(u0, f + 0.1, lo, u1, f + 0.86, hi - (n > 0 ? 0.04 : -0.04) * 0 , 'cab', mul([0.82, 0.74, 0.62], k)); const tp = fw(d0, d1 + n * 0.03); bx(u0 - 0.02, f + 0.86, tp[0], u1 + 0.02, f + 0.9, tp[1], 'top', mul([1, 0.98, 0.92], k));
  const nd = Math.max(1, Math.round((u1 - u0) / 0.5)); for (let i = 0; i < nd; i++) { const a = u0 + (u1 - u0) * i / nd + 0.01, b = u0 + (u1 - u0) * (i + 1) / nd - 0.01, dd = fw(fr, fr + n * 0.02); bx(a, f + 0.14, dd[0], b, f + 0.62, dd[1], 'cab', mul([0.72, 0.62, 0.5], k * (0.9 + 0.2 * rnd()))); bx(a, f + 0.66, dd[0], b, f + 0.82, dd[1], 'cab', mul([0.72, 0.62, 0.5], k)); const hu = i % 2 ? a + 0.06 : b - 0.08, hd = fw(fr + n * 0.02, fr + n * 0.045); bx(hu, f + 0.5, hd[0], hu + 0.02, f + 0.6, hd[1], 'steelIn', [0.7, 0.7, 0.68]); }
  // a cupboard over it, on the wall
  const wins = holesOf(h, r, side).filter(o => o.v1 > f + 1.45).map(o => ({ u0: o.u0 - 0.12, u1: o.u1 + 0.12 })); for (const [c0, c1] of solid(u0, u1, wins)) { if (c1 - c0 < 0.45) continue; const nw = Math.max(1, Math.round((c1 - c0) / 0.5)); bx(c0, f + 1.45, Math.min(d0, d0 + n * 0.32), c1, f + 2.15, Math.max(d0, d0 + n * 0.32), 'cab', mul([0.8, 0.72, 0.6], k * 1.05)); for (let i = 0; i < nw; i++) { const a = c0 + (c1 - c0) * i / nw + 0.01, b = c0 + (c1 - c0) * (i + 1) / nw - 0.01, uf = fw(d0 + n * 0.32, d0 + n * 0.34); bx(a, f + 1.47, uf[0], b, f + 2.13, uf[1], 'cab', mul([0.74, 0.64, 0.52], k * (0.95 + 0.15 * rnd()))); const hu = i % 2 ? a + 0.06 : b - 0.08, hd = fw(d0 + n * 0.34, d0 + n * 0.36); bx(hu, f + 1.5, hd[0], hu + 0.02, f + 1.6, hd[1], 'steelIn', [0.7, 0.7, 0.68]); } }
  if (sinkAt !== undefined) { const s0 = sinkAt - 0.38, s1 = sinkAt + 0.38, a = d0 + n * 0.12, b = d0 + n * 0.5, ab = fw(a, b); bx(s0, f + 0.9, ab[0], s1, f + 0.905, ab[1], 'steelIn', [0.72, 0.73, 0.72]); bx(s0 + 0.04, f + 0.72, ab[0] + 0.04, s1 - 0.04, f + 0.902, ab[1] - 0.04, 'dark', WH); const tq = fw(d0 + n * 0.06, d0 + n * 0.1); bx(sinkAt - 0.02, f + 0.9, tq[0], sinkAt + 0.02, f + 1.12, tq[1], 'steelIn', [0.7, 0.7, 0.7]); }
  const q = ax === 'x' ? rectW(h, lo, u0, hi, u1) : rectW(h, u0, lo, u1, hi); h.cols.push(Object.assign(q, { y0: f - 0.6, y1: f + 2 })); const mid = PT(ax, (d0 + d1) / 2, (u0 + u1) / 2, f + 0.9); return objAt(h, sinkAt !== undefined ? 'the sink' : 'a cupboard', sinkAt !== undefined ? 'metal' : 'wood', 1.2, mid[0], mid[1], mid[2], { r: Math.min(0.9, (u1 - u0) / 2), isle: sinkAt !== undefined ? 'steel sink in a laminate counter' : 'chipboard cupboard' }); }
// a bath, a lavatory and a basin, made here: enamel shells, not boxes. The bath is hollow; the lavatory and basin are turned from a profile
const LATHE = {}; function lathe(name, pts) { return LATHE[name] || (LATHE[name] = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 18)); }
function bathroom(h, r, tubSide, wc, basin) { const f = r.f, k = lightAt(h, r, [(r.x0 + r.x1) / 2, f + 0.5, (r.z0 + r.z1) / 2], new V3(0, 1, 0)), en = mul([0.95, 0.94, 0.9], k);
  const sd0 = sideOf(r, tubSide), ax = sd0.ax, n = sd0.n, a = sd0.at, b = sd0.at + n * 0.76, lo = Math.min(a, b), hi = Math.max(a, b), u0 = sd0.u0, u1 = Math.min(sd0.u1, sd0.u0 + 1.62), bx = (p0, y0, q0, p1, y1, q1, c) => ax === 'x' ? B('enamel', q0, y0, p0, q1, y1, p1, c) : B('enamel', p0, y0, q0, p1, y1, q1, c);
  bx(u0, f, lo, u1, f + 0.08, hi, en); bx(u0, f + 0.08, lo, u0 + 0.07, f + 0.52, hi, en); bx(u1 - 0.07, f + 0.08, lo, u1, f + 0.52, hi, en); bx(u0, f + 0.08, lo, u1, f + 0.52, lo + 0.07, en); bx(u0, f + 0.08, hi - 0.07, u1, f + 0.52, hi, en); bx(u0 + 0.07, f + 0.08, lo + 0.07, u1 - 0.07, f + 0.12, hi - 0.07, mul(en, 0.7));
  // a ring of grime where the water stood, and the tap
  bx(u0 + 0.07, f + 0.3, lo + 0.07, u1 - 0.07, f + 0.33, lo + 0.075, mul([0.6, 0.52, 0.4], k)); { const tp = PT(ax, a + n * 0.38, u0 + 0.04, f + 0.62); B('steelIn', tp[0] - 0.02, tp[1] - 0.08, tp[2] - 0.02, tp[0] + 0.02, tp[1] + 0.02, tp[2] + 0.02, [0.7, 0.7, 0.7]); }
  const mt = PT(ax, (lo + hi) / 2, (u0 + u1) / 2, f + 0.4), q = ax === 'x' ? rectW(h, lo, u0, hi, u1) : rectW(h, u0, lo, u1, hi); h.cols.push(Object.assign(q, { y0: f - 0.6, y1: f + 2 })); const tub = objAt(h, 'the bath', 'metal', 1.8, mt[0], mt[1], mt[2], { r: 0.7, isle: 'enamelled steel bath' });
  const bowl = lathe('wc', [[0, 0], [0.13, 0], [0.15, 0.2], [0.19, 0.36], [0.2, 0.4], [0.16, 0.41], [0.12, 0.3], [0, 0.26]]), sink = lathe('basin', [[0, 0.62], [0.05, 0.62], [0.06, 0.7], [0.1, 0.72], [0.22, 0.8], [0.24, 0.84], [0.2, 0.84], [0.12, 0.76], [0, 0.74]]), ped = lathe('ped', [[0, 0], [0.12, 0], [0.08, 0.1], [0.06, 0.62], [0, 0.62]]);
  { const [x, z, yaw] = wc; put('enamel', bowl, _m.makeRotationY(yaw).setPosition(x, f, z), en); const tk = new THREE.Matrix4().makeRotationY(yaw), off = new V3(0, 0, 0.27).applyMatrix4(tk); put('enamel', UB, _m.makeRotationY(yaw).scale(new V3(0.42, 0.38, 0.18)).setPosition(x + off.x, f + 0.6, z + off.z), en); h.things.push(objAt(h, 'the lavatory', 'clay', 0.7, x, f + 0.4, z, { r: 0.3, isle: 'vitreous china lavatory' })); h.cols.push(Object.assign(rectW(h, x - 0.25, z - 0.25, x + 0.25, z + 0.25), { y0: f - 0.6, y1: f + 2 })); }
  { const [x, z] = basin; put('enamel', ped, _m.makeTranslation(x, f, z), en); put('enamel', sink, _m.makeTranslation(x, f, z), en); h.things.push(objAt(h, 'the basin', 'clay', 0.6, x, f + 0.8, z, { r: 0.3, isle: 'vitreous china basin' })); }
  return tub; }

// leaves blown in at a door and drifted into the corners near it, and on the step outside: instanced, flat, curled a little
const LEAFG = new THREE.PlaneGeometry(0.085, 0.085).rotateX(-H2);
function leaves(h, inner, outer, at) { const n = low() ? 40 : 110, mi = new THREE.InstancedMesh(LEAFG, MT.leaf, n), mo = new THREE.InstancedMesh(LEAFG, MT.leafOut, Math.round(n / 2)), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new V3(), m4 = new THREE.Matrix4(), c = new THREE.Color();
  const place = (im, i, x, y, z) => { e.set(rr(-0.35, 0.35), rnd() * 6.28, rr(-0.35, 0.35)); q.setFromEuler(e); s.setScalar(rr(0.6, 1.25)); m4.compose(new V3(x, y, z), q, s); im.setMatrixAt(i, m4); c.setHSL(rr(0.05, 0.11), rr(0.25, 0.5), rr(0.12, 0.3)); im.setColorAt(i, c); };
  for (const [x, z, r0, f, k] of at) for (let i = Math.floor(k * n); i < Math.floor((k + 0.5) * n) && i < n; i++) { const a = rnd() * 6.28, d = Math.pow(rnd(), 0.7) * r0; place(mi, i, x + Math.cos(a) * d, f + 0.006 + rnd() * 0.01, z + Math.sin(a) * d * 0.7); }
  const [fx0, fz0] = h.d.leafOut || [at[0][0], at[0][1] - 1.4], pz = h.d.porch; for (let i = 0; i < mo.count; i++) { const a = rnd() * 6.28, d = Math.pow(rnd(), 0.6) * 1.6, x = fx0 + Math.cos(a) * d, z = fz0 + Math.sin(a) * d * 0.6, w = l2w(h, x, 0, z), y = pz && z > pz[1] && z < pz[3] ? F : groundH(w.x, w.z) - h.y0; place(mo, i, x, y + 0.008, z); }
  for (const im of [mi, mo]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; } inner.add(mi); outer.add(mo); }

// ---------- what each house has in it
const HS = {}, ON = { fridge: true, tv: true }, TVN = { tex: null, d: null, t: 0 };
const PHONE = { h: null, t: 0, ph: 0 };
function snowTex() { if (TVN.tex) return TVN.tex; const w = 64, hh = 48; TVN.d = new Uint8Array(w * hh * 4); TVN.tex = new THREE.DataTexture(TVN.d, w, hh, THREE.RGBAFormat); TVN.tex.magFilter = THREE.NearestFilter; TVN.tex.colorSpace = THREE.SRGBColorSpace; snow(); share(TVN.tex); return TVN.tex; }
function snow() { const d = TVN.d; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 200 + 20 | 0; d[i] = v * 0.9; d[i + 1] = v * 0.97; d[i + 2] = v; d[i + 3] = 255; } TVN.tex.needsUpdate = true; }
// the television's picture: snow on its screen, and a lamp the colour of it on the room round it
function tvOn(h, tv, x, z, f) { const t = snowTex(); tv.traverse(c => { if (!c.isMesh) return; const swap = m => /screen/i.test(m.name) ? (m.userData.snow || (m.userData.snow = Object.assign(new THREE.MeshBasicMaterial({ map: t, toneMapped: true }), { name: 'screen snow' }))) : m; c.material = Array.isArray(c.material) ? c.material.map(swap) : swap(c.material); });
  const p = l2w(h, x, f + 0.55, z); h.tv = lamps.add({ x: p.x, y: p.y, z: p.z, k: 0.6, c: 0x9fb2c4, r: 7 }); h.lights.push(h.tv); h.tvP = [p.x, p.y, p.z]; }
// what is switched on in a house is heard in it: the set's snow as hiss, crackle and a thread of mains; the fridge as a low hum that shudders. Only while somebody is near
function power(h, near) { if (!A.ready) return; if (near && !h.snd) { h.snd = 1; if (h.tvP) coldOn('static', 'tv-' + h.kind, { pos: h.tvP, rf: 2.2, g: 0.2, p: { hiss: 0.7, tone: 2300, crackle: 5, buzz: 0.07, hz: 60, rumble: 0, swell: 0.35 } }); if (h.frP) coldOn('static', 'fr-' + h.kind, { pos: h.frP, rf: 1.8, g: 0.075, p: { hiss: 0.004, tone: 600, crackle: 0, buzz: 0.34, hz: 60, rumble: 0.55, swell: 0.12 } }); }
  else if (!near && h.snd) { h.snd = 0; if (h.tvP) coldOff('tv-' + h.kind, 0.4); if (h.frP) coldOff('fr-' + h.kind, 0.4); } }

// the ranch: front room with the fan, kitchen with the fridge humming, two bedrooms, bathroom, garage with the washing line
function ranch(h, inner) { const R = h.R, fr = R('front'), kt = R('kitchen'), b1 = R('bed1'), b2 = R('bed2'), ba = R('bath'), gg = R('garage');
  fit(h, inner, 'tv_console', -0.3, F, -2.3, YAW['x+'], { block: 1, obj: { name: 'a television', mat: 'glass', size: 1.1, isle: 'console television' } }); fit(h, inner, 'sofa', 3.03, F, -2.2, YAW['x-'], { block: 1, obj: { name: 'a sofa', mat: 'wood', size: 2, isle: 'sofa, sprung' } });
  fit(h, inner, 'coffee_table', 1.45, F, -2.25, H2 + 0.08, { block: 1, obj: { name: 'a low table', mat: 'wood', size: 1, isle: 'veneered chipboard table' } }); fit(h, inner, 'armchair', 2.55, F, -3.5, 2.0, { block: 1, obj: { name: 'an armchair', mat: 'wood', size: 1.2, isle: 'armchair, sprung' } });
  // the fan, turning slowly, and its pull cord
  const fan = fit(h, inner, 'ceiling_fan', 1.44, C - 0.38, -1.84, 0, { obj: { name: 'the ceiling fan', mat: 'metal', size: 0.9, isle: 'ceiling fan' } }); h.fan = { g: node(fan, 'blades'), w: 0.55, on: 1 }; { const p = l2w(h, 1.44, C - 0.55, -1.84); B('dark', 1.435, C - 0.72, -1.805, 1.445, C - 0.36, -1.795); const pull = addObj({ name: 'the fan\'s pull cord', mat: 'chain', size: 0.2, pos: l2w(h, 1.44, C - 0.7, -1.8), r: 0.12, verbs: 's', far: 2.4, isle: 'pull chain', house: h.kind }); h.things.push(pull); const mv = mover(h, { k: 1, to: 1, apply() {} }); opens(pull, mv, ['start the fan', 'stop the fan']); mv.on = v => { h.fan.on = v; }; void p; } fan.obj.pos.y = h.y0 + C - 0.2;
  // the kitchen: counters under the window, the stove, the fridge in the corner humming, the table and chairs, one fallen
  counter(h, kt, 'z1', -0.04, 2.62, 1.4); const fridge = fit(h, inner, 'fridge', 3.06, F, 3.9, YAW['z-'], { block: 1, obj: { name: 'the fridge', mat: 'metal', size: 1.6, isle: 'fridge hum' } }); { const q = l2w(h, 3.06, F + 0.8, 3.9); h.frP = [q.x, q.y, q.z]; } const fd = hingeOf(h, fridge, 'door', (g, k) => { g.rotation.y = -k * 1.7; }); opens(fridge.obj, fd, ['open it', 'shut it']); h.fridge = fridge.obj;
  fit(h, inner, 'stove', -0.44, F, 3.92, YAW['z-'], { block: 1, obj: { name: 'the stove', mat: 'metal', size: 1.1, isle: 'enamelled gas stove' } });
  fit(h, inner, 'kitchen_table', 0.6, F, 2.05, 0.05, { block: 1, obj: { name: 'the kitchen table', mat: 'wood', size: 1.3, isle: 'formica table on steel legs' } }); for (const [x, z, yaw, o] of [[0.15, 1.45, 0.2], [1.1, 1.5, -0.3], [0.1, 2.7, PI + 0.1], [1.35, 2.85, PI - 0.6, 1]]) fit(h, inner, 'chair', x, F + (o ? 0.24 : 0), z, yaw, { tilt: o ? 1.35 : 0, obj: { name: 'a chair', mat: 'wood', size: 0.6, isle: 'vinyl chair on steel legs' } });
  const ph = fit(h, inner, 'wall_phone', kt.x0 + 0.06, F + 1.3, 2.4, YAW['x+'], { obj: { name: 'the wall phone', mat: 'hollow', size: 0.35, isle: 'phone' } }); const hs = hingeOf(h, ph, 'handset', (g, k) => { g.position.set(0, -0.35 * k, -0.12 * k); g.rotation.x = k * 0.3; }); opens(ph.obj, hs, ['lift the handset', 'hang it up']);
  // the bedrooms
  fit(h, inner, 'bed_single', b1.x0 + 0.56, F, -2.4, 0, { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } }); const dr = fit(h, inner, 'dresser', b1.x1 - 0.27, F, -2.7, YAW['x-'], { block: 1, obj: { name: 'a chest of drawers', mat: 'wood', size: 1.1, isle: 'chest of drawers' } }); drawers(h, dr, 'ranch');
  fit(h, inner, 'bed_single', -5.6, F, b2.z1 - 1.02, PI, { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } }); fit(h, inner, 'bed_single', -4.3, F, b2.z1 - 1.02, PI + 0.03, { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } });
  h.tub = bathroom(h, ba, 'x0', [-1.1, -3.85, PI], [-1.0, -2.3]);
  // the garage: the washing line still standing, an oil stain, the door half up
  fit(h, inner, 'washing_line', 5.25, 0.1, 1.9, H2 + 0.12, { obj: { name: 'the washing line', mat: 'wire', size: 2, isle: 'washing line, nylon cord' } }); garageDoor(h, h.open.find(o => o.kind === 'garage'));
  leaves(h, inner, h.outer, [[1.4, -3.6, 1.3, F, 0], [5.2, -3.3, 1.8, 0.1, 0.5]]); }

// the drawers of a dresser: each slides out along its own front, the top one with letters in it
function drawers(h, dr, which) { for (let i = 1; i <= 3; i++) { const g = node(dr, 'drawer_' + i), mv = mover(h, { g, k: i === 2 ? 1 : 0, apply() { g.position.z = -0.32 * this.k; } }), s = SETSIZE.dresser, ob = addObj({ name: 'a drawer', mat: 'wood', size: 0.6, pos: inFrame(h, dr, 0, 0.14 + (i - 1) * 0.28, -0.3), r: 0.25, verbs: 'sr', far: 2.4, isle: 'chipboard drawer', house: h.kind, pri: 0.1 }); void s; h.things.push(ob); opens(ob, mv, ['pull it out', 'push it in']); mv.g.add(drawerBox()); if (i === 2) { h.drawer = mv; mv.g.add(bundle()); } } }
// a point in a piece's own frame, in the world
const inFrame = (h, m, x, y, z) => { const c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y); return l2w(h, m.position.x + x * c + z * s, m.position.y + y, m.position.z - x * s + z * c); };
// the box of a drawer, in the drawer's own frame (its front is at z 0 and it runs back toward +z): one mesh
let DRAWG = null; function drawerBox() { if (!DRAWG) { const parts = [[-0.55, -0.05, 0.02, 0.55, -0.038, 0.44], [-0.56, -0.05, 0.02, -0.545, 0.075, 0.44], [0.545, -0.05, 0.02, 0.56, 0.075, 0.44], [-0.56, -0.05, 0.43, 0.56, 0.075, 0.445]], gs = parts.map(([x0, y0, z0, x1, y1, z1]) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed());
    const pos = [], nor = [], uv = []; for (const g of gs) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); } DRAWG = new THREE.BufferGeometry(); DRAWG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); DRAWG.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); DRAWG.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); DRAWG.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0.62), 3)); share(DRAWG); }
  const m = new THREE.Mesh(DRAWG, MT.cab); m.receiveShadow = true; return m; }
// in a drawer: a bundle of letters tied with string and a few photographs, curling
const BM = {}; function bundle() { const g = new THREE.Group(), pm = BM.p || (BM.p = inOf(SM({ color: 0xe8e2cf, roughness: 0.9 }))), sm = BM.s || (BM.s = inOf(SM({ color: 0x9a8d72, roughness: 1 }))), ph = BM.f || (BM.f = inOf(SM({ color: 0x5a5650, roughness: 0.4 })));
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.004, 0.11), pm); m.position.set(-0.18, 0.06 + i * 0.005, 0.02 + i * 0.003); m.rotation.y = rr(-0.06, 0.06); g.add(m); } { const s = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.115), sm); s.position.set(-0.18, 0.07, 0.03); g.add(s); }
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.002, 0.15), ph); m.position.set(0.12 + i * 0.05, 0.062 + i * 0.003, rr(-0.03, 0.05)); m.rotation.y = rr(-0.4, 0.4); m.rotation.z = rr(-0.05, 0.05); g.add(m); } g.position.set(0.08, -0.098, 0.15); return g; }

// the split-level: the living room and kitchen on the street's level, bedrooms half a flight up, the den half a flight down with the television on
function split(h, inner) { const R = h.R, lv = R('living'), kt = R('kitchen'), b1 = R('bed1'), b2 = R('bed2'), dn = R('den'), ub = R('ubath');
  fit(h, inner, 'sofa', lv.x0 + 0.46, LM, -2.6, YAW['x+'], { block: 1, obj: { name: 'a sofa', mat: 'wood', size: 2, isle: 'sofa, sprung' } }); fit(h, inner, 'armchair', -1.6, LM, -1.2, -2.2, { block: 1, obj: { name: 'an armchair', mat: 'wood', size: 1.2, isle: 'armchair, sprung' } }); fit(h, inner, 'coffee_table', -3.7, LM, -2.6, H2, { block: 1, obj: { name: 'a low table', mat: 'wood', size: 1, isle: 'veneered chipboard table' } });
  counter(h, kt, 'z1', -5.0, -3.4, -4.3); fit(h, inner, 'fridge', -5.45, LM, 5.1, YAW['z-'], { block: 1, obj: { name: 'the fridge', mat: 'metal', size: 1.6, isle: 'fridge hum' } }); { const q = l2w(h, -5.45, LM + 0.8, 5.1); h.frP = [q.x, q.y, q.z]; } fit(h, inner, 'stove', -2.95, LM, 5.12, YAW['z-'], { block: 1, obj: { name: 'the stove', mat: 'metal', size: 1.1, isle: 'enamelled gas stove' } });
  fit(h, inner, 'kitchen_table', -3.3, LM, 2.4, H2, { block: 1, obj: { name: 'the kitchen table', mat: 'wood', size: 1.3, isle: 'formica table on steel legs' } }); for (const [x, z, yaw] of [[-2.65, 1.9, -H2 + 0.2], [-2.7, 2.9, -H2 - 0.3], [-3.95, 2.0, H2], [-3.9, 2.95, H2 + 0.4]]) fit(h, inner, 'chair', x, LM, z, yaw, { obj: { name: 'a chair', mat: 'wood', size: 0.6, isle: 'vinyl chair on steel legs' } });
  const ph = fit(h, inner, 'wall_phone', kt.x1 - 0.06, LM + 1.3, 1.1, YAW['x-'], { obj: { name: 'the wall phone', mat: 'hollow', size: 0.35, isle: 'phone, dead' } }); opens(ph.obj, hingeOf(h, ph, 'handset', (g, k) => { g.position.set(0, -0.35 * k, -0.12 * k); g.rotation.x = k * 0.3; }), ['lift the handset', 'hang it up']);
  fit(h, inner, 'bed_single', 4.85, LU, -4.4, YAW['x-'], { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } }); const dr = fit(h, inner, 'dresser', b1.x0 + 0.27, LU, -3.0, YAW['x+'], { block: 1, obj: { name: 'a chest of drawers', mat: 'wood', size: 1.1, isle: 'chest of drawers' } }); drawers(h, dr, 'split');
  fit(h, inner, 'bed_single', 4.85, LU, 3.9, YAW['x-'] + 0.04, { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } });
  h.tub = bathroom(h, ub, 'x0', [1.15, 5.1, 0], [1.2, 3.3]);
  // the den: the television showing snow, the video recorder on it, the stereo, the sofa facing them
  const tv = fit(h, inner, 'tv_console', dn.x1 - 0.32, LD, -1.0, YAW['x-'], { block: 1, obj: { name: 'the television', mat: 'glass', size: 1.1, isle: 'console television, snow' } }); tvOn(h, tv, dn.x1 - 0.6, -1.0, LD);
  fit(h, inner, 'vcr', dn.x1 - 0.34, LD + 0.75, -1.0, YAW['x-'] + 0.05, { obj: { name: 'the video recorder', mat: 'metal', size: 0.5, isle: 'video recorder' } });
  const st = fit(h, inner, 'stereo_stack', dn.x1 - 0.26, LD, -2.8, YAW['x-'], { block: 1, obj: { name: 'the stereo', mat: 'wood', size: 0.8, isle: 'stereo stack and turntable' } }); opens(st.obj, hingeOf(h, st, 'lid', (g, k) => { g.rotation.x = k * 1.05; }), ['lift the lid', 'close the lid']);
  fit(h, inner, 'sofa', dn.x0 + 0.47, LD, -1.0, YAW['x+'], { block: 1, obj: { name: 'a sofa', mat: 'wood', size: 2, isle: 'sofa, sprung' } }); fit(h, inner, 'armchair', 3.8, LD, 3.2, -0.6, { block: 1, obj: { name: 'an armchair', mat: 'wood', size: 1.2, isle: 'armchair, sprung' } });
  leaves(h, inner, h.outer, [[0.5, -4.9, 0.9, LM, 0], [-1.0, 4.9, 0.8, LM, 0.6]]); }

// the two-storey: the porch with its swing, the front room with the piano, the kitchen with the phone that will ring, three rooms and a bathroom upstairs
function twostorey(h, inner) { const R = h.R, fr = R('front'), kt = R('kitchen'), b1 = R('bed1'), b2 = R('bed2'), ch = R('child'), ub = R('ubath'), U = 2.95;
  const pn = fit(h, inner, 'piano_upright', fr.x0 + 0.32, F, -2.4, YAW['x+'], { block: 1, obj: { name: 'the piano', mat: 'wire', size: 1.6, isle: 'upright, flat', keys: true, verbs: 'srp' } }); h.pianoLid = hingeOf(h, pn, 'lid', (g, k) => { g.rotation.x = k * 1.25; }); opens(pn.obj, h.pianoLid, ['lift the lid', 'close the lid']); h.piano = pn.obj;
  fit(h, inner, 'tv_console', -2.3, F, fr.z1 - 0.32, YAW['z-'], { block: 1, obj: { name: 'a television', mat: 'glass', size: 1.1, isle: 'console television' } }); fit(h, inner, 'sofa', -2.3, F, -3.35, YAW['z+'], { block: 1, obj: { name: 'a sofa', mat: 'wood', size: 2, isle: 'sofa, sprung' } }); fit(h, inner, 'armchair', -0.5, F, -0.9, -2.5, { block: 1, obj: { name: 'an armchair', mat: 'wood', size: 1.2, isle: 'armchair, sprung' } });
  fit(h, inner, 'coffee_table', -2.3, F, -1.9, 0.06, { block: 1, obj: { name: 'a low table', mat: 'wood', size: 1, isle: 'veneered chipboard table' } });
  fit(h, inner, 'kitchen_table', 2.62, F, 0.05, H2, { block: 1, obj: { name: 'the dining table', mat: 'wood', size: 1.3, isle: 'formica table on steel legs' } }); for (const [x, z, yaw] of [[2.0, -0.35, -H2 + 0.1], [2.05, 0.5, -H2 - 0.2], [3.25, -0.3, H2], [3.2, 0.55, H2 + 0.3]]) fit(h, inner, 'chair', x, F, z, yaw, { obj: { name: 'a chair', mat: 'wood', size: 0.6, isle: 'vinyl chair on steel legs' } });
  counter(h, kt, 'z1', -2.4, 2.6, 1.6); fit(h, inner, 'fridge', 4.45, F, 5.1, YAW['z-'], { block: 1, obj: { name: 'the fridge', mat: 'metal', size: 1.6, isle: 'fridge, dead' } }); fit(h, inner, 'stove', 3.3, F, 5.12, YAW['z-'], { block: 1, obj: { name: 'the stove', mat: 'metal', size: 1.1, isle: 'enamelled gas stove' } });
  // the phone that rings: its handset hangs on the hook and trembles when it does
  const ph = fit(h, inner, 'wall_phone', kt.x0 + 0.06, F + 1.3, 2.5, YAW['x+'], { obj: { name: 'the wall phone', mat: 'hollow', size: 0.35, isle: 'phone' } }); const hs = hingeOf(h, ph, 'handset', (g, k) => { g.position.set(PHONE.jx * (1 - k), -0.35 * k + PHONE.jy * (1 - k), -0.12 * k); g.rotation.x = k * 0.3; g.rotation.z = PHONE.jr * (1 - k); }); opens(ph.obj, hs, ['lift the handset', 'hang it up']); hs.on = v => { if (v && PHONE.t > 0) { PHONE.t = 0; emit('phone', { type: 'answered' }); } }; PHONE.h = { obj: ph.obj, mv: hs, house: h };
  fit(h, inner, 'bed_single', -4.2, U, -1.9, 0, { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } }); fit(h, inner, 'bed_single', -3.15, U, -1.9, 0.02, { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } }); const dr = fit(h, inner, 'dresser', b1.x1 - 0.27, U, -2.9, YAW['x-'], { block: 1, obj: { name: 'a chest of drawers', mat: 'wood', size: 1.1, isle: 'chest of drawers' } }); drawers(h, dr, 'two');
  fit(h, inner, 'bed_single', 2.9, U, -2.6, 0, { block: 1, obj: { name: 'a bed', mat: 'wood', size: 1.6, isle: 'sprung mattress on a frame' } });
  // the small room: a child's bed, and the toy keyboard on the floor where it was left
  fit(h, inner, 'bed_single', 3.5, U, 4.4, YAW['x-'], { block: 1, obj: { name: 'a small bed', mat: 'wood', size: 1.4, isle: 'sprung mattress on a frame' } }); const tk = fit(h, inner, 'toy_keyboard', 0.6, U, 4.5, 0.35, { obj: { name: 'a toy keyboard', mat: 'hollow', size: 0.45, isle: 'toy keys', keys: true, verbs: 'srp' } }); h.toy = tk.obj;
  h.tub = bathroom(h, ub, 'z1', [-2.3, 4.0, H2], [-4.4, 2.3]);
  // the swing on the porch, hung from the ceiling: E sets it going
  { const pv = new THREE.Group(); pv.position.set(-3.0, C, -5.5); h.outer.add(pv); const sw = node('house_twostorey', 'porch_swing', [1.85, 2.0, 0.6]); sw.position.y = -2.0; pv.add(sw); lamps.litAll(sw); const o = addObj({ name: 'the porch swing', mat: 'wood', size: 1.3, pos: l2w(h, -3.0, F + 0.5, -5.5), r: 0.75, verbs: 'sr', far: 3, isle: 'slatted swing on chains', house: h.kind, mesh: sw }); o.pos.copy(l2w(h, -3.0, F + 0.5, -5.5)); h.things.push(o);
    h.swing = { g: pv, a: 0, v: 0 }; o.use = () => { h.swing.v += 0.9; h.swing.peak = 0; strike(o, 0.2, 0.3); }; o.useName = 'set it swinging'; h.cols.push(Object.assign(rectW(h, -3.95, -5.8, -2.05, -5.2), { y0: -99, y1: 99 })); }
  leaves(h, inner, h.outer, [[2.0, -3.4, 1.0, F, 0], [-2.8, -5.2, 1.5, F, 0.55]]); void b2; void ch; }

// ---------- what has gathered in them: leaves along the walls by the outer doors, letters and pages, plaster and wool under the hole, paper coming down off the walls, sockets and switches,
// a bare bulb on its flex in each room, webs in the corners
const OD = {}; function oddMats() { if (OD.leaf) return OD; const src = MT.leaf; void src; const one = (k, o, w) => { OD[k] = SM(o); if (w && !low()) worn(OD[k], Object.assign({ room: 0, wear: 0 }, w)); indoor(OD[k]); share(OD[k]); }; one('leaf', { map: TX.leaf, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 }); one('white', { color: 0x9a968a, roughness: 0.95 }, { grime: 0.4, stain: 0.5 }); one('wool', { color: 0x8a6c58, roughness: 1 }); one('plate', { color: 0xb9b4a2, roughness: 0.4 }); one('strip', { map: MT.paper.map, roughness: 0.9, color: 0x8f8878, side: THREE.FrontSide }); one('back', { color: 0x9a907a, roughness: 0.95 }); one('flex', { color: 0x1a1816, roughness: 0.6 }); one('bulb', { color: 0xa8aaa2, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.5 }); one('sheet', { color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide }); return OD; }
function oddments(h, inner) { const M = oddMats(), R = L.rng(3300 + h.n), q = (a, b) => a + (b - a) * R(), K = new Kit(), lv = [], pp = [], cr = [], wo = [], bulbs = []; const g = new THREE.Group(); g.name = 'house oddments'; inner.add(g);
  for (const o of h.open) if (o.kind === 'front' || o.kind === 'back' || o.kind === 'garage') { const s = sideOf(o.a, o.s); for (let i = 0; i < (low() ? 12 : o.kind === 'garage' ? 70 : 42); i++) { const u = q(Math.max(s.u0 + 0.1, o.c - 1.8), Math.min(s.u1 - 0.1, o.c + 1.8)), d = 0.12 + R() * R() * 2.6, p = PT(s.ax, s.at + s.n * d, u, o.a.f + 0.006); if (p[0] > o.a.x0 && p[0] < o.a.x1 && p[2] > o.a.z0 && p[2] < o.a.z1) lv.push(p); } if (o.kind === 'front') for (let i = 0; i < 9; i++) { const p = PT(s.ax, s.at + s.n * q(0.25, 1.3), o.c + q(-0.5, 0.5), o.a.f + 0.004); pp.push([...p, 0.6]); } }
  for (const r of h.rooms) { if (r.up) continue; const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    if (r.gap) { const [x, z] = r.gap; for (let i = 0; i < (low() ? 14 : 70); i++) { const a = R() * 6.283, d = Math.pow(R(), 0.7) * 1.1; cr.push([x + Math.cos(a) * d, r.f + 0.008, z + Math.sin(a) * d, R() * 6, [q(0.02, 0.22), q(0.008, 0.02), q(0.02, 0.16)], 0.12, 0xffffff]); } for (let i = 0; i < 4; i++) wo.push([x + q(-0.6, 0.6), i < 2 ? r.c - q(0, 0.12) : r.f + 0.05, z + q(-0.6, 0.6), R() * 6, [q(0.2, 0.4), 0.06, q(0.2, 0.36)], 0.4]); }
    // a flex and a bulb, long dead (not where a fan or a lamp of the set hangs: over to one side)
    if (!/garage|dhall|entry/.test(r.id)) { const x = r.gap ? cx + (cx - r.gap[0]) * 0.6 : cx + 0.35, z = r.gap ? cz + (cz - r.gap[1]) * 0.6 : cz + 0.3; if (!h.fan || !/bed|living|front|den/.test(r.id)) { K.geo('flex', new THREE.CylinderGeometry(0.004, 0.004, 0.34, 5), new THREE.Matrix4().makeTranslation(x, r.c - 0.17, z), 1); K.geo('plate', new THREE.CylinderGeometry(0.05, 0.055, 0.03, 14), new THREE.Matrix4().makeTranslation(x, r.c - 0.012, z), 1); K.geo('flex', new THREE.CylinderGeometry(0.017, 0.02, 0.06, 9), new THREE.Matrix4().makeTranslation(x, r.c - 0.36, z), 1); bulbs.push([x, r.c - 0.425, z, 0, 1]); } }
    for (const s of ['x0', 'x1', 'z0', 'z1']) { const sd0 = sideOf(r, s), hs = holesOf(h, r, s), at = sd0.at + sd0.n * 0.006, free = u => u > sd0.u0 + 0.12 && u < sd0.u1 - 0.12 && !hs.some(o => u > o.u0 - 0.2 && u < o.u1 + 0.2);
      // a switch by each doorway, sockets low on the walls
      for (const o of hs) if (o.walk && o.kind !== 'garage' && free(o.u1 + 0.22)) { const p = PT(sd0.ax, at, o.u1 + 0.22, Math.max(o.v0, r.f) + 1.2); K.box('plate', p[0], p[1], p[2], sd0.ax === 'x' ? 0.01 : 0.075, 0.118, sd0.ax === 'x' ? 0.075 : 0.01); K.box('back', p[0], p[1], p[2], sd0.ax === 'x' ? 0.026 : 0.012, 0.028, sd0.ax === 'x' ? 0.012 : 0.026); }
      if (r.wl !== 'block') { const u = q(sd0.u0 + 0.3, sd0.u1 - 0.3); if (free(u)) { const p = PT(sd0.ax, at, u, r.f + 0.32); K.box('plate', p[0], p[1], p[2], sd0.ax === 'x' ? 0.01 : 0.075, 0.118, sd0.ax === 'x' ? 0.075 : 0.01); for (const dy of [-0.022, 0.022]) K.box('flex', p[0], p[1] + dy, p[2], sd0.ax === 'x' ? 0.013 : 0.022, 0.018, sd0.ax === 'x' ? 0.022 : 0.013); } }
      if (r.wl === 'paper') for (let i = 0; i < (low() ? 1 : 4); i++) { const u = q(sd0.u0 + 0.2, sd0.u1 - 0.2), y = r.f + (i === 0 ? r.c - r.f - q(0.02, 0.3) : q(1, 2.2)); if (!free(u) || hs.some(o => u > o.u0 - 0.4 && u < o.u1 + 0.4)) continue; const p = PT(sd0.ax, sd0.at + sd0.n * 0.004, u, y); peel(K, 'strip', 'back', p[0], p[1], p[2], sd0.ax === 'x' ? sd0.n : 0, sd0.ax === 'x' ? 0 : sd0.n, q(0.08, 0.3), q(0.15, 0.7), q(0.3, 1.2), 1.1); } }
    if (!low()) for (const [x, z, sx, sz] of [[r.x0, r.z0, 1, 1], [r.x1, r.z1, -1, -1], [r.x1, r.z0, -1, 1]]) if (R() < 0.6) { const w = web(x + sx * 0.004, r.c - 0.006, z + sz * 0.004, sx, sz, q(0.25, 0.6), g); w.material = M.web || (M.web = share(indoor(w.material.clone()))); }
    if (/front|living|den|bed|child/.test(r.id)) for (let i = 0; i < 5; i++) pp.push([q(r.x0 + 0.3, r.x1 - 0.3), r.f + 0.005, q(r.z0 + 0.3, r.z1 - 0.3), 0.8]); }
  K.done({ strip: M.strip, back: M.back, plate: M.plate, flex: M.flex }, g, { noShadow: 1 }); const l = fallen(lv, g, M.leaf), p = papers(pp, g, M.sheet); void l; void p; many(new THREE.BoxGeometry(1, 1, 1), M.white, cr, g, 'plaster'); many(new THREE.DodecahedronGeometry(1, 1), M.wool, wo, g, 'wool'); many(new THREE.SphereGeometry(0.031, 12, 9), M.bulb, bulbs, g, 'bulbs'); }

// ---------- the parts
const LOTS = L.LOTS.filter(l => l.enter); for (const l of LOTS) L.TAKEN.add('lot' + l.n);
for (const lot of LOTS) part({ name: 'house ' + lot.n, at: lot.at, r: 18, async build(g) { mats(); const h = plan(lot);
    const root = new THREE.Group(); root.position.set(h.x, h.y0, h.z); root.rotation.y = h.face; g.add(root); h.root = root; const out = new THREE.Group(), inner = new THREE.Group(); root.add(out, inner); h.outer = out; h.inner = inner; const holder = { out, inner };
    // the doors and the furniture come from the models: wait for them once, so that their hinged parts can be found
    const pr = [node('home_set', 'vcr'), node(lot.kind, 'front_door')]; for (const q of pr) { q.visible = false; g.add(q); } await Promise.all(pr.map(q => q.ready)); ACC = new Map(); if (HS[lot.kind] && HS[lot.kind] !== h) for (const l of HS[lot.kind].lights) lamps.drop(l); HS[lot.kind] = h;
    shell(h, holder); floors(h); doors(h, inner); ({ house_ranch: ranch, house_split: split, house_twostorey: twostorey })[lot.kind](h, inner); meshes(holder, OUTK);
    oddments(h, inner); lamps.litAll(out); for (const c of h.cols) { c.k = { x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1 }; colliders.push(c); }
    root.updateMatrixWorld(true); for (const o of h.things) if (o.mesh && !o.pos) o.pos = o.mesh.getWorldPosition(new V3()); restoreH(h); h.made = true; emit('houses', { type: 'made', kind: lot.kind }); },
  wake() { if (A.ready) post({ type: 'walls', list: walls }); }, sleep() { const h = HS[lot.kind]; if (h) { if (h.tv) h.tv.k = 0; power(h, false); h.made = false; } },
  frame(dt, t) { const h = HS[lot.kind]; if (!h || !h.made) return; houseFrame(h, dt, t); } });

// ---------- walls that hold at any speed. The game's colliders are pushed out of by the nearest edge, and a wall is thin: a step of 0.2 m or more (walking on a slow frame,
// running, loping) can come out on its far side. So each house also keeps the walker in the room they are in: they leave its floor only through an opening that is open,
// and come in from outside only through an open door. A shut door, the garage door and every wall hold.
const passable = o => o.walk && o.kind !== 'garage' && !(o.leaf && o.leaf.k < 0.25);
function keepIn(h) { const c = Math.cos(h.face), s = Math.sin(h.face), dx = P.x - h.x, dz = P.z - h.z, fy = P.y - h.y0; let x = dx * c - dz * s, z = dx * s + dz * c, moved = false;
  const inR = r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && fy >= r.lo - 0.6 && fy < r.c;
  // put somewhere (a jump further than a stride, the first frame near): the room is found again, not kept
  if (!h.last || Math.hypot(x - h.last[0], z - h.last[1]) > 1.2) { h.cur = null; h.last = null; }
  let r = h.cur; if (r && !(fy >= r.lo - 0.6 && fy < r.c + 0.5)) r = h.cur = null;
  if (r && !inR(r)) { let gone = 0; for (const s0 of ['x0', 'x1', 'z0', 'z1']) { const sd0 = sideOf(r, s0), across = sd0.ax === 'x' ? x : z, along = sd0.ax === 'x' ? z : x, d = (sd0.at - across) * sd0.n; if (d <= 0) continue;
      if (holesOf(h, r, s0).some(o => passable(o) && along > o.u0 + 0.03 && along < o.u1 - 0.03)) { gone = Math.max(gone, d); continue; } const v = sd0.at + sd0.n * 0.1; if (sd0.ax === 'x') x = v; else z = v; moved = true; }
    if (!moved && gone > T + 0.06) h.cur = r = null; }
  // come from outside this frame (the last place was outside the walls, a stride away): only through an open outer door, whose face the step crossed. Otherwise out again by the nearest face
  if (!moved && !h.cur && h.last && !h.last[2]) { const [x0l, z0l] = h.last; for (const w of h.d.wings) { const [x0, z0, x1, z1] = w.r; if (!(x > x0 && x < x1 && z > z0 && z < z1)) continue;
      const door = h.open.some(o => { if (o.b || !passable(o)) return false; const q = sideOf(o.a, o.s), pl = q.at - q.n * T, a0 = q.ax === 'x' ? x0l : z0l, a1 = q.ax === 'x' ? x : z, b0 = q.ax === 'x' ? z0l : x0l, b1 = q.ax === 'x' ? z : x; if ((a0 - pl) * (a1 - pl) > 0) return false; const t = Math.abs(a1 - a0) < 1e-6 ? 0 : (pl - a0) / (a1 - a0), along = b0 + (b1 - b0) * t; return along > o.u0 + 0.03 && along < o.u1 - 0.03; });
      if (door) break; const e = [[x - x0, 'x', x0 - 0.12], [x1 - x, 'x', x1 + 0.12], [z - z0, 'z', z0 - 0.12], [z1 - z, 'z', z1 + 0.12]].sort((a, b) => a[0] - b[0])[0]; if (e[1] === 'x') x = e[2]; else z = e[2]; moved = true; break; } }
  if (!moved) { const now = h.rooms.find(inR); if (now) h.cur = now; }
  if (moved) { P.x = h.x + x * c + z * s; P.z = h.z - x * s + z * c; h.kept = (h.kept || 0) + 1; }
  h.last = [x, z, h.d.wings.some(w => x > w.r[0] && x < w.r[2] && z > w.r[1] && z < w.r[3])]; }

// ---------- every frame, while near
const _p = new V3(), FAR = 1e7;
function houseFrame(h, dt, t) { const lx = P.x - h.x, lz = P.z - h.z, near = Math.hypot(lx, lz) < 32, fy = P.y - h.y0; h.inner.visible = near; power(h, near);
  // which rooms the walker is in the height of: rooms over rooms are told apart so, and so are their walls and furniture
  for (const r of h.rooms) G[r.key] = (r.bottom || fy >= r.lo - 0.7) && fy < r.c - 0.4;
  for (const c of h.cols) { const on = !c.off && fy >= c.y0 - 0.5 && fy <= c.y1 - 0.5; c.x0 = on ? c.k.x0 : FAR; c.x1 = on ? c.k.x1 : FAR; c.z0 = on ? c.k.z0 : FAR; c.z1 = on ? c.k.z1 : FAR; }
  for (const m of h.mv) { if (Math.abs(m.to - m.k) > 1e-3) { m.k += Math.sign(m.to - m.k) * Math.min(Math.abs(m.to - m.k), dt * 2.2); m.apply(); } }
  if (!near) { h.cur = null; h.last = null; return; }
  if (Math.hypot(lx, lz) < 16) keepIn(h); else { h.cur = null; h.last = null; }
  // what the windows let in falls with the day: after dark a room has only what is on in it
  IU.hsK.value = 0.9 * (1 - 0.85 * (G.night || 0));
  if (h.fan) { h.fan.w += ((h.fan.on ? 0.55 : 0) - h.fan.w) * Math.min(1, dt * 0.3); h.fan.g.rotation.y += h.fan.w * dt; }
  if (h.tv) { TVN.t -= dt; if (TVN.t < 0) { TVN.t = 0.05; snow(); } h.tv.k = 0.6 + 0.16 * Math.random(); }
  if (h.swing) { const s = h.swing; s.v += (-9.8 / 2.0 * Math.sin(s.a) - 0.25 * s.v) * dt; s.a += s.v * dt; s.g.rotation.x = s.a; s.peak = Math.max(s.peak || 0, Math.abs(s.a)); }
  if (PHONE.h && PHONE.h.house === h) { if (PHONE.t > 0) { PHONE.t -= dt; PHONE.ph += dt; const on = (PHONE.ph % 6) < 2 && PHONE.h.mv.k < 0.1, f = on ? Math.random() * 2 - 1 : 0; PHONE.jx = f * 0.004; PHONE.jy = Math.abs(f) * 0.006; PHONE.jr = f * 0.05; } else PHONE.jx = PHONE.jy = PHONE.jr = 0; PHONE.h.mv.apply(); } }
PHONE.jx = PHONE.jy = PHONE.jr = 0;

// ---------- for other chunks
// ring(s): the two-storey's wall phone rings for s seconds (its voice is another chunk's: listen for 'phone' { type: 'ring' }); lifting the handset stops it
function ring(s) { PHONE.t = s || 24; PHONE.ph = 0; const o = PHONE.h && PHONE.h.obj; emit('phone', { type: 'ring', s: PHONE.t, pos: o ? o.pos.clone() : null, obj: o }); return !!o; }
const RAY = new THREE.Raycaster(), DOWN = new V3(0, -1, 0);
// places where something could have been left, across the three houses: { x, y, z, yaw, where, house }. Those in a drawer are in the drawer left half open
function spots() { const out = []; for (const lot of LOTS) { const h0 = HS[lot.kind] || plan(lot), list = SPOTS[lot.kind]; for (const [x, y, z, yaw, where, ref] of list) { let p = l2w(h0, x, y, z); if (h0.made) { h0.root.updateMatrixWorld(true); if (ref === 'drawer' && h0.drawer) p = h0.drawer.g.localToWorld(new V3(0.4, -0.034, 0.22)); else { const was = h0.inner.visible; h0.inner.visible = true; RAY.set(_p.set(p.x, ref === 'piano' ? h0.y0 + 2.4 : p.y + 0.3, p.z), DOWN); RAY.far = ref === 'piano' ? 2.4 : 0.7; const hit = RAY.intersectObject(h0.root, true)[0]; h0.inner.visible = was; if (hit) p.y = hit.point.y + 0.004; } } out.push({ x: p.x, y: p.y, z: p.z, yaw: yaw + h0.face, where, house: lot.kind }); } } return out; }
// the same places before a house has been made (kept in step with the lists in ranch(), split() and twostorey())
const SPOTS = { house_ranch: [[-6.32, F + 0.53, -2.4, 0, 'on a bed'], [-3.85, F + 0.36, -2.7, H2, 'in an open drawer', 'drawer'], [0.6, F + 0.8, 2.05, 0, 'on the kitchen table'], [5.9, 0.12, -1.6, 0.4, 'in the garage'], [-2.9, F + 0.13, -3.47, 0, 'in the bath']],
  house_split: [[4.85, LU + 0.53, -4.4, -H2, 'on a bed'], [2.17, LU + 0.36, -3.0, -H2, 'in an open drawer', 'drawer'], [2.3, LD + 0.35, -1.0, -H2, 'on the den\'s sofa'], [-3.3, LM + 0.8, 2.4, 0, 'on the kitchen table']],
  house_twostorey: [[-4.2, 2.95 + 0.53, -1.9, 0, 'on a bed'], [-1.05, 2.95 + 0.36, -2.9, H2, 'in an open drawer', 'drawer'], [-4.5, F + 1.41, -2.4, -H2, 'on the piano\'s lid', 'piano'], [3.5, 2.95 + 0.53, 4.4, H2, 'on the small bed'], [2.62, F + 0.8, 0.3, 0, 'on the dining table'], [-1.6, F, -4.9, PI, 'on the porch, by the door']] };
// where the walker is: the house and the room, or null
function inside() { for (const lot of LOTS) { const h = HS[lot.kind]; if (!h || !h.made) continue; const c = Math.cos(h.face), s = Math.sin(h.face), dx = P.x - h.x, dz = P.z - h.z, x = dx * c - dz * s, z = dx * s + dz * c, fy = P.y - h.y0; for (const r of h.rooms) if (x > r.x0 - 0.06 && x < r.x1 + 0.06 && z > r.z0 - 0.06 && z < r.z1 + 0.06 && fy >= r.lo - 0.3 && fy < r.c) return { house: lot.kind, room: r.name, id: r.id }; } return null; }

// the kept game: which doors, drawers and lids stand open
let HELD = null; function restoreH(h) { const l = HELD && HELD[h.kind]; if (!l || l.length !== h.mv.length) return; h.mv.forEach((m, i) => { m.to = m.k = l[i]; m.apply(); }); }
keep('houses', () => { const o = Object.assign({}, HELD || {}); for (const k in HS) o[k] = HS[k].mv.map(m => +m.to.toFixed(2)); return o; }, v => { if (!v) return; HELD = v; for (const k in HS) if (HS[k].made) restoreH(HS[k]); });

export { HS as HOUSES, ON, ring, spots, inside, PLANS, LOTS as HOUSE_LOTS, IU as HOUSE_LIGHT };
