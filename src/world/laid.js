// A made model came with one small picture for all of it, blurred or zigzagged where it was stretched. Here its surfaces take a scan by their place in the world instead: flat ones by the way
// they face, a pipe's lining rolled out round its middle so that no facet of it shows. o.scan: the scan; o.tile: metres to one of it; o.tint; o.round: [y, z, radius] of a pipe along x;
// o.dir: 1 turns the scan a quarter (ribs down a slope); o.own: how much of the model's own colour stays.
import * as THREE from 'three';
import { TEXS } from './assets.js';

function laid(src, o) { const T = TEXS[o.scan], m = src.clone(), un = { ldM: { value: T.map }, ldN: { value: T.nor }, ldR: { value: new THREE.Vector4(...(o.round || [0, 0, 0]), o.round ? 1 : 0) }, ldT: { value: new THREE.Vector4(1 / (o.tile || 2), o.dir || 0, o.own === undefined ? 0.35 : o.own, o.nrm === undefined ? 1 : o.nrm) }, ldC: { value: new THREE.Color(o.tint || 0xffffff) } }; m.map = null; m.normalMap = null; m.roughness = o.rough || 0.86; m.metalness = o.metal || 0;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, un); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n uniform sampler2D ldM, ldN; uniform vec4 ldR, ldT; uniform vec3 ldC; vec3 ldG = vec3(0.); float ldK = 0.; vec3 ldO = vec3(0.);')
    .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 n = normalize(cross(dFdx(vFogW), dFdy(vFogW))), an = abs(n); float ax = max(an.x, an.z); vec2 q = vFogW.yz - ldR.xy; float r = length(q); vec2 u; vec3 U, V;
    if (ldR.w > .5 && an.x < .5 && r < ldR.z) { float a = atan(q.y, -q.x); u = vec2(vFogW.x, a * ldR.z); U = vec3(1., 0., 0.); V = vec3(0., q.y, -q.x) / max(r, .01); ldK = 1.; ldO = vec3(0., -q) / max(r, .01); }
    else if (an.y > ax) { u = vFogW.xz; U = vec3(1., 0., 0.); V = vec3(0., 0., 1.); } else if (an.x > an.z) { u = vFogW.zy; U = vec3(0., 0., 1.); V = vec3(0., 1., 0.); } else { u = vFogW.xy; U = vec3(1., 0., 0.); V = vec3(0., 1., 0.); }
    if (ldT.y > .5) { u = u.yx; vec3 t = U; U = V; V = t; } u *= ldT.x; vec3 c = texture2D(ldM, u).rgb; c = mix(c, texture2D(ldM, u.yx * .63 + .31).rgb, ldT.y > .5 ? 0. : .35); float ol = max(dot(diffuseColor.rgb, vec3(.333)), .02);
    diffuseColor.rgb = c * ldC * mix(vec3(1.), clamp(diffuseColor.rgb / .35, .35, 1.7), ldT.z); vec2 g = texture2D(ldN, u).xy - .5; ldG = (U * g.x + V * g.y) * ldT.w; }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (ldK > .5) normal = normalize((viewMatrix * vec4(ldO, 0.)).xyz); normal = normalize(normal + (viewMatrix * vec4(ldG * 1.5, 0.)).xyz);'); }; m.customProgramCacheKey = () => 'laid'; return m; }
export { laid };
