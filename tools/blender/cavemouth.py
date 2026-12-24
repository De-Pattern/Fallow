# The mouth of the island's cave, cut again out of the shape it had: a little larger, its flat faces broken into upright joints and fallen blocks as such rock breaks, its shadows worked out
# once and kept in its corners (red: how much sky a corner sees; green: edge or hollow; blue: which block it belongs to), and the places where moss, ferns and vines take hold.
#   node tools/cavemouth-pack.mjs out <folder>; python tools/blender/cavemouth.py <folder>; node tools/cavemouth-pack.mjs in <folder>
import bpy, sys, json, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D = sys.argv[1]; S = np.array([1.13, 1.17, 1.0], 'f4'); VOX = .042; T = time.time()
def soup(n): return np.fromfile(f'{D}/{n}.f32', '<f4').reshape(-1, 3, 3) * S
def h(i, j, k, s=0): v = np.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 19.19) * 43758.5453; return v - np.floor(v)
def noise(p, s=0):
    i = np.floor(p); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c, s) * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
def fbm(p, s=0, o=4): return sum(noise(p * 2 ** k, s + k) * .5 ** (k + 1) for k in range(o))
def cells(p, s):   # the nearest block and how far its edge is
    i = np.floor(p); d1 = np.full(len(p), 9.); d2 = d1.copy(); who = np.zeros(len(p))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                q = i + [a, b, c]; j = np.stack([h(q[:, 0], q[:, 1], q[:, 2], s + k) for k in range(3)], 1) * .86 + .07; e = np.abs(q + j - p); d = np.sqrt((e ** 2).sum(1)); n = h(q[:, 0], q[:, 1], q[:, 2], s + 5); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); who = np.where(m, n, who); d1 = np.where(m, d, d1)
    return who, d2 - d1
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def mesh_of(v, f, n='m'): m = bpy.data.meshes.new(n); m.from_pydata(v.tolist(), [], f.tolist()); m.update(); o = bpy.data.objects.new(n, m); bpy.context.collection.objects.link(o); return o
def arrays(o): m = o.data; m.calc_loop_triangles(); v = np.empty(len(m.vertices) * 3, 'f4'); m.vertices.foreach_get('co', v); f = np.empty(len(m.loop_triangles) * 3, 'i4'); m.loop_triangles.foreach_get('vertices', f); return v.reshape(-1, 3), f.reshape(-1, 3)
def normals(v, f): n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); r = np.zeros_like(v); [np.add.at(r, f[:, k], n) for k in range(3)]; return r / np.maximum(1e-9, np.linalg.norm(r, axis=1))[:, None]
def apply(o, kind, **k): bpy.context.view_layer.objects.active = o; m = o.modifiers.new('x', kind); [setattr(m, a, b) for a, b in k.items()]; bpy.ops.object.modifier_apply(modifier='x')
w = soup('wet').reshape(-1, 3); q, inv = np.unique(np.round(w, 3), axis=0, return_inverse=True); f = inv.reshape(-1, 3); f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
o = mesh_of(q, f); apply(o, 'SOLIDIFY', thickness=.1, offset=0); apply(o, 'REMESH', mode='VOXEL', voxel_size=VOX); v, f = arrays(o); print('remeshed', len(f), round(time.time() - T))
apply(o, 'SMOOTH', factor=.5, iterations=5); v, f = arrays(o)
# only what can be seen is kept: the insides of the blocks are not
def seen(v, n, bvh, k, far, seed=1):
    rng = np.random.default_rng(seed); r = np.zeros(len(v)); up = np.zeros(len(v)); d0 = rng.normal(size=(k, 3)); d0 /= np.linalg.norm(d0, axis=1)[:, None]
    for i in range(len(v)):
        p = v[i] + n[i] * .02; dd = d0 * np.sign(d0 @ n[i])[:, None]; s = 0; w = 0
        for d in dd:
            c = float(d @ n[i]); hit = bvh.ray_cast(Vector(p), Vector(d), far)[3]; g = c * (1 if d[1] > -.1 else .55); w += c; s += g * (1 if hit is None else min(1, hit / far) ** 1.5 * .6)
        r[i] = s / w
    return r
n = normals(v, f); bv = BVHTree.FromPolygons([Vector(a) for a in v], f.tolist()); a = seen(v, n, bv, 14, 9.); print('first look', round(time.time() - T))
hid = a < .012
for _ in range(2): m = np.ones(len(v), bool); [np.logical_and.at(m, f[:, k], hid[f[:, j]]) for k in range(3) for j in range(3)]; hid = m
f = f[~hid[f].all(1)]; use = np.unique(f); re = np.full(len(v), -1); re[use] = np.arange(len(use)); v = v[use]; f = re[f]; print('kept', len(f))
bpy.data.objects.remove(o); o = mesh_of(v, f); 
# the joints: tall blocks, then smaller ones broken from them, then the roughness of the break
def carve(p, n):
    wp = p + .22 * (np.stack([fbm(p * .9, 3), fbm(p * .9, 13), fbm(p * .9, 23)], 1) - .47); big, e1 = cells(wp * [2.1, .62, 2.1], 40); sm, e2 = cells(wp * [5.3, 2.1, 5.3] + 7, 60); top = ss(.35, .8, n[:, 1])
    d = (.30 * (big - .5) - .13 * (1 - ss(.0, .09, e1))) * (1 - .55 * top) + (.10 * (sm - .5) - .045 * (1 - ss(0, .1, e2))) * (.35 + .65 * ss(.35, .55, fbm(p * .8, 71))) + .07 * (fbm(p * 2.6, 81) - .47) + .03 * (fbm(p * 9, 91) - .47)
    inside = (1 - ss(1.75, 2.05, np.abs(p[:, 0]))) * ss(-.15, .5, p[:, 2]) * (1 - ss(2.9, 3.2, p[:, 1])); return d * (1 - inside) + inside * (np.minimum(d, .0) * .8 - .06), big, np.minimum(e1 * 2.5, e2 * 2)
for _ in range(4):   # directions that do not follow each lump, or the blocks would fan out
    if _ == 0: n = normals(v, f)
    s = n.copy(); [np.add.at(s, f[:, k], n[f[:, (k + 1) % 3]]) for k in range(3)]; n = s / np.maximum(1e-9, np.linalg.norm(s, axis=1))[:, None]
d, big, edge = carve(v, n); v2 = v + n * d[:, None]; o.data.vertices.foreach_set('co', v2.astype('f4').ravel()); o.data.update()
apply(o, 'DECIMATE', ratio=min(1, 105000 / len(f)), use_collapse_triangulate=True); v, f = arrays(o); print('carved', len(f), round(time.time() - T)); n = normals(v, f)
bv = BVHTree.FromPolygons([Vector(a) for a in v], f.tolist()); ao = np.clip(seen(v, n, bv, 40, 4.5) * 1.15, 0, 1); print('shadowed', round(time.time() - T))
# edges and hollows: how far a corner stands out from the ones round it
s = np.zeros_like(v); c = np.zeros(len(v)); [(np.add.at(s, f[:, k], v[f[:, j]]), np.add.at(c, f[:, k], 1)) for k in range(3) for j in range(3) if j != k]; cur = ((v - s / np.maximum(1, c)[:, None]) * n).sum(1); cur = np.clip(.5 + cur * 28, 0, 1)
# a second, softened copy of the shadow keeps single dark corners from showing as specks
for _ in range(2): s = ao.copy(); c = np.ones(len(v)); [(np.add.at(s, f[:, k], ao[f[:, j]]), np.add.at(c, f[:, k], 1)) for k in range(3) for j in range(3) if j != k]; ao = s / c
wp = v + .22 * (np.stack([fbm(v * .9, 3), fbm(v * .9, 13), fbm(v * .9, 23)], 1) - .47); big, _e = cells(wp * [2.1, .62, 2.1], 40)
v.astype('<f4').tofile(f'{D}/o_pos.bin'); n.astype('<f4').tofile(f'{D}/o_nor.bin'); (np.stack([ao, cur, big], 1) * 255).astype('u1').tofile(f'{D}/o_col.bin'); f.astype('<u4').tofile(f'{D}/o_ix.bin')
# where things grow
rng = np.random.default_rng(5); C = v[f].mean(1); N = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); A = np.linalg.norm(N, axis=1); N /= np.maximum(1e-9, A)[:, None]; fa = ao[f].mean(1); out = {'moss': [], 'fern': [], 'vine': []}
def scatter(mask, count, gap, key):
    i = np.flatnonzero(mask); i = rng.choice(i, min(len(i), 6000), replace=False, p=A[i] / A[i].sum()) if len(i) else i; got = []
    for k in i:
        p = C[k]
        if all((p[0] - g[0]) ** 2 + (p[1] - g[1]) ** 2 + (p[2] - g[2]) ** 2 > gap * gap for g in got): got.append([*p.tolist(), *N[k].tolist()])
        if len(got) >= count: break
    out[key] = [[round(x, 3) for x in g] for g in got]
free = ~((np.abs(C[:, 0]) < 1.5) & (C[:, 2] > -.6) & (C[:, 1] < 2.6)); scatter((N[:, 1] > .5) & (fa > .3) & free, 260, .13, 'moss'); scatter((N[:, 1] > .45) & (fa > .12) & (fa < .75) & (C[:, 1] < 2.9) & (C[:, 1] > -.2) & free, 16, .55, 'fern')
for x in np.linspace(-2.3, 2.4, 27):   # over the opening: the lip, found by looking up from below just in front of it, and at the face above it
    x += rng.uniform(-.07, .07); best = None
    for y in np.arange(3.5, 1.1, -.04):
        hit = bv.ray_cast(Vector((x, y, -2.5)), Vector((0, 0, 1)), 3.1)
        if hit[0] is None or hit[0].z > .35:
            if best: break
            continue
        best = [x, y, hit[0].z]
    if best: out['vine'].append([round(float(b), 3) for b in best])
json.dump(out, open(f'{D}/grow.json', 'w')); print({k: len(a) for k, a in out.items()}, v.min(0), v.max(0), round(time.time() - T))
