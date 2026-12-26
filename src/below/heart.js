// What came down here before him and was kept: an oil lamp, a tape machine that has never stopped, bottles, a chair, a wheel. The roots have gone over each of them and into it. And the one great
// root that goes up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addObj } from '../world/things.js';
import { prop, MODELS } from '../world/assets.js';
import { rayGrid } from '../island/raygrid.js';
import { A, post } from '../core/audio.js';
import { G, say } from '../game/state.js';
import { coldOn, coldOff, coldSet } from '../core/cold.js';
import { HEART, SHAFT, floorY, clamp } from './plan.js';
import { cast } from './rock.js';
import { V3, Bundle } from './strand.js';
import { over } from './growth.js';
import { darkOf, rootMat } from './skin.js';
import { PLAY } from './play.js';
import { STALK, settle } from './stalk.js';
import { climb } from './way.js';

const H = { list: [], cords: [], tape: null, lit: null, hiss: 0 };
// id, name, mat, size; angle round the heart, how far out, how high, how it is turned, how big, how many threads
const KEPT = [['vintage_oil_lamp', 'an oil lamp, with roots through its glass', 'glass', 0.5, 0.9, 1.0, 1.22, [0.12, 0.6, -0.16], 1, 26, 'srt'], ['portable_cassette_player', 'a tape machine, half swallowed', 'plastic', 0.5, 2.5, 1.02, 1.05, [0.35, -0.7, 0.1], 1.25, 24, 'sr'],
  ['painted_wooden_chair_02', 'a chair the floor has begun on', 'wood', 1.5, 4.0, 3.5, -0.2, [0.22, 1.1, 0.16], 1, 34, 'sr'], ['wine_bottles_01', 'bottles, grown over', 'glass', 0.45, 5.35, 3.4, -0.05, [0.1, 0.3, 0.12], 1, 30, 'sr'], ['made_wagon_wheel', 'a wheel, held in the wall', 'wood', 1.8, 3.1, 4.35, 0.75, [0.1, 0, 0.1], 1, 30, 'sr']];
function world(m) { const gs = []; m.updateMatrixWorld(true); const inv = m.matrixWorld.clone().invert(); m.traverse(c => { if (!c.isMesh) return; const g = new THREE.BufferGeometry(), p = c.geometry.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i); a[i * 3 + 1] = p.getY(i); a[i * 3 + 2] = p.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(c.geometry.index ? c.geometry.index.clone() : null); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); gs.push(g.index ? g.toNonIndexed() : g); }); return mergeGeometries(gs, false); }
async function start(parent, at, few, rest) { const fy = floorY(HEART.x, HEART.z), b = new Bundle(); let k = 0; for (const [id, name, mat, size, ang, out, hi, rot, sc, th, verbs] of KEPT) { k++; if (!MODELS[id]) continue; const g = prop(id, null, { shadow: false }); if (!g.children.length) continue; g.traverse(c => { if (c.isMesh) { c.material = darkOf(c.material, 1); c.castShadow = c.receiveShadow = false; } }); let x = HEART.x + Math.cos(ang) * out, z = HEART.z + Math.sin(ang) * out; if (id === 'made_wagon_wheel') { const h = cast([HEART.x + Math.cos(ang) * 2, fy + 1.4, HEART.z + Math.sin(ang) * 2], [Math.cos(ang), 0, Math.sin(ang)], 6); if (h) { x = h.p[0] - Math.cos(ang) * 0.12; z = h.p[2] - Math.sin(ang) * 0.12; } }
    const y = hi < 0.3 ? floorY(x, z) + hi : fy + hi; g.scale.setScalar(sc); g.rotation.set(rot[0], id === 'made_wagon_wheel' ? -ang + Math.PI / 2 : rot[1] - ang, rot[2], 'YXZ'); g.position.set(x, y, z); parent.add(g); g.updateMatrixWorld(true); const s = g.userData.size, lm = new THREE.Matrix4().compose(g.position, g.quaternion, g.scale);
    // each thread is let down onto the thing itself, then goes on to what it came from
    const geo = world(g), hit = rayGrid(geo, Math.max(0.03, Math.max(s.x, s.y, s.z) / 14)), to = e => { const T = new V3(HEART.x, fy + 1.1, HEART.z), d = out < 2 ? T.clone().sub(e).setY(0) : e.clone().sub(T).setY(-0.5); if (out < 2) return e.clone().add(d.setLength(Math.max(0.2, Math.hypot(e.x - T.x, e.z - T.z) - 0.36))).add(new V3(0, -0.12 + 0.3 * Math.random(), 0)); const h = cast([e.x, e.y + 0.05, e.z], d.normalize().toArray(), 3); return h ? new V3(...h.p) : null; }; if (hit) over(b, hit, s, lm, few ? Math.ceil(th / 2) : th, Math.max(0.0016, Math.min(0.0085, Math.max(s.x, s.y, s.z) * 0.0085)), 200 + k * 17, { to }); geo.dispose();
    const c = new V3(0, s.y * 0.5, 0).applyMatrix4(lm), o = addObj({ own: 'bur-h' + k, name, mat, size, pos: c.clone().add(new V3(at.x, at.y, at.z)), r: Math.max(0.2, Math.max(s.x, s.y, s.z) * 0.4 * sc), far: 3, verbs, pri: 0.35, d: { ring: 0.55 } }); PLAY.list.push(o); H.list.push(o); if (id === 'vintage_oil_lamp') H.lamp = o; if (id === 'portable_cassette_player') { H.tape = o; o.field = () => ['[E] press the key that is still up', '[LMB] knock', '[RMB] scrape']; o.use = wind; } if (rest.due()) await rest(); }
  const m = b.mesh(rootMat(), 'burrow-root'); if (m) parent.add(m); H.mesh = m; if (H.lamp) ember(parent, H.lamp, at);
  const T = [SHAFT.x - 0.15, fy + 1.75, SHAFT.z + 0.25], up = addObj({ own: 'bur-up', name: 'the great root, going up', mat: 'livewood', size: 2.6, pos: new V3(T[0] + at.x, T[1] + at.y, T[2] + at.z), r: 0.55, far: 3, verbs: 'sr', pri: 0.55, lookDown: 0, field: () => ['[E] climb it', '[LMB] strike', '[RMB] scrape'], use: () => climb() }); PLAY.list.push(up); H.up = up; }
// the lamp has a coal of light left in its wick, that goes by itself
function ember(parent, o, at) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: dot() })); s.position.set(o.pos.x - at.x, o.pos.y - at.y - 0.02, o.pos.z - at.z); s.scale.setScalar(0.16); s.name = 'burrow-ember'; parent.add(s); H.lit = s; }
let DOT = null; function dot() { if (DOT) return DOT; const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(0.12, 'rgba(255,170,80,.8)'); g.addColorStop(0.45, 'rgba(255,110,40,.16)'); g.addColorStop(1, 'rgba(255,90,20,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return DOT = new THREE.CanvasTexture(c); }
// it has been recording him: the last of what he did, through a worn tape, a little slow
function wind(o) { const ago = Math.min(26, Math.max(3, (performance.now() - (PLAY.last || 0)) / 1000 + 1.5)), p = [o.pos.x, o.pos.y, o.pos.z]; if (A.ready) { post({ type: 'strike', key: o.id, d: Object.assign({}, o.d, { p }), vel: 0.4, hard: 0.8 }); setTimeout(() => coldOn('echo', 'burtape', { pos: p, rf: 3, g: 2.2, p: { back: ago, len: Math.min(ago - 0.4, 7), rate: 0.92, lp: 2300, hp: 260, wow: 0.022, fade: 0.05 } }), 260); } say(PLAY.last ? 'It has been recording. That was you.' : 'It has been recording. There is only the hiss.', 6); return true; }
// ---------- the cords of the heart. Enough different ones close together, and what is down here takes up the note
PLAY.onCord = s => { const now = performance.now(); H.cords = H.cords.filter(c => now - c[1] < 45000 && c[0] !== s.id); H.cords.push([s.id, now]); if (!STALK.settled && H.cords.length >= 5) settle(); };
function frame(dt, t, dh) { if (H.lit) { H.lit.material.opacity = 0.34 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 2.9) + 0.06 * Math.sin(t * 19); H.lit.visible = dh < 16; } const near = dh < 13; if (H.tape && A.ready) { if (near && !H.hiss) { H.hiss = 1; const p = H.tape.pos; coldOn('static', 'burhiss', { pos: [p.x, p.y, p.z], rf: 1.5, g: 0.11, p: { hiss: 0.6, tone: 3100, crackle: 1.4, buzz: 0.05, hz: 50, rumble: 0.12, swell: 0.4 } }); } else if (!near && H.hiss) { H.hiss = 0; coldOff('burhiss', 0.6); } } if (H.up) H.up.pri = G.target === H.up ? 0.6 : 0.5; void clamp; void coldSet; }
function stop() { if (H.hiss) { H.hiss = 0; coldOff('burhiss', 0.3); } if (H.lit) { H.lit.material.dispose(); } H.list = []; H.tape = H.lamp = H.lit = H.up = H.mesh = null; H.cords = []; }
export { H as KEEP, start, frame, stop };
