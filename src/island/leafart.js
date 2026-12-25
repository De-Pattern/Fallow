// Dead leaves, drawn: sixteen that are none of them alike (maples with their five points, torn, holed, half curled; a few plain toothed ones that blew in from gardens), and nine sprays of them hanging
// from a twig's end for the crowns. A picture here is not a colour but four things a shader can use for any leaf in any state: red how light it is, green how far it has gone brown there, blue how high
// it stands, alpha whether it is there at all.
import * as THREE from 'three';
import { Q } from '../core/quality.js';

const LOW = Q.name === 'low', rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cv = S => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); };
const rgb = (r, g, b, a) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a === undefined ? 1 : a})`;
// the outline of a maple leaf a unit long from the foot of its blade to its tip: five lobes, each with teeth that end in a point, and the hollows between them. Gives the points and where the veins run
function maple(R) { const L = [[-1.86, 0.44 + 0.1 * R()], [-0.88, 0.8 + 0.1 * R()], [(R() - 0.5) * 0.1, 1], [0.88, 0.8 + 0.1 * R()], [1.86, 0.44 + 0.1 * R()]], P = [[0.02, 0.03]], w = 0.92 + 0.3 * R(), j = k => 1 + (R() - 0.5) * k, at = (a, u, v) => [Math.sin(a) * u + Math.cos(a) * v, -Math.cos(a) * u + Math.sin(a) * v], veins = [];
  for (let i = 0; i < 5; i++) { const [a0, l] = L[i], a = a0 + (R() - 0.5) * 0.12, side = i === 0 || i === 4; const put = (u, v) => P.push(at(a, l * u * j(0.07), l * v * w * j(0.16))); veins.push([a, l]);
    if (i === 0) P.push([-0.05, 0.1]); else { const b = L[i - 1], m = (a + b[0]) / 2, s = (side || i === 1 ? 0.27 : 0.36) * j(0.24); P.push([Math.sin(m) * s, -Math.cos(m) * s]); }
    put(0.47, -0.15); if (!side) { put(0.56, -0.33); put(0.64, -0.17); } put(0.76, -0.21); put(0.81, -0.075); put(1, 0); put(0.81, 0.075); put(0.76, 0.21); if (!side) { put(0.64, 0.17); put(0.56, 0.33); } put(0.47, 0.15); } P.push([0.05, 0.1]); return { P, veins, stem: 0.42 + 0.25 * R(), top: -1, bot: 0.34, half: 0.86 }; }
function plain(R) { const W = 0.24 + 0.12 * R(), P = [], n = 15, f = t => W * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85); for (let i = 0; i <= n; i++) { const t = i / n; P.push([-f(t) - (i % n ? 0.012 : 0), -t], [-f(Math.min(1, t + 0.5 / n)) * 0.965, -t - 0.012]); } for (let i = n; i >= 0; i--) { const t = i / n; P.push([f(Math.min(1, t + 0.5 / n)) * 0.965, -t - 0.012], [f(t) + (i % n ? 0.012 : 0), -t]); } return { P, veins: [[0, 1]], feather: 1, stem: 0.2 + 0.2 * R(), top: -1.02, bot: 0.15, half: 0.45 }; }
// one leaf drawn on the picture (c) and on the mask (m) at once. o: x, y, a (which way it points), s (its length in dots), sq (how much its width has drawn in), lit, brown, holes
function draw(c, m, R, G, o) { const both = f => { f(c); f(m); }, path = g => { g.beginPath(); G.P.forEach(([x, y], i) => { if (!i) g.moveTo(x, y); else { const q = G.P[i - 1]; g.quadraticCurveTo((q[0] + x) / 2 * 0.985, (q[1] + y) / 2 * 0.985, x, y); } }); g.closePath(); };
  both(g => { g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.scale(o.s * o.sq, o.s); g.lineCap = g.lineJoin = 'round'; });
  const L = o.lit, B = o.brown, line = (g, st, w, a, b, d) => { g.strokeStyle = st; g.lineWidth = w; g.beginPath(); g.moveTo(...a); if (d) g.quadraticCurveTo(...d, ...b); else g.lineTo(...b); g.stroke(); };
  // the stalk, a little bent
  const bend = (R() - 0.5) * 0.25; if (o.stem !== 0) { line(m, '#fff', 0.026, [0, 0], [bend, G.stem * o.stem], [0, G.stem * o.stem * 0.6]); line(c, rgb(L * 0.75, 0.55, 0.8), 0.026, [0, 0], [bend, G.stem * o.stem], [0, G.stem * o.stem * 0.6]); }
  m.fillStyle = '#fff'; path(m); m.fill(); c.fillStyle = rgb(L, B, 0.5); path(c); c.fill(); c.save(); path(c); c.clip();
  for (let i = 0; i < 9; i++) { const x = (R() - 0.5) * 1.5, y = -R() * 1.1, r = 0.12 + 0.3 * R(), g = c.createRadialGradient(x, y, 0, x, y, r), k = R(); g.addColorStop(0, rgb(L * (0.72 + 0.5 * k), Math.min(1, B + 0.5 * R() - 0.12), 0.35 + 0.4 * k, 0.55)); g.addColorStop(1, rgb(L, B, 0.5, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  // the rim has died first
  c.strokeStyle = rgb(L * 0.6, Math.min(1, B + 0.55), 0.62, 0.42); c.lineWidth = 0.09; path(c); c.stroke(); c.strokeStyle = rgb(L * 0.5, 1, 0.7, 0.5); c.lineWidth = 0.03; path(c); c.stroke();
  // the blade swells between the veins, and the veins are pale
  for (const [a, l] of G.veins) { const dx = Math.sin(a), dy = -Math.cos(a), n = G.feather ? 9 : 5; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = l * (0.16 + 0.74 * (i + 0.5 * R()) / n), q = a + s * (G.feather ? 0.95 : 0.72), v = l * (G.feather ? 0.42 : 0.34) * (1.1 - i / n), p0 = [dx * u, dy * u], p1 = [p0[0] + Math.sin(q) * v, p0[1] - Math.cos(q) * v], off = 0.045 * l; line(c, rgb(L * 0.82, Math.min(1, B + 0.12), 0.24, 0.4), 0.05 * l, [p0[0] + dx * off, p0[1] + dy * off], [p1[0] + dx * off, p1[1] + dy * off]); line(c, rgb(Math.min(1, L * 1.2), B * 0.8, 0.78, 0.6), 0.011, p0, p1); }
    line(c, rgb(L * 0.7, B, 0.2, 0.35), 0.06, [0, 0], [dx * l * 0.95, dy * l * 0.95]); line(c, rgb(Math.min(1, L * 1.32), B * 0.65, 1, 0.9), 0.02, [0, 0], [dx * l * 0.97, dy * l * 0.97]); }
  for (let i = 0; i < 26; i++) { const r = 0.006 + 0.022 * R() * R(); c.fillStyle = rgb(L * 0.4, 1, 0.4, 0.35 + 0.5 * R()); c.beginPath(); c.ellipse((R() - 0.5) * 1.4, -R(), r, r * (0.6 + R()), R() * 3, 0, 7); c.fill(); }
  c.restore(); if (o.holes) { m.globalCompositeOperation = 'destination-out'; for (let i = 0; i < o.holes; i++) { const r = 0.02 + 0.07 * R(); m.beginPath(); m.ellipse((R() - 0.5) * 1.1, -0.1 - R() * 0.8, r, r * (0.5 + 0.8 * R()), R() * 3, 0, 7); m.fill(); } m.globalCompositeOperation = 'source-over'; }
  both(g => g.restore()); }
function finish(c, m, S) { const a = c.getImageData(0, 0, S, S).data, b = m.getImageData(0, 0, S, S).data, d = new Uint8Array(S * S * 4); for (let i = 0; i < d.length; i += 4) { d[i] = a[i]; d[i + 1] = a[i + 1]; d[i + 2] = a[i + 2]; d[i + 3] = b[i + 3]; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, Q.aniso); t.needsUpdate = true; return t; }
let LT = null, ST = null; const kindOf = (R, i) => i % 5 === 4 ? plain(R) : maple(R);
// four by four, each in the middle of its cell with room round it. Its longest way across is 0.86 of the cell
function leaves() { if (LT) return LT; const S = LOW ? 512 : 1024, C = S / 4, R = rng(4417), c = cv(S), m = cv(S); c.fillStyle = rgb(0.6, 0.35, 0.5); c.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) { const G = kindOf(R, i), H = G.bot - G.top, s = C * 0.86 / Math.max(H, 2 * G.half), sq = i === 6 || i === 11 ? 0.55 : i === 9 ? 0.72 : 1; for (const g of [c, m]) { g.save(); g.beginPath(); g.rect(i % 4 * C + 2, (i >> 2) * C + 2, C - 4, C - 4); g.clip(); } draw(c, m, R, G, { x: (i % 4 + 0.5) * C, y: ((i >> 2) + 0.5) * C - (G.top + G.bot) / 2 * s, a: 0, s, sq, lit: 0.55 + 0.22 * R(), brown: 0.12 + 0.35 * R(), holes: i % 3 === 1 ? 2 + Math.floor(R() * 4) : 0 }); for (const g of [c, m]) g.restore(); }
  return LT = finish(c, m, S); }
// three by three: a twig's end from the foot of the cell, with a dozen leaves on their stalks, most hanging, no two at one light
function sprays() { if (ST) return ST; const S = LOW ? 768 : 1536, C = S / 3, R = rng(977), c = cv(S), m = cv(S); c.fillStyle = rgb(0.55, 0.3, 0.5); c.fillRect(0, 0, S, S);
  for (let i = 0; i < 9; i++) { const x0 = (i % 3 + 0.5) * C, y0 = ((i / 3 | 0) + 1) * C; for (const g of [c, m]) { g.save(); g.beginPath(); g.rect(x0 - C / 2 + 3, y0 - C + 3, C - 6, C - 4); g.clip(); g.lineCap = 'round'; } const lean = (R() - 0.5) * 0.3, tw = t => [x0 + C * lean * t * t, y0 - C * 0.62 * t];
    for (const [g, st] of [[c, rgb(0.24, 0.5, 0.6)], [m, '#fff']]) { g.strokeStyle = st; g.lineWidth = C * 0.012; g.beginPath(); g.moveTo(...tw(0)); g.quadraticCurveTo(...tw(0.6), ...tw(1)); g.stroke(); }
    const n = LOW ? 8 : 12 + (i % 3); for (let k = 0; k < n; k++) { const t = 0.16 + 0.84 * (k + 0.5) / n, p = tw(t), sd = k % 2 ? 1 : -1, a = (k === n - 1 ? (R() - 0.5) : sd * (0.75 + 0.75 * R())), pl = C * (0.05 + 0.17 * R()), q = [p[0] + Math.sin(a) * pl, p[1] - Math.cos(a) * pl]; for (const [g, st] of [[c, rgb(0.42, 0.5, 0.8)], [m, '#fff']]) { g.strokeStyle = st; g.lineWidth = C * 0.006; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
      const G = maple(R); draw(c, m, R, G, { x: q[0], y: q[1], a: a + (R() - 0.5) * 0.7, s: C * ((LOW ? 0.21 : 0.155) + 0.07 * R()), sq: 0.5 + 0.5 * R(), lit: 0.36 + 0.42 * R(), brown: 0.05 + 0.4 * R() * R(), stem: 0, holes: R() < 0.2 ? 2 : 0 }); }
    for (const g of [c, m]) g.restore(); } return ST = finish(c, m, S); }
export { leaves, sprays, rng };
