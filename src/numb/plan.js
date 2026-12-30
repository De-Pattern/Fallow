// The Numb: how it lies. A dark wood under snow, behind the ice of the Pale (docs/north/FOREST.md). Arithmetic only: land.js asks it for the ground, everything that stands there asks it where.
import { fbm, sstep, clamp, lerp } from '../core/util.js';
// z0: everything north of this line is the Numb. mouth: where one comes in, looking north. loom: what the place is for, deep in it
const NUMB = { x: 0, z: -3000, r: 132, y: -60, z0: -2300 }, MOUTH = [0, 118], LOOM = [-17, -92], TAU = Math.PI * 2;
// the way: not a path anybody made, only where the trees leave room
const WAY = [[0, 118], [3, 96], [-12, 70], [-15, 48], [5, 26], [20, 0], [16, -26], [-2, -48], [-20, -68], [-17, -92]];
const segD = (x, z, L) => { let b = 1e9; for (let i = 1; i < L.length; i++) { const ax = L[i - 1][0], az = L[i - 1][1], bx = L[i][0] - ax, bz = L[i][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1), d = Math.hypot(x - ax - bx * t, z - az - bz * t); if (d < b) b = d; } return b; };
const wayD = (x, z) => segD(x, z, WAY);
const dice = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
// the trees. big: the great black trunks the way goes by; the others stand wherever there is room, thinner and thicker mixed. x, z from the middle; r at the height of a chest; k: which shape; lean
const TREES = []; { const R = dice(90211); for (let i = 0; i < 40; i++) R();
  const room = (x, z, r) => TREES.every(t => Math.hypot(t.x - x, t.z - z) > r + t.r + (r + t.r > 1.6 ? 3.2 : 1.7)), put = (x, z, r, big) => TREES.push({ x, z, r, big: big ? 1 : 0, k: (R() * 5) | 0, yaw: R() * TAU, lx: (R() - 0.5) * (big ? 0.05 : 0.14), lz: (R() - 0.5) * (big ? 0.05 : 0.14), s: 0.88 + 0.3 * R(), n: TREES.length });
  put(LOOM[0] - 1.75, LOOM[1] - 0.25, 0.30, 0); put(LOOM[0] + 1.75, LOOM[1] - 0.22, 0.27, 0); TREES[0].loom = TREES[1].loom = 1;   // the loom's two uprights: they are dead, and made with it
  for (let i = 1; i < WAY.length - 1; i++) for (const sd of [-1, 1]) { if (R() < 0.2) continue; const [ax, az] = WAY[i - 1], [bx, bz] = WAY[i + 1], l = Math.hypot(bx - ax, bz - az), r = 0.78 + 0.62 * R(), d = 3.1 + r + 3.6 * R(), x = WAY[i][0] - (bz - az) / l * sd * d + (R() - 0.5) * 5, z = WAY[i][1] + (bx - ax) / l * sd * d + (R() - 0.5) * 5; if (room(x, z, r) && wayD(x, z) > r + 1.5 && Math.hypot(x - LOOM[0], z - LOOM[1]) > 7) put(x, z, r, 1); }
  for (let i = 0; i < 220 && TREES.length < 60; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 124, r = 0.7 + 0.75 * R() * R() + 0.2; if (room(Math.cos(a) * q, Math.sin(a) * q, r + 4) && wayD(Math.cos(a) * q, Math.sin(a) * q) > r + 3) put(Math.cos(a) * q, Math.sin(a) * q, r, 1); }
  for (let i = 0; i < 9000 && TREES.length < 820; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 146, x = Math.cos(a) * q, z = Math.sin(a) * q, g = fbm(x * 0.045 + 7, z * 0.045 + 3, 2); if (R() > 0.25 + 1.3 * g) continue; const r = 0.11 + 0.30 * Math.pow(R(), 1.7); if (Math.hypot(x - MOUTH[0], z - MOUTH[1]) < 6 || Math.hypot(x - LOOM[0], z - LOOM[1] - 2) < 5.5 || wayD(x, z) < r + 1.25 || !room(x, z, r)) continue; put(x, z, r, 0); } }
const BIG = TREES.filter(t => t.big);
// trunks that have come down: from, to, how thick; and the one that lies across the hollow, its end propped on the bank
const LOGS = []; { const R = dice(5507); for (let i = 0; i < 400 && LOGS.length < 30; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 118, x = Math.cos(a) * q, z = Math.sin(a) * q, y = R() * TAU, l = 4 + 6 * R(), r = 0.16 + 0.26 * R(), bx = x + Math.cos(y) * l, bz = z + Math.sin(y) * l; let ok = Math.hypot(x - LOOM[0], z - LOOM[1]) > 9 && Math.hypot(x, z - MOUTH[1]) > 10; for (let k = 0; ok && k <= 6; k++) { const u = k / 6, px = x + (bx - x) * u, pz = z + (bz - z) * u; if (wayD(px, pz) < 1.9 + r) ok = false; for (const t of TREES) if (Math.hypot(t.x - px, t.z - pz) < t.r + r + 0.25) { ok = false; break; } } if (ok) LOGS.push({ a: [x, z], b: [bx, bz], r, ya: 0, yb: R() < 0.35 ? 0.5 + R() * 1.1 : 0, n: LOGS.length }); } LOGS.push({ a: [-26, 38], b: [-6.5, 41], r: 0.27, ya: 0.2, yb: 2.9, n: 99, bridge: 1 }); }
// a hollow the way goes down through, with the fallen trunk over it; hummocks; a mound of moss leaning on the foot of every great trunk; and banks all round that shut the place in
const HOLLOW = [-14, 45, 13];
function numbH(wx, wz) { const x = wx - NUMB.x, z = wz - NUMB.z, r = Math.hypot(x, z); let h = NUMB.y + 3.4 * (fbm(x * 0.017 + 11, z * 0.017 + 5, 3) - 0.44); const d = wayD(x, z), off = sstep(0.6, 3.4, d), hd = Math.hypot(x - HOLLOW[0], (z - HOLLOW[1]) * 0.8);
  h -= 1.9 * (1 - sstep(HOLLOW[2] * 0.25, HOLLOW[2], hd)); h += off * 1.1 * (1 - sstep(0, 1, Math.abs(hd - HOLLOW[2]) / 5));
  h += (0.25 + 0.75 * off) * (0.52 * (fbm(x * 0.19 + 31, z * 0.19 + 8, 2) - 0.44) + 0.42 * Math.pow(fbm(x * 0.62 + 3, z * 0.62 + 77, 2), 2));
  if (d < 30 || r < 140) for (const t of BIG) { const dx = x - t.x, dz = z - t.z; if (dx > 5 || dx < -5 || dz > 5 || dz < -5) continue; const l = Math.hypot(dx, dz), a = t.yaw * 3.1, mx = dx - Math.cos(a) * (t.r + 0.35), mz = dz - Math.sin(a) * (t.r + 0.35); h += 0.34 * Math.exp(-Math.pow(Math.max(0, l - t.r) / 0.9, 2)) + (0.30 + 0.34 * t.s) * Math.exp(-(mx * mx + mz * mz) / 1.15) * (0.75 + 0.6 * fbm(x * 1.3, z * 1.3, 2)) * off; }
  { const l = Math.hypot(x - LOOM[0], z - LOOM[1]); h = lerp(NUMB.y - 0.55 + 0.10 * (fbm(x * 0.9, z * 0.9, 2) - 0.4), h, sstep(2.4, 6.5, l)); }
  { const l = Math.hypot(x - MOUTH[0], z - MOUTH[1]); h = lerp(NUMB.y + 0.1, h, sstep(2.5, 7, l));
    // snow blown up against the slabs the mouth is cut in (north/mouth.js), and lying behind them
    const u = x - MOUTH[0], v = z - MOUTH[1] - 4.6, way = sstep(1.5, 3.0, Math.abs(u) + 1.2 * sstep(4.4, 6.5, v)); if (l < 24) h += way * (1.7 * Math.exp(-(Math.pow(Math.abs(u) - 5.6, 2) / 8 + Math.pow(v + 0.4, 2) / 12)) + 2.9 * Math.exp(-(u * u / 60 + Math.pow(v - 8.2, 2) / 14)) * sstep(3, 6.5, v)) * (0.8 + 0.5 * fbm(x * 0.5, z * 0.5, 2)); }
  return h + sstep(NUMB.r - 14, NUMB.r + 14, r) * 9 * (1 - (1 - sstep(4, 9, Math.abs(x))) * (z > 100 ? 1 : 0)); }
export { NUMB, MOUTH, LOOM, WAY, TREES, BIG, LOGS, HOLLOW, wayD, numbH, dice };
