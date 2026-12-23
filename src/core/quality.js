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
// still there at the next start, that load never finished: the picture goes back to low, and the title page says so.
let fell = '';
try { if (hand && !new URLSearchParams(location.search).get('q')) { const w = localStorage.getItem('fallow.loading'); if (w && w !== 'low' && name !== 'low') { fell = name; name = 'low'; localStorage.setItem('fallow.quality', 'low'); } localStorage.setItem('fallow.loading', name); } } catch (e) { /* no storage */ }
const settled = () => { try { localStorage.removeItem('fallow.loading'); } catch (e) { /* no storage */ } };
try { addEventListener('pagehide', settled); document.addEventListener('visibilitychange', () => { if (document.hidden) settled(); }); } catch (e) { /* not a page */ }
const Q = Object.assign({ name, fell }, LEVELS[name]);
// pictures are made smaller only where memory is short: a phone or tablet. Low quality on a desk machine keeps them whole, so lettering stays sharp
Q.phone = hand; if (!Q.phone) { Q.mtex = 0; Q.load = 0; } else if (!Q.mtex) { Q.mtex = 512; Q.load = 4; }   // above low a phone still has its models' pictures halved, and loads four at a time
function setQuality(n) { if (!LEVELS[n] || n === Q.name) return; try { localStorage.setItem('fallow.quality', n); } catch (e) { /* ignore */ } const u = new URL(location.href); u.searchParams.delete('q'); location.href = u.toString(); }

export { Q, LEVELS, setQuality, settled };
