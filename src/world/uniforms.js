// Numbers that many shaders share: the clock, the wind, how wet and how snowed-on the world is, where the eye is.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
const U = { time: { value: 0 }, wind: { value: 0.3 }, wet: { value: 0.5 }, rain: { value: 0.5 }, snow: { value: 0 }, chill: { value: 0 }, cam: { value: new THREE.Vector3() }, clear: { value: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(() => new THREE.Vector3(1e6, 1e6, 1)) }, windDir: { value: new THREE.Vector2(1, 0.3).normalize() } };
// Weather on a surface that stands outdoors: rain darkens and shines whatever faces the sky, snow lies on it.
// The facing is taken from the surface itself (the slope of the world position across the pixel), so no extra data is needed.
// A number for each square of a grid. The old way, the sine of something large, comes out different in the two squares that share a corner when a graphics driver takes a short cut in the sum, as phones' and
// OpenGL's do: noise made of it falls into hard-edged tiles (the sea by the Quiet did). This one bears it. Windows keeps the old one, whose every patch of ground has been looked at.
const HASH2 = typeof navigator !== 'undefined' && /Windows/.test(navigator.userAgent) && !Q.phone ? '{ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }' : '{ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }';
function wxPatch(mat) { if (mat.userData.wx) return mat; mat.userData.wx = 1; const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.wxWet = U.wet; sh.uniforms.wxSnow = U.snow;
    sh.fragmentShader = 'uniform float wxWet, wxSnow; float wxUp = 0., wxSn = 0.; float wxH(vec2 p)' + HASH2 + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_FOG
      { vec3 wn = normalize(cross(dFdx(vFogW), dFdy(vFogW)));
        #if defined(STANDARD) && !defined(FLAT_SHADED)
        { vec3 sn = normalize((vec4(vNormal, 0.) * viewMatrix).xyz); wn = dot(sn, wn) < 0. ? -sn : sn; }
        #endif
        vec2 q9 = vFogW.xz * 9., i9 = floor(q9), f9 = q9 - i9; f9 = f9 * f9 * (3. - 2. * f9); float h = mix(mix(wxH(i9), wxH(i9 + vec2(1., 0.)), f9.x), mix(wxH(i9 + vec2(0., 1.)), wxH(i9 + 1.), f9.x), f9.y);
        wxUp = smoothstep(.45, .9, wn.y + (h - .5) * .16);
        wxSn = wxSnow * wxUp * smoothstep(.15, .5, wxSnow + h * .25 + sin(vFogW.x * 1.3) * sin(vFogW.z * 1.7) * .2);
        diffuseColor.rgb *= mix(1., .58, wxWet * (.3 + .7 * wxUp) * (1. - wxSn)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .83, .88), wxSn); }
      #endif`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, roughnessFactor * .42, wxWet * wxUp), .75, wxSn);'); };
  const key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : ''; mat.customProgramCacheKey = () => key + 'wx'; return mat; }
export { HASH2, U, wxPatch };
