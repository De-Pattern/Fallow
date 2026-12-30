// What a thing is, for the engine of touch (src/matter.js): its recipe, given to it once when it is made and sent with every touch of it. A thing without one keeps the old voice.
import '../matter.js';
import OWN from '../game/recipes.json';

const Matter = globalThis.FallowMatter; if (Matter) Matter.own = OWN;
// what has to be in tune, or is played by something else, stays as it was: instruments, whatever has its own tones, webs, pipes, trees with knobs, water
const KEPT = /wire of the harp|piano|organ|mandolin|lyre|keyboard/i;
const kept = o => !!(!o.d || o.inst || o.tree || o.web || o.pipe || o.knob || o.jack || o.water || o.rig || o.d.modes || o.d.plain || o.d.hz || o.d.bus || o.d.matter === 0 || KEPT.test(o.name || ''));
// what grows is no wood or rubber: it has a sound engine of its own (src/fungi.js), told which kind it is
const FUN = [[/bracket fungus/, 'shelf'], [/cup fungus/, 'cup'], [/thin fungi/, 'thin'], [/puffball/, 'puff'], [/what grows from the wall/, 'wall'], [/tendril of the growth/, 'wall'], [/the growth$/, 'great']];
function recipeFor(o) { if (o.d && !o.d.fun) for (const [re, k] of FUN) if (re.test(o.name || '')) { o.d.fun = k; break; } if (!Matter || kept(o) || !(o.d.mat in Matter.M)) return; const more = {}; if (o.d.ring !== undefined) more.ring = o.d.ring; o.d.m = Matter.recipe(o.name, o.d.mat, o.d.size, o.d.sid, more); }

export { Matter, recipeFor, kept };
