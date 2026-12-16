// Pictures and film of the game as it is played. F9 keeps what is on the screen as a PNG, F10 starts and stops a film of it with its sound, as an MP4 where the browser can write one
// (a WebM where it cannot). Both land in the downloads folder. In the Windows program the whole window is taken, writing and all; on a page, the picture without the writing.
import { G, say } from './state.js';
import { A } from '../core/audio.js';
const APP = window.fallowApp || null, FM = { on: false, t0: 0, n: 0, want: 0, rec: null, chunks: [], last: null, kind: '', starting: false }, MAX = 30 * 60;
const KINDS = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.4d0033,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/mp4', 'video/webm;codecs=h264,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const kinds = () => window.MediaRecorder ? KINDS.filter(k => MediaRecorder.isTypeSupported(k)) : [];
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return 'fallow ' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + '.' + z(d.getMinutes()) + '.' + z(d.getSeconds()); };
const give = (b, name) => { FM.last = [name, b.size, b.type]; if (FM.quiet) { FM.blob = b; return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
// two small marks under the one for the sound; the second counts while a film is being made
const bar = document.createElement('div'), picEl = document.createElement('div'), mark = document.createElement('div'); bar.id = 'shots'; picEl.textContent = 'picture  [F9]'; mark.id = 'film'; for (const b of [picEl, mark]) { b.setAttribute('role', 'button'); b.addEventListener('mousedown', e => e.stopPropagation()); bar.appendChild(b); } document.body.appendChild(bar);
const idle = () => { mark.textContent = 'film    [F10]'; mark.className = ''; mark.style.display = kinds().length ? '' : 'none'; }; idle();
const tell = () => { const s = Math.floor((performance.now() - FM.t0) / 1000), t = '● ' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + ' [F10]'; if (mark.textContent !== t) mark.textContent = t; if (s >= MAX) filmStop(); };
let tick = 0;
async function shoot() { if (APP) { try { const r = await APP.shot(stamp() + '.png'); FM.last = [r.name, r.size, 'image/png']; FM.n++; say('A picture is in your downloads: ' + r.name, 4); } catch (e) { FM.want = 1; } return; } FM.want = 1; }
// straight after the picture is drawn, in the same frame, so that the canvas still holds it
function filmAfter(cv) { FM.cv = cv; if (!FM.want) return; FM.want = 0; const name = stamp() + '.png'; cv.toBlob(b => { if (!b) return; FM.n++; give(b, name); say('A picture is in your downloads: ' + name, 4); }, 'image/png'); }
async function filmStart() { if (FM.on || FM.starting || !FM.cv) return false; const ks = kinds(); if (!ks.length) { say('This browser cannot write film.'); return false; } FM.starting = true; let st = null, own = true;
  try { if (APP) { try { st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: false }); } catch (e) { FM.err = String(e); st = null; } } if (!st) { own = false; st = FM.cv.captureStream(30); }
    FM.way = own ? 'window' : 'canvas'; let dest = null; if (A.ac && A.out) { dest = A.ac.createMediaStreamDestination(); A.out.connect(dest); for (const t of dest.stream.getAudioTracks()) st.addTrack(t); }
    let rec = null; for (const k of ks) { try { rec = new MediaRecorder(st, { mimeType: k, videoBitsPerSecond: 14e6, audioBitsPerSecond: 256000 }); rec.start(1000); FM.kind = k; break; } catch (e) { rec = null; } } if (!rec) throw new Error('no recorder');
    FM.rec = rec; FM.chunks = []; const name = stamp() + (/mp4/.test(FM.kind) ? '.mp4' : '.webm'); rec.ondataavailable = e => { if (e.data && e.data.size) FM.chunks.push(e.data); };
    const over = () => { if (!FM.rec) return; FM.rec = null; FM.on = false; clearInterval(tick); idle(); if (dest) try { A.out.disconnect(dest); } catch (e) { /* gone already */ } for (const t of st.getTracks()) t.stop(); const b = new Blob(FM.chunks, { type: FM.kind.split(';')[0] }); FM.chunks = []; if (b.size) { give(b, name); say('The film is in your downloads: ' + name, 5); } else say('Nothing was filmed.'); };
    rec.onstop = over; rec.onerror = () => { try { rec.stop(); } catch (e) { over(); } }; const vt = st.getVideoTracks()[0]; if (vt) vt.addEventListener('ended', () => filmStop());
    FM.on = true; FM.t0 = performance.now(); mark.className = 'on'; tell(); clearInterval(tick); tick = setInterval(tell, 250); return true; }
  catch (e) { FM.err = String(e); if (st) for (const t of st.getTracks()) t.stop(); say('Filming could not be started.'); return false; } finally { FM.starting = false; } }
function filmStop() { if (FM.rec && FM.rec.state !== 'inactive') FM.rec.stop(); }
const filmToggle = () => FM.on ? filmStop() : filmStart();
addEventListener('keydown', e => { if (e.code !== 'F9' && e.code !== 'F10') return; e.preventDefault(); e.stopPropagation(); if (e.repeat || !G.started) return; if (e.code === 'F9') shoot(); else filmToggle(); }, true);
mark.addEventListener('click', e => { e.stopPropagation(); if (G.started) filmToggle(); }); picEl.addEventListener('click', e => { e.stopPropagation(); if (G.started) shoot(); });
export { FM as FILM, shoot, filmToggle, filmStart, filmStop, filmAfter, kinds };
