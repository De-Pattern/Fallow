// The Knot's starting points (the PROGRAM switch on its panel). Each sets every knob; what the knobs are is in src/knot.js. No imports, so the tests can read it.
const P = (name, a, notes) => { const K = ['algo', 'ratio', 'index', 'fb', 'mdec', 'spread', 'form', 'vowel', 'width', 'air', 'cut', 'res', 'att', 'dec', 'sus', 'rel', 'lfo', 'mot', 'mach', 'space', 'level'], p = {}; K.forEach((k, i) => p[k] = a[i]); return { name, p, notes }; };
//                    algo ratio index fb  mdec sprd form vowl widt air  cut  res  att  dec  sus  rel  lfo  mot  mach spac levl
const PROGRAMS = [
  P('UNDERCROFT', [.08, .02, .34, .15, .72, .45, .52, .10, .30, .14, .58, .12, .52, .70, .82, .66, .22, .30, .34, .62, .72]),
  P('WET BELL',   [.02, .57, .46, .10, .60, .30, .12, .80, .22, .04, .84, .06, .02, .74, .06, .72, .30, .14, .22, .66, 1.0], [0, 7, 10, 14]),
  P('CHOIR WIRE', [.20, .00, .16, .00, .50, .55, .92, .22, .24, .34, .80, .08, .50, .60, .90, .60, .38, .42, .20, .70, .58]),
  P('RATCHET',    [.42, .30, .62, .46, .30, .22, .20, .44, .52, .10, .66, .34, .00, .40, .16, .30, .50, .10, .90, .34, .90], [-12, -5, 0, 3]),
  P('REED IRON',  [.55, .14, .52, .30, .66, .36, .30, .50, .40, .20, .62, .20, .22, .55, .74, .44, .52, .22, .40, .42, .66]),
  P('GLASS ROOT', [.80, .86, .24, .08, .56, .50, .26, .95, .18, .10, .92, .04, .10, .72, .30, .74, .26, .24, .16, .74, .98], [0, 5, 12, 19]),
  P('LOW MOUTH',  [.96, .36, .44, .56, .74, .28, .66, .34, .56, .24, .42, .36, .16, .62, .76, .48, .24, .62, .56, .36, .74], [-24, -17, -12]),
  P('BURNT TAPE', [1.0, .74, .58, .70, .60, .70, .40, .62, .70, .46, .56, .24, .34, .66, .70, .62, .60, .50, .60, .60, .64])
];
export { PROGRAMS };
