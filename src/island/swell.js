// The sea's surface: low swells that run across it, small waves that stand up where the ground comes near and run in to the shore, and the water's edge itself, which thins out to clear over the
// stones, comes and goes, and leaves a little froth. The same swells are worked out here for whatever floats, so that a boat rides what is seen.
import * as THREE from 'three';
import { U } from '../world/uniforms.js';
import { SEA_Y, EDGE, ISLE, groundH, depth } from '../world/land.js';

// which way each runs (x, z), how long it is from crest to crest, how high: metres. How fast is what water that deep does
const RUN = [[0.85, 0.53, 23, 0.056], [0.62, 0.78, 14.5, 0.041], [0.97, -0.24, 9.2, 0.029], [0.3, 0.95, 6.1, 0.017], [0.75, -0.66, 3.9, 0.01]].map(([x, z, l, a]) => { const m = Math.hypot(x, z), k = 6.2832 / l; return [x / m * k, z / m * k, Math.sqrt(9.8 * k), a, l]; });
const f = v => { const s = v.toFixed(5); return s; };
// how high the water stands over its level at a place in the open, and how it leans there: [height, along x, along z]. calm: 0 to 1, less of it
const _s = [0, 0, 0];
function swellAt(x, z, calm) { const t = U.time.value, d = Math.min(1, Math.max(0, depth(x, z) / 1.6)), e = (0.45 + 1.15 * U.wind.value) * (1 - 0.85 * (calm || 0)) * d * d * (3 - 2 * d) * (0.72 + 0.28 * Math.sin(x * 0.031 - z * 0.022 + t * 0.11)); _s[0] = _s[1] = _s[2] = 0;
  RUN.forEach(([kx, kz, w, a], i) => { const p = kx * x + kz * z - w * t + 1.3 * Math.sin(x * 0.019 + z * 0.027 + i), c = Math.cos(p) * a * e; _s[0] += Math.sin(p) * a * e; _s[1] += c * kx; _s[2] += c * kz; }); return _s; }

// how deep the water is near the two shores, as a picture each: 0 a metre above the sea, 1 three metres under it
const deep = () => { const t = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; };
const BED = { bedA: { value: deep() }, bedB: { value: deep() } }, MA = [0, 0, 860], MB = [ISLE.x, ISLE.z, 680];
async function bake([cx, cz, W], N, far, rest) { const d = new Uint8Array(N * N); for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const x = cx + ((i + 0.5) / N - 0.5) * W, z = cz + ((j + 0.5) / N - 0.5) * W, q = far(x, z); d[j * N + i] = q === null ? Math.max(0, Math.min(255, (SEA_Y - groundH(x, z) + 1) * 63.75)) : q; } if (j % 4 === 3) await rest(4); }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.unpackAlignment = 1; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
let asked = false;
async function beds(rest, low) { if (asked) return; asked = true; const N = low ? 384 : 512;
  BED.bedA.value = await bake(MA, N, (x, z) => { const a = Math.max(Math.abs(x), Math.abs(z)); return a < EDGE ? 0 : Math.hypot(Math.max(0, Math.abs(x) - EDGE), Math.max(0, Math.abs(z) - EDGE)) > 62 ? 255 : null; }, rest);
  BED.bedB.value = await bake(MB, N, (x, z) => { const r = Math.hypot(x - ISLE.x, z - ISLE.z); return r < ISLE.r - 90 ? 0 : r > ISLE.r + 78 ? 255 : null; }, rest); }

// shared by both halves of the program. sw: the open swells (height, slopes); sh: what the shore makes of them (height, how near a crest is to breaking)
const GLSL = `uniform sampler2D bedA,bedB; uniform vec3 clr[3];
  float bed(vec2 p){ vec2 a=(p-vec2(${f(MA[0])},${f(MA[1])}))/${f(MA[2])}+.5, b=(p-vec2(${f(MB[0])},${f(MB[1])}))/${f(MB[2])}+.5; float d=1.; if(a.x>0.&&a.x<1.&&a.y>0.&&a.y<1.) d=texture2D(bedA,a).r; if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.) d=min(d,texture2D(bedB,b).r); return d*4.-1.; }
  float clearK(vec2 p){ float c=0.; for(int i=0;i<3;i++) c=max(c,1.-smoothstep(clr[i].z-15.,clr[i].z,length(p-clr[i].xy))); return c; }
  vec3 openSea(vec2 p,float b,float cl,float t,float wd,float far){ float e=(.45+1.15*wd)*(1.-.85*cl)*smoothstep(0.,1.6,b)*(.72+.28*sin(p.x*.031-p.y*.022+t*.11)); vec3 o=vec3(0.); float ph;
    ${RUN.map(([kx, kz, w, a, l], i) => `ph=${f(kx)}*p.x+${f(kz)}*p.y-${f(w)}*t+1.3*sin(p.x*.019+p.y*.027+${f(i)}); { float a=${f(a)}*e*(1.-smoothstep(${f(l * 7)},${f(l * 16)},far)); o+=vec3(sin(ph),cos(ph)*${f(kx)},cos(ph)*${f(kz)})*a; }`).join('\n    ')} return o; }
  vec2 shoreSea(vec2 p,float b,float t,float wd){ float al=.5+.5*sin(p.x*.13+p.y*.09+2.*sin(p.x*.021-p.y*.034)+t*.17), ph=b*8.5+t*1.05+2.4*sin(p.x*.043+1.7*sin(p.y*.031))+1.9*sin(p.y*.052), c=pow(.5+.5*sin(ph),3.), k=smoothstep(1.5,.55,b)*smoothstep(-.12,.2,b);
    float run=.042*sin(t*.62+2.2*sin(p.x*.047)+1.8*sin(p.y*.039))*smoothstep(1.,0.,b)*smoothstep(-.6,-.1,b); return vec2(c*k*(.03+.05*wd)*(.35+.65*al)+run,c*k*al); }`;
const VERT = `{ float b=bed(vWp.xz), fr=length(cameraPosition.xz-vWp.xz); float up=openSea(vWp.xz,b,clearK(vWp.xz),gt,windAmt,fr).x+shoreSea(vWp.xz,b,gt,windAmt).x*(1.-smoothstep(60.,140.,fr)); transformed.y+=up; vWp.y+=up; }`;
// a round sheet that goes with the walker: close cut near him, where the swells have to be shaped, and wider and wider out to the haze
function sheet(low) { const S = low ? 72 : 128, r = [0]; for (let i = 0, s = low ? 0.5 : 0.28; r[r.length - 1] < 190; i++, s *= low ? 1.08 : 1.05) r.push(r[r.length - 1] + s); r.push(260, 400, 800, 2600); const pos = [], nor = [], ix = []; r.forEach((R, j) => { for (let i = 0; i <= S; i++) { const a = i / S * 6.283185307; pos.push(Math.cos(a) * R, 0, Math.sin(a) * R); nor.push(0, 1, 0); if (j && i < S) { const o = j * (S + 1) + i, p = o - S - 1; if (j > 1) ix.push(p, p + 1, o); ix.push(p + 1, o + 1, o); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g; }
export { swellAt, beds, BED, GLSL, VERT, sheet };
