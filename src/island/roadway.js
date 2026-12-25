// The streets' own ground: tarmac with a crown to it, laid on stones that show where the skin has gone, cracked, patched, sealed with tar, gritted along its gutters; kerbstones a metre long with a worn
// arris; pavements of cast slabs that have each settled a little their own way; and the earth of the verge come up over the edge of it all, which is what tells an old street from a new one.
// A road's texture coordinates are metres: across from its middle (as a part of its half width) and along it. DRIVE and LOT, added to the second, say what else a strip of tarmac is.
import * as THREE from 'three';
import { groundH } from '../world/land.js';
import { fbm } from '../core/util.js';
import { U } from '../world/uniforms.js';
import { Q } from '../core/quality.js';
import * as L from './layout.js';
import { FALLEN, give as giveLeaves } from './fallen.js';

const LOW = Q.name === 'low', DRIVE = 10000, SHORE = L.ROADS[0], sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const FN = `
float rwH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 rwH2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float rwN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rwH(i),rwH(i+vec2(1,0)),f.x),mix(rwH(i+vec2(0,1)),rwH(i+vec2(1,1)),f.x),f.y); }
float rwF(vec2 p){ return rwN(p)*.55+rwN(p*2.13+7.)*.28+rwN(p*4.4+3.)*.17; }
// stones set in a skin: x how near the middle of one, y which one
vec2 rwS(vec2 p){ vec2 n=floor(p),f=p-n; float d=9.,id=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)),o=rwH2(n+g); float e=length(g+o-f); if(e<d){ d=e; id=o.x; } } return vec2(d,id); }
// how far to the nearest edge between two cells: what a crazed skin breaks along
float rwE(vec2 p){ vec2 n=floor(p),f=p-n; float a=9.,b=9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)); float e=length(g+rwH2(n+g)-f); if(e<a){ b=a; a=e; } else if(e<b) b=e; } return b-a; }
float rwHt=0., rwWet=0.;
${FALLEN.replace(/\bgN\(/g, 'rwN(')}`;
const TAR = `{ vec2 w=vFogW.xz, uv=vMapUv; float eye=length(vFogW-cameraPosition), near=1.-smoothstep(7.,20.,eye), lot=LOT, drv=step(5000.,uv.y)*(1.-lot), along=mod(uv.y,10000.), ed=(1.-abs(uv.x))*mix(3.2,1.5,drv)*(1.-lot)+lot*9.;
  float big=rwF(w*.21), mid=rwF(w*1.3+9.), fine=rwN(w*38.), wob=(rwN(w*1.7)-.5)*.5;
  vec3 c=mix(vec3(.052,.054,.056),vec3(.088,.089,.087),big*.7+mid*.45); c*=.86+.28*fine;
  // two paler tracks where wheels have gone, a dark stripe of old oil between them
  float lane=abs(abs(uv.x)*3.2-1.6); c*=1.+(.16*exp(-pow((lane-.75)/.22,2.))-.16*exp(-lane*lane*9.)*(.5+mid))*(1.-drv)*(1.-lot);
  float age=smoothstep(.42,.72,rwF(w*.13+40.)), st=0.; if(near>0.){ vec2 s=rwS(w*vec2(62.)); st=(1.-smoothstep(.1,.52,s.x))*near; c=mix(c,mix(vec3(.10,.098,.092),vec3(.24,.225,.20),s.y),st*(.22+.5*age)); rwHt+=st*.0022*(.4+age); }
  // mended places: a square cut out and filled, blacker and smoother, its joint sealed
  vec2 pc=floor((w+vec2(3.,1.))/vec2(7.3,5.1)), pq=fract((w+vec2(3.,1.))/vec2(7.3,5.1)), ph=rwH2(pc+3.); vec2 pd=abs(pq-(.3+.4*ph))*vec2(7.3,5.1)-vec2(.5+1.1*ph.y,.4+.8*ph.x); float pe=max(pd.x,pd.y)+(rwN(w*9.)-.5)*.03, on=step(.62,rwH(pc+9.)); c=mix(c,vec3(.042,.043,.045)*(.85+.3*fine),on*(1.-smoothstep(-.02,.01,pe))*.8); c=mix(c,vec3(.014),on*(1.-smoothstep(.02,.045,abs(pe)))*.8);
  // cracks: long wandering ones, and places where the whole skin has crazed
  vec2 cw=w+vec2(rwN(w*2.1),rwN(w*2.1+31.))*.55+vec2(rwN(w*11.),rwN(w*11.+5.))*.07; float lg=rwE(cw*.36), wd=.004+.007*rwN(w*.9), aa=fwidth(lg)*.9+.0015, ck=(1.-smoothstep(wd,wd+aa+.006,lg))*smoothstep(.36,.55,rwN(w*.33+12.));
  if(near>0.){ float cz=rwE(cw*4.6); ck=max(ck,(1.-smoothstep(.03,.03+fwidth(cz)+.03,cz))*smoothstep(.6,.74,rwF(w*.4+70.))*near); } c=mix(c,vec3(.012,.012,.011),ck*.9); rwHt-=ck*.006;
  // weeds and moss find the widest of them
  c=mix(c,vec3(.045,.062,.022)*(.6+.9*fine),ck*smoothstep(.55,.7,rwN(w*.7+50.))*.85);
  float paint=0.; if(lot<.5&&drv<.5){ paint=(1.-smoothstep(.045,.055,abs(uv.x*3.2)))*step(fract(along/9.),.34); } if(lot>.5){ float bz=mod(w.y,16.); paint=(1.-smoothstep(.04,.055,abs(mod(w.x,2.6)-1.3)))*(step(1.,bz)*step(bz,5.8)+step(10.2,bz)*step(bz,15.)); }
  c=mix(c,vec3(.36,.34,.25),paint*smoothstep(.34,.62,rwF(w*6.)*.7+mid*.3+.12)*(1.-ck)*.62);
  // grit, leaf mould and silt washed to the edges, and the beach blown up the first of the shore road
  float sh=(1.-smoothstep(714.,733.+7.*wob,w.y))*step(abs(w.x),9.)*(1.-lot), silt=max(1.-smoothstep(.05,.75+wob*1.5,ed),sh*smoothstep(.25,.6,rwF(vec2(w.x*.35,w.y*1.1))+sh*.75-.3)); silt*=.55+.6*mid; vec3 gr=mix(vec3(.10,.088,.066),vec3(.17,.152,.12),sh)*(.7+.6*fine); if(near>0.) gr*=mix(1.,.65+.7*rwS(w*130.).y,near); c=mix(c,gr,clamp(silt,0.,.95)); rwHt+=silt*.004*fine;
  float damp=wxWet*(.75+.25*mid), pool=smoothstep(.52,.7,rwF(w*.5+22.)+(1.-smoothstep(.1,.9,ed))*.16)*wxWet; c*=mix(1.,.55,damp*(1.-wxSnow)); c*=1.-.25*pool; rwWet=damp*(.22+.78*max(pool,(1.-smoothstep(.05,.55,ed))*wxWet))*(1.-.55*st)*(1.-ck*.5);
  auLay(w,eye,wxWet); { float on=auC*(1.-wxSnow)*(lot>.5?.5:1.); c*=1.-.5*auS*(1.-on); c=mix(c,auCl,on); rwHt+=on*auHt; rwWet*=1.-.86*on; }
  // snow: drifted against the kerb, thin on the crown where the tar shows its stones and its cracks through
  float lie=wxSnow*1.12-.6+(1.-smoothstep(0.,1.3,ed))*.5+(big-.5)*.9+(mid-.5)*.55-.12*st-.34*exp(-pow((lane-.75)/.3,2.))*(1.-lot)*(1.-drv)-ck*.12-lot*(.62*smoothstep(.4,.62,rwF(w*vec2(.11,.34)+17.))+.2*smoothstep(.45,.6,mid)); wxSn=wxSnow*smoothstep(.12,.62,lie+wxSnow*.28); c=mix(c,vec3(.74,.775,.82)*(.94+.1*mid),wxSn); rwHt+=wxSn*(.012*mid+.002*fine);
  diffuseColor.rgb=c; if(lot<.5){ float br=ed-(rwN(w*3.1)*.2+rwN(w*11.)*.08)*mix(.25,1.,drv); if(br<0.) discard; } }`;
const SLAB = `{ vec2 w=vFogW.xz, uv=vMapUv; float eye=length(vFogW-cameraPosition), near=1.-smoothstep(6.,18.,eye), kerb=1.-smoothstep(.158,.162,uv.x), L0=mix(1.52,.92,kerb); float row=floor(uv.y/L0), id=rwH(vec2(row,kerb*7.+floor(w.x*.02))), fine=rwN(w*46.), mid=rwF(w*2.2), big=rwF(w*.4);
  vec3 c=mix(mix(vec3(.165,.163,.152),vec3(.235,.23,.212),id),mix(vec3(.15,.152,.15),vec3(.215,.215,.205),id),kerb)*(.72+.42*mid)*(.88+.24*fine);
  if(near>0.){ vec2 s=rwS(w*70.); c=mix(c,mix(vec3(.1),vec3(.3,.28,.25),s.y),(1.-smoothstep(.12,.42,s.x))*.5*near*smoothstep(.35,.65,mid)); rwHt+=(1.-smoothstep(.1,.5,s.x))*.001; }
  float jy=min(fract(uv.y/L0),1.-fract(uv.y/L0))*L0+(rwN(w*24.)-.5)*.008, jx=mix(min(abs(uv.x-.162),9.),9.,0.), j=min(jy,jx), jt=1.-smoothstep(.004,.013+fwidth(j),j); float moss=smoothstep(.45,.7,rwN(w*.9+4.));
  // a slab in five has cracked across
  float cr=abs(fract(uv.y/L0)-.5+(rwN(w*3.)-.5)*.35+(uv.x-.9)*(id-.5)*.8)*L0; cr=(1.-smoothstep(.003,.008+fwidth(cr),cr))*step(.8,rwH(vec2(row,3.)))*(1.-kerb); jt=max(jt,cr*.9); c=mix(c,mix(vec3(.022,.021,.018),vec3(.05,.07,.024)*(.6+.8*fine),moss),jt); rwHt-=jt*.006;
  c=mix(c,vec3(.05,.066,.028)*(.6+.8*fine),smoothstep(.55,.85,rwF(w*1.1+60.)+smoothstep(1.1,1.7,uv.x)*.22)*.55); c*=1.-.35*smoothstep(.55,.8,rwF(w*vec2(1.4)+30.));
  // black where wheels have rubbed the kerb, soil at its foot
  c=mix(c,vec3(.03),kerb*(1.-smoothstep(-.02,.03,uv.x))*smoothstep(.5,.75,rwN(vec2(uv.y*.7,2.)))*.6);
  float up=smoothstep(.45,.9,normalize(cross(dFdx(vFogW),dFdy(vFogW))).y); c*=mix(1.,.58,wxWet*(.35+.65*up)*(1.-wxSnow)); rwWet=wxWet*up*(.25+.75*smoothstep(.45,.68,rwF(w*.8+5.)))*(1.-jt);
  if(up>.5){ auLay(w,eye,wxWet); float on=auC*(1.-wxSnow)*smoothstep(.0,.03,uv.x+.02); c*=1.-.5*auS*(1.-on); c=mix(c,auCl,on); rwHt+=on*auHt; rwWet*=1.-.86*on; }
  float lie=wxSnow*1.2-.42+(big-.5)*.8+(mid-.5)*.5+smoothstep(.9,1.7,uv.x)*.35-jt*.1; wxSn=wxSnow*up*smoothstep(.12,.6,lie+wxSnow*.25); c=mix(c,vec3(.74,.775,.82)*(.94+.1*mid),wxSn); rwHt+=wxSn*.01*mid; diffuseColor.rgb=c; }`;
// put on a material before the weather is, so that it is worked out after it and lays its own snow
function surface(m, kind) { if (!LOW) m.defines = Object.assign({}, m.defines, { LAMPSTREAK: 1 }); const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.wxWet = U.wet; sh.uniforms.wxSnow = U.snow; giveLeaves(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (kind === 'lot' ? '#define LOT 1.\n' : '#define LOT 0.\n') + FN).replace('#include <map_fragment>', '#include <map_fragment>\n' + (kind === 'slab' ? SLAB : TAR)).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,.3,wxWet*.35*(1.-wxSn)),.1,rwWet*(1.-wxSn)); roughnessFactor=mix(roughnessFactor,mix(.78,.36,wxWet),auC*(1.-wxSn));').replace('#include <opaque_fragment>', '#ifdef WNFULL\n wnMi=mix(wnMi*.6,wnMir*.97,clamp(rwWet*(1.-wxSn),0.,1.))*(1.-.9*auC*(1.-wxSn));\n#endif\n#include <opaque_fragment>').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec3 r1=cross(q1,normal), r2=cross(normal,q0); float dt=dot(q0,r1); vec3 gd=sign(dt)*(dFdx(rwHt)*r1+dFdy(rwHt)*r2); float fade=1.-smoothstep(5.,16.,length(vViewPosition)); fade*=1.-.6*rwWet; normal=normalize(abs(dt)*normal-gd*fade); }`); };
  m.customProgramCacheKey = () => 'roadway-' + kind; return m; }

// ---------- the shapes. A line is walked a step at a time; at each step a row of points is set across it: [metres to the side, metres above the ground, first texture coordinate]
function line(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { len: cum[cum.length - 1], at(d) { let i = 1; while (i < pts.length - 1 && cum[i] < d) i++; const a = pts[i - 1], b = pts[i], t = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]), un = (p, q) => { const x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }; let n = un(a, b); // turned a little at a time through a bend
      const e = 5, s = cum[i] - cum[i - 1]; if (i < pts.length - 1 && (1 - t) * s < e) { const m = un(b, pts[i + 1]), k = 0.5 * (1 - (1 - t) * s / e); n = [n[0] + (m[0] - n[0]) * k, n[1] + (m[1] - n[1]) * k]; } else if (i > 1 && t * s < e) { const m = un(pts[i - 2], a), k = 0.5 * (1 - t * s / e); n = [n[0] + (m[0] - n[0]) * k, n[1] + (m[1] - n[1]) * k]; } const l = Math.hypot(n[0], n[1]) || 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, n[0] / l, n[1] / l]; } }; }
function swept(ln, d0, d1, step, row, v0) { const n = Math.max(1, Math.ceil((d1 - d0) / step)), pos = [], uv = [], ix = []; let M = 0; for (let k = 0; k <= n; k++) { const d = d0 + (d1 - d0) * k / n, [x, z, nx, nz] = ln.at(d), R = row(d, x, z, nx, nz); M = R.length; for (const [o, y, u] of R) { const px = x + nx * o, pz = z + nz * o; pos.push(px, groundH(px, pz) + y, pz); uv.push(u, d + (v0 || 0)); }
    if (k) for (let i = 0; i < M - 1; i++) { const b = k * M + i; ix.push(b - M, b - M + 1, b, b, b - M + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) + g.attributes.normal.getY(M - 1) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); } return g; }
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
// how far a place is from the edge of any road but this one
const other = (r, x, z) => { let b = 1e9; for (const q of L.ROADS) if (q !== r) for (let i = 1; i < q.pts.length; i++) b = Math.min(b, segD(x, z, q.pts[i - 1], q.pts[i]) - q.w / 2); return b; };
// and from any other that has a pavement
const slab = (r, x, z) => { let b = 1e9; for (const q of L.ROADS) if (q !== r && q.name !== 'the mall road') for (let i = 1; i < q.pts.length; i++) b = Math.min(b, segD(x, z, q.pts[i - 1], q.pts[i]) - q.w / 2); return b; };
// roads, kerbs, pavements and verges. drives: where one comes out on a pavement, [x, z]; the kerb is dropped for it
async function lay(g, M, earth, drives, rest) { DRV = drives; const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); return m; }, step = LOW ? 2 : 0.8, CH = 62;
  for (let i = 0; i < L.ROADS.length; i++) { const r = L.ROADS[i], w = r.w / 2, ln = line(r.pts), base = 0.03 + i * 0.007, paved = r.name !== 'the mall road', far = r === SHORE ? 7 : 2.4;
    // a road that ends in open ground goes under it; one that ends in another road does not
    const e0 = other(r, ...r.pts[0]) > 0, e1 = other(r, ...r.pts[r.pts.length - 1]) > 0 && !L.onPark(...r.pts[r.pts.length - 1]), sink = d => 0.34 * Math.max(e0 ? 1 - sm(0, far, d) : 0, e1 ? 1 - sm(0, 2.4, ln.len - d) : 0);
    for (let d0 = 0; d0 < ln.len - 0.01; d0 += CH) { const d1 = Math.min(ln.len, d0 + CH);
      put(swept(ln, d0, d1, 2, d => { const R = [], s = sink(d); for (let k = -4; k <= 4; k++) { const u = k / 4; R.push([u * w, base + 0.035 * (1 - u * u) - s, u]); } return R; }), M.road);
      for (const s of [-1, 1]) { const top = (d, x, z, nx, nz, o) => { const px = x + nx * s * o, pz = z + nz * s * o, ot = other(r, px, pz); let k = sm(0, 1.1, ot); for (const [ax, az] of drives) { const q = Math.hypot(px - ax, pz - az); if (q < 4) k = Math.min(k, 0.2 + 0.8 * sm(1.5, 2.3, Math.abs(Math.abs(nx) > 0.5 ? pz - az : px - ax))); } return [k, ot]; };
        if (paved) put(swept(ln, d0, d1, step, (d, x, z, nx, nz) => { const R = [], q = sink(d); for (const [o, y, u] of [[0, 0.0, -0.13], [0.012, 0.118, -0.012], [0.02, 0.133, 0.004], [0.04, 0.142, 0.03], [0.16, 0.146, 0.158], [0.165, 0.143, 0.166], [0.7, 0.147, 0.7], [1.2, 0.15, 1.2], [L.PAVE, 0.152, L.PAVE]]) { const [k, ot] = top(d, x, z, nx, nz, w + o), tilt = o > 0.16 ? (fbm(Math.floor(d / 1.52) * 3.7 + i * 9 + s, o * 0.4, 2) - 0.5) * 0.022 : 0; R.push([s * (w + o), 0.022 + (y + tilt) * k - (ot < 0.05 ? 0.16 : 0) - (ot < L.PAVE ? 0.004 * i : 0) - q, u]); } return R; }), M.pave);
        // the verge: earth that has crept over the edge, more of it in some places than in others
        const e = paved ? w + L.PAVE : w, h = paved ? 0.175 : 0.035; put(swept(ln, d0, d1, LOW ? 1.6 : 0.45, (d, x, z, nx, nz) => { const px = x + nx * s * e, pz = z + nz * s * e, big = fbm(px * 0.35 + 5, pz * 0.35, 3) - 0.5, sm1 = fbm(px * 2.3, pz * 2.3 + 8, 2) - 0.5, creep = 0.09 + 0.6 * Math.max(-0.1, big) + 0.22 * sm1, R = []; for (const [o, y] of [[-0.75, -0.16], [-creep - 0.12, -0.03], [-creep, 0.006], [-creep * 0.45, 0.02 + 0.04 * sm1], [0.05, 0.03 + 0.06 * big], [0.4, -0.02 + 0.05 * sm1], [0.95, -h * 0.55], [1.7, -h - 0.02], [3.4, -h - 0.16]]) { const [k, ot] = top(d, x, z, nx, nz, e + o); R.push([s * (e + o), (h * (o < 0.5 ? k : 1)) + y - (ot < 0.35 ? 0.3 : 0) - 0.3 * (1 - sm(L.PAVE - 0.35 + 0.3 * sm1, L.PAVE + 0.1, slab(r, x + nx * s * (e + o), z + nz * s * (e + o)))), px * 0.1]); } return R; }), earth); }
      await rest(); } } }
// a drive: old tarmac with broken edges, from the road to the door of the garage
const drive = pts => { const ln = line(pts); return swept(ln, 0, ln.len, 1, () => [[-1.5, 0.028, -1], [-0.6, 0.055, -0.4], [0.6, 0.055, 0.4], [1.5, 0.028, 1]], DRIVE); };
// how high the street stands over the ground at a place, and what it is there: what lay() makes, asked of a point (for what lies on it). kind: 0 road, 1 pavement, 2 verge, 3 open ground
let DRV = [];
function topAt(x, z, out) { let y = 0, kind = 3; for (let i = 0; i < L.ROADS.length; i++) { const r = L.ROADS[i], w = r.w / 2; let d = 1e9; for (let k = 1; k < r.pts.length; k++) d = Math.min(d, segD(x, z, r.pts[k - 1], r.pts[k])); if (d > w + 4) continue; const paved = r.name !== 'the mall road';
    if (d <= w) { const u = d / w, h = 0.03 + i * 0.007 + 0.035 * (1 - u * u); if (h > y || kind) { y = kind ? h : Math.max(h, y); kind = 0; } continue; } if (!kind) continue; const o = d - w, ot = other(r, x, z); if (ot < 0.05) continue; let k = sm(0, 1.1, ot); for (const [ax, az] of DRV) { const q = Math.hypot(x - ax, z - az); if (q < 4) k = Math.min(k, 0.2 + 0.8 * sm(1.5, 2.3, Math.abs(r.pts[0][0] === r.pts[1][0] ? z - az : x - ax))); }
    if (paved && o <= L.PAVE) { y = Math.max(y, 0.022 + 0.147 * k); kind = 1; } else { const e = o - (paved ? L.PAVE : 0), h = paved ? 0.175 : 0.035, v = e < 0.4 ? h + 0.02 : e < 1.7 ? (h + 0.02) * (1 - (e - 0.4) / 1.3) : 0; if (v > y) { y = v; if (kind === 3) kind = 2; } } }
  if (out) out.kind = kind; return y; }
const drivesAt = () => DRV;
export { surface, lay, drive, topAt, drivesAt };
