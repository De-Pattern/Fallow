import * as THREE from 'three';
import { sstep, rr } from '../core/util.js';
import { scene, hemi, sun } from '../world/gfx.js';
import { skyU } from '../world/sky.js';
import { gU } from '../world/ground.js';
import { vegU } from '../world/flora.js';
import { RN, rainGeo, rainP, rainS, rainM, SNN, snowGeo, snowP, snowM } from '../world/precip.js';
import { postEvent } from './hands.js';
import { G, eye, tmp } from './state.js';
const wx = { rain: 0.55, wind: 0.3, cold: 0, cloud: 0.85, fog: 0.5 }, wt = Object.assign({}, wx);
const DAY = 960;
const C = (h) => new THREE.Color(h), cTop = [C(0x05070b), C(0x4d5357), C(0x7a8387), C(0x3b3440)], cHor = [C(0x0b0f14), C(0x7d858a), C(0xb9c1c3), C(0xb07a52)];
function weather(dt) { G.wxT -= dt; if (G.wxT < 0) { G.wxT = rr(240, 460); const k = Math.random(); wt.rain = k < 0.2 ? 0 : k < 0.6 ? 0.5 : 1; wt.wind = Math.random() < 0.3 ? 0.9 : rr(0.1, 0.5); wt.cloud = wt.rain ? 0.5 + wt.rain * 0.45 : rr(0.2, 0.7); wt.fog = Math.random() < 0.3 ? 1 : rr(0.2, 0.6); if (Math.random() < 0.2) wt.cold = wt.cold ? 0 : 1; }
  for (const k in wx) wx[k] += (wt[k] - wx[k]) * Math.min(1, dt * 0.12); G.tod = (G.tod + dt / DAY) % 1;
  const sa = (G.tod - 0.25) * Math.PI * 2, el = Math.sin(sa), day = sstep(-0.12, 0.2, el), dusk = sstep(0.3, 0, Math.abs(el)) * (1 - wx.cloud * 0.6), night = 1 - day; skyU.night.value = night; skyU.cloud.value = wx.cloud; skyU.t.value += dt * (0.5 + wx.wind * 3);
  const sd3 = tmp.set(Math.cos(sa) * 0.8, Math.abs(el) < 0.02 ? 0.02 : el, 0.45).normalize(); if (el < 0) sd3.multiplyScalar(-1); skyU.sunDir.value.copy(sd3); sun.position.copy(eye).addScaledVector(sd3, 120); sun.target.position.copy(eye);
  const grey = 1 - wx.cloud * 0.25; skyU.top.value.copy(cTop[0]).lerp(cTop[2], day).lerp(cTop[3], dusk * 0.7).multiplyScalar(grey + (G.flash > 0 ? G.flash * 3 : 0)); skyU.hor.value.copy(cHor[0]).lerp(cHor[2], day).lerp(cHor[3], dusk).multiplyScalar(grey + (G.flash > 0 ? G.flash * 3 : 0)); skyU.sunCol.value.set(el > 0 ? (dusk > 0.3 ? 0xffb070 : 0xfff0d8) : 0x9fb4d0);
  const sI = (el > 0 ? 0.25 + 0.75 * day * (1 - wx.cloud * 0.7) : 0.12) + G.flash * 2; sun.intensity = sI * Math.PI; sun.color.set(el > 0 ? (dusk > 0.3 ? 0xffb98a : 0xdfe6ea) : 0x8fa6c8); const hI = 0.16 + 0.75 * day + G.flash * 2; hemi.intensity = hI * Math.PI; hemi.color.copy(skyU.hor.value).multiplyScalar(1.25); scene.fog.color.copy(skyU.hor.value).multiplyScalar(0.96); scene.fog.density = 0.006 + wx.fog * 0.022 + wx.rain * 0.008 + (wx.cold ? 0.006 : 0);
  const snow = wx.cold * wx.rain, rain = wx.rain * (1 - wx.cold); rainM.visible = rain > 0.03; rainM.material.opacity = 0.12 + rain * 0.3; snowM.visible = snow > 0.03; lamp.intensity = night * 17;
  gU.wet.value += (rain - gU.wet.value) * Math.min(1, dt * 0.08); gU.gt.value += dt; gU.snowAmt.value += (snow - gU.snowAmt.value) * Math.min(1, dt * 0.05); vegU.snowAmt.value = gU.snowAmt.value; vegU.time.value += dt; vegU.wind.value = wx.wind; vegU.cam.value.copy(eye); vegU.fogC.value.copy(scene.fog.color); vegU.fogD.value = scene.fog.density; vegU.light.value.copy(hemi.color).multiplyScalar(hI * 0.85 + sI * 0.45); if (rain > 0.8) { G.thT -= dt; if (G.thT < 0) { G.thT = rr(18, 60); G.flash = 1; setTimeout(() => postEvent('thunder'), rr(400, 2600)); } } G.flash = Math.max(0, G.flash - dt * 4);
  return { rain, snow, night }; }
function precip(dt, w) { if (rainM.visible) { const n = Math.floor(RN * (0.15 + 0.85 * w.rain)), wxv = wx.wind * 5; for (let i = 0; i < RN; i++) { let y = rainS[i * 3 + 1] - dt * 24; if (y < 0) y += 26; rainS[i * 3 + 1] = y; const x = eye.x + rainS[i * 3] + (26 - y) * wxv * -0.03, z = eye.z + rainS[i * 3 + 2], k = i * 6, yy = eye.y - 9 + y, on = i < n ? 1 : 0; rainP[k] = x; rainP[k + 1] = yy; rainP[k + 2] = z; rainP[k + 3] = x + wxv * 0.02; rainP[k + 4] = yy + 0.55 * on; rainP[k + 5] = z; } rainGeo.attributes.position.needsUpdate = true; }
  if (snowM.visible) { const t = performance.now() / 1000; for (let i = 0; i < SNN; i++) { let y = snowP[i * 3 + 1] - dt * 1.3; if (y < 0) y += 18; snowP[i * 3 + 1] = y; } snowM.position.set(eye.x + Math.sin(t * 0.3) * wx.wind * 2, eye.y - 7, eye.z); snowGeo.attributes.position.needsUpdate = true; } }
const lamp = new THREE.PointLight(0xffd9a8, 0, 16, 2); scene.add(lamp);

export { wx, wt, DAY, weather, precip, lamp };
