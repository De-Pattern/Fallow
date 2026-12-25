// What somebody left behind in the upper offices: the poem on a desk, picked up with E and held up to be read, and the eight things sprayed on the walls (tools/graffiti.py paints both pictures).
//   GRAF              which picture is on which wall: [floor, the wall's face, the middle along it, how high, which way it faces, picture, size]
//   page(o, take)     o is the thing on the desk; take(true) takes the sheet off the desk, take(false) lays it back
//   pageFrame(dt, t, inside)
import * as THREE from 'three';
import { A } from '../core/audio.js';
import { G, P } from '../game/state.js';
import { HOOKS } from '../game/input.js';
import { camera } from '../world/gfx.js';
import { makeHand } from '../game/handrig.js';
import { rustle, clock } from './officework.js';
import * as lamps from './lamps.js';

const V3 = THREE.Vector3, W = 0.21, H = 0.297, BASE = import.meta.env.BASE_URL + 'scan/grown/', TEX = {};
const picOf = k => TEX[k] || (TEX[k] = (() => { const t = new THREE.TextureLoader().load(BASE + k + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })());
// which pictures there are, in the order they are painted
const PIC = { leave: 0, behind: 1, cloak: 2, three: 3, ring: 4, eye: 5, marks: 6, coil: 7 };
// a wall is 'x' (it runs across the building: x is its face, the picture's middle at z) or 'z' (along it: z is its face, the middle at x); to: which way it looks
const GRAF = [
  { s: 2, on: 'z', at: 1.062, mid: 11.32, y: 1.38, to: 1, pic: 'behind', k: 1.9 },
  { s: 2, on: 'x', at: 6.76, mid: 4.7, y: 1.42, to: 1, pic: 'ring', k: 1.8 },
  { s: 2, on: 'x', at: 2.96, mid: 5.0, y: 1.16, to: 1, pic: 'cloak', k: 2.3 },
  { s: 2, on: 'x', at: -8.66, mid: -4.4, y: 1.45, to: -1, pic: 'leave', k: 2.2 },
  { s: 2, on: 'x', at: -4.74, mid: -4.5, y: 1.40, to: 1, pic: 'marks', k: 1.9 },
  { s: 1, on: 'x', at: -4.74, mid: -4.6, y: 1.18, to: 1, pic: 'three', k: 2.3 },
  { s: 1, on: 'x', at: 6.76, mid: 4.6, y: 1.40, to: 1, pic: 'eye', k: 2.0 },
  { s: 1, on: 'x', at: -8.54, mid: -4.6, y: 1.36, to: 1, pic: 'coil', k: 1.9 }];
// the shape for one: cut into cells for the light, its corner of the picture, and the matrix that puts it on its wall
function grafShape(q, low) { const g = new THREE.PlaneGeometry(q.k, q.k, low ? 5 : 9, low ? 5 : 9), u = g.attributes.uv, n = PIC[q.pic], X = n % 4, Y = 1 - (n >> 2); for (let i = 0; i < u.count; i++) u.setXY(i, (X + u.getX(i)) / 4, (Y + u.getY(i)) / 2);
  const M = new THREE.Matrix4().makeRotationY(q.on === 'x' ? q.to * Math.PI / 2 : q.to > 0 ? 0 : Math.PI), off = q.at + q.to * 0.004; return [g, M.setPosition(q.on === 'x' ? off : q.mid, q.y, q.on === 'x' ? q.mid : off)]; }

// ---------- the page
const S = { o: null, up: 0, k: 0, g: null, n: 0 };
function page(o, take) { S.o = o; S.take = take; S.up = 0; S.k = 0; if (S.g) S.g.visible = false; o.use = () => { if (S.up) down(); else lift(); }; Object.defineProperty(o, 'useName', { configurable: true, get: () => S.up ? 'put it back' : 'pick it up and read it' }); }
function lift() { if (G.phoneUp) return; hold(); S.up = 1; S.n++; G.phoneUp = G.reading = 1; S.take(true); if (A.ready) rustle(clock() + 0.02, S.o.pos.toArray(), 0.5, 0.4); }
function down() { if (!S.up) return; S.up = 0; G.phoneUp = G.reading = 0; S.back = 0.22; if (A.ready) rustle(clock() + 0.02, S.o.pos.toArray(), 0.35, 0.3); }
function hold() { if (S.g) return; const g = S.g = new THREE.Group(), q = new THREE.PlaneGeometry(W, H, 20, 28), p = q.attributes.position, t = picOf('poem');
  // folded in three once, and bent a little the other way by being held at the bottom
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), f = Math.abs(((y / H + 0.5) * 3 + 0.0) % 1 - 0.5); p.setZ(i, 0.0022 * (f - 0.25) - 0.16 * x * x - 0.05 * Math.max(0, y) * Math.max(0, y)); } q.computeVertexNormals();
  const m = S.sheet = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.30, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.8 })); m.frustumCulled = false; g.add(m); lamps.litAll(m); const hd = S.hand = makeHand(1); if (hd) { g.add(hd.g); hd.set('grip'); } g.visible = false; g.name = 'the page in the hand'; camera.add(g); }
const _x = new V3(), _y = new V3(), _z = new V3(), M = new THREE.Matrix4(), QH = new THREE.Quaternion(), WR = new V3(), ELB = new V3(0.40, -0.66, -0.02);
function pageFrame(dt, t, inside) { if (!S.o) return; if (S.up && (!inside || Math.hypot(P.x - S.o.pos.x, P.z - S.o.pos.z) > 4.5)) down(); if (S.back > 0) { S.back -= dt; if (S.back <= 0) S.take(false); } S.k += (S.up - S.k) * (1 - Math.exp(-dt * 8)); if (!S.g) return; S.g.visible = S.k > 0.02 && !G.panel && !G.photo; if (!S.g.visible) return;
  // as near as shows all of it, whatever the shape of the screen
  const h = Math.tan(camera.fov * Math.PI / 360), d = Math.max(H / 2 / h / 0.90, W / 2 / (h * camera.aspect) / 0.94), e = 1 - S.k; S.sheet.position.set(0.0014 * Math.sin(t * 0.8), 0.0016 * Math.sin(t * 1.1) - e * 0.42, -d); S.sheet.rotation.set(-0.05 - e * 0.9, 0.03 + 0.006 * Math.sin(t * 0.6), 0.008 * Math.sin(t * 0.7) - 0.012);
  if (S.hand) { _x.set(0, -1, 0); _y.set(0.5, 0, -0.866); _z.crossVectors(_x, _y); M.makeBasis(_x, _y, _z); QH.setFromRotationMatrix(M); WR.set(W * 0.40, -H / 2 - 0.045, -0.030).add(S.sheet.position); S.hand.aim(WR, QH, ELB); S.hand.set('grip'); S.hand.update(dt, t); } }
HOOKS.key.unshift(e => { if (!S.up || G.panel || e.code !== 'KeyE' || e.repeat) return false; down(); return true; });
export { GRAF, grafShape, picOf, page, pageFrame, S as PAGE };
