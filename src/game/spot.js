// Copied from the sound workshop's own copy; change it there, then here.
// Where on a thing a hand is, as matter wants it: hx 0..1 along it, hy 0..1 across it or round it. No imports.
// p: the touched point in the thing's own space; lo, hi: its box there; form: its recipe's form.
const FLAT = new Set(['plate', 'sheet', 'leaf', 'box', 'block', 'soft']), FACE = new Set(['membrane', 'bell']);
export function spotOn(p, lo, hi, form) { const L = [0, 1, 2].map(i => Math.max(1e-6, hi[i] - lo[i])), u = i => Math.min(1, Math.max(0, (p[i] - lo[i]) / L[i])), o = [0, 1, 2].sort((a, b) => L[b] - L[a]);
  if (form === 'bell') { const t = Math.atan2(p[2] - (lo[2] + hi[2]) / 2, p[0] - (lo[0] + hi[0]) / 2) / (2 * Math.PI); return [1 - u(1), (t + 1) % 1]; }   // the lip is the low end, and sounds most
  if (FACE.has(form)) { const [a, b] = o, x = u(a) * 2 - 1, y = u(b) * 2 - 1; return [Math.min(1, .5 + Math.hypot(x, y) / 2), (Math.atan2(y, x) / (2 * Math.PI) + 1) % 1]; }
  if (FLAT.has(form)) return [u(o[0]), u(o[1])];
  const [a, b, c] = o, t = Math.atan2(p[c] - (lo[c] + hi[c]) / 2, p[b] - (lo[b] + hi[b]) / 2) / (2 * Math.PI); return [u(a), (t + 1) % 1]; }
