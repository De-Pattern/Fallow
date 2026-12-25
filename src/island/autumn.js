// The Quiet in autumn: one more weather beside the rain, the fog, the snow and the clear days (season.js has its numbers, game/weather.js chooses it). Here is what is loose in it: leaves let go by the maples,
// coming down on the wind, lying where the ground gathers them (fallen.js), got up again by a gust and run along the tarmac till a kerb stops them, kicked up by the walker's feet; and what they are heard to
// do. The stuck ones, trodden flat, are the ground's own (fallen.js), the ones still up are the trees' (maples.js). fallow.autumn.set(k) holds the season at k; set(null) lets it go again.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { A, post } from '../core/audio.js';
import { U } from '../world/uniforms.js';
import { groundH, kindHook } from '../world/land.js';
import { thru } from '../world/optics.js';
import { G, P } from '../game/state.js';
import { wx } from '../game/weather.js';
import { part } from './index.js';
import { AUTUMN } from './season.js';
import { AU, thickAt, WALLS } from './fallen.js';
import { leaves, rng } from './leafart.js';
import { STREET, fallFrom, maplesFrame } from './maples.js';
import { topAt } from './roadway.js';
import { lit } from './lamps.js';

const LOW = Q.name === 'low', HIGH = Q.name === 'high', N = HIGH ? 2600 : LOW ? 340 : 1500, R = HIGH ? 14 : LOW ? 9 : 12, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, cl = (x, a, b) => x < a ? a : x > b ? b : x;
// st: 0 put away, 1 lying, 2 run along the ground, 3 in the air
const F = { st: new Uint8Array(N), p: new Float32Array(N * 4), q: new Float32Array(N * 4), c: new Float32Array(N * 4), v: new Float32Array(N * 3), to: new Float32Array(N * 4), s: new Float32Array(N), e: new Float32Array(N), rn: new Float32Array(N), sz: new Float32Array(N), sf: new Float32Array(N), m: null, first: true, n: 0 };
Object.assign(AUTUMN, { N, R, F, air: 0, run: 0, lying: 0, fell: 0, kicked: 0, blown: 0, steps: 0, sounds: 0, trees: STREET, AU, thickAt });
const D = rng(20261225); for (let i = 0; i < N; i++) { F.rn[i] = D(); F.sz[i] = 0.085 + 0.065 * D(); F.c.set([Math.floor(D() * 16) + 0.5, D(), D(), (D() < 0.5 ? -1 : 1) * (0.25 + 1.15 * D() * D())], i * 4); }

// ---------- the look of one: a sheet a few squares across, bent, with a leaf's outline cut out of it
function mesh() { const n = HIGH ? 4 : LOW ? 2 : 3, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.setAttribute('uv', b.attributes.uv); const at = (k, s) => { const a = new THREE.InstancedBufferAttribute(F[k], s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a' + k.toUpperCase(), a); return a; }; F.aP = at('p', 4); F.aQ = at('q', 4); F.aC = at('c', 4); g.instanceCount = N;
  const m = thru(new THREE.MeshStandardMaterial({ map: leaves(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.7, metalness: 0 }), [1, 0.76, 0.4], 0.55); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { fwet: U.wet, fsnow: U.snow });
    sh.vertexShader = `attribute vec4 aP, aQ, aC; uniform float fwet; varying vec4 vLf; vec3 qr(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }\n` + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n { float id=floor(aC.x); vMapUv=(vec2(mod(id,4.),floor(id*.25))+vec2(uv.x,1.-uv.y))*.25; }')
      .replace('#include <beginnormal_vertex>', `float cu=aC.w*mix(1.,.3,fwet), fd=smoothstep(${(R * 0.8).toFixed(1)},${R.toFixed(1)},length(aP.xz-cameraPosition.xz)); vec2 lp=position.xz; float lh=cu*(lp.x*lp.x*1.5+lp.y*lp.y*.7+lp.x*lp.y*(aC.y-.5)*2.2-.12)+.05*sin(lp.y*9.+aC.z*20.)*cu; vec3 objectNormal=qr(aQ,normalize(vec3(-cu*(3.*lp.x+lp.y*(aC.y-.5)*2.2),1.,-cu*(1.4*lp.y+lp.x*(aC.y-.5)*2.2))));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=aP.xyz+qr(aQ,vec3(lp.x,lh,lp.y))*aP.w*(aP.y>-900.?1.:0.)*(aC.x<100.?1.:0.)*(1.-fd*step(length(aP.y-cameraPosition.y+1.6),.8)); vLf=vec4(aC.yz,lh,aC.x);');
    sh.fragmentShader = `varying vec4 vLf; uniform float fwet, fsnow; vec3 auPal(float a, float b){ vec3 c=mix(vec3(.225,.085,.036),vec3(.27,.145,.06),b); c=mix(c,vec3(.145,.082,.046),step(.34,a)); c=mix(c,vec3(.25,.175,.075)*(.7+.4*b),step(.62,a)); c=mix(c,vec3(.17,.055,.032),step(.8,a)); return mix(c,vec3(.075,.05,.034),step(.92,a)); }\n` + sh.fragmentShader
      .replace('#include <map_fragment>', '{ vec4 t=texture2D(map,vMapUv); vec3 c=auPal(vLf.x,vLf.y)*(.35+1.3*t.r); c=mix(c,vec3(.085,.054,.034)*(.5+t.r),t.g*.55); if(!gl_FrontFacing) c=mix(c,vec3(dot(c,vec3(.33))),.35)*1.3+.012; diffuseColor=vec4(c*mix(1.,.55,fwet)*(1.-.35*smoothstep(.0,-.12,vLf.z)),t.a*1.15); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.78,.82),fsnow*.6); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(.78,.34,fwet);'); }; m.customProgramCacheKey = () => 'loose-leaves';
  const o = new THREE.Mesh(g, lit(m)); o.frustumCulled = false; o.receiveShadow = !LOW; o.name = 'loose leaves'; o.matrixAutoUpdate = false; return o; }

// ---------- how one lies: flat on the way it faces, tipped a little by its own bend or by what is under it
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _k = { kind: 0 }; const seatOf = (x, z) => groundH(x, z) + topAt(x, z, _k);
function lie(i, den, now) { const wet = U.wet.value, tilt = (0.05 + 0.75 * Math.random() * Math.random() * (0.35 + den)) * (1 - 0.7 * wet); _e.set((Math.random() - 0.5) * 2 * tilt + (Math.random() < 0.35 ? Math.PI : 0), Math.random() * 6.283, (Math.random() - 0.5) * 2 * tilt, 'YXZ'); _q.setFromEuler(_e); const k = i * 4; F.to[k] = _q.x; F.to[k + 1] = _q.y; F.to[k + 2] = _q.z; F.to[k + 3] = _q.w; F.e[i] = now ? 0 : 1; if (now) F.q.set(F.to.subarray(k, k + 4), k); }
const restY = (i, y, den) => y + 0.008 + F.sz[i] * 0.09 * Math.abs(F.c[i * 4 + 3]) * (1 - 0.7 * U.wet.value) + F.rn[i] * den * den * 0.045 + (_k.kind === 3 ? 0.03 + 0.2 * F.rn[i] * F.rn[i] : 0);
// one put somewhere it would have blown to: anywhere in reach at first, afterwards only out at the edge of it
function put(i, k) { for (let t = 0; t < 9; t++) { const a = Math.random() * 6.283, r = F.first ? R * Math.sqrt(Math.random()) : R * (0.84 + 0.15 * Math.random()), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, d = thickAt(x, z); if (Math.random() > d * 1.05 * k) continue; const y = seatOf(x, z); F.p.set([x, restY(i, y, d), z, F.sz[i]], i * 4); lie(i, d, true); F.st[i] = 1; return true; } return false; }
const wallAt = (x, z) => WALLS.some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
// a push of wind is not everywhere at once: it comes down the street
const push = (x, z, t) => { const d = U.windDir.value; return 0.55 + 0.45 * Math.sin(t * 1.9 - (x * d.x + z * d.y) * 0.33 + 0.8 * Math.sin(z * 0.4 + t * 0.6)); };

// ---------- each frame
let turnI = 0, owed = 0, fr = 0; const lx = { x: 0, z: 0 };
function loose(dt, t) { const k = AUTUMN.k, g = AUTUMN.gust, wet = U.wet.value, dry = 1 - 0.82 * wet, w = wx.wind, wd = U.windDir.value; fr++; let moved = 0, air = 0, run = 0, lying = 0, sx = 0, sz = 0, sn = 0; const vx = (P.x - lx.x) / Math.max(dt, 1e-3), vz = (P.z - lx.z) / Math.max(dt, 1e-3), sp = Math.min(6, Math.hypot(vx, vz)); lx.x = P.x; lx.z = P.z; if (Math.hypot(vx, vz) > 40) F.first = true;
  const want = N * sm(0, 0.8, k); let budget = F.first ? N : 90;
  for (let i = 0; i < N; i++) { const j = i * 4, s = F.st[i]; if (s === 0) { if (i < want && budget-- > 0 && put(i, k)) moved = 1; continue; } const dx = F.p[j] - P.x, dz = F.p[j + 2] - P.z, d2 = dx * dx + dz * dz;
    if (s === 1) { lying++; if (d2 > (R + 0.3) * (R + 0.3) || i > want + 40) { F.st[i] = 0; F.p[j + 3] = 0; moved = 1; continue; }
      if (F.e[i] > 0) { F.e[i] = Math.max(0, F.e[i] - dt * 3.5); const u = Math.min(1, dt * 9); let dot = 0; for (let c = 0; c < 4; c++) dot += F.q[j + c] * F.to[j + c]; let l = 0; for (let c = 0; c < 4; c++) { F.q[j + c] += (F.to[j + c] * (dot < 0 ? -1 : 1) - F.q[j + c]) * u; l += F.q[j + c] ** 2; } l = 1 / Math.sqrt(l); for (let c = 0; c < 4; c++) F.q[j + c] *= l; moved = 1; }
      // feet: what is in the way of a shoe goes off it, sideways and on, more of it the faster they come
      if (sp > 0.5 && d2 < 0.16 && Math.abs(F.p[j + 1] - P.y) < 0.5 && Math.random() < dt * (4 + 5 * sp) * (0.35 + 0.65 * dry)) { const l = Math.sqrt(d2) + 0.05; F.v[i * 3] = vx * (0.25 + 0.4 * Math.random()) + dx / l * (0.4 + 0.5 * Math.random()) + (Math.random() - 0.5) * 0.6; F.v[i * 3 + 2] = vz * (0.25 + 0.4 * Math.random()) + dz / l * (0.4 + 0.5 * Math.random()) + (Math.random() - 0.5) * 0.6; F.v[i * 3 + 1] = (0.35 + 0.9 * Math.random()) * (0.5 + 0.12 * sp) * (0.45 + 0.55 * dry); F.st[i] = 3; F.s[i] = Math.random() * 6; AUTUMN.kicked++; continue; }
      if (g > 0.16 && ((i + fr) & 7) === 0) { const f = g * push(F.p[j], F.p[j + 2], t) * dry; if (f > 0.2 + 0.55 * F.rn[i]) { F.st[i] = f > 0.62 && Math.random() < 0.2 ? 3 : 2; F.v[i * 3] = wd.x * 0.5; F.v[i * 3 + 1] = F.st[i] === 3 ? 1.1 + 0.8 * Math.random() : 0; F.v[i * 3 + 2] = wd.y * 0.5; F.s[i] = Math.random() * 6; F.sf[i] = seatOf(F.p[j], F.p[j + 2]); F.to[j] = _k.kind; AUTUMN.blown++; } } continue; }
    moved = 1; F.s[i] += dt; const ph = F.s[i], v0 = F.v[i * 3], v2 = F.v[i * 3 + 2], rn = F.rn[i];
    if (s === 2) { run++; const f = g * push(F.p[j], F.p[j + 2], t) * dry, to = f < 0.14 ? 0 : (0.7 + 3.6 * f) * (0.75 + 0.5 * rn); F.v[i * 3] += (wd.x * to + Math.sin(ph * 2.7 + rn * 40) * 0.35 * to - v0) * Math.min(1, dt * 3); F.v[i * 3 + 2] += (wd.y * to + Math.cos(ph * 2.1 + rn * 50) * 0.35 * to - v2) * Math.min(1, dt * 3); const x = F.p[j] += v0 * dt, z = F.p[j + 2] += v2 * dt, was = F.to[j]; if (((i ^ fr) & 1) === 0) { const y = seatOf(x, z); if (_k.kind !== was) { F.to[j] = _k.kind; if ((_k.kind === 1 && was === 0 && Math.random() < 0.75) || _k.kind === 3) { F.p[j] -= v0 * dt * 3; F.p[j + 2] -= v2 * dt * 3; F.v[i * 3] = F.v[i * 3 + 2] = 0; stop(i); continue; } } F.sf[i] = y; }
      const v = Math.hypot(v0, v2), hop = Math.abs(Math.sin(ph * (5 + 4 * rn) + Math.sin(ph * 2.3) * 2)); F.p[j + 1] += (F.sf[i] + 0.012 + F.sz[i] * 0.3 * hop + 0.09 * f * hop * hop * rn - F.p[j + 1]) * Math.min(1, dt * 22); spin(j, v2, 0.6 * (rn - 0.5) * v, -v0, v * dt * (2.5 + 5 * rn) * (0.4 + 0.9 * hop)); if (d2 < 100) { sx += x; sz += z; sn++; } if (v < 0.12 && to === 0) stop(i); continue; }
    air++; const drag = Math.min(1, dt * 1.7), sw = Math.sin(ph * (2.1 + 1.6 * rn) + rn * 30), wsp = 1.1 * w + 3.1 * g; F.v[i * 3] += (wd.x * wsp + sw * 0.75 - v0) * drag; F.v[i * 3 + 2] += (wd.y * wsp + Math.cos(ph * (1.7 + 1.5 * rn) + rn * 20) * 0.75 - v2) * drag; F.v[i * 3 + 1] += (-(0.75 + 0.55 * rn + 0.4 * wet) + 0.45 * Math.abs(sw) + 0.5 * g * Math.sin(ph * 1.3 + rn * 9) - F.v[i * 3 + 1]) * Math.min(1, dt * 2.6); const x = F.p[j] += v0 * dt, z = F.p[j + 2] += v2 * dt; F.p[j + 1] += F.v[i * 3 + 1] * dt; spin(j, 0.6 + sw, 0.35, rn - 0.5 + Math.cos(ph * 2), dt * (2.2 + 4.5 * rn) * (0.7 + 0.6 * Math.abs(sw)));
    if (((i ^ fr) & 3) === 0 || F.sf[i] > F.p[j + 1] - 0.4) F.sf[i] = seatOf(x, z); if (F.p[j + 1] <= F.sf[i] + 0.012 && F.v[i * 3 + 1] < 0) { AUTUMN.fell++; F.p[j + 1] = F.sf[i] + 0.012; if (wallAt(x, z)) { F.st[i] = 0; F.p[j + 3] = 0; } else if (g * dry > 0.3) { F.st[i] = 2; seatOf(x, z); F.to[j] = _k.kind; } else stop(i); } }
  F.first = false;
  // let go: from trees that have any, more when it blows, whoever is lying furthest off lends itself
  if (k > 0.05) { let sum = 0; for (const q of STREET.trees) { q.w = q.d < 55 && q.keep > 0.05 ? (0.25 + q.keep) * (q.d < 26 ? 1 : 0.5) : 0; sum += q.w; } owed += dt * sum * k * (0.35 + 0.3 * w + 7 * g * g) * (LOW ? 0.25 : 1); owed = Math.min(owed, 14); while (owed > 1 && sum > 0 && air < N * 0.16) { owed--; let r = Math.random() * sum, q = null; for (const c of STREET.trees) { r -= c.w; if (r < 0 && c.w) { q = c; break; } } const at = fallFrom(q, AUTUMN.turn, Math.random); if (!at) break; let i = -1; for (let u = 0; u < 50; u++) { turnI = (turnI + 1) % N; const j = turnI * 4; if (F.st[turnI] === 0 || (F.st[turnI] === 1 && Math.hypot(F.p[j] - P.x, F.p[j + 2] - P.z) > R * 0.6)) { i = turnI; break; } } if (i < 0) break; F.p.set([at.x, at.y, at.z, F.sz[i]], i * 4); F.v.set([0, -0.2, 0], i * 3); F.sf[i] = -50; F.s[i] = Math.random() * 9; F.st[i] = 3; air++; lie(i, 1, true); moved = 1; } }
  if (moved && F.aP) { F.aP.needsUpdate = true; F.aQ.needsUpdate = true; } AUTUMN.air = air; AUTUMN.run = run; AUTUMN.lying = lying; AUTUMN.mid = sn ? [sx / sn, sz / sn, sn] : null; }
function stop(i) { const j = i * 4, x = F.p[j], z = F.p[j + 2], y = seatOf(x, z), d = thickAt(x, z); if (d === 0 && wallAt(x, z)) { F.st[i] = 0; F.p[j + 3] = 0; return; } F.p[j + 1] = restY(i, y, d); F.st[i] = 1; lie(i, d, false); }
// turned about an axis (not yet of unit length) by an angle
function spin(j, x, y, z, a) { const l = Math.hypot(x, y, z); if (l < 1e-4 || !a) return; const s = Math.sin(a / 2) / l, c = Math.cos(a / 2), ax = x * s, ay = y * s, az = z * s, q = F.q, qx = q[j], qy = q[j + 1], qz = q[j + 2], qw = q[j + 3]; const nx = c * qx + ax * qw + ay * qz - az * qy, ny = c * qy - ax * qz + ay * qw + az * qx, nz = c * qz + ax * qy - ay * qx + az * qw, nw = c * qw - ax * qx - ay * qy - az * qz, m = 1 / Math.hypot(nx, ny, nz, nw); q[j] = nx * m; q[j + 1] = ny * m; q[j + 2] = nz * m; q[j + 3] = nw * m; }

// ---------- heard: under the feet, along the road, and in the crowns. All of it is the engine's own crowd of grains (its 'leaves': fol, fol1), told where, how hard and how fast
const S = { acc: 0, t: 0, road: 0, tree: 0, h: 0 };
function off(id, k) { if (S[k]) { S[k] = 0; if (A.ready) post({ type: 'fol', id, on: 0 }); } }
function sound(dt) { const k = AUTUMN.k, wet = U.wet.value, dry = 1 - 0.8 * wet, inn = G.indoor || G.below || G.under; S.h -= dt;
  if (P.speed && P.stepAcc < S.acc - 0.2 && !inn && U.snow.value < 0.3) { const d = thickAt(P.x, P.z) * k; if (d > 0.1 && A.ready) { const st = (G.steps ? G.steps.v : 0.4) / 0.4, v = cl((0.16 + 0.85 * d) * (P.speed > 5 ? 1.25 : P.crouch > 0.5 ? 0.45 : 0.8) * (0.85 + 0.3 * Math.random()) * st, 0, 1.2), p = [P.x, P.y, P.z]; post({ type: 'fol1', id: 'auleaf', kind: 'leaves', ev: 'step', p, vel: v }); if (dry > 0.35 && d > 0.2) post({ type: 'fol1', id: 'auleaf', kind: 'leaves', ev: 'hit', p, vel: 0.3 * v * dry }); AUTUMN.steps++; AUTUMN.sounds++; if (d > 0.3 && S.h < 0) { S.h = 20; A.hark('leaves underfoot'); } } } S.acc = P.stepAcc;
  S.t -= dt; if (S.t > 0) return; S.t = 0.09; if (k < 0.02 || inn || !A.ready) { off('auroad', 'road'); off('autree', 'tree'); return; }
  const m = AUTUMN.mid, n = m ? m[2] / (LOW ? 0.15 : HIGH ? 1 : 0.6) : 0; if (n > 2) { if (!S.road) { AUTUMN.sounds++; A.hark('leaves along the road'); } S.road = 1; post({ type: 'fol', id: 'auroad', kind: 'leaves', p: [m[0], groundH(m[0], m[1]) + 0.05, m[1]], press: cl(0.05 + n / 420, 0, 0.42), v: cl((0.1 + AUTUMN.gust * 0.75) * dry, 0, 1) }); } else off('auroad', 'road');
  let q = null, b = 26; for (const c of STREET.trees) if (c.keep > 0.08 && c.d < b) { b = c.d; q = c; } if (q) { S.tree = 1; const kp = 1 + (q.keep - 1) * sm(0.18, 1, AUTUMN.turn); post({ type: 'fol', id: 'autree', kind: 'leaves', p: [q.x, q.y + 6 * q.s, q.z], press: 0.1 + 0.16 * kp, v: cl(0.02 + (wx.wind - 0.12) * 0.5 + AUTUMN.gust * 0.4, 0, 1) * (0.4 + 0.6 * kp) * k }); } else off('autree', 'tree'); }

// deep enough to hide the shoe, they are what is trodden on and not the road (first in the list: land.js takes the first word it is given)
kindHook((x, z) => AUTUMN.k > 0.35 && z < 870 && z > 704 && thickAt(x, z) * AUTUMN.k > 0.62 ? 'leaves' : null);
// the materials ask for the season wherever they are; the leaves are only worked while there is any
function numbers() { const k = AUTUMN.k; AU.k.value.set(sm(0.02, 0.85, k), k, AUTUMN.turn); }
part({ name: 'isle-autumn', at: [0, 800], r: 190, build(g) { F.m = mesh(); F.m.visible = false; g.add(F.m); F.st.fill(0); F.first = true; }, wake() { F.first = true; }, sleep() { off('auroad', 'road'); off('autree', 'tree'); },
  frame(dt, t) { numbers(); maplesFrame(); const on = AUTUMN.k > 0.004 && AU.made > 0; if (F.m) F.m.visible = on; if (AUTUMN.snap) { AUTUMN.snap = 0; F.first = true; F.st.fill(0); for (let i = 0; i < N; i++) F.p[i * 4 + 3] = 0; if (F.aP) F.aP.needsUpdate = true; } const c0 = performance.now(); if (on) loose(dt, t); sound(dt); AUTUMN.ms = (AUTUMN.ms || 0) * 0.95 + (performance.now() - c0) * 0.05; } });

export { AUTUMN };
