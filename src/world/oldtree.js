// The old trees of the patch forest as wood: a trunk under furrowed bark that has come away in places and left the silver wood bare, its crown snapped off, a hollow with a healed lip; boughs that go by elbows and
// knuckles, fork, and end in twigs or in splinters; and the short ends of boughs that somebody sawed off long ago: a swollen collar, a lip of bark, and on the cut the rings of its years and the cracks it dried with.
//   for (const _ of body(T, near)) ...   makes one tree's body bit by bit (it stops between bits, so that it can be made while somebody walks); T.made is the geometry when it is done
// How the trunk goes is forest.js's (T.surf, T.skin, T.q): the workings and the rings are set in it there, and nothing here moves them. Everything comes from the tree's own number, near and far alike.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { SM } from './gfx.js';
import { pbr } from './assets.js';

const LOW = Q.name === 'low' || Q.phone, MID = Q.name === 'medium', V3 = THREE.Vector3, { sin, cos, PI, min, max, abs, floor, exp, hypot, pow } = Math, TAU = PI * 2;
const cl = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, dice = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 974634777); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function n3(x, y, z) { const i = floor(x), j = floor(y), k = floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const a = h3(i, j, k), b = h3(i + 1, j, k), c = h3(i, j + 1, k), d = h3(i + 1, j + 1, k), e = h3(i, j, k + 1), f = h3(i + 1, j, k + 1), g = h3(i, j + 1, k + 1), h = h3(i + 1, j + 1, k + 1), p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, s = g + (h - g) * u, t = p + (q - p) * v; return t + (r + (s - r) * v - t) * w; }

const GLSL = `varying vec3 oP; varying vec4 oB; varying vec3 oN; float oH, oR; uniform sampler2D oD, oA;
float oh(vec3 p){ p=fract(p*.3183099+vec3(.1,.17,.13)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float on(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(oh(i),oh(i+vec3(1,0,0)),f.x),mix(oh(i+vec3(0,1,0)),oh(i+vec3(1,1,0)),f.x),f.y),mix(mix(oh(i+vec3(0,0,1)),oh(i+vec3(1,0,1)),f.x),mix(oh(i+vec3(0,1,1)),oh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const SKIN = `
 float far=length(vViewPosition), nr=smoothstep(11.,3.5,far); vec3 p=oP+vec3(oB.w*31.7,oB.w*7.3,oB.w*17.1), c; oR=.93;
 float pat=on(p*vec3(2.6,1.1,2.6)), grit=nr>0.?on(p*vec3(170.,60.,170.)):.5;
 if(oB.z<.5){
  // the bark: scanned, laid on from two sides by where the place is on the limb (so that there is no seam), once at the size of its plates and once large and faint so that it does not repeat; drained of its red; and over it the
  // long furrows the plates stand apart by
  vec2 tw=normalize(oP.xz+1e-5); vec2 ww=pow(abs(tw.yx),vec2(3.)); ww/=ww.x+ww.y; float sh=(on(p*vec3(3.,1.2,3.))-.5)*.10; vec2 ua=vec2(oP.x+sh,p.y)*1.15+oB.w*3., ub=vec2(oP.z+sh,p.y)*1.15+oB.w*5.+.37;
  vec3 sc=texture2D(oD,ua).rgb*ww.x+texture2D(oD,ub).rgb*ww.y; float ao=texture2D(oA,ua).r*ww.x+texture2D(oA,ub).r*ww.y, big=dot(texture2D(oD,ua*.31+.2).rgb*ww.x+texture2D(oD,ub*.31+.2).rgb*ww.y,vec3(.4)); float lu=dot(sc,vec3(.35,.45,.2)), e=nr>0.?on(p*vec3(74.,24.,74.)):.5;
  float a=abs(on(vec3(p.x*13.+sh*22.,p.y*1.05,p.z*13.+sh*22.))-.5)*2., fur=smoothstep(.0,.30,a); float hb=(.25+.75*smoothstep(.02,.30,lu))*(.35+.65*ao)*(.45+.55*fur)+.05*(e-.5);
  vec3 cb=mix(vec3(lu)*vec3(1.05,.98,.88),sc,.30)*1.12; cb*=mix(.30,1.06,fur)*mix(.45,1.,ao)*(.72+.55*pat)*(.75+2.2*big); cb*=.86+.28*grit;
  float li=smoothstep(.60,.82,on(p*vec3(9.,7.,9.)+40.)*.55+on(p*vec3(61.,57.,61.))*.45)*smoothstep(.2,.6,hb); cb=mix(cb,vec3(.225,.240,.190)*(.7+.5*e),li*.55);
  // the wood under it, grey as driftwood: fibres, and the long cracks it dried with, which wind with the trunk
  float fib=on(p*vec3(230.,5.,230.))*.6+on(p*vec3(90.,2.6,90.))*.4, ln=abs(on(p*vec3(15.,.75,15.)+3.)-.5), ck=smoothstep(.040,.004,ln)*smoothstep(.34,.6,on(p*vec3(5.,1.3,5.)+21.)); float hw=.30+.16*fib-ck*.85;
  vec3 cw=mix(vec3(.150,.128,.105),vec3(.330,.305,.270),fib*.65+.35*pat); cw=mix(cw,vec3(.20,.135,.085),smoothstep(.55,.8,on(p*vec3(3.,2.,3.)+60.))*.5); cw=mix(cw,vec3(.022,.017,.013),ck*.93); cw*=.8+.3*grit;
  float bare=smoothstep(.45,.55,oB.x+(on(p*vec3(13.,3.2,13.)+77.)-.5)*.5+(hb-.5)*.35+(e-.5)*.1); float lip=bare*(1.-bare)*4.; oH=mix(hb,hw-.35,bare); c=mix(cb,cw,bare)*(1.-.45*lip); oR=mix(.95,.80,bare)-.10*li;
  // moss where the rain stands: at the foot, and along the top of what lies level
  float ms=smoothstep(.52,.72,on(p*vec3(5.,3.,5.)+13.)*.7+on(p*vec3(38.,30.,38.))*.3+.26*smoothstep(.35,.95,oN.y)+oB.x*-.12); c=mix(c,vec3(.070,.082,.030)*(.6+.8*grit),ms*.55*smoothstep(-.2,.5,oN.y+.35));
 } else if(oB.z<1.5){
  // a sawn end: rings of its years about a heart that lies off the middle, rays, the cracks it dried with, the marks of the saw, and the dark that has come in from the rim
  vec2 h0=vec2(fract(oB.w*5.3)-.5,fract(oB.w*9.1)-.5)*.022, v=oP.xy-h0; float an=atan(v.y,v.x), r=length(v)*(1.+.10*(on(vec3(cos(an)*1.6,sin(an)*1.6,oB.w*9.))-.5)+.05*(on(vec3(v*45.,oB.w))-.5)), ring=r*(260.+90.*fract(oB.w*3.7)), f=fract(ring), late=smoothstep(.45,.92,f)*smoothstep(1.,.95,f)*max(nr,.25);
  float ray=on(vec3(cos(an)*26.,sin(an)*26.,r*30.)), kn=abs(on(vec3(cos(an)*2.7,sin(an)*2.7,oB.w*19.+r*5.))-.5), chk=smoothstep(.050*smoothstep(.0,.045,r)+.006,.004,kn)*smoothstep(.004,.02,r); float saw=on(vec3((v.x*.8+v.y*.6)*240.,(v.y*.8-v.x*.6)*7.,3.)), rim=smoothstep(.62,1.,oB.x);
  c=mix(vec3(.245,.200,.150),vec3(.120,.088,.060),late*.75); c*=.70+.35*ray+.25*saw; c=mix(c,vec3(.235,.225,.205),.45*on(vec3(v*24.,7.))); c*=1.-.55*rim; c=mix(c,vec3(.052,.040,.030),smoothstep(.5,.8,on(vec3(v*17.,oB.w*4.)))*.6); c=mix(c,vec3(.010,.008,.006),chk*.96); c*=.82+.34*grit; oH=.5-.16*late+.14*saw-1.5*chk; oR=.88;
 } else {
  // where it broke: torn fibre, paler, rotten and dark lower down
  float fib=on(p*vec3(120.,4.,120.)), f2=on(p*vec3(46.,3.,46.)); c=mix(vec3(.060,.040,.026),vec3(.290,.232,.165),smoothstep(.25,.8,fib*.6+f2*.4)); c=mix(c,vec3(.045,.028,.018),smoothstep(.25,1.,oB.x)*.8); oH=.8*fib+.5*f2; oR=.94;
 }
 c*=oB.y; diffuseColor.rgb*=c*1.55;`;
let OLD = null;
function oldwood() { if (OLD) return OLD; const m = OLD = SM({ color: 0xffffff, roughness: 0.9 }), scan = pbr('pine_bark'), prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.oD = { value: scan.map }; sh.uniforms.oA = { value: scan.aoMap || scan.roughnessMap };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 own; attribute vec4 bt; varying vec3 oP; varying vec4 oB; varying vec3 oN;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=own; oB=bt; oN=(modelMatrix*vec4(normal,0.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <map_fragment>', SKIN).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=min(roughnessFactor,oR);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition),n0=normal; float hh=oH*.014*(oB.z>.5?.22:1.); float ex=dFdx(hh),ey=dFdy(hh); vec3 r1=cross(dy,n0),r2=cross(n0,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(ex*r1+ey*r2); normal=normalize(abs(det)*n0+gr*smoothstep(26.,3.,length(vViewPosition))); }`); }; m.customProgramCacheKey = () => key() + '|oldwood'; return m; }

// what is being made: points, where each is in the wood (own), and bt: how bare (or, on an end, how far out), how much light gets there, which surface (0 skin, 1 sawn, 2 broken), the tree's number
class Mesh { constructor(seed) { this.p = []; this.o = []; this.b = []; this.i = []; this.s = seed; }
  v(p, ox, oy, oz, bare, ao, kind) { this.p.push(p.x, p.y, p.z); this.o.push(ox, oy, oz); this.b.push(bare, ao, kind, this.s); return this.p.length / 3 - 1; }
  band(a, b, n, flip) { for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; if (flip) this.i.push(a + j, a + j1, b + j, a + j1, b + j1, b + j); else this.i.push(a + j, b + j, a + j1, a + j1, b + j, b + j1); } }
  geo() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('own', F(this.o, 3)); g.setAttribute('bt', F(this.b, 4)); g.setIndex(this.i); g.computeVertexNormals(); return g; } }

const _d = new V3(), _n = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _p = new V3();
// a limb along a line: pts and how thick at each; end: 'twig', 'saw' or 'snap'
function limb(M, pts, rad, o) { const crv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = crv.getLength(), near = o.near, r0 = rad(0), sides = near ? cl(floor(r0 * 210), 6, LOW ? 9 : 22) : cl(floor(r0 * 80), 4, 9), step = near ? cl(r0 * 0.34, 0.022, 0.07) : 0.17, K = max(o.end === 'twig' ? 3 : 4, min(near ? 90 : 22, floor(L / step))), k = o.k, sd = o.seed;
  crv.arcLengthDivisions = 60; let pd = null; const N = new V3(), rn = max(0.02, r0 * 0.8); let last = 0, first = 0, tip = null;
  for (let i = 0; i <= K; i++) { const u = i / K, c = crv.getPointAt(u), t = crv.getTangentAt(u); if (!pd) { N.set(0.31, 0.17, 0.93); N.addScaledVector(t, -N.dot(t)).normalize(); } else { _q.setFromUnitVectors(pd, t); N.applyQuaternion(_q); N.addScaledVector(t, -N.dot(t)).normalize(); } pd = t.clone(); _b.crossVectors(t, N); const s = u * L, r = rad(u), isEnd = i === K; first = M.p.length / 3;
    for (let j = 0; j < sides; j++) { const a = j / sides * TAU, ca = cos(a), sa = sin(a), tw = a + s * o.wind, lob = 1 + 0.13 * sin(2 * tw + sd) + 0.10 * sin(3 * tw + sd * 2.3 + 1.7 * s), nz = near ? (n3(ca * 2.2 + sd, s * 5.5, sa * 2.2) - 0.5) * 0.34 + (n3(ca * 6 + sd, s * 17, sa * 6) - 0.5) * 0.13 : (n3(ca * 2.2 + sd, s * 5.5, sa * 2.2) - 0.5) * 0.34; let x = 0; const rr = r * (lob + nz * (o.end === 'twig' && u > 0.8 ? 0.4 : 1));
      if (isEnd && o.end === 'saw') x = ca * o.tx * r + sa * o.ty * r + (near ? (n3(ca * 5, sa * 5, sd) - 0.5) * 0.006 : 0); if (isEnd && o.end === 'snap') x = r * (0.2 + 2.4 * pow(n3(ca * 2.6 + sd, sa * 2.6, 3.3), 2) + 0.9 * n3(ca * 7 + sd, sa * 7, 1.1)) * o.jag;
      _p.copy(c).addScaledVector(N, ca * rr).addScaledVector(_b, sa * rr).addScaledVector(t, x); const base = cl(1 - s / (r0 * 1.6)); M.v(_p, cos(tw) * rn, s + sd, sin(tw) * rn, cl(o.bare(u, s)), 0.62 + 0.38 * (1 - base), 0); }
    if (i) M.band(last, first, sides, k); last = first; if (isEnd) tip = { c, t, N: N.clone(), B: _b.clone(), r, s }; }
  const { c, t, r } = tip; if (o.end === 'twig') { const e = M.v(_p.copy(c).addScaledVector(t, r * 2.5), 0, L, 0, 1, 1, 0); for (let j = 0; j < sides; j++) M.i.push(last + j, last + (j + 1) % sides, e); return tip; }
  // the end: from the bark's lip in to the wood, and over the cut to the middle
  const saw = o.end === 'saw', kind = saw ? 1 : 2, rings = near ? saw ? [1.04, 0.97, 0.90, 0.72, 0.5, 0.28] : [0.92, 0.8, 0.6, 0.36] : saw ? [0.97, 0.5] : [0.7]; let prev = last, from = last;
  rings.forEach((q, w) => { const lipN = saw && near && w < 2, f = M.p.length / 3; for (let j = 0; j < sides; j++) { const a = j / sides * TAU, ca = cos(a), sa = sin(a), P0 = from * 3 + j * 3; let x; _p.set(M.p[P0], M.p[P0 + 1], M.p[P0 + 2]).sub(c); const lx = _p.dot(tip.N), ly = _p.dot(tip.B); if (saw) x = (lx * o.tx + ly * o.ty) * q + (lipN ? w ? 0.001 : 0.004 : -min(0.012, r * 0.12)) + (near ? (n3(lx * q * 40 + sd, ly * q * 40, 2) - 0.5) * 0.004 : 0); else { const z = _p.dot(t); x = z * pow(q, 1.6) * (0.4 + 0.9 * n3(ca * 4 * q + sd, sa * 4 * q, 7.7)) - r * o.deep * (1 - q * q); }
      _p.copy(c).addScaledVector(tip.N, lx * q).addScaledVector(tip.B, ly * q).addScaledVector(t, x); if (lipN) M.v(_p, ca * rn, L + sd + w * 0.01, sa * rn, 0.1, w ? 0.45 : 0.9, 0); else if (saw) M.v(_p, lx * q, ly * q, 0, q, w === 2 ? 0.55 : 1, 1); else M.v(_p, ca * rn * q, x * 1.0 + sd, sa * rn * q, 1 - q, 0.45 + 0.55 * q, 2); }
    M.band(prev, f, sides, k); prev = f; });
  const m = M.v(_p.copy(c).addScaledVector(t, saw ? -min(0.012, r * 0.12) : -r * o.deep), 0, 0, 0, saw ? 0 : 1, saw ? 1 : 0.4, kind); for (let j = 0; j < sides; j++) M.i.push(prev + j, prev + (j + 1) % sides, m); return tip; }

// a bough and what grows from it: it goes by elbows, is swollen where it leaves the trunk and at every fork, and thins from fork to fork
function bough(M, R, start, dir, r0, len, depth, near, seed, inside, wind) { const n = depth === 0 ? 7 : depth === 1 ? 5 : 4, pts = [start.clone()], d = dir.clone().normalize(), forks = []; let p = start.clone(); if (inside) { p = p.clone().addScaledVector(d, inside); pts.push(p); } const seg = len / n;
  for (let k = 0; k < n; k++) { const e = depth === 0 ? 0.85 : 0.95, ax = _n.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize(), a = (k === 0 ? 0.2 : k & 1 ? 0.55 + e * R() * 0.7 : 0.12 + 0.3 * R()); d.applyAxisAngle(ax, a); d.y += (k > n * 0.5 ? 0.26 : 0.02) * (depth ? 0.6 : 1) + (R() - 0.55) * 0.14; if (depth === 0 && k < 3) { d.x += dir.x * 0.35; d.z += dir.z * 0.35; } d.normalize(); p = p.clone().addScaledVector(d, seg * (0.7 + 0.6 * R())); pts.push(p); if (k < n - 1) forks.push([pts.length - 1, p.clone(), d.clone(), R(), R(), R(), R()]); }
  const T = pts.length - 1, snap = depth < 2 && R() < (depth ? 0.25 : 0.55), endR = snap ? 0.42 : 0.17, bl = R(), rad = u => { let q = 1 - (1 - endR) * pow(u, 0.72); if (depth === 0) q *= 1 + 0.95 * exp(-pow(u * len / (r0 * 1.5), 1.4)); else q *= 1 + 0.55 * exp(-pow(u * len / (r0 * 1.6), 1.4)); for (const f of forks) if (f[3] < 0.86) { const x = (u - f[0] / T) * len / (r0 * 1.15); q *= 1 + 0.20 * exp(-x * x); } return max(0.0026, r0 * q); };
  limb(M, pts, rad, { near, k: true, seed, wind, end: snap ? 'snap' : 'twig', jag: 1.1, deep: 0.6, bare: u => 0.18 + 0.75 * pow(u, 0.7) * (0.5 + bl) + (depth ? 0.18 : 0) });
  if (depth < 2) for (const f of forks) { if (f[3] > (depth ? 0.72 : 0.86)) continue; const t = f[2], ax = _n.set(f[4] - 0.5, f[5] - 0.5, f[6] - 0.5).cross(t).normalize().clone(), dd = t.clone().applyAxisAngle(ax, 0.75 + 0.6 * f[4]); dd.y += 0.22; const rr = rad(f[0] / T) * (0.42 + 0.22 * f[5]); if (rr < 0.004) continue; bough(M, R, f[1], dd, rr, len * (0.30 + 0.28 * f[6]) * (depth ? 0.8 : 1), depth + 1, near, seed + f[0] * 3.7 + 1, 0, wind); } }

function* body(T, near) { const R = dice(T.slot * 7717 + 91), M = new Mesh((T.slot * 0.137) % 1), R0 = T.R0, H = T.H, lobe = T.tw / T.lob;
  // stubs and the hollow first, because the trunk swells round them
  const S = T.stubs.map((s, i) => ({ ...s, r: R0 * s.r, len: s.len * (0.7 + 0.5 * R()), how: i === 3 || R() < 0.2 ? 'snap' : 'saw', bend: [R() - 0.5, R() - 0.2, R() - 0.5], tx: (R() - 0.5) * 0.7, ty: (R() - 0.5) * 0.7, dry: R() })), K = T.hollow, knots = S.map(s => [s.h, s.th, s.r]);
  const near1 = near ? LOW ? 0.45 : MID ? 0.7 : 1 : 0, ns = near ? floor(48 + 46 * near1) : 30, nh = near ? floor(60 + 70 * near1) : 32, f0 = ((T.face % TAU) + TAU) % TAU, hs = [], ths = [], ex = near ? floor(26 + 10 * near1) : 24; for (let i = 0; i <= nh; i++) hs.push(-0.35 + (H + 0.35) * i / nh); for (let i = 0; i <= ex; i++) hs.push(T.fh - 0.56 + 1.12 * i / ex); hs.sort((a, b) => a - b); for (let j = 0; j < ns; j++) ths.push(j / ns * TAU); for (let j = 0; j <= ex; j++) ths.push((f0 - 0.98 + 1.96 * j / ex + TAU) % TAU); ths.sort((a, b) => a - b); const n = ths.length, s7 = T.slot * 13.7;
  const bareAt = (th, h) => { const a = th + lobe * h, u = h / H; return cl((n3(cos(a) * 1.25 + s7, h * 0.62, sin(a) * 1.25) - 0.40) * 1.7 + 0.42 * ss(0.55, 1, u) - 0.25 * ss(0.8, 0.1, h)); };
  const jag = th => 0.5 * pow(n3(cos(th) * 2 + s7, sin(th) * 2, 4.4), 1.5) + 0.22 * n3(cos(th) * 6 + s7, sin(th) * 6, 9.1);
  let prev = -1, row = 0; const P = new V3(); for (const h0 of hs) { const u = h0 / H, up = ss(0.86, 1, u), f = M.p.length / 3; for (const th of ths) { const h = h0 + up * (jag(th) - 0.25) * 0.9; P.copy(T.surf(th, min(h, H))); P.y = h; const plain = T.q(P); T.skin(P); const dth = abs(Math.atan2(sin(th - T.face), cos(th - T.face))), calm = ss(1.25, 1.75, plain) * (dth < 1.62 && h > 0.85 && h < 1.85 ? ss(1.45, 1.62, dth) * 0.88 + 0.12 : 1); let bare = plain < 1.7 ? 0 : bareAt(th, h) * (0.25 + 0.75 * calm), ao = 0.66 + 0.34 * ss(0, 0.9, h), out = 0;
      const a = th + lobe * h, ca = cos(a), sa = sin(a), arc = d => abs(Math.atan2(sin(th - d), cos(th - d))) * R0;
      { const fl = n3(ca * 4.6 + s7, h * 1.05, sa * 4.6), rd = abs(fl - 0.5) * 2; out += (ss(0, 0.42, rd) - 0.62) * 0.050 * (0.55 + 0.45 * n3(ca + s7, h * 0.4, sa)); ao *= 0.60 + 0.40 * ss(0.02, 0.4, rd); }   // the great furrows, which the trunk stands in like a bundle
      if (near) out += (abs(n3(ca * 13 + s7, h * 3.1, sa * 13) - 0.5) - 0.2) * 0.034 * (1 - bare) + (n3(ca * 9 + s7, h * 8, sa * 9) - 0.5) * 0.014;
      out -= 0.013 * ss(0.42, 0.6, bare); for (const [kh, kt, kr] of knots) { const d = hypot(h - kh, arc(kt)) / (kr * 1.9); if (d < 2) { out += kr * 0.42 * exp(-d * d * 1.6) + (near ? 0.012 * sin(d * 9) * exp(-d * d) : 0); bare *= ss(0.2, 1, d); } }
      { const d = hypot((h - K.h) / K.sy, arc(K.th) / K.sx) * (1 + 0.16 * (n3(ca * 7, h * 9, s7) - 0.5)); if (d < 2.4) { out += 0.045 * exp(-pow((d - 1.25) / 0.34, 2)); if (near) out -= 0.24 * (1 - ss(0.55, 1.02, d)); ao *= 0.05 + 0.95 * ss(0.6, 1.1, d); bare *= ss(0.8, 1.6, d); } }
      out *= calm; if (up > 0) ao *= 1; P.x += cos(th) * out; P.z += sin(th) * out; M.v(P, ca * R0, h, sa * R0, bare, ao, 0); }
    if (prev >= 0) M.band(prev, f, n, false); prev = f; if (near && ++row % 4 === 0) yield; }
  // the crown, where it snapped: a wall of splinters, and the rotten hollow inside it
  { const ax = T.axis(H); let from = prev; for (const [q, dn] of near ? [[0.80, 0.02], [0.66, 0.16], [0.5, 0.42], [0.3, 0.6]] : [[0.7, 0.12], [0.35, 0.5]]) { const f = M.p.length / 3; for (let j = 0; j < n; j++) { const a = from * 3 + j * 3, b = prev * 3 + j * 3; void b; _p.set(ax[0] + (M.p[a] - ax[0]) * q, M.p[a + 1] - dn - 0.12 * (n3(cos(ths[j]) * 5 + s7, sin(ths[j]) * 5, q * 9) - 0.2), ax[1] + (M.p[a + 2] - ax[1]) * q); M.v(_p, cos(ths[j]) * R0 * q, _p.y, sin(ths[j]) * R0 * q, 1 - q, 0.25 + 0.75 * q, 2); } M.band(prev, f, n, false); prev = f; } const m = M.v(_p.set(ax[0], H - 0.7, ax[1]), 0, H, 0, 1, 0.15, 2); for (let j = 0; j < n; j++) M.i.push(prev + j, m, prev + (j + 1) % n); void from; }
  if (near) yield;
  // boughs
  for (const b of T.boughs) { const d = new V3(cos(b.th), b.up * 0.75, sin(b.th)).normalize(), r = R0 * b.r * 1.05, st = T.surf(b.th, b.h, -R0 * 0.55); bough(M, R, st, d, r, b.len * 1.12, 0, near, b.th * 3.1 + T.slot, R0 * 0.5, 1.6 * (T.tw > 0 ? 1 : -1)); if (near) yield; }
  // what was cut
  for (const s of S) { const d = new V3(cos(s.th), s.up, sin(s.th)).normalize(), st = T.surf(s.th, s.h, -s.r * 1.3), a = st.clone().addScaledVector(d, s.r * 1.3), pts = [st, a, a.clone().addScaledVector(d, s.len * 0.5)], d2 = d.clone().add(new V3(...s.bend).multiplyScalar(0.55)).normalize(); pts.push(pts[2].clone().addScaledVector(d2, s.len * 0.6)); const L = s.r * 1.3 + s.len * 1.1, c0 = s.r * 1.3 / L; limb(M, pts, u => { const x = (u - c0) * L / s.r; return s.r * (0.60 + 0.62 * exp(-pow(max(0, x + 0.25) / 0.42, 1.5)) + 0.13 * exp(-pow((x - 0.62) / 0.24, 2)) - 0.06 * ss(0.8, 3, x)); }, { near, k: true, seed: s.th * 5 + T.slot, wind: 1.1, end: s.how, tx: s.tx, ty: s.ty, jag: 0.8, deep: 0.5, bare: u => s.dry > 0.55 ? ss(c0 + 0.12, c0 + 0.3, u) * 0.95 : 0.08 + 0.3 * u }); }
  if (near) yield; T.made = M.geo(); }
export { body, oldwood };
