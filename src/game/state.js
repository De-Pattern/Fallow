// What the walker is, holds and has in hand. Everything that more than one module has to change lives on G.
import * as THREE from 'three';
import { $, clamp } from '../core/util.js';
import { SITES, groundH } from '../world/land.js';

// metres a second. The long stride is Shift pressed twice and held.
const SPEED = { crouch: 1.6, walk: 3.8, run: 7.4, lope: 12.5 };
const G = {
  started: false, locked: false, drag: false, panel: null, target: null, tool: 0, mouseSp: 0, rmb: false, blowing: false,
  flash: 0, hasBow: false, dbox: null, msgT: 0, wxT: 300, tod: 0.4, day: 1, thT: 30, mimic: -1,
  sel: { v: null, b: null, act: null, r: null, c: null },
};
const P = { x: SITES.camp[0] + 3, z: SITES.camp[1] + 7, y: 0, vy: 0, yaw: 0.35, pitch: -0.1, crouch: 0, stepAcc: 0, speed: 0, ground: 'earth' };
P.y = groundH(P.x, P.z);
const keys = {}, fwd = new THREE.Vector3(), right = new THREE.Vector3(), eye = new THREE.Vector3(), tmp = new THREE.Vector3();
const bag = [], carried = [], insts = [], touched = new Map();
const say = (s, t) => { $('msg').textContent = s; $('msg').style.opacity = 1; G.msgT = t || 3.5; G.msgAt = performance.now(); };
// where a point is: its place in the world (the engine works out what the ears and the recorder each hear of it), and left-right and how far for the eyes' side of things
const rel = p => { tmp.copy(p).sub(eye); const d = tmp.length(); return { pan: d > 0.01 ? clamp(tmp.dot(right) / d, -1, 1) : 0, dist: d, p: [p.x, p.y, p.z] }; };
const hasStick = () => bag.some(p => p.stick);
const TOOLS = ['hands', 'stick', 'bow'];

export { SPEED, G, P, keys, fwd, right, eye, tmp, bag, carried, insts, touched, say, rel, hasStick, TOOLS };
