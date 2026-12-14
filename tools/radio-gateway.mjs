// A stand-in for the gateway between the game's receiver and a real one, and the pattern for a real one. It speaks the words in src/game/tunercore.js:
//   it says first what it can do            {"op":"caps","name":..,"rate":12000,"bands":[[minHz,maxHz,startHz,mode,name],..],"record":false}
//   the game asks                           {"op":"tune","rev":1,"band":2,"hz":7100000,"mode":"lsb","lowHz":-2600,"highHz":-200}
//   it answers with what was really set     {"op":"ack","rev":1,"hz":..,"mode":..,"lowHz":..,"highHz":..}
//   then sound, 20 ms at a time: revision and sequence (uint32, little end first) and 16-bit mono samples
//   {"op":"ping"} keeps the place; {"op":"release"}, a closed socket or ten silent seconds gives it up; {"op":"busy"} when every receiver is taken.
// Every request is checked again here (checkTune): the band, the whole numbers, the edges for the mode, the slice inside the band. Changes are taken no
// oftener than every 100 ms. Only pages from the origins listed may connect. It never takes a receiver's address from the game.
// THE SOUND HERE IS NOT FROM THE AIR. `source()` below makes two steady test signals 1.5 kHz apart and seeded static, so that tuning and the width of the
// slice can be proved. A real gateway replaces source() with a receiver it is allowed to use (see docs/RADIO-LIVE.md) and nothing else changes.
//   node tools/radio-gateway.mjs [port]      (47816 if none given)
import http from 'node:http'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { BANDS, checkTune, packet } from '../src/game/tunercore.js';

const RATE = 12000, FRAME = 240;
// the test source: what a receiver set to `st` would give, n samples on. Two carriers, each heard as a tone at its distance from the dial, and only inside the slice.
function source(seed = 1) { let ph = [0, 0], s = seed >>> 0 || 1; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 * 2 - 1; };
  return { name: 'Test signals (not from the air)', bands: BANDS, record: true, sigs: [7101000, 7102500],
    read(st, n) { const o = new Int16Array(n); for (let i = 0; i < n; i++) { let x = rnd() * 0.02; this.sigs.forEach((f, k) => { const off = f - st.hz; if (off < st.lowHz || off > st.highHz) return; const a = Math.abs(off); if (a < 30) return; ph[k] += 2 * Math.PI * a / RATE; x += Math.sin(ph[k]) * 0.25; }); o[i] = Math.max(-1, Math.min(1, x)) * 32767; } return o; } }; }
// ---------- the least of a WebSocket server that this needs
const frame = (op, buf) => { const n = buf.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : null; if (!h) throw Error('too long'); return Buffer.concat([h, buf]); };
function reader(onMsg, onClose) { let buf = Buffer.alloc(0); return d => { buf = Buffer.concat([buf, d]); for (;;) { if (buf.length < 2) return; const op = buf[0] & 15, masked = buf[1] & 128; let n = buf[1] & 127, at = 2; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { onClose(); return; } if (!masked || n > 4096) { onClose(); return; } if (buf.length < at + 4 + n) return;
      const mk = buf.subarray(at, at + 4), p = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= mk[i & 3]; buf = buf.subarray(at + 4 + n); if (op === 8) { onClose(); return; } if (op === 9) onMsg(null, p); else if (op === 1) onMsg(p.toString('utf8')); } }; }
function startGateway({ port = 0, slots = 1, record = false, origins = null, make = source } = {}) {
  const stats = { conns: 0, refused: 0, tunes: 0, bad: 0, applied: null, live: 0, released: 0 }, held = new Set(), socks = new Set();
  const ok = o => !o || (origins ? origins.includes(o) : /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o));
  const srv = http.createServer((q, r) => { r.writeHead(426); r.end('a gateway for the receiver: WebSocket only'); });
  srv.on('upgrade', (q, sock) => { const key = q.headers['sec-websocket-key']; if (!key || !ok(q.headers.origin)) { stats.refused++; sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    socks.add(sock); sock.on('close', () => socks.delete(sock)); const say = m => { if (!sock.destroyed) sock.write(frame(1, Buffer.from(JSON.stringify(m)))); }; stats.conns++;
    if (held.size >= slots) { say({ op: 'busy' }); sock.end(frame(8, Buffer.alloc(0))); return; }
    const rx = make(stats.conns), me = { st: null, rev: 0, seq: 0, want: null, lastTune: 0, seen: Date.now(), t0: 0, sent: 0 }; held.add(me); stats.live = held.size;
    const done = () => { if (!held.has(me)) return; held.delete(me); stats.live = held.size; stats.released++; clearInterval(iv); if (!sock.destroyed) sock.destroy(); }; me.kill = done;
    say({ op: 'caps', name: rx.name, rate: RATE, bands: rx.bands, record: record && rx.record === true });
    sock.on('data', reader((txt, ping) => { me.seen = Date.now(); if (ping) { sock.write(frame(10, ping)); return; } let m = null; try { m = JSON.parse(txt); } catch (e) { stats.bad++; return; }
      if (m && m.op === 'ping') return; if (m && m.op === 'release') { done(); return; } const t = checkTune(m, rx.bands); if (!t) { stats.bad++; say({ op: 'error', why: 'not a setting this receiver allows' }); return; } me.want = t; }, done));
    sock.on('close', done); sock.on('error', done);
    // every 20 ms: take the latest request if one is due, say what was set, and send what sound is owed
    const iv = setInterval(() => { const nowT = Date.now(); if (nowT - me.seen > 10000) { done(); return; }
      if (me.want && nowT - me.lastTune >= 100) { me.st = me.want; me.want = null; me.lastTune = nowT; me.rev = me.st.rev; me.seq = 0; stats.tunes++; stats.applied = me.st; say(Object.assign({ op: 'ack' }, me.st)); if (!me.t0) me.t0 = nowT; }
      if (!me.st) return; let owed = Math.floor((nowT - me.t0) / 20) - me.sent; if (owed > 10) { me.sent += owed - 10; owed = 10; } while (owed-- > 0 && !sock.destroyed) { sock.write(frame(2, Buffer.from(packet(me.rev, me.seq++, rx.read(me.st, FRAME))))); me.sent++; } }, 20); });
  return new Promise(res => srv.listen(port, '127.0.0.1', () => res({ port: srv.address().port, stats, close: () => new Promise(r => { for (const m of [...held]) m.kill(); for (const k of [...socks]) k.destroy(); srv.closeAllConnections && srv.closeAllConnections(); srv.close(() => r()); }) })));
}
export { startGateway, source, RATE };
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { const g = await startGateway({ port: +process.argv[2] || 47816, record: true }); console.log('a stand-in gateway is listening on ws://127.0.0.1:' + g.port + '  (test signals, not from the air). Open the game with ?radiogw=ws://127.0.0.1:' + g.port); }
