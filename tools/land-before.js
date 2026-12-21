// src/world/land.js as it was on main before the island, kept whole: tools/test-seam.mjs holds the new one to it, to the last digit. Do not mend it.
// The lie of the land: where the sites are, how high the ground is, where the paths run and what the ground is made of.
// Pure arithmetic (no three.js), so tests and tools can ask the same questions the game does.
import { lerp, sstep, fbm, clamp } from '../src/core/util.js';

const SITES = { camp: [0, 0, 16], ware: [78, -46, 26], manor: [-84, -58, 22], lab: [58, 76, 18], pond: [-52, 62, 16], carcass: [-18, -96, 9], growth: [-118, 34, 12], stones: [26, 44, 9],
  // M6: further out
  under: [150, 20, 13], tower: [118, -132, 9], church: [-40, -172, 18], rail: [176, -92, 20], green: [-152, -122, 13], mast: [-4, 168, 11], quarry: [142, 152, 22], culvert: [-108, 128, 9], fill: [204, 62, 18], sub: [58, -216, 13], tunnel: [-186, 8, 11] };
const QUARRY_D = 6;
// floors and hard standing where nothing grows: [x0, z0, x1, z1]
const FLOORS = (() => { const r = (k, w, d, ox, oz) => { const s = k === 'boat' ? [SITES.pond[0] - SITES.pond[2] * 0.78, SITES.pond[1] + SITES.pond[2] * 0.42] : SITES[k]; return [s[0] + (ox || 0) - w, s[1] + (oz || 0) - d, s[0] + (ox || 0) + w, s[1] + (oz || 0) + d]; };
  return [r('under', 10, 4), r('church', 6.5, 10.5), r('rail', 5, 2.6, 6, 0), r('rail', 59, 1.7), r('green', 4.2, 8), r('mast', 2.6, 2.3, 4, -3), r('mast', 1.2, 1.2), r('culvert', 8, 2), r('sub', 7, 7), r('tunnel', 14, 2.8), r('boat', 3, 2.4), r('tower', 3.5, 3.5), r('quarry', 9, 9), r('fill', 8, 8)]; })();
const POND_Y = -1.2;
function baseH(x, z) {
  let h = (fbm(x * 0.012 + 3, z * 0.012 + 9, 5) - 0.5) * 22 + (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 2.2;
  for (const k in SITES) { const s = SITES[k], d = k === 'rail' ? Math.hypot(Math.max(0, Math.abs(x - s[0]) - 50), z - s[1]) : Math.hypot(x - s[0], z - s[1]), m = 1 - sstep(s[2] * 0.6, s[2] * 1.5, d); if (m > 0) h = lerp(h, k === 'pond' ? POND_Y - 1.4 * (1 - sstep(0, s[2] * 0.7, d)) : k === 'quarry' ? s[3] - QUARRY_D * (1 - sstep(s[2] * 0.35, s[2] * 0.75, d)) : s[3], m); }
  return h;
}
// M11: a second water, a mere in a hollow, shallow enough to wade across. It is not one of the places above, so nothing else is laid out by it.
const MERE = { x: 110, z: 90, r: 21, y: 0 };
const QPOOL = { x: SITES.quarry[0] - 2.5, z: SITES.quarry[1] + 2, r: 2.6, d: 1.5, y: 0 };
// M40: a tarn west of the camp, frozen through: flat, and walked on
const TARN = { x: -56, z: -14, r: 7.4, y: 0 };
function groundH(x, z) { let h = baseH(x, z); const td = Math.hypot(x - TARN.x, z - TARN.z); if (td < TARN.r + 8) return lerp(h, TARN.y, 1 - sstep(TARN.r + 2.4, TARN.r + 8, td)); const qd = Math.hypot(x - QPOOL.x, z - QPOOL.z); if (qd < QPOOL.r * 1.1) return h - QPOOL.d * (1 - sstep(QPOOL.r * 0.2, QPOOL.r * 1.05, qd)); const d = Math.hypot(x - MERE.x, z - MERE.z); if (d > MERE.r * 1.3) return h; return lerp(h, MERE.y - 0.14 - 0.5 * (1 - sstep(0, MERE.r * 0.7, d)), 1 - sstep(MERE.r * 0.72, MERE.r * 1.28, d)); }
// the level of the water standing at a point, if there is any: gy is the ground there
function waterAt(x, z, gy) { if (gy < QPOOL.y - 0.03 && Math.hypot(x - QPOOL.x, z - QPOOL.z) < QPOOL.r * 1.1) return QPOOL.y; if (gy < POND_Y - 0.05 && Math.hypot(x - SITES.pond[0], z - SITES.pond[1]) < SITES.pond[2] * 1.3) return POND_Y; if (gy < MERE.y - 0.03 && Math.hypot(x - MERE.x, z - MERE.z) < MERE.r * 1.3) return MERE.y; return null; }
for (const k in SITES) { const s = SITES[k]; s[3] = 0; } for (const k in SITES) { const s = SITES[k]; s[3] = k === 'pond' ? POND_Y : (fbm(s[0] * 0.012 + 3, s[1] * 0.012 + 9, 5) - 0.5) * 22; }
{ let mn = 1e9; for (let i = 0; i < 400; i++) { const a = i * 2.39996, r = Math.sqrt(i / 400) * MERE.r * 1.3; mn = Math.min(mn, baseH(MERE.x + Math.cos(a) * r, MERE.z + Math.sin(a) * r)); } MERE.y = mn - 0.1; }


// ---------- paths: trodden mud from the camp to each place, never quite straight
const PATHS = []; for (const k in SITES) { if (k === 'camp') continue; const a = SITES.camp, b = SITES[k], n = 14, pts = [], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), px = -dz / L, pz = dx / L;
  for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * (fbm(t * 3.1 + b[0] * 0.07, b[1] * 0.05, 3) - 0.5) * L * 0.32; pts.push([a[0] + dx * t + px * w, a[1] + dz * t + pz * w]); } PATHS.push(pts); }
function pathDist(x, z) { let best = 1e9; for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const ax = p[i][0], az = p[i][1], bx = p[i + 1][0] - ax, bz = p[i + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1), d = Math.hypot(x - ax - bx * t, z - az - bz * t); if (d < best) best = d; } return best; }
// what the ground is made of at a point, each 0..1: mud, leaves, gravel, and how readily water stands there. The rest is forest floor.
function groundMix(x, z) { const pd = pathDist(x, z), h = groundH(x, z), wob = fbm(x * 0.21 + 5, z * 0.21, 3);
  let mud = 1 - sstep(0.9 + wob * 1.2, 2.2 + wob * 1.6, pd), gravel = 0, pool = mud * 0.8; const shore = (1 - sstep(0.1, 1.1, h - POND_Y)) * (1 - sstep(SITES.pond[2] * 1.2, SITES.pond[2] * 1.6, Math.hypot(x - SITES.pond[0], z - SITES.pond[1]))); let trod = mud; mud = Math.max(mud, shore); pool = Math.max(pool, shore);
  for (const k of ['ware', 'lab', 'manor', 'rail', 'quarry', 'sub', 'fill']) { const s = SITES[k], d = Math.hypot(x - s[0], z - s[1]), y = (1 - sstep(s[2] * 0.55, s[2] * 1.05, d)) * (0.45 + 0.75 * fbm(x * 0.16, z * 0.16 + 9, 3)); gravel = Math.max(gravel, clamp(y * (k === 'manor' ? 0.6 : 1.1), 0, 1)); pool = Math.max(pool, y * 0.75); }
  { const s = SITES.camp, d = Math.hypot(x - s[0], z - s[1]); mud = Math.max(mud, (1 - sstep(4, 9, d)) * 0.85); trod = Math.max(trod, (1 - sstep(4, 9, d)) * 0.85); pool = Math.max(pool, (1 - sstep(3, 10, d)) * 0.18); }
  const basin = sstep(0.56, 0.7, fbm(x * 0.045 + 31, z * 0.045 + 7, 4)); mud = Math.max(mud, basin * 0.7); pool = Math.max(pool, basin);
  const leaves = clamp(sstep(0.4, 0.62, fbm(x * 0.02 + 70, z * 0.02, 3)) * (0.35 + 0.9 * fbm(x * 0.11 + 3, z * 0.11 + 17, 3)), 0, 1) * (1 - mud) * (1 - gravel);
  return { mud, leaves, gravel: gravel * (1 - mud * 0.7), pool, pd, trod, marsh: Math.max(basin, shore * 0.9) }; }
// how thick the wood is at a point, 0..1 (trees stand where this is above about 0.43)
const forest = (x, z) => fbm(x * 0.02 + 70, z * 0.02, 3);
// the one word the feet need
function groundKind(x, z) { if (Math.hypot(x - TARN.x, z - TARN.z) < TARN.r - 0.15) return 'ice'; const m = groundMix(x, z); return m.mud > 0.5 ? 'mud' : m.gravel > 0.45 ? 'gravel' : m.leaves > 0.4 ? 'leaves' : 'earth'; }

{ let mn = 1e9; for (let i = 0; i < 80; i++) { const a = i * 2.39996, r = Math.sqrt(i / 80) * TARN.r; mn = Math.min(mn, baseH(TARN.x + Math.cos(a) * r, TARN.z + Math.sin(a) * r)); } TARN.y = mn + 0.12; }
QPOOL.y = SITES.quarry[3] - QUARRY_D + 0.02;
export { TARN, MERE, QPOOL, waterAt, FLOORS, QUARRY_D, SITES, POND_Y, groundH, PATHS, pathDist, groundMix, groundKind, forest };
