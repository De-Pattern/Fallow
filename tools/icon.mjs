// The recorder's picture as the page's and the app's icon, and the recorder itself as a model file for use on another page.
//   node tools/icon.mjs      (needs a build: it takes them from the running game)
import { open, enter } from './lib.mjs'; import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './lib.mjs';
const s = await open({}), pg = s.page; await enter(pg); await pg.waitForTimeout(2500);
const url = await pg.evaluate(() => fallow.recIcon(1024)), glb = await pg.evaluate(() => fallow.recGlb()); await s.close();
const big = Buffer.from(url.split(',')[1], 'base64'), pub = path.join(ROOT, 'public'), trimmed = await sharp(big).trim().toBuffer(), meta = await sharp(trimmed).metadata(), side = Math.round(Math.max(meta.width, meta.height) * 1.08);
const square = await sharp({ create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: trimmed, gravity: 'centre' }]).png().toBuffer();
// on a dark rounded tile, as an app icon wants; and bare, for the browser tab
const tile = async n => { const r = Math.round(n * 0.2), bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}"><defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#3a4245"/><stop offset="1" stop-color="#0d1012"/></radialGradient></defs><rect width="${n}" height="${n}" rx="${r}" fill="url(#g)"/></svg>`), fg = await sharp(square).resize(Math.round(n * 0.86), Math.round(n * 0.86)).toBuffer(); return sharp(bg).composite([{ input: fg, gravity: 'centre' }]).png().toBuffer(); };
const bare = n => sharp(square).resize(n, n).png().toBuffer();
fs.writeFileSync(path.join(pub, 'icon-512.png'), await tile(512)); fs.writeFileSync(path.join(pub, 'icon-192.png'), await tile(192)); fs.writeFileSync(path.join(pub, 'apple-touch-icon.png'), await tile(180)); fs.writeFileSync(path.join(pub, 'favicon-32.png'), await bare(32));
// an .ico is a small table and then the pictures themselves, here as PNGs
const ico = async (sizes, make) => { const imgs = await Promise.all(sizes.map(make)), head = Buffer.alloc(6 + 16 * imgs.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4); let off = head.length; imgs.forEach((b, i) => { const n = sizes[i], o = 6 + i * 16; head.writeUInt8(n >= 256 ? 0 : n, o); head.writeUInt8(n >= 256 ? 0 : n, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(off, o + 12); off += b.length; }); return Buffer.concat([head, ...imgs]); };
fs.writeFileSync(path.join(pub, 'favicon.ico'), await ico([16, 32, 48], bare)); fs.mkdirSync(path.join(ROOT, 'app'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'app', 'icon.ico'), await ico([16, 32, 48, 256], tile));
fs.mkdirSync(path.join(pub, 'card'), { recursive: true }); fs.writeFileSync(path.join(pub, 'card', 'recorder.glb'), Buffer.from(glb, 'base64'));
console.log('icons written; recorder.glb', (Buffer.from(glb, 'base64').length / 1024).toFixed(0), 'KB; picture', meta.width + 'x' + meta.height);
