// The Numb: a dark wood under snow, behind the ice of the Pale (docs/north/FOREST.md holds the owner's words). This file is its seam: when it is made and let go, its light, its fog, its grain, where one may walk,
// the prints one leaves. The wood is wood.js, how it lies plan.js; what is heard there air.js; the cold in the ears numbness.js; who is there woman.js and wolves.js; the loom loom.js.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { G, P } from '../game/state.js';
import { scene, camera, renderer, hemi, sun } from '../world/gfx.js';
import { wx, wt } from '../game/weather.js';
import { sky } from '../world/sky.js';
import { precipU } from '../world/precip.js';
import { pu } from '../game/postfx.js';
import { FOOT } from '../world/ground.js';
import { part, rest, setFree } from '../island/index.js';
import { airTo, airBelow, NP } from '../north/place.js';
import { clamp, lerp, sstep } from '../core/util.js';
import { NUMB, MOUTH, LOOM, TREES, LOGS, HOLLOW, WAY, wayD, numbH } from './plan.js';
import * as wood from './wood.js'; import { mist } from './mist.js';

// wind: 0 still, 1 the hardest gust. hooks: what else lives here says { make(g, rest), arrive(), leave(), frame(dt, t) }
const NB = { in: false, made: false, t: 0, wind: 0.05, gust: null, next: 14, hooks: [], env: null, near: 0, group: null, k: 0, visits: 0, fog: 1 }, V3 = THREE.Vector3;
const inNumb = p => p.z < NUMB.z0;
const at = (x, z) => [NUMB.x + x, NUMB.z + z];

// ---------- where one may stand: round the trunks, over nothing that has come down (but under the one that is propped), and not up the banks
const GRID = new Map(), CELL = 4, key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL); for (const t of TREES) if (!t.loom) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(t.x + i * CELL, t.z + j * CELL); if (!GRID.has(k)) GRID.set(k, []); if (!GRID.get(k).includes(t)) GRID.get(k).push(t); }
const BLOCK = [];   // more round things to go round, from the other files: { x, z, r }, from the middle
function free(p) { if (!inNumb(p)) return false; let x = p.x - NUMB.x, z = p.z - NUMB.z; const out = (cx, cz, m) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < m && d > 1e-4) { x = cx + dx / d * m; z = cz + dz / d * m; } };
  for (const t of GRID.get(key(x, z)) || []) out(t.x, t.z, t.r * (t.big ? 1.25 : 1.1) + 0.3); for (const b of BLOCK) out(b.x, b.z, b.r + 0.3);
  for (const l of LOGS) { const bx = l.b[0] - l.a[0], bz = l.b[1] - l.a[1], q = bx * bx + bz * bz, u = clamp(((x - l.a[0]) * bx + (z - l.a[1]) * bz) / q, 0, 1); if (l.bridge && u > 0.45) continue; out(l.a[0] + bx * u, l.a[1] + bz * u, l.r + 0.22); }
  const r = Math.hypot(x, z), lim = NUMB.r - 4; if (r > lim) { x *= lim / r; z *= lim / r; } p.x = NUMB.x + x; p.z = NUMB.z + z; return true; }
setFree(free);
// is there anything between two places, at the height of the eyes: trunks only
function hidden(ax, az, bx, bz, slack = 0) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; for (const t of TREES) { const px = t.x - ax, pz = t.z - az, u = px * ux + pz * uz; if (u < 0.3 || u > l - 0.05) continue; if (Math.abs(px * uz - pz * ux) < t.r * 0.95 + slack) return t; } return null; }

// ---------- the wind: it is not there most of the time. A gust comes from the north-west, takes some seconds to arrive, leans, breaks off; sometimes another on its heels
function blow(dt) { const g = NB.gust; if (!g) { NB.next -= dt; if (NB.next < 0) NB.gust = { t: 0, up: 1.6 + 2.5 * Math.random(), hold: 1 + 5 * Math.random(), down: 2.5 + 4 * Math.random(), k: Math.random() < 0.25 ? 0.75 + 0.25 * Math.random() : 0.3 + 0.4 * Math.random(), ph: Math.random() * 9 }; } else { g.t += dt; const u = g.t; let e = u < g.up ? sstep(0, g.up, u) : u < g.up + g.hold ? 1 : 1 - sstep(0, g.down, u - g.up - g.hold); e *= 0.78 + 0.22 * Math.sin(u * 1.9 + g.ph) * Math.sin(u * 0.83 + g.ph * 2); if (u > g.up + g.hold + g.down) { NB.gust = null; NB.next = Math.random() < 0.3 ? 2 + 4 * Math.random() : 16 + 38 * Math.random(); e = 0; } NB.want = e * g.k; }
  NB.wind += ((g ? NB.want : 0) + 0.035 - NB.wind) * Math.min(1, dt * 2.2); }

// ---------- coming and going
const KEPT = { wt: null, env: null, bloom: 0, grain: 0, ao: 0, expo: 0 };
function envOf() { const sc = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 16, 10), p = geo.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, a = sstep(-0.25, 0.7, y); col.set([lerp(0.018, 0.105, a), lerp(0.026, 0.142, a), lerp(0.027, 0.146, a)], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(renderer), was = renderer.getRenderTarget(), rt = pm.fromScene(sc, 0, 0.1, 50); renderer.setRenderTarget(was); pm.dispose(); geo.dispose(); return rt.texture; }
function arrive() { if (NB.in) return; NB.in = true; NB.visits++; G.numb = 1; G.north = true; KEPT.wt = G.wtHome = G.wtHome || Object.assign({}, wt); KEPT.bloom = pu.bloomAmt.value; KEPT.ao = pu.aoAmt.value; if (!NB.env) NB.env = envOf(); KEPT.env = scene.environment; scene.environment = NB.env; if (NB.group) airTo(NB.group, 0.42); for (const h of NB.hooks) if (h.arrive && !h.dead) h.arrive(); }
function leave() { if (!NB.in) return; NB.in = false; G.numb = 0; pu.numb.value = 0; pu.bloomAmt.value = KEPT.bloom; if (scene.environment === NB.env) scene.environment = KEPT.env; if (KEPT.wt) Object.assign(wt, KEPT.wt); if (NB.group) NB.group.visible = false; if (!NP.in) { G.wtHome = null; G.north = false; G.onIsle = false; G.isleQuiet = 1; sky.visible = true; scene.environmentIntensity = 1; hemi.color.set(0xcfd8e0); hemi.groundColor.set(0x30302c); G.wxT = 20; } for (const h of NB.hooks) if (h.leave) h.leave(); }

// ---------- its light: none that has a place. A paler north-west, high, that gets down between the trees; everything else the snow's own grey
const _d = new V3(), _c = new THREE.Color();
const FOG = [0.066, 0.098, 0.102];
function air(dt) { if (!G.started) return; const here = inNumb(P); if (here && !NB.in) arrive(); else if (!here && NB.in) leave(); if (NB.group) NB.group.visible = here; const vol = mist(wood.NU, here && NB.made); if (!here) return; NB.t += dt; const t = NB.t; blow(dt);
  Object.assign(wt, { cold: 1, rain: 0.16 + 0.3 * NB.wind, wind: 0.05 + 0.75 * NB.wind, fog: 0.6, cloud: 1 }); Object.assign(wx, { cold: 1, cloud: 1, wind: wt.wind, rain: lerp(wx.rain, wt.rain, Math.min(1, dt)) }); G.wxT = 300; G.onIsle = true; G.isleQuiet = 0; G.flash = 0; G.north = true; sky.visible = false; scene.environmentIntensity = 0.8;
  hemi.color.setRGB(0.30, 0.42, 0.43); hemi.groundColor.setRGB(0.055, 0.075, 0.078); hemi.intensity = 1.15; _d.set(-0.42, 0.86, -0.46).normalize(); sun.position.copy(camera.position).addScaledVector(_d, 120); sun.target.position.copy(camera.position); sun.intensity = 1.15; sun.color.setRGB(0.46, 0.66, 0.67);
  const b = NB.fog * (0.94 + 0.10 * Math.sin(t * 0.021) + 0.12 * NB.wind); scene.fog.far = 0.021; scene.fog.near = (vol ? 0.0034 : 0.0066) * b; _c.setRGB(...FOG); scene.fog.color.copy(_c); if (DOME) { DOME.position.copy(camera.position); DOME.material.uniforms.f.value.copy(_c); } precipU.light.value.setRGB(0.20, 0.27, 0.275);
  pu.numb.value = 1; pu.bloomAmt.value = 0; prints(); wood.frame(dt, t, P.x, P.z, NB.wind); airBelow(dt); for (const h of NB.hooks) if (h.frame && !h.dead) h.frame(dt, t); }
{ const was = G.airHook; G.airHook = (dt, w) => { if (was) was(dt, w); air(dt); }; }

// ---------- what is behind the trees: the same mist, a little lighter overhead
let DOME = null; function dome(g) { DOME = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { f: { value: new THREE.Color() } }, vertexShader: 'varying vec3 q; void main(){ q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 q; uniform vec3 f; void main(){ float y=normalize(q).y; gl_FragColor=vec4(f*(1.+.55*smoothstep(.05,.8,y)),1.); }' })); DOME.frustumCulled = false; DOME.renderOrder = -10; DOME.farKeep = 1; g.add(DOME); }

// ---------- prints: the last of them, pressed into the shape of the snow itself by the ground's own shader (wood.js reads them)
{ const no = FOOT.no; FOOT.no = (x, z) => inNumb({ x, z }) ? 1 : no ? no(x, z) : 0; }
const PR = { x: 0, z: 0, i: 0, side: 1 }; function prints() { const d = Math.hypot(P.x - PR.x, P.z - PR.z); if (d < (P.speed > 4 ? 1.35 : 0.72)) return; const yaw = d > 6 ? P.yaw : Math.atan2(PR.x - P.x, PR.z - P.z); PR.x = P.x; PR.z = P.z; PR.side = -PR.side; const v = wood.NU.nFt.value[PR.i]; v.set(P.x + Math.cos(yaw) * 0.10 * PR.side, P.z - Math.sin(yaw) * 0.10 * PR.side, yaw + PR.side * -0.08, 1); PR.i = (PR.i + 1) % wood.NFT; }

part({ name: 'numb', at: [NUMB.x, NUMB.z], r: NUMB.r + 20, near: () => NB.near && NB.near(),
  async build(g) { NB.made = false; NB.group = g; g.visible = false; dome(g); await wood.make(g, rest); for (const h of NB.hooks) if (h.make) { try { await h.make(g, rest); } catch (e) { h.dead = 1; console.error('numb: a part could not be made', e); } await rest(); } if (NB.in) airTo(g, 0.42); NB.made = true; },
  frame() { if (NB.group) NB.group.visible = NB.in; }, sleep() { if (NB.in && !inNumb(P)) leave(); } });
void WAY; void HOLLOW; void wayD; void numbH; void LOOM; void MOUTH; void Q;
export { NB, inNumb, at, hidden, BLOCK, NUMB, MOUTH, LOOM, TREES, LOGS, numbH, wayD, wood };
