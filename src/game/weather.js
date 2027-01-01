// The weather and the hour: they drive the sky, the light, the fog, how wet the ground is, and what falls.
import * as THREE from 'three';
import { sstep, rr, clamp } from '../core/util.js';
import { scene, hemi, sun } from '../world/gfx.js';
import { OPTICS } from '../world/optics.js';
import { updateSky, skyInfo, skyU } from '../world/sky.js';
import { U } from '../world/uniforms.js';
import { precipU, leafM, rainM, snowM, splashM, dripM } from '../world/precip.js';
import { postEvent } from './hands.js';
import { G, eye, tmp } from './state.js';
import { AUTUMN, season, spell } from '../island/season.js';
const wx = { rain: 0.55, wind: 0.3, cold: 0, cloud: 0.85, fog: 0.5, autumn: 0 }, wt = Object.assign({}, wx);
const DAY = 960, sunDir = new THREE.Vector3(0, 1, 0), st = { day: 1, dusk: 0, night: 0, cloud: 0.8, fog: 0.5, rain: 0.5, flash: 0, wind: 0.3, sunDir, el: 1 };
const light = { sun: 0, shafts: 0, el: 1 }; // what the post chain wants to know
function weather(dt) { G.wxT -= dt; if (G.wxT < 0) { G.wxT = rr(240, 460); const k = Math.random(); wt.rain = k < 0.2 ? 0 : k < 0.6 ? 0.5 : 1; wt.wind = Math.random() < 0.3 ? 0.9 : rr(0.1, 0.5); wt.cloud = wt.rain ? 0.5 + wt.rain * 0.45 : rr(0.2, 0.7); wt.fog = Math.random() < 0.3 ? 1 : rr(0.2, 0.6); if (Math.random() < 0.2) wt.cold = wt.cold ? 0 : 1; spell(wt, G.onIsle && !G.north); }
  for (const k in wx) wx[k] += (wt[k] - wx[k]) * Math.min(1, dt * (k === 'autumn' ? 0.02 : 0.12)); const au = season(dt, wx, wt, G.onIsle && !G.north); G.tod = (G.tod + dt / DAY) % 1;
  const sa = (G.tod - 0.25) * Math.PI * 2, el = Math.sin(sa), day = sstep(-0.12, 0.2, el), dusk = sstep(0.34, 0, Math.abs(el)), night = 1 - day;
  const sd3 = tmp.set(Math.cos(sa) * 0.8, Math.abs(el) < 0.02 ? 0.02 : el * (1 - 0.62 * au), 0.45).normalize(); if (el < 0) sd3.multiplyScalar(-1); sunDir.copy(sd3); sun.position.copy(eye).addScaledVector(sd3, 120); sun.target.position.copy(eye);
  const snow = wx.cold * wx.rain, rain = wx.rain * (1 - wx.cold);
  st.day = day; st.dusk = dusk; st.night = night; st.cloud = wx.cloud; st.fog = wx.fog; st.rain = wx.rain; st.flash = G.flash; st.wind = wx.wind; st.el = el; updateSky(dt, st, eye);
  // the sun: almost nothing gets through heavy cloud, a low warm disc at dusk, a cold moon at night
  const thru = sstep(0.95, 0.25, wx.cloud), sI = el > 0 ? day * (0.22 + (OPTICS ? 5.4 : 2.6) * thru) * (0.35 + 0.65 * sstep(0, 0.35, el)) : 0.05 + 0.12 * thru;
  sun.intensity = sI + G.flash * 6; if (el > 0) sun.color.setRGB(1, 0.93 - 0.3 * dusk, 0.84 - 0.52 * dusk); else sun.color.setRGB(0.5, 0.62, 0.85); if (au && el > 0) { sun.color.g *= 1 - 0.1 * au; sun.color.b *= 1 - 0.27 * au; } skyU.sunCol.value.copy(sun.color);
  if (OPTICS && !G.north) scene.environmentIntensity = 1 - 0.3 * thru * day;   // under an open sky the sun does more of it and the sky less: that is what makes a shadow a shadow
  hemi.intensity = G.flash * 5; light.sun = sI; light.el = el; light.shafts = el > 0 ? day * thru * (0.35 + 0.65 * wx.fog) * (0.5 + 0.5 * dusk) : 0;
  // fog lies in the low ground: near = how thick, far = how fast it thins with height
  if (au) { const f = skyInfo.fog, d = au * (0.3 + 0.7 * day); f.r *= 1 + 0.035 * d; f.g *= 1 - 0.005 * d; f.b *= 1 - 0.1 * d; skyU.fogC.value.copy(f); }   // wood smoke in it, and wet leaves
  scene.fog.color.copy(skyInfo.fog).multiplyScalar(1 + G.flash * 2); G.inside = (G.inside || 0) + ((G.indoor ? 1 : 0) - (G.inside || 0)) * Math.min(1, dt * 3); scene.fog.near = (0.0035 + wx.fog * wx.fog * 0.03 + wx.rain * 0.006 + snow * 0.008 + au * 0.0035) * (1 - 0.7 * G.inside); scene.fog.far = 0.035 + wx.fog * 0.06; if (G.dark) { scene.fog.near *= G.dark.fog; scene.fog.color.multiply(G.dark.tint); }
  rainM.visible = rain > 0.03 && !G.indoor; snowM.visible = snow > 0.03 && !G.indoor; splashM.visible = rain > 0.05 && !G.indoor; leafM.visible = !G.indoor && !G.north && !G.below && !G.under && snow < 0.3; if (dripM.mesh) dripM.mesh.visible = U.wet.value > 0.12; precipU.rain.value = rain; precipU.snow.value = snow; precipU.light.value.copy(skyInfo.fog).multiplyScalar(1.6).addScalar(0.02 + G.flash);
  lamp.intensity = night * 34 * (1 - 0.94 * (G.recLook || 0)) * (1 - 0.45 * (G.recRaise || 0)) * (1 - 0.985 * (G.watchK || 0));   // the lamp is turned aside from the recorder when it is lifted to be read, and from the watch
  // the ground wets quickly and dries slowly; snow settles while it falls and goes when it stops
  U.wet.value += ((rain > 0.05 ? 0.45 + rain * 0.55 : 0) - U.wet.value) * Math.min(1, dt * (rain > U.wet.value ? 0.1 : 0.012)); U.rain.value = rain; U.snow.value = clamp(U.snow.value + dt * (snow > 0.05 ? snow * 0.03 : -0.008 - rain * 0.03), 0, 1); U.time.value += dt; U.wind.value = wx.wind; U.cam.value.copy(eye);
  if (rain > 0.8) { G.thT -= dt; if (G.thT < 0) { G.thT = rr(18, 60); if (!(G.below || G.isleCave || G.burrow || G.north)) { G.flash = 1; setTimeout(() => postEvent('thunder'), rr(400, 2600)); } } }   /* neither seen nor heard under the ground */ G.flash = Math.max(0, G.flash - dt * 4);
  light.night = night; return { rain, snow, night, autumn: au }; }
const lamp = new THREE.PointLight(0xffd9a8, 0, 16.25, 2); scene.add(lamp);

export { AUTUMN, wx, wt, DAY, weather, lamp, light, sunDir };
