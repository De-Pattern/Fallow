// The marks of the place under the north water: a set of its own, made here and found nowhere else. Each is a few strokes on a lattice three wide and five high (a
// stem or two, a branch, a hook, a bar, sometimes a dot), drawn from a number so that the same number is always the same mark. They are cut on the stones, written on
// the tapes, and count on the television in place of figures.
const N = 24, GLY = [];
{ let s = 4177; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, P = (x, y) => [x, y], seen = new Set();
  while (GLY.length < N) { const st = [], stem = r() < 0.75 ? 1 : r() < 0.5 ? 0 : 2; st.push([P(stem, 0), P(stem, 4)]); if (r() < 0.3) { const o = stem === 1 ? (r() < 0.5 ? 0 : 2) : 2 - stem; st.push([P(o, 1), P(o, 4 - (r() * 2 | 0))]); }
    const n = 1 + (r() * 3 | 0); for (let k = 0; k < n; k++) { const y = (r() * 5) | 0, side = r() < 0.5 ? 0 : 2, kind = r(); if (kind < 0.4) st.push([P(stem, y), P(side, clampY(y + (r() < 0.5 ? -1 : 1) * (1 + (r() * 2 | 0))))]); else if (kind < 0.65) st.push([P(0, y), P(2, y)]); else if (kind < 0.85) st.push([P(stem, y), P(side, y), P(side, clampY(y + (r() < 0.5 ? 1 : -1)))]); else st.push([P(side, y)]); }
    const key = JSON.stringify(st); if (seen.has(key)) continue; seen.add(key); GLY.push(st); }
  function clampY(y) { return Math.max(0, Math.min(4, y)); } }
// one mark, n, with its top left at x, y and s the width of its lattice's cell. parts: how many of its strokes are cut yet (all of them if not said)
function glyph(c, n, x, y, s, col, w, parts) { const g = GLY[((n % N) + N) % N]; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w || Math.max(1, s * 0.28); c.lineCap = 'square'; c.lineJoin = 'miter'; g.forEach((st, i) => { if (parts !== undefined && i >= parts) return; if (st.length === 1) { c.beginPath(); c.arc(x + st[0][0] * s, y + st[0][1] * s, c.lineWidth * 0.75, 0, 6.2832); c.fill(); return; } c.beginPath(); c.moveTo(x + st[0][0] * s, y + st[0][1] * s); for (let k = 1; k < st.length; k++) c.lineTo(x + st[k][0] * s, y + st[k][1] * s); c.stroke(); }); return g.length; }
// a number as the place writes it: in sixes, lowest mark first
function count(c, v, x, y, s, col) { let k = 0; v = Math.max(0, v | 0); do { glyph(c, v % 6 + (k ? 6 : 0), x + k * s * 3.6, y, s, col); v = (v / 6) | 0; k++; } while (v > 0 && k < 4); return k; }
export { glyph, count, GLY, N as RUNES };
