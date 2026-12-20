// The iPhone app's icon: the same recorder on the same dark tile as the Windows program's, but square to the edge and with nothing see-through, since the phone
// rounds the corners itself.   node tools/ios-icon.mjs      (needs a build: the recorder is taken from the running game, as tools/icon.mjs takes it)
import { open, enter, ROOT } from './lib.mjs'; import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const s = await open({}), pg = s.page; await enter(pg); await pg.waitForTimeout(2500); const url = await pg.evaluate(() => fallow.recIcon(1024)); await s.close();
const big = Buffer.from(url.split(',')[1], 'base64'), trimmed = await sharp(big).trim().toBuffer(), meta = await sharp(trimmed).metadata(), side = Math.round(Math.max(meta.width, meta.height) * 1.08);
const square = await sharp({ create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: trimmed, gravity: 'centre' }]).png().toBuffer();
const n = 1024, bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}"><defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#3a4245"/><stop offset="1" stop-color="#0d1012"/></radialGradient></defs><rect width="${n}" height="${n}" fill="url(#g)"/></svg>`);
const fg = await sharp(square).resize(Math.round(n * 0.86), Math.round(n * 0.86)).toBuffer(), out = path.join(ROOT, 'ios', 'icon-1024.png');
fs.writeFileSync(out, await sharp(bg).composite([{ input: fg, gravity: 'centre' }]).flatten({ background: '#0d1012' }).removeAlpha().png().toBuffer()); const m = await sharp(out).metadata(); console.log('ios/icon-1024.png', m.width + 'x' + m.height, 'channels', m.channels);
