// The cars left on the island. Their shapes come from tools/blender/cars.py, with no picture among them: every corner says what colour it is, how much light reaches it, how ready it is to rust,
// how dirty, how rough, and what it is (paint, bare metal, printed wood, or neither). Thirty winters are worked out here from that: paint gone to chalk where the sun was, rust coming up along
// the sills and seams and running down from them, dust, moss where leaves lodged, dirt thrown up from the road, rain and snow on whatever the roof does not keep dry.
// One material for all that is solid and one for all that is seen through, for the three of them. Beyond a few strides a plainer body stands in (THREE.LOD); on low it is all there is.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { WU } from '../world/worn.js';
import { U } from '../world/uniforms.js';
import { share } from '../world/assets.js';
import { model } from './index.js';

const LOW = Q.name === 'low', FAR = 24, GEO = new Map(); let MT = null;
const VS = 'attribute vec4 cC, cK; varying vec4 vC, vK; varying vec3 vO, vON; varying mat3 vMr; varying float vHh;\n', VB = '#include <begin_vertex>\n vC = cC; vK = cK; vO = position; vON = normal; vMr = mat3(modelMatrix); vHh = fract(sin(dot(floor(modelMatrix[3].xz + .5), vec2(12.9898, 78.233))) * 4375.85);';
const PARS = `#ifndef WNT
#define WNT
 uniform sampler2D wnT;
#endif
 uniform sampler2D wnD; uniform float cWet, cSnow; varying vec4 vC, vK; varying vec3 vO, vON; varying mat3 vMr; varying float vHh; float cR = .5, cM = 0., cAo = 1.; vec3 cN = vec3(0.);
 vec4 tri(vec3 p, vec3 w){ return texture2D(wnT, p.zy) * w.x + texture2D(wnT, p.xz + .37) * w.y + texture2D(wnT, p.xy + .71) * w.z; }
`;
// a tyre's side, u its height from the rim (0) to the shoulder (1), an its place round: the bead, fine rings, a raised band of marks that spell nothing, bars toward the tread, and the cracks of old rubber
const TYRE = `float tyH(vec2 d, float R){ float r = length(d), u = (r - R) / .134 + 1., an = atan(d.y, d.x); float h = .8 * smoothstep(.10, .13, u) * smoothstep(.20, .17, u) + .7 * smoothstep(.022, .010, abs(u - .29)) + .7 * smoothstep(.022, .010, abs(u - .60)) + .28 * step(.13, u) * step(u, .29) * sin(u * 210.);
   h += .75 * smoothstep(.665, .69, u) * smoothstep(.88, .85, u) * smoothstep(-.1, .35, sin(an * 96.));
   float c = an * 11.46, run = step(.30, fract(an * .4775 + .1)), id = floor(c * 1.5), q = fract(sin(id * 12.99) * 437.5); vec2 g = vec2(fract(c * 1.5), (u - .37) / .15); float ins = step(.18, g.x) * step(g.x, .82) * step(0., g.y) * step(g.y, 1.), bar = max(step(g.x, .36), max(step(abs(g.y - (q < .5 ? .9 : .5)), .11), step(.62, q) * step(.64, g.x))); return h + .9 * run * ins * bar * step(.15, fract(q * 7.)); }
`;
const BODY = `#include <color_fragment>
 { vec3 n = normalize(vON), w = n * n; w *= w; w /= w.x + w.y + w.z; vec3 col = pow(vC.rgb, vec3(2.2)); cAo = vC.a; float tyre = step(.03, vK.w) * step(vK.w, .1); vec2 td = vec2(0.); float tR = .312; if (tyre > .5) { float pk = step(.5, vC.r); tR = mix(.312, .335, pk); td = vec2(vO.y - mix(.262, .29, pk), vO.z - (vO.z < 0. ? mix(-1.37, -1.36, pk) : mix(1.33, 1.32, pk))); col = vec3(.0125, .0122, .0125); } float k = vK.w, paint = step(.9, k), metal = step(.3, k) * step(k, .6), wood = step(.1, k) * step(k, .3), up = n.y, side = 1. - abs(up);
   vec4 a = tri((vO + vHh * 5.3) * 1.07, w), b = tri((vO + vHh * 5.3) * 4.7 + .13, w); float str = texture2D(wnT, vec2((vO.z + vO.x) * .62, vO.y * .21)).a, open = smoothstep(.42, .7, cAo);
   #if ${LOW ? 0 : 1}
   vec4 f = tri((vO + vHh * 5.3) * 19., w);
   #else
   vec4 f = texture2D(wnT, (w.y > .5 ? vO.xz : w.x > w.z ? vO.zy : vO.xy) * 19.);
   #endif
   float rough = vK.z;
   // the printed wood: boards, their grain, the print bleached and lifting
   if (wood > .5) { vec2 u = vec2(vO.z + vO.x, vO.y); float bd = floor(u.y / .083), g = texture2D(wnT, vec2(u.y * 3.1 + bd * .37, u.x * .23)).a, g2 = texture2D(wnT, vec2(u.y * 9.7, u.x * .61 + bd * .2)).a; col *= .55 + .9 * g * g2 + .25 * fract(bd * .618); col *= 1. - .6 * smoothstep(.06, .0, abs(fract(u.y / .083) - .5) * -1. + .5); col = mix(col, vec3(dot(col, vec3(.4))) * 1.5 + .05, smoothstep(.45, .75, a.r) * .55); float off = smoothstep(.70, .73, a.b * .6 + f.r * .15 + b.b * .3); col = mix(col, vec3(.21, .19, .15), off); rough += .1; }
   // no two alike: where it stands picks its colour (or leaves the one it was made in) and where on it the rust and the chalk fall
   if (paint > .5) { float q = fract(vHh * 7.31) * 7., v = dot(col, vec3(.3, .5, .2)) * 2.6 + .02; vec3 t = q < 1. ? vec3(.20, .055, .035) : q < 2. ? vec3(.055, .095, .15) : q < 3. ? vec3(.24, .20, .12) : q < 4. ? vec3(.07, .115, .075) : q < 5. ? vec3(.23, .23, .21) : vec3(0.); if (q < 5.) col = t * clamp(v / .35, .35, 1.25); }
   // paint: chalk where the sky saw it, the lacquer let go here and there
   float sun = paint * smoothstep(-.15, .85, up + side * .28) * open, lu = dot(col, vec3(.3, .5, .2)); col = mix(col, mix(vec3(lu), col, .5) * 1.22 + .02, sun * (.58 + .22 * a.b)); rough += sun * .2; float pm = a.b * .62 + b.r * .38, peel = paint * smoothstep(.0, .35, up + .1) * open; float gone = smoothstep(.54, .78, pm) * peel; col = mix(col, mix(vec3(lu), col, .72) * .86 + .015, gone * .5); rough += gone * .25; col *= 1. + (f.r - .5) * .12;
   // dirt: thrown up low down, gathered where little light gets, dust on what faces up
   float d = vK.y, low = smoothstep(.62, .12, vO.y) * side, dt = clamp(d * (.25 + a.b * .7 + b.r * .25) - .12 + low * (.25 + .5 * b.b) + (1. - cAo) * .22, 0., 1.); dt *= .85; vec3 mud = mix(vec3(.105, .088, .066), vec3(.17, .15, .118), f.b); float dust = smoothstep(.2, .9, up) * smoothstep(.25, .8, b.r * .5 + a.r * .5) * .5 + smoothstep(.55, .85, str) * side * open * .22;
   col = mix(col, mud, dt * .72); col = mix(col, vec3(.15, .145, .12), dust * .6); rough = mix(rough, .93, max(dt * .8, dust * .6));
   // the rubber: greyed by the weather, brown toward the rim, crazed
   if (tyre > .5) { float u = (length(td) - tR) / .134 + 1., sw = smoothstep(.45, .75, abs(n.x)); vec3 rb = mix(vec3(.013), vec3(.040, .038, .034), clamp(.25 + a.b * .7 + (b.r - .4) * .7, 0., 1.)); rb = mix(rb, vec3(.062, .046, .031), smoothstep(.38, .02, u) * sw * (.35 + .6 * b.b)); col = mix(rb, mud, smoothstep(.30, .02, vO.y) * smoothstep(.35, .7, b.b * .5 + a.r * .5) * .75); float hh = tyH(td, tR); col *= mix(1., .45 + .95 * clamp(hh, 0., 1.), sw); col *= 1. - .5 * sw * smoothstep(.60, .72, texture2D(wnT, vec2(atan(td.y, td.x) * 2.4, u * .21)).a); rough = .86; }
   // rust: out of the edges and the seams, a stain before it and a crust in it, and what the rain has drawn down from it
   float r = vK.x, nz = a.r * .52 + b.b * .3 + f.b * .18, e = r * .92 + (nz - .5) * 1.25 - .56, ru = smoothstep(.0, .05, e), halo = smoothstep(-.16, .03, e) * step(.02, r); float run = smoothstep(.56, .78, str) * side * smoothstep(.1, .3, r) * open * smoothstep(.3, .7, a.b + .1);
   col = mix(col, col * vec3(.72, .47, .30) + vec3(.018, .006, 0.), clamp(halo * .75 + run * .55, 0., 1.)); vec3 rc = mix(vec3(.052, .021, .011), vec3(.150, .057, .021), smoothstep(.3, .75, f.r * .5 + b.r * .5)); rc = mix(rc, vec3(.012, .008, .006), smoothstep(.36, .46, e) * step(.9, k) * .85); col = mix(col, rc, ru); rough = mix(rough, .92, ru); cM = metal * (1. - ru) * (1. - dt * .55) * (1. - dust * .5);
   // moss
   float ms = smoothstep(.62, .80, d * .62 + b.b * .28 + a.r * .22) * smoothstep(.15, .6, up) * smoothstep(.12, .4, cAo); vec3 mc = mix(vec3(.026, .036, .011), vec3(.088, .105, .026), f.r); col = mix(col, mc, ms); rough = mix(rough, 1., ms); cM *= 1. - ms; col = mix(col, col * vec3(.80, .92, .66), smoothstep(.5, .75, a.r) * side * open * paint * .55);
   // rain and snow, not under the roof
   float ws = cWet * open; col *= mix(1., .62, ws * (.35 + .65 * max(up, 0.)) * mix(.45, 1., max(max(ru, dt), ms))); rough = mix(rough, rough * mix(.5, .28, smoothstep(.45, .7, b.r)), ws * smoothstep(-.2, .7, up)); float sn = cSnow * open * smoothstep(.45, .85, up) * smoothstep(.12, .5, cSnow + (b.r - .5) * .5); col = mix(col, vec3(.8, .83, .88), sn); rough = mix(rough, .8, sn); cM *= 1. - sn;
   #if ${LOW ? 0 : 1}
   float near = smoothstep(9., 2., length(cameraPosition - vFogW)); vec3 dn = vec3(0.); if (near > .01) { vec2 q = w.y > .5 ? vO.xz : w.x > w.z ? vO.zy : vO.xy; vec4 t = texture2D(wnD, q * 2.3); vec2 g = (t.xy - .5) * (.10 + 1.9 * ru + .5 * dt + 1.3 * ms + .25 * gone); dn = w.y > .5 ? vec3(g.x, 0., g.y) : w.x > w.z ? vec3(0., g.y, g.x) : vec3(g, 0.); col = mix(col, col * 1.3 + .015, t.b * paint * (1. - ru) * .35 * near); } cN = dn * near; if (tyre > .5 && near > .01) { float o = tyH(td, tR), e2 = .0009; vec2 gr = vec2(tyH(td + vec2(e2, 0.), tR) - o, tyH(td + vec2(0., e2), tR) - o); cN -= vec3(0., gr) * .55 * near * smoothstep(.45, .75, abs(n.x)); }
   #endif
   cR = clamp(rough, .08, 1.); diffuseColor.rgb = col * mix(.42, 1., smoothstep(0., .6, cAo)); }`;
const GLASS = `#include <color_fragment>
 { vec3 n = normalize(vON), w = n * n; w *= w; w /= w.x + w.y + w.z; cAo = vK.x; vec4 a = tri(vO * 1.3 + .4, w), b = tri(vO * 5.3, w); float str = texture2D(wnT, vec2((vO.z + vO.x) * .9, vO.y * .23)).a, flt = abs(n.y); vec3 col = pow(vC.rgb, vec3(2.2)); float al = vC.a, plain = step(al, .4);
   // a film of thirty years, thinner where the rain runs, thick along the foot
   float film = clamp(.16 + .55 * smoothstep(.35, .75, a.r * .6 + b.b * .4) + .35 * smoothstep(.5, .8, str) + .3 * flt * b.r, 0., 1.) * vK.y * 1.5; film *= mix(1., .7, cWet); vec3 fc = mix(vec3(.10, .098, .08), vec3(.052, .064, .032), smoothstep(.45, .75, a.b)); col = mix(col, fc, film * mix(.45, .85, plain)); al = mix(al, .86, film * .62 * plain); al = mix(al, 1., film * .5 * (1. - plain));
   float sn = cSnow * smoothstep(.35, .8, n.y) * smoothstep(.2, .6, cSnow + (b.r - .5) * .6); col = mix(col, vec3(.8, .83, .88), sn); al = mix(al, 1., sn); cR = clamp(vK.z + film * .42 - cWet * .06, .05, 1.);
   // a lamp's glass is moulded in ribs, a finger's width at a time across
   if (vK.w > .5 && vK.w < .8) { float x = abs(n.z) > .5 ? vO.x : vO.z, s = sin(x * 520.), c = sin(vO.y * 190.); vec3 d = vec3(s * .42, c * .16, 0.); cN = abs(n.z) > .5 ? d : d.zyx; col *= .82 + .3 * s * s; }
   diffuseColor = vec4(col, al);
   // the dark on the ground beneath
   if (vK.w > .8) { diffuseColor = vec4(0., 0., 0., vC.a); cR = 1.; cAo = 0.; cN = vec3(0.); } }`;
function mat(o, main, name) { const m = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 1, metalness: 1 }, o)); m.name = name; m.userData.wx = 1;
  m.onBeforeCompile = sh => { sh.uniforms.wnT = WU.wnT; sh.uniforms.wnD = WU.wnD; sh.uniforms.cWet = U.wet; sh.uniforms.cSnow = U.snow; sh.vertexShader = VS + sh.vertexShader.replace('#include <begin_vertex>', VB);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + PARS + TYRE).replace('#include <color_fragment>', main).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = cR; metalnessFactor = cM;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(vMr * cN, 0.)).xyz);').replace('#include <aomap_fragment>', '{ reflectedLight.indirectDiffuse *= cAo * cAo * .35 + cAo * .65; reflectedLight.indirectSpecular *= smoothstep(.05, .75, cAo) * .95 + .05; }');
    if (o.transparent) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = clamp(diffuseColor.a + dot(totalSpecular, vec3(.33)) * .9 * step(vK.w, .8), 0., 1.);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => name; return share(m); }
const mats = () => MT || (MT = { body: mat({}, BODY, 'car body'), glass: mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }, GLASS, 'car glass') });
// the file's corners are packed to whole numbers in a box of their own: put back into metres once, for the materials read their places
const flat = c => { let g = GEO.get(c.geometry); if (g) return g; g = new THREE.BufferGeometry(); c.updateMatrix(); for (const [k, to] of [['position', 'position'], ['normal', 'normal']]) { const a = c.geometry.attributes[k], v = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) for (let j = 0; j < 3; j++) v[i * 3 + j] = a.getComponent(i, j); g.setAttribute(to, new THREE.BufferAttribute(v, 3)); } g.applyMatrix4(c.matrix); g.setAttribute('cC', c.geometry.attributes.color); g.setAttribute('cK', c.geometry.attributes._k); g.setIndex(c.geometry.index); g.computeBoundingBox(); g.computeBoundingSphere(); GEO.set(c.geometry, share(g)); return g; };
// the wagon's bonnet turns about its hinge, and what lies in the dark under it can be taken out (g.hood; src/island/hood/play.js lifts the one in the car park)
const HINGE = [0, 0.87509, -0.99], REST = 0.042;
function dress(g) { const M = mats(), lod = new THREE.LOD(), old = [], pivs = [], fills = []; for (const [n, d] of LOW ? [['far', 0]] : [['near', 0], ['far', FAR]]) { const q = new THREE.Group(); q.name = n; g.traverse(c => { if (c.isMesh && c.name.startsWith(n + '_')) { const k = /glass/.test(c.name) ? 'glass' : 'body', m = new THREE.Mesh(flat(c), M[k]); m.name = k; m.castShadow = k === 'body' && !LOW; m.receiveShadow = true; if (/_hood/.test(c.name)) { const v = new THREE.Group(); v.position.fromArray(HINGE); m.position.set(-HINGE[0], -HINGE[1], -HINGE[2]); v.add(m); q.add(v); pivs.push(v); } else { q.add(m); if (/_fill/.test(c.name)) fills.push(m); } } }); lod.addLevel(q, d, 0.08); }
  for (const c of g.children) old.push(c); for (const c of old) g.remove(c); lod.name = 'car'; g.add(lod); if (pivs.length) g.hood = { pivot: pivs[0], pivs, rest: REST, fill: on => { for (const f of fills) f.visible = on; } }; return g; }
// car('car_sedan'): a group on its own origin, on the ground at the middle, its front toward -z; what stands for it until it comes is index.js's labelled box
function car(kind) { const g = model(kind, [1.8, 1.42, 4.7]); g.ready = g.ready.then(ok => { if (ok) dress(g); return ok; }); return g; }
export { car };
