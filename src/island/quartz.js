// The crystal of the cave, grown: six-sided columns with uneven points, a few long ones and many short from one root, no two faces of a column alike. What light they have comes from inside, low
// down where they leave the rock: it is seen through the faces, through cracks and clouded planes that shift as you move, and the points are nearly clear. Light by itself, like the rock (cave.js): no lamp of three's
import * as THREE from 'three';
const V3 = THREE.Vector3;
// The ways it grows: 0 one or two long ones standing out of a crowd; 1 a fan; 2 a low thick mass; 3 a burst of needles; 4 plates set edge up like petals; 5 a comb along a crack, all leaning one way;
// 6 a wide crust of points with a few that got further. on(u, v) is the rock there, so that every point of it stands on the wall however the wall bends. All go into one list of corners
const HUES = `vec3 hue(float h){ h=clamp(h,0.,1.)*3.; return h<1.?mix(vec3(.16,.62,.50),vec3(.22,.47,.80),h):h<2.?mix(vec3(.22,.47,.80),vec3(.50,.31,.82),h-1.):mix(vec3(.50,.31,.82),vec3(.84,.33,.54),h-2.); }`;
const list = () => ({ pos: [], nor: [], q: [], at: [] });
function grow(out, c, on, R, few, no) { const k = c.k, kind = c.kind, X = new V3(), Y = c.n, Z = new V3(), b = new V3(), d = new V3(), N = new V3(), q1 = new V3(), q2 = new V3(), v = new V3(); X.crossVectors(Math.abs(Y.y) > 0.9 ? v.set(1, 0, 0) : v.set(0, 1, 0), Y).normalize(); Z.crossVectors(X, Y); const spin = R() * 6.2832, comb = R() * 6.2832;
  const tri = (A, B, C, qa, qb, qc) => { N.crossVectors(q1.copy(B).sub(A), q2.copy(C).sub(A)).normalize(); for (const p of [A, B, C]) { out.pos.push(p.x, p.y, p.z); out.nor.push(N.x, N.y, N.z); out.at.push(no); } out.q.push(...qa, ...qb, ...qc); };
  // one column: where its foot is on the rock, how far it leans and which way, its length, its half breadth, how flat it is, how much of it is point
  const col = (u, w, lean, az, L, r, flat, point) => { if (!on(u, w, b)) { for (let i = 0; i < 24; i++) R(); return; } d.copy(Y).multiplyScalar(Math.cos(lean)).addScaledVector(X, Math.sin(lean) * Math.cos(az)).addScaledVector(Z, Math.sin(lean) * Math.sin(az)).normalize(); const S = new V3().crossVectors(d, Math.abs(d.y) > 0.9 ? v.set(1, 0, 0) : v.set(0, 1, 0)).normalize(), T = new V3().crossVectors(S, d), turn = R() * 6.2832, c1 = Math.cos(turn), s1 = Math.sin(turn), U = S.clone().multiplyScalar(c1).addScaledVector(T, s1), W = T.multiplyScalar(c1).addScaledVector(S, -s1), sink = Math.min(0.05, L * 0.3) + r * (0.5 + Math.sin(lean)), H = L + sink, id = R(), n = 6, a = [], sh = [], w1 = 0.84 + 0.12 * R(), ox = (R() - 0.5) * r * 0.8, oz = (R() - 0.5) * r * 0.8 * flat, P = (i, y, m) => new V3().copy(b).addScaledVector(d, y - sink).addScaledVector(U, Math.cos(a[i % n]) * r * m).addScaledVector(W, Math.sin(a[i % n]) * r * m * flat);
    for (let i = 0; i < n; i++) { a.push((i + 0.4 * (R() - 0.5)) * 1.0472); sh.push(H * (1 - point * (0.75 + 0.5 * R()))); } const tip = new V3().copy(b).addScaledVector(d, H - sink).addScaledVector(U, ox).addScaledVector(W, oz);
    // a long one has stopped and gone on again once, a little narrower
    const step = L > 0.2 && R() < 0.6 ? 0.35 + 0.3 * R() : 0; for (let i = 0; i < n; i++) { const i2 = (i + 1) % n, A = P(i, 0, 1.04), B = P(i2, 0, 1.04), C = P(i2, sh[i2], w1), D = P(i, sh[i], w1), h1 = sh[i] / H, h2 = sh[i2] / H, quad = (A, B, C, D, ya, yb, yc, yd) => { tri(A, D, B, [-1, ya, id, L], [-1, yd, id, L], [1, yb, id, L]); tri(B, D, C, [1, yb, id, L], [-1, yd, id, L], [1, yc, id, L]); };
      if (step) { const m0 = mix(1.04, w1, step) + 0.05, m1 = m0 - 0.09, A1 = P(i, H * step, m0), B1 = P(i2, H * step, m0), A2 = P(i, H * step + r * 0.12, m1), B2 = P(i2, H * step + r * 0.12, m1); quad(A, B, B1, A1, 0, 0, step, step); quad(A1, B1, B2, A2, step, step, step, step); quad(A2, B2, C, D, step, step, h2, h1); } else quad(A, B, C, D, 0, 0, h2, h1); tri(D, tip, C, [-1, h1, id, L], [0, 1, id, L], [1, h2, id, L]); } };
  const n1 = n => Math.max(1, Math.round(n * few)), G = 2.39996, rad = (i, m) => Math.sqrt((i + 0.5) / m);
  const crust = (n, wide, L) => { n = n1(n); for (let i = 0; i < n; i++) { const e = rad(i, n), a = i * G + R() * 0.8, d0 = wide * k * e * (0.75 + 0.5 * R()), l = k * L * (0.35 + 0.9 * R() * R()) * (1.25 - 0.85 * e) + 0.008; col(Math.cos(a) * d0, Math.sin(a) * d0, (0.2 + 0.7 * e) * (0.3 + R()), a + (R() - 0.5), l, l * (0.2 + 0.16 * R()) + 0.0015, 0.75 + 0.25 * R(), 0.3 + 0.25 * R()); } };
  if (kind === 0) { const m = 1 + (R() < 0.6 ? 1 : 0); for (let i = 0; i < m; i++) { const l = k * (0.46 - 0.15 * i + 0.1 * R()); col(0.03 * i, 0.02 * i, 0.1 + 0.45 * R(), spin + i * 2.2, l, l * (0.085 + 0.05 * R()), 0.7 + 0.3 * R(), 0.14 + 0.1 * R()); } for (let i = 0, n = n1(16); i < n; i++) { const a = i * G + spin, e = rad(i, n), l = k * (0.06 + 0.2 * R() * R()) * (1.2 - 0.5 * e); col(Math.cos(a) * e * 0.12 * k, Math.sin(a) * e * 0.12 * k, 0.25 + 0.85 * e * (0.6 + 0.5 * R()), a, l, l * (0.12 + 0.07 * R()), 0.7 + 0.3 * R(), 0.2 + 0.1 * R()); } crust(60, 0.24, 0.055); }
  else if (kind === 1) { for (let i = 0, n = n1(24); i < n; i++) { const a = spin + (R() - 0.5) * 2.4, e = rad(i, n), l = k * (0.14 + 0.32 * R() * R()); col(Math.cos(a) * 0.05 * k * R(), Math.sin(a) * 0.05 * k * R(), 0.15 + 1.1 * e, a, l, l * (0.05 + 0.04 * R()) + 0.002, 0.6 + 0.4 * R(), 0.12 + 0.1 * R()); } crust(46, 0.18, 0.045); }
  else if (kind === 2) { for (let i = 0, n = n1(20); i < n; i++) { const a = i * G + spin, e = rad(i, n), l = k * (0.07 + 0.13 * R()); col(Math.cos(a) * e * 0.17 * k, Math.sin(a) * e * 0.17 * k, 0.75 * e * (0.5 + R()), a + R() - 0.5, l, l * (0.24 + 0.13 * R()), 0.7 + 0.3 * R(), 0.34 + 0.12 * R()); } crust(54, 0.26, 0.06); }
  else if (kind === 3) { for (let i = 0, n = n1(58); i < n; i++) { const a = i * G + spin, e = rad(i, n), l = k * (0.1 + 0.24 * R()) * (1.15 - 0.35 * e); col(Math.cos(a) * e * 0.045 * k, Math.sin(a) * e * 0.045 * k, 1.35 * e * (0.8 + 0.3 * R()), a, l, k * (0.0028 + 0.003 * R()), 1, 0.1); } crust(24, 0.13, 0.035); }
  else if (kind === 4) { for (let i = 0, n = n1(17); i < n; i++) { const a = i * G + spin, e = rad(i, n), l = k * (0.09 + 0.15 * R()); col(Math.cos(a) * e * 0.1 * k, Math.sin(a) * e * 0.1 * k, 0.2 + 0.9 * e, a, l, l * (0.3 + 0.16 * R()), 0.13 + 0.08 * R(), 0.3 + 0.2 * R()); } crust(44, 0.2, 0.04); }
  else if (kind === 5) { const ca = Math.cos(comb), sa = Math.sin(comb), n = n1(30), az = comb + 1.2 + 0.7 * R(), ln = 0.25 + 0.4 * R(); for (let i = 0; i < n; i++) { const t = (i + R()) / n * 2 - 1, o = (R() - 0.5) * 0.06 * k + 0.05 * k * Math.sin(t * 3 + spin), e = 0.48 * k * t, l = k * (0.07 + 0.27 * R() * R()) * (1.15 - 0.75 * t * t); col(ca * e - sa * o, sa * e + ca * o, ln + 0.25 * (R() - 0.5), az + 0.4 * (R() - 0.5), l, l * (0.09 + 0.07 * R()) + 0.002, 0.65 + 0.35 * R(), 0.16 + 0.12 * R()); } for (let i = 0, m = n1(54); i < m; i++) { const t = R() * 2 - 1, o = (R() + R() - 1) * 0.13 * k, l = k * (0.015 + 0.045 * R() * R()); col(ca * t * 0.55 * k - sa * o, sa * t * 0.55 * k + ca * o, 0.7 * R(), R() * 6.28, l, l * 0.3, 0.8, 0.4); } }
  else { crust(105, 0.42, 0.085); for (let i = 0, n = n1(9); i < n; i++) { const a = R() * 6.28, e = 0.26 * k * Math.sqrt(R()), l = k * (0.09 + 0.14 * R()); col(Math.cos(a) * e, Math.sin(a) * e, 0.1 + 0.6 * R(), R() * 6.28, l, l * (0.15 + 0.08 * R()), 0.75 + 0.25 * R(), 0.26); } } }
const mix = (a, b, t) => a + (b - a) * t;
function gather(o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(o.q, 4)); g.setAttribute('aI', new THREE.Float32BufferAttribute(o.at, 1)); return g; }
const VS = `attribute vec4 aQ;
  #ifdef GROWN
   attribute float aI; uniform sampler2D lvT; uniform float lvN;
  #else
   attribute vec2 aLv;
  #endif
  uniform vec3 me; varying vec3 vP,vN,vO; varying vec4 vQ; varying vec2 vL; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
  vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; vO=position; vQ=aQ;
  #ifdef GROWN
   vL=texture2D(lvT,vec2((aI+.5)/lvN,.5)).rg;
  #else
   vL=aLv;
  #endif
  vL.x*=.72+.5*smoothstep(4.6,1.2,distance(me,vP)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `${HUES} uniform vec3 me; uniform float gt; varying vec3 vP,vN,vO; varying vec4 vQ; varying vec2 vL;
  float h1(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
  // the room it mirrors: rock with light here and there on it
  vec3 room(vec3 d, vec3 g){ float a=n3(d*2.2+vP*.35), b=n3(d*6.+4.); return g*(.05+.5*pow(a,4.))+vec3(.03,.036,.04)*b; }
  void main(){ vec3 V=cameraPosition-vP; float ds=length(V); V/=ds; vec3 n=normalize(vN); if(dot(n,V)<0.) n=-n; float id=vQ.z, y=vQ.y, L=vQ.w;
    // growth lines across the faces, only seen in what they do to a gleam
    float ln=sin(y*L*900.+n3(vO*60.)*5.)*(1.-smoothstep(.6,2.2,ds)); vec3 nb=normalize(n+.035*ln*vec3(0.,1.,0.)+.05*(vec3(n3(vO*23.),n3(vO*23.+7.),n3(vO*23.+13.))-.5));
    float nv=max(0.,dot(nb,V)), fr=.045+.955*pow(1.-nv,5.); vec3 tint=hue(vL.y+(id-.5)*.34+(y-.5)*.16); tint=mix(tint,vec3(.62,.63,.6),.1+.38*step(.78,id)); vec3 deep=tint*tint*1.25;
    // into it: three looks along the bent ray, at cloud, at cracked planes, and at the light at its root
    vec3 rd=refract(-V,nb,.65); float cl=0., cr=0., gl=0.; vec3 ax=normalize(vec3(id-.5,.9,fract(id*7.)-.5)); for(int i=0;i<3;i++){ vec3 p=vP+rd*(.012+.026*float(i)); cl+=n3(p*34.+id*9.); float pl=dot(p,normalize(vec3(fract(id*13.)-.5,.55,fract(id*31.)-.5)))*46.+id*20.+n3(p*20.)*1.4; cr+=smoothstep(.93,1.,abs(fract(pl)*2.-1.))*step(.45,n3(p*15.+3.)); gl+=1.; }
    cl/=3.; float root=exp(-y*(2.4+1.2*id)), thick=.45+.55*nv; vec3 glow=mix(deep,tint,cl)*(root*1.15+.13*(1.-y))*thick*(.55+.9*cl);
    // what a clear prism shows of its own other side: strips, each with its own light, that slide against the face as you go by, a bright thread where two meet
    vec3 fn=normalize(vN); if(dot(fn,V)<0.) fn=-fn; vec3 sx=dFdx(vP),sy=dFdy(vP); float gx=dFdx(vQ.x),gy2=dFdy(vQ.x); vec3 ta=sx*gx+sy*gy2; ta/=max(1e-7,length(ta)); float slide=dot(-V,ta)*.85, sp=(vQ.x+slide)*1.35+id*11.+y*(id-.5)*1.1, si=floor(sp), sf=fract(sp); float shade=mix(.32,1.75,h1(vec3(si,floor(id*97.),3.))), thread=(1.-smoothstep(.0,.045,min(sf,1.-sf)))*(1.-smoothstep(1.2,3.4,ds)); shade=mix(shade,1.,smoothstep(2.5,7.,ds)); float face=.7+.6*h1(floor(fn*37.)+id);
    vec3 through=room(rd,tint*(.3+vL.x))*tint*.9; glow=glow*shade*face*1.25; vec3 c=glow*(.12+.95*vL.x)+through*(.25+.75*y)*shade; c+=tint*thread*.2*(.2+vL.x)*(.35+.65*root); c+=tint*cr*(.05+.16*root)*(.2+vL.x); c+=deep*.045;
    // the light comes out again at the edges and gathers in the point
    float ed=smoothstep(.86,.99,abs(vQ.x))*(1.-smoothstep(.8,3.5,ds)); c+=tint*(ed*.11+.1*smoothstep(.8,1.,y)*cl)*(.15+vL.x);
    c=c*(1.-fr)+room(reflect(-V,nb),tint*(.25+vL.x))*(fr*2.2+.07); vec3 H=normalize(V+normalize(me+vec3(.4,.9,0.)-vP)); c+=vec3(.8,.9,1.)*pow(max(0.,dot(nb,H)),240.)*.3*(.2+vL.x);
    // a skin of colour thinner than light is long, that slides as you move; and here and there a grain of the face that catches it
    vec3 film=.5+.5*cos(6.2832*(nv*1.5+n3(vO*7.+id)*1.3+vec3(0.,.33,.67)+id)); c=mix(c,c*(film*1.7+.15),.34*(1.-.5*y))+film*fr*.16*(.15+vL.x);
    vec3 gc=floor(vO*230.); float gk=h1(gc); vec3 gn2=normalize(vec3(h1(gc+3.),h1(gc+5.),h1(gc+9.))-.5); c+=mix(tint*2.,vec3(1.),.5)*step(.965,gk)*pow(abs(dot(gn2,V)),26.)*1.6*(.25+vL.x)*(1.-smoothstep(1.5,5.,ds));
    gl_FragColor=vec4(c*exp(-ds*.035),1.); }`;
const quartzMat = (u, grown) => new THREE.ShaderMaterial({ defines: grown ? { GROWN: 1 } : {}, uniforms: u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
export { grow, list, gather, quartzMat };
