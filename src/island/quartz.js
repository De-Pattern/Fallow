// The crystal of the cave, grown: six-sided columns with uneven points, a few long ones and many short from one root, no two faces of a column alike. What light they have comes from inside, low
// down where they leave the rock: it is seen through the faces, through cracks and clouded planes that shift as you move, and the points are nearly clear. Light by itself, like the rock (cave.js): no lamp of three's
import * as THREE from 'three';
const V3 = THREE.Vector3;
// a growth of n columns. kind 0: one or two long ones in a crowd; 1: a fan of thin ones; 2: a low, thick mass. pos, nor, aQ: how far across its face (-1..1), how far up it, its own number, how long it is
function growth(kind, R, n, m = 0) { const pos = [], nor = [], q = [], up = new V3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), a = new V3(), b = new V3(), c = new V3(), N = new V3(), tri = (A, B, C, qa, qb, qc) => { N.crossVectors(b.copy(B).sub(A), c.copy(C).sub(A)).normalize(); for (const p of [A, B, C]) { pos.push(p.x, p.y, p.z); nor.push(N.x, N.y, N.z); } q.push(...qa, ...qb, ...qc); };
  // round the columns, a crust of small points, thickest in the middle, thinning out over the rock
  for (let i = 0; i < n + m; i++) { const small = i >= n, fs = small ? (i - n) / m : 0, big = kind === 0 ? i < 2 : false, f = i / n, L = small ? (0.022 + 0.05 * R() * R()) * (1.25 - 0.7 * fs) : kind === 0 ? (big ? 0.4 - 0.1 * i + 0.06 * R() : 0.07 + 0.17 * R() * (1 - f * 0.5)) : kind === 1 ? 0.12 + 0.3 * R() * R() + 0.08 * (1 - f) : 0.07 + 0.13 * R(), r = L * (small ? 0.26 : kind === 0 ? (big ? 0.115 : 0.15) : kind === 1 ? 0.075 : 0.27) * (0.8 + 0.45 * R()) + 0.004, ang = i * 2.39996 + R(), lean = small ? (0.15 + 0.75 * Math.sqrt(fs)) * (0.4 + 0.9 * R()) : kind === 1 ? 0.25 + 0.85 * Math.sqrt(f) : big ? 0.12 + 0.3 * R() * i : 0.3 + 0.95 * Math.sqrt(f) * (0.6 + 0.5 * R()), d = small ? 0.02 + 0.21 * Math.sqrt(fs) * (0.8 + 0.4 * R()) : big ? 0.02 * i : (kind === 1 ? 0.05 : 0.11) * Math.sqrt(f) * (0.6 + 0.6 * R());
    a.set(Math.cos(ang) * Math.sin(lean), Math.cos(lean), Math.sin(ang) * Math.sin(lean)); Q.setFromUnitVectors(up, a); M.compose(new V3(Math.cos(ang) * d, small ? 0.022 - 0.045 * fs - 0.03 : -0.03, Math.sin(ang) * d), Q, new V3(1, 1, 1)); const id = R(), at = [], turn = R() * 6.28, sq = 0.62 + 0.38 * R(), P = (k, y, w, t) => new V3(Math.cos(at[k % 6]) * r * w + (t ? t[0] : 0), y, Math.sin(at[k % 6]) * r * w * sq + (t ? t[1] : 0)).applyMatrix4(M); for (let k = 0; k < 6; k++) at.push(turn + (k + 0.32 * (R() - 0.5)) * 1.0472);
    const LL = L + 0.03, sh = at.map(() => LL * (0.72 + 0.13 * R())), ox = (R() - 0.5) * r * 0.7, oz = (R() - 0.5) * r * 0.7, tip = new V3(ox, LL, oz).applyMatrix4(M), w1 = 0.86 + 0.1 * R();
    for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6, A = P(k, 0, 1), B = P(k2, 0, 1), C = P(k2, sh[k2], w1), D = P(k, sh[k], w1), h1 = sh[k] / LL, h2 = sh[k2] / LL, e = id; tri(A, D, B, [-1, 0, e, L], [-1, h1, e, L], [1, 0, e, L]); tri(B, D, C, [1, 0, e, L], [-1, h1, e, L], [1, h2, e, L]); tri(D, tip, C, [-1, h1, e, L], [0, 1, e, L], [1, h2, e, L]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4)); return g; }
const VS = `attribute vec4 aQ; attribute vec2 aLv; uniform vec3 me; varying vec3 vP,vN,vO; varying vec4 vQ; varying vec2 vL; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
   p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; vO=position; vQ=aQ; vL=aLv; vL.x*=.72+.5*smoothstep(4.6,1.2,distance(me,vP)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `uniform vec3 me; uniform float gt; varying vec3 vP,vN,vO; varying vec4 vQ; varying vec2 vL;
  float h1(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
  // the room it mirrors: rock with light here and there on it
  vec3 room(vec3 d, vec3 g){ float a=n3(d*2.2+vP*.35), b=n3(d*6.+4.); return g*(.05+.5*pow(a,4.))+vec3(.03,.036,.04)*b; }
  void main(){ vec3 V=cameraPosition-vP; float ds=length(V); V/=ds; vec3 n=normalize(vN); if(dot(n,V)<0.) n=-n; float id=vQ.z, y=vQ.y, L=vQ.w;
    // growth lines across the faces, only seen in what they do to a gleam
    float ln=sin(y*L*900.+n3(vO*60.)*5.)*(1.-smoothstep(.6,2.2,ds)); vec3 nb=normalize(n+.035*ln*vec3(0.,1.,0.)+.05*(vec3(n3(vO*23.),n3(vO*23.+7.),n3(vO*23.+13.))-.5));
    float nv=max(0.,dot(nb,V)), fr=.045+.955*pow(1.-nv,5.); vec3 tint=mix(vec3(.30,.60,.55),vec3(.45,.37,.68),clamp(vL.y+(id-.5)*.5,0.,1.)); tint=mix(tint,vec3(.62,.63,.6),.2+.35*step(.72,id)); vec3 deep=tint*tint*1.25;
    // into it: three looks along the bent ray, at cloud, at cracked planes, and at the light at its root
    vec3 rd=refract(-V,nb,.65); float cl=0., cr=0., gl=0.; vec3 ax=normalize(vec3(id-.5,.9,fract(id*7.)-.5)); for(int i=0;i<3;i++){ vec3 p=vP+rd*(.012+.026*float(i)); cl+=n3(p*34.+id*9.); float pl=dot(p,normalize(vec3(fract(id*13.)-.5,.55,fract(id*31.)-.5)))*46.+id*20.+n3(p*20.)*1.4; cr+=smoothstep(.93,1.,abs(fract(pl)*2.-1.))*step(.45,n3(p*15.+3.)); gl+=1.; }
    cl/=3.; float root=exp(-y*(2.4+1.2*id)), thick=.45+.55*nv; vec3 glow=mix(deep,tint,cl)*(root*1.15+.13*(1.-y))*thick*(.55+.9*cl);
    // what a clear prism shows of its own other side: strips, each with its own light, that slide against the face as you go by, a bright thread where two meet
    vec3 fn=normalize(vN); if(dot(fn,V)<0.) fn=-fn; vec3 sx=dFdx(vP),sy=dFdy(vP); float gx=dFdx(vQ.x),gy2=dFdy(vQ.x); vec3 ta=sx*gx+sy*gy2; ta/=max(1e-7,length(ta)); float slide=dot(-V,ta)*.85, sp=(vQ.x+slide)*1.35+id*11.+y*(id-.5)*1.1, si=floor(sp), sf=fract(sp); float shade=mix(.32,1.75,h1(vec3(si,floor(id*97.),3.))), thread=(1.-smoothstep(.0,.045,min(sf,1.-sf)))*(1.-smoothstep(1.2,3.4,ds)); shade=mix(shade,1.,smoothstep(2.5,7.,ds)); float face=.7+.6*h1(floor(fn*37.)+id);
    vec3 through=room(rd,tint*(.3+vL.x))*tint*.9; glow=glow*shade*face*1.25; vec3 c=glow*(.12+.95*vL.x)+through*(.25+.75*y)*shade; c+=tint*thread*.2*(.2+vL.x)*(.35+.65*root); c+=tint*cr*(.05+.16*root)*(.2+vL.x); c+=deep*.045;
    // the light comes out again at the edges and gathers in the point
    float ed=smoothstep(.86,.99,abs(vQ.x))*(1.-smoothstep(.8,3.5,ds)); c+=tint*(ed*.11+.1*smoothstep(.8,1.,y)*cl)*(.15+vL.x);
    c=c*(1.-fr)+room(reflect(-V,nb),tint*(.25+vL.x))*(fr*2.2+.07); vec3 H=normalize(V+normalize(me+vec3(.4,.9,0.)-vP)); c+=vec3(.8,.9,1.)*pow(max(0.,dot(nb,H)),240.)*.3*(.2+vL.x);
    gl_FragColor=vec4(c*exp(-ds*.035),1.); }`;
const quartzMat = u => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
export { growth, quartzMat };
