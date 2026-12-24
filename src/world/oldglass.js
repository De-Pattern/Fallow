// A sheet of old greenhouse glass that has been hit: thin, a little green, streaked by years of rain, its lower edge furred with algae. It is broken where it was struck into long tongues that
// still stand together, each a hair out of true with the next, so what is reflected in it breaks at every crack; a corner of it is gone. Thin in x, up in y, across in z, middle at the origin.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { dice } from './trim.js';

const LOW = Q.name === 'low'; let SKIN = null, EDGE = null;
// years on glass: what is clear, what is not. Its alpha is how much of it is seen
function skin() { if (SKIN) return SKIN; const W = 512, H = 768, R = dice(733), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = 'rgba(150,186,170,.13)'; g.fillRect(0, 0, W, H);
  const blot = (x, y, r, a, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 46; i++) blot(R() * W, R() * H, 40 + R() * 130, 0.02 + R() * 0.05, '168,172,150');
  // rain has run down it and dried
  for (let i = 0; i < 90; i++) { let x = R() * W; const y0 = R() * H * 0.6, l = 60 + R() * 420, w = 1 + R() * 5, a = 0.03 + R() * 0.09; for (let y = y0; y < y0 + l; y += 5) { x += (R() - 0.5) * 1.6; g.fillStyle = `rgba(196,200,182,${a * (1 - (y - y0) / l * 0.6)})`; g.fillRect(x, y, w * (0.7 + 0.5 * R()), 6); } blot(x + w / 2, y0 + l, 3 + w, a * 2.4, '186,188,166'); }
  // dirt gathered at the lap lines and the edges, algae up from the bottom
  for (let i = 0; i < 1500; i++) { const e = R(), k = Math.pow(R(), 2.6); let x, y; if (e < 0.55) { x = R() * W; y = H - k * 190; } else if (e < 0.7) { x = k * 60; y = R() * H; } else if (e < 0.85) { x = W - k * 60; y = R() * H; } else { x = R() * W; y = k * 46; } blot(x, y, 2 + R() * 11, 0.05 + 0.2 * (1 - k), R() < 0.6 ? '66,84,44' : '88,80,56'); }
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(214,214,198,${0.08 + R() * 0.3})`; g.fillRect(R() * W, R() * H, 1 + R() * 1.6, 1 + R() * 1.6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return SKIN = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.07, metalness: 0, envMapIntensity: 1.7, side: THREE.DoubleSide, depthWrite: false }); }
const edge = () => EDGE || (EDGE = new THREE.MeshStandardMaterial({ color: 0x9fd0ba, emissive: 0x4a7a66, emissiveIntensity: 0.16, roughness: 0.12, transparent: true, opacity: 0.62, depthWrite: false }));
function brokenPane(w, h, seed, at) { const R = dice(seed), G = new THREE.Group(), [ix, iy] = at || [0.03 * w, 0.06 * h], n = LOW ? 7 : 11, X = w / 2, Y = h / 2, rays = [];
  // from the place it was hit, each crack goes out a little crooked until it reaches an edge
  for (let i = 0; i < n; i++) { let a = (i + 0.7 * (R() - 0.5)) / n * Math.PI * 2 + 0.3; const P = [[ix, iy]]; let x = ix, y = iy; for (let k = 0; k < 60; k++) { a += (R() - 0.5) * 0.16; const s = 0.03 + 0.02 * R(); let nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s; const f = Math.min(Math.abs(nx) > X ? (Math.sign(nx) * X - x) / (nx - x) : 1, Math.abs(ny) > Y ? (Math.sign(ny) * Y - y) / (ny - y) : 1); nx = x + (nx - x) * f; ny = y + (ny - y) * f; P.push([nx, ny]); x = nx; y = ny; if (f < 1) break; } rays.push(P); }
  const pa = ([x, y]) => Math.atan2(y, x), wrap = a => (a + Math.PI * 4) % (Math.PI * 2), corners = [[X, Y], [-X, Y], [-X, -Y], [X, -Y]], piece = (poly, tilt, gone) => { if (gone) return; const s = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: 0.0036, bevelEnabled: false }).translate(0, 0, -0.0018), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); const m = new THREE.Mesh(g, [skin(), edge()]); m.rotation.set(tilt * (R() - 0.5), tilt * (R() - 0.5), 0); m.receiveShadow = true; m.userData.made = 1; G.add(m); };
  for (let i = 0; i < n; i++) { const A = rays[i], B = rays[(i + 1) % n], a0 = pa(A[A.length - 1]), span = wrap(pa(B[B.length - 1]) - a0), mid = corners.filter(c => { const d = wrap(pa(c) - a0); return d > 1e-4 && d < span - 1e-4; }).sort((p, q) => wrap(pa(p) - a0) - wrap(pa(q) - a0)), gone = mid.some(c => c[0] > 0 && c[1] > 0);
    // half of the tongues are cracked across as well, near the blow
    const k = 2 + Math.floor(R() * 2), cut = R() < 0.55 && A.length > k + 3 && B.length > k + 3 && !gone; if (cut) { piece([...A.slice(0, k + 1), ...B.slice(1, k + 1).reverse()], 0.05, 0); piece([...A.slice(k), ...mid, ...B.slice(k).reverse()], 0.022, 0); } else piece([...A, ...mid, ...B.slice(1).reverse()], 0.022, gone); }
  const H = new THREE.Group(); G.rotation.y = Math.PI / 2; H.add(G); H.userData.dressed = 'pane'; return H; }
// a splinter of the same, lying about: long, pointed, never the same twice
function splinter(l, seed) { const R = dice(seed), P = [], n = 5 + Math.floor(R() * 2); for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + (R() - 0.5) * 0.7, k = 0.32 + 0.3 * R(); P.push(new THREE.Vector2(Math.cos(a) * l * k * (i ? 0.8 : 1.9), Math.sin(a) * l * k * 0.62)); } const g = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: 0.0036, bevelEnabled: false }), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i), 0.4 + p.getY(i)); g.rotateX(-Math.PI / 2); return g; }
export { brokenPane, splinter, skin as glassSkin, edge as glassEdge };
