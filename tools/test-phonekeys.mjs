// Every key a close-up view answers to has a button on a phone (src/game/touch.js, PANELS). Read from the sources, so a key added later without one fails here. node tools/test-phonekeys.mjs
import fs from 'node:fs';
const src = f => fs.readFileSync(new URL('../src/game/' + f, import.meta.url), 'utf8'); let bad = 0;
const T = src('touch.js'), at = T.indexOf('const PANELS = {'), PANELS = new Function('return ' + T.slice(at + 15, T.indexOf('};', at) + 1))();
const W = src('watch.js');
// a function's own text, from its name to the brace that closes it (braces inside strings are few here and come in pairs)
const body = (s, head) => { const i = s.indexOf(head); if (i < 0) throw new Error('not found: ' + head); let k = s.indexOf('{', i + head.length - 1), d = 0; const a = k; for (; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) break; } return s.slice(a, k + 1); };
const NAME = { Space: 'Space', Enter: 'Enter', Escape: 'Esc', ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', Backspace: 'Backspace', Delete: 'Del', Minus: '-', Equal: '=', BracketLeft: '(', BracketRight: ')', Backquote: '`', Tab: 'Tab', Semicolon: ';', Comma: ',', Period: '.', Slash: '/' }, nm = c => NAME[c] || c.replace(/^Key|^Digit/, '');
// a key that does what another button does, or that a finger does by touching the thing itself
const SAME = { box: { }, radio: { R: 'Enter' }, deck: { E: 'Esc' }, rec: { T: 'Esc', Tab: 'N', '(': '-', ')': '=' }, tree: { R: 'Enter' }, composer: { Backspace: 'Del', Tab: 'Enter' }, table: { E: 'Esc', Left: 'Right goes round', Backspace: 'Del' } };
const from = { box: [src('box.js'), 'function keydown(e) {'], radio: [src('radio.js'), 'function radioKey(e) {'], deck: [src('deck.js'), 'function deckKey(e) {'], rec: [src('recorder.js'), 'function recKey(e) {'], tree: [src('forest.js'), 'HOOKS.tree = e =>'], composer: [src('composer.js'), 'function key(e) {'], table: [src('table.js'), 'function tableKey(e) {'] };
for (const p in from) { const [s, head] = from[p]; let b; try { b = head.endsWith('=>') ? s.slice(s.indexOf(head), s.indexOf('\n', s.indexOf(head))) : body(s, head); } catch (e) { console.log('FAIL ' + p + ': ' + e.message); bad++; continue; }
  const codes = new Set([...b.matchAll(/'(Key[A-Z]|Digit\d|Arrow(?:Left|Right|Up|Down)|Space|Enter|Escape|Backspace|Delete|Minus|Equal|Bracket(?:Left|Right)|Backquote|Tab|Semicolon|Comma|Period|Slash)'/g)].map(m => nm(m[1]))); if (p === 'box') for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I']) codes.add(k);
  let text = (PANELS[p] || []).join('\n'); if (p === 'table') text = [...body(s, 'function tableActs() {').matchAll(/add\('([^']+)'/g)].map(m => '[' + m[1] + ']').join(' ') + ' [1] [6]'; const have = new Set([...text.matchAll(/\[([^\]]+)\]/g)].flatMap(m => m[1].split(/ or |\s+/)).map(k => k.replace(/^(Ctrl|Shift)\+/, '')));
  const miss = [...codes].filter(k => !have.has(k) && !SAME[p][k]); console.log((miss.length ? 'FAIL ' : 'ok   ') + p + ': ' + codes.size + ' keys' + (miss.length ? ', no button for ' + miss.join(' ') : ', each with a button')); if (miss.length) bad++; }
console.log((/contains\('touch'\)/.test(W) ? 'ok   ' : 'FAIL ') + 'watch: its own row of buttons'); if (!/contains\('touch'\)/.test(W)) bad++;
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
