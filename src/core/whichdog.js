// Which Oliver: the newer one (src/game/dog2.js, made_dog2: a spine, hair lock by lock) or the one he was up to 0.58 (src/game/dog.js and made_dog, neither of them touched since).
// TO GO BACK TO THE OLD ONE FOR EVERYBODY: change DEFAULT below to 'old'. For one player: F1, "Oliver". For one look: ?oliver=old in the address. Only the chosen one's model is fetched.
import { anew } from './quality.js';
const DEFAULT = 'new';
let dog = DEFAULT; try { const w = new URLSearchParams(location.search).get('oliver') || localStorage.getItem('fallow.oliver'); if (w === 'old' || w === 'new') dog = w; } catch (e) { /* no storage */ }
const DOGS = dog === 'old' ? {} : { dog: 'dog2', oliver_sleep: 'oliver_sleep2' };   // the file asked for in place of the older one's
function setDog(n) { if (n === dog || (n !== 'old' && n !== 'new')) return; try { localStorage.setItem('fallow.oliver', n); } catch (e) { /* ignore */ } const u = new URL(location.href); u.searchParams.delete('oliver'); anew(u.toString()); }
export { dog as DOG, DOGS, setDog };
