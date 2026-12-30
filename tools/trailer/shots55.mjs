// The load screens' two pictures: the power station in its mist and the bow of the boat, with nobody's hand in them. TALL=1 for a phone held upright.
import { SETS as OLD } from './shots52.mjs';
export const TALL = !!process.env.TALL, W = TALL ? 1080 : 2400, H = TALL ? 2160 : 1200, FPS = 24; const by = n => { for (const k in OLD) { const s = OLD[k].find(s => s.n === n); if (s) return s; } return null; }, heath = by('heath'), sea = by('sea');
const load = [
  { n: 'power', s: 1, still: [12], prep: heath.prep, cam: `const s = fallow.SITES.sub, sx = s[0], sz = s[1], g0 = gy(sx, sz); at(sx - 22, sz + 24); eyeAt(sx - 24, g0 + 1.25, sz + 26, sx + 1, g0 + ${TALL ? 6.4 : 5.2}, sz, ${TALL ? 66 : 44});` },
  { n: 'boat', s: 1, still: [12], prep: async c => { await sea.prep(c); await c.up('KeyW'); await c.wait(1200); await c.E(() => { window.EY = [fallow.eye.x, fallow.eye.y, fallow.eye.z]; }); }, cam: `const B = fallow.boat.BOAT, e = window.EY; eyeAt(e[0], e[1] + 0.1, e[2], e[0], e[1] ${TALL ? '- 0.2' : '+ 0.4'}, e[2] + 10, ${TALL ? 72 : 50});`, end: sea.end }];
export const SETS = { load };
