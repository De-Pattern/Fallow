// Bone, hide, horn, sinew, and the flesh of fungi, close to: their shapes and colours come with the models (tools/blender/carcass.py, growth.py), and what is finer than a triangle is worked out here
// in the thing's own space, in metres, so that it holds however near the eye comes and never stretches. Only a bump and a shade: nothing here moves the outline.
import * as THREE from 'three';
const NOISE = `varying vec3 vOr;uniform float orS;
float orH(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float orN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(orH(i),orH(i+vec3(1,0,0)),f.x),mix(orH(i+vec3(0,1,0)),orH(i+vec3(1,1,0)),f.x),f.y),mix(mix(orH(i+vec3(0,0,1)),orH(i+vec3(1,0,1)),f.x),mix(orH(i+vec3(0,1,1)),orH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float orR(vec3 p){return 1.-abs(orN(p)*2.-1.);}
`;
// h: height in metres; s: the shade; w: how much rougher (all from p, metres)
const FAR = { great: '16.,48.' }; const KIND = {
  bone: 'float g=orN(p*vec3(70.,160.,160.)),c=smoothstep(.93,.995,orR(p*34.+orN(p*90.)*.6))*smoothstep(.35,.6,orN(p*9.));float po=smoothstep(.72,.9,orN(p*430.));h=g*.0005-c*.0011-po*.00022+orN(p*24.)*.0011;s=.8+.3*g-.5*c-.2*po+.14*orN(p*24.);w=.1*g+.2*c;',
  horn: 'float g=orN(p*vec3(60.,60.,60.)),l=orR(p*vec3(230.,40.,230.));h=l*.00035+g*.0008;s=.72+.35*l+.2*g;w=.2*g-.05;',
  hide: 'float a=orR(p*38.+orN(p*21.)*1.3),b=orR(p*105.+orN(p*60.)),q=orN(p*620.);h=pow(a,3.)*.0021+b*b*.0008+q*.00016;s=.62+.32*a*a+.2*b+.16*q;w=.22*orN(p*13.)-.12+.1*q;',
  sinew: 'float a=orN(p*vec3(260.,50.,260.)),b=orN(p*70.);h=a*.0006+b*.0008;s=.66+.4*a+.2*b;w=.3*b-.15;',
  hair: 's=.75+.5*orN(p*500.);',
  // the stalk's threads run up it; the cap is felted, darker in its cracks; under it the gills are modelled and only grained; the wet body has a skin with drops in it
  stalk: 'float a=orN(p*vec3(150.,14.,150.)+orN(p*9.)*2.),b=orN(p*vec3(420.,42.,420.)),k=smoothstep(.5,.9,orR(p*vec3(26.,5.,26.)+orN(p*17.)));h=a*.0016+b*.0006-k*.0016;s=.62+.4*a+.24*b-.25*k;w=.18*a-.08;',
  // the great stem's cords, as broad as a trunk: long fibres along it, splits between them, scabs, and a finer grain only for a near eye
  great: 'float nr=1.-smoothstep(3.,11.,length(vViewPosition)),bl=orN(p*1.9),a=orN(p*vec3(4.,27.,27.)+orN(p*1.4)*3.),b=orN(p*vec3(26.,140.,140.)),k=smoothstep(.62,.95,orR(p*vec3(1.3,6.5,6.5)+orN(p*3.1)*.9)),pt=smoothstep(.7,.86,orN(p*17.));h=a*.013+b*.0022*nr-k*.017+pt*.006+bl*.012;s=.60+.38*a+.22*b*nr-.36*k-.16*pt+.26*bl;w=.16*a-.12*k;',
  cap: 'float a=orN(p*85.),b=orN(p*320.),k=smoothstep(.86,.985,orR(p*27.+orN(p*50.)*.7));h=a*.0012+b*.0004-k*.0018;s=.68+.3*a+.22*b-.32*k;w=.16*a-.1*k;',
  gill: 'float b=orN(p*300.);h=b*.0002;s=.8+.35*b;w=.1;',
  flesh: 'float a=orN(p*30.),b=orN(p*140.),d=smoothstep(.76,.84,orN(p*75.+7.));h=a*.0024+b*.0007+d*.0011;s=.72+.3*a+.24*b;w=.2*b-.45*d;' };
function organic(m, kind, scale, more) { const code = KIND[kind]; if (!code) return m; const S = { value: scale || 1 }, k = more || {}; m.vertexColors = true; m.onBeforeCompile = sh => { sh.uniforms.orS = S; if (k.u) Object.assign(sh.uniforms, k.u); sh.vertexShader = 'varying vec3 vOr;uniform float orS;\n' + (k.vh ? k.vh + '\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOr=position*orS;' + (k.v || '')); sh.fragmentShader = NOISE + (k.fh ? k.fh + '\n' : '') + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat orB=0.,orW=0.;{vec3 p=vOr;float h=0.,s=1.,w=0.;' + code + 'float far=1.-smoothstep(' + (FAR[kind] || '5.,14.') + ',length(vViewPosition));orB=h*far;orW=w;diffuseColor.rgb*=mix(1.,s,.35+.65*far);' + (k.c || '') + '}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+orW,.12,1.);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(dFdx(orB)*r1+dFdy(orB)*r2);normal=normalize(abs(dt)*normal-gr);}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (k.e || '')); }; m.customProgramCacheKey = () => 'organic' + kind + (k.key || ''); return m; }
// the ox has lain out all winter
const TINT = { bone: 0xc9bd9f, hide: 0xa08d78, hide2: 0xa08d78, sinew: 0xb0a090 };
// every mesh of a model by the name of its stuff
function organics(g, names, more) { g.updateMatrixWorld(true); const v = new THREE.Vector3(), root = v.setFromMatrixScale(g.matrixWorld).x, M = {}; g.traverse(c => { if (!c.isMesh) return; const n = c.material.name, kind = names[n] || n, s = v.setFromMatrixScale(c.matrixWorld).x / root; const key = n + s.toFixed(6); if (!M[key]) { M[key] = c.material.clone(); M[key].name = n; if (TINT[n]) M[key].color.setHex(TINT[n]); organic(M[key], kind, s, more && more[n]); } c.material = M[key]; c.castShadow = n !== 'hair'; c.receiveShadow = true; }); return M; }
export { organic, organics };
