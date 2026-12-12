import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const id of process.argv.slice(2)) { const d = await io.read('C:/Users/sicze/Documents/Fallow/public/scan/models/' + id + '.glb'); const out = [];
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const b = getBounds(n), tr = m.listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0); out.push(`${n.getName()}[${tr}t ${b.min.map(v => v.toFixed(2)).join(',')} .. ${b.max.map(v => v.toFixed(2)).join(',')} mats:${m.listPrimitives().map(p => p.getMaterial().getName() + (p.getMaterial().getAlphaMode() !== 'OPAQUE' ? '*' : '')).join('/')}]`); }
  console.log(id + ': ' + out.join('\n   ')); }
