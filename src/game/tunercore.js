// The arithmetic of the receiver: where it is tuned, in whole hertz, on which band, in which mode, how wide a slice it lets through; what it remembers of
// each band; how loud a turn of the gain is; and the words it exchanges with a live receiver's gateway. No imports: it runs in node for tests.
// Frequencies are whole Hz. Width is the whole passband. LSB lies below the carrier (negative offsets), USB above, AM to both sides.
// The five ranges are the first five of the table the receiver at Kalachevo publishes (read 14 December 2026); a gateway's own list replaces them.
const BANDS = [
  [1804000, 1996000, 1900000, 'lsb', '160 m'],
  [3458000, 3842000, 3650000, 'lsb', '80 m'],
  [6908000, 7292000, 7100000, 'lsb', '40 m'],
  [10029000, 10221000, 10120000, 'usb', '30 m'],
  [13983000, 14367000, 14200000, 'usb', '20 m'],
];
const MODES = ['lsb', 'usb', 'am'], LIMITS = { lsb: [300, 3000, 2400], usb: [300, 3000, 2400], am: [2000, 10000, 6000] };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a turn of the gain from 0 to 1 is 60 dB, and nothing at all at the stop
function gain(level) { if (!Number.isFinite(level)) throw Error('Invalid level'); return level <= 0 ? 0 : Math.pow(10, (Math.min(level, 1) - 1) * 3); }
function cuts(mode, w) {
  if (!Number.isInteger(w) || w < 300 || w > 10000) throw Error('Invalid width');
  if (mode === 'am') return [-Math.floor(w / 2), Math.ceil(w / 2)];
  if (mode === 'usb') return [200, 200 + w];
  if (mode === 'lsb') return [-200 - w, -200];
  throw Error('Invalid mode');
}
// the width a mode allows, from a knob's 0..1 and back
const widthOf = (mode, t) => { const L = LIMITS[mode]; return Math.round((L[0] + (L[1] - L[0]) * clamp(t, 0, 1)) / 50) * 50; };
const turnOf = (mode, w) => { const L = LIMITS[mode]; return clamp((w - L[0]) / (L[1] - L[0]), 0, 1); };
function tuner(profile = BANDS, initial = 2) {
  const memory = profile.map(b => ({ min: b[0], max: b[1], hz: b[2], mode: b[3], width: LIMITS[b[3]][2], name: b[4] || '' }));
  let index = clamp(initial, 0, memory.length - 1), rev = 0; const marks = []; let mark = -1;
  function set({ band = index, hz, mode, width } = {}) {
    if (!Number.isInteger(band) || !memory[band]) throw Error('Invalid band');
    const s = memory[band];
    // a change of mode puts the width back to what that mode usually has
    if (mode !== undefined && mode !== s.mode && width === undefined) { if (!LIMITS[mode]) throw Error('Invalid mode'); width = LIMITS[mode][2]; }
    if (mode === undefined) mode = s.mode; if (width === undefined) width = s.width; if (hz === undefined) hz = s.hz;
    if (!Number.isSafeInteger(hz)) throw Error('Invalid frequency');
    const [lowHz, highHz] = cuts(mode, width);
    const a = s.min - Math.min(lowHz, 0), b = s.max - Math.max(highHz, 0);
    if (a > b) throw Error('Passband too wide');
    hz = clamp(hz, a, b); index = band; Object.assign(s, { hz, mode, width });
    return { op: 'tune', rev: ++rev, band, hz, mode, lowHz, highHz };
  }
  return {
    set, step: (ticks, stepHz = 100) => set({ hz: memory[index].hz + Math.round(ticks * stepHz) }),
    get: () => { const s = memory[index], c = cuts(s.mode, s.width); return { band: index, bands: memory.length, hz: s.hz, mode: s.mode, width: s.width, lowHz: c[0], highHz: c[1], min: s.min, max: s.max, name: s.name, rev }; },
    // a frequency kept, and the next of those kept
    store: () => { const s = memory[index]; if (!marks.some(m => m.band === index && m.hz === s.hz && m.mode === s.mode)) marks.push({ band: index, hz: s.hz, mode: s.mode, width: s.width }); if (marks.length > 12) marks.shift(); return marks.length; },
    recall: () => { if (!marks.length) return null; mark = (mark + 1) % marks.length; return set(marks[mark]); },
    marks: () => marks.map(m => Object.assign({}, m)), plain: () => ({ index, memory: memory.map(s => [s.hz, s.mode, s.width]), marks: marks.map(m => [m.band, m.hz, m.mode, m.width]) }),
    restore: o => { if (!o || !Array.isArray(o.memory)) return; o.memory.forEach((m, i) => { if (memory[i] && LIMITS[m[1]]) { try { set({ band: i, hz: m[0], mode: m[1], width: m[2] }); } catch (e) { /* a kept value this band no longer allows */ } } }); marks.length = 0; for (const m of o.marks || []) if (memory[m[0]]) marks.push({ band: m[0], hz: m[1], mode: m[2], width: m[3] }); if (memory[o.index]) set({ band: o.index }); },
  };
}
// only the last of many quick changes is sent, and no oftener than the interval
function coalesce(send, interval = 125) { let timer = null, pending; return { push(value) { pending = value; if (timer === null) timer = setTimeout(() => { timer = null; send(pending); }, interval); }, cancel() { clearTimeout(timer); timer = null; pending = undefined; } }; }
// "7.1000 MHz  LSB  2.4 kHz": fixed widths, so nothing beside it moves
const readout = s => (s.hz / 1e6).toFixed(4).padStart(8) + ' MHz  ' + s.mode.toUpperCase().padEnd(3) + '  ' + (s.width / 1000).toFixed(1).padStart(4) + ' kHz';
// ---------- the words exchanged with a gateway. A packet of sound is: revision and sequence (unsigned 32 bits each, little end first), then 16-bit samples.
function packet(rev, seq, pcm) { const b = new ArrayBuffer(8 + pcm.length * 2), v = new DataView(b); v.setUint32(0, rev >>> 0, true); v.setUint32(4, seq >>> 0, true); for (let i = 0; i < pcm.length; i++) v.setInt16(8 + i * 2, pcm[i], true); return b; }
function unpack(buf) { if (!buf || buf.byteLength < 10 || (buf.byteLength - 8) % 2) return null; const v = new DataView(buf), n = (buf.byteLength - 8) / 2, f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = v.getInt16(8 + i * 2, true) / 32768; return { rev: v.getUint32(0, true), seq: v.getUint32(4, true), f }; }
// what a gateway says it can do, made safe: whole numbers, in order, modes it and we both know
function caps(m) { if (!m || m.op !== 'caps' || !Array.isArray(m.bands)) return null; const bands = []; for (const b of m.bands) { if (!Array.isArray(b)) continue; const lo = b[0] | 0, hi = b[1] | 0, mode = MODES.includes(b[3]) ? b[3] : 'usb'; if (hi - lo < 12000 || lo < 1000) continue; bands.push([lo, hi, clamp(b[2] | 0, lo + 6000, hi - 6000), mode, String(b[4] || '').slice(0, 12)]); if (bands.length >= 12) break; } const rate = m.rate | 0; if (!bands.length || rate < 6000 || rate > 48000) return null; return { bands, rate, name: String(m.name || '').slice(0, 40), record: m.record === true }; }
// the server's side of the same care: a tune request is taken only if every number in it is one the receiver allows
function checkTune(m, profile) { if (!m || m.op !== 'tune' || !Number.isInteger(m.rev) || !Number.isInteger(m.band) || !profile[m.band] || !Number.isSafeInteger(m.hz) || !MODES.includes(m.mode) || !Number.isInteger(m.lowHz) || !Number.isInteger(m.highHz)) return null; const w = m.highHz - m.lowHz, L = LIMITS[m.mode]; if (w < L[0] || w > L[1]) return null; let c; try { c = cuts(m.mode, w); } catch (e) { return null; } if (c[0] !== m.lowHz || c[1] !== m.highHz) return null; const b = profile[m.band]; if (m.hz + Math.min(m.lowHz, 0) < b[0] || m.hz + Math.max(m.highHz, 0) > b[1]) return null; return { rev: m.rev, band: m.band, hz: m.hz, mode: m.mode, lowHz: m.lowHz, highHz: m.highHz }; }
export { BANDS, MODES, LIMITS, gain, cuts, widthOf, turnOf, tuner, coalesce, readout, packet, unpack, caps, checkTune };
