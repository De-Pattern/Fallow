// The renderer, the scene, the light that is always there, and the helpers every other module builds with.
import * as THREE from 'three';
import { rnd, rr } from '../core/util.js';
import { Q } from '../core/quality.js';
import { pbr } from './assets.js';
import { worn, lite } from './worn.js';
import { OPTICS, install as opticsIn } from './optics.js';

// ---------- fog that lies in the low ground. three's linear Fog is borrowed to carry two numbers: near = density, far = how fast it thins with height.
// the walker's own light at night (the one with a reach of 16.25) is a wide shaded lamp, not a point: what is held up close to it is not burnt white while the ground stays dark
{ const k = 'float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );', c = THREE.ShaderChunk.lights_pars_begin; if (c.includes(k)) THREE.ShaderChunk.lights_pars_begin = c.replace(k, k + '\n if ( abs( cutoffDistance - 16.25 ) < 0.01 ) distanceFalloff = 1.25 / ( lightDistance * lightDistance + 4.5 );'); else console.warn('the light falloff was not found'); }
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z;\n { vec4 fw = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n fw = instanceMatrix * fw;\n #endif\n vFogW = (modelMatrix * fw).xyz; }\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying float vFogDepth; varying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  { vec3 fv = vFogW - cameraPosition; float fd = length(fv), ft = fogFar * fv.y, fi = abs(ft) > 0.001 ? (1.0 - exp(-ft)) / ft : 1.0;
    float fden = fogNear * exp(-fogFar * cameraPosition.y) * fi, ff = 1.0 - exp(-fden * fd - fogNear * fogNear * fd * fd * 0.35);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(ff, 0.0, 1.0)); }
#endif`;

opticsIn();
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(Q.pr, Math.max(1, window.devicePixelRatio || 1) * Q.pr)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = OPTICS ? THREE.BasicShadowMap : THREE.PCFShadowMap; /* basic: the bare depths, which optics.js softens itself and the mist reads */ renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.06, 900); camera.layers.enable(3); scene.fog = new THREE.Fog(0x6d7477, 0.02, 0.07);
// hemi only carries lightning now; the sky itself lights the world (see sky.js)
const hemi = new THREE.HemisphereLight(0xcfd8e0, 0x30302c, 0), sun = new THREE.DirectionalLight(0xdfe6ea, 1); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); { const sc = sun.shadow.camera; sc.left = sc.bottom = -42; sc.right = sc.top = 42; sc.near = 1; sc.far = 260; } sun.shadow.bias = OPTICS ? -0.00022 : -0.0006; sun.shadow.normalBias = OPTICS ? 0.045 : 0.06; sun.shadow.radius = 2.5;

// ---------- textures drawn in code (kept for small things the scans do not cover)
function tex(w, h, draw, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; }
const speck = (g, w, h, n, cols, s) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; g.globalAlpha = rr(0.05, 0.4); const r = rr(1, s); g.fillRect(rnd() * w, rnd() * h, r * rr(0.5, 3), r); } g.globalAlpha = 1; };
const SM = o => lite(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o)));
const D = THREE.DoubleSide;
const MAT3 = {
  wood: pbr('weathered_planks'), floorwood: pbr('old_wood_floor'), bark: pbr('bark_willow'), pinebark: pbr('pine_bark'), rust: pbr('corrugated_iron_02', { side: D }), rustflat: pbr('rusty_metal_02', { side: D }), greenrust: pbr('green_metal_rust', { side: D }),
  conc: pbr('concrete_wall_008'), concfloor: pbr('concrete_floor_worn_001'), dirtyconc: pbr('dirty_concrete'), plaster: pbr('damaged_plaster', { side: D }), brick: pbr('red_brick_plaster_patch_02'), wallpaper: pbr('decrepit_wallpaper', { side: D }), slate: pbr('roof_slates_02', { side: D }),
  stone: pbr('rock_boulder_dry'), mossrock: pbr('mossy_rock'),
  steel: SM({ color: 0x7b8184, metalness: 0.9, roughness: 0.38 }), bone: SM({ color: 0xcfc8b4, roughness: 0.6 }), flesh: SM({ color: 0x2e1717, roughness: 0.45 }), sinew: SM({ color: 0xb9a48c, roughness: 0.5 }), skin: SM({ color: 0x77695a, roughness: 0.9 }), clay: SM({ color: 0x7d5f4c, roughness: 0.8 }),
  glass: SM({ color: 0x9fb7ad, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.42 }), chitin: SM({ color: 0x33403f, roughness: 0.25, metalness: 0.7, emissive: 0x112a33, emissiveIntensity: 0.6 }), dark: SM({ color: 0x16171a, roughness: 0.9 }), fur: SM({ color: 0x4b453c, roughness: 1 }),
  cloth: SM({ color: 0x4d5148, roughness: 1, side: D }), pcb: SM({ color: 0x1f3b2c, roughness: 0.5 }), ember: new THREE.MeshBasicMaterial({ color: 0xff8a3c }),
};
MAT3.ember.color.multiplyScalar(3); // embers are brighter than white: they bloom
// what the country has done to each of them (worn.js). brk: the picture laid over itself, only where it has no direction
for (const [k, o] of Object.entries({ wood: { stain: 0.3, wear: 0.9 }, floorwood: { dust: 0.6, mir: 0.25 }, rust: { stain: 0.7, wear: 0.4 }, rustflat: { brk: 0.6, stain: 0.6, wear: 0.8 }, greenrust: { brk: 0.4, stain: 0.6, wear: 1 }, conc: { brk: 0.6, stain: 0.7, grime: 0.9 }, concfloor: { brk: 0.7, stain: 0.2, grime: 0.45, dust: 0.7, mir: 0.45, nrm: 0.8 }, dirtyconc: { brk: 0.6, stain: 0.6 }, plaster: { brk: 0.5, stain: 0.8 }, brick: { brk: 0.35, stain: 0.5, grime: 0.9 }, slate: { dust: 0.2, stain: 0.3 } })) worn(MAT3[k], o);
MAT3.metal = MAT3.rust; MAT3.pipe = MAT3.steel; MAT3.tine = MAT3.steel; MAT3.wire = MAT3.steel; MAT3.drum = MAT3.rustflat; MAT3.chain = MAT3.steel; MAT3.antler = MAT3.bone; MAT3.tendon = MAT3.sinew; MAT3.air = MAT3.bone; MAT3.earth = MAT3.stone;
const T = {}; // old canvas textures, made on demand by whoever still wants one
const mesh = (geo, mat, x, y, z, parent, sh) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = sh !== false; m.receiveShadow = true; (parent || scene).add(m); return m; };
// geometry helpers give texture coordinates in metres (one tile of a scanned surface is TILE metres), so walls of any size tile properly
const TILE = 2;
// aE: where on its face a point is and how large the face is, in metres, for what is worn at the edges (worn.js)
function box(w, h, d) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, aE = new Float32Array(96), dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; aE[i * 4] = uv.getX(i) * dims[f][0]; aE[i * 4 + 1] = uv.getY(i) * dims[f][1]; aE[i * 4 + 2] = dims[f][0]; aE[i * 4 + 3] = dims[f][1]; uv.setXY(i, uv.getX(i) * dims[f][0] / TILE, uv.getY(i) * dims[f][1] / TILE); } g.setAttribute('aE', new THREE.BufferAttribute(aE, 4)); return g; }
function cyl(r0, r1, h, s, hs, open) { const g = new THREE.CylinderGeometry(r0, r1, h, s || 10, hs || 1, !!open), uv = g.attributes.uv, c = Math.max(r0, r1) * 6.283 / TILE, v = h / TILE, side = ((s || 10) + 1) * ((hs || 1) + 1); for (let i = 0; i < side; i++) uv.setXY(i, uv.getX(i) * Math.max(c, 0.2), uv.getY(i) * Math.max(v, 0.2)); return g; }
const sph = (r, a, b) => new THREE.SphereGeometry(r, a || 12, b || 8);
// put a scanned object in the scene: sits on y, turned by ry
const place = (obj, x, y, z, ry, parent) => { obj.position.set(x, y, z); if (ry) obj.rotation.y = ry; (parent || scene).add(obj); return obj; };

// Everything under g is fixed where it stands from now on, so its place is worked out once and not every frame.
// keep: things that will still be moved by hand; skip: whole branches left alone (things that are alive).
function still(g, keep, skip) { keep = keep || []; skip = skip || []; const go = o => { if (skip.includes(o)) return; if (!keep.includes(o)) { o.updateMatrix(); o.matrixAutoUpdate = false; } for (const c of o.children) go(c); }; go(g); g.updateMatrixWorld(true); return g; }
export { still, renderer, scene, camera, hemi, sun, tex, speck, T, SM, MAT3, mesh, box, cyl, sph, place, TILE };
