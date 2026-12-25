// What the walker did, as it looked to them: small pictures of the screen, hands and all, taken a few times a second and kept on one sheet for the last ten seconds. When those ten seconds had more
// played in them than the stretch kept before (which counts for less the older it is), the sheet is kept and the old one is used for going on. One stretch from the world above the ice and
// one from under it: they are what is on the last two tapes. Nothing leaves the game; what is kept goes into the saved game as one small picture.
import { G, P } from '../game/state.js';
import { Q } from '../core/quality.js';
import { camera } from '../world/gfx.js';
const LOW = Q.name === 'low', CW = LOW ? 160 : 256, CH = LOW ? 120 : 192, COLS = 8, FPS = LOW ? 5 : 8, N = FPS * 10, ROWS = Math.ceil(N / COLS), SW = CW * COLS, SHH = CH * ROWS;
const FT = { ring: null, kept: { out: null, pale: null }, t: 0, next: 0, peak: 0, peakT: 0, played: 0, shots: 0, swaps: 0, n: N, fps: FPS, busy: null };
const sheet = () => { const c = document.createElement('canvas'); c.width = SW; c.height = SHH; return { c, x: c.getContext('2d', { alpha: false }), f: new Array(N).fill(null), i: 0, score: 0, at: 0, small: null, ver: 0 }; };
const EV = [];
const mark = w => { EV.push([FT.t, w]); if (EV.length > 300) EV.shift(); };
const worth = k => k ? k.score * Math.pow(0.5, (FT.t - k.at) / 240) : 0;
// after a picture has been drawn: cv, the canvas it is on; dt; skip, when there is nothing worth keeping in front of the walker (the television itself)
function after(cv, dt, skip) { if (!G.started) return; FT.t += dt; if (G.playedAt !== FT.played) { if (FT.played) mark(0.5); FT.played = G.playedAt; } if (skip || G.panel || G.photo || document.hidden) return; if (FT.t < FT.next) return; FT.next = Math.max(FT.next + 1 / FPS, FT.t); const R = FT.ring || (FT.ring = sheet()), side = P.z < -700 ? 'pale' : 'out';
  const last = R.f[(R.i + N - 1) % N]; if (last && (FT.t - last.t > 1.5 || last.side !== side)) { R.f.fill(null); R.i = 0; FT.peak = 0; }
  const w = cv.width, h = cv.height, wide = w / h > 4 / 3, cw = wide ? h * 4 / 3 : w, ch = wide ? h : w * 3 / 4, i = R.i, e = camera.matrixWorld.elements; R.x.drawImage(cv, (w - cw) / 2, (h - ch) / 2, cw, ch, (i % COLS) * CW, (i / COLS | 0) * CH, CW, CH);
  R.f[i] = { t: FT.t, side, p: [e[12], e[13], e[14]], r: [e[0], e[1], e[2]], u: [e[4], e[5], e[6]], b: [e[8], e[9], e[10]], k: Math.tan(camera.fov * Math.PI / 360) * (ch / h), y: [P.x, P.z] }; R.i = (i + 1) % N; FT.shots++;
  // is this stretch better than the one kept? it is taken when it has been getting no better for two seconds and a half, so that what was played stands in the middle and not at the end
  if (i % 4 || !R.f[R.i]) return; const t0 = FT.t - 10; let s = 0; for (const [t, q] of EV) if (t > t0) s += q; { const a = R.f[R.i], b = R.f[i]; s += Math.min(1.2, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) * 0.2) + Math.min(0.6, Math.abs(a.b[0] - b.b[0]) + Math.abs(a.b[2] - b.b[2])); } if (s > FT.peak + 0.2) { FT.peak = s; FT.peakT = FT.t; return; }
  if (FT.t - FT.peakT < 2.5 || FT.peak <= 0) return; const old = FT.kept[side]; if (FT.busy !== side && FT.peak > worth(old)) { R.score = FT.peak; R.at = FT.t; R.ver++; FT.kept[side] = R; FT.swaps++; FT.ring = old || null; if (old) { old.f.fill(null); old.i = 0; } R.small = null; shrink(R); } FT.peak = 0; }
// the kept stretch as frames in order, oldest first
const frames = k => { const o = []; for (let j = 0; j < N; j++) { const q = (k.i + j) % N; if (k.f[q]) o.push([q, k.f[q]]); } return o; };
// where a sheet's picture stands on it, as x, y, width and height in the picture's own measure (y from the bottom), a hair inside its edges
const cell = q => { const x = q % COLS, y = q / COLS | 0, m = 0.6; return [(x * CW + m) / SW, 1 - ((y + 1) * CH - m) / SHH, (CW - 2 * m) / SW, (CH - 2 * m) / SHH]; };
// where a thing standing in the world is in that picture: across, up, how big a metre is, and whether it is in front
function seen(f, x, y, z) { const d = [x - f.p[0], y - f.p[1], z - f.p[2]], dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], w = -dot(f.b); if (w < 0.5) return null; return [0.5 + dot(f.r) / w / f.k / (4 / 3) * 0.5, 0.5 + dot(f.u) / w / f.k * 0.5, 0.5 / (w * f.k)]; }
// for the saved game: the sheet at half its size
function shrink(k) { const c = document.createElement('canvas'), ver = k.ver; c.width = SW / 2; c.height = SHH / 2; c.getContext('2d').drawImage(k.c, 0, 0, c.width, c.height); c.toBlob(b => { if (!b) return; const r = new FileReader(); r.onload = () => { if (k.ver === ver) k.small = r.result; }; r.readAsDataURL(b); }, 'image/jpeg', 0.62); }
const r3 = a => a.map(v => +v.toFixed(3));
const save = () => { const o = {}; for (const s of ['out', 'pale']) { const k = FT.kept[s]; if (k && k.small) o[s] = { pic: k.small, n: N, i: k.i, score: +worth(k).toFixed(2), ago: FT.t - k.at, f: k.f.map(f => f && [+(f.t - k.at).toFixed(3), r3(f.p), r3(f.r), r3(f.u), r3(f.b), +f.k.toFixed(4)]) }; } return o; };
function load(o) { FT.kept = { out: null, pale: null }; if (!o) return; for (const s of ['out', 'pale']) { const d = o[s]; if (!d || d.n !== N) continue; const im = new Image(); im.onload = () => { if (FT.kept[s]) return; const k = sheet(); k.x.drawImage(im, 0, 0, SW, SHH); k.i = d.i; k.score = d.score; k.at = FT.t; k.small = d.pic; k.f = d.f.map(f => f && { t: k.at + f[0], side: s, p: f[1], r: f[2], u: f[3], b: f[4], k: f[5] }); k.ver++; k.back = 1; FT.kept[s] = k; }; im.src = d.pic; } }
export { FT, after, mark, frames, cell, seen, save, load };
