// The crystal wall in the cave's hollow. One block of 28 by 16 marks is both what is seen and what is heard: the engine reads it as the owner's pressed block (docs/island/DEEP-DESIGN.md),
// and the wall's own shape and colour are drawn from the same numbers, so pressing it changes its look and its sound together. It is worked where you look: the left button held is the
// hand or the tool on the wall, the right button strikes it, E changes what is in the hand, the wheel how hard. A mark stays until it is smoothed away; nothing done to it cannot be undone.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { camera } from '../world/gfx.js';
import { addObj } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { deepOn, deepSet, deepOff, tableSend, tablePress, tablePatch, dentPress, dentPlace, GX, GY } from '../core/deep.js';
import { G, P, say } from '../game/state.js';
import { HOOKS } from '../game/input.js';
import { keysOn, KEYS } from '../game/keys.js';
import { U } from '../world/uniforms.js';
import { part, keep } from './index.js';
import * as cave from './cave.js';

// what can be in the hand, and what each needs to have been taken from the shelf. The engine's own names for the tools are carve, pull and smear
const TOOLS = [{ name: 'a bare hand', eng: null, need: null }, { name: 'the glass blade', eng: 'carve', need: 'scalpel' }, { name: 'the pressing stone', eng: 'pull', need: 'presser' }, { name: 'the felt', eng: 'smear', need: 'blur' }];
const BASE = 196, W = { d: new Float32Array(GX * GY), tools: {}, tool: 0, amt: 1, held: false, mesh: null, obj: null, sent: false, on: false, glow: 0, u: 0.5, v: 0.5, pu: 0.5, pv: 0.5, speed: 0, t: 0, pressT: 0, patchT: 0, dirty: false, ready: false, hit: new THREE.Vector3(), strikes: 0, presses: 0 };
const NX = () => Q.name === 'low' ? 56 : 112, NY = () => Q.name === 'low' ? 32 : 64;
// a mark read smoothly between the block's own points, and how steeply the marks change there (the edge of a dent)
const mark = (u, v) => { const x = Math.min(GX - 1.001, Math.max(0, u * (GX - 1))), y = Math.min(GY - 1.001, Math.max(0, v * (GY - 1))), i = x | 0, j = y | 0, fx = x - i, fy = y - j, d = W.d, a = d[j * GX + i], b = d[j * GX + i + 1], c = d[(j + 1) * GX + i], e = d[(j + 1) * GX + i + 1]; return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + e * fx) * fy; };
const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// the wall as it was found: a swollen mass melting into the rock at its edge, broken into sharp faces
const PAL = [[0.86, 0.72, 0.94], [0.7, 0.9, 0.86], [0.95, 0.78, 0.84], [0.72, 0.82, 0.96], [0.93, 0.92, 0.8]];
function shape(geo, hw, hh) { const p = geo.attributes.position, c = geo.attributes.color, nx = NX(), ny = NY(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, u = i / nx, v = 1 - j / ny, a = u * 2 - 1, b = v * 2 - 1, e0 = Math.hypot(a, b * 0.92), e = Math.min(1, e0), rim = 1 - Math.pow(e, 3.2), back = Math.max(0, e0 - 0.94) * 2.6, spike = (hash(i >> 1, j >> 1) - 0.5) * 0.3 + (hash(i * 3 + 7, j * 3 + 1) - 0.5) * 0.1, m = mark(u, v), mu = mark(Math.min(1, u + 0.03), v) - mark(Math.max(0, u - 0.03), v), mv = mark(u, Math.min(1, v + 0.05)) - mark(u, Math.max(0, v - 0.05)), edge = Math.min(1, Math.hypot(mu, mv) * 2.6);
      p.setXYZ(k, a * hw + (hash(i + 31, j) - 0.5) * 0.03 * rim, b * hh + (hash(i, j + 57) - 0.5) * 0.03 * rim, -0.06 - back + rim * (0.4 + spike) - m * 0.34 * rim);
      const q = PAL[(hash(i >> 2, j >> 2) * PAL.length) | 0], dark = (1 - 0.78 * m) * (0.5 + 0.5 * hash(i >> 1, (j >> 1) + 91)), br = 0.86 + 0.7 * edge; c.setXYZ(k, q[0] * dark * br, q[1] * dark * br, q[2] * dark * br); }
  p.needsUpdate = true; c.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); }
function make() { const H = cave.hollow(), hw = H.w / 2, hh = H.h / 2, nx = NX(), ny = NY(), geo = new THREE.PlaneGeometry(H.w, H.h, nx, ny); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((nx + 1) * (ny + 1) * 3), 3)); W.hw = hw; W.hh = hh; shape(geo, hw, hh);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.1, metalness: 0.35, emissive: new THREE.Color(0.45, 0.62, 0.9), emissiveIntensity: 0.03 }), m = new THREE.Mesh(geo, mat); glisten(mat); m.name = 'the crystal wall'; W.mesh = m; W.H = H; return m; }
// it glistens: small faces of it catch the light and let it go as the eye moves or the wall is worked, and the thin skin of it shows colours at a slant. More of both while it sounds
const GL = { wt: U.time, wg: { value: 0 } };
function glisten(mat) { mat.onBeforeCompile = sh => { sh.uniforms.wt = GL.wt; sh.uniforms.wg = GL.wg; sh.vertexShader = 'varying vec3 vWw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWw=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vWw; uniform float wt, wg;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '{ vec3 vd=normalize(cameraPosition-vWw); vec3 fn=normalize(cross(dFdx(vWw),dFdy(vWw))); if(dot(fn,vd)<0.) fn=-fn; vec3 cell=floor(vWw*36.); float h=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453); float ph=h*6.2832+dot(vd,vec3(9.,7.,5.))*11.+wt*(.5+h); float sp=pow(max(0.,sin(ph)),120.)*step(.8,h)*smoothstep(.36,.1,length(fract(vWw*36.)-.5)); float fr=pow(1.-max(0.,dot(fn,vd)),2.6); vec3 ir=.5+.5*cos(6.2832*(fr*1.3+h*.25+wt*.02+vec3(0.,.33,.67))); outgoingLight+=sp*vec3(1.,1.08,1.25)*(1.5+1.8*wg)+ir*fr*(.16+.3*wg); }\n#include <opaque_fragment>'); }; mat.customProgramCacheKey = () => 'crystal-wall'; }
const eng = () => { if (!A.ready) return false; if (!W.sent) { tableSend('wall', { heal: 0, data: Array.from(W.d), tools: W.tools }); W.sent = true; } return true; };
// the cave itself answers: a long, bright, cold room that takes in every sound made inside it while the walker is under ground
const ROOM = { dec: 7.6, bright: 0.86, shim: 0.22, pre: 0.07, lo: 260, lvl: 0.6, echo: 0, fb: 0, rf: 14, pw: 1.1 }; let roomOn = false;
function room(on) { if (!A.ready || on === roomOn) return; roomOn = on; if (on) { const c = cave.CHAMBER; post(Object.assign({ type: 'deep', op: 'room', id: 'cave', pos: [c.x, c.y + 1.8, c.z], all: 0.5 }, ROOM)); } else post({ type: 'deep', op: 'room', id: 'cave', all: 0 }); }
const _ray = new THREE.Raycaster(), _c = new THREE.Vector2(0, 0), VOICE = { form: 'enamel', driftr: 0.7, driftx: 0.8, drifty: 0.4, ringing: 0.6, fcut: -1 };
function aim() { if (!W.mesh) return false; _ray.setFromCamera(_c, camera); _ray.far = 3.4; const h = _ray.intersectObject(W.mesh, false)[0]; if (!h || !h.uv) return false; W.u = h.uv.x; W.v = h.uv.y; W.hit.copy(h.point); return true; }
const hzAt = () => BASE * Math.pow(2, -mark(W.u, W.v)), place = () => [W.hit.x, W.hit.y, W.hit.z];
function strike() { if (!eng() || !aim()) return; W.strikes++; deepOn('table', 'wallk' + (W.strikes % 3), { tab: 'wall', hz: hzAt() * 2, vel: 0.9, pos: place(), rf: 6, p: Object.assign({}, VOICE, { ringing: 1, strikex: W.u * 2 - 1, strikey: W.v * 2 - 1, striker: 0.5 }), dur: 0.09, g: 0.8, fx: ['cave', 0, 0.7] }); W.glow = Math.max(W.glow, 1); }
part({ name: 'crystal-wall', at: [cave.CHAMBER.x, cave.CHAMBER.z], r: 60, build() { W.ready = false; }, sleep() { room(false); if (W.on) { deepOff('wallv'); W.on = false; } W.sent = false; W.mesh = null; W.ready = false; },
  frame(dt, t) { W.t = t; room(!!cave.CAVE.in);
    if (!W.ready) { if (!cave.CAVE.g) return; cave.mount(make()); const H = W.H; W.obj = W.obj || addObj({ name: 'the crystal wall', mat: 'glass', size: 3, pos: new THREE.Vector3(H.pos.x, H.pos.y, H.pos.z), r: 1.9, verbs: '', far: 3.2, isle: 'crystal wall', field: () => { const n = TOOLS.filter(q => !q.need || cave.has(q.need)).length; return ['[hold LMB] ' + (W.tool ? 'press with ' + TOOLS[W.tool].name : 'play it with ' + TOOLS[0].name), '[RMB] strike', n > 1 ? '[E] or [middle button] change what is in the hand' : '', '[`] keys: play it at pitches', W.tool ? '[wheel] how hard  ' + W.amt.toFixed(1) : '']; } }); W.obj.id = 'crystalwall'; W.ready = true; }
    const near = G.target === W.obj && !G.panel, hand = near && W.held && aim(), keyed = W.keys.length > 0, on = hand || keyed; if (near) W.nearT = t; if (W.autoKeys && t - (W.nearT || 0) > 2.5) { W.autoKeys = false; if (KEYS.on) keysOn(false); W.keys.length = 0; }
    if (hand && W.tool && !KEYS.on && !G.touch && !W.autoKeys) { W.autoKeys = true; keysOn(true); say('The keys play the wall while the hand works it. ` gives them back; the middle button changes what is in the hand.', 7); }
    if (on && eng()) { const du = W.u - W.pu, dv = W.v - W.pv, sp = hand ? Math.hypot(du * W.H.w, dv * W.H.h) / Math.max(dt, 0.004) : 0; W.speed += (Math.min(1.6, sp) - W.speed) * Math.min(1, dt * 9); W.pu = W.u; W.pv = W.v; const T = hand ? TOOLS[W.tool] : TOOLS[0], kk = keyed ? W.keys[W.keys.length - 1] : null, g = keyed ? 0.3 + 0.3 * kk[1] + 0.25 * Math.min(1, W.speed / 0.8) : 0.12 + 0.55 * Math.min(1, W.speed / 0.8), hz = keyed ? BASE * Math.pow(2, kk[0] / 12) * Math.pow(2, -0.25 * mark(W.u, W.v)) : hzAt();
      if (T.eng && t - W.pressT > 0.035) { W.pressT = t; const amt = T.eng === 'smear' ? 0 : W.amt * Math.min(1, 0.25 + W.speed), xy = dentPlace(W.u, W.v); W.tools[T.eng] = xy; tablePress('wall', W.u, W.v, T.eng, amt); if (amt > 0) { dentPress(W.d, W.u, W.v, T.eng, amt); W.presses++; W.dirty = true; }
        // the felt smooths: the marks round it ease away, and the engine is told
        if (T.eng === 'smear') { const ci = W.u * (GX - 1), cj = W.v * (GY - 1); let any = false; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const d2 = ((i - ci) * (i - ci) + (j - cj) * (j - cj) * 2.2) / 16; if (d2 < 3 && W.d[j * GX + i] > 0) { W.d[j * GX + i] *= 1 - 0.16 * Math.exp(-d2) * W.amt; if (W.d[j * GX + i] < 0.004) W.d[j * GX + i] = 0; any = true; } } if (any) { W.dirty = true; if (t - W.patchT > 0.2) { W.patchT = t; tablePatch('wall', { x: 0, y: 0, w: GX, h: GY }, Array.from(W.d)); } } } }
      if (!W.on) { deepOn('table', 'wallv', { tab: 'wall', hz, vel: 0.6, pos: place(), rf: 6, p: VOICE, g, fx: ['cave', 0, 0.65] }); W.on = true; } else deepSet('wallv', { hz, g, pos: place() }); W.glow += (Math.min(1, 0.3 + W.speed) - W.glow) * Math.min(1, dt * 6); }
    else { if (W.on) { deepOff('wallv'); W.on = false; } W.speed = 0; W.pu = W.u; W.pv = W.v; W.glow *= Math.exp(-dt * 2.2); }
    if (W.dirty && W.mesh) { W.dirty = false; shape(W.mesh.geometry, W.hw, W.hh); }
    GL.wg.value = W.glow; if (W.mesh) { W.mesh.material.emissiveIntensity = 0.03 + 0.6 * W.glow; cave.WALLGLOW.p.value.set(W.hit.x || W.H.pos.x, W.hit.y || W.H.pos.y, W.hit.z || W.H.pos.z, 0.25 + 1.6 * W.glow); } } });
const nextTool = () => { for (let k = 1; k <= TOOLS.length; k++) { const i = (W.tool + k) % TOOLS.length; if (!TOOLS[i].need || cave.has(TOOLS[i].need)) { W.tool = i; break; } } say(W.tool ? 'In the hand: ' + TOOLS[W.tool].name + '.' : 'A bare hand: it plays the wall and leaves no mark.', 3); };
W.keys = [];
// the keyboard at the wall: a key held is its pitch, and it sounds for as long as the key is down; the newest key wins, and the one before comes back when it is let go
G.wallNote = (semi, vel) => { W.keys = W.keys.filter(k => k[0] !== semi); W.keys.push([semi, vel === undefined ? 0.7 : vel]); if (W.hit.lengthSq() === 0 && W.H) W.hit.set(W.H.pos.x, W.H.pos.y, W.H.pos.z); }; G.wallOff = semi => { W.keys = W.keys.filter(k => k[0] !== semi); };
HOOKS.mouse.unshift(b => { if (G.target !== W.obj || !W.obj || G.panel) return false; if (b === 1) { nextTool(); return true; } if (b === 0) { W.held = true; if (aim()) { W.pu = W.u; W.pv = W.v; } return true; } if (b === 2) { strike(); return true; } return false; });
addEventListener('mouseup', e => { if (e.button === 0) W.held = false; });
HOOKS.key.unshift(e => { if (e.code !== 'KeyE' || G.target !== W.obj || !W.obj || G.panel) return false; nextTool(); return true; });
addEventListener('wheel', e => { if (!G.started || G.panel || G.target !== W.obj || !W.obj) return; W.amt = Math.min(3, Math.max(0.2, W.amt + (e.deltaY < 0 ? 0.2 : -0.2))); }, { passive: true });
// kept with the game: the marks as bytes, where each tool was left, and what was in the hand
keep('wall', () => ({ d: Array.from(W.d, v => Math.round(v * 255)), tools: W.tools, tool: W.tool }), s => { if (!s || !s.d) return; for (let i = 0; i < W.d.length; i++) W.d[i] = (s.d[i] || 0) / 255; W.tools = s.tools || {}; W.tool = s.tool | 0; W.sent = false; W.dirty = true; });
export { W as WALL, TOOLS as WALLTOOLS, mark, strike, room as caveRoom };
