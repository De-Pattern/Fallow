// Pictures side by side on one sheet: node tools/pair.mjs <out.jpg> <columns> <cell width> <a.jpg> <b.jpg> ...
import sharp from 'sharp';
const [out, c, w, ...f] = process.argv.slice(2), C = +c, W = +w, H = Math.round(W * 9 / 16), n = f.length, cells = await Promise.all(f.map(p => sharp(p).resize(W, H, { fit: 'contain', background: '#0c0c0b' }).toBuffer()));
let q = 86, b; do { b = await sharp({ create: { width: C * W, height: Math.ceil(n / C) * H, channels: 3, background: '#0c0c0b' } }).composite(cells.map((input, i) => ({ input, left: i % C * W, top: Math.floor(i / C) * H }))).jpeg({ quality: q }).toBuffer(); q -= 6; } while (b.length > 395e3 && q > 30);
await sharp(b).toFile(out); console.log(out, Math.round(b.length / 1e3) + ' KB');
