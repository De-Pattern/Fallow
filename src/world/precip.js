import * as THREE from 'three';
import { rr } from '../core/util.js';
import { scene } from './gfx.js';

const RN = 5000, rainGeo = new THREE.BufferGeometry(), rainP = new Float32Array(RN * 6), rainS = new Float32Array(RN * 3); for (let i = 0; i < RN; i++) { rainS[i * 3] = rr(-22, 22); rainS[i * 3 + 1] = rr(0, 26); rainS[i * 3 + 2] = rr(-22, 22); } rainGeo.setAttribute('position', new THREE.BufferAttribute(rainP, 3));
const rainM = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaeb8bd, transparent: true, opacity: 0.32, depthWrite: false })); rainM.frustumCulled = false; scene.add(rainM);
const SNN = 3500, snowGeo = new THREE.BufferGeometry(), snowP = new Float32Array(SNN * 3); for (let i = 0; i < SNN; i++) { snowP[i * 3] = rr(-20, 20); snowP[i * 3 + 1] = rr(0, 18); snowP[i * 3 + 2] = rr(-20, 20); } snowGeo.setAttribute('position', new THREE.BufferAttribute(snowP, 3));
const snowM = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xe8ecee, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false })); snowM.frustumCulled = false; scene.add(snowM);

export { RN, rainGeo, rainP, rainS, rainM, SNN, snowGeo, snowP, snowM };
