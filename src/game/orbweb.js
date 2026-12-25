// An orb web between two posts, made in the order a spider makes one: the bridge across the top, the frame tied to the posts, the spokes from the hub out to the frame, the close mesh at the hub, and then one long sticky
// thread wound round and round, which is the one that carries the dew. The strands that are played are spokes of it (strand i lies at the angle field.js gives it), with others between them that go with the nearest one.
// Threads are ribbons that face the eye, never thinner than a pixel: a thinner one is drawn that wide and only as often as it would cover it.
import * as THREE from 'three';
import { scene, renderer, sun } from '../world/gfx.js';
import { U } from '../world/uniforms.js';
import { wx } from './weather.js';
import { Q } from '../core/quality.js';
import { dice } from './seqcore.js';
import { clamp } from '../core/util.js';

const TAU = Math.PI * 2, wrap = a => ((a % TAU) + TAU) % TAU;
const SH = { t: U.time, wind: U.wind, sky: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, hgt: { value: 900 }, dew: { value: 0.6 }, fr: { value: 0 } };
// how the web moves: the whole sheet breathes in the wind, and a strand that is plucked shivers, its neighbours a little
const MOVE = `uniform float t, wind, hgt, R, shake; uniform float K[24]; uniform float nS;
  vec3 mv(vec3 p, float e, float s){ float a = floor(s), f = s - a; int i = int(mod(a, nS)), j = int(mod(a + 1., nS)); float k = mix(K[i], K[j], f) + .12 * shake;
    float r = length(p.xy) / R; p.z += e * R * (.006 + .05 * wind) * (sin(t * 1.3 + p.x * 1.7) + .5 * sin(t * 2.9 + p.y * 3.1 + 1.)) + e * R * .022 * k * sin(t * 58. - r * 5.); p.xy += e * R * .006 * k * vec2(cos(t * 47. + s), sin(t * 53. + s)); return p; }`;
const COVER = `uniform float fr; float ig(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  void cover(float a){
  #ifdef HASHED
    if (a < ig(gl_FragCoord.xy + 5.588238 * fr)) discard;
  #endif
  }`;
// against the ground a thread is lighter than what is behind it, against a bright sky darker: it keeps back some of the light that comes through
const lit = `uniform vec3 sky, sunC, sunD; float over(vec3 v){ return smoothstep(-.035, .05, v.y); } `;
const defs = Q.taa ? { HASHED: 1 } : {}, trans = !Q.taa;
const silkMat = un => new THREE.ShaderMaterial({ defines: defs, uniforms: Object.assign({}, SH, un), transparent: trans, depthWrite: !trans, fog: false, side: THREE.DoubleSide, vertexShader: `attribute vec3 A, B; attribute vec4 eA, eB; ${MOVE} varying float cov, br; varying vec3 vw;
  void main(){ vec4 a = modelViewMatrix * vec4(mv(A, eA.x, eA.y), 1.), b = modelViewMatrix * vec4(mv(B, eB.x, eB.y), 1.); vec3 d = b.xyz - a.xyz; float l = max(length(d), 1e-5); d /= l; vec4 p = position.y < .5 ? a : b; vec3 s = normalize(cross(d, p.xyz) + vec3(0., 1e-7, 0.));
    float px = 2. * max(-p.z, .05) / (projectionMatrix[1][1] * hgt), w = eA.z, W = max(w, px * 1.15); cov = pow(min(1., w / W), .5); br = eA.w; vw = (vec4(normalize(p.xyz), 0.) * viewMatrix).xyz; p.xyz += s * position.x * W + d * (position.y - .5) * W * .7; gl_Position = projectionMatrix * p; }`,
fragmentShader: `${lit} ${COVER} varying float cov, br; varying vec3 vw;
  void main(){ cover(cov); float f = max(dot(normalize(vw), sunD), 0.); vec3 c = sky * mix(.95 + .35 * br, .5 - .16 * br, over(vw)) + sunC * (.05 + .1 * br + pow(f, 10.) * (.25 + .9 * br * br)); gl_FragColor = vec4(c, cov); }` });
const dewM = un => new THREE.ShaderMaterial({ defines: defs, uniforms: Object.assign({}, SH, un), transparent: trans, depthWrite: !trans, fog: false, vertexShader: `attribute vec4 eA; ${MOVE} uniform float dew; varying float cov; varying vec3 vw;
  void main(){ vec4 p = modelViewMatrix * vec4(mv(position, eA.x, eA.y), 1.); float px = 2. * max(-p.z, .05) / (projectionMatrix[1][1] * hgt), s = eA.z * (.55 + .6 * dew) / px; cov = min(1., s * s / 1.7); if (eA.w > dew) cov = 0.; vw = (vec4(normalize(p.xyz), 0.) * viewMatrix).xyz; gl_PointSize = max(s, 1.3); gl_Position = cov <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * p; }`,
// a drop is a lens: the sky is upside down in it, so it is bright below and dark above, with the sun's own point near the top
fragmentShader: `${lit} ${COVER} varying float cov; varying vec3 vw;
  void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; cover(cov); float f = max(dot(normalize(vw), sunD), 0.); vec3 c = sky * mix(.45, 1.75, smoothstep(-.7, .6, q.y)) * (1. - .35 * r * r) * mix(1., .5, over(vw)) + (sky * 1.2 + sunC * (.5 + 2.5 * pow(f, 6.))) * smoothstep(.16, .0, dot(q - vec2(-.3, -.42), q - vec2(-.3, -.42))); gl_FragColor = vec4(c, cov); }` });

// W: { id, hub, d, nrm, R, n, posts, seq.cut }. What stands for ever (the plan) is worked out once from the web's own number; build() draws it with whatever is cut left out.
function plan(W) { const R = W.R, r = dice(W.id * 733 + 21), n = W.n, q = (a, b) => a + (b - a) * r();
  // a place on a post, as the web sees it: [across, up, out of the plane], on the side of the post that faces the web
  const on = (P, sg, v) => { const y = W.hub.y + v, t = (y - P.y0) / P.h, x = P.x + P.tx * t - W.hub.x, z = P.z + P.tz * t - W.hub.z, rad = 0.1 - 0.04 * t; return [x * W.d[0] + z * W.d[1] - sg * rad * 0.85, v, x * W.nrm[0] + z * W.nrm[1]]; }, [A, B] = W.posts, h = Math.min(-on(A, -1, 0)[0], on(B, 1, 0)[0]);
  const arcs = [], arc = (a, b, bow, w, m = 10) => { const c = [], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (nx * mx + ny * my > 0) { nx = -nx; ny = -ny; } for (let i = 0; i <= m; i++) { const t = i / m, s = 4 * t * (1 - t) * bow * L; c.push([a[0] + (b[0] - a[0]) * t + nx * s, a[1] + (b[1] - a[1]) * t + ny * s, a[2] + (b[2] - a[2]) * t]); } const o = { c, w }; arcs.push(o); return o; }, at = (o, t) => { const x = t * (o.c.length - 1), i = Math.min(o.c.length - 2, Math.floor(x)), f = x - i; return o.c[i].map((v, k) => v + (o.c[i + 1][k] - v) * f); };
  // the bridge, pulled down a little by all that hangs from it; then the four corners low and at the sides, each held to its post by a thread or two
  const tl = on(A, -1, R * 0.98), tr = on(B, 1, R * 0.9), br = arc(tl, tr, 0.045, 0.0019, 24), P1 = at(br, 0.13), P2 = at(br, 0.89), Lm = [-h * 0.86, -R * 0.12, 0], Rm = [h * 0.84, -R * 0.02, 0], Lb = [-h * 0.56, -R * 0.93, 0], Rb = [h * 0.6, -R * 0.86, 0];
  const F = [br, arc(P1, Lm, 0.05, 0.0015), arc(Lm, Lb, 0.05, 0.0015), arc(Lb, Rb, 0.05, 0.0015, 14), arc(Rb, Rm, 0.05, 0.0015), arc(Rm, P2, 0.05, 0.0015)];
  const ties = [[A, -1, Lm, -0.2], [A, -1, Lb, -1.16], [B, 1, Rm, 0.05], [B, 1, Rb, -1.1]].map(([P, sg, e, v]) => { const o = on(P, sg, R * v); arc(e, o, 0, 0.0017, 4); return [P, o]; }); ties.push([A, tl], [B, tr]); arc(at(F[2], 0.7), on(A, -1, -R * 0.98), 0, 0.001, 4); arc(at(F[4], 0.25), on(B, 1, -R * 0.86), 0, 0.001, 4); arc(at(F[1], 0.22), on(A, -1, R * 0.66), 0, 0.001, 4);
  const hit = th => { const cx = Math.cos(th), sy = Math.sin(th); let best = 1e9; for (const o of F) for (let i = 0; i < o.c.length - 1; i++) { const [ax, ay] = o.c[i], [bx, by] = o.c[i + 1], ex = bx - ax, ey = by - ay, det = cx * -ey + sy * ex; if (Math.abs(det) < 1e-9) continue; const t = (ax * -ey + ay * ex) / det, s = (cx * ay - sy * ax) / det; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6 && t < best) best = t; } return best < 1e8 ? best : R; };
  // the spokes: one for each strand, one or two between them where the gap is wide
  const S = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.1; S.push({ th: wrap(Math.atan2(Math.sin(a) * 0.85, Math.cos(a))), i, s: i, main: 1 }); } S.sort((a, b) => a.th - b.th);
  const all = []; S.forEach((x, k) => { all.push(x); const y = S[(k + 1) % n], gap = wrap(y.th - x.th), far = (hit(x.th) + hit(y.th)) / 2 * gap, m = n > 14 ? 1 : far > R * 0.42 ? 2 : 1; for (let j = 1; j <= m; j++) { const f = j / (m + 1) + q(-0.07, 0.07), up = y.i === (x.i + 1) % n; all.push({ th: wrap(x.th + gap * f), i: f < 0.5 ? x.i : y.i, s: up ? x.i + f : y.i + 1 - f, main: 0 }); } });
  all.forEach(x => { x.len = hit(x.th); }); const N = all.length; all.forEach((x, k) => { const a = all[(k + N - 1) % N].len, b = all[(k + 1) % N].len; x.out = Math.min(x.len * 0.9, (a + b + x.len * 2) / 4 * 0.88); }); const o2 = all.map((x, k) => (all[(k + N - 1) % N].out + 2 * x.out + all[(k + 1) % N].out) / 4); all.forEach((x, k) => { x.out = Math.min(x.len * 0.92, o2[k]); });
  return { F, arcs, all, ties, seed: W.id * 53 + 7 }; }

function build(W) { const S = W.silk, pl = S.plan, R = W.R, r = dice(pl.seed), q = (a, b) => a + (b - a) * r(), N = pl.all.length, A = [], B = [], eA = [], eB = [], D = [], dE = [], cut = i => W.seq.cut.has(i); let gone = 0, spiral = 0;
  const lenAt = th => { let a = pl.all[N - 1], b = pl.all[0]; for (let k = 0; k < N; k++) if (pl.all[k].th <= th) { a = pl.all[k]; b = pl.all[(k + 1) % N]; } const g = wrap(b.th - a.th) || 1, f = clamp(wrap(th - a.th) / g, 0, 1); let ds = b.s - a.s; if (ds > W.n / 2) ds -= W.n; if (ds < -W.n / 2) ds += W.n; return [a.len + (b.len - a.len) * f, (a.s + ds * f + W.n) % W.n]; };
  const mark = p => { const rr = Math.hypot(p[0], p[1]), [L, s] = lenAt(wrap(Math.atan2(p[1], p[0]))), k = clamp(rr / L, 0, 1.2); return [k >= 1 ? 0.12 : 1 - 0.88 * k * k, s]; }, seg = (a, b, w, g) => { const m = mark(a), k = mark(b); A.push(...a); B.push(...b); eA.push(m[0], m[1], w, g); eB.push(k[0], k[1], w, g); };
  const drops = (a, b, every, size) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.floor(L / every + r()); for (let i = 0; i < c; i++) { const t = (i + 0.5 + q(-0.25, 0.25)) / c, p = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t), m = mark(p); D.push(p[0], p[1] - size * 0.2, p[2]); dE.push(m[0], m[1], size * (r() < 0.12 ? q(1.3, 1.9) : q(0.6, 1.1)), r()); } };
  // a thread of m pieces that hangs by sag
  const run = (a, b, m, sag, w, g, every, size) => { let p = a; for (let i = 1; i <= m; i++) { const t = i / m, x = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; seg(p, x, w, g); if (every) drops(p, x, every, size); p = x; } };
  const loose = (a, L, w) => { let p = a, g = q(0.3, 0.9), v = q(-1, 1); for (let i = 0; i < 4; i++) { const x = [p[0] + Math.sin(v) * L / 4 * g, p[1] - L / 4, p[2] + q(-0.2, 0.2) * L / 4]; seg(p, x, w, 0.4); p = x; g *= 0.5; } drops(a, p, 0.02, 0.002); };
  for (const o of pl.arcs) for (let i = 0; i < o.c.length - 1; i++) { seg(o.c[i], o.c[i + 1], o.w, q(0.2, 0.6)); drops(o.c[i], o.c[i + 1], 0.035, 0.0024); }
  const pt = (x, rho) => { const k = rho / x.len; return [Math.cos(x.th) * rho, Math.sin(x.th) * rho, 0.03 * R * (1 - k * k) * 0.6]; }, big = W.n > 14, k = big ? 1.25 : 1;
  for (const x of pl.all) { if (cut(x.i)) { gone++; if (r() < 0.8) loose(pt(x, x.len), R * q(0.12, 0.3), 0.0009); continue; } const m = 8; for (let i = 0; i < m; i++) { const a = pt(x, R * 0.018 + (x.len - R * 0.018) * i / m), b = pt(x, R * 0.018 + (x.len - R * 0.018) * (i + 1) / m); seg(a, b, x.main ? 0.0013 * k : 0.001 * k, x.main ? 0.75 : 0.4); } drops(pt(x, x.out), pt(x, x.len), 0.05, 0.0019); }
  // from spoke to spoke: a piece of the winding, or, beside a gap, sometimes an end that hangs
  const wind = (rho, m0, m1, w, sag, every, size, miss) => { for (let c = m0; c < m1; c++) { const kk = c % N, x = pl.all[kk], y = pl.all[(kk + 1) % N], a = rho(c, x), b = rho(c + 1, y), cx = cut(x.i), cy = cut(y.i); if (cx && cy) continue; const pa = pt(x, a), pb = pt(y, b), L = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]); if (cx || cy) { if (r() < 0.3) loose(cx ? pb : pa, L * q(0.3, 0.7), w); continue; } if (miss && r() < miss) continue; run(pa, pb, L > 0.05 ? 4 : 2, L * sag * q(0.7, 1.4), w, q(0, 1), every, size); spiral++; } };
  // the hub: a few tight and crooked turns; then bare spokes; then the sticky thread, one line from outside in, wider apart towards the rim
  wind((c, x) => R * (0.022 + 0.062 * c / (N * 5)) * (1 + 0.16 * Math.sin(x.th * 3 + c * 0.7)), 0, N * 5, 0.0008, 0, 0, 0, 0.12);
  const T = big ? 34 : 25, wob = pl.all.map(() => q(-0.12, 0.12)); wind((c, x) => { const t = c / (N * T), i0 = R * 0.17; return i0 + (x.out - i0) * (0.8 * t + 0.2 * t * t) + R / T * 0.35 * wob[c % N] * Math.sin(c / N * 0.9); }, 0, N * T, 0.00085 * k, 0.055, 0.017 * k, 0.0021 * k, 0.012);
  // the outermost turns do not go all the way round: the spider turns back at the narrow sides, and fills the corners below and above
  for (let j = 1; j <= 3; j++) wind((c, x) => x.out + (x.len * 0.965 - x.out) * j / 3.6, 0, N, 0.0008, 0.05, 0.02, 0.002, 1 - clamp(0.75 - j * 0.16, 0, 1));
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [nm, a, z] of [['A', A, 3], ['B', B, 3], ['eA', eA, 4], ['eB', eB, 4]]) g.setAttribute(nm, new THREE.InstancedBufferAttribute(new Float32Array(a), z)); g.instanceCount = A.length / 3; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.8);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); dg.setAttribute('eA', new THREE.Float32BufferAttribute(dE, 4)); dg.boundingSphere = g.boundingSphere;
  if (S.silk.geometry) S.silk.geometry.dispose(); if (S.dew.geometry) S.dew.geometry.dispose(); S.silk.geometry = g; S.dew.geometry = dg; S.gone = gone; S.spokes = N; S.threads = A.length / 3; S.turns = spiral; W.drops = D.length / 3; }

function orbWeb(W) { const un = { R: { value: W.R }, shake: { value: 0 }, nS: { value: W.n }, K: { value: new Float32Array(24) } }, g = new THREE.Group(); g.position.copy(W.hub); g.rotation.y = Math.atan2(-W.d[1], W.d[0]); const silk = new THREE.Mesh(new THREE.BufferGeometry(), silkMat(un)), dew = new THREE.Points(new THREE.BufferGeometry(), dewM(un)); silk.name = 'silk'; dew.name = 'dew'; g.add(silk, dew); scene.add(g);
  W.silk = { g, silk, dew, un, K: un.K.value, plan: plan(W) }; build(W);
  // a turn or two of thread round the bark at each place it is made fast
  const mat = new THREE.MeshStandardMaterial({ color: 0xaeb6b4, roughness: 0.5 }); for (const [P, o] of W.silk.plan.ties) for (let i = 0; i < 2; i++) { const y = W.hub.y + o[1] + (i - 0.5) * 0.012, t = (y - P.y0) / P.h, m = new THREE.Mesh(new THREE.TorusGeometry(0.1 - 0.04 * t + 0.001, 0.0009, 4, 30), mat); m.position.set(P.x + P.tx * t, y, P.z + P.tz * t); m.rotation.set(Math.PI / 2 + 0.16 * (i ? 1 : -1), 0.1 * (i ? -1 : 1), 0); scene.add(m); } }
const shiver = (W, i, v) => { if (W.silk && i >= 0) W.silk.K[i] = Math.min(1.4, Math.max(W.silk.K[i], 0.35 + v)); };
const _v = new THREE.Vector2(); function webTick(webs, dt) { SH.fr.value = (SH.fr.value + 1) % 64; SH.hgt.value = renderer.getDrawingBufferSize(_v).y; if (scene.fog) SH.sky.value.copy(scene.fog.color); SH.sunC.value.copy(sun.color).multiplyScalar(sun.intensity * 0.32); SH.sunD.value.copy(sun.position).sub(sun.target.position).normalize(); SH.dew.value = 0.3 + 0.65 * clamp(Math.max(wx.fog, wx.rain, U.wet.value), 0, 1);
  for (const W of webs) { const S = W.silk; if (!S) continue; const k = Math.pow(0.12, dt); for (let i = 0; i < W.n; i++) S.K[i] *= k; W.shake *= k; S.un.shake.value = W.shake || 0; } }
export { orbWeb, build as webBuild, webTick, shiver };
