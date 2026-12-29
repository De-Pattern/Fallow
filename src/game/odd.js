// A watch over the country for a shape that has gone wrong: something stretched to many times its size stood over a wood once (26 December 2026) as a pale tower with no top, and was never
// caught at it. A few shapes a frame are measured, round and round. What on the mainland is taller than anything there is meant to be is put out of sight, and what it was is written into the
// kept game, so that it can be read there afterwards. Nothing here changes a thing that is as it should be. The sky, the sea and the two other places are left alone.
import * as THREE from 'three';
import { scene } from '../world/gfx.js';
import { G, P } from './state.js';
import { MORE } from './save.js';

const TOP = 70, ODD = { seen: [], n: 0, rounds: 0 }, box = new THREE.Box3(), v = new THREE.Vector3(), M = new THREE.Matrix4(), b2 = new THREE.Box3(); let list = [], at = 0;
const nameOf = o => { const p = []; for (let q = o; q && q !== scene && p.length < 6; q = q.parent) p.push(q.name || q.type); return p.join('<') + '|' + (o.material && (o.material.name || o.material.type) || '') + '|' + (o.geometry.type || '') + '|' + (o.geometry.attributes.position ? o.geometry.attributes.position.count : 0); };
const shown = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
// how tall it stands, in metres, and where; null if it has no size or is none of this one's business
function tallOf(o) { const g = o.geometry, m = Array.isArray(o.material) ? o.material[0] : o.material; if (!g || !g.attributes.position || !m || m.isShaderMaterial) return null; if (o.isSkinnedMesh && o.skeleton) { box.makeEmpty(); for (const b of o.skeleton.bones) box.expandByPoint(v.setFromMatrixPosition(b.matrixWorld)); }
  else { { const pv = g.attributes.position.version || 0; if (!g.boundingBox || (g.userData.oddV || 0) !== pv) { g.computeBoundingBox(); g.userData.oddV = pv; } } if (g.boundingBox.isEmpty()) return null; if (o.isInstancedMesh) { box.makeEmpty(); if (o.count > 400) return null; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); b2.copy(g.boundingBox).applyMatrix4(M.premultiply(o.matrixWorld)); if (b2.max.y - b2.min.y > TOP) { box.copy(b2); break; } } if (box.isEmpty()) return null; } else box.copy(g.boundingBox).applyMatrix4(o.matrixWorld); }
  return box.max.y - box.min.y; }
function oddFrame() { if (!G.started || G.north || G.below || G.dreaming || P.z > 330 || P.z < -330) return; if (at >= list.length) { list = []; for (const c of scene.children) if (!/^isle|^shore/.test(c.name) && !c.isCamera) c.traverse(o => { if (o.isMesh) list.push(o); }); at = 0; ODD.rounds++; }
  for (const e = Math.min(list.length, at + 60); at < e; at++) { const o = list[at]; if (!o.parent || !o.visible) continue; const h = tallOf(o); if (h === null || h <= TOP || !shown(o)) continue; box.getCenter(v); if (Math.abs(v.x) > 340 || Math.abs(v.z) > 340) continue; o.visible = false; ODD.n++; const w = { what: nameOf(o), h: Math.round(h), at: [v.x, v.y, v.z].map(Math.round), s: o.getWorldScale(v).toArray().map(q => +q.toFixed(3)), p: [Math.round(P.x), Math.round(P.z)], day: G.day, tod: +G.tod.toFixed(3) }; if (ODD.seen.length < 20) ODD.seen.push(w); console.warn('odd shape put out of sight', JSON.stringify(w)); } }
MORE.odd = [() => ODD.seen, s => { if (Array.isArray(s)) ODD.seen = s.slice(0, 20); }];
export { ODD, oddFrame };
