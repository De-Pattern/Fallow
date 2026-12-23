// Gas in glass. A tube is seen as it is: lit, a white-hot thread in a body of its colour, dark at its ends where the metal has boiled onto the glass; unlit, grey glass with the light of the
// room along it. How one fails is worked out here too (Ballast): it tries, a flash from the ends, another, catches, holds with a shimmer, drops; or sits for an hour glowing at its ends only.
import * as THREE from 'three';
const TU = { tT: { value: 0 }, tE: { value: new THREE.Color(0.2, 0.22, 0.22) } };
// for an instanced cylinder that lies along x from 0 to 1 (or -.5 to .5: mid). Its colour is the instance's; aF: [how lit, glow at the ends, blackened ends, its own number]
const tubeMat = (mid, along) => new THREE.ShaderMaterial({ uniforms: TU, vertexShader: `attribute vec4 aF; varying vec3 vN, vV, vC; varying vec4 vF; varying float vX; void main(){ mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.); vN = normalize(mat3(m) * normal); vV = cameraPosition - w.xyz; vC = instanceColor; vF = aF; vX = ${along || 'position.x'}${mid ? ' + .5' : ''}; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float tT; uniform vec3 tE; varying vec3 vN, vV, vC; varying vec4 vF; varying float vX; void main(){ vec3 V = normalize(vV), N = normalize(vN); float c = max(dot(N, V), 0.), e = min(vX, 1. - vX), blk = smoothstep(.0, .055 * (.4 + vF.z), e - .004), end = exp(-e * 42.) ; float wob = .93 + .07 * sin(vX * 60. - tT * 34. + vF.w * 9.) * step(vF.x, .75);
    vec3 col = vC * vF.x * wob * (.75 + 1.5 * pow(c, 1.5)) * mix(.06, 1., blk); float mx = max(max(vC.r, vC.g), max(vC.b, .001)); col += vec3(1.) * mx * vF.x * pow(c, 5.) * .55 * blk; col += vec3(1., .36, .13) * vF.y * end * 3.2;
    float fr = pow(1. - c, 3.); vec3 glass = tE * (.32 + 1.6 * fr + .8 * smoothstep(.93, .99, dot(reflect(-V, N), vec3(0., .94, .34)))) * mix(.22, 1., blk); gl_FragColor = vec4(col + glass * (1. - min(1., vF.x)), 1.); }` });
const attrF = (geo, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aF', a); return a; };
const rr = (a, b) => a + (b - a) * Math.random();
// one failing tube. on: caught or not, as the ear is told; lv: how bright this moment; ends: the glow of its electrodes. mode: 'fail' (catches and drops), 'ends' (never catches), 'strobe' (tries all the time)
class Ballast { constructor(mode) { this.mode = mode; this.on = mode === 'fail' ? 1 : 0; this.lv = this.on; this.ends = 0; this.t = rr(0.4, 5); this.try = 0; this.fl = 0; }
  step(dt) { this.t -= dt; this.fl = Math.max(0, this.fl - dt * 9); const m = this.mode;
    if (this.on) { this.ends = 0.25; this.lv = (0.9 + 0.1 * Math.random()) * (this.sag > 0 ? 0.45 + 0.4 * Math.random() : 1); this.sag = Math.max(0, (this.sag || 0) - dt); if (Math.random() < dt * 0.5) this.sag = rr(0.05, 0.6); if (this.t < 0) { this.on = 0; this.t = rr(0.05, 0.5); this.try = 0; } }
    else { this.ends = Math.min(1, this.ends + dt * 3); this.lv = this.fl * 0.55; if (this.t < 0) { this.try++; this.fl = rr(0.4, 1); const catches = m === 'fail' ? Math.random() < 0.18 + this.try * 0.07 : m === 'strobe' ? Math.random() < 0.05 : false; if (catches) { this.on = 1; this.t = m === 'strobe' ? rr(0.2, 1.2) : Math.random() < 0.3 ? rr(0.1, 0.5) : rr(1.5, 8); this.sag = 0; } else this.t = m === 'ends' ? rr(6, 25) : Math.random() < 0.2 ? rr(0.6, 2.4) : rr(0.05, 0.3); } if (m === 'ends') { this.fl *= 0.5; this.ends = 0.75 + 0.2 * Math.sin(this.t * 1.7); } }
    return this; } }
export { TU, tubeMat, attrF, Ballast };
