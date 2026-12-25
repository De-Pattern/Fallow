// What is made only when the place itself stands. Whoever walks into the water at the north shore waits in the dark until the ground, the walls and everything that is played are there (place.js:
// way), and for nothing else: so whatever is only looked at comes after that, a little at a time, and each thing fades in. In this order: the drifts and the cut snow, and the fine ground that goes
// with the walker; the stones, the country beyond the walls, the blown snow (parts of their own, held back by TAKEN until then); the drifts again, round the stones; the ice as it is close by; the rime.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { SEAM, TAKEN, warmed, rest } from '../island/index.js';
import { NP, SN } from './place.js';
import { sastrugi } from './snow.js';
import { iceMat } from './glacier.js';
import { rime, RIN, WANTED } from './rime.js';

const HELD = ['north-moraine', 'north-beyond', 'north-spindrift'], LT = NP.later = { on: 0, run: 0, busy: 0, made: 0, t: [], ice: 0, rime: 0 }, OLD = [];
for (const n of HELD) TAKEN.add(n);
const stands = n => SEAM.parts.some(p => p.name === n && p.state === 'made'), pause = ms => new Promise(r => setTimeout(r, ms));
// programs made ready on stand-ins, so that the things themselves can change over without the picture stopping
async function ready(list) { const h = new THREE.Group(); for (const [o, m] of list) { const q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, 1) : new THREE.Mesh(o.geometry, m); q.receiveShadow = o.receiveShadow; q.castShadow = o.castShadow; h.add(q); } await warmed(h); for (const q of h.children) if (q.isInstancedMesh) q.dispose(); }
async function finish(g) { const run = LT.run, gone = () => LT.run !== run || !stands('north'); for (const m of OLD.splice(0)) m.dispose(); RIN.value = 0;
  await NP.bank(); if (gone()) return; if (!SN.baked) { await sastrugi(warmed, rest); SN.baked = 1; } if (gone()) return; const q = NP.nearer(); if (q) { await ready([[q, q.material]]); if (gone()) return; g.add(q); NP.near = q; } LT.on = 1; LT.t.push('ground');
  for (const n of HELD) TAKEN.delete(n); while (!HELD.every(stands)) { await pause(300); if (gone()) return; } LT.t.push('parts'); await NP.bank(); if (gone()) return;
  // the ice: the walls, the blocks, the pieces that are played
  if (Q.name !== 'low') { const all = SEAM.parts.filter(p => p.name === 'north' || p.name === 'north-play').map(p => p.group), ice = [], first = new Map(); for (const a of all) a.traverse(c => { if (c.isMesh && c.material.userData && c.material.userData.ice) { ice.push(c); if (!first.has(!!c.isInstancedMesh)) first.set(!!c.isInstancedMesh, c); } }); { const m = iceMat(1); await ready([...first.values()].map(c => [c, m])); if (gone()) return; for (const c of ice) c.material = m; LT.ice = ice.length; } LT.t.push('ice'); }
  // the rime: each material's twin has it first
  const kin = new Map(); for (const [o, k] of WANTED) for (const m of [].concat(o.material)) if (!m.userData.rime && !m.transparent && m.isMeshStandardMaterial && !kin.has(m)) { let r = o; while (r.parent) r = r.parent; if (r.isScene) kin.set(m, [o, k]); }
  const L = [...kin]; for (let i = 0; i < L.length; i += 3) { const s = L.slice(i, i + 3), twins = s.map(([m, [o, k]]) => { const u = m.userData; m.userData = {}; let t; try { t = m.clone(); } finally { m.userData = u; } t.defines = Object.assign({}, m.defines); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; OLD.push(rime(t, k)); return [o, t]; }); await ready(twins); if (gone()) return; for (const [m, [, k]] of s) { rime(m, k); LT.rime++; } await rest(); }
  LT.made = 1; NP.banked = 1; LT.t.push('rime'); }
NP.tick = () => { if (LT.busy || !NP.made || !['north', 'north-play', 'north-tapes', 'north-life'].every(stands)) return; LT.busy = 1; finish(NP.group).catch(e => console.warn('north, later: ' + e)); };
NP.hooks.push({ air(dt) { const up = (u, on, s) => { u.value = on ? Math.min(1, u.value + dt / s) : 0; }; up(SN.U.nIn, LT.on, 5); up(RIN, LT.made, 6); } });
// when the place is made again, the held ones wait again
NP.again = () => { LT.run++; LT.busy = 0; LT.t.length = 0; WANTED.length = 0; LT.on = LT.made = 0; SN.U.nIn.value = 0; RIN.value = 0; for (const n of HELD) TAKEN.add(n); };
