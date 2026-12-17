// M41. How things are made at the table: G while sitting at it opens a list of things that can be built, and the one chosen is shown a step at a time,
// each step ticked off by what is really on the stone. Nothing is done for you, and nothing waits for it.
import { G, bag } from './state.js';
import { T } from './table.js';

const kind = k => T.parts.filter(q => q.part.kind === k), onStick = () => kind('string').filter(q => q.on), CORDS = /^(sinew|tendon|gut|hair|wire|cable)$/;
const stick = min => T.parts.find(q => q.part.kind === 'bar' && !q.part.lump && q.part.L >= min), tube = () => kind('tube')[0], have = f => bag.some(f) || T.parts.some(q => f(q.item));
const cord = p => p.role === 'string' || CORDS.test(p.mat);
// [what to do, is it done]
const HOW = {
  'a string': ['A stick with strings. Short and tight is high, long and slack is low.', [
    ['Carry a cord: sinew or tendon from the carcass, gut, tail hair, or wire', () => have(cord)],
    ['Drag a stick or a bar onto the stone, 16 cm or longer', () => !!stick(0.16)],
    ['Drop the cord on it', () => onStick().length > 0],
    ['Drag the peg at its end until you like the note. Past 100 % it snaps', () => onStick().some(q => q.part.T > 0.15)],
    ['Slide a small stone or short bar under it: a bridge, and two notes', () => onStick().some(q => q.part.bridge > 0)],
    ['Enter takes it up. In the world, click where you look; 3 and hold right to bow', () => false]]],
  'a pipe': ['A tube with the breath across it. The longer it is, the lower it sounds.', [
    ['Carry a tube: a reed from the pond, a hollow bone, a pipe, a horn', () => have(p => p.role === 'tube')],
    ['Drag it onto the stone', () => !!tube()],
    ['Hold B over it to blow. The wheel is breath: past 85 % it jumps up', () => !!(T.blow && T.blow.part.kind === 'tube') || (T.blew = T.blew || 0) > 0],
    ['Drop a steel rod on it and circle the pointer: a hole. Click when it is right', () => kind('tube').some(q => q.part.holes && q.part.holes.length)],
    ['While you blow, 1 to 6 hold the holes shut. K stops the far end', () => false],
    ['Enter takes it up. In the world, hold B', () => false]]],
  'a reed pipe': ['The same tube with something at its mouth. A reed buzzes, about an octave lower; lips in a cup climb the notes of the pipe.', [
    ['Take a cane reed or the cup mouthpiece from the long bench by the camp', () => have(p => !!p.mouth) || T.parts.some(q => q.part.mouth)],
    ['Drag a tube onto the stone', () => !!tube()],
    ['Drop the reed or the cup on the tube', () => T.parts.some(q => q.part.mouth)],
    ['Hold B. With the cup, the wheel chooses the note', () => !!(T.blow && T.blow.part.mouth)],
    ['Delete over the pipe takes it off again. Enter takes the pipe up', () => false]]],
  'a bow': ['One cord on one stick, and nothing else: that is a bow, not an instrument.', [
    ['Drag a wooden or bone stick onto the stone, 25 cm or longer', () => !!T.parts.find(q => q.part.kind === 'bar' && /^(wood|bone)$/.test(q.part.mat) && q.part.L >= 0.25)],
    ['Drop a cord on it. Tail hair from the cattle bones grips best', () => onStick().length > 0],
    ['Drag the peg past 25 %', () => onStick().some(q => q.part.T > 0.25)],
    ['Enter takes it up', () => G.hasBow],
    ['Rosin: put resin from the pine stump on the stone and press Enter', () => !!G.rosin],
    ['Then 3, look at a thing that rings, hold right: across is the stroke, down is harder, the wheel is where', () => false]]],
  'a drum': ['A skin over something hollow.', [
    ['Carry a hide, and a jug, a skull or a dried gourd', () => have(p => p.role === 'membrane') && have(p => p.role === 'vessel' || p.role === 'body')],
    ['Drag the hollow thing onto the stone', () => kind('vessel').length > 0],
    ['Drop the hide on it', () => kind('skin').some(q => q.rim)],
    ['Drag each of the six pegs outward to tighten it there', () => kind('skin').some(q => q.part.pegs && q.part.pegs.some(p => p > 0.3))],
    ['Enter takes it up', () => false]]],
  'things joined': ['Two parts tied together pull on each other, so a string on a hollow body is louder and darker.', [
    ['Lay two parts so that they cross or touch', () => T.parts.filter(q => q.part.kind !== 'string').length > 1],
    ['Drop a cord where both are under it', () => T.joints.some(j => j.kind === 'lash') || !!(T.mode && T.mode.kind === 'lash')],
    ['Circle the pointer to wind it: few turns rattle, many are tight. Click when done', () => T.joints.some(j => j.kind === 'lash' && j.turns > 3)],
    ['Click either part to hear the other answer. Enter takes it all up', () => false]]] };
const H = { on: 0, what: 'a string', el: null, last: '', t: 0 };
function draw() {
  if (!H.el) { H.el = document.createElement('div'); H.el.id = 'howto'; document.body.append(H.el); for (const ev of ['mousedown', 'mouseup', 'click', 'pointerdown']) H.el.addEventListener(ev, e => { if (ev !== 'mouseup') e.stopPropagation(); if (ev === 'mousedown') { const b = e.target.closest('button'); if (b) { if (b.dataset.k) H.what = b.dataset.k; else H.on = 0; H.last = ''; draw(); } } }); }
  const show = H.on && G.panel === 'table'; H.el.style.display = show ? 'block' : 'none'; if (!show) { H.last = ''; return; }
  const [say, steps] = HOW[H.what], done = steps.map(s => { try { return !!s[1](); } catch (e) { return false; } }), next = done.indexOf(false); let h = '<div class="hw">'; for (const k in HOW) h += '<button data-k="' + k + '"' + (k === H.what ? ' class="on"' : '') + '>' + k + '</button>'; h += '<button>close  G</button></div><p>' + say + '</p>';
  steps.forEach((s, i) => { h += '<div class="st' + (done[i] ? ' ok' : i === next ? ' nx' : '') + '"><i>' + (done[i] ? '×' : i + 1) + '</i>' + s[0] + '</div>'; }); if (h !== H.last) { H.last = h; H.el.innerHTML = h; }
}
G.howKey = e => { if (e.code !== 'KeyG') return false; H.on = H.on ? 0 : 1; draw(); return true; };
function updateHow(dt) { H.t -= dt; if (H.t > 0) return; H.t = 0.15; if (T.blow && T.blow.part.kind === 'tube') T.blew = 1; if (H.on || (H.el && H.el.style.display !== 'none')) draw(); }
export { H as HOWTO, HOW, updateHow };
