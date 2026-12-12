import * as THREE from 'three';
import { scene, mesh, sph } from './gfx.js';

const skyU = { top: { value: new THREE.Color(0x565c60) }, hor: { value: new THREE.Color(0x8b9396) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(0xfff0d0) }, t: { value: 0 }, cloud: { value: 0.8 }, night: { value: 0 } };
const sky = mesh(sph(480, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 top,hor,sunDir,sunCol; uniform float t,cloud,night;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
  void main(){ float y=max(d.y,0.); vec3 c=mix(hor,top,pow(y,.55)); float sd=max(dot(d,sunDir),0.); c+=sunCol*(pow(sd,180.)*1.6+pow(sd,7.)*.28)*(1.-cloud*.8);
    vec2 uv=d.xz/(y+.22)*1.1+vec2(t*.006,t*.002); float cl=smoothstep(1.05-cloud*.85,1.15,fb(uv)+fb(uv*2.7+t*.01)*.5); vec3 cc=mix(hor*1.12,top*.62,fb(uv*1.9+3.)); c=mix(c,cc+sunCol*pow(sd,4.)*.18,cl*smoothstep(0.,.18,y));
    float st=step(.9988,h(floor(d.xz/(y+.3)*220.)))*night*(1.-cl)*smoothstep(.05,.4,y); gl_FragColor=vec4(c+st,1.); }` }), 0, 0, 0, scene, false); sky.castShadow = sky.receiveShadow = false; sky.frustumCulled = false;

export { skyU, sky };
