// The mainland's beach: small shore crabs and small frogs, a few together here and there along the water, most of the shore with none. Crabs by the tide line, where the shingle is; frogs a little higher,
// in the mud and the reeds. They are first met at the dock, on both sides of it. How they live is smalllife.js; what they are made of is smallbodies.js.
import { SL, site, updateSmall } from './smalllife.js';

// near the dock; the east and the west shores; the north, off the way down to the water
site({ name: 'by the dock, east', x: 18.5, z: 283, r: 2.5, who: { crab: 3, frog: 2 } });
site({ name: 'by the dock, west', x: -20, z: 281.5, r: 2.6, who: { crab: 2, frog: 3 } });
site({ name: 'the east shore', x: 281, z: 3, r: 2.8, who: { crab: 4, frog: 1 } });
site({ name: 'the west shore', x: -285.5, z: -4, r: 2.8, who: { crab: 3, frog: 2 } });
site({ name: 'the north shore', x: -36, z: -281, r: 2.8, who: { crab: 2, frog: 3 } });
const updateShore = dt => updateSmall(dt);
export { SL, updateShore };
