// Brings the sound of the veins in the wall into the game: node tools/veins.mjs [where the voices' folder is]
// Its voices are made in Marrow, elsewhere, and are finished code there. This joins them into src/veinvoices.js (after cold.js, before engine.js) and the rules they are played by into src/island/veinscore.js.
import fs from 'node:fs'; import path from 'node:path';
const from = process.argv[2] || process.env.VOICES, rd = f => fs.readFileSync(path.join(from, f), 'utf8').replace(/\r/g, ''), bare = s => s.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
const HEAD = '// Written by tools/veins.mjs: do not change it here.';
fs.writeFileSync('src/veinvoices.js', HEAD + ' The voices of the veins in the wall (src/island/veins.js): kinds `veins` and `veinsair` of the third engine. No imports, nothing sampled.\n' + ['spill/spill-voices.js', 'spill/spillkind.js', 'veins/veins-voices.js', 'veins/veinkind.js'].map(f => bare(rd(f))).join('\n;\n'));
const score = bare(rd('spill/spillscore.js')), veins = bare(rd('veins/veins.js')).replace(/^import .*$/m, '');
fs.writeFileSync('src/island/veinscore.js', HEAD + ' What happens when somebody tears the wall and plays what is behind it: tearing, reaching, pulling, wear, snapping, what comes back. Seeded, no clock of its own; what is seen and what is heard are both made from it.\n' + score.replace(/^export /gm, '') + '\n' + veins);
for (const f of ['src/veinvoices.js', 'src/island/veinscore.js']) { const s = fs.readFileSync(f, 'utf8'); console.log(f, s.length, /owner|C:[\\/]/i.test(s) ? 'HOLDS A NAME: look' : 'clean'); }
