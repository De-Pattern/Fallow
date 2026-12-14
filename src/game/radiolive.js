// A live receiver, when there is one. The set at camp can take its sound from a real receiver somewhere, through a gateway: a small server of the game's
// own that holds the receiver and speaks the few words in tunercore.js. The game never talks to a receiver itself and never takes a receiver's address
// from the player: the gateway's address is fixed when the game is built (VITE_RADIO_GATEWAY), or, on a developer's own machine only, given as ?radiogw=.
// With no gateway there is no live mode, and what the set plays is made here and says so. What state the link is in is always told as it is:
// off, connecting, live, busy (no free receiver), lost. Sound from the air may be kept on the recorder only if the gateway says it may (record: true).
import { post } from '../core/audio.js';
import { coalesce, unpack, caps as readCaps } from './tunercore.js';

const LIVE = { state: 'off', url: '', name: '', rate: 0, record: false, bands: null, ack: 0, sent: 0, seq: -1, pkts: 0, drops: 0, conns: 0, last: 0, err: '' };
let ws = null, queue = null, beat = null, onCaps = null;
const devHost = () => { try { const h = location.hostname; return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.localhost'); } catch (e) { return false; } };
function gateway() {
  let u = ''; try { u = (import.meta.env && import.meta.env.VITE_RADIO_GATEWAY) || ''; } catch (e) { /* not built by vite */ }
  if (!u && devHost()) { try { u = new URLSearchParams(location.search).get('radiogw') || ''; } catch (e) { /* no address bar */ } }
  if (!/^wss?:\/\/[^\s]+$/.test(u)) return ''; try { if (location.protocol === 'https:' && !u.startsWith('wss:')) return ''; } catch (e) { /* no page */ }
  return u;
}
const configured = () => !!gateway();
const tuning = () => LIVE.state === 'live' && LIVE.sent > LIVE.ack;
function drop(state, err) { if (beat) { clearInterval(beat); beat = null; } if (queue) { queue.cancel(); queue = null; } const w = ws; ws = null; if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch (e) { /* already shut */ } } LIVE.state = state; LIVE.err = err || ''; }
function liveOn(first, capsCb) {
  const url = gateway(); if (!url) { LIVE.state = 'off'; return false; } if (ws) return true;
  onCaps = capsCb; LIVE.url = url; LIVE.state = 'connecting'; LIVE.ack = 0; LIVE.sent = 0; LIVE.seq = -1; LIVE.pkts = 0; LIVE.err = ''; LIVE.last = performance.now(); LIVE.conns++;
  let w; try { w = new WebSocket(url); } catch (e) { LIVE.state = 'lost'; LIVE.err = 'could not open'; return false; }
  ws = w; w.binaryType = 'arraybuffer'; queue = coalesce(m => { if (ws === w && w.readyState === 1) { w.send(JSON.stringify(m)); LIVE.sent = m.rev; } }, 125);
  w.onmessage = e => { if (ws !== w) return; LIVE.last = performance.now();
    if (typeof e.data === 'string') { let m = null; try { m = JSON.parse(e.data); } catch (er) { return; } if (!m || typeof m !== 'object') return;
      if (m.op === 'caps') { const c = readCaps(m); if (!c) { drop('lost', 'the gateway did not say what it can do'); return; } LIVE.name = c.name; LIVE.rate = c.rate; LIVE.record = c.record; LIVE.bands = c.bands; const t = onCaps ? onCaps(c) : first; if (t) queue.push(t); }
      else if (m.op === 'ack' && Number.isInteger(m.rev)) { if (m.rev > LIVE.ack) { LIVE.ack = m.rev; LIVE.seq = -1; } LIVE.applied = { hz: m.hz, mode: m.mode, lowHz: m.lowHz, highHz: m.highHz }; }
      else if (m.op === 'busy') drop('busy', 'no free receiver');
      else if (m.op === 'error') LIVE.err = String(m.why || '').slice(0, 80);
      return; }
    // sound: taken only once the receiver has said what it is set to, only for that setting or a later one, and only in order
    const p = unpack(e.data); if (!p || !LIVE.rate || !LIVE.ack || p.rev < LIVE.ack) { LIVE.drops++; return; } if (p.rev === LIVE.ack && LIVE.seq >= 0 && ((p.seq - LIVE.seq) >>> 0) > 0x7fffffff) { LIVE.drops++; return; }
    LIVE.seq = p.seq; LIVE.pkts++; LIVE.state = 'live'; post({ type: 'radioIn', b: p.f, sr: LIVE.rate, rev: p.rev }, [p.f.buffer]); };
  w.onclose = () => { if (ws === w) drop(LIVE.state === 'busy' ? 'busy' : 'lost', LIVE.err || 'the link closed'); };
  w.onerror = () => { if (ws === w && LIVE.state === 'connecting') LIVE.err = 'no answer'; };
  beat = setInterval(() => { if (ws !== w) return; if (performance.now() - LIVE.last > 8000) { drop('lost', 'nothing heard from the gateway'); return; } if (w.readyState === 1) w.send('{"op":"ping"}'); }, 4000);
  return true;
}
function liveTune(m) { if (queue && m) queue.push(m); }
function liveOff() { if (ws && ws.readyState === 1) { try { ws.send('{"op":"release"}'); } catch (e) { /* gone */ } } drop('off'); }
if (typeof addEventListener !== 'undefined') addEventListener('pagehide', liveOff);
export { LIVE, configured, liveOn, liveOff, liveTune, tuning };
