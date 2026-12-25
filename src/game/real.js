// M18: things as they are. Stones that are stones and not twelve-sided dice; bottles, jars, pots and cans turned on a wheel with a wall
// and a lip; branches that bend and have knots. Things struck move as struck things do: a small thing rocks on where it sits, a hung
// thing swings from where it hangs, a string is seen to shake. The fire has flames with body, sparks that go where the wind goes, and
// smoke. Soft ground and snow keep where you trod (ground.js).
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { FOOT } from '../world/ground.js';
import { scene } from '../world/gfx.js';
import { U } from '../world/uniforms.js';
import { objs } from '../world/things.js';
import { G, P } from './state.js';
import { HOOKS } from './input.js';
import { CAMP, FIRE_K } from './camp.js';
import { loft } from './creature.js';
import { makeFlame } from './flame.js';
import { Q } from '../core/quality.js';

const RL = { shaped: {}, kicks: 0, prints: 0, moving: [] }, hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const vn3 = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), L(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v), L(L(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), L(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w); };
// ---------- shapes
// a stone: a ball pushed in and out by three sizes of unevenness, with one or two flats knocked off it
function rock(bb, seed) { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, cut = new THREE.Vector3(hash(seed, 1, 2) - 0.5, hash(seed, 3, 4) * 0.6 + 0.2, hash(seed, 5, 6) - 0.5).normalize(), cut2 = new THREE.Vector3(hash(seed, 7, 2) - 0.5, -0.3, hash(seed, 9, 6) - 0.5).normalize(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = 0.78 + 0.3 * vn3(v.x * 1.4 + seed, v.y * 1.4, v.z * 1.4) + 0.13 * vn3(v.x * 4 + seed * 3, v.y * 4, v.z * 4) + 0.04 * vn3(v.x * 11, v.y * 11 + seed, v.z * 11); const d = v.dot(cut), d2 = v.dot(cut2); if (d > 0.62) r *= 0.62 / d * (1 + 0.02 * vn3(v.x * 20, v.y * 20, v.z * 20)); if (d2 > 0.7) r *= 0.7 / d2; v.multiplyScalar(r); p.setXYZ(i, v.x, v.y, v.z); }
  return fit(g, bb); }
function fit(g, bb) { g.computeBoundingBox(); const a = g.boundingBox, sx = (bb.max.x - bb.min.x) / (a.max.x - a.min.x), sy = (bb.max.y - bb.min.y) / (a.max.y - a.min.y), sz = (bb.max.z - bb.min.z) / (a.max.z - a.min.z); g.translate(-(a.max.x + a.min.x) / 2, -(a.max.y + a.min.y) / 2, -(a.max.z + a.min.z) / 2); g.scale(sx, sy, sz); g.translate((bb.max.x + bb.min.x) / 2, (bb.max.y + bb.min.y) / 2, (bb.max.z + bb.min.z) / 2); g.computeVertexNormals(); return g; }
// a thing turned on a wheel: the outside from foot to lip, over the lip, and down the inside, so that it has a wall and you can see into it
const PROF = { bottle: [[0.0, 0], [0.82, 0], [0.96, 0.02], [1, 0.06], [1, 0.56], [0.93, 0.64], [0.5, 0.76], [0.36, 0.8], [0.34, 0.93], [0.42, 0.95], [0.42, 1], [0.3, 1], [0.27, 0.8], [0.84, 0.6], [0.9, 0.08], [0, 0.05]],
  demijohn: [[0, 0], [0.6, 0], [0.86, 0.06], [1, 0.26], [0.98, 0.46], [0.74, 0.68], [0.3, 0.8], [0.22, 0.84], [0.21, 0.95], [0.28, 0.97], [0.28, 1], [0.17, 1], [0.16, 0.84], [0.68, 0.66], [0.92, 0.4], [0.8, 0.08], [0, 0.04]],
  pot: [[0, 0], [0.58, 0], [0.62, 0.03], [0.82, 0.78], [0.86, 0.8], [1, 0.82], [1, 1], [0.9, 1], [0.88, 0.84], [0.74, 0.8], [0.55, 0.08], [0, 0.07]],
  can: [[0, 0.02], [0.94, 0.02], [0.94, 0], [1, 0], [1, 0.03], [0.97, 0.05], [0.97, 0.3], [1, 0.32], [0.97, 0.34], [0.97, 0.62], [1, 0.64], [0.97, 0.66], [0.97, 0.95], [1, 0.97], [1, 1], [0.93, 1], [0.93, 0.06], [0, 0.06]],
  jar: [[0, 0], [0.86, 0], [1, 0.05], [1, 0.7], [0.92, 0.8], [0.8, 0.84], [0.8, 0.9], [0.9, 0.92], [0.9, 1], [0.74, 1], [0.72, 0.84], [0.9, 0.7], [0.9, 0.08], [0, 0.05]],
  candle: [[0, 0], [1, 0], [1, 0.8], [0.9, 0.88], [0.7, 0.9], [0.3, 0.86], [0.08, 0.88], [0.06, 1], [0, 1]] };
function turned(kind, bb) { const pts = PROF[kind].map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)); return fit(new THREE.LatheGeometry(pts, 22), bb); }
// a branch: thicker at one end, never quite straight, with a knot or two and a broken end
function branch(bb, seed) { const h = bb.max.y - bb.min.y, r = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, n = 9, R = []; for (let i = 0; i <= n; i++) { const t = i / n, knot = Math.exp(-Math.pow((t - (0.3 + 0.4 * hash(seed, 1, 1))) * 9, 2)) * 0.35; R.push([(t - 0.5) * h, r * 0.5 * Math.sin(t * 3.1 + seed) * 0.9 + r * 0.4 * (vn3(t * 3, seed, 0) - 0.5), r * 0.6 * (vn3(t * 2.3, 0, seed) - 0.5), r * (1.05 - 0.45 * t) * (1 + knot), r * (1.05 - 0.45 * t) * (1 + knot * 0.6)]); }
  R.unshift([-0.5 * h - r * 0.3, 0, 0, r * 0.3, r * 0.5]); R.push([0.5 * h + r * 0.2, R[R.length - 1][1], 0, r * 0.1, r * 0.2]); const g = loft(R, 0xffffff, 0xffffff, 8); g.deleteAttribute('color'); g.rotateZ(Math.PI / 2);
  const uv = new Float32Array(g.attributes.position.count * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = (i % 8) / 8; uv[i * 2 + 1] = Math.floor(i / 8) / R.length * 3; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return fit(g, bb); }
function reshape() { let k = 0; for (const o of objs) { const m = o.mesh; if (!m || !m.geometry || o.tree || o.real) continue; const t = m.geometry.type, n = o.name; let g = null, kind = null; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; k++;
    if ((t === 'DodecahedronGeometry' || t === 'SphereGeometry') && /^(stone|flat stone|boulder)$/.test(n)) { g = rock(bb, k * 1.37); kind = 'stone'; } else if (t === 'CylinderGeometry') { if (/demijohn/.test(n)) kind = 'demijohn'; else if (/bottle/.test(n)) kind = 'bottle'; else if (/flower pot/.test(n)) kind = 'pot'; else if (/tin can/.test(n)) kind = 'can'; else if (/^a jar$|^jar$/.test(n)) kind = 'jar'; else if (/candle stub/.test(n)) kind = 'candle'; if (kind) g = turned(kind, bb); else if (/fallen branch/.test(n)) { g = branch(bb, k * 0.91); kind = 'branch'; } }
    if (!g) continue; m.geometry = g; o.real = kind; if (kind !== 'stone' && kind !== 'branch' && kind !== 'candle' && m.material && m.material.side !== THREE.DoubleSide) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; } RL.shaped[kind] = (RL.shaped[kind] || 0) + 1; } }
reshape();
// stones made later (in the hand, thrown, lying where they fell) are stones too
G.rockGeo = (r, seed) => rock(new THREE.Box3(new THREE.Vector3(-r, -r, -r), new THREE.Vector3(r, r, r)), seed);
// ---------- struck things move
const _q = new THREE.Quaternion(), _ax = new THREE.Vector3(), _v = new THREE.Vector3();
// how big a thing is in its own measure. Many are several pieces under one (a bottle, a jug): asking such a one for its geometry threw, and the blow that had asked was lost with it, sound and all
function ownBox(m) { if (m.geometry) { m.geometry.computeBoundingBox(); return m.geometry.boundingBox; } m.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), b = new THREE.Box3(), q = new THREE.Box3(), x = new THREE.Matrix4(); m.traverse(c => { if (!c.isMesh || !c.geometry || !c.geometry.attributes.position) return; if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); b.union(q.copy(c.geometry.boundingBox).applyMatrix4(x.multiplyMatrices(inv, c.matrixWorld))); }); return b.isEmpty() ? null : b; }
function kick(o, vel) { if (G.phys && G.phys.hit(o, vel, G.hitAt && G.hitAt.o === o && G.hitAt.ok ? G.hitAt.p : null)) { RL.kicks++; return true; } const m = o && o.mesh; if (!m || o.tree || o.water || o.web || o.inst || o.studio || o.deck || o.table || RL.moving.some(k => k.o === o)) return false; const n = o.name || '', size = o.d && o.d.size || o.size || 1; let mode = null;
  if (o.still) return false; /* a piano stands where it stands, however it is played */ if (/hanging|on a string/.test(n)) mode = 'swing'; else if (/string|wire|strand|cable|spring steel/.test(n) || (o.verbs || '').includes('p')) mode = 'string'; else if ((o.take || o.world) && size <= 1.4 && !/board with|slate|sheet|pane|plate|rib|skull|bone/.test(n)) mode = 'rock'; if (!mode) return false;
  const bb = ownBox(m); if (!bb) return false; const h = (bb.max.y - bb.min.y) * m.scale.y, a = Math.random() * 6.283; RL.moving.push({ o, m, mode, t: 0, v: clamp(vel || 0.7, 0.2, 1), q0: m.quaternion.clone(), p0: m.position.clone(), s0: m.scale.clone(), auto: m.matrixAutoUpdate, h, ax: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), f: mode === 'swing' ? 0.5 / Math.sqrt(Math.max(0.2, h)) : clamp(4.5 / Math.sqrt(size), 2.5, 9), top: bb.max.y * m.scale.y });
  m.matrixAutoUpdate = true; RL.kicks++; return true; }
HOOKS.mouse.unshift(b => { if (b === 0 && G.target && !G.panel) kick(G.target, G.tool === 1 ? 1 : 0.7); return false; });
function updateMoving(dt) { for (const k of RL.moving.slice()) { k.t += dt; const m = k.m, life = k.mode === 'string' ? 1.4 : k.mode === 'swing' ? 6 : 1.3; if (k.t >= life || !m.visible) { m.quaternion.copy(k.q0); m.position.copy(k.p0); m.scale.copy(k.s0); m.updateMatrix(); m.matrixAutoUpdate = k.auto; RL.moving.splice(RL.moving.indexOf(k), 1); continue; }
    if (k.mode === 'string') { const e = Math.exp(-k.t * 3.2) * k.v, w = 1 + 2.4 * e * Math.abs(Math.sin(k.t * 180)); m.scale.set(k.s0.x * w, k.s0.y, k.s0.z * w); }
    else { const dec = k.mode === 'swing' ? 0.55 : 3.4, ang = (k.mode === 'swing' ? 0.32 : 0.16 / Math.max(0.5, Math.sqrt(k.o.size || 1))) * k.v * Math.exp(-k.t * dec) * Math.sin(k.t * k.f * 6.283); _q.setFromAxisAngle(k.ax, ang); m.quaternion.copy(k.q0).premultiply(_q);
      // it turns about where it rests, or about where it hangs from, not about its own middle
      _ax.set(0, k.mode === 'swing' ? k.top : -k.h / 2, 0).applyQuaternion(k.q0); _v.copy(_ax).applyQuaternion(_q); m.position.copy(k.p0).add(_ax).sub(_v); } } }
// ---------- the fire
const fire = new THREE.Group(); fire.position.set(CAMP.x, CAMP.y + 0.1, CAMP.z); scene.add(fire);
const FU = { t: U.time, wind: U.wind, dir: U.windDir, lit: { value: 1 } }, NZ = 'float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}';
{ // flames: three sheets crossed, each a tongue of noise climbing, leaning with the wind
  const mat = new THREE.ShaderMaterial({ uniforms: FU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, vertexShader: 'uniform float t, wind; uniform vec2 dir; varying vec2 vu; varying float ph; attribute float seed; void main(){ vu=uv; ph=seed; vec3 p=position; float y=uv.y; p.x+=dir.x*wind*.34*y*y; p.z+=dir.y*wind*.34*y*y; p.x+=.035*sin(t*7.+seed*5.+y*6.)*y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: `uniform float t, lit; varying vec2 vu; varying float ph; ${NZ} void main(){ vec2 u=vu; float w=abs(u.x-.5)*2.; float n=nz(vec2(u.x*3.+ph*7., u.y*2.6-t*2.3+ph*3.))*.65+nz(vec2(u.x*7.+ph, u.y*6.-t*4.1))*.35; float body=(1.-w*(1.+u.y*1.4))-u.y*.95+n*.75-.18; float a=smoothstep(0.,.35,body)*lit; vec3 c=mix(vec3(1.,.28,.03),vec3(1.,.78,.3),smoothstep(.1,.6,body)); c=mix(c,vec3(1.,.96,.8),smoothstep(.55,.95,body)*(1.-u.y)); gl_FragColor=vec4(c*a*1.25,a); }` });
  const geo = new THREE.BufferGeometry(), pos = [], uv = [], seed = [], idx = []; for (let k = 0; k < 4; k++) { const a = k * 0.82, c = Math.cos(a), s = Math.sin(a), w = 0.26 - k * 0.02, h = 0.62 + (k % 2) * 0.16, o = pos.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(c * w * x + s * 0.03 * k, y * h, s * w * x); uv.push((x + 1) / 2, y); seed.push(k * 0.37 + 0.1); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1)); geo.setIndex(idx); const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 4; fire.add(m); m.scale.setScalar(FIRE_K); RL.flames = m; if (Q.taa) { m.visible = false; const f = RL.flames = makeFlame({ r: 0.27 * FIRE_K, h: 1.02 * FIRE_K, t: FU.t, wind: FU.wind, dir: FU.dir, lit: FU.lit }); f.position.y = -0.03; fire.add(f); } }
{ // sparks and smoke: each one's whole life is worked out from the time and a number of its own, so none of them is kept track of
  const mk = (n, smoke) => { const g = new THREE.BufferGeometry(), sd = new Float32Array(n * 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) sd[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 3));
    const mat = new THREE.ShaderMaterial({ uniforms: Object.assign({ px: { value: 600 } }, FU), transparent: true, depthWrite: false, blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false,
      vertexShader: `uniform float t, wind, px; uniform vec2 dir; attribute vec3 sd; varying float age; varying float s2; void main(){ float life=${smoke ? '7.+sd.x*4.' : '1.2+sd.x*1.6'}; age=fract(t/life+sd.y); s2=sd.z; float up=${smoke ? 'age*(4.5+sd.z*2.)' : 'age*(1.1+sd.z*1.4)'}; vec3 p=vec3((sd.x-.5)*.42, .3+up, (sd.z-.5)*.42); float dr=${smoke ? 'age*age*5.5' : 'age*age*1.6'}*wind; p.x+=dir.x*dr+${smoke ? '.5' : '.12'}*sin(t*${smoke ? '.6' : '3.'}+sd.y*40.)*age; p.z+=dir.y*dr+${smoke ? '.5' : '.12'}*cos(t*${smoke ? '.5' : '2.6'}+sd.x*40.)*age; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=px*${smoke ? '(.25+age*.9)' : '.012*(1.-age*.6)'}/-mv.z; }`,
      fragmentShader: `uniform float lit; varying float age; varying float s2; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; ${smoke ? 'float a=(1.-d)*(1.-d)*.16*smoothstep(0.,.12,age)*(1.-age)*lit; gl_FragColor=vec4(vec3(.42,.43,.44)*(0.7+.3*s2),a);' : 'float a=(1.-d)*(1.-age)*(.6+.4*sin(age*40.+s2*20.))*lit; gl_FragColor=vec4(vec3(1.,.5+.3*s2,.12)*a*1.6,a);'} }` });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = smoke ? 3 : 5; fire.add(pts); return pts; }; RL.sparks = mk(46, false); RL.smoke = mk(26, true); }
function updateReal(dt) { if (RL.moving.length) updateMoving(dt); RL.prints = FOOT.n; const far = Math.hypot(P.x - CAMP.x, P.z - CAMP.z) > 160; fire.visible = !far; if (!far) { RL.sparks.material.uniforms.px.value = RL.smoke.material.uniforms.px.value = innerHeight * 1.2; FU.lit.value = 1 - 0.35 * clamp(U.rain.value - 0.5, 0, 0.5) * 2; } }

export { RL as REAL, kick, reshape, updateReal };
