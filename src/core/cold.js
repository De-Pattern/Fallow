// The page's side of the cold engine (src/cold.js): the world under the north water, and what hisses and hums anywhere.
//   coldOn(kind, id, o)   starts a voice or changes the one of that id. o: pos [x, y, z], g level, rf and pw how far it carries, p what it is, in the kind's own words
//   coldSet(id, o)   coldHit(id, p) one event inside it   coldOff(id, t) lets it go over t seconds   coldKill(id)   coldAt(t, op, o) any of these on the engine's clock
import { post, ask } from './audio.js';
const say = (op, o) => post(Object.assign({ type: 'cold', op }, o));
const coldOn = (kind, id, o) => say('on', Object.assign({}, o, { kind, id })), coldSet = (id, o) => say('set', Object.assign({}, o, { id })), coldHit = (id, p) => say('hit', { id, p }), coldOff = (id, t) => say('off', { id, t }), coldKill = id => say('kill', id === undefined ? {} : { id });
const coldAt = (t, op, o) => post({ type: 'at', t, m: Object.assign({ type: 'cold', op }, o) }), coldAsk = () => ask({ type: 'cold', op: 'ask' });
export { coldOn, coldSet, coldHit, coldOff, coldKill, coldAt, coldAsk };
