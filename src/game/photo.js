// M7: photo mode. F4 lets the eye leave the body (which stays where it is, and goes on hearing from there): fly with the walking keys,
// Space and C for up and down, the wheel for the lens, Enter or a click to keep the picture as a PNG. Nothing of the screen's writing is in it.
import { clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { G, P, keys, say } from './state.js';
let baseFov = 0, hidden = [];
function photoToggle(camera) { if (G.photo) { camera.fov = baseFov; camera.updateProjectionMatrix(); for (const o of hidden) if (o.parent === camera) o.visible = true; hidden = []; G.photo = null; document.body.classList.remove('photo'); say('Back behind your own eyes.'); return; }
  baseFov = camera.fov; G.photo = { x: P.x, y: P.y + 1.68, z: P.z, yaw: P.yaw, pitch: P.pitch, fov: baseFov, snap: 0, n: 0 }; hidden = camera.children.filter(o => o.visible); for (const o of hidden) o.visible = false; document.body.classList.add('photo'); }
function photoWheel(e) { if (!G.photo) return false; G.photo.fov = clamp(G.photo.fov * (e.deltaY > 0 ? 1.08 : 1 / 1.08), 12, 100); return true; }
// before the picture is drawn: move the eye, and put the camera there
function photoCam(camera, dt) { const f = G.photo; if (!f) return; for (const o of camera.children) if (o.visible) { o.visible = false; if (!hidden.includes(o)) hidden.push(o); } const sp = (keys.ShiftLeft || keys.ShiftRight ? 12 : 3) * dt, mz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + (G.padZ || 0), mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + (G.padX || 0), up = (keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0), cp = Math.cos(f.pitch);
  f.x += (-Math.sin(f.yaw) * cp * mz + Math.cos(f.yaw) * mx) * sp; f.z += (-Math.cos(f.yaw) * cp * mz - Math.sin(f.yaw) * mx) * sp; f.y += (Math.sin(f.pitch) * mz + up) * sp;
  const dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz); if (d > 40) { f.x = P.x + dx / d * 40; f.z = P.z + dz / d * 40; } f.y = clamp(f.y, groundH(f.x, f.z) + 0.15, P.y + 45);
  camera.position.set(f.x, f.y, f.z); camera.rotation.set(f.pitch, f.yaw, 0, 'YXZ'); if (camera.fov !== f.fov) { camera.fov = f.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); }
// straight after the picture is drawn, in the same frame, so the canvas still holds it
function photoAfter(cv) { const f = G.photo; if (!f || !f.snap) return; f.snap = 0; f.n++; const name = 'fallow-day' + G.day + '-' + String(Math.floor(G.tod * 24)).padStart(2, '0') + String(Math.floor(G.tod * 1440) % 60).padStart(2, '0') + '-' + f.n + '.png';
  cv.toBlob(b => { if (!b) return; f.last = [name, b.size]; if (f.quiet) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); }
function photoKey(e, camera) { if (e.code === 'F4') { e.preventDefault(); photoToggle(camera); return true; } if (!G.photo) return false; if (e.code === 'Escape') { photoToggle(camera); return true; } if (e.code === 'Enter') { G.photo.snap = 1; return true; } return /^(KeyW|KeyA|KeyS|KeyD|KeyC|Space)$/.test(e.code) ? (keys[e.code] = 1, true) : e.code !== 'KeyH' && e.code !== 'F3'; }

export { photoToggle, photoWheel, photoCam, photoAfter, photoKey };
