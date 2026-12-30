// Quality: low / medium / high. Chosen on the title screen, kept in localStorage, applied at load (changing it reloads the page).
const LEVELS = {
  low: { pr: 0.8, shadow: 1024, msaa: 0, ao: 0, shafts: 0, bloom: 2, veg: 0.35, vegNear: 14, trees: 0.6, tex: 512, mtex: 256, load: 4, aniso: 2, ssr: 0, dof: 0, drops: 0.4 },
  medium: { taa: 1, pr: 1, shadow: 2048, msaa: 0, ao: 1, shafts: 1, bloom: 3, veg: 0.7, vegNear: 20, trees: 0.85, tex: 1024, aniso: 8, ssr: 1, dof: 1, drops: 0.7 },
  high: { taa: 1, pr: 1.25, shadow: 4096, msaa: 0, ao: 1, shafts: 1, bloom: 4, veg: 1, vegNear: 26, trees: 1, tex: 1024, aniso: 16, ssr: 1, dof: 1, drops: 1 },
};
// a thing held in the hand. Some phones say they have a fine pointer (a pen, a mouse once plugged in): what they are is taken from their name as well, and the app knows
let hand = false; try { hand = !!window.FallowAndroid || !!window.FallowIOS || (matchMedia('(pointer: coarse)').matches && (!matchMedia('(any-pointer: fine)').matches || /Android|iPhone|iPad|Mobile/.test(navigator.userAgent))); } catch (e) { /* old browser */ }
let name = 'medium';
try { const q = new URLSearchParams(location.search).get('q') || localStorage.getItem('fallow.quality'); if (LEVELS[q]) name = q; else if (hand) name = 'low'; } catch (e) { /* no storage */ }
// A phone that has not the memory for a picture above low puts the page out part way through loading, and would do so again every time it was opened. So a phone
// notes that it has begun to load and at what quality, and rubs the note out once the game has been going a while (or is left in the ordinary way). If the note is
// still there at the next start, that load never finished. The first time it is tried once more, a model at a time (the page before it may not have been cleared away yet); the second time running it is low, and the title
// page says so. What he chose stays chosen: it is not written over, and pressing it again begins the count anew.
// The coarse looks (src/game/lofi.js) are a picture of their own: everything that low leaves out they leave out too, and more. Choosing low, medium or high puts them away
const LOOKS = { television: 'old console', four: 'four tones' }; let look = ''; try { const w = new URLSearchParams(location.search), l = w.get('look') || (w.get('q') ? '' : localStorage.getItem('fallow.look')); if (LOOKS[l]) { look = l; name = 'low'; } } catch (e) { /* no storage */ }
let fell = '', tries = 0;
try { if (hand && !new URLSearchParams(location.search).get('q')) { const w = localStorage.getItem('fallow.loading'); tries = +localStorage.getItem('fallow.tries') || 0; if (w && w !== 'low' && name !== 'low') localStorage.setItem('fallow.tries', ++tries); if (tries > 1 && name !== 'low') { fell = name; name = 'low'; } localStorage.setItem('fallow.loading', name); } } catch (e) { /* no storage */ }
// A computer can run out as well (a small Mac: the graphics give up while the pictures are being sent). It is told in two ways, the note left standing or the picture lost while loading (lost, called by
// main.js), and each time gives up a little: first the models' pictures are halved and the level is kept, then the level goes down one, then it is low. Choosing a level by hand forgets it.
let short = 0, loading = true; const asked = () => new URLSearchParams(location.search).get('q'), DOWN = { high: 'medium', medium: 'low', low: 'low' };
try { if (!asked()) { short = Math.min(3, +localStorage.getItem('fallow.short') || 0); if (!hand) { if (localStorage.getItem('fallow.loading')) { short = Math.min(3, short + 1); localStorage.setItem('fallow.short', short); } localStorage.setItem('fallow.loading', name); }
  if (short > 2) name = 'low'; else if (short > 1 || (hand && short)) name = DOWN[name]; } } catch (e) { /* no storage */ }
const settled = () => { loading = false; try { localStorage.removeItem('fallow.loading'); if (!fell) localStorage.removeItem('fallow.tries'); sessionStorage.removeItem('fallow.again'); } catch (e) { /* no storage */ } };
// the picture was lost: true if the page should be made again. While loading, the next one asks for less; three times in a row with nothing left to give up, it is left alone
const lost = () => { try { const n = (+sessionStorage.getItem('fallow.again') || 0) + 1; sessionStorage.setItem('fallow.again', n); if (loading) localStorage.setItem('fallow.short', Math.min(3, (+localStorage.getItem('fallow.short') || 0) + 1)); return n <= 4; } catch (e) { return false; } };
const left = () => { try { localStorage.removeItem('fallow.loading'); } catch (e) { /* no storage */ } };
try { addEventListener('pagehide', left); document.addEventListener('visibilitychange', () => { if (document.hidden) left(); }); } catch (e) { /* not a page */ }
const Q = Object.assign({ name, fell, short }, LEVELS[name]);
// pictures are made smaller only where memory is short: a phone or tablet. Low quality on a desk machine keeps them whole, so lettering stays sharp
Q.phone = hand; if (!Q.phone) { Q.mtex = short > 2 ? 256 : short ? 512 : 0; Q.load = short ? 4 : 0; } else if (!Q.mtex) { Q.mtex = 512; Q.load = 4; }   // above low a phone still has its models' pictures halved, and loads four at a time
// On a phone a finer picture is a finer picture and not a desk machine's: what costs memory (the size of its pictures, the shadow, the reflections made from the screen, the blur) stays near low, what costs little is given
if (hand && name !== 'low') Object.assign(Q, name === 'high' ? { pr: 1.15, shadow: 2048, tex: 512, mtex: 512, load: 3, aniso: 8, veg: 0.7, vegNear: 18, trees: 0.8, ssr: 0, dof: 0 } : { pr: 1, shadow: 1536, tex: 512, mtex: 384, load: 3, aniso: 4, bloom: 3, veg: 0.5, vegNear: 16, trees: 0.7, ssr: 0, dof: 0, ao: 0, shafts: 1 });
if (hand && name !== 'low') Q.load = tries ? 1 : 2;
if (look) Object.assign(Q, { look, pr: 1, shadow: hand ? 512 : 1024, tex: 256, mtex: hand ? 128 : 256, load: Q.load || 8, aniso: 1, bloom: 2 });
// begun again. On a phone what the graphics hold is given back first (free, set by main.js), or for a while there are two games in it and it is put out; the iPhone app makes a whole new view
let free = null; const onFree = f => { free = f; };
function anew(url) { const go = () => { location.href = url || location.href; }; if (!hand) { if (url) go(); else location.reload(); return; } try { if (free) free(); } catch (e) { /* it is going anyway */ } const I = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.fallow; if (window.FallowIOS && I) { left(); try { I.postMessage({ op: 'anew', s: 'picture ' + (localStorage.getItem('fallow.quality') || name) }); } catch (e) { /* older app */ } setTimeout(go, 5000); } else setTimeout(() => (url ? go() : location.reload()), 700); }
function setQuality(n) { if (LOOKS[n]) { if (n === look) return; try { localStorage.setItem('fallow.look', n); localStorage.removeItem('fallow.tries'); localStorage.removeItem('fallow.loading'); } catch (e) { /* ignore */ } const u = new URL(location.href); u.searchParams.delete('q'); u.searchParams.delete('look'); anew(u.toString()); return; }
  if (!LEVELS[n] || (n === Q.name && !short && !look)) return; try { localStorage.removeItem('fallow.look'); localStorage.setItem('fallow.quality', n); localStorage.removeItem('fallow.short'); localStorage.removeItem('fallow.tries'); localStorage.removeItem('fallow.loading'); } catch (e) { /* ignore */ } const u = new URL(location.href); u.searchParams.delete('q'); u.searchParams.delete('look'); anew(u.toString()); }

export { Q, LEVELS, LOOKS, setQuality, anew, onFree, settled, lost, left };
