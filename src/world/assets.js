// Scanned picture assets (CC0, see assets/CREDITS.md), loaded before the world is built so everything after this can use them directly.
// If a file is missing the game still runs: a flat grey stands in for a texture, a small block for a model.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import MAN from '../../assets/manifest.json';
import { Q } from '../core/quality.js';
import { wxPatch } from './uniforms.js';
import { worn, lite } from './worn.js';

const BASE = import.meta.env.BASE_URL + 'scan/', bar = typeof document !== 'undefined' ? document.getElementById('load') : null;
let done = 0, total = 0; const failed = [];
// what is still on its way is named beside the count, with how long the wait has been, so that a slow last thing is seen to be coming and can be told apart from a stall.
// Everything is waited for: the game does not start with anything missing that could still arrive
const T0 = typeof performance !== 'undefined' ? performance.now() : 0, pending = new Map(), LOADLOG = [], show = () => { if (!bar || done >= total) return; const p = [...pending.entries()].sort((a, b) => a[1] - b[1])[0]; bar.textContent = 'loading ' + String(done).padStart(3) + ' / ' + String(total).padStart(3) + (p && done > total - 12 ? '   ' + p[0].replace(/^made /, '').replace(/_/g, ' ').slice(0, 28) + '  ' + String(Math.round((performance.now() - p[1]) / 1000)).padStart(2) + ' s' : ''); };
const tick = () => { done++; show(); }; if (bar && typeof setInterval !== 'undefined') { const iv = setInterval(() => { if (done >= total && total) clearInterval(iv); else show(); }, 500); }
const track = (p, what) => { total++; const t0 = performance.now(); pending.set(what, t0); let over = false; const end = ok => { if (over) return false; over = true; pending.delete(what); LOADLOG.push([what, Math.round(t0 - T0), Math.round(performance.now() - t0), ok]); tick(); return true; };
  return p.then(v => { end(1); return v; }, () => { end(0); failed.push(what); return null; }); };
const tl = new THREE.TextureLoader(), gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), hl = new HDRLoader();
// a small machine cannot hold every picture at once, nor at full size: there (quality low) they come in a few at a time and each is made smaller as it lands
const lim = (n => { let a = 0; const q = []; const next = () => { while (a < n && q.length) { a++; const [f, res, rej] = q.shift(); f().then(res, rej).finally(() => { a--; next(); }); } }; return f => new Promise((res, rej) => { q.push([f, res, rej]); next(); }); })(Q.load || 32), SHRUNK = { n: 0, px: 0, was: 0 };
function shrink(t, max) { const im = t && t.image; if (!im || !im.width) return t; SHRUNK.was += im.width * im.height; if (!max || Math.max(im.width, im.height) <= max) { SHRUNK.px += im.width * im.height; return t; } const k = max / Math.max(im.width, im.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); if (im.close) im.close(); c.spent = 1; t.image = c; t.needsUpdate = true; SHRUNK.n++; SHRUNK.px += c.width * c.height; return t; }
const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'];
const grey = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const FLAT = { map: grey(128, 128, 128), nor: grey(128, 128, 255), arm: grey(255, 220, 0) }; FLAT.map.colorSpace = THREE.SRGBColorSpace;
const setup = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

const TEXS = {}, MODELS = {}, HDR = {}, jobs = [];
for (const id of MAN.textures) { TEXS[id] = Object.assign({}, FLAT); for (const [m, srgb] of [['map', 1], ['nor', 0], ['arm', 0]]) jobs.push(track(lim(() => tl.loadAsync(`${BASE}tex/${id}_${m === 'map' ? 'diff' : m}.webp`)), id + ' ' + m).then(t => { if (t) TEXS[id][m] = setup(shrink(t, Q.phone && Q.tex < 1024 ? Q.tex : 0), srgb); })); }
// glass in the scans asks for a second drawing of the whole world behind it; plain see-through is enough here
// what many things in the world share (the pictures, the scans, the materials made from them): the island's sleeping parts give their memory back, but never any of these
// every picture that came with a model, so that its unpacked copy in ordinary memory can be let go once the graphics card has it (far.js: letGo)
const BITS = [], bitKey = t => [t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.colorSpace, t.flipY, t.channel, t.generateMipmaps, t.premultiplyAlpha].join(), BSRC = new Map(), bits = t => { if (!t || !t.isTexture || !t.source) return; const k = BSRC.get(t.source); if (!k) BSRC.set(t.source, new Set([bitKey(t)])); else if (k.has(bitKey(t))) return; else { k.add(bitKey(t)); return; } BITS.push({ t, at: 0 }); };
const SHARED = new WeakSet(), share = m => { if (!m || SHARED.has(m)) return m; SHARED.add(m); if (m.isMaterial) for (const k in m) if (m[k] && m[k].isTexture) { SHARED.add(m[k]); bits(m[k]); } return m; };
const KEEP = /ham_radio|sampler|reel_to_reel|bench_|headphones|candle|lighter/, tame = (g, id) => { if (Q.mtex && !KEEP.test(id || '')) { const seen = new Set(); g.scene.traverse(c => { if (!c.isMesh) return; for (const m of Array.isArray(c.material) ? c.material : [c.material]) if (m) for (const k of MAPS) { const t = m[k]; if (t && !seen.has(t)) { seen.add(t); shrink(t, Q.mtex); } } }); } g.scene.traverse(c => { if (c.isMesh && c.material && c.material.transmission > 0) { c.material.transmission = 0; c.material.transparent = true; c.material.opacity = 0.35; c.material.roughness = Math.min(c.material.roughness, 0.1); c.material.depthWrite = false; } if (c.isMesh) (Array.isArray(c.material) ? c.material : [c.material]).forEach(lite); if (c.geometry) { share(c.geometry); (Array.isArray(c.material) ? c.material : [c.material]).forEach(share); } }); return g.scene; };
// the wire of the fence came without its see-through part: between the wires its picture is black. What is black is made a hole
function holes(root) { const done = new Set(); root.traverse(c => { const m = c.isMesh && /wire/.test(c.material.name) && c.material; if (!m || done.has(m) || !m.map || !m.map.image) return; done.add(m); const im = m.map.image, v = document.createElement('canvas'); v.width = im.width; v.height = im.height; const g = v.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const q = g.getImageData(0, 0, v.width, v.height), d = q.data; for (let i = 0; i < d.length; i += 4) { const l = Math.max(d[i], d[i + 1], d[i + 2]); d[i + 3] = l < 14 ? 0 : l > 40 ? 255 : (l - 14) * 9.8; } g.putImageData(q, 0, 0); v.spent = 1; m.map.image = v; m.map.needsUpdate = true; m.transparent = true; m.alphaTest = 0.04; m.depthWrite = false; }); }
for (const id in MAN.models) jobs.push(track(lim(() => gl.loadAsync(`${BASE}models/${id}.glb`)), id).then(g => { if (g) { MODELS[id] = tame(g); if (id === 'modular_chainlink_fence') { try { holes(g.scene); } catch (e) { console.warn('the fence keeps its picture whole: its holes could not be cut', e); } } } }));
// models made for the game outside it (tools/made.mjs): the same loader, under made_<name>
// bodies sculpted anew for the remaster stand in for the files of the same name (tools/blender/folk.py and creatures.py, on the old bones where there were clips: tools/beings-reskin.mjs)
const GROWN = { figure: 'figure', figure_mirror: 'mirror', the_gleaner: 'gleaner', brown_rabbit: 'rabbit', cow_chestnut: 'cow_chestnut', cow_umber: 'cow_umber', heron: 'heron', owl: 'owl', dog_feral: 'dog_feral', crow: 'crow', lanternfish: 'lanternfish' }, fileOf = id => BASE + (GROWN[id] ? 'grown/' + GROWN[id] : 'models/made_' + id) + '.glb';
const CLIPS = {}; for (const id of (MAN.made || []).concat(MAN.whole || [])) jobs.push(track(lim(() => gl.loadAsync(fileOf(id))), 'made ' + id).then(g => { if (g) { MODELS['made_' + id] = tame(g, id); if (g.animations && g.animations.length) CLIPS['made_' + id] = g.animations; } }));
// the plain things of the fourth list are many and are not needed to begin: they come in a few at a time once the game is up, and whoever asked is told as each arrives
// what lives, and what is seen first, comes before the rest
const FIRST = ['dark_buck', 'brown_rabbit', 'plastic_sheet_01', 'plastic_sheet_02', 'plastic_sheet_03', 'vine', 'washing_machine', 'kettle', 'stone', 'boulder', 'long_bone', 'tyre'];
const LATE = { list: (l => FIRST.filter(k => l.includes(k)).concat(l.filter(k => !FIRST.includes(k))))(MAN.props || []), got: 0, fns: [], on: 0 };
function lateModels(fn) { LATE.fns.push(fn); for (const id of MAN.props || []) if (MODELS['made_' + id]) fn(id); if (LATE.on) return; LATE.on = 1; const next = () => { const id = LATE.list.shift(); if (!id) return; gl.loadAsync(fileOf(id)).then(g => { MODELS['made_' + id] = tame(g, id); if (g.animations && g.animations.length) CLIPS['made_' + id] = g.animations; LATE.got++; for (const f of LATE.fns) { try { f(id); } catch (e) { console.warn('made ' + id, e); } } }, () => { LATE.got++; }).then(() => setTimeout(next, 30)); }; for (let i = 0; i < 3; i++) next(); }
// the island's models (listed under "isle" in the manifest) are never fetched until something asks for them by name; so may any other made model be asked for early. Resolves to the model, or to null if there is no such file listed
const ASKED = new Map(), isIsle = id => (MAN.isle || []).includes(id), listed = id => ['isle', 'props', 'made', 'whole', 'site'].some(k => (MAN[k] || []).includes(id));
function askModel(id, tries = 2) { const k = 'made_' + id; if (MODELS[k] || !listed(id)) return Promise.resolve(MODELS[k] || null); if (ASKED.has(id)) return ASKED.get(id); const i = LATE.list.indexOf(id); if (i >= 0) LATE.list.splice(i, 1);
  const p = lim(() => gl.loadAsync(fileOf(id))).then(g => { if (MODELS[k]) return MODELS[k]; MODELS[k] = tame(g, id); if (g.animations && g.animations.length) CLIPS[k] = g.animations; if (i >= 0) { LATE.got++; for (const f of LATE.fns) { try { f(id); } catch (e) { console.warn('made ' + id, e); } } } return MODELS[k]; }).catch(async e => { if (tries > 0) { await new Promise(r => setTimeout(r, 1500)); ASKED.delete(id); return askModel(id, tries - 1); } console.warn('made ' + id + ' did not come', e); return null; }); ASKED.set(id, p); return p; }
for (const id of MAN.hdris) jobs.push(track(lim(() => hl.loadAsync(`${BASE}hdr/${id}.hdr`)), id).then(t => { if (t) { t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping; HDR[id] = t; } }));
// ground layers are packed into two array textures: colour with height in alpha, and normal.xy with roughness and occlusion
const GS = Q.tex, GROUND = { n: MAN.ground.length, ids: MAN.ground, alb: null, nrm: null };
// a ground picture read into numbers. The quick way first; where a browser lacks a part of it or it fails, the plain way: an image element and an ordinary canvas
const pixels = async url => { try { const im = await createImageBitmap(await (await fetch(url)).blob()), c = new OffscreenCanvas(GS, GS), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, GS, GS); const d = g.getImageData(0, 0, GS, GS).data; if (im.close) im.close(); return d; } catch (e) { const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }), c = document.createElement('canvas'); c.width = c.height = GS; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, GS, GS); return g.getImageData(0, 0, GS, GS).data; } };
{ const n = GROUND.n, alb = new Uint8Array(GS * GS * 4 * n), nrm = new Uint8Array(GS * GS * 4 * n); alb.fill(128); nrm.fill(128);
  MAN.ground.forEach((id, L) => { const o = L * GS * GS * 4, put = (m, fn) => jobs.push(track(lim(() => pixels(`${BASE}tex/${id}_${m}.webp`)), id + ' ' + m).then(d => { if (d) fn(d); }));
    put('diff', d => { for (let i = 0; i < GS * GS; i++) { alb[o + i * 4] = d[i * 4]; alb[o + i * 4 + 1] = d[i * 4 + 1]; alb[o + i * 4 + 2] = d[i * 4 + 2]; } }); put('disp', d => { for (let i = 0; i < GS * GS; i++) alb[o + i * 4 + 3] = d[i * 4]; });
    put('nor', d => { for (let i = 0; i < GS * GS; i++) { nrm[o + i * 4] = d[i * 4]; nrm[o + i * 4 + 1] = d[i * 4 + 1]; } }); put('arm', d => { for (let i = 0; i < GS * GS; i++) { nrm[o + i * 4 + 2] = d[i * 4 + 1]; nrm[o + i * 4 + 3] = d[i * 4]; } }); });
  const mk = (data, srgb) => { const t = new THREE.DataArrayTexture(data, GS, GS, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Q.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  GROUND.alb = mk(alb, 1); GROUND.nrm = mk(nrm, 0); }
await Promise.all(jobs); GROUND.alb.needsUpdate = true; GROUND.nrm.needsUpdate = true;
if (failed.length) console.warn('assets missing:', failed.join(', '));
const LOADED = { n: total, at: typeof performance !== 'undefined' ? performance.now() : 0 }; if (bar) bar.textContent = 'loaded ' + String(total).padStart(3) + ' / ' + String(total).padStart(3) + '   wait: building the country';

// a scanned surface as a material. rep: metres per tile is handled by the geometry helpers; rep here multiplies it.
const mats = new Map();
function pbr(id, o) { o = o || {}; const key = id + JSON.stringify(o); if (mats.has(key)) return mats.get(key); const t = TEXS[id] || FLAT, rep = o.rep || 1, cl = x => { if (rep === 1 && !o.rot) return x; const c = x.clone(); c.repeat.set(rep, rep); if (o.rot) c.rotation = o.rot; c.needsUpdate = true; return c; };
  const m = new THREE.MeshStandardMaterial({ map: cl(t.map), normalMap: cl(t.nor), roughnessMap: cl(t.arm), metalnessMap: cl(t.arm), aoMap: cl(t.arm), roughness: o.rough === undefined ? 1 : o.rough, metalness: o.metal === undefined ? 1 : o.metal, color: o.color === undefined ? 0xffffff : o.color, side: o.side || THREE.FrontSide });
  if (o.nscale) m.normalScale.set(o.nscale, o.nscale); if (o.env !== undefined) m.envMapIntensity = o.env; if (o.wx) wxPatch(m); m.userData.scan = id; mats.set(key, share(m)); return m; }
// a scanned object, cloned so it can be placed more than once. Returns a Group; meshes cast and take shadow. wx: it stands in the weather.
const wxm = new Map(), wxOf = m => { if (!wxm.has(m)) wxm.set(m, share(wxPatch(m.clone()))); return wxm.get(m); };
function model(id, o) { o = o || {}; const src = MODELS[id]; let g; if (src) { g = src.clone(true); } else { g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x777777 }))); }
  g.traverse(c => { if (c.isMesh) { c.castShadow = o.shadow !== false; c.receiveShadow = true; if (o.wx) c.material = wxOf(c.material); } }); if (o.s) g.scale.multiplyScalar(o.s); return g; }
// scanned geometry arrives quantised to integers; turn an attribute back into plain floats before moving it about
const toFloat = a => { const n = a.count, k = a.itemSize, arr = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) arr[i * k + j] = a.getComponent(i, j); return new THREE.BufferAttribute(arr, k); };
// the meshes inside a scanned object, each with its geometry moved into the object's own space (for instancing and for baking cards)
function parts(id) { const src = MODELS[id], out = []; if (!src) return out; src.updateMatrixWorld(true); src.traverse(c => { if (c.isMesh) { const geo = c.geometry.clone(); for (const k of ['position', 'normal', 'uv']) if (geo.attributes[k]) geo.setAttribute(k, toFloat(geo.attributes[k])); geo.applyMatrix4(c.matrixWorld); geo.computeBoundingBox(); out.push({ name: c.name, grp: c.parent && c.parent !== src && c.parent.children.length > 1 ? c.parent.name || c.parent.uuid : c.name || c.uuid, geo, mat: c.material, box: geo.boundingBox.clone() }); } }); return out; }

// part of a scanned set (or all of it), stood on the origin: pick is a RegExp on the names (a thing of several materials comes in as several meshes under a group: the group has the thing's name). env: how much sky reaches it (indoors: little). wx: it stands in the weather.
const PROPMISS = []; const props = new Map(), dims = new Map(), dimOf = (m, e) => { const k = m.uuid + e; if (!dims.has(k)) { const c = m.clone(); c.envMapIntensity = e; worn(c, { grime: 0.35, wear: 0, dust: 0.45, stain: 0.1, nrm: 0.25 }); dims.set(k, share(c)); } return dims.get(k); };
function prop(id, pick, o) { o = o || {}; const key = id + '|' + (pick ? pick.source : ''); let e = props.get(key);
  if (!e) { const ps = parts(id).filter(p => !pick || pick.test(p.name) || pick.test(p.grp)), b = new THREE.Box3(); ps.forEach(p => b.union(p.box)); if (ps.length) { const c = b.getCenter(new THREE.Vector3()); for (const p of ps) { p.geo.translate(-c.x, -b.min.y, -c.z); share(p.geo); } } e = { ps, size: ps.length ? b.getSize(new THREE.Vector3()) : new THREE.Vector3(0.4, 0.4, 0.4) }; props.set(key, e); }
  const g = new THREE.Group(); if (!e.ps.length && !PROPMISS.includes(key)) PROPMISS.push(key); if (!e.ps.length) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4).translate(0, 0.2, 0), new THREE.MeshStandardMaterial({ color: 0x777777 })));
  for (const p of e.ps) { const m = new THREE.Mesh(p.geo, o.wx ? wxOf(p.mat) : o.env !== undefined ? dimOf(p.mat, o.env) : p.mat); m.castShadow = o.shadow !== false; m.receiveShadow = true; g.add(m); }
  g.userData.size = e.size; if (o.s) g.scale.setScalar(o.s); return g; }
// the size of a scanned object as it comes
function sizeOf(id) { const b = new THREE.Box3(); if (MODELS[id]) b.setFromObject(MODELS[id]); return b; }

export { BITS, BSRC, SHARED, share, askModel, isIsle, PROPMISS, LOADED, LOADLOG, SHRUNK, LATE, lateModels, TEXS, MODELS, CLIPS, HDR, GROUND, pbr, model, parts, prop, sizeOf, wxOf, failed as assetsFailed };
