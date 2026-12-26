// What the iPhone app needs (ios/) is the same, said another way: its web view takes messages and answers nothing, so a file is sent to it in pieces under a number
// the page chooses, and the app puts it with the app's own documents (the Files app shows them) and offers it to be sent on.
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
  window.fallowAway = away => { if (away) { if (NAT.save && NAT.G && NAT.G.started) NAT.save(); A.away = 1; if (A.ac) A.ac.suspend(); } else { A.away = 0; if (A.ac) A.ac.resume(); } };
}
const I = !N && window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.fallow || null; let iosId = 0;
async function keepIOS(url, name) {
  NAT.busy++; const id = ++iosId; try { const b = await (await fetch(url)).blob(); I.postMessage({ op: 'begin', id, name: name || 'fallow' });
    for (let i = 0; i < b.size; i += SIZE) { const u = new Uint8Array(await b.slice(i, i + SIZE).arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode.apply(null, u.subarray(k, k + 8192)); I.postMessage({ op: 'piece', id, b: btoa(s) }); }
    I.postMessage({ op: 'end', id }); NAT.kept.push([name, b.size, 'documents']); return true; } catch (e) { console.error('keep ' + name + ' ' + e); return false; } finally { NAT.busy--; } }
if (I) {
  NAT.on = true; NAT.ios = true; document.documentElement.classList.add('ios'); const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download && /^(blob|data):/.test(this.href)) keepIOS(this.href, this.download); else click.call(this); };
  window.fallowAway = away => { if (away) { if (NAT.save && NAT.G && NAT.G.started) NAT.save(); A.away = 1; if (A.ac) A.ac.suspend(); } else { A.away = 0; if (A.ac) A.ac.resume(); } };
}
// how things stand, told to the app every few seconds, so that if the page is put out the log can say where, at what picture and how far on it was. NAT.state is main.js's
if (I) { let last = ''; const tell = () => { try { const s = NAT.state ? NAT.state() : 'loading, ' + (localStorage.getItem('fallow.quality') || 'quality not chosen') + ', ' + ((document.getElementById('load') || {}).textContent || ''); if (s !== last) { last = s; I.postMessage({ op: 'state', s }); } } catch (e) { /* not ready */ } }; setInterval(tell, 2500); NAT.tell = tell; NAT.sendLog = () => { tell(); I.postMessage({ op: 'share' }); }; }
export { NAT as NATIVE, keep };
