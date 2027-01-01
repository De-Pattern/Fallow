// Oliver, whichever of the two he is (src/core/whichdog.js): the same names for the rest of the game either way. Each of the two stands still and adds nothing unless his own model was fetched;
// if the newer one's file could not be had, the loader fetches the older one, and it is he who comes.
import * as was from './dog.js'; import * as now from './dog2.js'; import { MODELS } from '../world/assets.js';
const it = MODELS.made_dog2 ? now : was, DOGLEGS = it.DOGLEGS, DOGTRAIL = it.DOGTRAIL, SIT = it.SIT, BONE = it.BONE, OLIVER = it.OLIVER, oliverObj = it.oliverObj, updateDog = it.updateDog, WHICH = it === now ? 'new' : 'old';
export { DOGLEGS, DOGTRAIL, SIT, BONE, OLIVER, oliverObj, updateDog, WHICH };
