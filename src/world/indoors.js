// What a roof changes, frame by frame: which room the materials take their light from (worn.js), and that no rain rings a polished floor.
import { G, P } from '../game/state.js';
import { LU } from '../game/lightpass.js';
import { U } from './uniforms.js';
import { updateRooms } from './worn.js';
import { update as updateLamps } from '../island/lamps.js';
import { wx } from '../game/weather.js';
import { skyInfo } from './sky.js';
import { BOWLM } from './sodium.js';
const IND = { near: null };
function roofed(dt) { IND.near = updateRooms(P.x, P.y, P.z); const k = G.indoor ? 0 : 1; LU.rainAmt.value += (U.rain.value * k - LU.rainAmt.value) * Math.min(1, dt * 6); LU.windAmt.value += (U.wind.value * (k ? 1 : 0.12) - LU.windAmt.value) * Math.min(1, dt * 6);
  updateLamps(); const n = skyInfo.night, f = skyInfo.fog; LU.lampK.value = k * (0.004 + 0.05 * wx.fog * wx.fog + 0.012 * wx.rain) * (0.12 + 0.88 * Math.max(n, 1 - Math.min(1, (f.r + f.g + f.b) * 1.1))); BOWLM.uniforms.day.value.copy(f); }
export { roofed, IND };
