// The lie of the place under the north water, as arithmetic (no imports; runs in node). Everything is given in metres from the place's middle: x east, z south.
// The place was one open plain 500 m across with its things 100 m and more off the marked way, and most of them were never found. So: everything is drawn in toward the
// way (sq), and glaciers are thrown across it like walls, each with a gap on the way and one more to a side, so that it becomes six areas found one after another, each
// with one thing to remember it by, and from each the next is seen through the gap. Two long ridges close the sides.
const TRAIL = [[0, 215], [8, 180], [30, 152], [18, 110], [10, 60], [0, 10], [-20, -60], [-30, -106], [-10, -150], [0, -205], [0, -235]];
// where the way is at a z
function trailX(z) { const T = TRAIL; if (z >= T[0][1]) return T[0][0]; for (let i = 1; i < T.length; i++) if (z >= T[i][1]) { const a = T[i - 1], b = T[i], u = (a[1] - z) / (a[1] - b[1]); return a[0] + (b[0] - a[0]) * u; } return T[T.length - 1][0]; }
// the walls across: z, the height of the ridge, the gap on the way (how far east of it its middle is, and how wide), and a second gap further off
const WALLS = [{ z: 184, h: 9, gap: [0, 13], side: [-44, 9] }, { z: 124, h: 11, gap: [2, 14], side: [48, 9] }, { z: 26, h: 12, gap: [-1, 14], side: [-50, 10] }, { z: -44, h: 10, gap: [1, 13], side: [46, 9] }, { z: -136, h: 13, gap: [0, 16], side: [-52, 9] }];
const HALF = 92, SQ = 0.5, CLEAR = 9;
// the areas between the walls, south to north, and what each is remembered by (a place to stand a landmark, from the middle)
const AREAS = [{ name: 'the landing', z0: 250, z1: 184, mark: 'the pool and its green lamp' }, { name: 'the camp', z0: 184, z1: 124, mark: 'the igloo' }, { name: 'the gong field', z0: 124, z1: 26, mark: 'the ice gong' }, { name: 'the split spire', z0: 26, z1: -44, mark: 'a great cracked spire of ice' }, { name: 'the ring', z0: -44, z1: -136, mark: 'the nine round their bowl' }, { name: 'the end', z0: -136, z1: -250, mark: 'the one whose face is the sky' }];
const areaAt = z => AREAS.find(a => z <= a.z0 && z > a.z1) || AREAS[AREAS.length - 1];
// a place as it was planned, drawn in toward the way and kept clear of the walls. keep: 1 leaves x alone (for what already stands on the way)
function sq(x, z, keep) { const tx = trailX(z), d = x - tx, ad = Math.abs(d); let nx = keep ? x : tx + Math.sign(d) * (ad < 26 ? ad : 26 + (ad - 26) * SQ * 0.8), nz = z; nx = Math.max(tx - HALF + 12, Math.min(tx + HALF - 12, nx)); for (const w of WALLS) if (Math.abs(nz - w.z) < CLEAR) nz = w.z + (nz >= w.z ? CLEAR : -CLEAR); return [nx, nz]; }
// the ridges as lines to build along: [[x, z], ...] with a height each. The cross walls are broken at their gaps; the side ridges follow the way at HALF from it
function ridges() { const out = []; for (const w of WALLS) { const tx = trailX(w.z), cuts = [[tx + w.gap[0], w.gap[1]], [tx + w.side[0], w.side[1]]].sort((a, b) => a[0] - b[0]); let x0 = tx - HALF - 6; for (const [cx, cw] of cuts) { out.push({ h: w.h, pts: line(x0, cx - cw / 2, w.z), wall: w }); x0 = cx + cw / 2; } out.push({ h: w.h, pts: line(x0, tx + HALF + 6, w.z), wall: w }); }
  for (const s of [-1, 1]) { const pts = []; for (let z = 214; z >= -222; z -= 8) pts.push([trailX(z) + s * (HALF + 4 * Math.sin(z * 0.045 + s)), z]); out.push({ h: 14, pts, side: s }); } return out; }
// a cross wall is not straight: it wanders a few metres as it goes
function line(x0, x1, z) { const pts = [], n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / 6)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; pts.push([x, z + 3.2 * Math.sin(x * 0.09 + z) + 1.6 * Math.sin(x * 0.23 + z * 0.5)]); } return pts; }
// where the gaps are, for whoever wants to look through them or stand things beside them
const gaps = () => WALLS.map(w => { const tx = trailX(w.z); return { z: w.z, way: [tx + w.gap[0], w.z, w.gap[1]], side: [tx + w.side[0], w.z, w.side[1]] }; });
export { TRAIL, WALLS, AREAS, HALF, trailX, sq, ridges, gaps, areaAt };
