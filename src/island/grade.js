// The tape: the island seen faintly as if remembered on a home videotape. Not a costume: no timecode, no lines, no rolling, nothing a player could point at and name.
// Here is only how strong it is and where: 0 on the mainland and for the first two thirds of the crossing, rising over the last third by the distance to the island's shore, 1 on it and
// in its rooms, 0.4 down in the cave. What it does to the picture is one stage in the post pass that the game already makes (src/game/postfx.js), skipped altogether where k is 0.
// With it the island's fog takes a little warmth by day, the sodium orange of the town's lamps from below at dusk and at night, and a faint green over the forest.
import { ISLE } from '../world/land.js';
import { skyU } from '../world/sky.js';
import { scene as world, camera, renderer } from '../world/gfx.js';
import { pu, hook, render, compM, tapeM } from '../game/postfx.js';
import { SET } from '../game/settings.js';
import { G, P } from '../game/state.js';
import { CAVE } from './cave.js';
import { FOREST } from './layout.js';
import { sstep, clamp } from '../core/util.js';

// R0: a little beyond the furthest the island's shore stands from its middle (249 to 268 m), so the walker is at 1 on any shore. RAMP: the last third of the crossing and a little more,
// so that the strength, eased, never changes by more than 0.04 in 5 m (a smoothstep alone would be too steep in its middle: a third of it is mixed with a straight line)
const R0 = 275, RAMP = 150, CAVEK = 0.4;
const grade = { k: 0, force: null, dforce: null, at: 0, cave: 0, plain: false, t0: 0, last: 0, drift: 0, sk: -1, skT: 0, skNext: 70 + Math.random() * 50, fog: { base: null, set: null }, sky: { base: null, set: null } };
// the strength the place has: by the distance to the island's shore, eased
function place(x, z) { const d = Math.hypot(x - ISLE.x, z - ISLE.z) - R0, u = clamp(1 - d / RAMP, 0, 1); return 0.7 * u + 0.3 * u * u * (3 - 2 * u); }
// the drift: a sum of slow unrelated waves, so the picture's place wanders and never repeats; at most a quarter of a pixel (half a pixel, resampled, would take more than a sixth of the finest detail of the light)
const wander = t => 0.25 * (0.5 * Math.sin(t * 0.21 + 1.3) + 0.3 * Math.sin(t * 0.537 + 0.4) + 0.2 * Math.sin(t * 1.13 + 2.9)) * (0.7 + 0.3 * Math.sin(t * 0.077));
// the weights of a three-lobed windowed sinc for the six pixels round a place a fraction f to the right of one, as the post pass reads them (the drift is the same for every pixel)
const sinc = ox => { const f = ox - Math.floor(ox), w = pu.gw.value; pu.gio.value = Math.floor(ox); pu.gf.value = f; let t = 0; for (let i = -2; i <= 3; i++) { const x = (i - f) * Math.PI; w[i + 2] = Math.abs(x) < 1e-4 ? 1 : 3 * Math.sin(x) * Math.sin(x / 3) / (x * x); t += w[i + 2]; } for (let i = 0; i < 6; i++) w[i] /= t; };
// the island's fog: what the weather set this frame is kept, and the tint laid over it. If the same frame is drawn twice the tint is not laid twice
const tint = (c, keep, f) => { if (!keep.base) { keep.base = c.clone(); keep.set = c.clone(); } if (!c.equals(keep.set)) keep.base.copy(c); c.copy(keep.base); f(c); keep.set.copy(c); };
// the tint taken off again when the tape goes to 0 within a frame it was laid in (a test's picture; never in play, where the weather sets the fog afresh each frame)
const untint = (c, keep) => { if (c && keep.set && c.equals(keep.set)) { c.copy(keep.base); keep.set.setRGB(-1, -1, -1); } };
function light(k) { if (k <= 0) return; const el = Math.sin((G.tod - 0.25) * Math.PI * 2), day = sstep(-0.12, 0.2, el), dn = Math.max(sstep(0.34, 0, Math.abs(el)) * 0.8, 1 - day), fr = 1 - sstep(FOREST.r - 15, FOREST.r + 25, Math.hypot(P.x - FOREST.at[0], P.z - FOREST.at[1])), town = 1 - fr, under = CAVE.in ? 0 : 1;
  const f = c => { const l = (c.r + c.g + c.b) / 3; c.r *= 1 + k * under * (0.018 * day + 0.21 * dn * town); c.g *= 1 + k * under * (0.01 * day + 0.06 * dn * town + 0.05 * fr); c.b *= 1 - k * under * (0.015 * day + 0.15 * dn * town + 0.03 * fr);
    c.r += k * under * dn * town * (0.003 + l * 0.025); c.g += k * under * (dn * town * 0.0014 + fr * dn * 0.002); c.b += k * under * dn * town * 0.0002; };
  if (world.fog) tint(world.fog.color, grade.fog, f); tint(skyU.fogC.value, grade.sky, f); }
function pre() { const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (grade.last || now))); grade.last = now; grade.plain = !!SET.plain;
  // where the walker is (the boat's place while afloat), in the cave less; photo mode and film move the eye but not the walker, so the tape stays as it is in play
  grade.at = grade.plain ? 0 : place(P.x, P.z); grade.cave += ((CAVE.in ? 1 : 0) - grade.cave) * Math.min(1, dt * 0.8); grade.k = grade.force !== null ? grade.force : grade.at * (1 - (1 - CAVEK) * grade.cave); if (grade.k < 0.002) grade.k = 0;
  pu.gk.value = grade.k; if (!grade.k) { untint(world.fog && world.fog.color, grade.fog); untint(skyU.fogC.value, grade.sky); return; }
  // once in a minute or two one faint skewed band passes down the picture over two seconds
  grade.skNext -= dt; if (grade.skNext < 0 && grade.skT <= 0) { grade.skT = 2; grade.skNext = 60 + Math.random() * 60; } if (grade.skT > 0) { grade.skT -= dt; grade.sk = 1 - (2 - grade.skT) / 2 * 1.15; } else grade.sk = -1;
  grade.drift = grade.dforce !== null ? grade.dforce : wander(pu.time.value); pu.gdx.value = grade.drift; sinc(grade.drift * grade.k); pu.gsk.value = grade.sk; light(grade.k); }
hook.pre = pre;

// ---------- for the tests (tools/play59g.mjs): one picture of this very moment read back, drawn with the pass as it is now or another
// shot({ k, bare, mat, grain, t }): drawn now, at once, so nothing in the world moves between two of them; gives the pixels (RGBA, bottom row first), the size and the passes drawn
function shot(o = {}) { const gl = renderer.getContext(), f0 = grade.force, t0 = pu.time.value; if (o.k !== undefined) grade.force = o.k; if (o.t !== undefined) pu.time.value = o.t; pu.gGr.value = o.grain === undefined ? 1 : o.grain; hook.comp = o.mat || (o.bare ? compM : null); hook.n = 0;
  try { render(world, camera, null); if (o.noread) return { passes: hook.n }; const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return { px, w, h, passes: hook.n }; }
  finally { grade.force = f0; pu.time.value = t0; pu.gGr.value = 1; hook.comp = null; } }
Object.assign(grade, { place, shot, R0, RAMP, compM, tapeM, hook });
export { grade, place };
