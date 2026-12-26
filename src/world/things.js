import * as THREE from 'three';
import { mesh, box } from './gfx.js';
import { recipeFor } from './matter.js';

const colliders = [], zones = [], eaves = [], walls = []; // walls: [x0, z0, x1, z1, y0, y1] what sound does not pass; a doorway is a gap eaves: { x0, z0, x1, z1, y, floor } edges that drip when wet
const eave = (x0, z0, x1, z1, y, floorY) => eaves.push({ x0, z0, x1, z1, y, floor: y - floorY });
const objs = [], onAdd = []; let oid = 0;
// what a thing's own number is made from: its name and where it stands. One that is moved or remade keeps its old voice by being given the number of its old place (d.sid)
function sidOf(name, x, y, z) { let h = 2166136261; const n = (name || '') + '|' + Math.round(x * 20) + '|' + Math.round(y * 20) + '|' + Math.round(z * 20); for (let i = 0; i < n.length; i++) h = Math.imul(h ^ n.charCodeAt(i), 16777619); return (h >>> 0) || 1; }
function addObj(o) { o.id = o.own || 'o' + (oid++); o.r = o.r || 0.5; o.verbs = o.verbs || 'sr'; o.d = Object.assign({ mat: o.mat, size: o.size || 1 }, o.d || {}); if (o.mesh) { o.pos = o.pos || o.mesh.getWorldPosition(new THREE.Vector3()); o.mesh.userData.obj = o; } if (o.pos && !o.d.sid) { let h = 2166136261; const n = (o.name || '') + '|' + Math.round(o.pos.x * 20) + '|' + Math.round(o.pos.y * 20) + '|' + Math.round(o.pos.z * 20); for (let i = 0; i < n.length; i++) h = Math.imul(h ^ n.charCodeAt(i), 16777619); o.d.sid = (h >>> 0) || 1; if (o.d.tune === undefined && /^(metal|iron|copper|brass|corrugated|chain)$/.test(o.d.mat)) o.d.tune = Math.pow(2, (((Math.imul(o.d.sid, 2654435761) >>> 8) % 1000) / 999 - 0.5) * 0.9); else if (o.d.tune === undefined && !o.d.modes && !o.d.hz && /^(wood|plank|deadwood|livewood|rotwood|hollow|bone|antler|horn|shell|glass|plateglass|acrylic|stone|slate|clay|tile|brick|concrete|hplastic|plastic|laminate|cpanel|hpole|fibre|lead|fence)$/.test(o.d.mat)) o.d.tune = Math.pow(2, (((Math.imul(o.d.sid, 2654435761) >>> 8) % 1000) / 999 - 0.5) * 0.5); } recipeFor(o); objs.push(o); for (const f of onAdd) f(o); return o; }
const part = (name, mat, size, role, x) => Object.assign({ name, mat, size, role }, x || {});
const wallBox = (x0, z0, x1, z1, y, h, mat) => { const m = mesh(box(Math.abs(x1 - x0), h, Math.abs(z1 - z0)), mat, (x0 + x1) / 2, y + h / 2, (z0 + z1) / 2); colliders.push({ x0: Math.min(x0, x1) - 0.25, z0: Math.min(z0, z1) - 0.25, x1: Math.max(x0, x1) + 0.25, z1: Math.max(z0, z1) + 0.25 }); return m; };

const gone = new Set();
// take a thing out of the world for good (dyn things are the player's own and are saved another way)
function removeObj(o) { const i = objs.indexOf(o); if (i >= 0) objs.splice(i, 1); if (o.mesh && !o.dyn) o.mesh.visible = false; if (o.also) for (const m of o.also) m.visible = false; if (!o.dyn) gone.add(o.id); }

export { sidOf, onAdd, walls, gone, removeObj, colliders, zones, eaves, eave, objs, addObj, part, wallBox };
