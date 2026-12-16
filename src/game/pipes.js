// Pipes with a voice. The organ in the church, a pipe at a time: struck it knocks and speaks for a moment, blown (hold B) it speaks as long as there is breath,
// and from the keys (the backquote key) the whole instrument plays, as many notes at once as are held. The long heating pipe on the greenhouse floor does the same
// in its own way: struck, it rings low and long and sheds rust. The sounds are the engine's pipes (`pipeMsg`, `runPipes`); this says which, where and for how long.
import { clamp } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { objs } from '../world/things.js';
import { G } from './state.js';
import { touch } from './hands.js';

const PP = { n: 0, log: [], blow: null }, C4 = 261.626, pos = o => [o.pos.x, o.pos.y, o.pos.z], here = o => objs.indexOf(o) >= 0;
const say1 = (o, key, hz, x) => { PP.n++; PP.log.push([o.pipe.kind, +hz.toFixed(2), key]); if (PP.log.length > 24) PP.log.shift(); post(Object.assign({ type: 'pipe', key, kind: o.pipe.kind, hz, p: pos(o) }, x)); touch(key, o); };
// a blow with the hand or a stick: the metal is heard by itself (its own modes), and the pipe answers it
G.pipeHit = (o, vel) => { const org = o.pipe.kind === 'organ'; say1(o, o.id + 'v', o.pipe.hz, { vel: clamp(vel * (org ? 0.75 : 1), 0.1, 1), dur: org ? 0.55 + 0.5 * vel : 0, lv: org ? 0.75 : 1 }); };
// breath, for as long as it is held
G.pipeBlow = o => { if (PP.blow && PP.blow !== o) { post({ type: 'pipe', op: 'off', key: PP.blow.id + 'w' }); PP.blow = null; } if (o && !PP.blow) { PP.blow = o; A.hark(o.name); say1(o, o.id + 'w', o.pipe.hz, { vel: 0.6, sus: 1 }); } if (o) touch(o.id + 'w', o); };
// the bellows' wind in a pipe whose key has stuck: k is how much there is; it sags as it goes
G.pipeWind = (o, k) => { const key = o.id + 'b'; if (k <= 0 || !here(o)) { if (o.pipe.wind) { o.pipe.wind = 0; post({ type: 'pipe', op: 'off', key }); } return; } const hz = o.pipe.hz * (0.94 + 0.06 * clamp(k * 1.4, 0, 1)), lv = 0.3 + 0.7 * k; if (!o.pipe.wind) { o.pipe.wind = 1; say1(o, key, hz, { vel: 0.6, lv }); } else post({ type: 'pipe', op: 'set', key, hz, lv }); touch(key, o); };
// from the keys: true notes, the keyboard's middle C an octave (the organ) or two (the heating pipe) down; the organ's sound comes from along its rank
G.pipeNote = (o, semi, vel) => { const hz = C4 * Math.pow(2, (semi + 12 * o.pipe.oct) / 12); A.hark(o.name); say1(o, 'kp' + semi, hz, { vel }); return hz; };
G.pipeOff = semi => post(semi === undefined ? { type: 'pipe', op: 'off', pre: 'kp' } : { type: 'pipe', op: 'off', key: 'kp' + semi });
export { PP as PIPEPLAY };
// the heating pipe is thirteen metres of one thing: wherever the look meets it is where it is struck, and where it sounds from
const LONG = objs.find(o => o.pipe && o.pipe.kind === 'heat'), LZ = LONG ? LONG.pos.z : 0;
export function pipeLook(eye, look) { if (!LONG || Math.abs(eye.x - LONG.pos.x) > 5 || Math.abs(eye.z - LZ) > 10) return; const t = look.y < -0.05 ? Math.min(4, (LONG.pos.y - eye.y) / look.y) : 1.5; LONG.pos.z = clamp(eye.z + look.z * t, LZ - 6.3, LZ + 6.3); }
