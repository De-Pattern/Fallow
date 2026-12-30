// The break in the wall behind the ear on the upper offices' wall (tools/graffiti.py paints the ear, tools/wound.py the break): cracked plasterboard, looked into where it is open, and what seeps out of it.
//   WOUND             where it is: [floor, the wall's face x, the middle along it, how high the middle is, wide, high]
//   woundShape(low)   the shape and the matrix that puts it on its wall;  crumbs()  what has fallen from it: [shape, matrix, colour] each
//   woundMat(m, low)  makes the office's lit material into the wall's: the board's thickness seen aslant, wet shine under the tubes, the fresh runs as far as they have got
//   seep(dt, near)    they creep while somebody is in the building, some six minutes from the first to the last, and stay
import * as THREE from 'three';
const WOUND = { s: 1, at: -8.54, mid: -4.6, y: 1.08, w: 1, h: 1.9 }, SEEP = { value: 0.34 }, TX = {};
const hole = { y: WOUND.y + 0.95 - 0.755, z: WOUND.mid + 0.5 - 0.454 };   // the middle of the hole, for whatever is one day behind it
const pic = (k, srgb) => TX[k] || (TX[k] = (() => { const t = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'scan/grown/' + k + '.webp'); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })());
function woundShape(low) { const q = WOUND, g = new THREE.PlaneGeometry(q.w, q.h, low ? 4 : 8, low ? 8 : 16); return [g, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(q.at + 0.0065, q.y, q.mid)]; }
// what has come out of it lies at the foot of the wall: lumps of the white with a face of painted paper, and grit
function crumbs() { const out = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const big = i < 9, k = big ? 0.012 + r() * 0.022 : 0.002 + r() * r() * 0.009, g = new THREE.IcosahedronGeometry(1, big ? 2 : 1), p = g.attributes.position, c = new Float32Array(p.count * 3), a = r() * 9, b = r() * 9;
    const flat = 0.28 + r() * 0.25; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), n = 1 + 0.2 * Math.sin(x * 3.1 + a) * Math.cos(z * 3.7 + b) + 0.11 * Math.sin(y * 9 + x * 8 + a) + 0.07 * Math.sin(z * 17 + b + y * 13); p.setXYZ(j, x * n, Math.max(-flat, Math.min(flat, y * n * 0.7)) + 0.02 * Math.sin(x * 21 + z * 17), z * n * (0.7 + 0.3 * Math.sin(a)));
      const top = big && y * n * 0.7 > flat, w = 0.86 + 0.14 * Math.sin(x * 23 + a) * Math.sin(z * 19 + b); c.set(top && i % 2 ? [0.40 * w, 0.40 * w, 0.33 * w] : top ? [0.33 * w, 0.26 * w, 0.18 * w] : [0.66 * w, 0.64 * w, 0.58 * w], j * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const e = r(), m = new THREE.Matrix4().compose(new THREE.Vector3(WOUND.at + 0.03 + e * e * 0.34, k * flat * 0.9 + 0.001, hole.z + (r() + r() + r() - 1.5) * 0.42), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.35, r() * 6.3, (r() - 0.5) * 0.35)), new THREE.Vector3(k, k, k)); out.push([g, m]); } return out; }
const BODY = low => `{ vec2 wu = vMapUv; vec4 wm = texture2D(wdM, wu); vec3 wv = normalize(vWp - vWc); float open = 1. - smoothstep(.0015, .009, sampledDiffuseColor.r);
  ${low ? '' : `// into the board: twelve millimetres of it, then the dark between the studs
  if (open * sampledDiffuseColor.a > .02) { vec2 st = vec2(-wv.z / ${WOUND.w.toFixed(1)}, wv.y / ${WOUND.h.toFixed(1)}) / max(-wv.x, .2); float got = 0., dp = 0.; for (int i = 1; i <= 6; i++) { float d = float(i) * .0021; vec4 w = texture2D(map, wu + st * d); float k = smoothstep(.0015, .009, w.r) * step(got, .5); if (k > .4) { got = 1.; dp = d; } }
    if (got > .5) { vec2 q = wu * vec2(900., 1700.); float gr = .75 + .25 * fract(sin(dot(floor(q), vec2(12.99, 78.2))) * 43758.5); vec3 side = mix(vec3(.70, .67, .60), vec3(.24, .19, .14), step(.0100, dp)) * gr * (1. - dp * 62.); float under = smoothstep(.02, -.03, wu.y - .603); side = mix(side, vec3(.05, .006, .004), under * .8); diffuseColor.rgb = mix(diffuseColor.rgb, side * wLit, open); } }`}
  // the fresh runs: as far as they have got, a drop at the front of each
  float at = (wm.a - .25) / .75, front = smoothstep(uSeep, uSeep - .012, at), head = front * smoothstep(uSeep - .05, uSeep - .012, at), th = wm.b * (1. + .7 * head), fr = front * smoothstep(.10, .34, th);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.270, .0130, .0090) * (1.3 - .95 * min(th, 1.)) * wLit, fr * .97); diffuseColor.a = max(diffuseColor.a, fr * .97);
  ${low ? '' : `// wet: it holds the rows of tubes over it, and a little of the windows
  vec2 e = vec2(1. / 1200., 1. / 2280.); vec2 fs = vec2(texture2D(wdM, wu - vec2(e.x, 0.)).b - texture2D(wdM, wu + vec2(e.x, 0.)).b, texture2D(wdM, wu - vec2(0., e.y)).b - texture2D(wdM, wu + vec2(0., e.y)).b) * 1.6 * front; vec2 n2 = (wm.rg - .5) * 2.; n2 /= sqrt(max(1. - n2 * n2, .05)); n2 = mix(n2 * .6, fs, fr);
  float red = max(fr, smoothstep(.45, .8, (sampledDiffuseColor.r - sampledDiffuseColor.g) / (sampledDiffuseColor.r + .004)) * sampledDiffuseColor.a * .62) * (1. - open); vec3 n = normalize(vec3(1., n2.y, -n2.x)), r = reflect(wv, n); float f = .04 + .96 * pow(1. - max(dot(n, -wv), 0.), 5.), g = 0.;
  if (r.y > .02) { float s = floor((vWp.y + .3) / 3.6) * 3.6, t = (s + 2.82 - vWp.y) / r.y; vec2 q = vWp.xz + r.xz * t, d = abs(fract(q / vec2(2.6, 2.8)) - .5) * vec2(2.6, 2.8); g = (.22 + 6.5 * smoothstep(.75, .5, d.x) * smoothstep(.42, .16, d.y)) * exp(-t * .12); } else g = .07;
  diffuseColor.rgb += red * f * g * uTube * clamp(vLit.x * 3.5, .2, 1.) * 3.; diffuseColor.a = max(diffuseColor.a, red * f * g * .5);`} }`;
function woundMat(m, low) { const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); Object.assign(sh.uniforms, { wdM: { value: pic('wound_m') }, uSeep: SEEP });
    sh.vertexShader = 'varying vec3 vWp, vWc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = position; vWc = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;');
    sh.fragmentShader = 'uniform sampler2D wdM; uniform float uSeep; varying vec3 vWp, vWc;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n vec3 wLit = vLit.x * uTube + vLit.y * uFlick * uTube + vLit.z * uDay;\n' + BODY(low)); };
  m.customProgramCacheKey = () => key.call(m) + 'wound' + (low ? 0 : 1); m.depthWrite = false; return m; }
const seep = (dt, inside) => { if (inside && SEEP.value < 1.02) SEEP.value += dt / 540; };
export { WOUND, hole, woundShape, crumbs, woundMat, pic as woundPic, seep, SEEP };
