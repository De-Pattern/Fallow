// The rest of what the bench asks for, on the same heap: these came later than the numbered things of the country, so they are made after them all (see main.js).
import { SITES } from './land.js';
import { part } from './things.js';
import { drop } from './bits.js';
import { chipToFind } from '../game/boards.js';

const hx = SITES.lab[0] + 12, hz = SITES.lab[1] - 2, MORE = [['motor', part('motor', 'comp', 1, 'comp')], ['solenoid', part('solenoid', 'comp', 1, 'comp')], ['tape head', part('tape head', 'comp', 1, 'comp')], ['copper wire', part('copper wire', 'wire', 1, 'string', { many: 3 })]];
MORE.forEach(([n, take], i) => { const a = 0.9 + i * 1.57; drop(n, 0, 60 + i, hx + Math.cos(a) * 1.5, hz + Math.sin(a) * 1.5, a, { take }); });
chipToFind('drone', hx + Math.cos(2.4) * 2.5, hz + Math.sin(2.4) * 2.5, 2.1);
