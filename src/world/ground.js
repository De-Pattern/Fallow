// The ground: six scanned layers (mud, mud with leaves, wet leaves, forest floor, gravel, snow) blended by a splat map and by the
// height in each scan, so stones and leaf edges stand up through the mud. Water stands in the low parts when it has rained, and dries.
import * as THREE from 'three';
import { MERE, FLOORS, SITES, POND_Y, groundH, groundMix, forest, overH } from './land.js';
import { sstep } from '../core/util.js';
import { GROUND } from './assets.js';
import { scene, mesh, SM, tex } from './gfx.js';
import { U } from './uniforms.js';
import { Q } from '../core/quality.js';
import { wavy } from './ripples.js';

const TW = 560, TS = 176, SP = 384;
// splat map, baked once from the same arithmetic the game uses for footsteps
const splat = (() => { const d = new Uint8Array(SP * SP * 4); for (let j = 0; j < SP; j++) for (let i = 0; i < SP; i++) { const x = (i / (SP - 1) - 0.5) * TW, z = (j / (SP - 1) - 0.5) * TW, m = groundMix(x, z), k = (j * SP + i) * 4, o = overH(x, z); if (o) { const q = 1 - 0.9 * Math.min(1, o.k * 3); m.mud *= q; m.gravel *= q; m.pool *= q; m.leaves = Math.max(m.leaves, 0.3 * (1 - q)); } d[k] = m.mud * 255; d[k + 1] = m.leaves * 255; d[k + 2] = m.gravel * 255; d[k + 3] = m.pool * 255; }
  const t = new THREE.DataTexture(d, SP, SP, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
// a map of the land for anything that grows or lands on it: height, whether plants may stand there, how thick the wood is, how marshy
const HT = 384, hmap = (() => { const d = new Uint16Array(HT * HT * 4), hf = THREE.DataUtils.toHalfFloat; for (let j = 0; j < HT; j++) for (let i = 0; i < HT; i++) { const x = (i / (HT - 1) - 0.5) * TW, z = (j / (HT - 1) - 0.5) * TW, hh = groundH(x, z), m = groundMix(x, z), k = (j * HT + i) * 4; let ok = hh < POND_Y + 0.1 && Math.hypot(x - SITES.pond[0], z - SITES.pond[1]) < SITES.pond[2] * 1.6 ? 0 : 1; if (hh < MERE.y + 0.06 && Math.hypot(x - MERE.x, z - MERE.z) < MERE.r * 1.3) ok = 0;
    for (const s of ['ware', 'manor', 'lab']) { const S = SITES[s], w = s === 'ware' ? 14 : s === 'manor' ? 10.4 : 5.5, dd = s === 'ware' ? 9 : s === 'manor' ? 8.4 : 4.5; if (Math.abs(x - S[0]) < w && Math.abs(z - S[1]) < dd) ok = 0; } for (const f of FLOORS) if (x > f[0] - 0.5 && x < f[2] + 0.5 && z > f[1] - 0.5 && z < f[3] + 0.5) ok = 0;   // the map is a metre and a half to a step: near a wall it has to stop well short, or blades stand through to the inside
   
    ok *= 1 - 0.97 * m.trod; ok *= 1 - 0.6 * m.gravel; const ov = overH(x, z); if (ov) { if (ov.k > 0.04) ok = 1 - ov.edge; else ok *= 1 - ov.edge; } d[k] = hf(ov ? Math.max(hh, ov.h) : hh); d[k + 1] = hf(ok); d[k + 2] = hf(sstep(0.36, 0.52, forest(x, z))); d[k + 3] = hf(m.marsh); }
  const t = new THREE.DataTexture(d, HT, HT, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
// The map that grass and rain read can be changed for another piece of land (the island has its own): HU.hT is the map, HU.hAt where its middle is and how far across it lies. Everything that reads it shares these two
const HU = { hT: { value: hmap }, hAt: { value: new THREE.Vector3(0, 0, TW) } };
const HGLSL = `uniform sampler2D hT; uniform vec3 hAt; vec4 H(vec2 w){ return texture2D(hT, ((w-hAt.xy)/hAt.z+.5)*${((HT - 1) / HT).toFixed(6)}+${(0.5 / HT).toFixed(6)}); }`;
const NOISE = `float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);} float gf(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
// rings where drops land, as a slope to add to the water's normal
const RINGS = `vec2 rings(vec2 p, float t, float amt){ vec2 s=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(k==0?2.6:4.3)+float(k)*17.3; vec2 c=floor(q); float ph=fract(t*(1.6+float(k)*.5)+gh(c)*5.); vec2 o=fract(q)-.5-(vec2(gh(c+floor(t*1.6+gh(c)*5.)),gh(c*1.7-floor(t*1.6+gh(c)*5.)))-.5)*.6; float r=length(o); float wv=sin(r*52.-ph*20.)*smoothstep(.42,.0,r)*(1.-ph)*smoothstep(0.,.08,r); s+=normalize(o+1e-4)*wv; } return s*amt; }`;
const terrain = (() => { const g = new THREE.PlaneGeometry(TW, TW, TS, TS); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i))); g.computeVertexNormals();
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
        gPud=smoothstep(0.,.045,level-A.a*.3-.42)*up*(1.-clamp(w[5]*2.,0.,1.));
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
const still = m => wavy(m, { name: 'still', noise: NOISE, rings: RINGS, slope: BREEZE });
// water under a roof or down a hole: no weather on it, only what touches it
const inside = m => wavy(m, { name: 'inside', noise: NOISE, rings: RINGS, slope: 's+=vec2(gn(p*4.+gt*.12)-.5,gn(p*4.-gt*.1+7.)-.5)*.012;' });
// the pond
const water = (() => { const mat = new THREE.MeshStandardMaterial({ color: 0x0b0f0e, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.9 });
  still(mat);
  mesh(new THREE.CircleGeometry(MERE.r * 1.3, 56).rotateX(-Math.PI / 2), mat, MERE.x, MERE.y, MERE.z, scene, false); return mesh(new THREE.CircleGeometry(SITES.pond[2] * 1.25, 48).rotateX(-Math.PI / 2), mat, SITES.pond[0], POND_Y, SITES.pond[1], scene, false); })();

// ---------- footprints: pressed into mud and snow, wet and dark, fading as they fill
const FN = 180, foot = (() => { const t = tex(64, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w / 2, h * 0.3, w * 0.36, h * 0.25, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2, h * 0.78, w * 0.27, h * 0.16, 0, 0, 7); g.fill(); g.fillRect(w * 0.2, h * 0.3, w * 0.56, h * 0.45); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(w * 0.1, h * (0.1 + i * 0.1)); g.lineTo(w * 0.9, h * (0.13 + i * 0.1)); g.stroke(); } });
  t.colorSpace = THREE.NoColorSpace; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.115, 0.29).rotateX(-Math.PI / 2), SM({ color: 0xffffff, alphaMap: t, transparent: true, opacity: 0.7, roughness: 0.12, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), FN);
  m.count = FN; m.frustumCulled = false; m.receiveShadow = true; const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < FN; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(0.02, 0.018, 0.015)); } scene.add(m); return { m, o, i: 0, c: new THREE.Color() }; })();
// kind: 'mud' | 'snow'
function footprint(x, z, yaw, kind) { const o = foot.o, e = 0.2, hx = groundH(x + e, z) - groundH(x - e, z), hz = groundH(x, z + e) - groundH(x, z - e); o.position.set(x, groundH(x, z) + 0.012, z); o.rotation.set(Math.atan2(hz, 2 * e), yaw, -Math.atan2(hx, 2 * e), 'YXZ'); o.scale.setScalar(1); o.updateMatrix();
  foot.m.setMatrixAt(foot.i, o.matrix); foot.m.setColorAt(foot.i, kind === 'snow' ? foot.c.setRGB(0.25, 0.28, 0.33) : foot.c.setRGB(0.022, 0.018, 0.014)); foot.i = (foot.i + 1) % FN; foot.m.instanceMatrix.needsUpdate = true; foot.m.instanceColor.needsUpdate = true; }

export { TW, terrain, water, splat, footprint, NOISE, RINGS, inside, hmap, HGLSL, HU, HT };
