// Fetches the CC0 picture assets named in assets/manifest.json from Poly Haven, shrinks them, and writes them to public/scan/
// with one line each in assets/CREDITS.md. Originals are kept in a cache outside the repo. Sound is never fetched: nothing is sampled.
// usage: node tools/assets.mjs [--only=id,id] [--force]
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, simplify, prune, textureCompress, meshopt, flatten, join } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { ROOT } from './lib.mjs';
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/manifest.json'), 'utf8')), OUT = path.join(ROOT, 'public/scan'), CACHE = process.env.FALLOW_ASSET_CACHE || path.join(os.tmpdir(), 'fallow-asset-cache');
const flag = n => process.argv.find(a => a.startsWith('--' + n)), only = flag('only') ? flag('only').split('=')[1].split(',') : null, force = !!flag('force');
for (const d of ['tex', 'hdr', 'models']) fs.mkdirSync(path.join(OUT, d), { recursive: true }); fs.mkdirSync(CACHE, { recursive: true });
const UA = { 'user-agent': 'fallow-asset-fetch' };
async function get(url, file) { if (fs.existsSync(file) && fs.statSync(file).size > 0) return file; fs.mkdirSync(path.dirname(file), { recursive: true }); for (let k = 0; k < 4; k++) { try { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(r.status + ' ' + url); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return file; } catch (e) { if (k === 3) throw e; await new Promise(r => setTimeout(r, 1500 * (k + 1))); } } }
const files = async id => JSON.parse(fs.readFileSync(await get('https://api.polyhaven.com/files/' + id, path.join(CACHE, 'api', id + '.json')), 'utf8'));
const pick = (o, names) => { for (const k of Object.keys(o)) if (names.includes(k.toLowerCase())) return o[k]; return null; };
const kb = f => (fs.statSync(f).size / 1024).toFixed(0).padStart(6) + ' kB';
const credits = [];
async function texture(id, ground) {
  const f = await files(id), maps = { diff: ['diffuse', 'diff', 'color', 'col', 'col_1', 'coll1'], nor: ['nor_gl'], arm: ['arm'] }; if (ground) maps.disp = ['displacement', 'disp', 'height']; const made = [];
  for (const m in maps) { const out = path.join(OUT, 'tex', `${id}_${m}.webp`); if (!force && fs.existsSync(out)) { made.push(path.basename(out)); continue; } const e = pick(f, maps[m]); if (!e) { console.log('  (no ' + m + ' map for ' + id + ')'); continue; } const src = e['1k'].jpg || e['1k'].png, raw = await get(src.url, path.join(CACHE, 'tex', path.basename(src.url)));
    await sharp(raw).resize(1024, 1024).webp({ quality: m === 'nor' ? 90 : m === 'diff' ? 84 : 80 }).toFile(out); made.push(path.basename(out)); }
  credits.push([id, ground ? 'ground texture' : 'texture', 'tex/' + made.join(', '), '1K maps recompressed to WebP']); console.log('tex   ', id.padEnd(30), made.length, 'maps');
}
async function hdri(id) { const f = await files(id), out = path.join(OUT, 'hdr', id + '.hdr'); if (force || !fs.existsSync(out)) fs.copyFileSync(await get(f.hdri['1k'].hdr.url, path.join(CACHE, 'hdr', id + '_1k.hdr')), out); credits.push([id, 'HDRI sky', 'hdr/' + id + '.hdr', '1K Radiance file, unchanged']); console.log('hdr   ', id.padEnd(30), kb(out)); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const tris = doc => { let n = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) n += (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3; return Math.round(n); };
async function model(id, target) {
  const out = path.join(OUT, 'models', id + '.glb'); if (!force && fs.existsSync(out)) { const d = await io.read(out); credits.push([id, 'model', 'models/' + id + '.glb', `${tris(d)} triangles, 1K textures as WebP, meshopt-compressed`]); return; }
  const f = await files(id), g = f.gltf['1k'].gltf, dir = path.join(CACHE, 'models', id), main = await get(g.url, path.join(dir, path.basename(g.url))); for (const rel in g.include) await get(g.include[rel].url, path.join(dir, rel));
  const doc = await io.read(main), before = tris(doc); await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
  // cut-out leaves: Poly Haven ships the alpha as its own map; put it into the colour texture so the cut-outs work
  let alpha = 0; for (const mat of doc.getRoot().listMaterials()) { if (mat.getAlphaMode() === 'OPAQUE') continue; const t = mat.getBaseColorTexture(); if (!t) continue; const base = path.basename(t.getURI() || '').replace(id + '_', '').replace(/_?diff_1k\.jpg$/i, '');
    const key = Object.keys(f).find(k => k.toLowerCase() === (base ? base + '_alpha' : 'alpha')); if (!key) continue; const araw = await get(f[key]['1k'].jpg.url, path.join(dir, 'alpha_' + path.basename(f[key]['1k'].jpg.url)));
    const { data: rgb, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), al = await sharp(araw).resize(info.width, info.height).greyscale().raw().toBuffer(), px = Buffer.alloc(info.width * info.height * 4);
    for (let i = 0; i < info.width * info.height; i++) { px[i * 4] = rgb[i * 3]; px[i * 4 + 1] = rgb[i * 3 + 1]; px[i * 4 + 2] = rgb[i * 3 + 2]; px[i * 4 + 3] = al[i]; }
    t.setImage(await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer()).setMimeType('image/png'); alpha++; }
  await doc.transform(dedup(), weld());
  if (before > target * 1.1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: 0.12, lockBorder: false }));
  await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 84 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(out, doc); const after = tris(await io.read(out)); credits.push([id, 'model', 'models/' + id + '.glb', `${after} triangles (scan: ${before}), 1K textures as WebP, meshopt-compressed`]); if (alpha) console.log('       alpha merged into', alpha, 'material(s)'); console.log('model ', id.padEnd(30), String(before).padStart(8), '->', String(after).padStart(6), 'tris', kb(out));
}
const want = id => !only || only.includes(id), fails = [];
const run = async (fn, ...a) => { try { await fn(...a); } catch (e) { fails.push(a[0] + ': ' + e.message); console.log('FAILED', a[0], e.message); } };
for (const id of MAN.ground) if (want(id)) await run(texture, id, true);
for (const id of MAN.textures) if (want(id)) await run(texture, id, false);
for (const id of MAN.hdris) if (want(id)) await run(hdri, id);
for (const id in MAN.models) if (want(id)) await run(model, id, MAN.models[id]);
if (!only) { credits.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
  fs.writeFileSync(path.join(ROOT, 'assets/CREDITS.md'), `# Picture assets\n\nEvery file under \`public/scan/\` is listed here. All of it comes from Poly Haven (https://polyhaven.com) and is licensed **CC0 1.0** (public domain): https://polyhaven.com/license\nNo sound is taken from anywhere: all sound is synthesized in \`src/engine.js\`.\n\nThe files are produced by \`node tools/assets.mjs\` from \`assets/manifest.json\`.\n\n| asset | kind | source | files in public/scan | what was done |\n|---|---|---|---|---|\n` + credits.map(c => `| ${c[0]} | ${c[1]} | https://polyhaven.com/a/${c[0]} | ${c[2]} | ${c[3]} |`).join('\n') + '\n'); }
let total = 0; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else total += fs.statSync(p).size; } }; walk(OUT);
console.log('public/scan total', (total / 1048576).toFixed(1), 'MB;', credits.length, 'assets;', fails.length, 'failed', fails);
