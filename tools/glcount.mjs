// What is really on the graphics card, counted from the graphics calls themselves, and the unpacked pictures still held in ordinary memory. The page's own reckoning (src/core/weigh.js) cannot know the
// first: a picture whose unpacked copy has been let go is still on the card. Given to open({ init: COUNT }), so it is there before the game's own code; works on any build. Read as window.__gl, in bytes.
export const COUNT = () => {
  const G2 = WebGL2RenderingContext.prototype, L = window.__gl = { tex: 0, buf: 0, rb: 0, bmp: 0, nt: 0 };
  const T = new WeakMap(), B = new WeakMap(), R = new WeakMap(), seen = new WeakMap();   // seen: what each context has bound, since there is more than one
  const of = g => { let s = seen.get(g); if (!s) seen.set(g, s = { unit: 0, tex: {}, buf: {}, rb: null }); return s; };
  const wrap = (k, f) => { const was = G2[k]; if (was) G2[k] = function (...a) { try { f(of(this), ...a); } catch (e) { L.missed = (L.missed || 0) + 1; } return was.apply(this, a); }; };
  // bytes to a dot, by the number of the format
  const FMT = { 0x8058: 4, 0x8C43: 4, 0x8051: 3, 0x8C41: 3, 0x8229: 1, 0x822B: 2, 0x881A: 8, 0x822D: 2, 0x822F: 4, 0x822E: 4, 0x8230: 8, 0x8814: 16, 0x81A6: 4, 0x81A5: 2, 0x8CAC: 4, 0x88F0: 4, 0x8C3A: 4, 0x8C3D: 4, 0x1908: 4, 0x1907: 3, 0x1903: 1,
    0x93B0: 1, 0x93D0: 1, 0x9278: 1, 0x9279: 1, 0x9274: 0.5, 0x9275: 0.5, 0x8E8C: 1, 0x8E8D: 1, 0x83F0: 0.5, 0x83F1: 0.5, 0x83F3: 1, 0x8C4C: 0.5, 0x8C4D: 0.5, 0x8C4F: 1 };
  const face = t => (t >= 0x8515 && t <= 0x851A ? 0x8513 : t), mips = (n, w, h) => { let b = 0; for (let i = 0; i < n; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i); return b; };
  const add = (s, t, key, b) => { const x = s.tex[face(t) + '|' + s.unit]; if (!x) return; let m = T.get(x); if (!m) { T.set(x, m = new Map()); L.nt++; } L.tex += b - (m.get(key) || 0); m.set(key, b); };
  wrap('activeTexture', (s, u) => { s.unit = u; });
  wrap('bindTexture', (s, t, x) => { s.tex[t + '|' + s.unit] = x; });
  wrap('deleteTexture', (s, x) => { const m = x && T.get(x); if (m) { for (const b of m.values()) L.tex -= b; T.delete(x); L.nt--; } });
  wrap('texStorage2D', (s, t, n, f, w, h) => add(s, t, 's', mips(n, w, h) * (FMT[f] || 4) * (t === 0x8513 ? 6 : 1)));
  wrap('texStorage3D', (s, t, n, f, w, h, d) => add(s, t, 's', mips(n, w, h) * d * (FMT[f] || 4)));
  wrap('texImage2D', (s, ...a) => { const im = a.length < 9 ? a[5] : null, w = im ? im.width || im.videoWidth : a[3], h = im ? im.height || im.videoHeight : a[4]; add(s, a[0], a[0] + '/' + a[1], w * h * (FMT[a[2]] || 4)); });
  wrap('texImage3D', (s, t, l, f, w, h, d) => add(s, t, t + '/' + l, w * h * d * (FMT[f] || 4)));
  wrap('compressedTexImage2D', (s, t, l, f, w, h, b, d) => add(s, t, t + '/' + l, d ? d.byteLength : 0));
  wrap('generateMipmap', (s, t) => { const x = s.tex[t + '|' + s.unit], m = x && T.get(x); if (m && !m.has('s') && !m.has('mip')) { let b = 0; for (const v of m.values()) b += v; add(s, t, 'mip', b / 3); } });
  // the list of corners (0x8893) belongs to the set of shapes that is bound, so it is forgotten when another set is
  wrap('bindVertexArray', s => { s.buf[0x8893] = null; });
  wrap('bindBuffer', (s, t, x) => { s.buf[t] = x; });
  wrap('bufferData', (s, t, d, u, o, n) => { const x = s.buf[t]; if (!x) return; const b = typeof d === 'number' ? d : d ? (n ? n * d.BYTES_PER_ELEMENT : d.byteLength) : 0; L.buf += b - (B.get(x) || 0); B.set(x, b); });
  wrap('deleteBuffer', (s, x) => { if (x) { L.buf -= B.get(x) || 0; B.delete(x); } });
  const store = (s, f, w, h, n) => { if (!s.rb) return; const b = w * h * (FMT[f] || 4) * Math.max(1, n); L.rb += b - (R.get(s.rb) || 0); R.set(s.rb, b); };
  wrap('bindRenderbuffer', (s, t, x) => { s.rb = x; });
  wrap('renderbufferStorage', (s, t, f, w, h) => store(s, f, w, h, 1));
  wrap('renderbufferStorageMultisample', (s, t, n, f, w, h) => store(s, f, w, h, n));
  wrap('deleteRenderbuffer', (s, x) => { if (x) { L.rb -= R.get(x) || 0; R.delete(x); } });
  // unpacked pictures: from being made until closed, or until nothing holds them any more
  const live = new Map(), ids = new WeakMap(), drop = k => { L.bmp -= live.get(k) || 0; live.delete(k); }, gone = new FinalizationRegistry(drop), make = window.createImageBitmap, close = ImageBitmap.prototype.close; let id = 0;
  window.createImageBitmap = async (...a) => { const m = await make.apply(window, a), b = m.width * m.height * 4; ids.set(m, ++id); live.set(id, b); L.bmp += b; gone.register(m, id); return m; };
  ImageBitmap.prototype.close = function () { const k = ids.get(this); if (k) drop(k); return close.call(this); };
};
export const TOLD = () => { const c = window.__gl, mb = v => Math.round(v / 1048576), js = (performance.memory || {}).usedJSHeapSize || 0; return 'on the card ' + mb(c.tex + c.buf + c.rb) + ' (pictures ' + mb(c.tex) + ' in ' + c.nt + ', shapes ' + mb(c.buf) + ', buffers ' + mb(c.rb) + ')  unpacked copies ' + mb(c.bmp) + '  with script ' + mb(c.tex + c.buf + c.rb + c.bmp + js) + (c.missed ? '  missed ' + c.missed : ''); };
