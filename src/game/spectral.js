// M13: takes worked on at the fire. A take can be drawn out, moved in pitch, blurred, one moment of it held, turned half way into the next take,
// or given the next take's shape; each comes back as a new take. And a take can be set going as a swell: grains of it that begin as a few,
// gather, thicken into one mass, wear thin and go out, as weather does.
import { A, post } from '../core/audio.js';
import { G } from './state.js';
import { R as REC, newFile } from './recorder.js';

const OPS = [['twice as long', 'stretch', 2, ' slow'], ['four times as long', 'stretch', 4, ' slower'], ['an octave down', 'shift', -12, ' low'], ['a fifth up', 'shift', 7, ' high'], ['blurred', 'blur', 0.93, ' blurred'], ['one moment, held', 'freeze', 0.5, ' held'], ['half way to the next take', 'morph', 0.5, ' turning'], ['in the next take\'s shape', 'cast', 1, ' recast']];
const SP = { jobs: 0, swells: [], made: [] };
function work(f, i, pos) { const o = OPS[i], takes = REC.files.filter(q => q.len), nx = takes[(takes.indexOf(f) + 1) % takes.length]; if ((o[1] === 'morph' || o[1] === 'cast') && (!nx || nx === f)) return null; const nf = newFile((f.name + o[3]).slice(0, 24), f.ch); post({ type: 'spec', src: f.id, dst: nf.id, op: o[1], amt: o[1] === 'freeze' ? (pos === undefined ? 0.5 : pos) : o[2], with: nx ? nx.id : undefined, len: 12 }); SP.jobs++; SP.made.push(nf.id); return nf; }
// how far the one being worked on has got, 0..1, or null
const progress = () => (A.viz && A.viz.spec ? A.viz.spec : null);
// a swell of a take: forty seconds from the first grain to the last
function swell(i, cloud) { if (SP.swells.some(s => s.i === i)) { SP.swells = SP.swells.filter(s => s.i !== i); cloud.on = 0; post({ type: 'cloud', i: i % 4, c: cloud }); return false; } SP.swells.push({ i, cloud, t: 0, T: 40, base: Object.assign({}, cloud) }); return true; }
let st = 0; function updateSpectral(dt) { if (!G.started || !SP.swells.length) return; st -= dt; for (const s of SP.swells) s.t += dt; if (st > 0) return; st = 0.2; for (const s of SP.swells.slice()) { const u = s.t / s.T, c = s.cloud; if (u >= 1) { c.on = 0; Object.assign(c, s.base, { on: 0 }); post({ type: 'cloud', i: s.i % 4, c }); SP.swells = SP.swells.filter(q => q !== s); continue; }
    // a few, many, one mass, thinning, gone
    const rise = Math.min(1, u / 0.45), fall = Math.max(0, (u - 0.6) / 0.4), body = Math.sin(Math.PI * Math.min(1, u / 0.85)); c.on = 1; c.dens = 1 + 110 * Math.pow(rise, 2.2) * (1 - fall) * (1 - fall); c.dur = 0.02 + 0.33 * body * body; c.spread = 0.05 + 0.85 * rise; c.pscat = 0.02 + 0.5 * fall + 0.1 * rise; c.g = 0.25 + 0.75 * body; c.pos = 0.2 + 0.6 * u; post({ type: 'cloud', i: s.i % 4, c }); } }
export { OPS, SP as SPECTRAL, work, progress, swell, updateSpectral };
