// What the Android app needs of the page (android/): files given to be kept are handed to the app a piece at a time, since a web view has no downloads of its own;
// the phone's back key steps back; and going to another app saves the game and stills the sound. In a browser none of this does anything.
import { A } from './audio.js';
const N = window.FallowAndroid || null, SIZE = 393216, NAT = { on: !!N, kept: [], busy: 0 };
async function keep(url, name) {
  NAT.busy++; try { const b = await (await fetch(url)).blob(), id = N.begin(name || 'fallow', b.type || ''); if (id < 0) return false;
    for (let i = 0; i < b.size; i += SIZE) { const u = new Uint8Array(await b.slice(i, i + SIZE).arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode.apply(null, u.subarray(k, k + 8192)); if (!N.piece(id, btoa(s))) return false; }
    const at = N.end(id); NAT.kept.push([name, b.size, at]); return !!at; } catch (e) { console.error('keep ' + name + ' ' + e); return false; } finally { NAT.busy--; } }
if (N) {
  document.documentElement.classList.add('android'); const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download && /^(blob|data):/.test(this.href)) keep(this.href, this.download); else click.call(this); };
  // G is given to us by main, so that nothing here has to load the game
  window.fallowBack = () => { const G = NAT.G; if (!G || !G.started || G.panel === 'menu') return 'out'; const f = t => window.dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })); f('keydown'); f('keyup'); return 'in'; };
  window.fallowAway = away => { if (away) { if (NAT.save && NAT.G && NAT.G.started) NAT.save(); if (A.ac) A.ac.suspend(); } else if (A.ac) A.ac.resume(); };
}
export { NAT as NATIVE, keep };
