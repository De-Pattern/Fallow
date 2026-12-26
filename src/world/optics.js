// What light does at a surface, for every standard material in the game at once. It is put into three's own shader pieces before any material is made, so nothing that is
// built later has to ask for it. In order: a fine relief worked out and not painted (grain, pits and scratches where a model's own picture has run out of dots), with the gloss broken by it;
// the sun's shadow, sharp where a thing touches and soft far from it; light coming through what is thin (leaves, ears, wax, ice: thru()); the pale edge that rough things have
// against the sky; and under water the bright net the ripples throw on the bed, the colour the depth takes away, and a little of that net thrown back up on what stands over it.
// On the low setting none of this is compiled: LOW keeps the shaders it had.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { WU } from './worn.js';

// for a test: ?ox=dstw leaves out a part (d the relief, s the soft shadow, t light through and along the edge, w under water), to see what it costs
const NO = (() => { try { return new URLSearchParams(location.search).get('ox') || ''; } catch (e) { return ''; } })();
const ON = !!Q.taa, HI = Q.name === 'high', C = THREE.ShaderChunk, F4 = (...a) => new Float32Array(a);
// numbers shared by all of them. Plain arrays: three copies a vector for each material but passes an array on as it is, so one write here reaches every material
const OX = { on: ON,
  a: F4(0, 0, 1, 1),            // the frame's number (turns the dither), the clock, how much relief, how much rim
  s: F4(0.03, 0.02, 0, 0),      // how wide the sun looks (the width of a soft edge per metre), the least softness in metres, unused, unused
  w: F4(...new Array(16).fill(0)), // up to four round waters: middle x and z, reach, height
  sea: F4(1e6, -1e3, 0, 1) };   // beyond this far from the middle it is the sea, its height, 1 if there is any, how strong the net is
// the net itself: a wave bent by itself five times over, bright where its folds meet; it joins with itself at the edges. One small picture, drawn once a frame, and only while there is water near
const net = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
net.texture.isRenderTargetTexture = false; net.texture.clone = () => net.texture;   // (three will not hand a target's picture to every material; this one is meant for them all)
const netM = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform float t; void main(){ vec2 p = mod(v * 6.28318, 6.28318) - 250., i = p; float c = 1.; for (int n = 0; n < 5; n++) { float s = t * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + s) / .005), p.y / (cos(i.y + s) / .005))); } c = 1.17 - pow(c / 5., 1.4); gl_FragColor = vec4(vec3(min(pow(abs(c), 8.), 1.6)), 1.); }' });
const netS = new THREE.Scene(), netC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); netS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), netM)); netS.children[0].frustumCulled = false;
const tex = WU.wnD.value; tex.clone = () => tex;
const swap = (chunk, from, to) => { if (!C[chunk].includes(from)) { console.warn('optics: a piece of three was not found in ' + chunk, from.slice(0, 60)); return; } C[chunk] = C[chunk].replace(from, to); };

// called once by gfx.js, after it has put its own fog into three's pieces and before any material is made
function install() { if (!ON) return;
  for (const k of ['physical', 'standard']) if (THREE.ShaderLib[k]) Object.assign(THREE.ShaderLib[k].uniforms, { opA: { value: OX.a }, opS: { value: OX.s }, opW: { value: OX.w }, opSea: { value: OX.sea }, opD: { value: tex }, opC: { value: net.texture } });
  // where on the thing itself a point is, in metres, so that its grain goes with it when it moves
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying vec3 vFogW;', 'varying vec3 vFogW;\n #ifdef STANDARD\n varying vec3 vOpP;\n #endif');
  C.fog_vertex = C.fog_vertex.replace('vFogW = (modelMatrix * fw).xyz;', 'vFogW = (modelMatrix * fw).xyz;\n #ifdef STANDARD\n mat4 om = modelMatrix;\n #ifdef USE_INSTANCING\n om = om * instanceMatrix;\n #endif\n vOpP = position * vec3(length(om[0].xyz), length(om[1].xyz), length(om[2].xyz));\n #endif\n');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying vec3 vFogW;', 'varying vec3 vFogW;') + `
#if defined(STANDARD) && defined(USE_FOG) && !defined(OPT)
#define OPT
 varying vec3 vOpP; uniform vec4 opA, opS, opSea; uniform vec4 opW[4]; uniform sampler2D opD, opC;
 float opIgn(vec2 p){ return fract(52.9829189 * fract(dot(p + 5.588238 * mod(opA.x, 64.), vec2(.06711056, .00583715)))); }
 // how far under water a point is (more than 0), or how far over it (less); -99 where there is none
 float opDepth(vec3 p){ float d = -99.; for (int i = 0; i < 4; i++) { vec2 q = p.xz - opW[i].xy; float f = length(q) / max(opW[i].z, .01); if (opW[i].z > 0. && f < 1.) { float e = opW[i].w - p.y; d = max(d, e > 0. ? e * smoothstep(1., .6, f) : e - 3. * smoothstep(.7, 1., f)); } } if (opSea.z > .5 && max(abs(p.x), abs(p.z)) > opSea.x) d = max(d, opSea.y - p.y); return d; }
 // the net of light, read from the one picture of it that is drawn afresh every frame: twice over, one turned against the other, so the tile does not show; the edges of its threads part a little into colours
 vec3 opNet(vec2 p, float d, vec2 gx, vec2 gy){ gx *= .93; gy *= .93; vec2 q = p * .93, sp = vec2(.004 + d * .004, 0.), u = mat2(.8, .6, -.6, .8) * p * .61 + .37; float a = textureGrad(opC, q, gx, gy).r, b = textureGrad(opC, u, gx * .66, gy * .66).r; return vec3(textureGrad(opC, q + sp, gx, gy).r, a, textureGrad(opC, q - sp, gx, gy).r) * .62 + b * .5; }
#endif`;

  // ---------- fine relief (the slopes are taken before the if: inside it they are anybody's guess along its edge, and drew a ring of sparks). Read along the axis the surface faces most; between two axes the choice is made dot by dot and evened out over the frames, so no seam shows
  if (!NO.includes('d')) C.normal_fragment_maps += `
#if defined(OPT) && !defined(WNFULL) && !defined(USE_SKINNING) && !defined(USE_ALPHATEST) && !defined(OPNONE)
  { float dist = length(vViewPosition), near = opA.z * smoothstep(${HI ? '9., 2.5' : '6., 1.8'}, dist) * smoothstep(.07, .3, roughnessFactor);
    vec3 dx = dFdx(vOpP), dy = dFdy(vOpP), sX = -dFdx(vViewPosition), sY = -dFdy(vViewPosition);
    if (near > .01) { vec3 n = abs(normalize(cross(dx, dy) + 1e-12)); n = pow(n, vec3(6.)); n /= n.x + n.y + n.z; float j = opIgn(gl_FragCoord.xy); int ax = j < n.x ? 0 : j < n.x + n.y ? 1 : 2;
      vec2 u = ax == 0 ? vOpP.zy : ax == 1 ? vOpP.xz : vOpP.xy, ux = ax == 0 ? dx.zy : ax == 1 ? dx.xz : dx.xy, uy = ax == 0 ? dy.zy : ax == 1 ? dy.xz : dy.xy;
      vec4 d1 = textureGrad(opD, u * 2.3, ux * 2.3, uy * 2.3); float cl = smoothstep(1.6, .4, dist); vec4 d2 = cl > .01 ? textureGrad(opD, u * 9.7 + .37, ux * 9.7, uy * 9.7) : vec4(.5); float bl = textureLod(opD, u * .19 + .13, 5.).a;
      vec2 g = ((d1.xy - .5) * .42 + (d2.xy - .5) * .3 * cl) * near * (1. - metalnessFactor * .45); vec2 dH = vec2(dot(g, ux), dot(g, uy));
      vec3 vn = normal, R1 = cross(sY, vn), R2 = cross(vn, sX); float det = dot(sX, R1) * faceDirection; vec3 gr = sign(det) * (dH.x * R1 + dH.y * R2); gr = abs(det) * vn + gr; if (dot(gr, gr) > 1e-24) normal = normalize(gr);
      roughnessFactor = clamp(roughnessFactor + near * ((bl - .45) * .34 + (d1.a - .5) * .1 + d1.b * .16), .05, 1.); diffuseColor.rgb *= 1. + near * ((d1.a - .45) * .16 + (d2.a - .45) * .14 * cl); } }
#endif`;

  // ---------- the sun's shadow. First what stands between is looked for, and how far off it is; the edge is as wide as that distance makes it (the sun is not a point, and the haze round it widens it)
  if (!NO.includes('s')) { const at = C.shadowmap_pars_fragment.indexOf('SHADOWMAP_TYPE_VSM'), a = C.shadowmap_pars_fragment.indexOf('float depth = texture2D( shadowMap, shadowCoord.xy ).r;', at), b = C.shadowmap_pars_fragment.indexOf('#endif', a) + 6;
    if (at < 0 || a < 0) console.warn('optics: the shadow lookup was not found'); else { const N1 = HI ? 9 : 6, N2 = HI ? 14 : 9; C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, a) + `
      #ifdef OPT
        const float ACROSS = 1. / 84., DEEP = 259.; float ph = opIgn(gl_FragCoord.xy) * 6.28318, z0 = shadowCoord.z, sum = 0., cnt = 0.;
        float look = clamp(opS.x * 14., .05, .8) * ACROSS;
        for (int i = 0; i < ${N1}; i++) { float r = sqrt((float(i) + .5) / ${N1}.), th = float(i) * 2.39996 + ph; float q = textureLod(shadowMap, shadowCoord.xy + vec2(cos(th), sin(th)) * r * look, 0.).r; if (q < z0 - r * look * .22) { sum += q; cnt += 1.; } }
        if (cnt > .5) { float gap = max(z0 - sum / cnt, 0.) * DEEP, wide = clamp(gap * opS.x, opS.y, 1.1) * ACROSS; float lit = 0.;
          for (int i = 0; i < ${N2}; i++) { float r = sqrt((float(i) + .5) / ${N2}.), th = float(i) * 2.39996 + ph * 1.7 + 1.; lit += step(z0 - r * wide * .22, textureLod(shadowMap, shadowCoord.xy + vec2(cos(th), sin(th)) * r * wide, 0.).r); } shadow = lit / ${N2}.; }
        { vec2 ed = abs(shadowCoord.xy - .5); shadow = mix(shadow, 1., smoothstep(.42, .5, max(ed.x, ed.y))); }
      #else
        { /* the close views: a lamp near the thing, its edge as wide as the light says, sixteen looks turned a little from one dot of the picture to the next */ vec2 one = max(shadowRadius, 1.) / shadowMapSize; float ph = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) * 1.2, lit = 0.; for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + .5) / 16.), th = float(i) * 2.39996 + ph; lit += step(shadowCoord.z, textureLod(shadowMap, shadowCoord.xy + vec2(cos(th), sin(th)) * r * one, 0.).r); } shadow = lit / 16.; }
      #endif
` + C.shadowmap_pars_fragment.slice(b); } }

  // ---------- light through thin things (OPSSS: its colour and how much gets through; thru() sets it), and rough things catching the sun along their edge
  if (!NO.includes('t')) { /* once, for the sun only, after the lamps have been gone through: written into RE_Direct it was copied out for every lamp in the country and made the game nine seconds slower to start */
  { const end = C.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); if (end < 0 || !C.lights_fragment_begin.includes('directionalLight = directionalLights[ i ];')) console.warn('optics: the end of the sun was not found'); else C.lights_fragment_begin = C.lights_fragment_begin.slice(0, end) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	#if defined(OPT) && !defined(OPCOAT)
	 { float nl = dot(geometryNormal, directLight.direction), nv = saturate(dot(geometryNormal, geometryViewDir)), back = saturate(-dot(geometryViewDir, directLight.direction));
	  #ifdef OPSSS
	   vec4 sc = OPSSS; float wrap = saturate((nl + .45) / 2.1025) - saturate(nl) * .4756; reflectedLight.directDiffuse += directLight.color * sc.rgb * material.diffuseColor * RECIPROCAL_PI * (max(wrap, 0.) * .8 + sc.a * (saturate(-nl) * .75 + pow(back, 5.) * 1.5));
	  #endif
	   float ed = 1. - nv; reflectedLight.directSpecular += directLight.color * RECIPROCAL_PI * opA.w * (1. - material.metalness) * smoothstep(.35, .85, material.roughness) * ed * ed * ed * (.25 + 1.6 * pow(back, 3.)) * smoothstep(-.35, .25, nl) * mix(vec3(.5), material.diffuseColor, .6) * .5; }
	#endif
#endif

` + C.lights_fragment_begin.slice(end); }
  swap('lights_physical_pars_fragment', 'reflectedLight.indirectSpecular += indirectSpecular;', `reflectedLight.indirectSpecular += indirectSpecular;
	#if defined(OPT) && !defined(OPCOAT)
	 { float ed = 1. - saturate(dot(geometryNormal, geometryViewDir)); ed *= ed; reflectedLight.indirectSpecular += cosineWeightedIrradiance * opA.w * (1. - material.metalness) * smoothstep(.4, .9, material.roughness) * ed * ed * mix(vec3(.22), material.diffuseColor, .5) * .75; }
	#endif`);
  // the sky's light on the far side of a leaf comes through it as well
  C.lights_fragment_maps += `
#if defined(OPT) && defined(OPSSS) && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
  { vec4 sc = OPSSS; reflectedLight.indirectDiffuse += getIBLIrradiance(-geometryNormal) * sc.rgb * material.diffuseColor * RECIPROCAL_PI * sc.a * .55; }
#endif`; }

  // ---------- under water
  if (!NO.includes('w')) C.aomap_fragment += `
#if defined(OPT) && !defined(OPDRY)
  { float dep = opDepth(vFogW); vec2 wgx = dFdx(vFogW.xz), wgy = dFdy(vFogW.xz); if (dep > -2.6) { float str = opSea.w * smoothstep(38., 16., length(vViewPosition)); vec3 lace = str > .01 ? opNet(dep > 0. ? vFogW.xz + dep * .3 : vFogW.xz * .8 + vec2(vFogW.y * .7, -vFogW.y * .5), max(dep, 0.), wgx, wgy) : vec3(0.);
      if (dep > 0.) { vec3 tk = exp(-dep * vec3(1.25, .62, .8)) * mix(1., .55, smoothstep(0., .1, dep)), nt = lace - .42; float fo = smoothstep(0., .22, dep) * exp(-dep * .35) * str; reflectedLight.directDiffuse *= max(1. + nt * 2.6 * fo, .25) * tk; reflectedLight.indirectDiffuse *= max(1. + nt * .85 * fo, .4) * tk; reflectedLight.directSpecular *= 0.; reflectedLight.indirectSpecular *= .15; }
      #if NUM_DIR_LIGHTS > 0
      else { float up = inverseTransformDirection(normal, viewMatrix).y; reflectedLight.indirectDiffuse += lace * directionalLights[0].color * BRDF_Lambert(material.diffuseContribution) * smoothstep(.75, -.35, up) * smoothstep(-2.6, -.05, dep) * str * .5; }
      #endif
    } }
#endif`;
}

// light comes through this material: col the colour it is on the way, k how much (a leaf 1, an ear .5, a hand .25). none(): a face or a screen that must stay as smooth as it was drawn
const num = v => { const s = String(+(+v).toFixed(3)); return s.includes('.') ? s : s + '.'; };
function thru(m, col, k) { if (!ON || !m || !m.isMeshStandardMaterial) return m; m.defines = Object.assign({}, m.defines, { OPSSS: `vec4(${col.map(num).join(',')},${num(k)})` }); m.needsUpdate = true; return m; }

// ---------- each frame. The waters are given once by whoever owns them: { x, z, r, y }
const WATERS = [];
const water = w => { WATERS.push(w); return w; };
function opticsFrame(o, renderer) { if (!ON) return; OX.a[0] = (OX.a[0] + 1) % 4096; OX.a[1] = o.t % 3600; OX.s[0] = o.wide; OX.sea[3] = o.net; let n = 0; const L = WATERS.map(w => [Math.hypot(o.x - w.x, o.z - w.z) - w.r, w]).filter(q => q[0] < 60).sort((a, b) => a[0] - b[0]); for (const [, w] of L.slice(0, 4)) { OX.w[n * 4] = w.x; OX.w[n * 4 + 1] = w.z; OX.w[n * 4 + 2] = w.r; OX.w[n * 4 + 3] = w.y; n++; } for (; n < 4; n++) OX.w[n * 4 + 2] = 0;
  if ((L.length || (OX.sea[2] && Math.max(Math.abs(o.x), Math.abs(o.z)) > OX.sea[0] - 40)) && renderer) { netM.uniforms.t.value = o.t * 0.55 % 1000; const was = renderer.getRenderTarget(); renderer.setRenderTarget(net); renderer.render(netS, netC); renderer.setRenderTarget(was); } }
export { install, OX, thru, water, WATERS, opticsFrame, ON as OPTICS };
