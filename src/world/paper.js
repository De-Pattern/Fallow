// Wallpaper, drawn here: a damask of leaves and buds in a half-drop repeat, and a striped paper with small sprays between. Printed on a wall of plaster: where the damp has had it the
// paper is gone, its torn edge standing a little off the wall with a pale core, the plaster under it, and in the worst places the laths. peelAt says where, so that strips that
// still hang (made things, see trim.js) can hang from the edges the picture really has.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { TEXS } from './assets.js';
import { SM } from './gfx.js';
import { worn, blotch } from './worn.js';

const S = Q.name === 'high' ? 1024 : 512, cache = new Map();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texOf = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
let sd = 777; const rn = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
// one motif, its right half drawn and mirrored: a tall bud held in curling leaves. In a space 1 wide (-.5 to .5) and 1 high, y down
function motif(g, fill) { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath();
    g.moveTo(0, -0.46); g.bezierCurveTo(0.07, -0.4, 0.13, -0.33, 0.1, -0.24); g.bezierCurveTo(0.085, -0.19, 0.05, -0.17, 0, -0.16); g.closePath();
    g.moveTo(0, -0.12); g.bezierCurveTo(0.12, -0.16, 0.17, -0.27, 0.26, -0.3); g.bezierCurveTo(0.36, -0.31, 0.38, -0.2, 0.3, -0.17); g.bezierCurveTo(0.33, -0.22, 0.27, -0.25, 0.23, -0.2); g.bezierCurveTo(0.17, -0.1, 0.1, -0.04, 0, -0.04); g.closePath();
    g.moveTo(0.03, 0.0); g.bezierCurveTo(0.17, -0.05, 0.3, -0.06, 0.4, 0.04); g.bezierCurveTo(0.47, 0.13, 0.38, 0.22, 0.31, 0.16); g.bezierCurveTo(0.37, 0.16, 0.38, 0.08, 0.3, 0.05); g.bezierCurveTo(0.2, 0.03, 0.1, 0.06, 0.03, 0.12); g.closePath();
    g.moveTo(0, 0.14); g.bezierCurveTo(0.1, 0.12, 0.19, 0.17, 0.2, 0.26); g.bezierCurveTo(0.2, 0.34, 0.1, 0.36, 0.09, 0.29); g.bezierCurveTo(0.13, 0.31, 0.15, 0.25, 0.11, 0.22); g.bezierCurveTo(0.07, 0.2, 0.03, 0.22, 0, 0.26); g.closePath();
    g.moveTo(0, 0.3); g.bezierCurveTo(0.05, 0.34, 0.05, 0.42, 0, 0.49); g.closePath(); g.fillStyle = fill; g.fill(); g.restore(); }
  g.strokeStyle = fill; g.lineWidth = 0.012; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.48); g.bezierCurveTo(s * 0.3, 0.42, s * 0.46, 0.3, s * 0.49, 0.02); g.stroke(); g.beginPath(); g.moveTo(0, -0.48); g.bezierCurveTo(s * 0.26, -0.42, s * 0.44, -0.3, s * 0.49, 0.02); g.stroke(); for (let k = 0; k < 5; k++) { const t = k / 5, x = s * (0.12 + 0.34 * t), y = 0.455 - 0.3 * t * t; g.beginPath(); g.ellipse(x, y, 0.028, 0.011, s * -0.7, 0, 7); g.fill(); } } }
// kinds: ground, print, second print
const KIND = { damask: ['#7d7a62', '#5b5b47', '#9a9474'], rose: ['#8f8272', '#6e5a52', '#a59a86'], grey: ['#7c8480', '#5e6864', '#949b95'], cream: ['#d8cfba', '#b3a78c', '#ebe3d0'] };
function pictures(kind) { if (cache.has(kind)) return cache.get(kind); const [bg, fg, hi] = KIND[kind], c = canvas(S, S), g = c.getContext('2d'), r = canvas(S / 2, S / 2), gr = r.getContext('2d'), n = 2; g.fillStyle = bg; g.fillRect(0, 0, S, S); gr.fillStyle = 'rgb(255,205,0)'; gr.fillRect(0, 0, S, S);
  const each = (ctx, sz, fn) => { const w = sz / n; for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) { ctx.save(); ctx.translate((i + 0.5) * w, (j + 0.5 + (i & 1 ? 0.5 : 0)) * w); ctx.scale(w, w); fn(ctx); ctx.restore(); } };
  if (kind === 'rose') { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(60,44,38,.16)' : 'rgba(220,208,186,.10)'; g.fillRect(i * S / 8, 0, S / 16, S); g.fillStyle = hi; g.globalAlpha = 0.5; g.fillRect(i * S / 8 + S / 16 - 1, 0, 2, S); g.globalAlpha = 1; }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const x = (i + 0.75) * S / 8, y = (j + (i % 2) * 0.5 + 0.3) * S / 6, k = S / 1024; for (const [dx, dy, a] of [[-16, 10, -0.6], [15, 14, 0.7], [-9, 30, -0.4], [11, 38, 0.5]]) { g.fillStyle = '#5b6049'; g.beginPath(); g.ellipse(x + dx * k, (y + dy * k) % S, 12 * k, 5 * k, a, 0, 7); g.fill(); } g.strokeStyle = '#4d523e'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 7 * k, y + 30 * k, x - 3 * k, y + 58 * k); g.stroke(); for (let q = 0; q < 6; q++) { g.fillStyle = q < 3 ? '#7a4a44' : '#94655c'; g.beginPath(); g.arc(x + Math.cos(q * 1.9) * (9 - q) * k, y + Math.sin(q * 1.9) * (9 - q) * k, (10 - q) * k, 0, 7); g.fill(); } } }
  else { each(g, S, q => { motif(q, fg); q.scale(0.93, 0.93); q.globalAlpha = 0.35; motif(q, hi); }); each(gr, S / 2, q => motif(q, 'rgb(255,120,0)')); }
  // the print worn, foxed, a seam where two widths meet
  for (let i = 0; i < 9000; i++) { g.fillStyle = rn() < 0.5 ? 'rgba(40,34,24,.10)' : 'rgba(230,220,196,.09)'; g.fillRect(rn() * S, rn() * S, 1 + rn() * 3, 1 + rn() * 2); } for (let i = 0; i < 60; i++) { const x = rn() * S, y = rn() * S, q = 2 + rn() * 7; g.fillStyle = `rgba(96,66,34,${0.06 + rn() * 0.14})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } g.fillStyle = 'rgba(30,26,18,.34)'; g.fillRect(0, 0, 1.6, S); g.fillStyle = 'rgba(230,222,200,.2)'; g.fillRect(2, 0, 1.4, S);
  const o = { map: texOf(c, 1), rough: texOf(r) }; cache.set(kind, o); return o; }
const WIDE = 1.06; // metres of wall to one picture: two widths of paper
// how torn the paper is at u along the wall and h above its floor, H the room's height, seed the wall's own; over about 0.5 it is gone. The same sum as in the material
const peelAt = (u, h, H, seed, k) => { const a = blotch(u * 0.19 + seed, h * 0.23 + seed * 0.7, 0), b = blotch(u * 0.83 + seed, h * 0.61, 2), foot = Math.exp(-h * 2.4), top = Math.exp(-(H - h) * 1.5); return (a * 0.62 + b * 0.26 + foot * 0.16 + top * 0.2) * k; };
// kind; o.peel: how much is gone (1 a good deal), o.H the room's height, o.y its floor, o.seed
function wallpaper(kind, o) { o = Object.assign({ peel: 1, H: 3, y: 0, seed: 0.13 }, o); const t = pictures(kind), P = TEXS.damaged_plaster, m = SM({ map: t.map, roughnessMap: t.rough, roughness: 1, metalness: 0, side: o.side || THREE.FrontSide }); m.userData.peel = o; m.userData.pk = peelAt;
  m.onBeforeCompile = sh => { sh.uniforms.ppT = { value: P.map }; sh.uniforms.ppN = { value: P.nor }; sh.uniforms.ppK = { value: new THREE.Vector4(o.y, o.H, o.seed, o.peel) };
    sh.fragmentShader = 'uniform sampler2D ppT, ppN; uniform vec4 ppK; float ppO = 0., ppE = 0.; vec3 ppM = vec3(0.);\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 wn = abs(normalize(cross(dFdx(vFogW), dFdy(vFogW)))); float uu = wn.x > wn.z ? vFogW.z : vFogW.x, h = vFogW.y - ppK.x; float a = texture2D(wnT, vec2(uu * .19 + ppK.z, h * .23 + ppK.z * .7)).r, b = texture2D(wnT, vec2(uu * .83 + ppK.z, h * .61)).b; float t = (a * .62 + b * .26 + exp(-h * 2.4) * .16 + exp(-(ppK.y - h) * 1.5) * .2) * ppK.w;
        t += (texture2D(wnT, vec2(uu, h) * 3.1).b - .5) * .035; float w = max(fwidth(t), .002); ppO = smoothstep(.5 - w, .5 + w, t); ppE = smoothstep(.055, .0, abs(t - .49)) * (1. - ppO);
        vec2 pu = vec2(uu, h) * .55; vec3 pl = texture2D(ppT, pu).rgb; pl = mix(pl, vec3(dot(pl, vec3(.4, .4, .2))), .45) * vec3(.92, .9, .84);
        // the worst places: laths, a finger apart, dark between
        float deep = smoothstep(.60, .612, t + (texture2D(wnT, vec2(uu * 2.3, h * 2.1)).r - .5) * .05); float ly = fract(h / .042), lth = smoothstep(.0, .06, ly) * smoothstep(.80, .74, ly); vec3 lath = mix(vec3(.012, .01, .008), vec3(.17, .125, .082) * (.6 + .8 * texture2D(wnT, vec2(uu * .4, floor(h / .042) * .173)).a), lth); pl = mix(pl, lath, deep); ppM = vec3(deep, lth, ly);
        vec3 paper = diffuseColor.rgb; paper = mix(paper, vec3(.52, .47, .37), smoothstep(.02, .0, abs(t - .487)) * .75); paper *= mix(.72, 1., smoothstep(.30, .47, abs(t - .5) + .32)); pl *= mix(1., .55, smoothstep(.055, .0, t - .5)); diffuseColor.rgb = mix(paper, pl, ppO); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .93, ppO);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 N0 = normalize(cross(dFdx(vFogW), dFdy(vFogW))); if (dot(N0, cameraPosition - vFogW) < 0.) N0 = -N0; vec3 T = abs(N0.x) > abs(N0.z) ? vec3(0., 0., 1.) : vec3(1., 0., 0.); vec2 pn = (texture2D(ppN, vec2(abs(N0.x) > abs(N0.z) ? vFogW.z : vFogW.x, vFogW.y - ppK.x) * .55).xy - .5) * 1.6 * ppO * (1. - ppM.x); float up = ppM.x * (ppM.z < .1 ? 1. : ppM.z > .7 ? -1. : 0.) * .8; float ee = ppE * .9; vec3 gr = T * pn.x + vec3(0., pn.y + up + ee, 0.); normal = normalize(normal + (viewMatrix * vec4(gr, 0.)).xyz); }`); };
  m.customProgramCacheKey = () => 'paper'; return worn(m, { grime: 0.75, wear: 0, dust: 0, stain: 0.6, nrm: 0.25 }); }
export { pictures, wallpaper, peelAt, WIDE };
