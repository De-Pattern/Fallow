// The lie of the land: where the sites are, how high the ground is, where the paths run and what the ground is made of.
// Pure arithmetic (no three.js), so tests and tools can ask the same questions the game does.
// Inside the square 255 m each way from camp is the country as it always was. Outside it the land runs down to a shore, and there is a sea with an island in it.
import { NUMB, numbH } from '../numb/plan.js';
import { lerp, sstep, fbm, clamp } from '../core/util.js';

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
// The pond lies on a slope: uphill the land shuts it in, downhill (south and west) it fell away below the water, whose sheet then hung in the air. So there it has a bank: up out of the water by
// 17 m or so from the middle, a crest a few paces wide, and a long back down to the land as it was. Never lower than the land is
const PBANK = 40; function pondBank(x, z, h) { const p = SITES.pond, d = Math.hypot(x - p[0], z - p[1]); if (d < 9 || d > PBANK) return h; const e = d + clamp((fbm(x * 0.13 + 40, z * 0.13 + 8, 3) - 0.5) * 4, -1.2, 1.2), o = Math.max(0, e - 22), f = POND_Y - 0.6 + 1.02 * sstep(11.5, 17.6, e) - 0.27 * o * o / (o + 1.5) - 4 * sstep(PBANK - 5, PBANK, d) + 0.16 * (fbm(x * 0.4 + 3, z * 0.4 + 21, 2) - 0.5), k = clamp(0.5 + (h - f) / 0.8, 0, 1); return lerp(f, h, k) + 0.4 * k * (1 - k); }
// how far out from the middle of the mere a place counts as being: its shore was a circle drawn with a compass. Now it has bays and tongues of land a few metres deep, and small nicks in those
function mereD(x, z) { const d = Math.hypot(x - MERE.x, z - MERE.z); if (d < 13 || d > 31) return d; const k = sstep(13, 16.5, d) * (1 - sstep(26, 31, d)); return d + k * (clamp((fbm(x * 0.11 + 71, z * 0.11 + 5, 2) - 0.5) * 9, -2.4, 2.4) + (fbm(x * 0.5 + 12, z * 0.5 + 33, 2) - 0.5) * 1.9); }
// the floor of the quarry was as flat as a table with a round hole in it, and its water lay two centimetres over the whole of it, so the pool ended where its sheet had been cut. It is a hollow
// now: deep where the walker goes under, a shelf round that, then uneven gravel that comes up out of the water in a shore with bays, spits and a few low places standing full
function quarryBed(x, z, h, d) { const y = SITES.quarry[3] - QUARRY_D, e = d + clamp((fbm(x * 0.21 + 17, z * 0.21 + 52, 3) - 0.5) * 7, -1.7, 1.7) * sstep(1.6, 3.6, d) + (fbm(x * 0.9 + 4, z * 0.9 + 66, 2) - 0.5) * 0.9 * sstep(2, 4, d), up = 0.46 * sstep(3.3, 7.4, e) + 0.13 * (fbm(x * 0.7 + 31, z * 0.7 + 2, 3) - 0.5) * sstep(2.6, 5, d), b = y - 0.2 + up - (QPOOL.d - 0.2) * (1 - sstep(QPOOL.r * 0.2, QPOOL.r * 1.45, d + ((fbm(x * 0.45 + 8, z * 0.45 + 77, 3) - 0.5) * 5) * sstep(0.8, 2.2, d))); return Math.max(lerp(b, h, sstep(7.5, 12, d)), y + 0.09 * sstep(7, 8.5, d) - 2 * (1 - sstep(6.5, 7, d))); }
function landH(x, z) { let h = pondBank(x, z, baseH(x, z)); const td = Math.hypot(x - TARN.x, z - TARN.z); if (td < TARN.r + 8) { const e = td + (fbm(x * 0.4 + 61, z * 0.4 + 23, 3) - 0.5) * 6, lip = td < TARN.r - 2.2 ? 0 : 0.24 * sstep(TARN.r - 0.9, TARN.r + 1.3, e) * sstep(TARN.r - 2.2, TARN.r - 0.9, td) + 0.05 * (fbm(x * 1.4, z * 1.4 + 9, 2) - 0.5) * sstep(TARN.r - 0.6, TARN.r + 1, e); return lerp(h, TARN.y + lip, 1 - sstep(TARN.r + 2.4, TARN.r + 8, td)); } const qd = Math.hypot(x - QPOOL.x, z - QPOOL.z); if (qd < 12) return quarryBed(x, z, h, qd); const d = mereD(x, z); if (d > MERE.r * 1.3) return h; return lerp(h, MERE.y - 0.14 - 0.5 * (1 - sstep(0, MERE.r * 0.7, d)) - 0.32 * (1 - sstep(2.5, 8.5, d)), 1 - sstep(MERE.r * 0.72, MERE.r * 1.28, d)); }
// ---------- the sea, the shore and the island
// SEA_Y is the sea's level (chosen so that no part of the old edge is lower than it, and nothing inland but the floor of the quarry); ISLE the island's middle and how far out its shore is; DOCKS where each dock meets the water's edge (the main one runs south from there, the island's north);
// MAIN_R how far out the mainland's shore is, give or take. How far out is measured from the square, not from camp: a point straight south at 290 and one 35 m off the square's corner are both "290".
const SEA_Y = -8.5, MAIN_R = 290, EDGE = 255, ISLE = { x: 0, z: 970, r: 260 }, DOCKS = { main: [0, 292], isle: [0, 706] }, BED = 34, FALL = 60;
const outside = (x, z) => x > EDGE || x < -EDGE || z > EDGE || z < -EDGE;
// a slow unevenness from -1 to 1, and the bottom of the sea, the same for both shores so that they meet in the middle
const wob = (x, z) => Math.sin(clamp((fbm(x, z, 3) - 0.44) / 0.26, -1, 1) * Math.PI / 2), bedY = (x, z) => SEA_Y - BED + 0.8 * wob(x * 0.02 + 51, z * 0.02 + 23);
// under water: 0.6 m deep at the shore's mark, a shelf that can be waded for a few metres, then down to the bed by 60 m out. u is metres past the mark
const under = (x, z, u) => lerp(SEA_Y - 0.6, bedY(x, z), sstep(0, FALL, u));
// where a point outside the square lies: e metres out from it, (cx, cz) the nearest point of the square, S how far out the shore's mark is there (never past 299, so it is sea by 300)
function shoreAt(x, z) { const cx = clamp(x, -EDGE, EDGE), cz = clamp(z, -EDGE, EDGE), dx = x - cx, dz = z - cz, e = Math.hypot(dx, dz) || 1e-9, n = wob((cx + dx / e * 35) * 0.024 + 5, (cz + dz / e * 35) * 0.024 + 41);
  return { e, cx, cz, S: lerp(MAIN_R - EDGE + n * (n > 0 ? 9 : 14), 38, z > EDGE ? 1 - sstep(8, 34, Math.abs(x)) : 0) }; }
// a dock's landing: 30 m across, level, and a ramp 14 m long down through the water's edge at the dock's point. The main one is only 15 m deep, for the land has to come down to it from the square first.
// b: over how many metres the land about it is bent to meet it; s: metres seaward of the dock's point; e: how far a point is from the square (it may not be bent there)
const PADS = { main: { x: 0, z: 277.9, rx: 15, rz: 7.5, b: 14, y: SEA_Y + 1.4 }, isle: { x: 0, z: 728, rx: 15, rz: 15, b: 9, y: SEA_Y + 1.5 } };
function landing(h, x, z, pad, s, e) { const c = Math.hypot((x - pad.x) / pad.rx, (z - pad.z) / pad.rz), q = c <= 1 ? 0 : Math.hypot(x - pad.x, z - pad.z) * (1 - 1 / c), k = q <= 0 ? 1 : q < pad.b ? (1 - sstep(0, pad.b, q)) * sstep(0, 1, e / (e + q)) : 0, ramp = (1 - sstep(4, 13, Math.abs(x - pad.x))) * (1 - sstep(5, 17, s)) * sstep(-20, -7, s), w = 1 - (1 - k) * (1 - ramp);
  return w > 0 ? lerp(h, pad.y - (pad.y - SEA_Y) * clamp((s + 6.6) / 6.4, 0, 2.2), w) : h; }
// The mainland outside the square. The height where the way out from camp crosses the square's edge is carried on along it and falls to the shore, so walking straight out never climbs.
// Where the edge is low already the fall begins further out, so that a low shore is as wide as a high one
function mainH(x, z, q) { q = q || shoreAt(x, z); const t = q.e / q.S; let h; if (t >= 1) h = under(x, z, q.e - q.S); else { const c = EDGE / Math.max(Math.abs(x), Math.abs(z)), H = landH(x * c, z * c), low = 1 - sstep(1.4, 3.4, H - SEA_Y);
    h = lerp(landH(x, z), H, sstep(0, 2, q.e)) + 0.17 * (fbm(x * 0.13, z * 0.13 + 60, 3) - 0.44) * sstep(0, 0.2, t) * (1 - sstep(0.6, 1, t)); h = lerp(h, SEA_Y - 0.6, sstep(0.42 * low, 1, t)); }
  { const u = h - SEA_Y; if (u > -1.7 && u < 1.3 && q.e > 2) h += (0.5 * (fbm(x * 0.075 + 9, z * 0.075 + 31, 2) - 0.44) + 0.26 * (fbm(x * 0.24 + 3, z * 0.24 + 70, 2) - 0.44)) * sstep(-1.7, -0.7, u) * (1 - sstep(0.4, 1.3, u)) * sstep(2, 6, q.e); }   // the water's edge goes in and out by a few metres: small bays, nicks, a bar here and there
  return z > EDGE && x > -30 && x < 30 ? landing(h, x, z, PADS.main, z - DOCKS.main[1], q.e) : h; }
// The island: a beach, a ring one to three metres above the sea where the suburb goes, and a slow rise of six metres to the middle of the forest
// The hills of the island's far side: from east of the mall round to the southeast, between the forest and the sea. Four tops along a broken ridge, the highest some twenty-four metres over the
// suburb, saddles between them low enough to walk through, spurs and gullies down both sides, and on the seaward side a steep fall to a strip of shore.
const TOPS = [[-8, 1156, 13, 34], [58, 1142, 24, 42], [116, 1098, 19, 38], [150, 1034, 14, 32]], HILLS = { x: 72, z: 1106, r: 150, tops: TOPS };
const hillK = (x, z) => { const dx = x - ISLE.x, dz = z - ISLE.z, r = Math.hypot(dx, dz); if (z < 980 || r < 112 || r > 262) return 0; const a = Math.atan2(dx, dz); return sstep(-0.34, -0.12, a) * (1 - sstep(1.24, 1.5, a)) * sstep(114, 146, r) * (1 - sstep(226, 256, r + 10 * (fbm(x * 0.05 + 7, z * 0.05, 2) - 0.44))); };
function hillH(x, z) { const k = hillK(x, z); if (k <= 0) return 0; let h = 0; for (const [tx, tz, up, w] of TOPS) { const q = ((x - tx) * (x - tx) + (z - tz) * (z - tz)) / (w * w); h = Math.max(h, up * Math.exp(-q * 1.15)) + 0.12 * up * Math.exp(-q * 1.15); }
  const u = fbm(x * 0.024 + 11, z * 0.024 + 5, 3), rid = 1 - Math.abs(2 * u - 0.94) * 1.7, crag = 1 - Math.abs(2 * fbm(x * 0.062 + 3, z * 0.062 + 41, 2) - 0.9) * 1.6; return k * Math.max(0, 1.6 + h * (0.72 + 0.34 * rid) + 2.4 * (crag - 0.45) * Math.min(1, h / 9) + 0.9 * (fbm(x * 0.13 + 9, z * 0.13, 2) - 0.44)); }
// how much of the ground there is bare rock, 0 to 1: where it is steep, and broken out on the tops
function rockAt(x, z) { const k = hillK(x, z); if (k <= 0.02) return 0; const e = 1.4, gx = (hillH(x + e, z) - hillH(x - e, z)) / (2 * e), gz = (hillH(x, z + e) - hillH(x, z - e)) / (2 * e), st = Math.hypot(gx, gz), n = fbm(x * 0.09 + 60, z * 0.09, 3) - 0.44; return clamp(sstep(0.55, 0.95, st + n * 0.9) + 0.8 * sstep(13, 21, hillH(x, z) + n * 16), 0, 1); }
const isleMark = (dx, dz, r) => ISLE.r + 6 + 9 * wob(dx / r * 7 + 17, dz / r * 7 + 9);
function isleH(x, z) { const dx = x - ISLE.x, dz = z - ISLE.z, r = Math.hypot(dx, dz) || 1e-9; if (r > ISLE.r + 90) return bedY(x, z); const S = isleMark(dx, dz, r), i = S - r; let h;
  if (i <= 0) h = under(x, z, -i); else h = lerp(SEA_Y - 0.6, SEA_Y + 2.1 + 0.6 * wob(x * 0.014 + 80, z * 0.014 + 3) + 0.4 * (fbm(x * 0.09, z * 0.09, 3) - 0.44), sstep(0, 24, i)) + 6 * (1 - sstep(0, 112, r)) + (1 - sstep(60, 110, r)) * 0.9 * (fbm(x * 0.07 + 20, z * 0.07, 3) - 0.44) + hillH(x, z);
  return z < 760 && x > -30 && x < 30 ? landing(h, x, z, PADS.isle, DOCKS.isle[1] - z, 1e9) : h; }
const MID = 500;
// ---------- the place under the north water (docs/north/PLAN.md): a long way north in these numbers and well below the sea, a floor of ice 250 m to its wall. It has drifts, a bank
// up to the wall that the haze hides, and at its south end a pool whose bed runs down southward under the wall: the way in and the way out. NLANE is the lane in the mainland's
// north shore where the walker is let down past wading depth to get there.
const NORTH = { x: 0, z: -1500, r: 250, y: -60, pool: { x: 0, z: -1285, w: 6, y: -60.3 } }, NMID = -700, NLANE = { x: 0, w: 9, z: -EDGE };
// how far a place is outside the hole the pool stands in (inside it: less than nothing). A broken outline with round corners at its north end; southward it is open
function poolEdge(x, z) { const p = NORTH.pool, n = (fbm(x * 0.33 + 60, z * 0.33 + 17, 3) - 0.44) * 3.4 + (fbm(x * 1.3 + 5, z * 1.3 + 71, 2) - 0.44) * 0.8, r = 3.8, ax = Math.abs(x - p.x) - (p.w + 1.2 - r), az = p.z - 8 + r - z; return Math.min(Math.max(ax, az), 0) + Math.hypot(Math.max(ax, 0), Math.max(az, 0)) - r + n * sstep(-3.4, -0.8, Math.max(ax, az) - r); }
function northH(x, z) { const dx = x - NORTH.x, dz = z - NORTH.z, r = Math.hypot(dx, dz), p = NORTH.pool, al = z - (p.z - 8), near = z > p.z - 22 && Math.abs(x - p.x) < 22, ed = near ? poolEdge(x, z) : 99, inP = al > -2 ? sstep(0, 2.8, -ed) : 0;
  let h = NORTH.y + 0.55 * wob(x * 0.011 + 7, z * 0.011 + 31) + 0.2 * (fbm(x * 0.07, z * 0.07 + 9, 3) - 0.44); h += (1 - inP) * sstep(NORTH.r - 24, NORTH.r + 16, r) * 18; // the ice stands a hand's breadth out of the water all round, so that the water is only ever in the hole
  if (near && ed < 10) h = lerp(h, Math.max(h, p.y + 0.17 + 0.16 * fbm(x * 0.4, z * 0.4 + 23, 2)), 1 - sstep(5, 10, ed)); if (inP > 0) h = lerp(h, NORTH.y - 0.25 - 0.36 * clamp(al, 0, 17), inP); return h; }
function groundH(x, z) { return outside(x, z) ? z < NMID ? z < NUMB.z0 ? numbH(x, z) : northH(x, z) : z > MID ? isleH(x, z) : mainH(x, z) : landH(x, z); }
// 'main', 'sea' or 'isle'. All of the square is mainland, the quarry's floor with it, which is lower than the sea and dry
function region(x, z) { if (!outside(x, z)) return 'main'; if (z < NMID) return 'north'; if (z > MID) return isleH(x, z) > SEA_Y ? 'isle' : 'sea'; const q = shoreAt(x, z); return q.e < 60 && mainH(x, z, q) > SEA_Y ? 'main' : 'sea'; }
// metres of sea over the ground, 0 on land (the pond, the mere and the quarry's pool are not the sea: waterAt knows those)
const depth = (x, z) => region(x, z) === 'sea' ? SEA_Y - groundH(x, z) : 0;
// the level of the water standing at a point, if there is any: gy is the ground there
function waterAt(x, z, gy) { if (z < NMID) { const p = NORTH.pool; return gy < p.y - 0.03 && Math.abs(x - p.x) < p.w + 2 && z > p.z - 9 ? p.y : null; } if (outside(x, z)) return gy < SEA_Y - 0.03 && region(x, z) === 'sea' ? SEA_Y : null; if (gy < QPOOL.y - 0.03 && Math.hypot(x - QPOOL.x, z - QPOOL.z) < 9.6) return QPOOL.y; if (gy < POND_Y - 0.05 && Math.hypot(x - SITES.pond[0], z - SITES.pond[1]) < SITES.pond[2] * 1.3) return POND_Y; if (gy < MERE.y - 0.03 && Math.hypot(x - MERE.x, z - MERE.z) < MERE.r * 1.3) return MERE.y; return null; }
for (const k in SITES) { const s = SITES[k]; s[3] = 0; } for (const k in SITES) { const s = SITES[k]; s[3] = k === 'pond' ? POND_Y : (fbm(s[0] * 0.012 + 3, s[1] * 0.012 + 9, 5) - 0.5) * 22; }
{ let mn = 1e9; for (let i = 0; i < 400; i++) { const a = i * 2.39996, r = Math.sqrt(i / 400) * MERE.r * 1.3; mn = Math.min(mn, baseH(MERE.x + Math.cos(a) * r, MERE.z + Math.sin(a) * r)); } MERE.y = mn - 0.1; }


// ---------- paths: trodden mud from the camp to each place, never quite straight
const PATHS = []; for (const k in SITES) { if (k === 'camp') continue; const a = SITES.camp, b = SITES[k], n = 14, pts = [], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), px = -dz / L, pz = dx / L;
  for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * (fbm(t * 3.1 + b[0] * 0.07, b[1] * 0.05, 3) - 0.5) * L * 0.32; pts.push([a[0] + dx * t + px * w, a[1] + dz * t + pz * w]); } PATHS.push(pts); }
// one more, to the north shore, where the ground has been worn down to the water (the way to the place under it)
{ const a = SITES.camp, b = [NLANE.x + 1, -EDGE - 22], n = 18, pts = [], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), px = -dz / L, pz = dx / L; for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * (fbm(t * 2.3 + 11.7, 4.1, 3) - 0.5) * L * 0.2 * (1 - sstep(0.7, 1, t)); pts.push([a[0] + dx * t + px * w, a[1] + dz * t + pz * w]); } PATHS.push(pts); }
// how far to the nearest path. Asked for every point of the ground's map while the game loads, so: for each square of twenty metres, only the stretches that can be nearest to a point of it are tried (the same answer as from all of them)
const NEARSEG = new Map(), SEGS = PATHS.flatMap(p => p.slice(0, -1).map((a, i) => [a[0], a[1], p[i + 1][0] - a[0], p[i + 1][1] - a[1]]));
function segsBy(L, x, z) { let best = 1e18; for (let i = 0; i < L.length; i += 4) { const ax = L[i], az = L[i + 1], bx = L[i + 2], bz = L[i + 3], t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1), u = x - ax - bx * t, v = z - az - bz * t, d = u * u + v * v; if (d < best) best = d; } return best > 1e17 ? 1e9 : Math.sqrt(best); }
function pathDist(x, z) { const i = Math.floor(x / 20), j = Math.floor(z / 20), k = i * 65536 + j; let L = NEARSEG.get(k); if (!L) { const D = SEGS.map(s => segsBy(s, i * 20 + 10, j * 20 + 10)), m = Math.min(...D) + 28.4; L = Float64Array.from(SEGS.filter((s, n) => !(D[n] > m)).flat()); if (NEARSEG.size > 20000) NEARSEG.clear(); NEARSEG.set(k, L); } return segsBy(L, x, z); }
// what the ground is made of at a point, each 0..1: mud, leaves, gravel, and how readily water stands there. The rest is forest floor.
function groundMix(x, z) { if (outside(x, z)) return shoreMix(x, z); return landMix(x, z); }
function landMix(x, z) { const pd = pathDist(x, z), h = groundH(x, z), wob = fbm(x * 0.21 + 5, z * 0.21, 3);
  let mud = 1 - sstep(0.9 + wob * 1.2, 2.2 + wob * 1.6, pd), gravel = 0, pool = mud * 0.8; const shore = (1 - sstep(0.1, 1.1, h - POND_Y)) * (1 - sstep(SITES.pond[2] * 1.05, SITES.pond[2] * 1.28, Math.hypot(x - SITES.pond[0], z - SITES.pond[1]))); let trod = mud; mud = Math.max(mud, shore); pool = Math.max(pool, shore * 0.3);
  for (const k of ['ware', 'lab', 'manor', 'rail', 'quarry', 'sub', 'fill']) { const s = SITES[k], d = Math.hypot(x - s[0], z - s[1]), y = (1 - sstep(s[2] * 0.55, s[2] * 1.05, d)) * (0.45 + 0.75 * fbm(x * 0.16, z * 0.16 + 9, 3)); gravel = Math.max(gravel, clamp(y * (k === 'manor' ? 0.6 : 1.1), 0, 1)); pool = Math.max(pool, y * 0.75 * (k === 'quarry' ? 0.25 + 0.75 * sstep(9, 14, Math.hypot(x - QPOOL.x, z - QPOOL.z)) : 1)); }
  { const s = SITES.camp, d = Math.hypot(x - s[0], z - s[1]); mud = Math.max(mud, (1 - sstep(4, 9, d)) * 0.85); trod = Math.max(trod, (1 - sstep(4, 9, d)) * 0.85); pool = Math.max(pool, (1 - sstep(3, 10, d)) * 0.18); }
  const basin = sstep(0.56, 0.7, fbm(x * 0.045 + 31, z * 0.045 + 7, 4)); mud = Math.max(mud, basin * 0.7); pool = Math.max(pool, basin);
  const leaves = clamp(sstep(0.4, 0.62, fbm(x * 0.02 + 70, z * 0.02, 3)) * (0.35 + 0.9 * fbm(x * 0.11 + 3, z * 0.11 + 17, 3)), 0, 1) * (1 - mud) * (1 - gravel);
  return { mud, leaves, gravel: gravel * (1 - mud * 0.7), pool, pd, trod, marsh: Math.max(basin, shore * 0.9) }; }
// The shore's own ground: shingle in long drifts, thickest along the tide line, mud between, reeds in the mud where it is low and wet. up: metres above the sea
const shingle = (x, z, up) => sstep(0.44, 0.56, fbm(x * 0.045 + 40, z * 0.045 + 11, 3) + 0.12 * (1 - sstep(0.2, 1.1, Math.abs(up - 0.5))) + 0.1 * (fbm(x * 0.4, z * 0.4 + 5, 2) - 0.37));
const reedy = (x, z, up) => sstep(0.42, 0.5, fbm(x * 0.06 + 9, z * 0.06 + 71, 3)) * sstep(-0.7, -0.3, up) * (1 - sstep(1, 1.7, up));
function shoreMix(x, z) { const up = groundH(x, z) - SEA_Y, g = shingle(x, z, up), r = reedy(x, z, up) * (1 - g), wet = 1 - sstep(0.1, 1.3, up), own = { mud: (1 - g) * (1 - 0.45 * r), leaves: 0.4 * r, gravel: g, pool: clamp(0.25 + 0.6 * wet, 0, 1) * (1 - 0.5 * g), pd: 99, trod: 0, marsh: 0.8 * r };
  if (z > MID) { const rr = Math.hypot(x - ISLE.x, z - ISLE.z), k = 1 - sstep(236, 252, rr), f = 1 - sstep(98, 118, rr + 8 * wob(x * 0.05, z * 0.05)), n = fbm(x * 0.11 + 3, z * 0.11 + 17, 3); const hk = z > 980 ? hillK(x, z) : 0, rk = hk > 0 ? rockAt(x, z) : 0; if (k <= 0 && !hk) return own; return { mud: lerp(lerp(own.mud, 0.12 + 0.3 * f * n, k), 0.62, rk), leaves: lerp(lerp(own.leaves, f * (0.5 + 0.5 * n), k), 0.25 * n, rk), gravel: Math.max(lerp(own.gravel, 0, k), rk * clamp(0.1 + 0.9 * n, 0, 0.42)), pool: lerp(own.pool, 0.15 + 0.25 * f, k) * (1 - Math.min(1, hk * 2.5)), pd: 99, trod: 0, marsh: lerp(own.marsh, 0.3 * f, k) }; }
  const e = shoreAt(x, z).e; if (e > 9) return own; const m = landMix(x, z), k = sstep(0, 9, e), o = { pd: m.pd }; for (const n of ['mud', 'leaves', 'gravel', 'pool', 'trod', 'marsh']) o[n] = lerp(m[n], own[n], k); return o; }
// how thick the wood is at a point, 0..1 (trees stand where this is above about 0.43)
const forest = (x, z) => fbm(x * 0.02 + 70, z * 0.02, 3);
// the one word the feet need
// Outside the square the word is first asked of whoever has built there (kindHook: a road, a floor, a carpet; the first answer that is a word is taken).
const KINDS = [], kindHook = fn => { KINDS.push(fn); return () => { const i = KINDS.indexOf(fn); if (i >= 0) KINDS.splice(i, 1); }; };
// The feet know these: mud, earth, leaves, gravel, ice, snow, stone, wood, metal. Every other ground is trodden as the nearest of them; one that is not in this table is trodden as earth, which is a dull thump.
const STEP_KNOWN = ['mud', 'earth', 'leaves', 'gravel', 'ice', 'snow', 'stone', 'wood', 'metal'], STEP_AS = { shingle: 'gravel', reed: 'mud', lawn: 'earth', litter: 'leaves', sand: 'earth', moss: 'leaves', road: 'stone', tarmac: 'stone', pavement: 'stone', concrete: 'stone', tile: 'stone', rock: 'stone', crystal: 'stone', dock: 'wood', deck: 'wood', planks: 'wood', laminate: 'wood', carpet: 'earth', lino: 'stone', grate: 'metal' };
const stepKind = (x, z) => { const k = groundKind(x, z); return STEP_KNOWN.includes(k) ? k : STEP_AS[k] || 'earth'; };
function farKind(x, z) { for (const f of KINDS) { const k = f(x, z); if (typeof k === 'string') return k; } const up = groundH(x, z) - SEA_Y; if (z > MID && up > 1) { if (rockAt(x, z) > 0.5) return 'rock'; const r = Math.hypot(x - ISLE.x, z - ISLE.z); if (r < 110) return 'litter'; if (r < 244) return 'lawn'; } return shingle(x, z, up) > 0.5 ? 'shingle' : reedy(x, z, up) > 0.5 ? 'reed' : 'mud'; }
function groundKind(x, z) { if (outside(x, z)) return farKind(x, z); if (Math.hypot(x - TARN.x, z - TARN.z) < TARN.r - 0.15) return 'ice'; const m = groundMix(x, z); return m.mud > 0.5 ? 'mud' : m.gravel > 0.45 ? 'gravel' : m.leaves > 0.4 ? 'leaves' : 'earth'; }

{ let mn = 1e9; for (let i = 0; i < 80; i++) { const a = i * 2.39996, r = Math.sqrt(i / 80) * TARN.r; mn = Math.min(mn, baseH(TARN.x + Math.cos(a) * r, TARN.z + Math.sin(a) * r)); } TARN.y = mn + 0.12; }
QPOOL.y = SITES.quarry[3] - QUARRY_D + 0.02;
// ---------- the banks the tunnel, the culvert and the underpass run through (mound.js gives them their skin). x is along the passage. L its length, w half its width inside, H how high inside, T how high the
// earth stands over the mouth, c0 half the wall over the mouth; its wings splay from there to c, out metres forward, and step down to Tw, and the earth lies behind them; run how far the slope goes, ex how far
// past the mouth the bank trails off; open: a deck, not earth, over the way
const MOUNDS = [['tunnel', 'the tunnel', 22, 1.8, 3.4, 6.6, 2.95, 5.5, 2.3, 2.3, 13, 10], ['culvert', 'the culvert', 11, 0.95, 1.75, 2.35, 1.5, 2.45, 1, 0.8, 8, 6], ['under', 'the underpass', 16, 2.5, 3.3, 4.3, 3.95, 3.95, 0, 4.2, 11, 7, 1]].map(([k, name, L, w, H, T, c0, c, out, Tw, run, ex, open]) => ({ k, name, x: SITES[k][0], z: SITES[k][1], y: SITES[k][3], L, w, H, T, c0, c, out, Tw, run, ex, open: open || 0 }));
// half the width of the cutting before a mouth, over metres out from it
const cutOf = (M, over) => over <= 0 ? M.c0 : M.c0 + (M.c - M.c0) * Math.min(1, over / (M.out || 1)) + Math.max(0, over - M.out) * 0.45;
// the lesser of two, with the fold where they meet worn round: r is how much
const soft = (a, b, r) => { if (r < 1e-4) return Math.min(a, b); const q = Math.max(0, r - Math.abs(a - b)) / r; return Math.min(a, b) - q * q * r * 0.25; };
function moundAt(M, dx, dz) { const x = M.x + dx, z = M.z + dz, g = landH(x, z), az = Math.abs(dz), over = Math.abs(dx) - M.L / 2, n = fbm(x * 0.13 + 40, z * 0.13 + 3, 3), n2 = fbm(x * 0.5 + 9, z * 0.5, 2) - 0.5, inn = sstep(0, 3.5, -over), v = Math.max(0, az - cutOf(M, over));
  const k = (1 - sstep(M.c + 0.8, M.c + M.run * (0.8 + 0.5 * n), az)) * (over > 0 ? 1 - sstep(M.out * 0.8, M.ex * (0.75 + 0.45 * n), over) : 1), top = M.y + M.T * (0.96 + 0.04 * inn) + (M.open ? 0 : inn * (0.5 + 0.9 * n) * M.T * 0.13) + n2 * 0.5 * Math.min(1, inn + v * 0.5);
  let h = g + Math.max(0, top - g) * k + n2 * 0.25 * k * (1 - k) * 4; if (over > 0) h = soft(h, M.y + (over < M.out ? lerp(M.T, M.Tw, over / M.out) - 0.1 + v * (0.8 + 0.35 * n) : soft(M.Tw - (over - M.out) * 0.75 + v * (0.8 + 0.35 * n), v * 1.5 + 0.02 + (M.open ? (M.Tw - 0.05) * Math.pow(Math.max(0, 1 - over / 1.5), 1.35) : 0), 0.9 * Math.min(1, v))) + n2 * 0.3 * Math.min(1, v), 1.3 * Math.min(1, over)); return h < g + 0.03 ? { h: g, k: 0 } : { h, k: Math.max(k, 0.02) }; }
// the ground somebody at height py stands on, if it is a bank: null where there is none, or where they are in the passage under it
function hillAt(x, z, py) { for (const M of MOUNDS) { const dx = x - M.x, dz = z - M.z, az = Math.abs(dz), over = Math.abs(dx) - M.L / 2; if (over > M.ex || az > M.c + M.run * 1.35) continue; if (over > -0.05 && az < cutOf(M, over)) return null; if (az < (M.open ? M.c0 : M.w + 0.5) && py < M.y + M.H) return null; if (M.open && az < M.c0) return M.y + 4.8; const m = moundAt(M, dx, dz); return m.k < 0.015 ? null : m.h; } return null; }
// for what grows and falls on the land from above: the bank's height, and how much of the point is bank
function overH(x, z) { for (const M of MOUNDS) { const dx = x - M.x, dz = z - M.z, over = Math.abs(dx) - M.L / 2, az = Math.abs(dz); if (over < M.ex && az < M.c + M.run * 1.35) { const cut = cutOf(M, over); if (az < cut && (M.open || over > -0.2)) return null; const m = moundAt(M, dx, dz); m.edge = Math.max(az < cut + 1.8 ? 1 - sstep(0.4, 2, Math.abs(over)) : 0, over > -0.2 || M.open ? 1 - sstep(cut + 0.5, cut + 1.7, az) : 0); return m.k > 0.015 ? m : null; } } return null; }
export { baseH, PBANK, mereD, poolEdge, MOUNDS, cutOf, moundAt, hillAt, overH, landH, TARN, MERE, QPOOL, waterAt, FLOORS, QUARRY_D, SITES, POND_Y, groundH, PATHS, pathDist, groundMix, groundKind, forest,
  NORTH, NMID, NLANE, northH, SEA_Y, MAIN_R, EDGE, ISLE, DOCKS, PADS, region, depth, hillH, hillK, rockAt, HILLS, shoreAt, kindHook, STEP_AS, STEP_KNOWN, stepKind };
