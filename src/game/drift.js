// M12: a country that shifts. Each night what grows where moves a little (every kind of plant has its own patches, and the patches travel),
// some kinds come in thicker and some thin out, and their colour turns. By day the air itself lies in bands across the country, thicker here,
// clearer there, a little colder or browner or greener in its light, and the bands are somewhere else tomorrow. All of it comes from the
// number of the day, so a kept game wakes to the same country it went to sleep in. Day one is the country as it was first made.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { flora } from '../world/flora.js';
import { G, P, say } from './state.js';

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v; };
const COOL = new THREE.Color(0.9, 0.98, 1.06), WARM = new THREE.Color(1.07, 1.0, 0.88), GREEN = new THREE.Color(0.93, 1.04, 0.94), _a = new THREE.Color(), _b = new THREE.Color();
const D = { day: -1, fog: 1, tint: new THREE.Color(1, 1, 1), shifts: 0, moved: 0 };
// the air at a place on a day: how thick (1 is as the weather has it) and what it does to the light
function airAt(x, z, day, out) { const k = day - 1, n1 = vn(x / 150 + k * 0.37 + 11, z / 150 - k * 0.23), n2 = vn(x / 210 - k * 0.19 + 40, z / 210 + k * 0.31 + 7), n3 = vn(x / 95 + k * 0.53, z / 95 + 60 - k * 0.11), w = clamp(k / 2, 0, 1);   // nothing on day one, all of it from day three
  out.fog = 1 + w * (0.42 * (n1 * n1 * 2.2 - 0.45)); _a.copy(COOL).lerp(WARM, clamp((n2 - 0.25) * 2, 0, 1)); _b.setRGB(1, 1, 1).lerp(_a, w * 0.75).lerp(GREEN, w * 0.5 * clamp((n3 - 0.6) * 2.5, 0, 1)); out.tint.copy(_b); return out; }
// what grows where: each layer's patches travel, thicken or thin, and turn in colour
function shiftFlora(day) { const k = day - 1; let moved = 0; flora.layers.forEach((L, i) => { if (!L.vk) return; const b = L.base, r = j => hash(i * 7.3 + j, k * 3.1 + j * 1.7) - 0.5, w = clamp(k / 2, 0, 1); L.vk.value.w = b.seed + k * (0.9 + 0.35 * (i % 5)); const dl = r(1) * 0.07 * w; L.vk.value.y = b.lo + dl; L.vk.value.z = b.hi + dl;
    const c = 1 + r(2) * 0.16 * w, g = 1 + r(3) * 0.12 * w; L.vt0.value.copy(b.t0).multiplyScalar(c); L.vt1.value.copy(b.t1); L.vt1.value.r *= c; L.vt1.value.g *= c * g; L.vt1.value.b *= c * (2 - g); if (k) moved++; }); D.moved = moved; }
const _o = { fog: 1, tint: new THREE.Color() };
function updateDrift(dt) { const day = G.day || 1; if (day !== D.day) { const first = D.day < 0; D.day = day; shiftFlora(day); D.shifts++; if (!first && G.started) say('The country has shifted in the night. What grew here grows somewhere else.', 6); }
  if (G.below || G.inWoods) return; airAt(P.x, P.z, day, _o); const a = Math.min(1, dt * 0.5); D.fog += (_o.fog - D.fog) * a; D.tint.lerp(_o.tint, a); G.dark = G.dark || { fog: 1, tint: new THREE.Color(1, 1, 1) }; G.dark.fog = D.fog; G.dark.tint.copy(D.tint); }

export { D as DRIFT, airAt, shiftFlora, updateDrift };
