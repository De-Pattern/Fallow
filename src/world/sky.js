// The sky is six scanned overcast, misty, broken, dusk and night skies (CC0 HDRIs) blended by the hour and the weather.
// It is both what you see and what lights the world: the blend is filtered into an environment map every couple of seconds.
import { OPTICS } from './optics.js';
import * as THREE from 'three';
import { HDR } from './assets.js';
import { scene, renderer } from './gfx.js';
import { sstep, clamp } from '../core/util.js';

const IDS = ['kloofendal_overcast_puresky', 'overcast_soil_puresky', 'kloofendal_misty_morning_puresky', 'kloofendal_48d_partly_cloudy_puresky', 'qwantani_dusk_2_puresky', 'qwantani_night_puresky'];
const LUM = [1.0, 0.62, 1.05, 1.2, 0.3, 0.035]; // how bright each sky is to be, as mean luminance overhead
const black = new THREE.DataTexture(new Float32Array([0.2, 0.22, 0.24, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); black.needsUpdate = true;
// measure each sky from its pixels: mean overhead luminance (the sun's spike clamped) and the colour just above the horizon
const stats = IDS.map((id, k) => { const t = HDR[id]; if (!t) return { scale: LUM[k] / 0.22, hor: new THREE.Color(0.2, 0.22, 0.24) }; const d = t.image.data, w = t.image.width, h = t.image.height, half = d instanceof Uint16Array, f = v => half ? THREE.DataUtils.fromHalfFloat(v) : v;
  let s = 0, n = 0; const hc = [0, 0, 0]; let hn = 0; for (let y = 0; y < h / 2; y += 3) for (let x = 0; x < w; x += 5) { const i = (y * w + x) * 4, r = Math.min(f(d[i]), 30), g = Math.min(f(d[i + 1]), 30), b = Math.min(f(d[i + 2]), 30), wgt = Math.sin(Math.PI * y / h); s += (0.2126 * r + 0.7152 * g + 0.0722 * b) * wgt; n += wgt; if (y > h * 0.44) { hc[0] += r; hc[1] += g; hc[2] += b; hn++; } }
  const mean = s / n, scale = LUM[k] / mean; return { scale, hor: new THREE.Color(hc[0] / hn * scale, hc[1] / hn * scale, hc[2] / hn * scale) }; });
const mkU = env => ({ t0: { value: HDR[IDS[0]] || black }, t1: { value: HDR[IDS[1]] || black }, t2: { value: HDR[IDS[2]] || black }, t3: { value: HDR[IDS[3]] || black }, t4: { value: HDR[IDS[4]] || black }, t5: { value: HDR[IDS[5]] || black },
  w: { value: [1, 0, 0, 0, 0, 0] }, rot: { value: 0 }, time: { value: 0 }, churn: { value: 0.5 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 0.95, 0.85) }, sunVis: { value: 0 }, night: { value: 0 }, fogC: { value: new THREE.Color(0.4, 0.42, 0.44) }, fogAmt: { value: 0.5 }, flash: { value: 0 }, env: { value: env } });
const VERT = 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p; }';
const FRAG = `varying vec3 d; uniform sampler2D t0,t1,t2,t3,t4,t5; uniform float w[6]; uniform float rot,time,churn,sunVis,night,fogAmt,flash,env; uniform vec3 sunDir,sunCol,fogC;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+3.1;a*=.5;}return s;}
  vec3 S(sampler2D t, vec2 uv){ return min(texture2D(t,uv).rgb, vec3(24.)); }
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec2 uv=vec2(atan(v.z,v.x)/6.2831853+.5+rot, acos(clamp(max(v.y,-.02),-1.,1.))/3.14159265);
    vec3 c=S(t0,uv)*w[0]+S(t1,uv)*w[1]+S(t2,uv)*w[2]+S(t3,uv)*w[3]+S(t4,uv)*w[4]+S(t5,uv)*w[5];
    vec2 cu=v.xz/(y+.22)*1.3+vec2(time*.011,time*.004); float cl=fb(cu)+.5*fb(cu*2.6-time*.008); c*=mix(1.,.62+.62*cl,churn*smoothstep(-.02,.25,v.y));
    float sd=max(dot(v,sunDir),0.); c+=sunCol*(pow(sd,420.)*30.+pow(sd,24.)*1.2+pow(sd,5.)*.22)*sunVis*(1.-env);
    float st=step(.9986,h(floor(v.xz/(y+.3)*240.)))*night*smoothstep(.04,.4,v.y)*(1.-env)*(.3+.7*h(floor(v.xz*90.))); c+=st*.6;
    c=mix(c,fogC,(1.-env)*clamp(fogAmt*pow(1.-y,5.)+step(v.y,0.),0.,1.)); c=mix(c,fogC*.6,env*step(v.y,-.03)*.8);
    ${OPTICS ? '{ float up=smoothstep(.02,.42,v.y)*(1.-env)*(1.-night); c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+.75*up),0.)*(1.+.25*up); }' : ''}   // (the film the picture ends on is darker at the top than the old one: the open sky is given that back)
    gl_FragColor=vec4(c*(1.+flash*4.),1.); }`;
const skyU = mkU(0), envU = mkU(1);
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: VERT, fragmentShader: FRAG })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: envU, vertexShader: VERT, fragmentShader: FRAG })));
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null, envT = 0; const lastW = [9, 9, 9, 9, 9, 9];
const skyInfo = { fog: new THREE.Color(0.4, 0.42, 0.44), w: [1, 0, 0, 0, 0, 0], updates: 0, night: 0 };

// st: { day, dusk, night, cloud, fog, rain, flash, wind, sunDir (Vector3), el }
function updateSky(dt, st, eye) {
  const wN = st.night, wD = st.dusk * (1 - wN) * 0.9, dayW = Math.max(0, 1 - wN - wD), partly = dayW * sstep(0.62, 0.3, st.cloud) * 0.6, rest = dayW - partly, misty = rest * sstep(0.62, 0.95, st.fog), rest2 = rest - misty, heavy = rest2 * sstep(0.7, 0.95, st.cloud), over = rest2 - heavy;
  skyInfo.night = wN; const raw = [over, heavy, misty, partly, wD, wN], dim = 1 - 0.22 * st.rain * dayW, w = skyInfo.w; let moved = 0; skyInfo.fog.setRGB(0, 0, 0);
  for (let i = 0; i < 6; i++) { w[i] = raw[i] * stats[i].scale * dim; skyU.w.value[i] = envU.w.value[i] = w[i]; moved = Math.max(moved, Math.abs(raw[i] - lastW[i])); skyInfo.fog.r += stats[i].hor.r * raw[i] * dim; skyInfo.fog.g += stats[i].hor.g * raw[i] * dim; skyInfo.fog.b += stats[i].hor.b * raw[i] * dim; }
  { const f = skyInfo.fog, l = 0.2126 * f.r + 0.7152 * f.g + 0.0722 * f.b; f.r += (l - f.r) * 0.25; f.g += (l - f.g) * 0.25; f.b += (l - f.b) * 0.25; f.multiplyScalar(0.92); }
  const rot = (skyU.rot.value + dt * 0.0006 * (0.4 + st.wind * 2)) % 1; skyU.rot.value = envU.rot.value = rot; skyU.time.value += dt * (0.5 + st.wind * 3); envU.time.value = skyU.time.value;
  const churn = clamp(0.35 + st.cloud * 0.5 - wN * 0.3, 0, 0.9); skyU.churn.value = envU.churn.value = churn; skyU.sunDir.value.copy(st.sunDir); skyU.sunVis.value = (st.el > 0 ? sstep(0.8, 0.3, st.cloud) : sstep(0.9, 0.4, st.cloud) * 0.04) * (1 - 0.85 * st.fog); skyU.night.value = wN * (1 - st.cloud * 0.8);
  skyU.fogC.value.copy(skyInfo.fog); envU.fogC.value.copy(skyInfo.fog); skyU.fogAmt.value = clamp(0.35 + st.fog * 0.6 + st.rain * 0.2, 0, 1); skyU.flash.value = st.flash; sky.position.copy(eye);
  envT -= dt; if (envT < 0 && (moved > 0.025 || !envRT)) { envT = 1.5; for (let i = 0; i < 6; i++) lastW[i] = raw[i]; const old = envRT, tgt = renderer.getRenderTarget(); envRT = pmrem.fromScene(envScene, 0, 0.1, 50); renderer.setRenderTarget(tgt); scene.environment = envRT.texture; if (old) old.dispose(); skyInfo.updates++; }
}

export { skyU, sky, updateSky, skyInfo };
