// The lustres: four black things standing among the green lamps of the forest, each a different body with one human part to it. They do not look at the walker, follow, flee or want
// anything; they hold still so slowly that you are not sure they moved, and now and then all four are facing the same empty place. Their skin is one block of 28 by 16 marks each, wrapped
// round the body by its texture coordinates: what the hand presses into it is seen (the body gives along its normals, up to 6 cm), heard (the deep engine's pressed block, docs/island/DEEP-DESIGN.md
// 6.3) and kept; an impression stays, then slides along the body and thins, and is gone in about eight minutes. Worked where the walker looks: the left button held is a hand laid on it, a click a slap.
// The skin is black soft plastic gone wet: a clear coat, drops running down it, the owner's blue-white flecks in it (painted in the model's own colours; light glints in them, a few at a time, as the eye moves), and over it a thin film of oil whose colours turn with the angle and pool under a hand.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { camera } from '../world/gfx.js';
import { groundH } from '../world/land.js';
import { addObj, colliders } from '../world/things.js';
import { NOISE, RINGS } from '../world/ground.js';
import { wavy, drop as ripple } from '../world/ripples.js';
import { A, post } from '../core/audio.js';
import { deepOn, deepSet, deepOff, tableSend, tablePress, tablePatch, dentPress, GX, GY } from '../core/deep.js';
import { G, P, rel } from '../game/state.js';
import { sd } from '../game/hands.js';
import { HOOKS } from '../game/input.js';
import { part, model, keep } from './index.js';
import { FO, CLEARING, LAMPS, WAY, depth, shade } from './forest2.js';

const LOW = Q.name === 'low', V3 = THREE.Vector3, N = GX * GY, TAU = Math.PI * 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// the four. size: the stand-in's box; r and far: how near the hand must be; tool: which end of the engine's pressing is its own; hz: its base; form and fcut: the block's stuff and its ceiling;
// flow: how an impression travels, in cells a second round (u) and along (v) the body: down the arch and the coat, round the basin's rim, along the twisted ribs. wrapU: the block joins round (it does on all four)
const KINDS = [
  { kind: 'arch', name: 'the black arch', size: [1.68, 2.3, 0.48], r: 0.85, tool: 'pull', hz: 73, form: 'vellum', fcut: 640, flow: [0, -0.036], wrapU: true },
  { kind: 'column', name: 'the black coat', size: [0.81, 1.9, 0.82], r: 0.5, tool: 'smear', hz: 110, form: 'plaster', fcut: 760, flow: [0, -0.034], wrapU: true },
  { kind: 'basin', name: 'the black basin', size: [1.61, 1.1, 1.61], r: 0.85, tool: 'carve', hz: 55, form: 'vellum', fcut: 520, flow: [0.04, 0], wrapU: true },
  { kind: 'lattice', name: 'the black ribs', size: [0.99, 2.6, 1.0], r: 0.55, tool: 'twist', hz: 147, form: 'plaster', fcut: 860, flow: [0.022, 0.03], wrapU: true }];
// the way from the clearing to the cave (forest2.js keeps it to itself): nothing stands on it
const BACK = [[0, 983], [9, 1010], [15, 1040], [20, 1060]];
const segDist = (w, x, z) => { let b = 1e9; for (let i = 1; i < w.length; i++) { const [ax, az] = w[i - 1], dx = w[i][0] - ax, dz = w[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return b; };
const B = KINDS.map((k, i) => Object.assign({ i, id: 'lus' + i, d: new Float32Array(N), sw: new Float32Array(N), acc: [0, 0], x: 0, y: 0, z: 0, yaw: 0, set: false, grp: null, obj: null, mixer: null, idle: null, lean: null, crown: null, mat: null, tex: null, sent: false, on: false, hit: new V3(), u: 0.5, v: 0.5, pu: 0.5, pv: 0.5, speed: 0, press: 0, pressT: 0, still: 0, held: 0, act: null, hard: [], away: false, lastTouch: -1e9, rc: null, box: [0, 1, 0, 1], boxY: [0, 1], scale: new V3(1, 1, 1), feet: null, dirty: false, presses: 0, slaps: 0, water: null }, k));
const L = { t: 0, nextAct: 70, nextAll: 600, all: null, events: [], placed: false, hold: null, down: false, downT: 0, sounding: [], sim: false, seed: 9241, ready: false };
// the game's own dice for what they do, so a kept game and a test go the same way
const rnd = () => { let t = (L.seed = (L.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, rr = (a, b) => a + (b - a) * rnd();

// ---------- where they stand: within 45 m of the clearing, within 12 m of a green lamp, 9 m from each other, on level ground clear of trees, logs, water and the two ways
function free(x, z, r) { for (const c of colliders) { if (c.x0 !== undefined) { if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false; } else if (c.r !== undefined && Math.hypot(c.x - x, c.z - z) < c.r + r) return false; }
  for (const t of FO.trees || []) if (Math.hypot(t.x - x, t.z - z) < 2.2 + r) return false; for (const p of FO.pools || []) if (Math.hypot(p.x - x, p.z - z) < p.r * 1.4 + r) return false; for (const l of FO.logs || []) if (l.x !== undefined && Math.hypot(l.x - x, l.z - z) < (l.L || 6) / 2 + r) return false; return true; }
const level = (x, z, r) => { let lo = 1e9, hi = -1e9; for (let k = 0; k < 13; k++) { const a = k * 2.4, q = r * Math.sqrt(k / 12), h = groundH(x + Math.cos(a) * q, z + Math.sin(a) * q); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo; };
function place(flat) { const near = LAMPS.map(l => [l[0], l[1]]).filter(l => Math.hypot(l[0] - CLEARING[0], l[1] - CLEARING[1]) < 57), got = [];
  for (const b of B) { let best = null, bs = 1e9; for (const l of near) for (let k = 0; k < 40; k++) { const a = k * 2.39996 + b.i, q = 4.5 + 6.5 * ((k * 0.618) % 1), x = l[0] + Math.cos(a) * q, z = l[1] + Math.sin(a) * q, dc = Math.hypot(x - CLEARING[0], z - CLEARING[1]);
      if (dc > 44 || dc < 11 || segDist(WAY, x, z) < 3 || segDist(BACK, x, z) < 3 || got.some(g => Math.hypot(g[0] - x, g[1] - z) < 10) || depth(x, z) < 0.5) continue; const lv = level(x, z, b.r + 0.5); if (lv > flat || !free(x, z, b.r + 0.6)) continue;
      // the nearer a lamp's light, the better (but not under the post); a lamp already taken is worse; level ground best
      const s = lv * 20 + Math.abs(q - 6) * 0.3 + (got.some(g => g[2] === l) ? 6 : 0); if (s < bs) { bs = s; best = [x, z, l]; } }
    if (!best) return false; got.push(best); b.x = best[0]; b.z = best[1]; b.yaw = wrap(b.i * 1.9 + 0.7); b.set = true; } return true; }

// ---------- the skin
// the film's colour by the cosine of the angle to the eye and the film's thickness: interference in a film of oil (n 1.33) 280 to 430 nm thick (chosen so that it is mostly petrol blue, with violet, teal and green and a little gold, and almost never orange or red), at three wavelengths, then greyed toward its own
// brightness so it is never the whole rainbow at once. The shader works it out; on low it reads the same numbers from this picture
const filmAt = (cv, th) => { const ct = Math.sqrt(1 - (1 - cv * cv) / 1.77), d = 280 + 150 * th, I = [640, 540, 445].map(l => 0.5 - 0.5 * Math.cos(TAU * 2 * 1.33 * d * ct / l)), g = I[0] * 0.3 + I[1] * 0.45 + I[2] * 0.25; return I.map(v => g + (v - g) * 0.52); };
let LUT = null; const lut = () => { if (LUT) return LUT; const w = 64, h = 32, a = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = filmAt(i / (w - 1), j / (h - 1)), k = (j * w + i) * 4; a[k] = c[0] * 255; a[k + 1] = c[1] * 255; a[k + 2] = c[2] * 255; a[k + 3] = 255; } LUT = new THREE.DataTexture(a, w, h, THREE.RGBAFormat); LUT.magFilter = LUT.minFilter = THREE.LinearFilter; LUT.wrapT = THREE.MirroredRepeatWrapping; LUT.needsUpdate = true; return LUT; };
const FILM = `vec3 film(float cv,float th){
#ifdef LS_LUT
  return texture2D(lsLut,vec2(cv,th)).rgb;
#else
  float ct=sqrt(1.-(1.-cv*cv)/1.77); vec3 I=.5-.5*cos(6.2832*2.*1.33*(280.+150.*th)*ct/vec3(640.,540.,445.)); float g=dot(I,vec3(.3,.45,.25)); return mix(vec3(g),I,.52);
#endif
}`;
const HASH = `float lh(vec3 c){ return fract(sin(dot(c,vec3(12.9898,78.233,37.719)))*43758.5453); } vec3 lh3(vec3 c){ return fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453); }
  float ln3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(lh(i),lh(i+vec3(1,0,0)),f.x),mix(lh(i+vec3(0,1,0)),lh(i+vec3(1,1,0)),f.x),f.y),mix(mix(lh(i+vec3(0,0,1)),lh(i+vec3(1,0,1)),f.x),mix(lh(i+vec3(0,1,1)),lh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// The marks are wrapped round the body by which way each part of it faces (round: the angle of where it is across the body against whether it faces front or back; along: its height). The models'
// own texture coordinates are a flat picture from the front, which would put every mark on the front and the back at once. Where round has no meaning (a point facing straight up or
// down in the middle) the body does not give.
// the body gives where it is marked, along its normals, before the bones move it, so the model's own movements still work. lsSc: the model's own scale (its points are stored small), so a mark is metres
const VPARS = 'uniform sampler2D lsMark; uniform vec4 lsBox; uniform vec2 lsBoxY, lsOff; uniform vec3 lsSc, lsCam; varying vec3 vLo, vLc; varying vec2 vLm, vLu;\n';
const VERT = `#include <begin_vertex>
  { vec2 q=vec2(clamp((position.x-lsBox.x)/lsBox.y,-1.,1.),normal.z+.35*clamp((position.z-lsBox.z)/lsBox.w,-1.,1.)); float rq=length(q); vec2 lu=vec2(fract(atan(q.y,q.x)/6.2832+.75),clamp((position.y-lsBoxY.x)*lsBoxY.y,0.,1.)); vLu=lu; vec2 lt=((lu-lsOff)*vec2(${GX - 1}.,${GY - 1}.)+.5)/vec2(${GX}.,${GY}.); vec4 mk=texture2D(lsMark,lt); vLm=mk.rg;
    vec3 nw=normalize(normal/lsSc); transformed+=nw*(mk.g*.01-mk.r*.06)*smoothstep(.04,.22,rq)/lsSc; vLo=position*lsSc; vLc=lsCam*lsSc; }`;
// drops running down it, slow, as small bumps in the normal (not on low)
const DROPS = `#include <normal_fragment_maps>
#ifndef LS_LUT
  { vec2 du=vLu*vec2(64.,1.); float col=floor(du.x), hc=lh(vec3(col,7.,3.)), sp=.003+.006*lh(vec3(col,1.,9.)), y=1.-fract(hc*13.+lsT*sp), dy=(vLu.y-y)*95., dx=(fract(du.x)-.5)*2.4;
    float h=(exp(-dy*dy-dx*dx*2.)+.3*exp(-dx*dx*5.)*exp(-dy*.25)*step(0.,dy))*step(.7,hc); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
    vec2 dh=vec2(dFdx(h),dFdy(h))*.5; normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2)); }
#endif`;
const FPARS = 'uniform sampler2D lsLut; uniform float lsT, lsBr; uniform vec3 lampP[9]; varying vec3 vLo, vLc; varying vec2 vLm, vLu;\n' + HASH + '\n' + FILM + '\n';
// what light does on it, after the forest has had its say (vCan: x the lamps' light here, y the sky's share, z how deep in the forest). The lamps are the nine green ones; nothing here is a light in the scene
const OUT = `{ vec3 N=normalize(normal), V=normalize(vViewPosition); float cv=clamp(dot(N,V),0.,1.), fr=.04+.96*pow(1.-cv,5.), gr=pow(1.-cv,2.2);
  float th=clamp(ln3(vLo*1.4+vec3(0.,lsT*.03,lsT*.017))*.7+ln3(vLo*4.1-vec3(lsT*.045))*.25-.08+.3*vLm.y+.45*vLm.x+.06*lsBr,0.,1.); float pool=1.+1.8*vLm.y+2.2*vLm.x; vec3 fc=film(cv,th);
  vec3 q=vLo/.006, cc=floor(q); float fk=0.;
#ifdef USE_COLOR
  fk=smoothstep(.06,.17,vColor.g)*step(.93,lh(cc))*smoothstep(.5,.15,length(fract(q)-.5-(lh3(cc+3.)-.5)*.35));
#endif
  vec3 cn=normalize(N+(lh3(cc)-.5)*1.7);
  vec3 wl=mix(lampC,vec3(dot(lampC,vec3(.333))),.7); float sp=0., br=0., gl=0., tr=0.;
  for(int i=0;i<9;i++){ vec3 d=(viewMatrix*vec4(lampP[i],1.)).xyz+vViewPosition; float qq=dot(d,d); if(qq>900.) continue; vec3 Ld=d*inversesqrt(qq); float a=1.-qq/900.; a=a*a*9./(1.+qq*.16); float nl=dot(N,Ld); vec3 H=normalize(Ld+V); float nh=max(dot(N,H),0.);
    sp+=a*(pow(nh,600.)*2.4+pow(nh,48.)*.1)*step(0.,nl); br+=a*(pow(nh,12.)*.7+.12)*max(nl,0.)*(.25+gr); gl+=a*pow(max(dot(cn,H),0.),90.)*(1.-.6*max(nl,0.)); tr+=a*pow(max(dot(V,-Ld),0.),6.)*pow(1.-cv,5.); }
  float sky=vCan.y*(.25+.75*day);
  outgoingLight+=lampC*sp + fc*wl*br*(.5+1.1*fr)*pool + fc*(.003+.085*gr+.05*vLm.x)*sky*pool + vec3(.86,.92,1.)*fk*(gl*1.8+.025*sky*pow(max(dot(cn,V),0.),160.))*(1.-fr) + vec3(.026,.017,.009)*tr*dot(lampC,vec3(.333)); }`;
function skin(b, src, painted) { const m = new THREE.MeshStandardMaterial({ color: painted ? 0xffffff : 0x050506, vertexColors: !!painted, roughness: 0.13, metalness: 0, normalMap: src && src.normalMap || null, roughnessMap: src && src.roughnessMap || null, envMapIntensity: 0.85 }); if (m.normalMap) m.normalScale.set(0.22, 0.22); m.name = 'film'; m.defines = LOW ? { LS_LUT: '' } : {};
  const u = { lsMark: { value: b.tex }, lsBox: { value: new THREE.Vector4(...b.box) }, lsBoxY: { value: new THREE.Vector2(...b.boxY) }, lsOff: { value: new THREE.Vector2() }, lsSc: { value: b.scale }, lsCam: { value: new V3() }, lsLut: { value: LOW ? lut() : null }, lsT: { value: 0 }, lsBr: { value: 0 } }; b.uni = u;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = VPARS + sh.vertexShader.replace('#include <begin_vertex>', VERT); sh.fragmentShader = FPARS + sh.fragmentShader.replace('#include <normal_fragment_maps>', DROPS).replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_COLOR\n  diffuseColor.rgb*=mix(1.,.45,smoothstep(.06,.17,vColor.g));\n#endif'); };
  m.customProgramCacheKey = () => 'lustre' + (LOW ? 'L' : ''); m.extra = [b.tex]; return shade(m, { name: 'lustre', out: OUT }); }
const water = () => shade(wavy(new THREE.MeshStandardMaterial({ color: 0x060807, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.8 }), { name: 'lustre', noise: NOISE, rings: RINGS, slope: 's+=vec2(gn(p*7.+gt*.1)-.5,gn(p*7.-gt*.08+3.)-.5)*.01;' }), { name: 'basin' });

// the picture the vertex shader reads the marks from: red how deep, green the swelling under a still hand
function upload(b) { if (!b.tex) return; const a = b.tex.image.data; for (let k = 0; k < N; k++) { a[k * 4] = Math.round(Math.min(1, b.d[k]) * 255); a[k * 4 + 1] = Math.round(Math.min(1, b.sw[k]) * 255); } b.tex.needsUpdate = true; if (b.uni) b.uni.lsOff.value.set(b.acc[0] / (GX - 1), b.acc[1] / (GY - 1)); }

// ---------- an impression travels: whole cells are moved on the marks themselves, the part of a cell between is the shader's (lsOff), so it slides; each second it thins and spreads a little
const THIN = Math.exp(-1 / 165), SPREAD = 0.012;
function flow(b, sec) { const d = b.d, o = new Float32Array(N); for (let s = 0; s < sec; s++) { b.acc[0] += b.flow[0]; b.acc[1] += b.flow[1];
    for (let ax = 0; ax < 2; ax++) while (Math.abs(b.acc[ax]) >= 1) { const st = Math.sign(b.acc[ax]); b.acc[ax] -= st; o.set(d); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { let si = i - (ax === 0 ? st : 0), sj = j - (ax === 1 ? st : 0); if (si < 0 || si >= GX) { if (!b.wrapU) { d[j * GX + i] = 0; continue; } si = (si + GX) % GX; } d[j * GX + i] = sj < 0 || sj >= GY ? 0 : o[sj * GX + si]; } }
    o.set(d); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const k = j * GX + i, c = o[k], at = (ii, jj) => { if (jj < 0 || jj >= GY) return c; if (ii < 0 || ii >= GX) { if (!b.wrapU) return c; ii = (ii + GX) % GX; } return o[jj * GX + ii]; }, v = THIN * (c * (1 - 4 * SPREAD) + SPREAD * (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1))); d[k] = v < 0.002 ? 0 : v; } }
  b.dirty = true; }
const any = b => { for (let k = 0; k < N; k++) if (b.d[k] > 0) return true; return false; };
// the deepest place of the marks, and how deep: for the test and for nothing else
function centre(b) { let m = 0, mi = 0; for (let k = 0; k < N; k++) if (b.d[k] > m) { m = b.d[k]; mi = k; } let sx = 0, sy = 0, sw = 0; const ci = mi % GX, cj = (mi / GX) | 0; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const w = b.d[j * GX + i]; if (w < m * 0.5) continue; let di = i - ci; if (b.wrapU && Math.abs(di) > GX / 2) di -= Math.sign(di) * GX; sx += (ci + di) * w; sy += j * w; sw += w; } return { depth: m, x: sw ? sx / sw + b.acc[0] : ci, y: sw ? sy / sw + b.acc[1] : cj }; }

// ---------- the engine's side
const eng = b => { if (!A.ready) return false; if (!b.sent) { tableSend(b.id, { heal: 0, data: Array.from(b.d), tools: { [b.tool]: [0, 0] } }); b.sent = true; } return true; };
const VOICE = b => ({ form: b.form, fcut: b.fcut, fres: 0.15, driftr: 0.66, driftx: 0.8, drifty: 0.35, ringing: 0.7, steep: 1 });
// beside it, quiet, a breath with a vowel in it
const BREATHV = { algo: 6, level2: 0, level3: 0, level4: 0, form: 'oo', morph: 30, air: 96, body: 70, atk: 40, dec: 80, sus: 110, rel: 55, ftype: 'lp', cut: 52, res: 8 };
const hzOf = (b, p) => b.hz * Math.pow(2, 0.11 * p), gOf = (b, sp) => Math.min(0.75, 0.04 + 0.7 * Math.min(1, sp / 0.45));
// at most two of them sound at once, the nearer ones: a third that begins sends the farthest quiet
function sounding(b) { const S = L.sounding; if (!S.includes(b)) S.push(b); if (S.length > 2) { S.sort((p, q) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z)); for (const o of S.splice(2)) hush(o); } }
// lifted, the skin is quiet at once: its level is taken down (over the engine's 10 ms, so there is no click) and then it is let go
function hush(b) { if (b.on) { deepSet(b.id + 'v', { g: 0 }); deepSet(b.id + 'f', { g: 0 }); deepOff(b.id + 'v'); deepOff(b.id + 'f'); b.on = false; } const i = L.sounding.indexOf(b); if (i >= 0 && !b.slapT) L.sounding.splice(i, 1); }
// the hand on it, from the mouse here or from the touch chunk (pointer): where round (u) and along (v) the body, 0 to 1, whether it is down, how hard (0 to 1)
function pointer(i, u, v, down, pressure) { const b = B[i]; if (!b) return; const now = L.t;
  if (!down) { if (b.held) { b.held = 0; b.still = 0; } hush(b); b.speed = 0; return; }
  if (!b.held) { b.pu = u; b.pv = v; b.held = 1; b.still = 0; b.dt0 = now; } const dt = Math.max(0.004, now - (b.pT || now - 0.016)); b.pT = now; const sp = Math.hypot((u - b.pu) * b.span[0], (v - b.pv) * b.span[1]) / dt;
  b.speed += (Math.min(1.5, sp) - b.speed) * Math.min(1, dt * 9); b.pu = u; b.pv = v; b.u = u; b.v = v; b.press = pressure === undefined ? 0.6 : Math.min(1, Math.max(0, pressure)); b.lastTouch = now; b.still = b.speed < 0.05 ? b.still + dt : 0;
  // pressed into its own copy and the engine's, at the place on the marks under the hand (the marks have slid by acc since they were last moved whole)
  const mu = b.wrapU ? ((u - b.acc[0] / (GX - 1)) % 1 + 1) % 1 : u - b.acc[0] / (GX - 1), mv = v - b.acc[1] / (GY - 1);
  if (now - b.pressT > 0.034 && mu >= 0 && mu <= 1 && mv >= 0 && mv <= 1) { b.pressT = now; const amt = 0.03 * (0.4 + b.press); dentPress(b.d, mu, mv, b.tool, amt); b.presses++; b.dirty = true; if (eng(b)) tablePress(b.id, mu, mv, b.tool, amt); }
  // held still for three seconds the skin swells a little toward the palm, and the film's colours gather there
  if (b.still > 3) { const ci = u * (GX - 1), cj = v * (GY - 1); for (let j = 0; j < GY; j++) for (let k = 0; k < GX; k++) { const q = ((k - ci) ** 2 + (j - cj) ** 2 * 2.2) / 5.5, w = Math.exp(-q); if (w > 0.01) b.sw[j * GX + k] = Math.min(1, b.sw[j * GX + k] + w * dt * 0.5); } b.dirty = true; }
  if (b.water && rnd() < dt * 3 * Math.min(1, b.speed)) ring(b, 0.3 * b.speed);
  if (!eng(b)) return; const hz = hzOf(b, b.press), g = gOf(b, b.speed), pos = [b.hit.x, b.hit.y, b.hit.z];
  if (!b.on) { sounding(b); deepOn('table', b.id + 'v', { tab: b.id, hz, vel: 0.5, pos, rf: 4, pw: 1.3, p: VOICE(b), g }); deepOn('fm', b.id + 'f', { hz: hz * 2, vel: 0.4, pos, rf: 4, pw: 1.3, p: BREATHV, g: g * 0.16 }); b.on = true; A.hark(b.name); }
  else { deepSet(b.id + 'v', { hz, g, pos }); deepSet(b.id + 'f', { hz: hz * 2, g: g * 0.16, pos }); } }
// a slap: the old engine's blow on a skin, and the block struck by that same blow, low, with a wet tail
function slap(b, vel) { if (!eng(b)) return; b.slaps++; const pos = b.hit.lengthSq() ? b.hit : b.obj.pos, d = Object.assign(sd(b.obj), rel(pos), { mat: 'skin', size: 1.8, matter: 0 }); /* the block below is driven by this very blow, so the first engine must make it: the engine of touch does not hand its blows on */ A.hark(b.name); post({ type: 'strike', key: b.obj.id, d, vel: vel * 0.7, hard: 0.22 }); sounding(b); b.slapT = L.t;
  deepOn('table', b.id + 'k', { tab: b.id, hz: b.hz * 0.5, vel, pos: [pos.x, pos.y, pos.z], from: b.obj.id, rf: 4, pw: 1.3, dur: 0.07, g: 0.85, p: Object.assign(VOICE(b), { ringing: 1.1, striker: 0.4, strikex: b.u * 2 - 1, strikey: b.v * 2 - 1, fcut: b.fcut * 0.8 }) });
  const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) post({ type: 'at', dt: 0.09 + k * rr(0.05, 0.14), m: { type: 'bubble', f: rr(240, 520), a: rr(0.012, 0.03), p: [pos.x + rr(-0.1, 0.1), pos.y - rr(0, 0.2), pos.z + rr(-0.1, 0.1)] } });
  if (b.water) ring(b, vel); if (vel > 0.75) { b.hard = b.hard.filter(t => L.t - t < 20); b.hard.push(L.t); if (b.hard.length >= 3 && !b.away) { b.away = true; turnAway(b); } } b.lastTouch = L.t; }
// the water in the basin's hollow rings with any touch on the body
function ring(b, v) { if (!b.water) return; const w = b.water.getWorldPosition(_v); ripple(w.x + rr(-0.12, 0.12), w.y + 0.02, w.z + rr(-0.12, 0.12), 0.5 + v, 0.3 + 0.5 * v); }

// ---------- how they hold still. One act at a time, every 40 to 120 s: a lean toward nothing, or a slow turn; never toward the walker. About once in twelve minutes, never with the walker within
// 6 m, all four turn to the same empty point, hold there half a minute, and come back one at a time. Their places never change: only which way they face
const TURN = 18, ease = f => sm(f);
const bearing = (b, x, z) => Math.atan2(-(x - b.x), -(z - b.z));
const turnTo = (b, to, dur) => { b.act = { k: 'turn', from: b.yaw, to: b.yaw + wrap(to - b.yaw), t: 0, dur }; };
function turnAway(b) { const w = bearing(b, P.x, P.z), off = wrap(b.yaw - w), s = off >= 0 ? 1 : -1, to = w + s * Math.min(Math.PI - 0.05, Math.abs(off) + Math.PI / 2); turnTo(b, to, TURN * Math.max(0.4, Math.abs(wrap(to - b.yaw)) / (Math.PI / 2))); }
const walkerOff = (b, yaw, wx, wz) => Math.abs(wrap(yaw - bearing(b, wx, wz)));
function emptyPoint(wx, wz) { const cx = B.reduce((a, b) => a + b.x, 0) / 4, cz = B.reduce((a, b) => a + b.z, 0) / 4; for (let k = 0; k < 40; k++) { const a = rnd() * TAU, q = rr(14, 26), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; if (Math.hypot(x - wx, z - wz) < 9 || B.some(b => Math.hypot(b.x - x, b.z - z) < 7) || (!L.sim && !free(x, z, 2.5))) continue; return [x, z]; } return [cx + 20, cz]; }
// one step of what they do: dt seconds at time t, the walker at wx, wz. Used by the frame and, the same, by the test's simulated hour
function plan(dt, t, wx, wz) { const near = Math.min(...B.map(b => Math.hypot(b.x - wx, b.z - wz)));
  for (const b of B) if (b.act) { const a = b.act; a.t += dt; const f = Math.min(1, a.t / a.dur); if (a.k === 'turn') { b.yaw = wrap(a.from + (a.to - a.from) * ease(f)); if (f >= 1) b.act = null; } else if (a.k === 'lean') { if (a.t > a.dur) b.act = null; } }
  const A2 = L.all; if (A2) { A2.t += dt;
    if (A2.ph === 'turn' && B.every(b => !b.act)) { A2.ph = 'hold'; A2.t = 0; L.events[L.events.length - 1].face = B.map(b => +(Math.abs(wrap(b.yaw - bearing(b, A2.pt[0], A2.pt[1]))) * 180 / Math.PI).toFixed(1)); }
    else if (A2.ph === 'hold' && A2.t > 30) { A2.ph = 'back'; A2.t = 0; A2.next = 0; A2.k = 0; }
    else if (A2.ph === 'back' && A2.t >= A2.next && B.every(b => !b.act)) { if (A2.k >= 4) { L.all = null; L.nextAll = t + rr(420, 1020); L.nextAct = t + rr(40, 120); return; } const b = B[A2.order[A2.k++]]; turnTo(b, A2.home[b.i], rr(20, 30)); A2.next = A2.t + rr(8, 20); }
    return; }
  if (t > L.nextAll) { if (near < 6) { L.nextAll = t + 20; return; } const pt = emptyPoint(wx, wz); L.all = { ph: 'turn', t: 0, pt, home: B.map(b => b.yaw), order: [0, 1, 2, 3].sort(() => rnd() - 0.5) }; L.events.push({ t, pt, near: +near.toFixed(1) }); for (const b of B) { b.act = null; turnTo(b, bearing(b, pt[0], pt[1]), rr(20, 32)); } return; }
  if (t > L.nextAct) { L.nextAct = t + rr(40, 120); const b = B[Math.floor(rnd() * 4)]; if (b.act || t - b.lastTouch < 10) return;
    // a lean is along its own front: not while the walker stands before or behind it; a turn never ends facing him
    if (rnd() < 0.5) { const off = walkerOff(b, b.yaw, wx, wz); if (Math.hypot(b.x - wx, b.z - wz) > 16 || (off > 0.9 && off < Math.PI - 0.9)) b.act = { k: 'lean', t: 0, dur: rr(22, 40) }; }
    else for (let k = 0; k < 6; k++) { const to = b.yaw + (rnd() < 0.5 ? -1 : 1) * rr(0.45, 1.2); if (walkerOff(b, to, wx, wz) > 0.6) { turnTo(b, to, TURN * Math.abs(wrap(to - b.yaw)) / (Math.PI / 2) + 6); break; } } } }
// the test's hour: everything they would do in sec seconds with the walker going where walker(t) says, without drawing; what was there before is put back
function simulate(sec, walker, step) { step = step || 1; const keepB = B.map(b => ({ yaw: b.yaw, act: b.act, lastTouch: b.lastTouch })), keepL = { t: L.t, nextAct: L.nextAct, nextAll: L.nextAll, all: L.all, events: L.events, seed: L.seed }; L.events = []; L.sim = true; L.all = null; for (const b of B) b.act = null;
  const t0 = L.t, out = { events: null, moved: 0, faceErr: [] }, xz = B.map(b => [b.x, b.z]); for (let s = 0; s < sec; s += step) { const w = walker(s); L.t = t0 + s; plan(step, L.t, w[0], w[1]); if (L.all && L.all.ph === 'hold') { const near = Math.min(...B.map(b => Math.hypot(b.x - w[0], b.z - w[1]))); out.minNear = Math.min(out.minNear || 1e9, near); } }
  out.events = L.events; out.moved = Math.max(...B.map((b, i) => Math.hypot(b.x - xz[i][0], b.z - xz[i][1])));
  B.forEach((b, i) => Object.assign(b, keepB[i])); Object.assign(L, keepL); L.sim = false; return out; }

// ---------- the bodies, when their models are in
const _v = new V3(), _ray = new THREE.Raycaster(), _c = new THREE.Vector2(0, 0), _bx = new THREE.Box3();
function dress(b) { const g = b.grp; let film = null, src = null; g.traverse(c => { if (c.isMesh && (c.material.name === 'film' || !g.made)) { film = film || c; src = src || c.material; } if (c.isMesh && c.material.name === 'water') b.waterMesh = c; });
  if (!film) return; film.geometry.computeBoundingBox(); const bb = film.geometry.boundingBox; b.box = [(bb.min.x + bb.max.x) / 2, Math.max(1e-3, (bb.max.x - bb.min.x) / 2), (bb.min.z + bb.max.z) / 2, Math.max(1e-3, (bb.max.z - bb.min.z) / 2)]; b.boxY = [bb.min.y, 1 / Math.max(1e-3, bb.max.y - bb.min.y)];

  b.tex = new THREE.DataTexture(new Uint8Array(N * 4), GX, GY, THREE.RGBAFormat); b.tex.magFilter = b.tex.minFilter = THREE.LinearFilter; b.tex.wrapS = b.wrapU ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; upload(b);
  g.traverse(c => { if (!c.isMesh) return; if (c === b.waterMesh) { c.material = water(); b.water = c; return; } if (c.material.name === 'film' || !g.made) { c.material = b.mat = b.mat || skin(b, src, !!c.geometry.attributes.color && g.made); c.frustumCulled = false; } });
  // what the hand finds: the body at rest, the same shape and place without the bones (they move it a degree or two)
  b.rc = new THREE.Mesh(film.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); b.rc.matrixAutoUpdate = false; b.film = film; g.updateMatrixWorld(true); rest(b, _m2).decompose(_v, new THREE.Quaternion(), b.scale);
  _bx.setFromObject(g); const sz = _bx.getSize(_v); b.span = [Math.max(sz.x, sz.z) * 1.3, sz.y]; b.h = sz.y;
  if (g.clips.length) { b.mixer = new THREE.AnimationMixer(g); const clip = n => g.clips.find(c => c.name === n); if (clip('idle')) { b.idle = b.mixer.clipAction(clip('idle')); b.idle.timeScale = 1 / 3; b.idle.time = b.i * 2.7; b.idle.play(); } if (clip('lean')) { b.lean = b.mixer.clipAction(clip('lean')); b.lean.play(); b.lean.paused = true; b.lean.setEffectiveWeight(0); } }
  b.crown = g.getObjectByName('Crown'); seat(b); }
// stood so that its lowest points meet the ground where they are; the feet are measured again for the test
function feet(b) { const g = b.grp; g.updateMatrixWorld(true); const lo = []; g.traverse(c => { if (!c.isMesh || c === b.water) return; const p = c.geometry.attributes.position; for (let k = 0; k < p.count; k++) { if (c.isSkinnedMesh) c.getVertexPosition(k, _v); else _v.fromBufferAttribute(p, k); _v.applyMatrix4(c.matrixWorld); const gap = _v.y - groundH(_v.x, _v.z); if (gap < 0.6) lo.push([_v.x, _v.z, gap]); } }); const m0 = Math.min(...lo.map(q => q[2]));
  // a foot is the lowest points within 25 cm of each other; each foot's lowest point against the ground under it
  const cl = []; for (const q of lo.filter(q => q[2] < m0 + 0.08).sort((a, c) => a[2] - c[2])) { const f = cl.find(f => Math.hypot(f[0] - q[0], f[1] - q[1]) < 0.25); if (!f) cl.push([q[0], q[1], q[2]]); } const gaps = cl.map(f => f[2]); return { n: cl.length, lo: Math.min(...gaps), hi: Math.max(...gaps), gaps: gaps.map(v => +v.toFixed(4)) }; }
// it stands square to its own ground, which slopes a little (two or three degrees): turning is about that slope's normal, so its feet stay where the ground is whichever way it faces
const UP = new V3(0, 1, 0), _q = new THREE.Quaternion();
function lie(b) { const e = 0.8, n = new V3(groundH(b.x - e, b.z) - groundH(b.x + e, b.z), 2 * e, groundH(b.x, b.z - e) - groundH(b.x, b.z + e)).normalize(); b.tq = new THREE.Quaternion().setFromUnitVectors(UP, n); }
const face = b => { if (!b.tq) lie(b); b.grp.quaternion.copy(b.tq).multiply(_q.setFromAxisAngle(UP, b.yaw)); };
function seat(b) { b.grp.position.set(b.x, groundH(b.x, b.z), b.z); lie(b); face(b); const f = feet(b); b.grp.position.y -= f.lo; b.y = b.grp.position.y; b.feet = feet(b); b.obj.pos.set(b.x, b.y + b.h * 0.5, b.z); }
// the body at rest as the bones hold it: the models keep their size in the root bone, not in the mesh, so this is what takes a stored point to the world
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
function rest(b, out) { const sk = b.film; if (!sk.isSkinnedMesh) return out.copy(sk.matrixWorld); const s = sk.skeleton; _m1.multiplyMatrices(s.bones[0].matrixWorld, s.boneInverses[0]); return out.multiplyMatrices(sk.matrixWorld, sk.bindMatrixInverse).multiply(_m1).multiply(sk.bindMatrix); }
// where the eye's ray meets the body, as u and v of its marks
// where a stored point with its normal lies on the marks: the shader's own sums
function wrapUV(b, p, n) { const c = x => Math.min(1, Math.max(-1, x)), qx = c((p.x - b.box[0]) / b.box[1]), qy = n.z + 0.35 * c((p.z - b.box[2]) / b.box[3]); let u = Math.atan2(qy, qx) / TAU + 0.75; u -= Math.floor(u); return [u, Math.min(1, Math.max(0, (p.y - b.boxY[0]) * b.boxY[1]))]; }
const _p = new V3();
function aim(b) { if (!b.rc) return false; rest(b, b.rc.matrixWorld); _ray.setFromCamera(_c, camera); _ray.far = 3.4; const h = _ray.intersectObject(b.rc, false)[0]; if (!h || !h.face) return false; _p.copy(h.point).applyMatrix4(_m2.copy(b.rc.matrixWorld).invert()); [b.u, b.v] = wrapUV(b, _p, h.face.normal); b.hit.copy(h.point); return true; }

// ---------- the part
part({ name: 'lustres', at: CLEARING, r: 60,
  async build(g) { for (let k = 0; k < 300 && !FO.ready; k++) await new Promise(r => setTimeout(r, 200)); if (!L.placed) { for (const f of [0.03, 0.05, 0.08, 0.14, 0.3]) if (place(f)) break; L.placed = true; }
    for (const b of B) { b.grp = model('being_' + b.kind, b.size); b.grp.name = b.name; b.grp.position.set(b.x, groundH(b.x, b.z), b.z); b.tq = null; face(b); g.add(b.grp); b.sent = false; b.mat = null; b.rc = null; b.mixer = null; b.water = null; b.waterMesh = null;
      b.obj = addObj({ name: b.name, mat: 'skin', size: 1.6, pos: new V3(b.x, groundH(b.x, b.z) + b.size[1] / 2, b.z), r: b.r, far: 2.1, verbs: '', isle: 'lustre', being: 1, lustre: b.i, field: () => ['[hold LMB] lay a hand on it'] }); b.obj.id = 'lustre' + b.i;
      colliders.push({ x: b.x, z: b.z, r: b.r * 0.8 }); }
    await Promise.all(B.map(b => b.grp.ready)); for (const b of B) dress(b); L.ready = true; },
  sleep() { for (const b of B) { hush(b); b.sent = false; } L.sounding.length = 0; },
  frame(dt, t) { if (!L.ready) return; L.t += dt; const T = L.t; plan(dt, T, P.x, P.z);
    // the hand: the left button held on one of them, where the eye meets it; let go quickly and it was a slap
    const h = L.hold; if (h) { const b = B[h.i], on = G.target === b.obj && !G.panel; if (!on && !L.down) L.hold = null; else if (L.down && (h.n++, T - h.t0 > 0.2 && h.n > 4) && on) { h.laid = 1; if (aim(b)) pointer(b.i, b.u, b.v, true, Math.min(1, 0.35 + 0.65 * Math.min(1, (T - h.t0) / 1.5) - 0.35 * Math.min(1, b.speed))); else pointer(b.i, 0, 0, false); } else if (!L.down) { if (!h.laid && (T - h.t0 <= 0.2 || (h.w1 || performance.now()) - h.w0 <= 260)) { aim(b); slap(b, Math.min(1, 0.45 + (h.sp || 0) / 700)); } pointer(b.i, 0, 0, false); L.hold = null; } }
    for (const b of B) { if (!b.grp) continue; if (b.held && T - b.lastTouch > 0.3) pointer(b.i, 0, 0, false); if (b.slapT && T - b.slapT > 2.5) { b.slapT = 0; if (!b.on) hush(b); }
      face(b);
      if (b.mixer) { let lw = 0; if (b.act && b.act.k === 'lean') { const a = b.act, f = a.t < 6 ? ease(a.t / 6) : a.t > a.dur - 9 ? ease((a.dur - a.t) / 9) : 1; lw = f; } if (b.lean) { b.lean.time = 2 * lw; b.lean.setEffectiveWeight(lw > 0.001 ? 1 : 0); } if (b.idle) b.idle.setEffectiveWeight(1 - 0.75 * lw); if (Math.hypot(b.x - P.x, b.z - P.z) < 90) b.mixer.update(dt); }
      // the swelling goes down again when no hand is still on it
      if (!(b.held && b.still > 3)) { let s = false; for (let k = 0; k < N; k++) if (b.sw[k] > 0) { b.sw[k] = Math.max(0, b.sw[k] - dt * 0.12); s = true; } if (s) b.dirty = true; }
      if (b.uni && b.film && Math.hypot(b.x - P.x, b.z - P.z) < 60) b.uni.lsCam.value.copy(camera.position).applyMatrix4(_m2.copy(rest(b, _m2)).invert()); if (b.uni) { b.uni.lsT.value = T + b.i * 41; b.uni.lsBr.value = b.crown ? (b.crown.scale.x - 1) * 8 : 0; } }
    // once a second the impressions move on, and the engine is given the whole block
    if (T - (L.flowT || 0) >= 1) { L.flowT = T; for (const b of B) { if (!any(b) && !b.acc[0] && !b.acc[1]) continue; const had = any(b); flow(b, 1); if (had && eng(b)) tablePatch(b.id, { x: 0, y: 0, w: GX, h: GY }, Array.from(b.d)); } }
    for (const b of B) if (b.dirty) { b.dirty = false; upload(b); } } });
HOOKS.mouse.unshift(btn => { if (btn !== 0 || G.panel || !G.target || G.target.lustre === undefined || !L.ready) return false; const b = B[G.target.lustre]; L.down = true; L.hold = { i: b.i, t0: L.t, w0: performance.now(), n: 0, sp: G.mouseSp || 0 }; b.pT = L.t; return true; });
addEventListener('mouseup', e => { if (e.button === 0) { L.down = false; if (L.hold && !L.hold.w1) L.hold.w1 = performance.now(); } });
// kept with the game: where each stands and faces, its marks as bytes, and how far they have slid
keep('lustres', () => L.placed ? { b: B.map(b => ({ x: +b.x.toFixed(3), z: +b.z.toFixed(3), yaw: +b.yaw.toFixed(4), d: Array.from(b.d, v => Math.round(v * 255)), acc: b.acc.map(v => +v.toFixed(4)), away: b.away ? 1 : 0 })), seed: L.seed } : undefined,
  s => { if (!s || !s.b) return; s.b.forEach((k, i) => { const b = B[i]; if (!b || !k) return; b.x = k.x; b.z = k.z; b.yaw = k.yaw; for (let j = 0; j < N; j++) b.d[j] = (k.d[j] || 0) / 255; b.acc = (k.acc || [0, 0]).slice(); b.away = !!k.away; b.sent = false; b.dirty = true; b.tq = null; if (b.grp && b.obj && b.film) seat(b); }); L.placed = true; if (s.seed) L.seed = s.seed; });
// what other chunks may read: where each stands, what it is, its marks
const list = () => B.map(b => ({ kind: b.kind, name: b.name, x: b.x, y: b.y, z: b.z, yaw: b.yaw, table: Array.from(b.d) }));
export { B as LUSTRES, L as LUSTRE, list, pointer, slap, flow, centre, simulate, feet, aim, filmAt, VOICE, BREATHV, hzOf, gOf, KINDS };
