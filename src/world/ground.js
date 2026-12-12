import * as THREE from 'three';
import { clamp, lerp, fbm } from '../core/util.js';
import { SITES, POND_Y, groundH } from './land.js';
import { scene, T, SM, mesh } from './gfx.js';
import { skyU } from './sky.js';

const gU = { wet: { value: 0.5 }, gt: { value: 0 }, snowAmt: { value: 0 } };
const TW = 560, TS = 176; const terrain = (() => { const g = new THREE.PlaneGeometry(TW, TW, TS, TS); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = groundH(x, z); p.setY(i, h); const m = fbm(x * 0.05 + 40, z * 0.05, 3), w = clamp((POND_Y + 1.5 - h) * 0.5, 0, 1), c = lerp(0.62, 1.1, m) * (1 - w * 0.45); const lin = v => Math.pow(v, 2.2); col[i * 3] = lin(c * 0.95); col[i * 3 + 1] = lin(c * (0.98 + 0.08 * m)); col[i * 3 + 2] = lin(c * 0.9); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const mat = SM({ map: T.ground, vertexColors: true, roughness: 0.92 }); mat.onBeforeCompile = sh => { sh.uniforms.wet = gU.wet; sh.uniforms.gt = gU.gt; sh.uniforms.snowAmt = gU.snowAmt; sh.uniforms.skyTop = skyU.top; sh.uniforms.skyHor = skyU.hor;
    sh.vertexShader = 'varying vec3 vWp; varying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz; vUp=normal.y;');
    sh.fragmentShader = `varying vec3 vWp; varying float vUp; uniform float wet,gt,snowAmt; uniform vec3 skyTop,skyHor; float pud=0.;
      float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);} float gf(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gn(p);p=p*2.03+7.1;a*=.5;}return s;}
      ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float big=gf(vWp.xz*.035), mid=gf(vWp.xz*.31+11.), fine=gn(vWp.xz*9.); diffuseColor.rgb*=(.6+.6*mid)*(.82+.36*fine); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,1.12,.7),smoothstep(.46,.68,big)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.17,.13),smoothstep(.6,.72,gf(vWp.xz*.12+40.))*.7);
        pud=smoothstep(.57-.17*wet,.63-.17*wet,gf(vWp.xz*.23+3.)+.12*gn(vWp.xz*1.7))*smoothstep(.05,.3,wet)*(1.-snowAmt)*smoothstep(.985,.9985,vUp); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.32,pud*.9); diffuseColor.rgb*=1.-wet*.22; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.88,.9),snowAmt*smoothstep(.2,.5,mid+big*.3)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor*(1.-wet*.35),.05,pud);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V=normalize(cameraPosition-vWp); vec2 rp=vWp.xz*2.6; vec2 cell=floor(rp); float ph=gh(cell+floor(gt*2.+gh(cell)*4.)); float rd=length(fract(rp)-.5-(vec2(gh(cell+ph),gh(cell-ph))-.5)*.5); float rip=sin(rd*46.-fract(gt*2.+gh(cell)*4.)*22.)*smoothstep(.4,.0,rd)*(1.-fract(gt*2.+gh(cell)*4.))*.09*wet; vec3 N=normalize(vec3(rip,1.,rip*.6)); vec3 R=reflect(-V,N); float fr=.04+.96*pow(1.-max(dot(V,N),0.),4.); totalEmissiveRadiance+=mix(skyHor*.8,skyTop*.9,clamp(R.y*1.4,0.,1.))*fr*pud*.75; }`); };
  const m = mesh(g, mat, 0, 0, 0, scene, false); return m; })();
const water = mesh(new THREE.CircleGeometry(SITES.pond[2] * 1.25, 40).rotateX(-Math.PI / 2), SM({ color: 0x232a2b, roughness: 0.06, metalness: 0.6, transparent: true, opacity: 0.86 }), SITES.pond[0], POND_Y, SITES.pond[1], scene, false);

export { gU, TW, terrain, water };
