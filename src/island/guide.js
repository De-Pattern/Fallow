// Being led, slightly. On the island, until the five have been found, a few small lights drift ahead of the walker through the grass the way they lie, and the compass has its mark; once they
// have asked for the two halves, the lights go toward the nearest one still wanted, and gather over it, rising and going out, when it is close. Nothing is said, and nobody who is not looking need see it
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { groundH } from '../world/land.js';
import { G, P } from '../game/state.js';
import { part } from './index.js';
import { WAY, CLEARING } from './forest2.js';
import { FIVE as F, wayTo } from './five.js';

const N = Q.name === 'low' ? 12 : 26, L = [], GUIDE = { on: 0, to: null, met: 0, pts: null };
// where to go next: along the way in through the trees, a little ahead of where the walker is on it
function toFive() { const C = CLEARING, d = Math.hypot(P.x - C[0], P.z - C[1]); if (d < 9) { GUIDE.met = 1; return null; } if (GUIDE.met || P.z < 690) return null; if (P.z < 846) return [WAY[0][0], WAY[0][1], 0]; let best = 0, bd = 1e9; WAY.forEach((w, i) => { if (w[1] > C[1] + 4) return; const q = Math.hypot(P.x - w[0], P.z - w[1]); if (q < bd) { bd = q; best = i; } }); if (bd > 40 || d < 22) return [C[0], C[1], 0]; const n = WAY[Math.min(WAY.length - 1, best + 1)]; return n[1] > C[1] ? [C[0], C[1], 0] : [n[0], n[1], 0]; }
function target() { if (G.afloat || G.indoor || G.below || G.north) return null; if (F.st === 'waiting') return toFive(); if (F.st !== 'asked') return null; const w = wayTo(); return w && w.d < 420 ? [w.x, w.z, w.half ? 1 : 0] : null; }
function born(l, T, first) { const dx = T[0] - P.x, dz = T[1] - P.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, over = T[2] && d < 16; l.t = first ? -Math.random() * 6 : -Math.random() * 2.5; l.life = 4 + 4 * Math.random(); l.s = Math.random() * 40; l.over = over;
  if (over) { const a = Math.random() * 6.283, r = 0.1 + 0.4 * Math.random(); l.x = T[0] + Math.cos(a) * r; l.z = T[1] + Math.sin(a) * r; l.vx = l.vz = 0; l.h = 0.1; l.vh = 0.2 + 0.14 * Math.random(); } else { const f = 4 + 9 * Math.random(), s = (Math.random() - 0.5) * 5; l.x = P.x + ux * Math.min(f, d) - uz * s; l.z = P.z + uz * Math.min(f, d) + ux * s; const v = 0.7 + 0.6 * Math.random(); l.vx = ux * v; l.vz = uz * v; l.h = 0.5 + 1.1 * Math.random(); l.vh = 0.03; } l.y = T[2] && over && T[3] !== undefined ? T[3] : groundH(l.x, l.z); }
part({ name: 'guide', at: [0, 980], r: 330, build(g) { for (let i = 0; i < N; i++) L.push({ t: 9, life: 1, x: 0, y: -99, z: 0 }); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3).fill(-999), 3)); geo.setAttribute('k', new THREE.Float32BufferAttribute(new Float32Array(N), 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float k; varying float vk; void main(){ vec4 p=viewMatrix*vec4(position,1.); vk=k*smoothstep(.5,1.6,-p.z)*exp(p.z*.045); gl_PointSize=clamp(projectionMatrix[1][1]*40./-p.z,3.,48.); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float vk; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.||vk<.01) discard; float c=exp(-r*r*34.), h=exp(-r*4.5)*(1.-r)*.34; gl_FragColor=vec4(mix(vec3(.95,.78,.36),vec3(1.,.96,.8),c),(c+h)*vk); }' });
    const o = new THREE.Points(geo, m); o.frustumCulled = false; o.renderOrder = 7; o.name = 'small lights'; g.add(o); GUIDE.pts = o; },
  frame(dt) { const o = GUIDE.pts; if (!o) return; const T = target(), was = GUIDE.on; GUIDE.to = T; GUIDE.on = T ? 1 : 0; const p = o.geometry.attributes.position, k = o.geometry.attributes.k; let any = 0; L.forEach((l, i) => { l.t += dt; if (l.t > l.life) { if (!T) { k.setX(i, 0); return; } born(l, T, !was); } any = 1; if (l.t < 0) { k.setX(i, 0); return; } l.x += l.vx * dt; l.z += l.vz * dt; l.h += l.vh * dt; const u = l.t / l.life, blink = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(l.t * 2.3 + l.s), 2), gy = l.over ? l.y : groundH(l.x, l.z);
      p.setXYZ(i, l.x + 0.22 * Math.sin(l.t * 1.1 + l.s), gy + l.h + 0.12 * Math.sin(l.t * 1.7 + l.s * 2), l.z + 0.22 * Math.cos(l.t * 0.9 + l.s)); k.setX(i, 1.05 * Math.min(1, u * 5) * Math.min(1, (1 - u) * 3.5) * blink); }); o.visible = !!any; if (any) p.needsUpdate = k.needsUpdate = true; } });
// the compass has the same mark, on the island only
const mark = G.compassMark; G.compassMark = () => { const b = mark ? mark() : null; if (b !== null && b !== undefined) return b; const T = F.st === 'waiting' ? GUIDE.to : null; return T ? (Math.atan2(T[0] - P.x, -(T[1] - P.z)) * 180 / Math.PI + 360) % 360 : null; };
export { GUIDE };
