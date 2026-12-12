// Headless screenshots on the GPU. usage: node tools/shot.mjs <outPrefix> '<json list of [name,x,z,yaw,pitch,js?]>' [--soft] [--w=1920 --h=1080]
import fs from 'node:fs'; import path from 'node:path'; import { open, enter } from './lib.mjs';
const args = process.argv.slice(2), flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), pos = args.filter(a => !a.startsWith('--'));
const out = pos[0] || 'shots/fallow', shots = pos[1] ? JSON.parse(pos[1].startsWith('@') ? fs.readFileSync(pos[1].slice(1), 'utf8') : pos[1]) : [['camp', 3, 9, 3.14, -0.08]];
fs.mkdirSync(path.dirname(out), { recursive: true });
const s = await open({ soft: 'soft' in flags, width: +(flags.w || 1280), height: +(flags.h || 720), query: flags.q ? '?q=' + flags.q : '' }), pg = s.page; console.log('gpu:', s.gpu);
await pg.waitForTimeout(800); if (flags.title) await pg.screenshot({ path: out + '-title.jpg', type: 'jpeg', quality: 82 }); await enter(pg);
if (flags.pre) await pg.evaluate(flags.pre);
for (const [name, x, z, yaw, pitch, js] of shots) {
  await pg.evaluate(([x, z, yaw, pitch, js]) => { const P = fallow.P; P.x = x; P.z = z; P.yaw = yaw; P.pitch = pitch; P.y = -50; if (js) (0, eval)(js); }, [x, z, yaw, pitch, js || null]);
  await pg.waitForTimeout(+(flags.wait || 1500)); await pg.screenshot({ path: `${out}-${name}.jpg`, type: 'jpeg', quality: 82 });
  const p = await pg.evaluate('({ms: fallow.perf.ms, calls: fallow.renderer.info.render.calls, tris: fallow.renderer.info.render.triangles})'); console.log(name.padEnd(14), 'frame', p.ms.toFixed(1).padStart(6), 'ms  calls', String(p.calls).padStart(5), ' tris', String(p.tris).padStart(8)); }
if (flags.eval) console.log('eval', JSON.stringify(await pg.evaluate(flags.eval)));
console.log('errors', s.errs.slice(0, 12)); await s.close();
