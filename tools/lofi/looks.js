// Six looks for the last pass, tried through the game's own test hook. Each reads the drawn world (tD, tZ) at a grid of its own.
window.LOOKS = (() => {
  const head = `varying vec2 v; uniform sampler2D tD, tZ; uniform vec2 res, nf; uniform float time, expo;
  float lin(float d){ float z = d * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }
  float D(vec2 u){ return lin(texture2D(tZ, u).r); }
  vec3 film(vec3 c){ c *= expo * 1.15; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
  float by(vec2 p){ p = mod(floor(p), 4.); float a = mod(p.x, 2.), b = mod(p.y, 2.), c = floor(p.x / 2.), d = floor(p.y / 2.); float q = mod(a + b, 2.) * 2. + b, w = mod(c + d, 2.) * 2. + d; return (q * 4. + w + .5) / 16.; }
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 cell(vec2 g, out vec2 u, out vec2 c){ c = floor(v * g); u = (c + .5) / g; vec2 e = .25 / g; return (texture2D(tD, u + e).rgb + texture2D(tD, u - e).rgb + texture2D(tD, u + vec2(e.x, -e.y)).rgb + texture2D(tD, u + vec2(-e.x, e.y)).rgb) * .25; }
  float edge(vec2 u, vec2 g){ vec2 e = 1. / g; float d = D(u), a = D(u + vec2(e.x, 0.)) + D(u - vec2(e.x, 0.)) - 2. * d, b = D(u + vec2(0., e.y)) + D(u - vec2(0., e.y)) - 2. * d; return max(max(a, b), 0.) / (d * .045 + .02); }
  float L(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
  vec3 dot1(vec2 g, out vec2 u, out vec2 c){ c = floor(v * g); u = (c + .5) / g; return texture2D(tD, u).rgb; }   // one point, so that a colour and its distance belong together
  vec3 air(){ vec3 a = vec3(0.); for (int i = 0; i < 5; i++) a += film(texture2D(tD, vec2(.1 + .2 * float(i), .95)).rgb); return a / 5.; }
  vec2 grid(float h){ return vec2(floor(h * res.x / res.y), h); }`;
  const F = {
    // an early 32-bit console: 240 lines, fifteen-bit colour with its dither, the fog drawn close
    console: `void main(){ vec2 g = grid(240.), u, c; vec3 k = film(dot1(g, u, c)); float d = D(u), f = smoothstep(7., 44., d); vec3 fog = mix(air(), vec3(.33, .37, .365), .45) * (.86 + .14 * u.y); k = mix(k, fog, f * .92); k = mix(vec3(L(k)), k, .72) * vec3(.97, 1., .985); k = (k - .5) * 1.08 + .47; k = floor(k * 17. + by(c)) / 17.; gl_FragColor = vec4(k, 1.); }`,
    // the same two inks at dusk: dark paper, a middle tone, and pale only where light falls
    dusk: `void main(){ vec2 g = grid(300.), u, c; vec3 k = film(dot1(g, u, c)); float d = D(u), l = L(k), s0 = L(air()); float far = smoothstep(12., 62., d); l = mix(l / max(s0, .2) * .62, .40, far * .8); float e = step(1., edge(u, g)) * (1. - smoothstep(16., 46., d)); float q = l < .33 ? step(by(c), l / .33) : 1. + step(by(c), (l - .33) / .52); if (d > 400.) q = 1. + step(by(c), .10 + .30 * u.y * u.y); if (e > .5) q = 0.; vec3 ink = vec3(.052, .062, .068), mid = vec3(.262, .292, .288), pale = vec3(.70, .70, .635); gl_FragColor = vec4(q < .5 ? ink : q < 1.5 ? mid : pale, 1.); }`,
    // two inks and their dither, a line round every shape
    ink: `void main(){ vec2 g = grid(300.), u, c; vec3 k = film(cell(g, u, c)); float l = L(k), d = D(u); l = mix(l, .60, smoothstep(14., 70., d) * .7); l = smoothstep(.06, .78, l); float s = step(by(c), l * 1.06 - .03); float e = step(1., edge(u, g)) * (1. - smoothstep(20., 60., d)); s = l < .26 ? max(s, e) : s * (1. - e); gl_FragColor = vec4(mix(vec3(.075, .085, .088), vec3(.80, .79, .72), s), 1.); }`,
    // four greys with a little green in them, very coarse
    four: `void main(){ vec2 g = grid(160.), u, c; vec3 k = film(cell(g, u, c)); float l = L(k), d = D(u); l = mix(l, .56, smoothstep(12., 60., d) * .75); l = smoothstep(.05, .72, l); float q = floor(l * 3. + by(c) * .9 + .05); vec3 a = vec3(.075, .095, .09), b = vec3(.235, .285, .262), m = vec3(.47, .52, .47), w = vec3(.735, .755, .67); gl_FragColor = vec4(q < .5 ? a : q < 1.5 ? b : q < 2.5 ? m : w, 1.); }`,
    // flat planes: no texture at all, only the light on each face and the distance, in a few muted steps
    planes: `vec3 P(vec2 u){ float z = D(u); return vec3((u * 2. - 1.) * vec2(res.x / res.y, 1.) * .62 * z, z); }
      void main(){ vec2 g = grid(270.), u, c; vec3 k = vec3(0.); float wsum = 0.; c = floor(v * g); u = (c + .5) / g; float d = D(u); for (int i = 0; i < 5; i++) for (int j = 0; j < 5; j++) { vec2 q = u + (vec2(float(i), float(j)) - 2.) * 2.2 / g; float w = exp(-abs(D(q) - d) / (d * .03 + .02)); k += film(texture2D(tD, q).rgb) * w; wsum += w; } k /= wsum; float l = floor(L(k) * 7. + by(c) * .35 + .3) / 7.; vec3 hue = k / max(L(k), .03); hue = mix(vec3(1.), hue, .55); vec3 o = hue * l; float f = floor(smoothstep(6., 60., d) * 5. + by(c) * .5) / 5.; o = mix(o, vec3(.46, .49, .475), f * .85); o *= 1. - .45 * step(1.2, edge(u, g)) * (1. - f); gl_FragColor = vec4(o, 1.); }`,
    // lines only: every edge a pale thread in the dark, going out with distance
    lines: `void main(){ vec2 g = grid(400.), u, c; vec3 k = film(cell(g, u, c)); float d = D(u), e = clamp(edge(u, g) * .8, 0., 1.); vec2 p = 1. / g; float a = L(film(texture2D(tD, u + vec2(p.x, 0.)).rgb)) - L(film(texture2D(tD, u - vec2(p.x, 0.)).rgb)), b = L(film(texture2D(tD, u + vec2(0., p.y)).rgb)) - L(film(texture2D(tD, u - vec2(0., p.y)).rgb)); float t = smoothstep(.10, .34, length(vec2(a, b))); float far = exp(-d / 26.); vec3 o = vec3(.035, .043, .048) + vec3(.62, .68, .66) * max(e * .9, t * .55) * (far * .95 + .05) + vec3(.42, .20, .12) * smoothstep(.72, 1., k.r - k.b * .6) ; o += L(k) * .10 * vec3(.8, .95, 1.); gl_FragColor = vec4(floor(o * 12. + by(c)) / 12., 1.); }`,
    // a tape of a console: the first look on a worn television
    tube: `vec3 pic(vec2 w){ vec2 g = grid(224.); vec2 c = floor(w * g), u = (c + .5) / g; vec3 k = film(texture2D(tD, u).rgb); float d = D(u), f = smoothstep(7., 40., d); k = mix(k, mix(air(), vec3(.27, .31, .315), .6), f * .9); k = mix(vec3(L(k)), k, .6); return floor(k * 15. + by(c)) / 15.; }
      void main(){ vec2 q = v - .5; vec2 w = .5 + q * (1. + dot(q, q) * .10); float j = (rnd(vec2(floor(w.y * 224.), floor(time * 24.))) - .5) * .0011; w.x += j; vec3 k = vec3(pic(w + vec2(.0016, 0.)).r, pic(w).g, pic(w - vec2(.0016, 0.)).b); k = mix(k, pic(w - vec2(.004, 0.)), .28); float s = .80 + .20 * cos(w.y * 224. * 6.2832); k *= s * 1.12; k *= 1. - dot(q, q) * .9; k += (rnd(floor(v * res * .5) + fract(time)) - .5) * .035; k *= step(0., w.x) * step(w.x, 1.) * step(0., w.y) * step(w.y, 1.); gl_FragColor = vec4(k, 1.); }`,
  };
  let cur = null; const M = {}, R = fallow.renderer, old = R.render.bind(R);
  R.render = (sc, cam) => { const q = sc.children && sc.children.length === 1 && sc.children[0]; if (cur && q && q.material && q.material.uniforms && q.material.uniforms.expo && R.getRenderTarget() === null) { const was = q.material; q.material = cur; old(sc, cam); q.material = was; } else old(sc, cam); };
  return { F, on: n => { cur = n ? M[n] || (M[n] = new fallow.THREE.ShaderMaterial({ uniforms: fallow.pu, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: head + F[n], depthTest: false, depthWrite: false })) : null; } };
})();
