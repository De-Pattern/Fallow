// The island's beach: ghost shrimps in milk-white shells, sandhoppers as clear as glass with a smoky head, and fat amber ones on long clear legs. Six places round the shore, a handful in each and nothing
// between them; they crawl, feel about, dig themselves in with the sand flying, and come up again a little further on. Modelled for the game after the owner's three pictures; the pictures are not in it.
import { ISLE } from '../world/land.js';
import { part } from './index.js';
import { SL, site, drop } from '../game/smalllife.js';

const AT = [['by the dock', 14, 708.7, { shrimp: 2, glass: 2, amber: 2 }], ['the north-west beach', -91.1, 719.3, { glass: 3, amber: 1 }], ['the north-east beach', 127.6, 748.2, { shrimp: 3, glass: 1 }], ['the west beach', -258.4, 970, { amber: 3, shrimp: 1 }], ['the east beach', 257, 992, { shrimp: 2, amber: 2, glass: 1 }], ['the south beach', 0, 1234.3, { glass: 2, amber: 2, shrimp: 1 }]];
let mine = [];
// Made with the island and put away with it. They are run from the same place as the mainland's, so there is nothing to do here each frame
part({ name: 'isle-strand', at: [ISLE.x, ISLE.z], r: ISLE.r + 10, build(g) { mine.forEach(drop); mine = AT.map(([name, x, z, who]) => site({ name, x, z, r: 3, isle: 1, who, group: g })); } });
export { SL as STRAND, AT };
