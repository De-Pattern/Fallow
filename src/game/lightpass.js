// Between the world being drawn and the lens: what light does in the picture that no one surface knows of. In order: the dark in the creases (horizons searched for in the depth,
// near and far), what stands beyond a puddle or a pond seen in it (a ray followed through the depth), the mist that lies along the ground and is lit by the fire, and then every
// frame laid over the ones before it, each drawn a part of a pixel to one side, so that a leaf's edge is a leaf's edge and not a saw's.
// A surface says how much of a mirror it is in the alpha it writes: 1 none, 0 all (the ground's puddles: ground.js; open water: ripples.js). Nothing else may write less than 1.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { U } from '../world/uniforms.js';
import { NOISE, RINGS, HGLSL, HU } from '../world/ground.js';

const M4 = () => ({ value: new THREE.Matrix4() });
const LU = { live: { value: 0 }, hot: { value: 0 }, iVP: M4(), VP: M4(), cVP: M4(), pVP: M4(), eye: { value: new THREE.Vector3() }, fogC: { value: new THREE.Color() }, refC: { value: new THREE.Color() }, /* what a mirror has been given already by the sky (outdoors the fog's colour, under a roof little) */ tS: { value: null }, sM: M4(), sunC: { value: new THREE.Vector3() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, sunK: { value: 0 }, /* the sun's own map of what it sees, its light, the way to it, how much of the light outside is its */ frame: { value: 0 }, mist: { value: 0 }, fireP: { value: new THREE.Vector3(0, -1e4, 0) }, fireI: { value: 0 }, gt: U.time, rainAmt: { value: 0.5 }, windAmt: { value: 0.3 }, /* the rain and the wind where the eye is: none of either on a floor under a roof (main.js) */ reset: { value: 1 }, reflect: { value: 1 },
  // the lamps nearest the eye (src/island/lamps.js fills these: place and reach; colour; whether it shines down only, how much of one colour it is, how much of it the air shows) and how thick the air is with water
  lampP: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) }, lampC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, lampD: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, lampK: { value: 0 } };
const WP = 'uniform mat4 iVP, VP, cVP, pVP; uniform vec3 eye, fogC; uniform float frame, gt, rainAmt, windAmt; vec3 wp(vec2 u, float d){ vec4 p = iVP * vec4(u * 2. - 1., d * 2. - 1., 1.); return p.xyz / p.w; } float ign(vec2 p){ return fract(52.9829189 * fract(dot(p + 5.588238 * mod(frame, 64.), vec2(.06711056, .00583715)))); }';

const AO = `uniform sampler2D tZ; ${WP}
  vec3 vp(vec2 u){ u = (floor(u * res + .01) + .5) / res; float z = lin(texture2D(tZ, u).r); return vec3((u * 2. - 1.) * proj * z, z); }
  void main(){ vec2 e = 1. / res; /* place and depth from the middle of the same dot: read between two dots they came from different ones, and flat water had dark lines across it */ vec3 p = vp(v); if (p.z > 120.) { gl_FragColor = vec4(1.); return; }
    // the surface's own slope, from whichever neighbour on each side is really on it
    vec3 r = vp(v + vec2(e.x, 0.)) - p, l = p - vp(v - vec2(e.x, 0.)), t = vp(v + vec2(0., e.y)) - p, b = p - vp(v - vec2(0., e.y));
    vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(t.z) < abs(b.z) ? t : b, n = normalize(cross(dx, dy)); if (dot(n, p) > 0.) n = -n;
    float jit = ign(gl_FragCoord.xy), j2 = fract(jit * 7.31 + .37), occ = 0., wsum = 0.;
    for (int s = 0; s < SL; s++) { float a = (float(s) + jit) * 3.14159265 / float(SL); vec2 dir = vec2(cos(a), sin(a));
      for (int k = 0; k < 2; k++) { vec2 d2 = k == 0 ? dir : -dir; float hz = .0;
        for (int i = 0; i < ST; i++) { float f = (float(i) + j2 + .15) / float(ST); float rad = mix(.03, 1.25 + p.z * .02, f * f); vec3 q = vp(v + d2 * rad / (p.z * proj) * .5) - p; float dl = length(q); float c = dot(n, q) / (dl + 1e-4); hz = max(hz, (c - .06) * smoothstep(2.4 + p.z * .03, .25, dl)); }
        occ += hz * (2. - hz) ; wsum += 1.; } }
    float ao = clamp(1. - occ / wsum * 1.12, 0., 1.); gl_FragColor = vec4(vec3(ao), 1.); }`;

// does the sun see this place (1) or not (0)
const SUNSEE = 'uniform sampler2D tS; uniform mat4 sM; uniform vec3 sunC, sunD; uniform float sunK; float sunSee(vec3 p, float b){ vec3 s = (sM * vec4(p, 1.)).xyz; if (s.x < .01 || s.x > .99 || s.y < .01 || s.y > .99 || s.z > 1.) return 1.; return step(s.z - b, textureLod(tS, s.xy, 0.).r); }';
const MIST = `uniform sampler2D tZ; uniform float mist, fireI, lampK; uniform vec3 fireP, lampC[8], lampD[8]; uniform vec4 lampP[8]; ${WP} ${SUNSEE} ${NOISE} ${HGLSL}
  void main(){ float d = texture2D(tZ, v).r, z = lin(d); vec3 P = wp(v, min(d, .99999)), dir = P - eye; float L = length(dir); dir /= max(L, 1e-3); float LF = min(L, 110.); L = min(L, 75.);
    float T = 1., prev = 0.; vec3 S = vec3(0.); float j = ign(gl_FragCoord.xy); float cg = dot(dir, sunD), ph = .64 / pow(max(1.36 - 1.2 * cg, .01), 1.5) * .055 + .004; if (d > .99999) ph *= .1;   // haze throws light mostly onward: bright toward the sun, faint away from it
    for (int i = 0; i < MS; i++) { float f = (float(i) + j) / float(MS), t = L * f * f, st = t - prev; prev = t; vec3 q = eye + dir * t; vec2 w = q.xz; float g = H(w).r, hh = q.y - g;
      vec2 dr = vec2(gt * .11, gt * .045) * (.4 + windAmt); float n = gn(w * .085 + dr * .35) * .62 + gn(w * .27 - dr * .6 + q.y * .5) * .38; float bank = smoothstep(.36, .72, n);
      float low = exp(-max(hh, 0.) * 1.05) * step(-3., hh); float den = mist * (low * bank * .075 * smoothstep(1.5, 14., t) + .0014);
      if (rainAmt > .12 && mist > .05) { vec2 cw = w * .021 + vec2(gt * .055, gt * .021) * (1. + windAmt * 2.); float cu = gn(cw) * .7 + gn(cw * 2.7 + 5.) * .3; den += rainAmt * rainAmt * .016 * smoothstep(.5, .78, cu) * smoothstep(14., 42., t); }   // rain does not fall evenly: curtains of it cross the country, seen from a way off
      vec3 fd = fireP - q; float glow = fireI / (1. + dot(fd, fd) * 1.9); vec3 li = fogC * (.93 + .2 * bank) * den + vec3(1., .43, .15) * glow * (.028 + den * .9);
      if (sunK > .01) li += sunC * ph * (den * .7 + .0017 * mist * exp(-max(hh, 0.) * .05)) * sunSee(q, .0004);   // and where a trunk or a roof stands in the sun's way the haze behind it is dark: that is a shaft of light
      float tr = exp(-den * st); S += li * st * T; T *= tr; }
    // lamps in wet air: each lights the drops round it, the more the nearer, and below its hood more than above; sampled evenly by the angle it is seen under, so the light close in is not missed
    if (lampK > .0001) for (int i = 0; i < 6; i++) { if (lampP[i].w <= 0. || lampD[i].z <= 0.) continue; vec3 c = lampP[i].xyz - eye; float b = dot(c, dir), D = sqrt(max(dot(c, c) - b * b, .0025)); if (D > 16.) continue; float ta = atan(-b / D), tb = atan((LF - b) / D), acc = 0.; if (tb <= ta) continue;
      for (int s = 0; s < 6; s++) { float u = mix(ta, tb, (float(s) + j) / 6.), t = b + D * tan(u); vec3 dl = lampP[i].xyz - (eye + dir * t); float ll = length(dl), up = dl.y / max(ll, .01); acc += (mix(1., smoothstep(.12, .62, up) * (.4 + .6 * up), lampD[i].x) + .3 * exp(-ll * 1.7)) * exp(-ll * .13); }
      S += lampC[i] * lampD[i].z * acc / 6. * (tb - ta) / D * lampK * exp(-max(b, 0.) * .012); }
    gl_FragColor = vec4(min(S, vec3(6.)), T); }`;

const LIGHT = `uniform sampler2D tD, tZ, tAO, tM; uniform float aoAmt, mistOn, reflect; uniform vec3 refC; uniform sampler2D tMir, tMirZ; uniform mat4 mVP; uniform vec4 mir4; uniform float mirY; ${WP} ${SUNSEE} ${NOISE} ${RINGS}
  vec3 at(vec2 u){ return min(texture2D(tD, u).rgb, vec3(16.)); }
  void main(){ vec4 c0 = texture2D(tD, v); vec3 col = min(c0.rgb, vec3(24.)); float d = texture2D(tZ, v).r, z = lin(d); vec2 e = 2. / res;
    // the half-size dark and mist brought up to full size by neighbours that are as far off as this
    float ao = 0., aw = 1e-4; vec4 mm = vec4(0.); for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : i == 1 ? vec2(-1., -.4) : i == 2 ? vec2(1., .4) : i == 3 ? vec2(-.4, 1.) : vec2(.4, -1.); vec2 u = v + o * e; float w = exp(-abs(lin(texture2D(tZ, u).r) - z) / (z * .03 + .01)) + 1e-3; ao += texture2D(tAO, u).r * w; if (mistOn > .5) mm += texture2D(tM, u) * w; aw += w; }
    ao /= aw; mm /= aw; float k = aoAmt * exp(-z * .013); vec3 alb = clamp(col, 0., 1.); col *= mix(vec3(1.), mix(vec3(ao), pow(vec3(ao), vec3(.72)), alb), k);
    // what stands close over a thing keeps the sun off it (blades of grass, a cable, a stone's own foot): too fine for the sun's map, so a short way toward the sun is walked in the picture
    if (sunK > .02 && z > .75 && z < 34.) { vec3 P = wp(v, d); if (sunSee(P + sunD * .06, .0003) > .5) { float j = ign(gl_FragCoord.xy + 17.), len = min(.1 + z * .035, .7), oc = 0.; for (int i = 0; i < CS; i++) { float t = len * (float(i) + .35 + j * .65) / float(CS); vec4 q = VP * vec4(P + sunD * t, 1.); vec2 u = q.xy / q.w * .5 + .5; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break; float df = q.w - lin(texture2D(tZ, u).r); if (df > .004 + z * .0022 && df < .05 + t * .5) { oc = 1. - t / len * .6; break; } } col *= 1. - oc * sunK * .8 * smoothstep(34., 20., z); } }
    #if SR
    float mir = 1. - c0.a; if (mir > .04 && reflect > .01 && z < 140.) { vec3 P = wp(v, d), I = normalize(P - eye); vec3 gn0 = normalize(cross(dFdx(P), dFdy(P)));
      if (abs(gn0.y) > .72) { vec2 rp = rings(P.xz, gt, rainAmt * .5) + ((vec2(gn(mat2(.819, .574, -.574, .819) * P.xz * 5. + gt * .6), gn(mat2(.545, -.839, .839, .545) * P.xz * 4.3 - gt * .5 + 9.)) + vec2(gn(mat2(-.292, .956, -.956, -.292) * P.xz * 8.7 - gt * .8 + 3.), gn(mat2(.191, .982, -.982, .191) * P.xz * 7.9 + gt * .7 + 5.))) * .5 - .5) * (.02 + .05 * windAmt); rp *= smoothstep(60., 4., z); if (mir4.w > .01 && mir4.z < 0. && abs(P.y - mirY) < .3) rp += clamp(gn0.xz / gn0.y, -.25, .25) * 1.3 * smoothstep(45., 12., z);   /* the sea's swells lean the mirror */ vec3 N = normalize(vec3(rp.x * .55, 1., rp.y * .55));
        bool flat_ = mir4.w > .01 && abs(P.y - mirY) < (mir4.z < 0. ? .2 : .05) + z * .003 && (mir4.z < 0. ? max(abs(P.x), abs(P.z)) > -mir4.z : length(P.xz - mir4.xy) < mir4.z);
        vec3 padd = vec3(0.); if (flat_) { float F = .03 + .97 * pow(1. - clamp(dot(-I, N), 0., 1.), 5.), jj = ign(gl_FragCoord.xy) - .5; vec4 q = mVP * vec4(P.x + rp.x * 1.1, mirY, P.z + rp.y * 1.1, 1.); vec2 u = q.xy / q.w * .5 + .5; u.y += jj * (.003 + .012 * windAmt) * smoothstep(2., 25., z); u = clamp(u, .002, .998); float sky = step(.999999, texture2D(tMirZ, u).r); vec3 hc = min(texture2D(tMir, u).rgb, vec3(16.)); padd = F * mir * (hc - refC) * .96 * (1. - sky) * mir4.w * (mir4.z < 0. ? 1. : 1. - smoothstep(.86, 1., length(P.xz - mir4.xy) / mir4.z)); }
        { vec3 R = reflect_(I, N); R.y = max(R.y, .015); R = normalize(R);
        float F = .03 + .97 * pow(1. - clamp(dot(-I, N), 0., 1.), 5.), t = .12 + z * .006, t0 = 0., hit = 0.; vec2 hu = v; float j = ign(gl_FragCoord.xy);
        for (int i = 0; i < SR; i++) { float tt = t * (1. + .1 * j); vec4 q = VP * vec4(P + R * tt, 1.); if (q.w < .05) break; vec2 u = q.xy / q.w * .5 + .5; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break; float sz = lin(texture2D(tZ, u).r), df = q.w - sz;
          if (df > 0. && df < .35 + tt * .22 && sz < 400.) { float a = t0, b = tt; for (int r = 0; r < 5; r++) { float m = (a + b) * .5; vec4 qq = VP * vec4(P + R * m, 1.); vec2 uu = qq.xy / qq.w * .5 + .5; if (qq.w > lin(texture2D(tZ, uu).r)) { b = m; hu = uu; } else a = m; } hit = 1.; break; }
          t0 = tt; t *= SG; }
        if (hit > 0. && flat_ && mir4.z < 0. && wp(hu, texture2D(tZ, hu).r).y < mirY + .35) hit = 0.;   // the sea has swells now, and saw itself in itself: a dark band under the horizon
        if (hit > 0.) { vec2 ed = smoothstep(vec2(0.), vec2(.09), hu) * smoothstep(vec2(0.), vec2(.09), 1. - hu); float conf = ed.x * ed.y; vec3 hc = at(hu); vec3 add = F * mir * (hc - refC) * .94; padd = mix(padd, add, conf); } col = max(col + padd * reflect, col * .25); } } }
    #endif
    if (mistOn > .5) col = col * mm.a + mm.rgb;
    gl_FragColor = vec4(col, 1. - c0.a); }`.replace(/reflect_\(I, N\)/g, 'I - 2. * dot(N, I) * N').replace(/\breflect\b/g, 'mirAmt');

const TAA = `uniform sampler2D tD, tZ, tP; uniform float reset, live, hot; ${WP}
  vec3 tm(vec3 c){ return c / (1. + dot(c, vec3(.3, .59, .11))); } vec3 itm(vec3 c){ return c / max(1. - dot(c, vec3(.3, .59, .11)), 1e-3); }
  vec3 yc(vec3 c){ return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); } vec3 ry(vec3 c){ return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
  vec3 S(vec2 u){ return yc(tm(min(texture2D(tD, u).rgb, vec3(24.)))); }
  vec3 cat(vec2 u){ vec2 p = u * res, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2, t0 = (c - 1.) / res, t3 = (c + 2.) / res, t12 = (c + w2 / w12) / res;
    vec4 r = vec4(texture2D(tP, vec2(t12.x, t0.y)).rgb, 1.) * w12.x * w0.y + vec4(texture2D(tP, vec2(t0.x, t12.y)).rgb, 1.) * w0.x * w12.y + vec4(texture2D(tP, t12).rgb, 1.) * w12.x * w12.y + vec4(texture2D(tP, vec2(t3.x, t12.y)).rgb, 1.) * w3.x * w12.y + vec4(texture2D(tP, vec2(t12.x, t3.y)).rgb, 1.) * w12.x * w3.y; return max(r.rgb / r.a, vec3(0.)); }
  void main(){ vec2 e = 1. / res; vec3 c = S(v), m1 = vec3(0.), m2 = vec3(0.); float zd = 1.; vec2 zu = v;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 u = v + vec2(float(x), float(y)) * e; vec3 s = x == 0 && y == 0 ? c : S(u); m1 += s; m2 += s * s; float q = texture2D(tZ, u).r; if (q < zd) { zd = q; zu = u; } }
    m1 /= 9.; vec3 sg = sqrt(max(m2 / 9. - m1 * m1, vec3(0.)));
    vec2 vel = vec2(0.); if (lin(zd) > .62) { vec3 P = wp(zu, min(zd, .999999)); vec4 a = cVP * vec4(P, 1.), b = pVP * vec4(P, 1.); vel = b.xy / b.w * .5 - a.xy / a.w * .5; }   // what is in the hands goes with the eye
    vec2 hu = v + vel; float mv = length(vel * res); vec3 h = yc(tm(cat(hu))); vec3 dv = h - m1, un = abs(dv / max(sg * 1.2, vec3(.0025))); float mu = max(un.x, max(un.y, un.z)); if (mu > 1.) h = m1 + dv / mu;
    float a = max(mix(.07, .2, clamp(mv * .06, 0., 1.)), .16 * texture2D(tD, v).a); a = max(a, live); if (hot > 0.) a = max(a, hot * smoothstep(.5, 1.6, dot(texture2D(tD, v).rgb, vec3(.5, .4, .1))));   /* sparks live for a few pictures */   /* sitting at a machine: a thin needle that swings would be averaged away */   /* rings on water are new every moment */ if (hu.x < 0. || hu.x > 1. || hu.y < 0. || hu.y > 1. || reset > .5) a = 1.;
    gl_FragColor = vec4(itm(max(ry(mix(h, c, a)), vec3(0.))), 1.); }`;

const DEF = { SL: Q.name === 'high' ? 3 : 2, ST: Q.name === 'high' ? 6 : 4, MS: Q.name === 'high' ? 18 : 10, CS: Q.name === 'high' ? 8 : 5, SR: Q.ssr ? (Q.name === 'high' ? 30 : 24) : 0, SG: Q.name === "high" ? "1.235" : "1.3" };
// a low-discrepancy walk of the pixel, eight steps long
const HAL = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, JIT = Array.from({ length: 16 }, (_, i) => [HAL(i + 1, 2) - 0.5, HAL(i + 1, 3) - 0.5]);
export { LU, AO as AO_FS, MIST as MIST_FS, LIGHT as LIGHT_FS, TAA as TAA_FS, DEF, JIT, HU as LAND };
