// What is finer than a colour, for everything that has only a colour. A thing painted one flat tone reads as a toy however well it is shaped; so every plain material is given, in the thing's own space (it goes with it when it is
// carried): unevenness of tone, grime, scratches that take the light, worn edges where a shape knows its edges, gloss broken by handling, tarnish on metal. It reads what the material is from its own numbers (how metal,
// how rough). lite() in worn.js puts it on as it goes by; a material that has a picture, a grain of its own, light of its own, or is seen through, is left alone. userData.fine = false says no.
const PLAIN = m => m.userData.fine !== false && !m.map && !m.normalMap && !m.bumpMap && !m.transparent && !m.alphaTest && !m.alphaMap && !(m.emissiveIntensity > 0 && m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.06) && !m.emissiveMap;
const VP = 'varying vec3 fiP; varying vec3 fiN; varying vec4 fiE; attribute vec4 aE;\n';
const VB = `#include <begin_vertex>
 { mat3 fm = mat3(modelMatrix); vec3 fo = vec3(0.);
 #ifdef USE_INSTANCING
 fm = fm * mat3(instanceMatrix); fo = fract(instanceMatrix[3].xyz * vec3(1.37, 2.11, 1.73)) * 7.;
 #endif
 fiP = position * vec3(length(fm[0]), length(fm[1]), length(fm[2])) + fo; fiN = normal; fiE = aE; }`;
const FP = `#ifndef WNT
#define WNT
 uniform sampler2D wnT;
#endif
 uniform sampler2D wnD; uniform mat3 normalMatrix; varying vec3 fiP; varying vec3 fiN; varying vec4 fiE; float fiR = 0.; vec3 fiS = vec3(0.);
 vec4 fiA(sampler2D t, vec3 p, vec3 w, float s){ return texture2D(t, p.zy * s + .17) * w.x + texture2D(t, p.xz * s + .43) * w.y + texture2D(t, p.xy * s + .71) * w.z; }
`;
const FC = `#include <color_fragment>
 { float dist = length(vViewPosition), nr = smoothstep(16., 3., dist); vec3 w = abs(fiN); w = w * w * w * w; w /= max(w.x + w.y + w.z, 1e-4);
   vec4 a = fiA(wnT, fiP, w, .83), b = fiA(wnT, fiP, w, 3.7); vec3 q = fiP * 2.9; vec4 dx = texture2D(wnD, q.zy), dy = texture2D(wnD, q.xz + .31), dz = texture2D(wnD, q.xy + .57); vec4 d = mix(vec4(.5, .5, 0., .5), dx * w.x + dy * w.y + dz * w.z, nr);
   float soft = smoothstep(.12, .4, roughness), me = metalness, tone = (a.r - .5) * .34 + (b.b - .5) * .26 * nr + (d.a - .5) * .4;
   diffuseColor.rgb *= 1. + tone * mix(.45, 1., soft);
   float gr = smoothstep(.52, .86, a.r * .55 + b.b * .5) * mix(.35, 1., soft); diffuseColor.rgb *= mix(vec3(1.), vec3(.56, .5, .43), gr * .62); fiR += gr * .16;
   float tn = me * smoothstep(.5, .78, a.b * .6 + b.r * .5) * soft; diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .44, .33), tn * .8); fiR += tn * .3;
   float sc = d.b * nr; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.45 + .018, sc * .5); fiR += sc * mix(.2, .1, soft);
   if (fiE.z > 0.) { vec2 e2 = min(fiE.xy, fiE.zw - fiE.xy); float m = min(fiE.z, fiE.w), ed = smoothstep(min(.02, m * .16), .001, min(e2.x, e2.y) - (b.b - .5) * min(.03, m * .2)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(1.45, 1.8, me) + .03, ed * .5); fiR -= ed * .08; }
   fiR += (a.b - .5) * .22 + (b.r - .5) * .16;
   fiS = (vec3(0., dx.y - .5, dx.x - .5) * w.x + vec3(dy.x - .5, 0., dy.y - .5) * w.y + vec3(dz.x - .5, dz.y - .5, 0.) * w.z) * nr * mix(.22, .62, soft); }`;
function fine(sh, WU) { sh.uniforms.wnT = WU.wnT; sh.uniforms.wnD = WU.wnD; sh.vertexShader = VP + sh.vertexShader.replace('#include <begin_vertex>', VB); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FP).replace('#include <color_fragment>', FC).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + fiR, .04, 1.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + normalMatrix * fiS);'); }
export { PLAIN, fine };
