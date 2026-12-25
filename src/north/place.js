// Under the north water (docs/north/PLAN.md): the place itself. The lane in the mainland's north shore where the walker goes under, the dark that hides the going, the pool
// they come up in; the floor of ice, the dome that is its wall and its sky, the light that is the sky's, the snow that is held while anybody is there, the haze, the green
// lamps, the walker's own breath and their shiver. What stands on the ice, what lives there and the tapes are in the other files of this folder; they all hang on NP.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { scene, camera, renderer, hemi, sun } from '../world/gfx.js';
import { NORTH, NMID, NLANE, EDGE, SEA_Y, groundH, waterAt, kindHook } from '../world/land.js';
import { NOISE, RINGS, HU, HT } from '../world/ground.js';
import { wavy } from '../world/ripples.js';
import { sky } from '../world/sky.js';
import { precipU } from '../world/precip.js';
import { addObj, colliders } from '../world/things.js';
import { sstep, fbm, clamp, lerp } from '../core/util.js';
import { G, P, eye, say } from '../game/state.js';
import { wx, wt } from '../game/weather.js';
import { part, model, rest, setFree, SEAM, keep } from '../island/index.js';
import * as lamps from '../island/lamps.js';
import { sq, trailX, WALLS, AREAS, areaAt } from './plancore.js';
import { glaciers, GL } from './glacier.js';
import { line, post, cables } from './posts.js';
import { fine, water, plates } from './hole.js';

const V3 = THREE.Vector3, N = NORTH, LOW = Q.name === 'low', TAU = Math.PI * 2;
// where things are, from the middle (x east, z south): every other file of the place reads these
const at = (x, z) => { const q = sq(x, z); return [N.x + q[0], N.z + q[1]]; }, PLAN = { pool: [N.pool.x, N.pool.z], camp: at(30, 150), tv: at(45, 141), chunks: at(10, 90), ring: at(-30, -110), shrine: at(-64, -150), corridor: at(0, -160), projector: at(0, -231),
  holes: [['a', -90, 90, 1, 0.3], ['b', 20, 10, 1, 2.1], ['c', -40, -60, 1, 4], ['d', 110, -40, 1, 1.2], ['a', 150, 60, 0.72, 3.3], ['c', 60, 185, 0.8, 5.1], ['b', -150, -30, 1.25, 0.9], ['c', 85, -150, 1.2, 2.6], ['b', 26, 198, 0.8, 1.1], ['a', -12, 86, 1.35, 2], ['d', 14, -112, 0.8, 4.2], ['c', -9, -186, 0.9, 1], ['a', 12, -196, 0.85, 5]].map(([k, x, z, s, yaw]) => { const q = sq(x, z); return { k, x: N.x + q[0], z: N.z + q[1], s, yaw }; }),
  lamps: [[-8, 196], [52, 128], [-96, 62], [96, 6], [-22, -62], [14, -128], [-70, -168], [8, -206]].map(([x, z]) => at(x, z)),
  cracks: [[[-190, 60], [-120, 44], [-60, 52], [0, 30], [70, 42], [140, 20], [200, 34]], [[-150, -40], [-90, -22], [-30, -34], [40, -10], [100, -30], [170, -80]], [[-40, 150], [-24, 90], [-44, 40], [-20, -20], [-36, -90], [-10, -150]], [[60, 42], [82, 80], [120, 110]], [[-90, -22], [-120, -70], [-170, -96]]].map(c => c.map(([x, z]) => at(x, z))),
  trails: [[[0, 205], [8, 180], [30, 152], [18, 110], [10, 60], [0, 10], [-20, -60], [-30, -106], [-10, -150], [0, -205]], [[30, 152], [70, 120], [96, 70]], [[10, 60], [-50, 70], [-90, 90]], [[-30, -106], [-64, -150]]].map(c => c.map(([x, z]) => at(x, z))) };
const NP = { PLAN, in: false, k: 0, murk: 0, t: 0, B: 1, skyQ: new THREE.Quaternion(), made: false, lamps: [], floorU: null, breath: { n: 0, t: 2, hard: 0, out: 0, shake: 0 }, shiver: { t: 24, k: 0, n: 0, len: 2, bursts: 2 }, moved: 0, hooks: [], say: null };
G.northP = NP;

// ---------- what the ice is like at a place: how much snow lies on it, how clear it is, how near a crack. The map the floor wears is drawn from these, and feet ask them too
const segD = (x, z, c) => { let b = 1e9; for (let i = 0; i < c.length - 1; i++) { const ax = c[i][0], az = c[i][1], bx = c[i + 1][0] - ax, bz = c[i + 1][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1), d = Math.hypot(x - ax - bx * t, z - az - bz * t); if (d < b) b = d; } return b; };
const lineD = (x, z, L) => { let b = 1e9; for (const c of L) { const d = segD(x, z, c); if (d < b) b = d; } return b; };
// a crack is not a ruled line: it wanders a little between its corners
const wander = c => { const o = []; for (let i = 0; i < c.length - 1; i++) { const [ax, az] = c[i], [bx, bz] = c[i + 1], n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 5)), L = Math.hypot(bx - ax, bz - az), px = -(bz - az) / L, pz = (bx - ax) / L; for (let k = 0; k < n; k++) { const t = k / n, w = (fbm(ax * 0.13 + t * 7.1, az * 0.13 + i * 3.3, 3) - 0.44) * 5.5 * Math.sin(t * Math.PI); o.push([ax + (bx - ax) * t + px * w, az + (bz - az) * t + pz * w]); } } o.push(c[c.length - 1]); return o; };
const CRACKS = PLAN.cracks.map(wander); PLAN.cracksW = CRACKS;
const snowAt = (x, z) => { const r = Math.hypot(x - N.x, z - N.z), tr = lineD(x, z, PLAN.trails); return clamp(clamp((fbm(x * 0.021 + 3, z * 0.021 + 11, 4) - 0.40) * 3.4, 0, 1) + sstep(N.r - 46, N.r - 16, r) - 0.55 * (1 - sstep(0.5, 2.6, tr)), 0, 1); };
const clearAt = (x, z) => clamp((fbm(x * 0.034 + 40, z * 0.034 + 7, 3) - 0.475) * 5, 0, 1) * (1 - snowAt(x, z));
NP.snowAt = snowAt; NP.clearAt = clearAt; NP.crackD = (x, z) => lineD(x, z, CRACKS);
kindHook((x, z) => z < NMID ? (snowAt(x, z) > 0.45 ? 'snow' : 'ice') : undefined);

// ---------- the floor
const FU = { nMask: { value: null }, nAt: { value: new THREE.Vector3(N.x, N.z, 560) }, fthT: { value: null }, fthR: { value: new THREE.Vector4(0, 0, 40, 0) }, fthD: { value: 0.5 }, nT: { value: 0 }, nAur: { value: new THREE.Color(0.5, 0.62, 0.54) } }; NP.floorU = FU;
async function mask() { const S = 1024, d = new Uint8Array(S * S * 4), W = FU.nAt.value.z; for (let j = 0; j < S; j++) { const z = N.z + ((j + 0.5) / S - 0.5) * W; for (let i = 0; i < S; i++) { const x = N.x + ((i + 0.5) / S - 0.5) * W, k = (j * S + i) * 4, r = Math.hypot(x - N.x, z - N.z); if (r > N.r + 30) { d[k] = 255; continue; }
      const sn = snowAt(x, z), cd = lineD(x, z, CRACKS), td = lineD(x, z, PLAN.trails); d[k] = sn * 255; d[k + 1] = clamp((fbm(x * 0.034 + 40, z * 0.034 + 7, 3) - 0.475) * 5, 0, 1) * (1 - sn) * 255; d[k + 2] = (1 - sstep(0.1, 2.4, cd)) * 255; d[k + 3] = (1 - sstep(0.4, 2.2, td)) * 255; } if (!(j % 12)) await rest(6); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
function floorMat() { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, envMapIntensity: 0.9 }); m.extra = [];
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, FU); sh.vertexShader = 'varying vec3 vNw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vNw=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = `varying vec3 vNw; uniform sampler2D nMask, fthT; uniform vec3 nAt, nAur; uniform vec4 fthR; uniform float nT, fthD; float nSnow, nClear, nHt=0.; ${NOISE} vec2 nr(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\n` + sh.fragmentShader.replace('#include <map_fragment>', `{ vec2 p=vNw.xz; vec4 mk=texture2D(nMask,(p-nAt.xy)/nAt.z+.5); float g1=gn(p*.55), wx1=gn(nr(p,.7)*.31+5.)-.5, wx2=gn(nr(p,2.1)*.27+31.)-.5; vec2 wp=p+vec2(wx1,wx2)*3.4; float g2=.46*gn(nr(wp,.63)*1.7+7.)+.32*gn(nr(wp,1.87)*3.9+2.)+.22*gn(nr(wp,2.71)*8.3+17.), g3=.55*gn(nr(wp,1.13)*13.+3.)+.45*gn(nr(wp,2.29)*29.);
      float sn=clamp(mk.r*1.25+(g1-.5)*.5+(g2-.5)*.22,0.,1.); sn=smoothstep(.34,.62,sn); float cl=mk.g*(1.-sn); nSnow=sn; nClear=cl;
      vec3 ice=mix(vec3(.315,.335,.35),vec3(.06,.075,.088),cl); ice*=.86+.28*g1; float hair=smoothstep(.03,0.,abs(gn(p*.8+11.)-.5))*.16*gn(p*.21)+smoothstep(.02,0.,abs(gn(p*2.7+3.)-.5))*.1*gn(p*.37+5.); ice+=vec3(.16,.19,.21)*hair*(.4+.6*cl); float bub=smoothstep(.78,.9,gn(p*9.))*g3; ice+=vec3(.10,.115,.12)*bub*cl;
      ice=mix(ice,vec3(.035,.10,.20),mk.b*mk.b*.75*(1.-sn*.7));
      // snow: drifts of no one size, and over them the ridges the wind cuts, long and broken, all lying one way but never quite. Their height is kept for the light
      vec2 wd=nr(p,-.42)+vec2(wx2,wx1)*2.6; float r1=1.-abs(gn(vec2(wd.x*.21,wd.y*1.05))-.5)*2., r2=1.-abs(gn(nr(wd,.16)*vec2(.55,2.7)+19.)-.5)*2., pt=smoothstep(.32,.68,gn(nr(p,1.4)*.16+3.)*.7+g1*.3), rg=(r1*r1*.62+r2*r2*.38)*pt; nHt=sn*(rg*.075+g2*.05+g3*.006);
      vec3 snw=vec3(.56,.585,.60)*(.86+.13*g2+.06*g3+.09*rg); snw*=1.-.2*mk.a; snw=mix(snw,vec3(.42,.45,.48),smoothstep(.55,.2,sn+g2*.3)*.5);
      vec3 c=mix(ice,snw,sn);
      // where the ice is clear one looks down into the water: dark, a little green light wandering far down in it, specks hanging in it; more of it the more steeply one looks
      { vec3 V=normalize(cameraPosition-vNw); float dn=smoothstep(.08,.62,V.y), th=cl*(.35+.65*dn); vec2 lo=V.xz/max(V.y+.55,.6); vec2 q=p-lo*1.6; float w1=gn(q*.16+vec2(nT*.05,-nT*.035)), w2=gn(q*.42-vec2(nT*.07,nT*.04)+9.); vec3 wat=mix(vec3(.008,.024,.032),vec3(.03,.082,.082),smoothstep(.42,.85,w1*.65+w2*.4)); wat+=vec3(.05,.12,.11)*pow(clamp(1.-abs(gn(q*.5+vec2(nT*.12,nT*.05)+2.2*w1)-.5)*2.,0.,1.),14.)*.5; float mo=gn((p-lo*.7)*17.+vec2(nT*.05,-nT*.09)); wat+=vec3(.16,.2,.19)*smoothstep(.9,.97,mo); c=mix(c,wat+vec3(.10,.115,.12)*bub*.7+vec3(.16,.19,.21)*hair*.5,th*.86); }
      // the Fathom: where it is, there it is seen, whoever looks and from wherever. Its map: plates, the flesh between them, the frills and gills. The ice bends it a little, never carries it along
      if(fthR.w>.001){ vec2 bend=vec2(gn(p*.62+3.)-.5,gn(p*.62+41.)-.5)*(.5+.9*fthD)+vec2(sin(p.y*.8+nT*.5),cos(p.x*.7-nT*.43))*.09; vec2 fu=(p+bend-fthR.xy)/(2.*fthR.z)+.5; fu.y=1.-fu.y;
        if(fu.x>0.&&fu.x<1.&&fu.y>0.&&fu.y<1.){ float rad=(.10+.75*fthD+.12*(1.-cl)+.16*sn)/(2.*fthR.z); vec3 s=vec3(0.); float wide=0.;
          for(int k=0;k<12;k++){ float an=float(k)*2.39996, rr=sqrt((float(k)+.5)/12.); vec2 d=vec2(cos(an),sin(an))*rr; s+=texture2D(fthT,fu+d*rad).rgb; vec3 w=texture2D(fthT,fu+d*(rad*2.+.016),3.).rgb; wide+=max(w.r,w.g); } s/=12.; wide/=12.;
          float see=(.92+.08*cl)*(1.-sn*.2)*(1.-mk.b*.25)*fthR.w*(1.-.42*fthD), flesh=smoothstep(.12,.7,max(s.g,step(.02,s.r)*s.r)), plate=smoothstep(.12,.75,s.r), frill=smoothstep(.05,.6,s.b);
          vec3 water=vec3(.014,.034,.044); vec2 q=p*.13; float glint=smoothstep(.35,1.,.5+.5*sin(q.x*3.1+q.y*2.+nT*.5+3.*sin(q.y*1.3-nT*.23)));
          // dark water gathered round it, the frills thin and pale at their ends, the flesh dim, each plate a shade darker with a wet edge where it lifts from the next
          c=mix(c,mix(c,water,.75),smoothstep(.03,.7,wide)*see*.6); { float rp=.5+.5*sin(p.x*.62+p.y*.5-nT*1.7+3.*g1); c=mix(c,vec3(.045,.072,.08)*(.6+.9*rp),frill*see*(.55+.25*rp)); } c=mix(c,vec3(.042,.068,.072)+vec3(.03,.05,.05)*glint*(1.-fthD),flesh*see*.93);
          float ed=clamp(s.r*(1.-s.r)*3.2,0.,1.); c=mix(c,vec3(.006,.012,.015)+vec3(.05,.075,.075)*ed*(1.-.7*fthD)*(.5+.5*glint),plate*see*.94); } }
      { float hz=smoothstep(-1303.,-1299.,p.y)*smoothstep(15.,11.,abs(p.x)); c=mix(c,vec3(.03,.075,.088),hz*smoothstep(-60.03,-60.27,vNw.y)*.85); c*=1.-hz*.93*smoothstep(-60.4,-62.2,vNw.y); }
      diffuseColor.rgb=c; }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.6,.52,nClear),.96,nSnow);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1), fa=1.-smoothstep(14.,46.,length(vViewPosition)); vec3 gr=sign(dt)*(dFdx(nHt)*r1+dFdy(nHt)*r2)*fa; normal=normalize(abs(dt)*normal-gr); }'); };
  m.customProgramCacheKey = () => 'north-floor'; return m; }
function floor(g) { const W = 600, n = LOW ? 150 : 220, geo = new THREE.PlaneGeometry(W, W, n, n).rotateX(-Math.PI / 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(N.x + p.getX(i), N.z + p.getZ(i))); fine(geo, W, n);
  const m = new THREE.Mesh(geo, lamps.lit(floorMat())); m.position.set(N.x, 0, N.z); m.receiveShadow = true; m.name = 'north floor'; m.farKeep = 1; g.add(m); NP.floor = m;
  // the cracks themselves: thin dark seams let into the ice, blue far down
  const cm = new THREE.MeshStandardMaterial({ color: 0x06121f, roughness: 0.25, metalness: 0, emissive: 0x0a2a4a, emissiveIntensity: 0.18, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const pos = [], idx = [];
  // laid on the very triangles the floor is drawn with, a short step at a time: one long strip from corner to corner stood out of every drift as a blade
  const CS = 600 / (LOW ? 150 : 220), hs = new Map(), hv = (i, k) => { const q = i * 1000 + k; let h = hs.get(q); if (h === undefined) { h = groundH(N.x - 300 + i * CS, N.z - 300 + k * CS); hs.set(q, h); } return h; }, onFloor = (x, z) => { const u = (x - N.x + 300) / CS, v = (z - N.z + 300) / CS, i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k; return a + b <= 1 ? hv(i, k) + (hv(i + 1, k) - hv(i, k)) * a + (hv(i, k + 1) - hv(i, k)) * b : hv(i + 1, k + 1) + (hv(i, k + 1) - hv(i + 1, k + 1)) * (1 - a) + (hv(i + 1, k) - hv(i + 1, k + 1)) * (1 - b); };
  for (const c of CRACKS) { let last = -1; for (let i = 0; i < c.length - 1; i++) { const [ax, az] = c[i], [bx, bz] = c[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L, n = Math.max(1, Math.ceil(L / 0.45)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, x0 = ax + (bx - ax) * t, z0 = az + (bz - az) * t, sn = snowAt(x0, z0), open = 1 - sstep(0.3, 0.62, sn); if (open < 0.03) { last = -1; continue; }
        const jag = (fbm(x0 * 1.9 + 3, z0 * 1.9, 2) - 0.5) * 0.22, w = open * (0.012 + 0.13 * Math.pow(fbm(x0 * 0.7, z0 * 0.7 + 9, 2), 1.6)), wl = w * (0.6 + 0.8 * fbm(x0 * 5, z0 * 5, 1)), wr = w * (0.6 + 0.8 * fbm(x0 * 5 + 40, z0 * 5, 1)), xl = x0 + nx * (jag - wl), zl = z0 + nz * (jag - wl), xr = x0 + nx * (jag + wr), zr = z0 + nz * (jag + wr), b = pos.length / 3; pos.push(xl, onFloor(xl, zl) + 0.006, zl, xr, onFloor(xr, zr) + 0.006, zr); if (last >= 0) idx.push(last, b, last + 1, last + 1, b, b + 1); last = b; } } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(idx); cg.computeVertexNormals(); const cr = new THREE.Mesh(cg, cm); cr.name = 'cracks'; cr.farKeep = 1; g.add(cr);
  // the pool: black water under a skin of slush, running under the wall
  const pl = N.pool, wm = wavy(new THREE.MeshStandardMaterial({ color: 0x020507, roughness: 0.07, metalness: 0, transparent: true, vertexColors: true, envMapIntensity: 0.55 }), { name: 'north', noise: NOISE, rings: RINGS }), w = new THREE.Mesh(water(), wm), br = new THREE.Mesh(plates(), lamps.lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 }))); br.name = 'broken ice'; br.castShadow = br.receiveShadow = true; br.farKeep = 1; g.add(br); w.position.set(pl.x, pl.y, pl.z + 6); w.renderOrder = 2; w.farKeep = 1; g.add(w); NP.water = w; }

// ---------- the sky: a picture thrown on the inside of the wall. Drawn small, a few times a second, and blended between drawings; the whole of it is turned by NP.skyQ
const AUR = `uniform float t; uniform vec2 seed; varying vec2 vUv;
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float f3(vec3 p){ return n3(p)*.55+n3(p*2.03+7.)*.3+n3(p*4.1+3.)*.15; }
void main(){ float az=(vUv.x-.5)*6.2831853, y=vUv.y*2.-1., c=sqrt(max(0.,1.-y*y)); vec3 d=vec3(cos(az)*c,y,sin(az)*c);
  vec3 base=mix(vec3(.060,.070,.082),vec3(.018,.022,.032),smoothstep(-.1,.9,y));
  float band=.38+.20*(f3(vec3(d.xz*1.4,t*.0031)+seed.x)-.5)*2., b=y-band;
  float fold=f3(vec3(d.xz*4.2+vec2(f3(vec3(d.xz*2.,t*.002))*1.5),t*.0052)), rays=n3(vec3(d.xz*22.,t*.0037+seed.y)); rays=.45+.55*rays*rays;
  float cur=exp(-b*b*(b>0.?9.:60.))*smoothstep(.28,.72,fold)*rays;
  float band2=.66+.12*(f3(vec3(d.zx*1.1+5.,t*.0023))-.5)*2., b2=y-band2, cur2=exp(-b2*b2*(b2>0.?14.:70.))*smoothstep(.4,.8,f3(vec3(d.zx*3.3+9.,t*.0044)))*.55;
  vec3 green=vec3(.22,.46,.31), violet=vec3(.37,.24,.50);
  vec3 col=base+mix(green,violet,smoothstep(.02,.34,b))*cur*.6+mix(violet,green,.3)*cur2*.5;
  gl_FragColor=vec4(col,clamp(cur+cur2,0.,1.)); }`;
const SKY = { rt: [], cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new THREE.Scene(), m: null, u: { tA: { value: null }, tB: { value: null }, k: { value: 0 }, starT: { value: null }, hazeC: { value: new THREE.Color(0.3, 0.33, 0.345) }, flick: { value: new THREE.Vector4(0, 1, 0, 0) }, tt: { value: 0 }, bright: { value: 1 } }, at: 0, cur: 0, every: 0.28, pts: null, dead: { i: -1, t: 30, for: 0 } }; NP.sky = SKY;
function starTex() { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1100; i++) { const u = r(), v = Math.acos(1 - 2 * r()) / Math.PI, a = 0.14 + 0.5 * r() * r(), q = 0.55 + 0.85 * r(), gy = 190 + 40 * r() | 0; x.fillStyle = `rgba(${gy - 12},${gy},${gy + 8},${a})`; x.beginPath(); x.arc(u * 1024, v * 512, q, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }
function dome(g) { for (const r of SKY.rt) r.dispose(); const S = LOW ? [192, 96] : [320, 160], mk = () => { const r = new THREE.WebGLRenderTarget(S[0], S[1], { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); r.texture.wrapS = THREE.RepeatWrapping; r.texture.generateMipmaps = false; return r; }; SKY.rt = [mk(), mk()];
  SKY.m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, seed: { value: new THREE.Vector2(3.1, 8.7) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: AUR, depthTest: false, depthWrite: false }); SKY.sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), SKY.m)); SKY.u.starT.value = starTex(); SKY.u.tA.value = SKY.rt[0].texture; SKY.u.tB.value = SKY.rt[1].texture;
  const dm = new THREE.ShaderMaterial({ uniforms: SKY.u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; varying vec3 vW; void main(){ vD=normalize(position); vW=normalize((modelMatrix*vec4(position,0.)).xyz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tA,tB,starT; uniform float k,tt,bright; uniform vec3 hazeC; uniform vec4 flick; varying vec3 vD; varying vec3 vW;
      void main(){ vec3 d=normalize(vD); vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,d.y*.5+.5); float fd=dot(d,flick.xyz), fk=smoothstep(.9865,.9985,fd+.0035*(fract(sin(floor(d.y*60.)*41.3+floor(tt*9.))*917.3)-.5))*flick.w, fr=fract(sin(floor(tt*22.)*91.7)*437.5);
        // where it was pecked the picture tears: rows of it slip sideways, its colours come apart, and pieces drop out
        float row=floor(d.y*95.), rh=fract(sin(row*12.9898+floor(tt*17.)*78.233)*43758.5453); if(fk>0.) uv.x+=step(.5,rh)*(rh-.75)*.26*fk; float sp=.012*fk; vec4 a=mix(texture2D(tA,uv),texture2D(tB,uv),k); vec3 c=a.rgb; if(fk>0.){ c.r=mix(texture2D(tA,uv+vec2(sp,0.)).r,texture2D(tB,uv+vec2(sp,0.)).r,k); c.b=mix(texture2D(tA,uv-vec2(sp,0.)).b,texture2D(tB,uv-vec2(sp,0.)).b,k); }
        float st=0.; { vec3 q=d*72., ci=floor(q), f=fract(q)-.5; float r1=fract(sin(dot(ci,vec3(127.1,311.7,74.7)))*43758.5453), r2=fract(r1*91.37), r3=fract(r1*517.3), r4=fract(r1*7919.1); if(r1>.9){ vec3 o=(vec3(r2,r3,r4)-.5)*.6; float dd=length(f-o); float s=smoothstep(.085+.05*r3,.0,dd)*(.25+.75*r2*r2); if(r4>.72) s*=.5+.5*sin(tt*(.12+.3*r3)+r2*40.); if(r3>.975) s*=step(.35,fract(sin(floor(tt*(5.+9.*r2))*12.9898+r4*78.2)*43758.5)); st=s; } } c+=vec3(.62,.66,.72)*st*(1.-.8*a.a)*.75;
        float fw=smoothstep(.6,.99,fd)*flick.w; if(fk>0.){ vec2 bc=floor(uv*vec2(330.,260.)); float bh=fract(sin(dot(bc,vec2(12.99,78.23))+floor(tt*11.)*3.7)*43758.5453); c=mix(c,vec3(.012,.016,.02),step(1.-.2*fk,bh)*.85); c+=vec3(.16,.3,.24)*step(.955,bh)*fk; c*=1.-.28*fk*step(.5,fract(d.y*150.+tt*3.)); } c*=1.+fk*(fr-.55)*1.9-fw*.22*step(.5,fr); c+=vec3(.1,.13,.11)*fk*step(.62,fract(sin(floor(tt*31.)*17.3)*93.1)); c=mix(c,vec3(.02,.024,.03),fk*step(.8,fract(sin(floor(tt*13.)*7.3)*51.1))*.8);
        c*=bright; float h=smoothstep(.015,.27,normalize(vW).y); gl_FragColor=vec4(mix(hazeC,c,h*h*(3.-2.*h)*.96),1.); }` });
  const R = N.r + 16, sg = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 28), dm); m.frustumCulled = false; m.renderOrder = -9; sg.add(m); sg.position.set(N.x, N.y - 8, N.z); g.add(sg); NP.skyG = sg; sg.visible = inNorth(P); NP.domeR = R;
  // the few stars that are not painted on: most of them still, some that breathe, and one at a time that goes out for a moment
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, n = 56, pos = new Float32Array(n * 3), ph = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = r() * TAU, y = 0.16 + 0.8 * r(), c = Math.sqrt(1 - y * y); pos.set([Math.cos(a) * c * (R - 1.5), y * (R - 1.5), Math.sin(a) * c * (R - 1.5)], i * 3); ph.set([r() * TAU, i < 14 ? TAU / (15 + 15 * r()) : 0, 0.35 + 0.5 * r()], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('ph', new THREE.BufferAttribute(ph, 3));
  SKY.pu = { tt: SKY.u.tt, dead: { value: -1 }, px: { value: 2.1 * Math.min(2, renderer.getPixelRatio()) }, bright: SKY.u.bright };
  SKY.pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: SKY.pu, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 ph; uniform float tt,dead,px; varying float vA; void main(){ vA=ph.z*(ph.y>0.?.45+.55*(.5+.5*sin(ph.x+tt*ph.y)):.8); if(abs(float(gl_VertexID)-dead)<.5) vA=0.; vec3 w=normalize((modelMatrix*vec4(position,0.)).xyz); vA*=smoothstep(.1,.32,w.y); gl_PointSize=px; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float bright; varying float vA; void main(){ vec2 q=gl_PointCoord-.5; float a=smoothstep(.5,.1,length(q))*vA*.5*bright; gl_FragColor=vec4(vec3(.7,.74,.78)*a,a); }' })); SKY.pts.frustumCulled = false; SKY.pts.renderOrder = -8; SKY.pts.visible = false; sg.add(SKY.pts); drawSky(0); drawSky(SKY.every); }
function drawSky(t) { const was = renderer.getRenderTarget(), i = SKY.cur ^ 1; SKY.m.uniforms.t.value = t; renderer.setRenderTarget(SKY.rt[i]); renderer.render(SKY.sc, SKY.cam); renderer.setRenderTarget(was); SKY.cur = i; SKY.u.tA.value = SKY.rt[i ^ 1].texture; SKY.u.tB.value = SKY.rt[i].texture; SKY.u.k.value = 0; SKY.at = t; SKY.draws = (SKY.draws || 0) + 1; }
// a small plain surrounding for the ice to shine with: the sky's own dull colours, made once
function envOf() { const sc = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 16, 10), col = new Float32Array(geo.attributes.position.count * 3), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, a = sstep(-0.1, 0.5, y), b = Math.exp(-(y - 0.45) * (y - 0.45) * 14); col.set([lerp(0.13, 0.035, a) + 0.1 * b, lerp(0.145, 0.045, a) + 0.15 * b, lerp(0.15, 0.06, a) + 0.115 * b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(renderer), was = renderer.getRenderTarget(), rt = pm.fromScene(sc, 0, 0.1, 50); renderer.setRenderTarget(was); pm.dispose(); geo.dispose(); return rt.texture; }

// ---------- the lamps, along the way (posts.js)
function greens(g) { for (const l of NP.lamps) lamps.drop(l.L); NP.lamps.length = 0; const away = (x, z) => { let c = 9; for (const h of PLAN.holes) c = Math.min(c, Math.hypot(x - h.x, z - h.z) - (h.k === 'd' ? 3 : 1.8) * h.s); for (const q of colliders) if (q.r !== undefined) c = Math.min(c, Math.hypot(x - q.x, z - q.z) - q.r); return c; }, made = line(PLAN.trails[0], away).map((p, i) => { const y = groundH(p.x, p.z) - 0.03, o = post(p, i, y, lamps.lit); g.add(o.g); colliders.push({ x: p.x, z: p.z, r: 0.34 });
    addObj({ name: p.lamp ? 'a lamp post' : 'a cable post', mat: 'metal', size: 2.6, pos: new V3(p.x, y + 1.5, p.z), r: 0.35, verbs: 'sr', far: 2.6, d: { mat: 'hpole', size: p.lamp ? 3 : 2.4 } });
    if (p.lamp) NP.lamps.push({ x: o.light.x, y: o.light.y, z: o.light.z, L: lamps.add({ x: o.light.x, y: o.light.y, z: o.light.z, k: 1, c: 0x93dcae, r: 27, down: 1, air: 0.8, gain: 2.7 }), bulb: o.bulb, n: i, ph: i * 1.7 }); return o; }); g.add(cables(made, lamps.lit)); }
let _glow = null; function glowTex() { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); _glow = new THREE.CanvasTexture(c); return _glow; }
NP.glowTex = glowTex;

// ---------- the walker's breath: vapour. An out-breath is a second or so of small wisps let go one after another before the mouth; each is carried forward, slows, rises
// a little, is turned and pulled sideways by the air, spreads as it thins and is gone. More of it, and further, after running or blowing. Never enough to hide anything
const PUFF = []; let puffM = null; const WISP = [];
function wispTex(seed) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) { const px = 64 + (r() - 0.5) * 62, py = 64 + (r() - 0.5) * 50, rad = 13 + r() * 27, gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, 'rgba(255,255,255,' + (0.1 + 0.2 * r()).toFixed(3) + ')'); gr.addColorStop(0.6, 'rgba(255,255,255,0.045)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  // thinned to nothing at the edge, so that no square shows
  const g2 = x.createRadialGradient(64, 64, 34, 64, 64, 64); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g2; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
function puffs(g) { PUFF.length = 0; if (!WISP.length) for (const sd of [7, 113, 2029]) WISP.push(wispTex(sd)); const n = LOW ? 26 : 64; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: WISP[i % 3], color: 0xcfdadd, transparent: true, opacity: 0, depthWrite: false, fog: false })); s.visible = false; s.renderOrder = 6; g.add(s); PUFF.push({ s, t: 9, life: 1, v: new V3(), ph: i * 1.7, k: 1, spin: 0 }); } puffM = 1; }
function emit(hard, quick) { const p = PUFF.find(q => q.t >= q.life); if (!p) return; const cp = Math.cos(P.pitch), fx = -Math.sin(P.yaw) * cp, fy = Math.sin(P.pitch), fz = -Math.cos(P.yaw) * cp, j = () => (Math.random() - 0.5); /* it leaves the mouth: a hand's breadth under the eyes and just before the face, in a narrow jet that the cold air stops within half a metre */ const ux = Math.sin(P.yaw) * fy, uy = Math.cos(P.pitch), uz = Math.cos(P.yaw) * fy; p.s.position.set(eye.x + fx * 0.115 - ux * 0.078 + j() * 0.012, eye.y + fy * 0.115 - uy * 0.078 + j() * 0.008, eye.z + fz * 0.115 - uz * 0.078 + j() * 0.012); const sp = (1.15 + 1.0 * hard) * (quick ? 0.55 : 1) * (NP.breath.amp || 1); p.v.set(fx * sp + j() * 0.26, -0.16 + fy * sp + j() * 0.16, fz * sp + j() * 0.26); p.t = 0; p.life = (2 + 1.5 * Math.random()) * (quick ? 0.6 : 1); p.k = (0.55 + 0.6 * hard) * (0.75 + 0.5 * Math.random()) * (NP.breath.amp || 1); p.spin = j() * 1.2; p.s.material.rotation = Math.random() * 6.28; NP.breath.wisps = (NP.breath.wisps || 0) + 1; }
function breathe(dt) { const b = NP.breath; b.hard = Math.max(0, b.hard - dt * 0.1) + (P.speed > 4 ? dt * 0.22 : P.speed > 0.5 ? dt * 0.05 : 0) + (G.blowing ? dt * 0.5 : 0); b.hard = Math.min(1, b.hard); b.t -= dt; if (!puffM) return;
  // one breath: out for a little over a second, wisps let go every 70 ms or so; then in, and nothing
  if (b.t < 0) { b.t = lerp(4.3, 1.9, b.hard) * (0.9 + 0.2 * Math.random()); b.out = lerp(1.25, 0.7, b.hard); b.n++; b.e = 0; /* no two breaths alike: most of them full, some shallow, one in six let out through the nose and hardly seen */ const r = Math.random(); b.amp = r < 0.16 ? 0.22 : r < 0.4 ? 0.6 : 0.85 + 0.35 * Math.random(); } if (b.out > 0) { b.out -= dt; b.e -= dt; if (b.e < 0) { b.e = LOW ? 0.07 : 0.034 + 0.014 * Math.random(); emit(b.hard); } } if (b.shake > 0) { b.shake -= dt; b.e2 = (b.e2 || 0) - dt; if (b.e2 < 0) { b.e2 = 0.11; emit(0.5, 1); } }
  const T = NP.t; for (const p of PUFF) { if (p.t >= p.life) { p.s.visible = false; continue; } p.t += dt; const u = p.t / p.life; if (u >= 1) { p.s.visible = false; continue; } /* past its end the power below is not a number, and a wisp was drawn for one frame as a solid white square */ p.s.visible = true; p.v.multiplyScalar(Math.exp(-dt * (u < 0.12 ? 1.2 : 3.4))); p.v.y += dt * 0.075;
    // the air turns it: a slow curl, different for each wisp, growing as its own push dies
    const cu = 0.1 * Math.min(1, p.t * 1.4); p.s.position.x += (p.v.x + cu * Math.sin(T * 0.9 + p.ph + p.s.position.y * 5)) * dt; p.s.position.y += (p.v.y + cu * 0.4 * Math.sin(T * 1.3 + p.ph * 2)) * dt; p.s.position.z += (p.v.z + cu * Math.cos(T * 0.8 + p.ph * 1.3 + p.s.position.y * 5)) * dt;
    p.s.material.rotation += p.spin * dt * (1 - u); const sc = (0.016 + 0.36 * Math.pow(u, 0.62)) * (0.8 + 0.45 * p.k); p.s.scale.set(sc * 1.25, sc, 1); p.s.material.opacity = (LOW ? 0.23 : 0.17) * p.k * Math.min(1, u * 16) * Math.pow(1 - u, 1.9); } }
// ---------- a shiver, now and then and never by the clock: a body's, not the camera's. The shoulders come up and the head down a little, the hands and whatever is in them
// tremble in two or three bursts, and the breath comes out broken. Held back while the recorder runs or something has just been played
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, SHV = new Map();
function shiver(dt) { const s = NP.shiver, busy = (G.rec && G.rec.recId >= 0) || performance.now() - (G.playedAt || 0) < 9000 || G.blowing || G.panel || G.photo; for (const [o, d] of SHV) { o.position.x -= d[0]; o.position.y -= d[1]; o.rotation.z -= d[2]; } SHV.clear(); G.trem = 0;
  if (s.k <= 0) { s.t -= dt; if (s.t < 0) { if (busy) { s.t = 6 + 8 * Math.random(); return; } s.t = 34 + 50 * Math.random(); s.k = 1; s.n++; s.f = 9.5 + 3 * Math.random(); s.len = 1.9 + 0.8 * Math.random(); s.bursts = 2 + (Math.random() * 2 | 0); NP.breath.shake = s.len * 0.8; for (const f of NP.hooks) if (f.shiver) f.shiver(); } return; }
  s.k -= dt / s.len; if (busy) s.k = 0; if (s.k <= 0 || calm) return; const u = 1 - s.k, env = Math.sin(u * Math.PI), burst = Math.pow(Math.max(0, Math.sin(u * Math.PI * s.bursts)), 0.7), w = performance.now() / 1000 * s.f * TAU, tr = env * burst * Math.sin(w) * (0.75 + 0.25 * Math.sin(w * 0.37));
  // the hunch: slow, small, and it lets go slowly
  camera.position.y -= 0.014 * env; camera.rotation.x -= 0.014 * env; camera.rotation.z += 0.0035 * env * Math.sin(u * 7) + 0.0011 * tr; G.trem = tr;
  // the hands and what they hold
  for (const o of camera.children) { if (!o.visible) continue; const d = [0.0032 * tr, 0.0022 * env * burst * Math.sin(w * 1.23 + 1) - 0.004 * env, 0.022 * tr]; o.position.x += d[0]; o.position.y += d[1]; o.rotation.z += d[2]; SHV.set(o, d); } }
// ---------- going under and coming up. In the lane the walker is let down past the depth that holds them up; as the head goes under, the water darkens; in the dark they are moved
const MURK = document.createElement('div'); MURK.id = 'murk'; MURK.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;background:#030607;opacity:0;pointer-events:none;z-index:3;display:none'; if (document.body) document.body.appendChild(MURK); else addEventListener('DOMContentLoaded', () => document.body.appendChild(MURK));
const inLane = p => p.z < NLANE.z - 26 && p.z > NMID && Math.abs(p.x - NLANE.x) < NLANE.w, inNorth = p => p.z < NMID, nearLane = () => P.z < -150 && P.z > NMID && Math.abs(P.x - NLANE.x) < 110;
setFree(p => { if (inNorth(p)) { const dx = p.x - N.x, dz = p.z - N.z, r = Math.hypot(dx, dz), lim = N.r - 6; if (r > lim && !(Math.abs(p.x - N.pool.x) < N.pool.w && p.z > N.pool.z - 9)) { p.x = N.x + dx / r * lim; p.z = N.z + dz / r * lim; } if (Math.abs(p.x - N.pool.x) < N.pool.w + 1 && p.z > N.pool.z - 9) { p.x = clamp(p.x, N.pool.x - N.pool.w + 0.7, N.pool.x + N.pool.w - 0.7); p.z = Math.min(p.z, N.pool.z + 10); } return true; }
  // the lane lets down only somebody who has walked into it from the shore: set down in its deep water from elsewhere, one is put ashore like anywhere
  const near = Math.abs(p.x - NLANE.x) < NLANE.w + 3 && p.z < NLANE.z - 10 && p.z > NLANE.z - 70, dry = near && SEA_Y - groundH(p.x, p.z) < 0.85; if (dry) LANE.ok = LANE.clk; if (inLane(p) && LANE.clk - LANE.ok < 1500) { LANE.ok = LANE.clk; p.x = clamp(p.x, NLANE.x - NLANE.w + 0.6, NLANE.x + NLANE.w - 0.6); p.z = Math.max(p.z, NLANE.z - 62); return true; } return false; });
// (its clock is the game's own, counted in frames that are never longer than a tenth of a second: a long hitch while the place is being made must not shut the lane on someone in it)
const LANE = { ok: -1e9, clk: 0 };
function way(dt) { const here = inNorth(P), lane = inLane(P), gy = groundH(P.x, P.z), wl = here ? waterAt(P.x, P.z, gy) : lane ? SEA_Y : null; G.sinkD = here || lane ? 9 : 0; const head = wl === null ? -9 : wl - (P.y + 1.62), want = sstep(-0.12, 0.75, head); NP.murk += (want - NP.murk) * Math.min(1, dt * (want > NP.murk ? 1.5 : 1.1)); NP.head = head;
  if (NP.murk < 0.5) NP.arm = true;   // only somebody who has been up in the air since the last time is taken across
  if (NP.murk > 0.97 && head > 0.7 && NP.made && (!NP.play || NP.play.made) && NP.arm) { NP.arm = false; if (lane) { NP.out = false; NP.rise = undefined; const al = 7.7; P.x = N.pool.x + (P.x - NLANE.x) * 0.5; P.z = N.pool.z - 8 + al; P.y = groundH(P.x, P.z); P.vy = 0; if (Math.cos(P.yaw) < 0.3) P.yaw = 0; NP.moved = performance.now(); NP.crossings = (NP.crossings || 0) + 1; arrive(); }
    else if (here && NP.out && P.z > N.pool.z - 0.5) { P.x = NLANE.x + (P.x - N.pool.x) * 0.5; { let z = NLANE.z - 26; while (z > NLANE.z - 60 && SEA_Y - groundH(P.x, z) < 2.75) z -= 0.25; P.z = z; } P.y = groundH(P.x, P.z); P.vy = 0; if (Math.cos(P.yaw) > -0.3) P.yaw = Math.PI; LANE.ok = LANE.clk; NP.moved = performance.now(); NP.crossings = (NP.crossings || 0) + 1; leave(); } }
  // come up first: until they have stood on the ice the water carries them toward it whichever way they walk, and will not take them home again (turned about in the dark, one was put back ashore)
  // (a kept game opened in the Pale has not come up by the hole at all: standing on the ice counts, or the way home would stay shut)
  if (inNorth(P) && !NP.out) { if (P.z < N.pool.z - 7.7) NP.out = true; else { NP.rise = Math.min(P.z, NP.rise === undefined ? P.z : NP.rise) - Math.min(dt, 0.1) * 1.1; P.z = NP.rise; } }
  if (NP.in && NP.out && !NP.toldWay && NP.murk < 0.02 && Math.hypot(P.x - N.pool.x, P.z - N.pool.z) < 15 && P.z < N.pool.z - 8 && Math.cos(P.yaw) < -0.5) { NP.toldWay = 1; say('The hole you came up by. It goes down, and back to the north shore.', 6); }
  const m = NP.murk; MURK.style.display = m > 0.004 ? 'block' : 'none'; if (m > 0.004) MURK.style.opacity = (m * m * 0.985).toFixed(3); }
const KEPT = { wt: null, env: null, envI: 1, map: null, mapAt: null };
keep('north-named', () => NP.named ? 1 : 0, v => { NP.named = v ? 1 : 0; });
function arrive() { if (NP.in) return; NP.in = true; G.north = true; if (!NP.named) { NP.named = 1; setTimeout(() => { if (NP.in) say('The Pale.', 8); }, 2500); } KEPT.wt = Object.assign({}, wt); Object.assign(wt, { cold: 1, rain: 0.34, wind: 0.12, fog: 0.5, cloud: 0.9 }); Object.assign(wx, wt); for (const f of NP.hooks) if (f.arrive) f.arrive(); }
function leave() { if (!NP.in) return; NP.in = false; G.north = false; if (KEPT.wt) { Object.assign(wt, KEPT.wt); wt.cold = KEPT.wt.cold; } G.wxT = 20; sky.visible = true; if (KEPT.env && scene.environment === NP.env) scene.environment = KEPT.env; scene.environmentIntensity = 1; if (KEPT.map) { HU.hT.value = KEPT.map; HU.hAt.value.copy(KEPT.mapAt); } G.onIsle = false; G.isleQuiet = 1; hemi.color.set(0xcfd8e0); hemi.groundColor.set(0x30302c); for (const p of PUFF) { p.t = 9; p.s.visible = false; } for (const f of NP.hooks) if (f.leave) f.leave(); }

// ---------- the air of the place, each frame after the weather has had its say: no sun, the sky's light, the haze, the snow held
const _c = new THREE.Color(), _c2 = new THREE.Color(), _d = new V3(), _e = new THREE.Euler();
function air(dt) { if (!G.started) return; LANE.clk += Math.min(dt, 0.1) * 1000; if (NP.logFrame) NP.logFrame(dt); way(dt); const here = inNorth(P); if (here && !NP.in) arrive(); else if (!here && NP.in) leave();
  if (NP.skyG) NP.skyG.visible = here;   // its sky is a dome with an outside: from the mainland's north shore a ring of it stood over the sea
  if (!here) { if (NP.murk > 0.004) { scene.fog.near *= 1 + NP.murk * 40; scene.fog.color.lerp(_c.setRGB(0.012, 0.022, 0.026), NP.murk); } return; }
  NP.t += dt; const t = NP.t, B = 0.86 + 0.1 * Math.sin(t * 0.013) + 0.06 * Math.sin(t * 0.031 + 1) + (NP.lurch || 0) * 0.1, vio = 0.5 + 0.5 * Math.sin(t * 0.0071 + 2 + (NP.yaw || 0) * 1.3); NP.B = B; NP.vio = vio;
  Object.assign(wt, { cold: 1, rain: 0.34, wind: 0.12, fog: 0.5, cloud: 0.9 }); G.wxT = 300; G.onIsle = true; G.isleQuiet = NP.windCut ? 0 : 0.2; if (NP.windCut) wx.wind = 0; G.flash = 0;
  sky.visible = false; if (NP.env) { if (scene.environment !== NP.env) { KEPT.env = scene.environment; scene.environment = NP.env; } scene.environmentIntensity = 0.85 * B; }
  if (NP.map && HU.hT.value !== NP.map) { KEPT.map = HU.hT.value; KEPT.mapAt = HU.hAt.value.clone(); HU.hT.value = NP.map; HU.hAt.value.set(N.x, N.z, 600); }
  // the light is the sky's: grey-green with a little violet, turning as it turns
  _c.setRGB(lerp(0.555, 0.585, vio), lerp(0.635, 0.585, vio), lerp(0.60, 0.655, vio)); hemi.color.copy(_c); hemi.groundColor.setRGB(0.21, 0.235, 0.25); hemi.intensity = 1.25 * B; FU.nAur.value.copy(_c);
  const ya = (NP.yaw || 0); _d.set(Math.sin(ya) * 0.5, 0.52, -0.72).normalize(); sun.position.copy(eye).addScaledVector(_d, 120); sun.target.position.copy(eye); sun.intensity = 0.5 * B; sun.color.setRGB(_c.r * 1.05, _c.g * 1.1, _c.b * 1.05);
  const mk = NP.murk; scene.fog.near = 0.0088 * (1 + mk * 40); scene.fog.far = 0.006; _c.setRGB(0.285, 0.315, 0.33).multiplyScalar(0.8 + 0.3 * B); scene.fog.color.copy(_c).lerp(_c2.setRGB(0.012, 0.022, 0.026), mk); SKY.u.hazeC.value.copy(scene.fog.color); precipU.light.value.copy(_c).multiplyScalar(1.5);
  // the sky's picture: drawn again every so often, blended between; turned as NP.skyQ says
  if (NP.skyG) { SKY.u.tt.value = t; SKY.u.bright.value = B; if (t - SKY.at >= SKY.every) drawSky(t); else SKY.u.k.value = clamp((t - SKY.at) / SKY.every, 0, 1); NP.skyG.quaternion.copy(NP.skyQ); SKY.u.flick.value.w = Math.max(0, SKY.u.flick.value.w - dt * 1.15);
    const dd = SKY.dead; dd.t -= dt; if (dd.t < 0) { if (dd.i < 0) { dd.i = (Math.random() * 56) | 0; dd.t = 0.35 + 0.9 * Math.random(); dd.n = (dd.n || 0) + 1; } else { dd.i = -1; dd.t = 18 + 40 * Math.random(); } SKY.pu.dead.value = dd.i; } }
  for (const l of NP.lamps) { const f = 0.9 + 0.1 * Math.sin(t * 37 + l.ph) * Math.sin(t * 5.3 + l.ph * 2) - (Math.sin(t * 0.7 + l.ph * 3) > 0.985 ? 0.5 : 0); l.L.k = f; l.bulb.material.color.setRGB(2.6 * f, 3.6 * f, 2.9 * f); }
  lamps.update(); breathe(dt); shiver(dt); for (const f of NP.hooks) if (f.air) f.air(dt, t); }
G.airHook = air;
// the sky is pecked at a place (a direction in the world): it flickers there
NP.flickAt = (dx, dy, dz, k) => { _d.set(dx, dy, dz).normalize().applyQuaternion(NP.skyG ? NP.skyG.quaternion.clone().invert() : new THREE.Quaternion()); SKY.u.flick.value.set(_d.x, _d.y, _d.z, k === undefined ? 1 : k); };

async function heights() { const W = 600, d = new Uint16Array(HT * HT * 4), hf = THREE.DataUtils.toHalfFloat; for (let j = 0; j < HT; j++) { for (let i = 0; i < HT; i++) { const x = N.x + (i / (HT - 1) - 0.5) * W, z = N.z + (j / (HT - 1) - 0.5) * W, k = (j * HT + i) * 4; d[k] = hf(groundH(x, z)); d[k + 1] = hf(0); d[k + 2] = hf(0.15); d[k + 3] = hf(0.1); } if (!(j % 32)) await rest(6); } const tx = new THREE.DataTexture(d, HT, HT, THREE.RGBAFormat, THREE.HalfFloatType); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; return tx; }

part({ name: 'north', at: [N.x, N.z], r: N.r + 20, near: nearLane,
  async build(g) { NP.made = false; FU.nMask.value = await mask(); floor(g); await rest(); dome(g); if (!NP.env) NP.env = envOf(); if (!NP.map) NP.map = await heights(); greens(g); puffs(g); await rest(); await glaciers(g, rest); NP.glacier = GL; NP.group = g; NP.made = true; },
  frame() { /* the air does the work, after the weather: G.airHook */ },
  sleep() { if (NP.in && !inNorth(P)) leave(); } });

export { NP, PLAN, snowAt, clearAt, inNorth, inLane, CRACKS };
