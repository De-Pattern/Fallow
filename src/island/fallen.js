// Leaves that have come down, as the ground has them. Where they gather is worked out once for the whole town (AU.map: 0..1 by place): thick in the gutters, along walls and round the feet of trees, thin on
// the crown of a road where wheels and wind clear it. The street's surfaces and the lawns' lay them from that: real outlines out of leafart.js, scattered a layer at a time, each with its own size, turn and
// colour, and under the thickest of them the brown mash they become. The same numbers tell the loose ones where to lie and the walker's feet what they are in (autumn.js).
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { fbm } from '../core/util.js';
import { U } from '../world/uniforms.js';
import * as L from './layout.js';
import { leaves } from './leafart.js';

const LOW = Q.name === 'low', HIGH = Q.name === 'high', X0 = -198, Z0 = 706, X1 = 198, Z1 = 868, W = LOW ? 792 : 1320, H = Math.round(W * (Z1 - Z0) / (X1 - X0)), D = new Uint8Array(W * H);
const tx = new THREE.DataTexture(D, W, H, THREE.RedFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.unpackAlignment = 1; tx.needsUpdate = true;
// k: x how much of what the map says is lying there, y the season, z how far leaves have turned
const AU = { k: { value: new THREE.Vector3(0, 0, 0) }, map: { value: tx }, leaf: { value: null }, at: { value: new THREE.Vector4(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0)) }, made: 0 };
const cl = x => Math.max(0, Math.min(1, x));
const thickAt = (x, z) => { const u = (x - X0) / (X1 - X0) * W - 0.5, v = (z - Z0) / (Z1 - Z0) * H - 0.5; if (u < 0 || v < 0 || u >= W - 1 || v >= H - 1) return 0; const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * W + i; return ((D[k] * (1 - f) + D[k + 1] * f) * (1 - g) + (D[k + W] * (1 - f) + D[k + W + 1] * f) * g) / 255; };
// trees: [{ x, z, s, keep }]
const inset = 0.45, WALLS = L.LOTS.map(l => l.rect).concat([L.SCHOOL.rect, L.OFFICE.rect]).map(r => [r[0] + inset, r[1] + inset, r[2] - inset, r[3] - inset]);
async function gather(trees, rest) { const wd = U.windDir.value, CX = 8, bins = new Map(), bin = (a, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / CX); i <= Math.floor(x1 / CX); i++) for (let j = Math.floor(z0 / CX); j <= Math.floor(z1 / CX); j++) { const k = i * 4096 + j; if (!bins.has(k)) bins.set(k, [[], []]); bins.get(k)[a[0]].push(a[1]); } };
  for (const t of trees) bin([0, t], t.x - 9, t.z - 9, t.x + 9, t.z + 9); for (const r of WALLS) bin([1, r], r[0] - 1.6, r[1] - 1.6, r[2] + 1.6, r[3] + 1.6);
  for (let j = 0; j < H; j++) { const z = Z0 + (j + 0.5) / H * (Z1 - Z0); for (let i = 0; i < W; i++) { const x = X0 + (i + 0.5) / W * (X1 - X0), r = L.roadDist(x, z), d = r.d, lump = fbm(x * 0.42 + 9, z * 0.42, 2), clump = fbm(x * 0.09, z * 0.09 + 40, 2); let v;
      if (d < 0) v = 1.05 * Math.exp(-Math.pow(-d / (0.3 + 0.85 * lump * (0.4 + clump)), 1.5)) * (0.4 + 1.05 * clump) + 0.06 + 0.07 * lump + 0.14 * Math.exp(d / 0.9); else if (d < L.PAVE) v = 0.13 + 0.2 * lump + 0.42 * Math.exp(-(L.PAVE - d) / 0.28) * (0.4 + clump); else v = 0.2 + 0.28 * lump + 0.3 * Math.exp(-(d - L.PAVE) / 0.5);
      const b = bins.get(Math.floor(x / CX) * 4096 + Math.floor(z / CX)); if (b) { for (const t of b[0]) { const s = t.s, a = Math.hypot(x - t.x - wd.x * 1.1, z - t.z - wd.y * 1.1), f = Math.hypot(x - t.x, z - t.z); if (a < 9) v += (0.55 * Math.exp(-Math.pow(a / (3.6 * s), 2)) * (0.55 + 0.9 * lump) + 0.7 * Math.exp(-Math.max(0, f - 0.25) / 0.42)) * (0.6 + 0.4 * Math.min(1, (t.keep || 0) * 2)) * (d < -0.7 ? 0.5 : 1); }
        for (const q of b[1]) { const ex = Math.max(q[0] - x, x - q[2]), ez = Math.max(q[1] - z, z - q[3]), e = Math.max(ex, ez); if (e < 0) { v = 0; break; } const w = ex > 0 && ez > 0 ? Math.hypot(ex, ez) : e; v += 0.75 * Math.exp(-w / 0.3) * (0.35 + 1.1 * clump); } }
      D[j * W + i] = 255 * cl(v) * cl(Math.min(i, j, W - 1 - i, H - 1 - j) / 24); } if (!(j & 3)) await rest(); } tx.needsUpdate = true; AU.made++; }

// auLay(p, eye): p the place on the ground, eye how far off it is seen. Leaves how much of the ground is leaf (auC), its colour (auCl), how high it stands (auHt), how dark the ground is made round it (auS)
const LAY = LOW ? 2 : HIGH ? 5 : 4;
const FALLEN = `uniform sampler2D auL, auM; uniform vec4 auR; uniform vec3 auK; float auC=0., auHt=0., auS=0.; vec3 auCl=vec3(0.);
  vec4 auH4(vec2 p){ vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
  float auD(vec2 p){ return textureLod(auM,(p-auR.xy)*auR.zw,0.).r; }
  // what a dead leaf is: rust, tan, brown, ochre, now and then one still yellow or nearly black
  vec3 auPal(float a, float b){ vec3 c=mix(vec3(.225,.085,.036),vec3(.27,.145,.06),b); c=mix(c,vec3(.145,.082,.046),step(.34,a)); c=mix(c,vec3(.25,.175,.075)*(.7+.4*b),step(.62,a)); c=mix(c,vec3(.17,.055,.032),step(.8,a)); return mix(c,vec3(.075,.05,.034),step(.92,a)); }
  void auLay(vec2 w, float eye, float wet){ vec2 gx=dFdx(w), gy=dFdy(w); float k=auK.x; if(k<=.004) return; float m0=auD(w); if(m0*k<.02) return;
    float far=smoothstep(${HIGH ? '16.,34.' : '10.,22.'},eye), thick=smoothstep(.45,.95,m0*k*1.15); float n1=gN(w*3.1), n2=gN(w*13.+4.);
    // what is under the top ones where they lie deep: the same, broken down
    if(thick>0.){ float n3=gN(w*47.+9.), n4=gN(w*vec2(90.,60.)); auC=smoothstep(.3,.7,thick+(n1-.5)*.5+(n2-.5)*.45+(n3-.5)*.4)*.92; auCl=mix(vec3(.03,.021,.015),vec3(.105,.062,.035),n3*.55+n4*.45)*(.7+.6*n2); auHt=.004*n2+.004*thick; auS=thick*.5; }
    if(far<1.) for(int i=0;i<${LAY};i++){ float fi=float(i), cell=${LOW ? '.21' : '.172'}+.017*fi; vec2 rw=mat2(cos(fi*1.1),sin(fi*1.1),-sin(fi*1.1),cos(fi*1.1))*w, q=rw/cell+fi*vec2(17.31,9.17), n=floor(q), f=q-n-.5; vec4 h=auH4(n+fi*37.); vec2 cw=(n+.5-fi*vec2(17.31,9.17))*cell; cw=vec2(dot(cw,vec2(cos(fi*1.1),sin(fi*1.1))),dot(cw,vec2(-sin(fi*1.1),cos(fi*1.1)))); 
      float dn=auD(cw)*k; if(h.x>dn*${LOW ? '1.8' : '1.45'}-.01) continue; vec4 g=auH4(n+fi*11.+91.); float sz=.54+.2*g.x, a=h.y*6.2832; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a))/sz; vec2 p=r*(f-(h.zw-.5)*.3)+.5; if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) continue;
      vec2 id=floor(g.yz*4.); mat2 rr=mat2(cos(fi*1.1),sin(fi*1.1),-sin(fi*1.1),cos(fi*1.1)); vec4 t=textureGrad(auL,(id+p)*.25,r*(rr*gx)/cell*.25,r*(rr*gy)/cell*.25);
      // under it, a little to one side, it is dark
      auS=max(auS,.75*textureGrad(auL,(id+clamp(p+r*vec2(.05,.035),0.,1.))*.25,r*(rr*gx)/cell*.4,r*(rr*gy)/cell*.4).a); vec3 c=auPal(fract(g.w*7.3),h.z)*(.35+1.3*t.r)*(.72+.5*g.w); c=mix(c,vec3(.085,.054,.034)*(.5+t.r),t.g*.55); float up=smoothstep(.25,.65,t.a)*(1.-far); auCl=mix(auCl,c,up/max(up+auC*(1.-up),.001)); auC=up+auC*(1.-up); auHt=mix(auHt,.004+.0032*t.b+.002*fi*thick,up); }
    // far off, no one leaf can be told: only how much of the ground they hide
    if(far>0.){ float cv=1.-exp(-m0*k*(1.3+1.4*n1)); cv=smoothstep(.0,.9,cv+(n2-.5)*.25*(1.-smoothstep(30.,60.,eye))); vec3 c=mix(vec3(.17,.09,.043),vec3(.12,.072,.041),n1); auCl=mix(auCl,c,far*cv/max(far*cv+auC,.001)); auC=mix(auC,cv,far); auS=mix(auS,cv*.4,far); }
    auCl*=mix(1.,.72,wet); }`;
const give = sh => { if (!AU.leaf.value) AU.leaf.value = leaves(); sh.uniforms.auL = AU.leaf; sh.uniforms.auM = AU.map; sh.uniforms.auR = AU.at; sh.uniforms.auK = AU.k; };
// the lawns and verges, whose ground is the country's own (ground.js): leaves on top of it, under the grass
const done = new WeakSet(); function leafy(m) { if (!m || done.has(m) || !m.isMeshStandardMaterial) return m; done.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); const at = 'diffuseColor.rgb=col*mix(1.,gAo,.7); }'; if (!sh.fragmentShader.includes(at)) return; give(sh);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', FALLEN.replace(/\bgN\(/g, 'gn(') + '\nvoid main() {').replace(at, at + `\n { auLay(vWp.xz,length(vWp-cameraPosition),wet); float on=auC*(1.-snowAmt)*smoothstep(.4,.7,vNw.y); diffuseColor.rgb*=1.-.45*auS*(1.-on); diffuseColor.rgb=mix(diffuseColor.rgb,auCl,on); gRough=mix(gRough,mix(.8,.42,wet),on); gPud*=1.-on; }`); }; m.customProgramCacheKey = () => key + '|fallen'; m.needsUpdate = true; return m; }
export { AU, FALLEN, gather, thickAt, give, leafy, WALLS };
