// The air of the Pale near the floor. Loose snow is always moving there: in gusts, in long low bands a hand or a knee high that come over the ice one after another (the same gusts as run over the
// floor itself: snow.js); grains of it that go past quickly and close; and mist lying in the low places, thick enough far off that a thing stands in it and not only behind it.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { NOISE, HGLSL, HU } from '../world/ground.js';
import { U } from '../world/uniforms.js';
import { precipU } from '../world/precip.js';
import { NORTH as N } from '../world/land.js';
import { P } from '../game/state.js';
import { part } from '../island/index.js';
import { LU } from '../game/lightpass.js';
import { NP, SN, inNorth } from './place.js';

const LOW = Q.name === 'low', MED = Q.name === 'medium', SD = NP.spindrift = { g: null };
const UN = { cam: U.cam, hT: HU.hT, hAt: HU.hAt, nGust: SN.U.nGust, nBlow: SN.U.nBlow, lampP: LU.lampP, lampC: LU.lampC };
const WINDY = SN.GLSL.replace(/uniform sampler2D nSas, nDrift, nTrod;/, '').replace(/ float nCov[\s\S]*?\n/, '\n').replace(/ float nPatch[^\n]*\n/, '\n');
// lamps near a place, as a glow in what hangs there
const LAMP = `uniform vec4 lampP[8]; uniform vec3 lampC[8]; vec3 lampAt(vec3 p){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ if(lampP[i].w<=0.) continue; vec3 d=lampP[i].xyz-p; float l=length(d); s+=lampC[i]*max(0.,1.-l/lampP[i].w)/(1.+l*l*.09)*smoothstep(-.1,.6,d.y/max(l,.1)); } return s; }`;
const rnd = (n, k) => { const a = new Float32Array(n * k); let s = 7919; for (let i = 0; i < a.length; i++) a[i] = (s = (s * 16807) % 2147483647) / 2147483647; return a; };
// the bands: upright sheets of thrown snow, each a long low picture that is worked out where it stands, always turned to the eye
function sheets() { const n = LOW ? 12 : MED ? 26 : 44, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1, 1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('sd', new THREE.InstancedBufferAttribute(rnd(n, 4), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ lgt: precipU.light }, UN), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 sd; uniform vec3 cam, lgt; ${HGLSL} ${NOISE} ${WINDY} ${LAMP} varying vec2 vQ; varying vec4 vS; varying vec3 vL; varying float vD;
    void main(){ float win=84.; float sp=1.5+1.1*sd.w; vec2 w=sd.xy*win+WD*nBlow*sp*2.1; w=mod(w-cam.xz,win)-win*.5+cam.xz; float big=step(.72,sd.z), gu=gust(w); vec2 e=w-cam.xz; float d=length(e); vec2 r=normalize(vec2(-e.y,e.x)+1e-4), a=normalize(mix(r,WD*sign(dot(WD,r)+1e-4),.45)); float L=mix(7.,17.,sd.w)*mix(1.,1.5,big), H0=mix(.5+.75*sd.w,2.2+2.2*sd.w,big)*(.5+.7*gu); vec2 p=w+a*position.x*L; float y=H(p).r-.12+(position.y+.5)*H0; vec3 q=vec3(p.x,y,p.y);
      vS=vec4(sd.xyz*37.,L/H0); vQ=position.xy+.5; vD=d; float al=smoothstep(3.,11.,d)*(1.-smoothstep(28.,41.,d))*mix(gu*.80+.05,.20+.20*gu,big); vS.w=al; vL=lgt*mix(1.12,.92,big)+lampAt(vec3(w.x,y+.6,w.y))*.16; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
    fragmentShader: `varying vec2 vQ; varying vec4 vS; varying vec3 vL; varying float vD; uniform float nBlow; ${NOISE} void main(){ if(vS.w<.004) discard; vec2 q=vec2(vQ.x*9.,vQ.y*2.2)+vS.xy; float t=nBlow; float n=gn(q*vec2(.5,1.)+vec2(-t*.9,t*.10))*.5+gn(q*vec2(1.3,2.3)+vec2(-t*1.9,-t*.2))*.32+gn(q*vec2(3.1,5.2)+vec2(-t*3.6,0.))*.18; float e=smoothstep(0.,.22,vQ.x)*smoothstep(1.,.78,vQ.x), top=smoothstep(1.,.12,vQ.y+(n-.5)*.9), bot=smoothstep(0.,.10,vQ.y); float a=smoothstep(.34,.80,n)*e*top*bot*vS.w*.62; if(a<.003) discard; gl_FragColor=vec4(vL,a); }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.farKeep = 1; m.name = 'spindrift'; m.raycast = () => {}; return m; }
// the grains: quick, close to the floor, drawn out along the way they go
function grains() { const n = LOW ? 700 : MED ? 2200 : 4200, g = new THREE.BufferGeometry(), s = rnd(n, 3), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { p.set(s.subarray(i * 3, i * 3 + 3), (i * 2 + k) * 3); e[i * 2 + k] = k; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ lgt: precipU.light }, UN), transparent: true, depthWrite: false, fog: false, vertexShader: `attribute float end; uniform vec3 cam, lgt; ${HGLSL} ${NOISE} ${WINDY} ${LAMP} varying float vA; varying vec3 vL;
    void main(){ vec3 s=position; float win=26., sp=3.2+3.6*s.y; vec2 w=s.xz*win+WD*nBlow*sp+vec2(sin(nBlow*2.1+s.y*50.),cos(nBlow*1.7+s.x*50.))*.18; w=mod(w-cam.xz,win)-win*.5+cam.xz; float gu=gust(w), d=length(w-cam.xz); float h=.02+pow(fract(s.x*91.7+s.z*13.1),3.2)*(.35+.75*gu)+.03*sin(nBlow*5.+s.x*70.); w-=WD*end*(.03+.02*sp)*(.35+gu); vec4 mv=viewMatrix*vec4(w.x,H(w).r+h,w.y,1.); vA=(gu*.30+.015)*(.25+.75*fract(s.x*57.3))*(1.-end*.9)*smoothstep(.5,1.6,-mv.z)*(1.-smoothstep(8.,12.8,d)); vL=lgt*1.45+lampAt(vec3(w.x,-59.3,w.y))*.22; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying float vA; varying vec3 vL; void main(){ if(vA<.01) discard; gl_FragColor=vec4(vL,vA); }' })); m.frustumCulled = false; m.renderOrder = 5; m.farKeep = 1; m.name = 'blown grains'; m.raycast = () => {}; return m; }
part({ name: 'north-spindrift', stand: 1, at: [N.x, N.z], r: N.r + 20, near: () => NP.made && P.z < -150 && P.z > -700 && Math.abs(P.x) < 110,
  build(g) { const q = SD.g = new THREE.Group(); q.add(sheets()); q.add(grains()); g.add(q); }, frame() { if (SD.g) SD.g.visible = inNorth(P); }, sleep() { SD.g = null; } });
export { SD };
