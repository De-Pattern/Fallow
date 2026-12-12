import { lerp, sstep, fbm } from '../core/util.js';

const SITES = { camp: [0, 0, 16], ware: [78, -46, 26], manor: [-84, -58, 22], lab: [58, 76, 18], pond: [-52, 62, 16], carcass: [-18, -96, 9], growth: [-118, 34, 12], stones: [26, 44, 9] };
const POND_Y = -1.2;
function groundH(x, z) {
  let h = (fbm(x * 0.012 + 3, z * 0.012 + 9, 5) - 0.5) * 22 + (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 2.2;
  for (const k in SITES) { const s = SITES[k], d = Math.hypot(x - s[0], z - s[1]), m = 1 - sstep(s[2] * 0.6, s[2] * 1.5, d); if (m > 0) h = lerp(h, k === 'pond' ? POND_Y - 1.4 * (1 - sstep(0, s[2] * 0.7, d)) : s[3], m); }
  return h;
}
for (const k in SITES) { const s = SITES[k]; s[3] = 0; } for (const k in SITES) { const s = SITES[k]; s[3] = k === 'pond' ? POND_Y : (fbm(s[0] * 0.012 + 3, s[1] * 0.012 + 9, 5) - 0.5) * 22; }

export { SITES, POND_Y, groundH };
