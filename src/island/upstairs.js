// The one upstairs. In the tall house across from the bend (lot 12) a lamp is left on behind one window, and now and then after dark somebody comes to it, stands a few seconds against the light with its head
// turning to whoever is in the street, and goes from it again. There is nothing to hear, and nobody answers the door. It is drawn in the glass itself (facade.js, PANE), at its own depth in the room behind the curtain.
//   upstairs(lots): which window   upstairsFrame(dt)   UPSTAIRS: { on, wait, ... } (tests set wait = 0)
import { WHO, WHOP } from './facade.js';
import { G, P } from '../game/state.js';

const S = { at: null, on: 0, wait: 25, t: 0, stay: 0, side: 1, x: 0.75, turn: 0, seen: 0 }, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = k => k * k * (3 - 2 * k);
function upstairs(lots) { const l = lots.find(q => q.n === 12 && q.kind === 'house_shut_c'); if (!l) return; const c = Math.cos(l.face), s = Math.sin(l.face), x = 3, z = -4.07; S.at = [l.at[0] + x * c + z * s, l.y + 4.55, l.at[1] - x * s + z * c]; S.nrm = [-s, -c]; WHO.value.set(S.at[0], S.at[1], S.at[2], 0); }
const dark = () => G.tod > 0.76 || G.tod < 0.215;
function upstairsFrame(dt) { if (!S.at) return; const dx = P.x - S.at[0], dz = P.z - S.at[2], d = Math.hypot(dx, dz);
  if (!S.on) { if (!dark() || d > 80) return; S.wait -= dt; if (S.wait > 0) return; S.on = 1; S.t = 0; S.stay = 5 + 9 * Math.random(); S.side = Math.random() < 0.5 ? -1 : 1; S.seen++; }
  S.t += dt; const IN = 2.6, OUT = 1.9; if (S.t < IN + S.stay && (!dark() || d < 6.5)) S.t = IN + S.stay;
  const go = S.t < IN ? ease(clamp(S.t / IN, 0, 1)) : 1 - ease(clamp((S.t - IN - S.stay) / OUT, 0, 1)); S.x = S.side * 0.95 * (1 - go) + 0.012 * Math.sin(S.t * 0.7) + 0.02 * Math.sin(S.t * 5.2) * go * (1 - go) * 4;
  const along = dx * S.nrm[1] - dz * S.nrm[0]; S.turn += (clamp(along / Math.max(2, d), -1, 1) - S.turn) * Math.min(1, dt * 0.8); WHO.value.w = 1; WHOP.value.set(S.x, 0.018 * Math.abs(Math.sin(S.t * 2.6)) * (go < 1 ? 1 : 0), S.turn, 0);
  if (S.t > IN + S.stay + OUT) { S.on = 0; WHO.value.w = 0; S.wait = 35 + 100 * Math.random(); S.turn = 0; } }
export { upstairs, upstairsFrame, S as UPSTAIRS };
