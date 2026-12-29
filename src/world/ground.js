// The ground: six scanned layers (mud, mud with leaves, wet leaves, forest floor, gravel, snow) blended by a splat map and by the
// height in each scan, so stones and leaf edges stand up through the mud. Water stands in the low parts when it has rained, and dries.
import * as THREE from 'three';
import { MERE, FLOORS, SITES, POND_Y, groundH, groundMix, forest, overH, waterAt, MOUNDS, TARN, QPOOL } from './land.js';
import { sstep } from '../core/util.js';
import { GROUND } from './assets.js';
import { scene, mesh, SM, tex, sun } from './gfx.js';
import { U } from './uniforms.js';
import { Q } from '../core/quality.js';
import { wavy } from './ripples.js';
import { OPTICS, water as opWater } from './optics.js';
opWater({ x: MERE.x, z: MERE.z, r: MERE.r * 1.3, y: MERE.y }); opWater({ x: SITES.pond[0], z: SITES.pond[1], r: SITES.pond[2] * 1.25, y: POND_Y });

const TW = 560, TS = 176, SP = 384;
// splat map, baked once from the same arithmetic the game uses for footsteps
const splat = (() => { const d = new Uint8Array(SP * SP * 4); for (let j = 0; j < SP; j++) for (let i = 0; i < SP; i++) { const x = (i / (SP - 1) - 0.5) * TW, z = (j / (SP - 1) - 0.5) * TW, m = groundMix(x, z), k = (j * SP + i) * 4, o = overH(x, z); if (o) { const q = 1 - 0.9 * Math.min(1, o.k * 3); m.mud *= q; m.gravel *= q; m.pool *= q; m.leaves = Math.max(m.leaves, 0.3 * (1 - q)); } d[k] = m.mud * 255; d[k + 1] = m.leaves * 255; d[k + 2] = m.gravel * 255; d[k + 3] = m.pool * 255; }
  const t = new THREE.DataTexture(d, SP, SP, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
// a map of the land for anything that grows or lands on it: height, whether plants may stand there, how thick the wood is, how marshy
const HT = 384, hmap = (() => { const d = new Uint16Array(HT * HT * 4), hf = THREE.DataUtils.toHalfFloat; for (let j = 0; j < HT; j++) for (let i = 0; i < HT; i++) { const x = (i / (HT - 1) - 0.5) * TW, z = (j / (HT - 1) - 0.5) * TW, hh = groundH(x, z), m = groundMix(x, z), k = (j * HT + i) * 4; let ok = hh < POND_Y + 0.1 && Math.hypot(x - SITES.pond[0], z - SITES.pond[1]) < SITES.pond[2] * 1.2 ? 0 : 1; if (hh < MERE.y + 0.06 && Math.hypot(x - MERE.x, z - MERE.z) < MERE.r * 1.3) ok = 0;
    for (const s of ['ware', 'manor', 'lab']) { const S = SITES[s], w = s === 'ware' ? 14 : s === 'manor' ? 10.4 : 5.5, dd = s === 'ware' ? 9 : s === 'manor' ? 8.4 : 4.5; if (Math.abs(x - S[0]) < w && Math.abs(z - S[1]) < dd) ok = 0; } for (const f of FLOORS) if (x > f[0] - 0.5 && x < f[2] + 0.5 && z > f[1] - 0.5 && z < f[3] + 0.5) ok = 0;   // the map is a metre and a half to a step: near a wall it has to stop well short, or blades stand through to the inside
   
    ok *= 1 - 0.97 * m.trod; ok *= 1 - 0.6 * m.gravel; const ov = overH(x, z); if (ov) { if (ov.k > 0.04) ok = 1 - ov.edge; else ok *= 1 - ov.edge; } for (const M of MOUNDS) { const e = Math.abs(x - M.x) - M.L / 2; if (e > -2.4 && e < (M.out || 0) + 2 && Math.abs(z - M.z) < M.c + 2.2) ok = 0; }   // at a mouth the bank stops at a wall: between two steps of this map the height there is half way up nothing
    d[k] = hf(ov ? Math.max(hh, ov.h) : hh); d[k + 1] = hf(ok); d[k + 2] = hf(sstep(0.36, 0.52, forest(x, z))); d[k + 3] = hf(m.marsh); }
  const t = new THREE.DataTexture(d, HT, HT, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
// The map that grass and rain read can be changed for another piece of land (the island has its own): HU.hT is the map, HU.hAt where its middle is and how far across it lies. Everything that reads it shares these two
const HU = { hT: { value: hmap }, hAt: { value: new THREE.Vector3(0, 0, TW) } };
const HGLSL = `uniform sampler2D hT; uniform vec3 hAt; vec4 H(vec2 w){ return texture2D(hT, ((w-hAt.xy)/hAt.z+.5)*${((HT - 1) / HT).toFixed(6)}+${(0.5 / HT).toFixed(6)}); }`;
const NOISE = `float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);} float gf(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
// rings where drops land, as a slope to add to the water's normal
const RINGS = `vec2 rings(vec2 p, float t, float amt){ vec2 s=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(k==0?2.6:4.3)+float(k)*17.3; vec2 c=floor(q); float ph=fract(t*(1.6+float(k)*.5)+gh(c)*5.); vec2 o=fract(q)-.5-(vec2(gh(c+floor(t*1.6+gh(c)*5.)),gh(c*1.7-floor(t*1.6+gh(c)*5.)))-.5)*.6; float r=length(o); float wv=sin(r*52.-ph*20.)*smoothstep(.42,.0,r)*(1.-ph)*smoothstep(0.,.08,r); s+=normalize(o+1e-4)*wv; } return s*amt; }`;
// The ground is drawn in squares of 3.2 m. Round a water that is a shoreline cut with a knife, so there the squares are cut finer, n to a side; at the rim of the patch it keeps the big squares' own edges, so nothing gapes
function fine(g, cx, cz, r, n) { const W1 = TS + 1, C = TW / TS, p = g.attributes.position, q = g.attributes.normal, uv = g.attributes.uv, i0 = Math.floor((cx - r + TW / 2) / C), i1 = Math.ceil((cx + r + TW / 2) / C), j0 = Math.floor((cz - r + TW / 2) / C), j1 = Math.ceil((cz + r + TW / 2) / C), nx = (i1 - i0) * n, nz = (j1 - j0) * n, base = p.count, P2 = [...p.array], Q2 = [...q.array], T2 = [...uv.array], ix = [], old = g.index.array;
  // which way each big square is halved, so that the rim lies in its edges: only its edges are used, and those are straight either way
  for (let k = 0; k < old.length; k += 3) { let mx = 0, mz = 0; for (let a = 0; a < 3; a++) { mx += old[k + a] % W1; mz += Math.floor(old[k + a] / W1); } const i = Math.floor(mx / 3), j = Math.floor(mz / 3); if (i < i0 || i >= i1 || j < j0 || j >= j1) ix.push(old[k], old[k + 1], old[k + 2]); }
  const at = (A, i, j, s, k) => A.array[(j * W1 + i) * s + k], e = 0.35; for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) { const u = a / n, v = b / n, i = Math.min(i1 - 1, i0 + Math.floor(u)), j = Math.min(j1 - 1, j0 + Math.floor(v)), fu = i0 + u - i, fv = j0 + v - j, x = (i0 + u) * C - TW / 2, z = (j0 + v) * C - TW / 2, mixd = (A, s, k) => (at(A, i, j, s, k) * (1 - fu) + at(A, i + 1, j, s, k) * fu) * (1 - fv) + (at(A, i, j + 1, s, k) * (1 - fu) + at(A, i + 1, j + 1, s, k) * fu) * fv;
    const t = sstep(0, 1.6, Math.min(u, v, i1 - i0 - u, j1 - j0 - v)), y = mixd(p, 3, 1), l = [groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)], m = Math.hypot(...l); P2.push(x, y + (groundH(x, z) - y) * t, z); for (let k = 0; k < 3; k++) Q2.push(mixd(q, 3, k) * (1 - t) + l[k] / m * t); T2.push(mixd(uv, 2, 0), mixd(uv, 2, 1));
    if (a < nx && b < nz) { const o = base + b * (nx + 1) + a, w = nx + 1; ix.push(o, o + w, o + 1, o + w, o + w + 1, o + 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q2, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T2, 2)); g.setIndex(ix); }
const terrain = (() => { const g = new THREE.PlaneGeometry(TW, TW, TS, TS); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i))); g.computeVertexNormals(); fine(g, SITES.pond[0], SITES.pond[1], 27, Q.name === 'low' ? 3 : 5); fine(g, MERE.x, MERE.z, 33, Q.name === 'low' ? 3 : 5); fine(g, TARN.x, TARN.z, TARN.r + 3, Q.name === 'low' ? 4 : 7); fine(g, QPOOL.x, QPOOL.z, 11, Q.name === 'low' ? 4 : 7);
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); if (Q.taa) mat.defines = Object.assign(mat.defines || {}, { PLX: Q.name === 'high' ? 10 : 6 });
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { gAlb: { value: GROUND.alb }, gNrm: { value: GROUND.nrm }, splat: { value: splat }, wet: U.wet, gt: U.time, snowAmt: U.snow, rainAmt: U.rain });
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vNw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz; vNw=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader = `varying vec3 vWp; varying vec3 vNw; uniform sampler2DArray gAlb,gNrm; uniform sampler2D splat; uniform float wet,gt,snowAmt,rainAmt; float gPud=0.,gRough=1.,gAo=1.; vec3 gN=vec3(0.,1.,0.);
      ${NOISE} ${RINGS}
      ` + sh.fragmentShader.replace('#include <map_fragment>', `{
        vec3 aN=abs(vNw); vec2 uv=(aN.y>.52?vWp.xz:aN.x>aN.z?vWp.zy:vWp.xy)*.37, dx=dFdx(vWp.xz*.37), dy=dFdy(vWp.xz*.37); if(aN.y<=.6){ dx=max(abs(dFdx(vWp.x))+abs(dFdx(vWp.y))+abs(dFdx(vWp.z)),1e-5)*vec2(.2,0.); dy=max(abs(dFdy(vWp.x))+abs(dFdy(vWp.y))+abs(dFdy(vWp.z)),1e-5)*vec2(0.,.2); } vec4 sp=texture2D(splat,vWp.xz/${TW.toFixed(1)}+.5); float gd=length(vWp-cameraPosition);
#ifdef PLX
 if(gd<15.&&aN.y>.6){ vec3 V=normalize(cameraPosition-vWp); float ly=sp.b>.5?4.:sp.r>.5?0.:sp.g>.5?2.:3.; vec2 st=V.xz/max(V.y,.32)*.042*(1.-smoothstep(9.,15.,gd)); vec2 q=uv+st*.5; float z=0.; for(int i=0;i<PLX;i++){ float hh=textureGrad(gAlb,vec3(q,ly),dx,dy).a; float t=1.-(float(i)+.5)/float(PLX); if(hh>t){ z=1.; break; } q-=st/float(PLX); } uv=q; }
#endif
        float big=gf(vWp.xz*.035), mid=gf(vWp.xz*.31+11.);
        float w[6]; w[0]=sp.r; w[4]=sp.b*(1.-sp.r); w[2]=sp.g*(1.-sp.r)*(1.-sp.b); w[1]=clamp(sp.r*(1.-sp.r)*3.+smoothstep(.55,.75,mid)*.5*(1.-sp.b),0.,1.)*(1.-w[0]); w[3]=max(0.,1.-w[0]-w[1]-w[2]-w[4])+.02;
        float up=smoothstep(.75,.95,vNw.y); w[5]=snowAmt*up*smoothstep(.25,.6,mid*.6+big*.5+snowAmt*.5)*2.;
        vec4 a[6]; vec4 n[6]; float mx=0.;
        for(int i=0;i<6;i++){ if(w[i]>.004){ a[i]=textureGrad(gAlb,vec3(uv,float(i)),dx,dy); n[i]=textureGrad(gNrm,vec3(uv,float(i)),dx,dy); w[i]=w[i]+a[i].a*.55*min(1.,w[i]*6.); mx=max(mx,w[i]); } else { a[i]=vec4(0.); n[i]=vec4(.5,.5,1.,1.); w[i]=0.; } }
        vec4 A=vec4(0.), N=vec4(0.); float ws=0.; for(int i=0;i<6;i++){ float b=max(w[i]-mx+.14,0.); A+=a[i]*b; N+=n[i]*b; ws+=b; } A/=ws; N/=ws;
        vec3 col=A.rgb*(.80+.52*big)*(.88+.32*mid); col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.12); float por=clamp(1.-sp.b*.5-w[5],.2,1.);
        float lowN=gf(vWp.xz*.23+3.)+.12*gn(vWp.xz*1.7); float level=(sp.a*.62+lowN*.5)*smoothstep(.04,.5,wet)+wet*.12;
        gPud=smoothstep(0.,.045,level-A.a*.3-.42)*smoothstep(.976,.994,vNw.y)*(1.-clamp(w[5]*2.,0.,1.)); /* water lies level: on a slope there is only wet earth */
        col*=mix(1.,.5,wet*por*(1.-w[5])); col=mix(col,col*.22+vec3(.012,.013,.011),gPud*.92);
        vec2 nx=N.xy*2.-1.; vec2 rp=rings(vWp.xz,gt,rainAmt*.5)+vec2(gn(vWp.xz*5.+gt*.6)-.5,gn(vWp.xz*5.-gt*.5+9.)-.5)*.03;
        { vec3 dn=texture(gNrm,vec3(vWp.xz*1.9,sp.b>.5?4.:0.)).xyz; nx+=(dn.xy*2.-1.)*.55*(1.-smoothstep(3.,11.,gd)); } nx=mix(nx*1.5,rp,gPud); gN=normalize(vNw+vec3(nx.x,0.,nx.y));
        gRough=mix(mix(N.b,N.b*.5,wet*por),.035,gPud); gAo=mix(N.a,1.,gPud);
        diffuseColor.rgb=col*mix(1.,gAo,.7); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a=1.-gPud*.98;'); };
  const m = mesh(g, mat, 0, 0, 0, scene, false); m.receiveShadow = true; return m; })();
// water standing in the open: wind ripples, rain rings, and whatever touches it
const BREEZE = 's+=rings(p,gt,rainAmt*.6); float a=.02+windAmt*.07; s+=vec2(gn(p*3.+vec2(gt*.5,gt*.2))-gn(p*3.+vec2(gt*.5,gt*.2)+vec2(.15,0.)),gn(p*3.+vec2(gt*.5,gt*.2))-gn(p*3.+vec2(gt*.5,gt*.2)+vec2(0.,.15)))*a*6.; s+=vec2(gn(p*9.-gt*.7)-.5,gn(p*9.+gt*.6+4.)-.5)*a;';
// how much of the bed is seen: all but nothing hides it at the edge, and a metre down it is gone; looked at along the surface, the sky covers it
const CLEARW = OPTICS ? `{ float bd=max(vWp.y-H(p).r,0.); vec3 vd=normalize(cameraPosition-vWp); float cs=max(vd.y,.06), fr=.03+.97*pow(1.-cs,5.); float mk=1.-exp(-bd*2.5/max(cs,.35)); diffuseColor.rgb=mix(vec3(.05,.056,.03),diffuseColor.rgb,mk); diffuseColor.a=clamp(max(mk*.93,fr)+.03,0.,.97)*smoothstep(0.,.05,bd+.012);\n#ifdef USE_COLOR_ALPHA\n diffuseColor.a*=smoothstep(.02,.3,vColor.a);\n#endif\n }` : '';
const still = m => wavy(m, { name: 'still', noise: NOISE, rings: RINGS, slope: CLEARW + BREEZE, pars: OPTICS ? HGLSL : '', u: OPTICS ? { hT: HU.hT, hAt: HU.hAt } : {} });
// water under a roof or down a hole: no weather on it, only what touches it
const inside = m => wavy(m, { name: 'inside', noise: NOISE, rings: RINGS, slope: 's+=vec2(gn(p*4.+gt*.12)-.5,gn(p*4.-gt*.1+7.)-.5)*.012;' });
// the pond
const water = (() => { const mat = new THREE.MeshStandardMaterial({ color: 0x0b0f0e, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.9 });
  still(mat);
  mesh(new THREE.CircleGeometry(MERE.r * 1.3, 56).rotateX(-Math.PI / 2), mat, MERE.x, MERE.y, MERE.z, scene, false); return mesh(new THREE.CircleGeometry(SITES.pond[2] * 1.25, 48).rotateX(-Math.PI / 2), mat, SITES.pond[0], POND_Y, SITES.pond[1], scene, false); })();

// ---------- footprints: not a picture laid on the ground but what a boot does to it. Each is drawn by multiplying the ground already there: darker down in the hollow, darker still under
// the wall the light comes over, a little lighter on the far wall and on the mud squeezed up round it, and nothing at all outside. So the ground's own grain runs through it and it has no edge.
const FN = 160, FOOT = { n: 0, i: 0, no: null }, foot = (() => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(0.24, 0.44, 3, 5).rotateX(-Math.PI / 2); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4).fill(1e6), 4), lie = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4), 4); g.setAttribute('at', at); g.setAttribute('lie', lie); g.setAttribute('how', how); g.instanceCount = FN;
  // at: place, turn. lie: slope along x and z, which foot, its own number. how: when, how deep, snow or mud, unused
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: U.time, wet: U.wet, sunD: { value: new THREE.Vector3(0.4, 0.8, 0.3) } }, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute vec4 at, lie, how; varying vec2 vP; varying vec4 vH; varying vec3 vL; varying float vD; uniform vec3 sunD; void main(){ float c=cos(at.w), s=sin(at.w); vec3 p=vec3(position.x*c+position.z*s, 0., -position.x*s+position.z*c); p.y=p.x*lie.x+p.z*lie.y; vec4 mv=viewMatrix*vec4(p+at.xyz,1.); vP=vec2(position.x*lie.z, -position.z); vH=vec4(how.xyz, lie.w); vL=vec3((sunD.x*c-sunD.z*s)*lie.z, -(sunD.x*s+sunD.z*c), sunD.y); vD=-mv.z; gl_Position=projectionMatrix*mv; }',
    fragmentShader: `varying vec2 vP; varying vec4 vH; varying vec3 vL; varying float vD; uniform float t, wet; ${NOISE}
      float oval(vec2 p, vec2 r){ float k=length(p/r); return (k-1.)*min(r.x,r.y); }
      float smin(float a, float b, float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
      // the height left behind, about -1 (the bottom) to .25 (the rim)
      float low(vec2 p){ p+=.006*vec2(gn(p*70.+vH.w)-.5, gn(p*70.+vH.w+9.)-.5); p.x-=.008*smoothstep(-.02,.12,p.y); float d=smin(oval(p-vec2(.002,.068),vec2(.047,.080)), oval(p-vec2(-.002,-.098),vec2(.034,.045)), .055);
        float press=mix(1., .55+.75*gn(p*11.+vH.w*3.), .7); press*=mix(1., .62, smoothstep(.055,.0,abs(p.y+.035))); float deep=smoothstep(.010,-.012,d)*press, lug=smoothstep(.25,.6,sin(p.y*235.+3.*abs(p.x)*22.)*.5+.5)*smoothstep(-.004,-.013,d)*smoothstep(.0,.012,abs(p.x-.002)+.004);
        float rim=exp(-pow((d-.012)/.009,2.))*(.35+.9*gn(p*34.+vH.w)); return -deep*(1.-.34*lug*(.4+.9*gn(p*26.+vH.w+4.)))+.26*rim+.10*(gn(p*120.)-.5)*deep; }
      void main(){ float old=clamp((t-vH.x)/240.,0.,1.), k=vH.y*(1.-old*old)*(1.-smoothstep(9.,17.,vD)); if(k<.01) discard; float e=.0022, h=low(vP), hx=low(vP+vec2(e,0.))-h, hy=low(vP+vec2(0.,e))-h; vec2 g=vec2(hx,hy)/e*.0105; vec3 L=normalize(vL+vec3(0.,0.,.25)), n=normalize(vec3(-g,1.));
        float lit=mix(1., clamp(dot(n,L)/max(L.z,.2),.25,1.6), .62), hole=1.+min(h,0.)*mix(.42,.30,vH.z); float f=lit*hole; f=mix(1.,f,k); vec3 c=mix(vec3(f), pow(vec3(f),vec3(1.25,1.08,.9)), vH.z); gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return { m, at, lie, how }; })();
// kind: 'mud' | 'snow'. side: 1 the right foot, -1 the left. FOOT.no(x, z): places that keep no print (running water)
function footprint(x, z, yaw, kind, side) { const y = groundH(x, z), wl = waterAt(x, z, y); if ((FOOT.no && FOOT.no(x, z)) || (wl !== null && wl > y + 0.005)) return; const i = FOOT.i, e = 0.12, s = side < 0 ? -1 : 1; foot.at.setXYZW(i, x, y + 0.008, z, yaw - s * 0.11 + (Math.random() - 0.5) * 0.12); foot.lie.setXYZW(i, (groundH(x + e, z) - groundH(x - e, z)) / (2 * e), (groundH(x, z + e) - groundH(x, z - e)) / (2 * e), s, Math.random() * 40); foot.how.setXYZW(i, U.time.value, kind === 'snow' ? 1 : 0.55 + 0.45 * U.wet.value, kind === 'snow' ? 1 : 0, 0); foot.at.needsUpdate = foot.lie.needsUpdate = foot.how.needsUpdate = true; foot.m.material.uniforms.sunD.value.copy(sun.position).sub(sun.target.position).normalize(); FOOT.i = (i + 1) % FN; FOOT.n++; }

export { TW, terrain, water, splat, footprint, FOOT, NOISE, RINGS, inside, still, hmap, HGLSL, HU, HT };
