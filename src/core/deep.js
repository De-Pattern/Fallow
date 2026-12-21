// The page's side of the deep engine (src/deep.js): what other parts of the game call, so that none of them writes a message of its own.
//   deepOn(kind, id, o)   starts a voice, or strikes again the one of that id. kind: fm, strike, phys, resin, tine, table, drum
//                         o: pos [x, y, z], hz or note, vel 0..1, g level, p the knobs by name (docs/island/DEEP-DESIGN.md), rf and pw how far it carries, dur seconds,
//                         bend [semitones, seconds], slide seconds (go to the new note without striking again), into and d (feed a thing's own bank), dry, from (be driven by a thing's blow), tab (which block)
//   deepSet(id, o)        moves a sounding voice: hz, g, pos, p, dry.   deepOff(id) lets it go.   deepKill(id) stops it, or everything if no id is given
//   deepAt(t, op, o)      any of these at an exact time on the engine's clock (seconds)
//   tableSend(id, o)      a block to be pressed: data (28 by 16, across then up, 0 to 1), tools { carve: [u, v], ... }, heal in seconds (0: a mark stays)
//   tablePatch(id, r, data)   part of its marks: r { x, y, w, h }.   tablePress(id, x, y, tool, amt)   press it at a place; the engine and dentPress do the same sum
import { post, ask } from './audio.js'; import { Q } from './quality.js';
const GX = 28, GY = 16, TOOLS = ['carve', 'pull', 'pinch', 'smear', 'twist'];
const say = (op, o) => post(Object.assign({ type: 'deep', op }, o));
const deepOn = (kind, id, o) => say('on', Object.assign({}, o, { kind, id })), deepSet = (id, o) => say('set', Object.assign({}, o, { id })), deepOff = id => say('off', { id }), deepKill = id => say('kill', id === undefined ? {} : { id });
const deepAt = (t, op, o) => post({ type: 'at', t, m: Object.assign({ type: 'deep', op }, o) });
const tableSend = (id, o) => say('table', Object.assign({}, o, { id })), tableDrop = id => say('table', { id, del: 1 }), tablePatch = (id, r, data) => say('tpatch', { id, x: r.x, y: r.y, w: r.w, h: r.h, data }), tablePress = (id, x, y, tool, amt) => say('press', { id, x, y, tool, amt });
const deepBudget = n => say('budget', { n }), deepAsk = id => ask({ type: 'deep', op: 'ask', id });
// the same marks on the page's own copy, for drawing: exactly the engine's sums, and its healing
function dentPress(d, x, y, tool, amt) { const k = typeof tool === 'string' ? TOOLS.indexOf(tool) : tool, ci = x * (GX - 1), cj = y * (GY - 1), rad = k === 1 ? 3.2 : k === 3 ? 4 : 2; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const d2 = ((i - ci) * (i - ci) + (j - cj) * (j - cj) * 2.2) / (rad * rad); if (d2 < 4) d[j * GX + i] = Math.min(1, d[j * GX + i] + 0.22 * (amt === undefined ? 1 : amt) * Math.exp(-d2)); } return d; }
function dentHeal(d, dt, heal) { if (!(heal > 0)) return false; const k = Math.exp(-dt / heal); let any = false; for (let i = 0; i < d.length; i++) { if (d[i] > 0.004) { d[i] *= k; any = true; } else d[i] = 0; } return any; }
// where a place on the block puts the tool between its four ends
function dentPlace(x, y) { let u = x * 2 - 1, v = y * 2 - 1; const l = Math.hypot(u, v); if (l > 1) { u /= l; v /= l; } if (l < 0.05) u = v = 0; return [u, v]; }
// on low there is half as much of it at once. Said a moment later and not now: audio.js, which carries it, brings this file in and is not yet ready itself
if (typeof window !== 'undefined') { setTimeout(() => deepBudget(Q.name === 'low' ? 85 : 170), 0); const hook = () => { if (window.fallow) window.fallow.deep = { on: deepOn, set: deepSet, off: deepOff, kill: deepKill, at: deepAt, table: tableSend, patch: tablePatch, press: tablePress, drop: tableDrop, budget: deepBudget, ask: deepAsk, dentPress, dentHeal, dentPlace }; else setTimeout(hook, 250); }; setTimeout(hook, 0); }
export { deepOn, deepSet, deepOff, deepKill, deepAt, tableSend, tableDrop, tablePatch, tablePress, deepBudget, deepAsk, dentPress, dentHeal, dentPlace, GX, GY, TOOLS };
