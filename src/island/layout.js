// The island's plan: where its roads run, where each house, the school, the office and the mall stand and which way they face, where the poles are, and what the ground is at any place.
// Pure arithmetic (no three.js), so tools and tests can ask what the game asks. North is -z; a face of 0 looks north (a model's own front is -Z), PI looks south.
const C = [0, 970], FOREST = { at: C, r: 110 }, CLEARING = [0, 975], CAVE = [20, 1065];
// name, width, and the line it follows
const ROADS = [{ name: 'the shore road', w: 7, pts: [[0, 713], [0, 770], [0, 830]] }, { name: 'LINDEN', w: 6, pts: [[-140, 770], [140, 770]] }, { name: '4TH', w: 6, pts: [[-186, 830], [186, 830]] },
  { name: 'ALDER', w: 6, pts: [[-100, 770], [-100, 830]] }, { name: '2ND', w: 6, pts: [[100, 770], [100, 830]] }, { name: 'the mall road', w: 7, pts: [[-186, 830], [-210, 862], [-218, 915], [-214, 965], [-196, 1004], [-170, 1012]] }];
const PAVE = 1.7, HALF = Math.PI / 2;
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
// the nearest road: { d: metres from its edge (under 0 on it), road }
function roadDist(x, z) { let best = 1e9, road = null; for (const r of ROADS) for (let i = 1; i < r.pts.length; i++) { const d = segD(x, z, r.pts[i - 1], r.pts[i]) - r.w / 2; if (d < best) { best = d; road = r; } } return { d: best, road }; }
// what stands where. A footprint is [x0, z0, x1, z1] with its eaves; kind is the model's name; face as above
const turned = (w, d, face) => Math.abs(Math.sin(face)) > 0.5 ? [d, w] : [w, d], rect = (x, z, w, d, face) => { const [a, b] = turned(w, d, face); return [x - a / 2, z - b / 2, x + a / 2, z + b / 2]; };
const SIZE = { house_ranch: [14.8, 9.6], house_split: [12.8, 14.1], house_twostorey: [10.8, 13.1], house_shut_a: [14.8, 9.6], house_shut_b: [12.8, 10.6], house_shut_c: [10.8, 10.4], school: [40.4, 16.4], office_shell: [30.2, 18.3], mall_exterior: [90.5, 65.3] };
const SCHOOL = { name: 'school', kind: 'school', at: [-142, 800], face: -HALF }, OFFICE = { name: 'office', kind: 'office_shell', at: [62, 800], face: -HALF }, MALL = { name: 'mall', kind: 'mall_exterior', at: [-127, 1099], face: 0 }, PARK = [-197, 1004, -109, 1062];
for (const b of [SCHOOL, OFFICE, MALL]) b.rect = rect(b.at[0], b.at[1], SIZE[b.kind][0], SIZE[b.kind][1], b.face);
const inRect = (r, x, z, m) => x > r[0] - (m || 0) && x < r[2] + (m || 0) && z > r[1] - (m || 0) && z < r[3] + (m || 0);
// the house lots: both sides of LINDEN and of 4TH, a house every 27 m or so, none where a cross street, the school or the office is. Three of them can be gone into
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LOTS = (() => { const R = rng(7741), out = [], SET = 15.5, kinds = ['house_shut_a', 'house_shut_b', 'house_shut_c'];
  for (const [zr, x0, x1] of [[770, -128, 128], [830, -172, 172]]) for (const side of [-1, 1]) for (let x = x0; x <= x1 + 1; x += 27 + (R() - 0.5) * 3) { if (Math.abs(x) < 15 || Math.abs(Math.abs(x) - 100) < 15) continue; const kind = kinds[Math.floor(R() * 3)], face = side < 0 ? Math.PI : 0, z = zr + side * (SET + (R() - 0.5) * 2.4), r = rect(x, z, SIZE[kind][0], SIZE[kind][1], face);
      if (inRect(SCHOOL.rect, x, z, 12) || inRect(OFFICE.rect, x, z, 12) || Math.hypot(x - C[0], z - C[1]) < FOREST.r + 12 || Math.hypot(x - C[0], z - C[1]) > 236) continue; out.push({ at: [x, z], face, kind, rect: r, road: zr, side, n: out.length }); }
  // the three with doors that open: the nearest lot to each of these places is given the house
  for (const [kind, x, z] of [['house_ranch', -52, 754], ['house_split', 58, 846], ['house_twostorey', -72, 846]]) { let b = null, bd = 1e9; for (const l of out) { const d = Math.hypot(l.at[0] - x, l.at[1] - z); if (!l.enter && d < bd) { bd = d; b = l; } } b.kind = kind; b.enter = true; b.rect = rect(b.at[0], b.at[1], SIZE[kind][0], SIZE[kind][1], b.face); }
  return out; })();
const lotAt = (x, z, m) => LOTS.find(l => inRect(l.rect, x, z, m)) || null;
// poles: one side of every street, 38 m apart, every second one with a lamp. face: which way its arm reaches (toward the road)
const POLES = (() => { const out = []; let n = 0; for (const r of ROADS) { if (r.name === 'the mall road') { for (let i = 1; i < r.pts.length - 1; i++) out.push({ at: [r.pts[i][0] - 5, r.pts[i][1]], face: -HALF, lamp: i % 2 === 1, street: r.name, n: n++ }); continue; } const a = r.pts[0], b = r.pts[r.pts.length - 1], ns = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(2, Math.round(L / 38));
    for (let i = 0; i <= k; i++) { const t = i / k, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; out.push(ns ? { at: [x - r.w / 2 - 1.1, z + 3], face: -HALF, lamp: i % 2 === 0, street: r.name, n: n++ } : { at: [x + 3, z - r.w / 2 - 1.1], face: Math.PI, lamp: i % 2 === 1, street: r.name, n: n++ }); } } return out; })();
const onPark = (x, z) => inRect(PARK, x, z);
// the word for the ground at a place the plan has laid something on, or nothing
function kindAt(x, z) { if (onPark(x, z)) return 'tarmac'; const r = roadDist(x, z); if (r.d < 0) return 'tarmac'; if (r.d < PAVE && r.road.name !== 'the mall road') return 'pavement'; return null; }
// how much may grow at a place: nothing on the roads, pavements, car park and under buildings; thin in the forest (its own plants are its own)
// (under a swing set the ground is worn bare by feet)
const SWINGS = LOTS.filter((l, i) => i % 7 === 3).map(l => { const f = -SIZE[l.kind][1] / 2 - 6; return [l.at[0] - Math.sin(l.face) * f, l.at[1] - Math.cos(l.face) * f]; });
// before a shut house: bare where the path is; short and patchy where somebody mowed until the last summer, and as wild as the fields before every third
function yard(x, z) { for (const l of LOTS) { const dx = x - l.at[0], dz = z - l.at[1]; if (dx * dx + dz * dz > 260) continue; const f = -Math.sin(l.face) * dx - Math.cos(l.face) * dz, s = Math.cos(l.face) * dx - Math.sin(l.face) * dz, sz = SIZE[l.kind]; if (f < sz[1] / 2 || f > 14 || Math.abs(s) > sz[0] / 2 + 2.5) continue; if (!l.enter && Math.abs(s) < 0.7) return 0.01; if (l.n % 3 === 1) return -1; const w = Math.sin(x * 0.9 + l.n) * Math.sin(z * 1.1 + l.n * 2) + 0.5 * Math.sin(x * 2.3 + z * 1.7); return 0.16 + 0.22 * Math.max(0, Math.min(1, 0.4 + w)); } return -1; }
function grow(x, z) { if (SWINGS.some(q => Math.hypot(x - q[0], z - q[1]) < 2.7) || kindAt(x, z) || Math.hypot(x - CLEARING[0], z - CLEARING[1]) < 5.2 || (Math.abs(x - CAVE[0]) < 3.6 && z > CAVE[1] - 2.6 && z < CAVE[1] + 7)) return 0; if (inRect(SCHOOL.rect, x, z, 1) || inRect(OFFICE.rect, x, z, 1) || inRect(MALL.rect, x, z, 1) || lotAt(x, z, 1)) return 0; const yd = yard(x, z); if (yd >= 0) return yd; const f = Math.hypot(x - C[0], z - C[1]); return f < FOREST.r ? 0.3 : 1; }
const onLawn = (x, z) => grow(x, z) === 1 && Math.hypot(x - C[0], z - C[1]) > FOREST.r;
const TAKEN = new Set();
export { C, FOREST, CLEARING, CAVE, ROADS, PAVE, LOTS, POLES, SCHOOL, OFFICE, MALL, PARK, SIZE, roadDist, lotAt, kindAt, grow, onLawn, onPark, inRect, rect, rng, TAKEN };
