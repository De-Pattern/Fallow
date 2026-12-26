// What the Burrow is drawn with: the ground it is dug in, and what has grown through it. Both are lit by the walker's own lamp and by nothing else: no sky, no sun, whatever the hour is.
// Both swell where something passes behind them (GRIP.at), and what has grown moves by itself, a very little (GRIP.t).
import * as THREE from 'three';
import { TEXS } from '../world/assets.js';

const V4 = THREE.Vector4, GRIP = { at: { value: new V4(0, -999, 0, 0) }, t: { value: 0 }, beat: { value: 0 }, plk: { value: [0, 1, 2, 3, 4, 5].map(() => new V4(-1, 0, 0, 0)) }, grow: { value: 1 }, dim: { value: 1 }, lamp: { value: 1 } };
const NZ = `float bh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float bn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// a height worked out in the picture turned into a tilt of the surface, in the eye's own space
const BUMP = `vec3 bumpOn(vec3 N, vec3 p, float h, float k){ vec3 sx=dFdx(p), sy=dFdy(p), r1=cross(sy,N), r2=cross(N,sx); float dt=dot(sx,r1); vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)*k; float a=max(1e-7,abs(dt)), l=length(g)/a; return normalize(N-g/a*min(1.,1.3/max(1e-4,l))); }`;
// the lamp is on his forehead: bright where he looks, and a little of it everywhere. The sun is left out of the sum altogether
const lights = () => THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_DIR_LIGHTS\s*>\s*0/g, '0 > 1');
const CONE = `{ vec3 vd = normalize(vViewPosition); float cn = mix(.2, 1.12, smoothstep(.7, .965, vd.z)); reflectedLight.directDiffuse *= cn; reflectedLight.directSpecular *= cn; reflectedLight.indirectDiffuse *= .035 * uDim; reflectedLight.indirectSpecular *= .05 * uDim; }`;
const SWELL = `uniform vec4 uAt; uniform float uT;`, swell = (n, k) => `{ vec3 wp = (modelMatrix * vec4(transformed, 1.)).xyz; vec3 dq = wp - uAt.xyz; float dd = dot(dq, dq); float sw = uAt.w * exp(-dd * .9) * (1. + .35 * sin(length(dq) * 9. - uT * 7.)); transformed += ${n} * sw * ${k}; }`;

let WALL = null, ROOT = null, PIPE = null, OUT = null;
function wallMat() { if (WALL) return WALL; const R = TEXS.rock_boulder_dry, D = TEXS.brown_mud_03 || TEXS.mossy_rock, m = WALL = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uAt: GRIP.at, uT: GRIP.t, uDim: GRIP.dim, tRm: { value: R.map }, tRn: { value: R.nor }, tDm: { value: D.map }, tDn: { value: D.nor } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute vec4 aS; varying vec4 vS; varying vec3 vB, vBN; ${SWELL}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vS = aS; vB = position; vBN = normal; ${swell('objectNormal', '.26')}`);
    // aS: how much stone, how open the place is, how far in, how wet
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n uniform sampler2D tRm, tRn, tDm, tDn; uniform float uT, uDim; varying vec4 vS; varying vec3 vB, vBN; ${NZ} ${BUMP}
 vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t, p.zy).rgb*w.x + texture2D(t, p.xz).rgb*w.y + texture2D(t, p.xy).rgb*w.z; }
 vec3 triN(sampler2D t, vec3 p, vec3 w){ vec2 x=texture2D(t,p.zy).xy*2.-1., y=texture2D(t,p.xz).xy*2.-1., z=texture2D(t,p.xy).xy*2.-1.; return w.x*vec3(0.,x.y,x.x)+w.y*vec3(y.x,0.,y.y)+w.z*vec3(z.x,z.y,0.); }
 float bWet, bFine, bSt; vec3 bNor;`)
    .replace('#include <map_fragment>', `{ vec3 n = normalize(vBN), w = pow(abs(n), vec3(6.)); w /= w.x+w.y+w.z; float up = smoothstep(.55, .92, n.y);
   float big = bn(vB*.55), md = bn(vB*2.3+7.), dist = length(vViewPosition); bSt = smoothstep(.35, .65, vS.x + (md-.5)*.5) * (1. - .8*up);
   vec3 r1 = tri(tRm, vB*.42, w), r2 = tri(tRm, vB*1.55+.31, w), d1 = tri(tDm, vB*.5, w), d2 = tri(tDm, vB*1.9+.17, w);
   vec3 rock = r1 * (.42 + 1.05*r2.g/max(.08, .55*r1.g+.16)) * vec3(.74,.76,.78), dirt = d1 * (.4 + .95*d2.g/max(.08, .55*d1.g+.14)); dirt = mix(vec3(dot(dirt,vec3(.35,.5,.15))), dirt, .3) * vec3(1.02,.80,.62);
   /* beds of paler and darker earth, with small stones standing in them */ float bed = bn(vec3(vB.x*.25, vB.y*3.2+big*2.4, vB.z*.25)); dirt *= mix(.62, 1.28, smoothstep(.25,.75,bed)); 
   vec3 pc = vB*8.5; float pb = smoothstep(.70,.78,bn(pc)) * (1.-up*.6); dirt = mix(dirt, vec3(.21,.19,.165)*(.6+.8*bn(pc*3.)), pb*.85);
   vec3 al = mix(dirt, rock, bSt); 
   /* water comes down it in threads and stands in the low places */ float run = bn(vec3(vB.x*2.7+vB.z*2.1, vB.y*.42, vB.z*2.7-vB.x*1.9)); bWet = clamp(smoothstep(.5,.74,run)*(.35+.9*vS.w) + up*.3*vS.w + smoothstep(.62,.85,big)*.55, 0., 1.);
   al *= mix(1., .5, bWet); 
   /* threads too fine to be made one by one, more of them further in */ float th = 0.; for (int i=0;i<3;i++){ float k=float(i); vec3 q=vB*(5.+3.*k)+k*9.; q+=1.4*vec3(bn(vB*1.7+k),bn(vB*1.7+k+4.),bn(vB*1.7+k+8.)); th=max(th,(1.-smoothstep(.0,.035+.02*vS.z,abs(bn(q)-.5)))*step(.42-.4*vS.z*vS.z,bn(vB*.9+k*3.)-.18)); } th *= (1.-smoothstep(3.,8.,dist))*smoothstep(.12,.7,vS.z); al = mix(al, vec3(.26,.13,.09)*(.6+.7*md), th*.8);
   bFine = bn(vB*21.)*.5+bn(vB*47.)*.3+bn(vB*95.)*.2; al *= .74+.52*bFine; al *= mix(.3, 1., vS.y)*mix(.75,1.12,big);
   bNor = mix(triN(tDn, vB*.5, w)+.7*triN(tDn, vB*1.9+.17, w), triN(tRn, vB*.42, w)+.75*triN(tRn, vB*1.55+.31, w), bSt); bFine = (bFine*.006 + pb*.012*(1.-bSt) + th*.010) * (1.-smoothstep(2.5,9.,dist));
   diffuseColor.rgb = al * 1.15; }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.96, .2, bWet*bWet); roughnessFactor = mix(roughnessFactor, 1., .35*(1.-vS.y));')
    .replace('#include <normal_fragment_maps>', `{ vec3 wn = normalize(normalize(vBN) + bNor*mix(.95,.5,bWet)); normal = normalize((viewMatrix*vec4(wn,0.)).xyz); normal = bumpOn(normal, -vViewPosition, bFine, 1.); }`)
    .replace('#include <lights_fragment_begin>', lights()).replace('#include <aomap_fragment>', `#include <aomap_fragment>\n ${CONE} reflectedLight.directDiffuse *= mix(.5,1.,vS.y);`); };
  m.customProgramCacheKey = () => 'burrow-wall'; return m; }

// what has grown: bundles of fibre in a wet sheath. aR: how far along (metres), how far round, how far in, which one it is. aG: the middle of the strand at that place (so that it can swell), and when it comes
function rootMat(out) { if (out ? OUT : ROOT) return out ? OUT : ROOT; const B = TEXS.pine_bark || TEXS.bark_willow, still = { value: 1 }, m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.18, sheen: 0 });
  if (out) OUT = m; else ROOT = m; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uAt: GRIP.at, uT: GRIP.t, uDim: GRIP.dim, uBeat: GRIP.beat, uPl: GRIP.plk, uGrow: GRIP.grow, uLamp: out ? { value: 0 } : GRIP.lamp, tBm: { value: B.map }, tBn: { value: B.nor } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute vec4 aR; attribute vec2 aG; varying vec4 vR; varying vec2 vG; varying vec3 vB; uniform vec4 uPl[6]; uniform float uBeat, uGrow; ${SWELL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vR = aR; vG = aG; vB = position; { float ps = sin(aR.x*2.1 - uT*1.35 + aR.w*1.7); ps = max(0., ps); ps *= ps*ps*ps; transformed += objectNormal * aG.x * (.05 + .16*aR.z) * (ps + uBeat*.9); vec3 q = position*1.3 + aR.w; transformed += .0035*(.3+aR.z)*vec3(sin(uT*.7+q.y*3.), sin(uT*.53+q.z*3.), sin(uT*.61+q.x*3.)); }
   for (int i=0;i<6;i++) { if (abs(uPl[i].x - aR.w) < .25) { float e = uPl[i].y * aG.y; transformed += vec3(cos(uPl[i].w), .35, sin(uPl[i].w)) * e * sin(uPl[i].z); } } ${swell('objectNormal', '.05')} { vec3 up3 = normalize(uAt.xyz - (modelMatrix*vec4(position,1.)).xyz + 1e-4); vec3 dq = (modelMatrix*vec4(position,1.)).xyz - uAt.xyz; transformed -= up3 * uAt.w * .2 * exp(-dot(dq,dq)*.9); }
   if (uGrow < .999 && aR.w < -.5) { float k = clamp((uGrow*1.15 - aR.z)*9., 0., 1.); transformed -= objectNormal * aG.x * (1.-k); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n uniform sampler2D tBm, tBn; uniform float uT, uDim, uBeat, uGrow, uLamp; varying vec4 vR; varying vec2 vG; varying vec3 vB; ${NZ} ${BUMP} float rWet, rVein, rPale, rFilm;
 float rootH(float a, float l, float id, float film, float det){ float tw = a + l*1.6 + 1.3*bn(vec3(l*1.3,id,0.)); vec2 ct = vec2(cos(tw), sin(tw)); float f1 = bn(vec3(ct*5.5, l*1.1+id)), f2 = bn(vec3(ct*17., l*2.6+id)); vec2 c = vec2(cos(a), sin(a)); f1 = mix(f1, bn(vec3(c*2.2, l*3.4+id)), film*.8); f2 = mix(f2, bn(vec3(c*6., l*9.+id)), film*.75); return (f1*.42 + f2*.16*det + .16*smoothstep(.62,.9,bn(vec3(l*3.1,id,2.)))); }`)
    .replace('#include <map_fragment>', `{ if (uGrow < .999 && vR.w < -.5 && vR.z > uGrow*1.15) discard; float ang = vR.y*6.28318, r = max(vG.x,.002), dist = length(vViewPosition), id = vR.w*3.7; vec2 c = vec2(cos(ang), sin(ang)); float det = 1.-smoothstep(2.,7.,dist);
   /* fibres run along it with a slow twist, thick ones and fine ones between them */ float tw = ang + vR.x*1.6 + 1.3*bn(vec3(vR.x*1.3,id,0.)); vec2 ct = vec2(cos(tw), sin(tw)); float f1 = bn(vec3(ct*5.5, vR.x*1.1+id)), f2 = bn(vec3(ct*17., vR.x*2.6+id)), f3 = bn(vec3(ct*41., vR.x*6.+id));
   float node = bn(vec3(vR.x*3.1, id, 2.)), knot = smoothstep(.62,.9,node), old = smoothstep(.36,.62,bn(vec3(c*1.2, vR.x*.8+id)))*(1.-.75*vR.z);
   /* a vein under the sheath, that wanders round it and forks */ float vw = sin(ang*1. + 2.4*bn(vec3(vR.x*1.9,id,5.))*3.1 + vR.x*.7), vx = sin(ang*2. - 2.8*bn(vec3(vR.x*2.6,id,9.))*3.1); rVein = max(1.-smoothstep(0.,.16,abs(vw)), .7*(1.-smoothstep(0.,.10,abs(vx)))) * smoothstep(.15,.6,vR.z+.25*node);
   vec3 bark = texture2D(tBm, vec2(vR.y*2., vR.x*.9+id)).rgb; bark = bark*vec3(.72,.58,.46)*(.55+.9*f2);
   float film = smoothstep(.36,.66,bn(vec3(c*1.1+id, vR.x*1.25+id*1.3))); f1 = mix(f1, bn(vec3(c*2.2, vR.x*3.4+id)), film*.8); f2 = mix(f2, bn(vec3(c*6., vR.x*9.+id)), film*.75); vec3 pale = mix(vec3(.235,.185,.15), vec3(.40,.335,.27), f1), raw = mix(vec3(.13,.045,.04), vec3(.27,.12,.095), f2); vec3 meat = mix(pale, raw, clamp(.18+.62*smoothstep(.3,.75,bn(vec3(c*1.5, vR.x*.55+id*2.)))+.25*(f1-.5),0.,1.)); 
   rPale = 1.-old; vec3 al = mix(meat, bark, old*.9); al = mix(al, vec3(.115,.028,.05), rVein*.72*rPale); al *= .74+.3*f1+.22*f3*(1.-film*.6); al = mix(al, al*vec3(.8,.86,.82)+vec3(.012,.014,.012), smoothstep(.55,.8,bn(vec3(id*1.7, vR.x*.33, 4.)))); al *= 1.-.35*knot; al = mix(al, al*vec3(.45,.4,.36), smoothstep(.5,.8,bn(vec3(c*2.1, vR.x*2.2+id+4.)))*.55);
   { float po = bn(vec3(c*9., vR.x*60.+id))*.6 + bn(vec3(c*23., vR.x*150.+id))*.4; al *= mix(1., .66+.62*po, det); rVein = max(rVein, .0); al = mix(al, al*vec3(1.35,1.3,1.2), smoothstep(.62,.8,po)*det*.5); }
   rWet = (.55+.45*smoothstep(.3,.6,f3))*clamp(.35+.65*smoothstep(.3,.65,bn(vec3(c*1.6,vR.x*1.4-uT*.02+id+7.))),0.,1.)*mix(1.,.35,old); rFilm = film;
   diffuseColor.rgb = al*.92; }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.82, .34, rWet);')
    .replace('#include <normal_fragment_maps>', `{ /* the relief is worked out where it is and a little further round and along, not from one dot of the picture to the next, which shows as steps */
   float a = vR.y*6.28318, r = max(vG.x,.003), id = vR.w*3.7, dist = length(vViewPosition), det = 1.-smoothstep(1.5,6.,dist), e = .012 + dist*.0022; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); vec3 Tn = r1*dFdx(vR.x) + r2*dFdy(vR.x); float tl = length(Tn);
   if (tl > 1e-9) { Tn /= tl; Tn = normalize(Tn - normal*dot(Tn,normal)); vec3 Bn = cross(normal, Tn); float vs = dot(r1*dFdx(vR.y) + r2*dFdy(vR.y), Bn); Bn *= vs < 0. ? -1. : 1.; float ea = clamp(e/r, .05, .5), h0 = rootH(a, vR.x, id, rFilm, det), hl = rootH(a, vR.x+e*2., id, rFilm, det), ha = rootH(a+ea, vR.x, id, rFilm, det), k = min(r,.05)*mix(1.,.55,smoothstep(2.,9.,dist)); normal = normalize(normal - Tn*clamp((hl-h0)*k/(e*2.),-1.2,1.2) - Bn*clamp((ha-h0)*k/(ea*r),-1.2,1.2)); } }`)
    .replace('#include <clearcoat_normal_fragment_maps>', `clearcoatNormal = normalize(mix(clearcoatNormal, normal, .55));`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n material.clearcoat = rWet*.85; material.clearcoatRoughness = mix(.4,.13,rWet);`)
    .replace('#include <lights_fragment_begin>', out ? '#include <lights_fragment_begin>' : lights())
    // light goes a little way into it and comes out red at the edges
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n { vec3 vd = normalize(vViewPosition); float rim = pow(1.-max(0.,dot(normal,vd)), 2.2); reflectedLight.directDiffuse += vec3(.55,.16,.09)*diffuseColor.rgb*rim*rPale*2.1/(4.5+dot(vViewPosition,vViewPosition))*uLamp*4.; reflectedLight.directDiffuse += vec3(.5,.1,.06)*rVein*rPale*uBeat*.12; } ${out ? '' : CONE}`); }; void still;
  m.customProgramCacheKey = () => 'burrow-root' + (out ? 'o' : ''); return m; }

// a thing put down here that was made for elsewhere: the same picture, under the same lamp
const DARK = new Map(); function darkOf(src, wet) { const k = src.uuid + (wet || 0); if (DARK.has(k)) return DARK.get(k); const m = src.clone(), was = src.onBeforeCompile, key = src.customProgramCacheKey ? src.customProgramCacheKey.call(src) : ''; m.envMapIntensity = 0; m.onBeforeCompile = function (sh, r) { if (was) was.call(this, sh, r); sh.uniforms.uDim = GRIP.dim; sh.fragmentShader = 'uniform float uDim;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', lights()).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + CONE); if (wet) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= .62; diffuseColor.rgb *= .7;'); }; m.customProgramCacheKey = () => key + 'bdark' + (wet || 0); DARK.set(k, m); return m; }
function drop() { for (const m of DARK.values()) m.dispose(); DARK.clear(); for (const m of [WALL, ROOT, PIPE]) if (m) m.dispose(); WALL = ROOT = PIPE = null; }
export { GRIP, wallMat, rootMat, darkOf, drop as dropSkins };
