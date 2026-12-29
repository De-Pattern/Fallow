// The sea: one sheet of the game's own water all round the country and the island, tilted by wind and rain and by whatever touches it, as the pond is. Three places on the
// crossing where it is suddenly clear, and far down in each a dead tree bigger than any on land. Near both shores, things that stand out of the shallows.
import { stakes, pole, sign, crown } from '../world/finds.js';
import { reedIsland } from './reeds.js';
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { scene } from '../world/gfx.js';
import { NOISE, RINGS } from '../world/ground.js';
import { wavy, drop, splash } from '../world/ripples.js';
import { addObj } from '../world/things.js';
import { SEA_Y, EDGE, ISLE, DOCKS, groundH, region, depth } from '../world/land.js';
import { P } from '../game/state.js';
import { part, model, rest } from './index.js';
import { beds, BED, GLSL, VERT, sheet } from './swell.js';

// ---------- the clear places: [x, z, how far across]
const CLEAR = [[-60, 420, 70], [45, 520, 76], [-20, 615, 66]], TREES = [['drowned_tree_a', 38], ['drowned_tree_b', 30], ['drowned_tree_c', 46]];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// how clear the water is at a place: 1 over the middle of a clear place, 0 from its edge on. The boat and the ear read this too
function clearAt(x, z) { let c = 0; for (const [cx, cz, w] of CLEAR) c = Math.max(c, 1 - sm(w / 2 - 15, w / 2, Math.hypot(x - cx, z - cz))); return c; }

// ---------- the surface. A long swell, a shorter chop across it and a fine shiver, all of them growing with the wind; rain rings; and the rings of blows. It is not drawn over the old country
// (the quarry's floor is lower than the sea and dry), and in a clear place it lets the eye through and lies nearly still
// The boat keeps the sea out: the surface is one flat sheet, and stood in her like bilge up to Oliver's knees. hull: where she is and which way she lies; hullH: how high the water is on
// her at her middle, and how she tips along and across. Her breadth at that height was measured from the model
const SEAU = { hull: { value: new THREE.Vector4(1e6, 1e6, 0, 1) }, hullH: { value: new THREE.Vector3(0.16, 0, 0) }, clr: { value: CLEAR.map(c => new THREE.Vector3(c[0], c[1], c[2] / 2)) } };
const SWELL = `if(max(abs(p.x),abs(p.y))<${(EDGE - 3).toFixed(1)}) discard; { vec2 bd=p-hull.xy; if(dot(bd,bd)<9.){ float bz=bd.x*hull.z+bd.y*hull.w, bx=bd.x*hull.w-bd.y*hull.z, bh=hullH.x+bz*hullH.y-bx*hullH.z; if(abs(bx)<.41*max(0.,1.-bz*bz/4.6)+1.4*(bh-.16)) discard; } }
  float cl=clearK(p), b=bed(p), far=length(cameraPosition-vWp), dl=b+vWp.y-(${SEA_Y.toFixed(1)})+.03*(gn(p*2.6)-.5); if(dl<=0.) discard;
  s+=rings(p,gt,rainAmt*.6); float a=(.028+windAmt*.085)*(1.-.8*cl);
  mat2 m1=mat2(.848,.53,-.53,.848), m2=mat2(.485,-.875,.875,.485); vec2 q=m1*p*.31+vec2(gt*.2,gt*.08); s+=(vec2(gn(q)-gn(q+vec2(.2,0.)),gn(q)-gn(q+vec2(0.,.2)))*m1)*a*5.;
  q=m2*p*1.6+vec2(-gt*.46,gt*.31); s+=(vec2(gn(q)-gn(q+vec2(.15,0.)),gn(q)-gn(q+vec2(0.,.15)))*m2)*a*4.2;
  s+=vec2(gn(m1*p*9.-gt*.7)-.5,gn(m2*p*7.7+gt*.6+4.)-.5)*a*.8;
  s-=openSea(p,b,cl,gt,windAmt,far).yz; float froth=0.;
  if(b<1.7&&far<140.){ vec2 h0=shoreSea(p,b,gt,windAmt); float hx=shoreSea(p+vec2(.35,0.),bed(p+vec2(.35,0.)),gt,windAmt).x, hz=shoreSea(p+vec2(0.,.35),bed(p+vec2(0.,.35)),gt,windAmt).x; s-=clamp(vec2(hx-h0.x,hz-h0.x)/.35,-.35,.35)*(1.-smoothstep(60.,140.,far));
    /* froth: a broken lace where the wash ends, and some along a crest as it goes over */ vec2 w=p*3.4+vec2(gn(p*1.3+gt*.13),gn(p*1.3+7.-gt*.11))*1.8; float lace=gn(w)*.6+gn(w*2.7+3.)*.4, thin=.35+.65*gn(p*.21+3.);
    froth=smoothstep(.13,.015,dl)*smoothstep(0.,.012,dl)*smoothstep(.46,.68,lace)*thin+smoothstep(.62,.95,h0.y)*smoothstep(.75,.3,b)*smoothstep(.45,.75,lace)*.75*thin; froth*=1.-smoothstep(70.,140.,far); }
  float gz=pow(1.-clamp((cameraPosition.y-vWp.y)/max(far,.01),0.,1.),4.); diffuseColor.rgb=mix(vec3(.040,.047,.040),diffuseColor.rgb,smoothstep(0.,1.5,dl)); diffuseColor.a=mix(1.-exp(-max(dl,0.)*2.1),1.,gz*.92)*.99*smoothstep(0.,.035,dl);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.43,.41),froth*.8); diffuseColor.a=max(diffuseColor.a,froth*.75); roughnessFactor=mix(roughnessFactor,.75,froth);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.05,.052),cl); diffuseColor.a=mix(diffuseColor.a,.4,cl); roughnessFactor=mix(roughnessFactor,.02,cl);`;
const seaMat = () => wavy(new THREE.MeshStandardMaterial({ color: 0x0c1213, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.93 }), { name: 'sea', noise: NOISE, rings: RINGS, pars: GLSL + ' uniform vec4 hull; uniform vec3 hullH;', vpars: 'uniform float gt,windAmt;' + GLSL + '\n', vert: VERT, u: Object.assign(SEAU, BED), slope: SWELL });

// What is under it where the ground has gone down out of sight: the dark. Without it the eye went through the thin water by the shore, over the edge of the shelf and out into the sky beneath the world
const darkMat = () => { const m = new THREE.MeshBasicMaterial({ color: 0x0b1413 }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, BED, { clr: SEAU.clr }); sh.vertexShader = 'varying vec2 vXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vXZ=(modelMatrix*vec4(transformed,1.)).xz;'); sh.fragmentShader = 'varying vec2 vXZ;\n' + GLSL + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n if(max(abs(vXZ.x),abs(vXZ.y))<${(EDGE - 3).toFixed(1)}||clearK(vXZ)>.0) discard;`); }; m.customProgramCacheKey = () => 'isle-dark'; return m; };

// ---------- what is under a clear place. The tree is lit by nothing and hidden by no fog: it is the colour of the depth it stands in, paler toward the surface, lost toward its foot
const DEEP = new THREE.Color(0x030909), SHOAL = new THREE.Color(0x2c4644);
function deepMat() { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true }); m.onBeforeCompile = sh => { sh.uniforms.seaY = { value: SEA_Y }; sh.uniforms.cDeep = { value: DEEP }; sh.uniforms.cShoal = { value: SHOAL };
    sh.vertexShader = 'varying vec3 vWd; varying vec3 vNd;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWd=(modelMatrix*vec4(transformed,1.)).xyz; vNd=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader = 'varying vec3 vWd; varying vec3 vNd; uniform float seaY; uniform vec3 cDeep,cShoal;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'float dp=clamp((seaY-vWd.y)/42.,0.,1.); outgoingLight=mix(cShoal*(.55+.45*clamp(vNd.y*.5+.5,0.,1.)),cDeep,pow(dp,.62));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'isle-deep'; return m; }
// None of it is there for an eye that is not over the place: seen from a way off through the ordinary water it would be a dark shape with a straight edge
const UNDER = [];
function underClear(gg) { UNDER.length = 0;
  CLEAR.forEach(([x, z, w], i) => { const g = new THREE.Group(), mat = deepMat(), dark = new THREE.MeshBasicMaterial({ color: DEEP, fog: false, transparent: true }), side = new THREE.MeshBasicMaterial({ color: DEEP, fog: false, side: THREE.BackSide, transparent: true }); g.visible = false; gg.add(g); UNDER.push({ g, x, z, w, mats: [mat, dark, side] });
    const [name, h] = TREES[i], t = model(name, [h * 0.8, h, h * 0.8]); t.position.set(x, SEA_Y - 5.5 - h, z); t.rotation.y = i * 2.1; g.add(t); t.ready.then(ok => { if (ok) t.traverse(c => { if (c.isMesh) { c.material = mat; c.castShadow = c.receiveShadow = false; } }); });
    // and under the tree nothing: a floor of the depth's own colour, so that the bed's fog is not seen through the clear water
    const f = new THREE.Mesh(new THREE.CircleGeometry(w * 0.75, 40).rotateX(-Math.PI / 2), dark); f.position.set(x, SEA_Y - 7 - h, z); g.add(f); const wall = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.75, w * 0.75, h + 6.95, 40, 1, true), side); wall.position.set(x, SEA_Y - 0.05 - (h + 6.95) / 2, z); g.add(wall); }); }

// ---------- the sea itself, and a thing to touch where the walker can reach it
const SEA = { mesh: null, obj: null }, _v = new THREE.Vector3();
part({ name: 'sea', at: [0, 485], r: 1500, build(g) { const m = new THREE.Mesh(sheet(Q.name === 'low'), seaMat()); m.position.set(P.x, SEA_Y, P.z); m.frustumCulled = false; m.farKeep = 1; m.raycast = () => {}; beds(rest, Q.name === 'low'); m.renderOrder = 2; m.receiveShadow = true; g.add(m); SEA.mesh = m; { const q = SEA.dark = new THREE.Mesh(new THREE.CircleGeometry(2600, 48).rotateX(-Math.PI / 2), darkMat()); q.frustumCulled = false; q.farKeep = 1; q.raycast = () => {}; q.name = 'the dark under the sea'; g.add(q); } underClear(g);
    SEA.obj = addObj({ name: 'the sea', mat: 'earth', size: 1, pos: new THREE.Vector3(0, SEA_Y, 300), r: 1.6, water: 1, verbs: 's', far: 3.2, lookDown: 1, dyn: 1, isle: 'sea' }); },
  // the thing to touch is kept at the nearest water in front of the walker, when there is any within a pace or two
  frame() { if (SEA.mesh) { SEA.mesh.position.set(P.x, SEA_Y, P.z); SEA.dark.position.set(P.x, SEA_Y - 3.4, P.z); SEA.dark.visible = SEA.mesh.visible && P.y > SEA_Y - 1.7; } for (const u of UNDER) { const k = 1 - sm(u.w * 0.42, u.w * 0.62, Math.hypot(P.x - u.x, P.z - u.z)); u.g.visible = k > 0.01; for (const m of u.mats) m.opacity = k; } const o = SEA.obj; if (!o) return; let best = null; for (let k = 0; k < 6 && !best; k++) { const d = 0.6 + k * 0.45, x = P.x - Math.sin(P.yaw) * d, z = P.z - Math.cos(P.yaw) * d; if (depth(x, z) > 0.04) best = [x, z]; } if (best) o.pos.set(best[0], SEA_Y, best[1]); else o.pos.set(P.x, SEA_Y - 60, P.z); } });
// a blow on the sea at a place: its ring, and drops if it was hard. For oars, stones, and whatever falls in
function ring(x, z, size, hard) { if (region(x, z) !== 'sea') return false; drop(x, SEA_Y, z, size || 0.8, hard === undefined ? 0.6 : hard); if ((hard || 0) > 0.45) splash(x, SEA_Y, z, hard, size > 0.9); return true; }

// ---------- things standing out of the shallows near each shore: fence posts with a strand of wire, the top of a road sign, a pole's crossarm, a hump of reeds, the crown of a dead tree
const KINDS = [['stake_row', [2.6, 1.1, 0.3], 'wood', 0.7, 'fence posts in the water', 1.6, 2.6], ['sign_top', [0.7, 0.9, 0.1], 'metal', 0.5, 'a road sign, drowned', 1.2, 4], ['pole_top', [2.2, 3.1, 0.4], 'wood', 1.6, 'a pole standing in the sea', 2, 9], ['reed_island', [2.2, 1.5, 2.2], 'reed', 1.2, 'reeds on a hump of mud', 0.2, 1.2], ['dead_crown', [3.4, 4.2, 3.4], 'wood', 1.4, 'the top of a dead tree', 2.5, 7]];
// each kind is made three times over and shared out, turned each its own way
const MADE = {}; function standing(kind, n) { const L = MADE[kind] || (MADE[kind] = []), i = n % (kind === 'sign_top' ? 1 : 3); if (!L[i]) L[i] = kind === 'stake_row' ? stakes(i) : kind === 'pole_top' ? pole(i) : kind === 'dead_crown' ? crown(i) : 1; if (kind === 'sign_top') return sign(model('road_sign', [0.78, 0.7, null])); return L[i].clone(); }
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// places round a shore where the water is as deep as a kind wants: walked outward along rays from the land until the depth fits
function scatter(g, n, seed, cx, cz, r0, r1, keepOff) { const R = rng(seed); let made = 0; for (let tries = 0; tries < n * 14 && made < n; tries++) { const k = KINDS[Math.floor(R() * KINDS.length)], a = R() * 6.2832, want = k[5] + R() * (k[6] - k[5]); let hit = null;
    for (let r = r0; r < r1; r += 1.5) { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, d = depth(x, z); if (d >= want) { if (d < want + 3) hit = [x, z]; break; } } if (!hit) continue;
    if (keepOff.some(([x, z, d]) => Math.hypot(hit[0] - x, hit[1] - z) < d)) continue; const m = k[0] === 'reed_island' ? reedIsland(tries) : standing(k[0], made); m.position.set(hit[0], SEA_Y - 0.12, hit[1]); m.rotation.y = R() * 6.2832; m.rotation.z = (R() - 0.5) * (k[0] === 'reed_island' ? 0.02 : 0.16); g.add(m);
    addObj({ name: k[4], mat: k[2], size: k[3], pos: new THREE.Vector3(hit[0], SEA_Y + k[1][1] * 0.5, hit[1]), r: Math.max(0.5, k[1][0] * 0.4), verbs: k[2] === 'reed' ? 'srk' : 'sr', far: 3.4, mesh: m, isle: k[0] === 'reed_island' ? 'reed' : k[0] === 'sign_top' ? 'sheet steel sign' : 'stake' }); made++; } return made; }
const few = () => Q.name === 'low' ? 0.45 : 1;
part({ name: 'shallows-main', at: [0, 0], r: 330, build(g) { scatter(g, Math.round(60 * few()), 4101, 0, 0, 250, 450, [[DOCKS.main[0], DOCKS.main[1] + 6, 16]]); } });
part({ name: 'shallows-isle', at: [ISLE.x, ISLE.z], r: 320, build(g) { scatter(g, Math.round(60 * few()), 9203, ISLE.x, ISLE.z, 230, 330, [[DOCKS.isle[0], DOCKS.isle[1] - 6, 16]]); } });

export { CLEAR, clearAt, ring, SEA, SEAU };
