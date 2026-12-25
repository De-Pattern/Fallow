// The snow on the floor of the Pale, as a thing with a shape. Wind has cut it: sastrugi, tongues of hard snow with a blunt nose to the wind and a long tail, of every size from a hand to a door; between them
// the ice is swept bare. And it has banked against whatever stands: a ramp to windward with a scour close in, a long tail behind. Three things make it: a picture of the cut snow, worked out once
// on the graphics card (sastrugi: which way it slopes, how high, how it is worn) and laid down at two sizes along a line that wanders, so that no tile is seen; a map of the drifts, stamped from
// where things stand (drifts); and a fine piece of ground that goes with the walker (patch), lifted by the two, so that near the eye the relief is there and not only painted.
// Nothing that is played moves for it: where something small lies on the floor, where the way is trodden, and where the walker's own feet have been, the snow is pressed to the floor's old height.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { renderer } from '../world/gfx.js';
import { NORTH as N, groundH, poolEdge } from '../world/land.js';
import { colliders, objs } from '../world/things.js';
import { GROUND } from '../world/assets.js';
import { fbm, clamp, sstep } from '../core/util.js';

const LOW = Q.name === 'low', HIGH = Q.name === 'high', W = 560, WIND = (() => { const x = -0.932, z = -0.362, l = Math.hypot(x, z); return [x / l, z / l]; })();
const SN = { tex: null, drift: null, dd: null, D: LOW ? 1024 : 2048, trod: null, td: null, prints: [], base: null, on: true, U: { nSas: { value: null }, nDrift: { value: null }, nTrod: { value: null }, nBase: { value: null }, nGrain: { value: null }, nGrN: { value: null }, nEye: { value: new THREE.Vector4(0, 0, 0, 0) }, nIn: { value: 0 }, nGust: { value: 0 }, nBlow: { value: 0 } } };

// ---------- the cut snow, 14 m of it along the wind and 14 across; it joins with itself at every edge
const TILE = 14, SAS = `varying vec2 vUv; float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y); } vec2 h2(vec2 p){ return vec2(h1(p),h1(p+57.3)); }
float pn(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+vec2(1,1),n)),f.x),f.y); }
// tongues: nx of them along, ny across. The highest there is at a place
float tongues(vec2 u,float nx,float ny,float sd){ vec2 g=u*vec2(nx,ny), c=floor(g); float h=0.; for(int i=-2;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 id=c+vec2(i,j), k=mod(id,vec2(nx,ny))+sd; vec2 r=h2(k), q=h2(k+113.); vec2 d=g-(id+vec2(r.x*.95,.5+(r.y-.5)*1.1)); d.y+=d.x*(q.y-.5)*.55; float len=.55+1.35*q.x, s=d.x/len; if(s<0.||s>1.) continue; float bend=(r.x-.5)*.5*s*s, hw=(.20+.34*q.y)*(.38+.62*smoothstep(0.,.45,s))*(1.-.35*s), t=abs(d.y-bend)/hw; float nose=smoothstep(0.,.055+.05*r.y,s), top=nose*pow(1.-s,.75)*(1.-smoothstep(.62,1.,t)); h=max(h,top*(.45+.55*q.x)); } return h; }
float hgt(vec2 u){ vec2 w=vec2(pn(u*9.,9.)-.5,pn(u*9.+vec2(4.),9.)-.5)*.022+vec2(pn(u*31.,31.)-.5,pn(u*31.+7.,31.)-.5)*.0052; vec2 v=u+w; float big=tongues(v,5.,13.,3.), mid=tongues(v,11.,31.,41.), sml=tongues(v,24.,71.,87.), patchy=smoothstep(.25,.75,pn(u*7.+3.,7.));
  float h=big*.125+mid*mix(.062,.03,big)+sml*.022*(.35+.65*patchy)+.05*pn(u*5.,5.)+.018*pn(u*19.,19.);
  // hard snow lies in sheets, and is worn through them one after another: small steps
  float st=.021, f=h/st, e=fract(f); h=mix(h,(floor(f)+smoothstep(.30,.92,e))*st,.52);
  h+=.0040*pn(u*vec2(140.),140.)+.0021*pn(u*vec2(330.),330.); return h; }`;
const quadV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
async function sastrugi(warmed, rest) { const n = LOW ? 512 : HIGH ? 2048 : 1024, mk = o => new THREE.WebGLRenderTarget(n, n, Object.assign({ depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, o)), a = mk({ type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), b = SN.rt || (SN.rt = mk({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: LOW ? 2 : 8 }));
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const A = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: quadV, fragmentShader: SAS + ' void main(){ gl_FragColor=vec4(hgt(vUv),0.,0.,1.); }' });
  // slope along and across (a rise of one in one is the end of the scale), height over 0.26 m, and how much of the sky a point sees among its neighbours
  const B = new THREE.ShaderMaterial({ uniforms: { t: { value: a.texture } }, depthTest: false, depthWrite: false, vertexShader: quadV, fragmentShader: `varying vec2 vUv; uniform sampler2D t; const float n=${n}.; float H(vec2 o){ return texture2D(t,fract(vUv+o/n)).r; } void main(){ float h=H(vec2(0.)), k=n/${TILE}.; vec2 s=vec2(H(vec2(1.,0.))-H(vec2(-1.,0.)),H(vec2(0.,1.))-H(vec2(0.,-1.)))*.5*k; float o=0.; for(int i=0;i<16;i++){ float a=float(i)*2.4, r=(1.+float(i)*.9)*n/1024.; o+=max(0.,(H(vec2(cos(a),sin(a))*r)-h)*k/r-.05); } gl_FragColor=vec4(clamp(s*.5+.5,0.,1.),h/.26,exp(-o*.16)); }` });
  q.material = A; await warmed(sc); q.material = B; await warmed(sc); await rest(); const now = renderer.getRenderTarget();
  q.material = A; renderer.setRenderTarget(a); renderer.render(sc, cam); q.material = B; renderer.setRenderTarget(b); renderer.render(sc, cam); renderer.setRenderTarget(now); a.dispose(); A.dispose(); B.dispose(); q.geometry.dispose(); SN.U.nSas.value = b.texture; }

// ---------- the drifts. R: how high the snow has banked (0.6 m at most); G: how much of its own relief the snow may have there (none where something small lies); B: the track up to the station; A: the dark at the foot of things
const px = v => (v / W + 0.5) * SN.D, stamp = (x, z, r, f) => { const D = SN.D, d = SN.dd, i0 = Math.max(0, Math.floor(px(x - r))), i1 = Math.min(D - 1, Math.ceil(px(x + r))), j0 = Math.max(0, Math.floor(px(z - r))), j1 = Math.min(D - 1, Math.ceil(px(z + r))); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(d, (j * D + i) * 4, ((i + 0.5) / D - 0.5) * W - x, ((j + 0.5) / D - 0.5) * W - z); };
const quiet = (x, z, r0, r1) => stamp(x - N.x, z - N.z, r1, (d, k, dx, dz) => { const s = sstep(r0, r1, Math.hypot(dx, dz)); d[k + 1] = Math.min(d[k + 1], s * 255); d[k] *= s; });
// one thing standing: x, z, how wide it is, how much it catches
function bank(x, z, r, k) { const R = r * 2 + 1.6 + 5.5 * Math.min(1.6, r), hs = clamp(0.10 + 0.34 * r, 0.10, 0.46) * k, sd = x * 1.3 + z * 0.7; stamp(x - N.x, z - N.z, R, (d, q, dx, dz) => { const s = dx * WIND[0] + dz * WIND[1], t = dx * WIND[1] - dz * WIND[0], l = Math.hypot(dx, dz) - r * 0.8; if (l < -0.4 * r) return; const tail = 1.2 + 4.4 * Math.min(1.7, r + 0.15), wd = (r + 0.22) * (1.12 - 0.55 * clamp(s / tail, 0, 1)) + 0.10 * Math.sin(s * 1.9 + sd), lee = s > 0 ? Math.pow(clamp(1 - s / tail, 0, 1), 0.85) * (1 - sstep(wd * 0.35, wd * 1.25, Math.abs(t))) * sstep(-0.1, 0.35, l) : 0;
    const up = s < 0.3 ? Math.exp(-Math.pow((l - 0.42 - 0.25 * r) / (0.32 + 0.3 * r), 2)) * (0.45 + 0.35 * Math.sin(t * 2.3 + sd)) * sstep(0.5, -0.4, s) : 0, foot = Math.exp(-Math.max(0, l) * 5) * 0.35, h = hs * Math.max(lee, up * 0.75, foot); d[q] = Math.max(d[q], clamp(h / 0.6, 0, 1) * 255); d[q + 3] = Math.max(d[q + 3], 255 * Math.exp(-Math.max(0, l) * 4.5) * 0.8); }); }
// a wall of ice: along its foot the snow lies in a long low slope
const foot = (x, z, r) => stamp(x - N.x, z - N.z, r + 4.6, (d, q, dx, dz) => { const l = Math.hypot(dx, dz) - r, n = fbm((x + dx) * 0.45, (z + dz) * 0.45, 2); const h = 0.52 * (0.45 + 1.1 * n) * (1 - sstep(-0.4, 1.9 + 2.6 * n, l)); d[q] = Math.max(d[q], clamp(h / 0.6, 0, 1) * 255); });
// holes: [{x, z, s, k}] the breathing holes, whose own skirts of snow run out over the floor; trails, near: what else must stay as it was
async function drifts(o, rest) { const D = SN.D; if (!SN.dd) SN.dd = new Uint8Array(D * D * 4); const d = SN.dd; for (let i = 0; i < d.length; i += 4) { d[i] = 0; d[i + 1] = 255; d[i + 2] = 0; d[i + 3] = 0; }
  const mine = colliders.filter(c => c.r !== undefined && c.x !== undefined && Math.hypot(c.x - N.x, c.z - N.z) < 262); for (const c of mine) if (c.r > 2.6) { foot(c.x, c.z, c.r); if (rest) await rest(); } for (const c of mine) if (c.r <= 2.6 && c.r > 0.12) bank(c.x, c.z, c.r, 1); if (rest) await rest(); for (const b of o.also || []) bank(b[0], b[1], b[2], b[3] || 1);
  // the way itself is kept: trodden, blown over a little
  for (const L of o.trails || []) for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5); for (let k = 0; k < n; k++) stamp(ax + (bx - ax) * k / n - N.x, az + (bz - az) * k / n - N.z, 1.9, (d, q, dx, dz) => { const s = 0.3 + 0.7 * sstep(0.5, 1.9, Math.hypot(dx, dz)); d[q + 1] = Math.min(d[q + 1], s * 255); d[q] = Math.min(d[q], (0.25 + 0.75 * s) * 255); }); }
  for (const h of o.holes || []) quiet(h.x, h.z, (h.k === 'd' ? 4.4 : h.k === 'a' ? 3.0 : 2.2) * h.s, (h.k === 'd' ? 6.6 : h.k === 'a' ? 4.6 : 3.6) * h.s); for (const [x, z, a, b] of o.near || []) quiet(x, z, a, b);
  // whatever small thing lies on the floor to be picked up or struck
  for (const q of objs) { if (!q.pos || q.pos.z > -1200 || q.dyn) continue; const gy = q.pos.y - groundH(q.pos.x, q.pos.z); if (gy < 0.22 && (q.size || 1) < 0.9) quiet(q.pos.x, q.pos.z, 0.45 + (q.r || 0.3), 1.2 + (q.r || 0.3)); }
  // the edge of the pool: its lip of ice is swept, and in the water there is no snow
  { const p = N.pool, D2 = SN.D; for (let j = Math.floor(px(p.z - N.z - 22)); j < Math.min(D2, px(p.z - N.z + 34)); j++) for (let i = Math.floor(px(p.x - N.x - 26)); i < px(p.x - N.x + 26); i++) { const x = N.x + ((i + 0.5) / D2 - 0.5) * W, z = N.z + ((j + 0.5) / D2 - 0.5) * W, s = sstep(1.2, 4.5, poolEdge(x, z)), k = (j * D2 + i) * 4; d[k + 1] = Math.min(d[k + 1], s * 255); d[k] *= s; } }
  if (o.track) for (let i = 1; i < o.track.length; i++) { const [ax, az] = o.track[i - 1], [bx, bz] = o.track[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4); for (let k = 0; k < n; k++) stamp(ax + (bx - ax) * k / n, az + (bz - az) * k / n, 3, (d, q, dx, dz) => { const L = Math.hypot(bx - ax, bz - az), t = Math.abs(dx * (bz - az) / L - dz * (bx - ax) / L), v = Math.max(0.35 * (1 - sstep(1.2, 2.6, t)), 1 - sstep(0.12, 0.42, Math.abs(t - 1.1))); d[q + 2] = Math.max(d[q + 2], v * 255); }); }
  if (!SN.drift) { const t = SN.drift = new THREE.DataTexture(d, D, D, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; SN.U.nDrift.value = t; } SN.drift.needsUpdate = true; SN.stamped = (SN.stamped || 0) + 1; }

// ---------- where the walker has just been: 32 m that wrap round, pressed flat a boot at a time
const TD = 256, TW = 32;
function press(x, z) { if (!SN.td) { SN.td = new Uint8Array(TD * TD).fill(0); const t = SN.trod = new THREE.DataTexture(SN.td, TD, TD, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; SN.U.nTrod.value = t; t.needsUpdate = true; if (x === undefined) return; } if (x === undefined) return; SN.prints.push([x, z]); if (SN.prints.length > 90) SN.prints.shift(); const d = SN.td; d.fill(0); for (const [a, b] of SN.prints) { if (Math.abs(a - x) > 14.5 || Math.abs(b - z) > 14.5) continue; const ci = a / TW * TD, cj = b / TW * TD; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const ii = Math.floor(ci) + i, jj = Math.floor(cj) + j, r = Math.hypot(ii + 0.5 - ci, jj + 0.5 - cj) * TW / TD, k = (((jj % TD) + TD) % TD) * TD + ((ii % TD) + TD) % TD; d[k] = Math.max(d[k], 255 * (1 - sstep(0.2, 0.46, r))); } } SN.trod.needsUpdate = true; }

// ---------- what the shaders share. p: a place on the floor. Gives how high the snow stands over the old floor (metres), and leaves its slope, its wear and how much snow there is
const GLSL = `uniform sampler2D nSas, nDrift, nTrod; uniform float nIn, nGust, nBlow; const vec2 WD=vec2(${WIND[0].toFixed(4)},${WIND[1].toFixed(4)});
 float nCov(vec4 mk, float g1){ return smoothstep(.34,.62,clamp(mk.r*1.25+(g1-.5)*.5,0.,1.)); }
 // the line the wind took wanders: one long bend over tens of metres, never enough to show in the slope
 vec2 windUv(vec2 p){ vec2 q=vec2(dot(p,WD),dot(p,vec2(-WD.y,WD.x))); q.y+=2.6*sin(q.x*.047+1.3)+1.1*sin(q.x*.113+q.y*.031); q.x+=1.7*sin(q.y*.061+.4); return q; }
 float nPatch(vec2 p){ return .16+.84*smoothstep(.32,.70,gn(p*.115+3.)*.62+gn(p*.31+17.)*.38); }
 // gusts: long low bands that cross the floor, each made of threads
 float gust(vec2 p){ vec2 q=vec2(dot(p,WD),dot(p,vec2(-WD.y,WD.x))); float a=gn(vec2(q.x*.028-nBlow*.19,q.y*.043)); return smoothstep(.50,.78,a)*nGust; }`;
const VERT = `attribute float aFine; uniform sampler2D nMask; uniform vec3 nAt; uniform vec4 nEye; ${GLSL}
 float nLift(vec2 p){ vec4 mk=textureLod(nMask,(p-nAt.xy)/nAt.z+.5,0.), dr=textureLod(nDrift,(p-nAt.xy)/${W}.+.5,0.)*nIn; float sn=nCov(mk,gn(p*.55)), tr=textureLod(nTrod,p/${TW}.,0.).r; vec2 q=windUv(p); float a=textureLod(nSas,q/${TILE}.,${LOW ? '1.' : HIGH ? '3.4' : '3.'}).b*.26, b=textureLod(nSas,q/37.+.37,${LOW ? '0.' : HIGH ? '2.2' : '1.8'}).b*.26; return (sn*dr.g*nPatch(p)*(a+b*1.25)*.86+dr.r*.6*(.55+.45*sn)+.012*sn*dr.g)*(1.-.94*tr)*(1.-mk.b*mk.b); }`;
SN.VERT = VERT; SN.GLSL = GLSL; SN.TILE = TILE;

// ---------- the piece of ground that goes with the walker: three sizes of square, one round the other, always set down on the same places, so that nothing swims
// (the wide squares it covers are let down out of its way; the ice about the pool is fine enough already and is lifted itself: aFine)
function patchGeo() { const c = HIGH ? 0.1 : 0.15, m = HIGH ? 90 : 60, P0 = [], I = [], ring = (s, half, hole) => { const n = half * 2, b = P0.length / 3, id = new Map(), at = (i, k) => { const q = k * (n + 1) + i; let v = id.get(q); if (v === undefined) { v = P0.length / 3 - b; id.set(q, v); P0.push((i - half) * s, 0, (k - half) * s); } return b + v; }; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { if (hole && Math.max(Math.abs(i - half + 0.5), Math.abs(k - half + 0.5)) < hole) continue; const a = at(i, k), d = at(i + 1, k), e = at(i, k + 1), f = at(i + 1, k + 1); I.push(a, e, d, e, f, d); } };
  ring(c, m, 0); ring(c * 3, m, m / 3 - 1); ring(c * 9, 50, m / 3 - 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P0.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); g.userData = { snap: c * 9, half: c * 9 * 50 }; return g; }
// the old floor as numbers (height and which way it faces at each corner of its wide squares), so that the patch lies on the very triangles the floor is drawn with
function baseTex(geo, n) { const a = geo.attributes.position, b = geo.attributes.normal, M = n + 1, d = new Float32Array(M * M * 4); for (let i = 0; i < M * M; i++) d.set([a.getY(i), b.getX(i), b.getY(i), b.getZ(i)], i * 4); const t = new THREE.DataTexture(d, M, M, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; SN.U.nBase.value = t; SN.base = t; return t; }
const PATCHV = (n, FW, R) => `uniform highp sampler2D nBase; const float CS=${(FW / n).toFixed(7)};
 vec4 onFloor(vec2 p){ vec2 u=(p-vec2(${N.x}.,${N.z}.)+${FW / 2}.)/CS, i=clamp(floor(u),0.,${n - 1}.), f=u-i; ivec2 k=ivec2(i); vec4 a=texelFetch(nBase,k,0), b=texelFetch(nBase,k+ivec2(1,0),0), c=texelFetch(nBase,k+ivec2(0,1),0), d=texelFetch(nBase,k+ivec2(1,1),0); return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
 bool inFine(vec2 p,float m){ return p.x>${R[0].toFixed(3)}+m&&p.x<${R[1].toFixed(3)}-m&&p.y>${R[2].toFixed(3)}+m&&p.y<${R[3].toFixed(3)}-m; }`;
const grain = m => { SN.U.nGrain.value = GROUND.alb; SN.U.nGrN.value = GROUND.nrm; return m; };
export { SN, WIND, sastrugi, drifts, press, patchGeo, baseTex, PATCHV, grain };
