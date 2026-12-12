import * as THREE from 'three';
import { renderer, camera } from '../world/gfx.js';

const rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType }), pscene = new THREE.Scene(), pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pu = { tD: { value: rt.texture }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, shimmer: { value: 0 }, wet: { value: 0 }, flash: { value: 0 }, expo: { value: 0.8 } };
pscene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: pu, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D tD; uniform vec2 res; uniform float time,shimmer,wet,flash,expo;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 S(vec2 u){ return pow(clamp(texture2D(tD,u).rgb*expo,0.,2.5),vec3(.4545)); } // the scene is lit in linear light; the grade below works in display values
  void main(){ vec2 uv=v; uv+=shimmer*.0035*vec2(sin(uv.y*21.+time*.9)+.4*sin(uv.y*57.-time*1.4),cos(uv.x*17.-time*.8)); vec2 c=uv-.5; float r2=dot(c,c); float ab=.0012+shimmer*.007+r2*.004;
    vec3 col=vec3(S(uv+c*ab).r,S(uv).g,S(uv-c*ab).b); vec3 bl=vec3(0.); for(int i=0;i<10;i++){ float a=float(i)*.628; vec2 o=vec2(cos(a),sin(a))*(.006+.012*mod(float(i),2.))*vec2(res.y/res.x,1.); bl+=max(S(uv+o)-.62,0.); } col+=bl*.22;
    float l=dot(col,vec3(.3,.59,.11)); col+=shimmer*.16*(.5+.5*cos(6.283*(uv.x*1.3+uv.y*.8+l*2.+time*.04+vec3(0.,.33,.67))))*smoothstep(.15,.8,l);
    col=mix(vec3(l),col,.8)*vec3(.96,1.,.985)*1.12; col=col*(1.14-.12*col); col=mix(col,col*col*(3.-2.*col),.5); col*=1.-r2*.8; col+=(h(uv*res+fract(time)*91.)-.5)*.05; col+=flash*.25; gl_FragColor=vec4(col,1.); }` })));
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); const pr = renderer.getPixelRatio(); rt.setSize(Math.floor(w * pr), Math.floor(h * pr)); pu.res.value.set(w * pr, h * pr); camera.aspect = w / h; camera.updateProjectionMatrix(); } addEventListener('resize', resize); resize();

export { rt, pscene, pcam, pu, resize };
