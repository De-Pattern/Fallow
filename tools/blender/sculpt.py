# The sculptor's tools shared by creatures.py and folk.py: limbs run into one another as a field, the field's skin, colour and weights by nearness, feathers, rods, and the file at the end.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector
OUT = sys.argv[1]; WANT = sys.argv[2:]; os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(7)
V = lambda *a: np.array(a, float)
def noise(p, f, s=0):
    q = p * f; i = np.floor(q); u = q - i; u = u * u * (3 - 2 * u); t = 0
    def h(c): return np.modf(np.abs(np.sin(c @ V(127.1, 311.7, 74.7) + s * 17.3) * 43758.5453))[0]
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): t = t + h(i + V(x, y, z)) * (u[:, 0] if x else 1 - u[:, 0]) * (u[:, 1] if y else 1 - u[:, 1]) * (u[:, 2] if z else 1 - u[:, 2])
    return t
# a limb: from a to b, its radii there, flattened along an axis (fl: x, y, z scale), its bone, its colour, how softly it runs into the rest
class L:
    def __init__(s, bone, a, b, ra, rb, col=(.2, .2, .2), k=.02, sc=(1, 1, 1), cut=False): s.bone, s.a, s.b, s.ra, s.rb, s.col, s.k, s.sc, s.cut = bone, V(*a), V(*b), ra, rb, V(*col), k, V(*sc), cut
    def d(s, p): sc = s.sc; q, a, b = p / sc, s.a / sc, s.b / sc; ab = b - a; h = np.clip((q - a) @ ab / max(ab @ ab, 1e-12), 0, 1); return (np.linalg.norm(q - a - h[:, None] * ab, axis=1) - (s.ra + (s.rb - s.ra) * h)) * sc.min()
def field(ls, p):
    d = np.full(len(p), 9.)
    for l in ls:
        if l.cut: continue
        e = l.d(p); h = np.maximum(l.k - np.abs(d - e), 0) / l.k; d = np.minimum(d, e) - h * h * l.k * .25
    for l in ls:
        if l.cut: e = -l.d(p); h = np.maximum(l.k - np.abs(d - e), 0) / l.k; d = np.maximum(d, e) + h * h * l.k * .25
    return d
# naive surface nets: one point to every cell the skin goes through, drawn onto the skin, a square across every edge that crosses it
def skin(ls, step, pad=.05, box=None):
    lo = np.min([np.minimum(l.a - max(l.ra, l.rb) * l.sc.max(), l.b - max(l.ra, l.rb) * l.sc.max()) for l in ls if not l.cut], 0) - pad; hi = np.max([np.maximum(l.a + max(l.ra, l.rb) * l.sc.max(), l.b + max(l.ra, l.rb) * l.sc.max()) for l in ls if not l.cut], 0) + pad
    if box: lo, hi = np.maximum(lo, box[0]), np.minimum(hi, box[1]); far = np.linalg.norm(hi - lo); ls = [l for l in ls if np.all(np.minimum(l.a, l.b) - max(l.ra, l.rb) * l.sc.max() - 2 * l.k < hi) and np.all(np.maximum(l.a, l.b) + max(l.ra, l.rb) * l.sc.max() + 2 * l.k > lo)]
    n = np.ceil((hi - lo) / step).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * step for i in range(3)]; D = np.zeros(n)
    yz = np.stack(np.meshgrid(ax[1], ax[2], indexing='ij'), -1).reshape(-1, 2)
    for i in range(n[0]): D[i] = field(ls, np.column_stack([np.full(len(yz), ax[0][i]), yz])).reshape(n[1], n[2])
    S = D < 0; c = np.zeros(n - 1, int)
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): c += S[x:n[0] - 1 + x, y:n[1] - 1 + y, z:n[2] - 1 + z]
    act = (c > 0) & (c < 8); idx = np.full(act.shape, -1); idx[act] = np.arange(act.sum()); P = lo + (np.argwhere(act) + .5) * step
    def grad(q, e=step * .5): return np.stack([(field(ls, q + V(*(e if j == i else 0 for j in range(3)))) - field(ls, q - V(*(e if j == i else 0 for j in range(3))))) for i in range(3)], 1) / (2 * e)
    for _ in range(4): g = grad(P); P = P - (field(ls, P) / np.maximum((g * g).sum(1), .2))[:, None] * g * .8
    F = []
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3; s0 = np.take(S, range(n[a] - 1), a); s1 = np.take(S, range(1, n[a]), a); cr = np.argwhere(s0 != s1); cr = cr[(cr[:, b] > 0) & (cr[:, d] > 0) & (cr[:, b] < n[b] - 1) & (cr[:, d] < n[d] - 1)]
        q = []
        for db, dd in ((-1, -1), (0, -1), (0, 0), (-1, 0)): e = cr.copy(); e[:, b] += db; e[:, d] += dd; q.append(idx[e[:, 0], e[:, 1], e[:, 2]])
        q = np.stack(q, 1); fl = s0[cr[:, 0], cr[:, 1], cr[:, 2]]; q[~fl] = q[~fl][:, ::-1]; F.append(q)
    return P, np.concatenate(F), grad(P)
class Body:
    def __init__(s, bones): s.B = bones; s.P, s.F, s.C, s.W, s.M = [], [], [], [], []; s.n = 0; s.names = list(bones)
    def add(s, P, F, C, W, m): s.P.append(P); s.F += [tuple(int(i) + s.n for i in f) for f in F]; s.C.append(np.broadcast_to(C, (len(P), 3))); s.W += W; s.M += [m] * len(F); s.n += len(P)
    def flesh(s, ls, step, mat, paint=None, soft=.03, box=None, disp=None):
        P, F, N = skin(ls, step, box=box); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); P = P + N * disp(P, N)[:, None] if disp else P; solid = [l for l in ls if not l.cut and l.bone]; D = np.stack([l.d(P) for l in solid], 1); w = np.exp(-np.maximum(D - D.min(1, keepdims=True), 0) / soft); w[w < .04] = 0; w /= w.sum(1, keepdims=True); C = w @ np.stack([l.col for l in solid]); C = paint(P, N, C) if paint else C; W = []
        for r in w:
            d = {}
            for x, l in zip(r, solid):
                if x > 0: d[l.bone] = d.get(l.bone, 0) + x
            W.append(d)
        s.add(P, F, np.clip(C, 0, 1), W, mat)
    # a blade: a leaf-shaped sheet along a line (a feather, a fin's web), bent, with a rib down it
    def blade(s, bone, a, d, side, length, width, col, col2, mat, bend=0., n=6, tipw=.25, up=None, cup=.12, two=None):
        d = d / np.linalg.norm(d); side = side - d * (side @ d); side /= np.linalg.norm(side); nn = np.cross(d, side); P, C, F, W = [], [], [], []
        for i in range(n + 1):
            t = i / n; w = width * (math.sin(math.pi * min(1, t * .9 + .12)) ** .55) * (1 - t * (1 - tipw)) if i < n else width * tipw * .25; c = a + d * length * t + nn * bend * length * t * t
            for j, u in enumerate((-1, 0, 1)): P.append(c + side * w * u * (.62 if u < 0 else 1) + nn * (cup * w * (1 - abs(u)))); C.append(V(*col) * (1 - t) + V(*col2) * t if u else (V(*col) * (1 - t) + V(*col2) * t) * .7); W.append({bone: 1} if not two else {bone: 1 - t, two: t})
        for i in range(n):
            for j in (0, 1): k = i * 3 + j; F.append((k, k + 1, k + 4, k + 3))
        s.add(np.array(P), F, np.array(C), W, mat)
    def ball(s, bone, c, r, col, mat, sc=(1, 1, 1), n=10):
        P, F = [], []
        for i in range(n + 1):
            for j in range(2 * n): a, b = math.pi * i / n, math.pi * j / n; P.append(V(*c) + r * V(math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)) * V(*sc))
        for i in range(n):
            for j in range(2 * n): k = i * 2 * n; F.append((k + j, k + (j + 1) % (2 * n), k + 2 * n + (j + 1) % (2 * n), k + 2 * n + j))
        s.add(np.array(P), F, V(*col), [{bone: 1}] * len(P), mat)
    def rod(s, bone, pts, rs, col, mat, n=6):
        pts = [V(*p) for p in pts]; P, F = [], []
        for i, p in enumerate(pts):
            t = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.cross(t, V(.31, .95, .1)); a /= np.linalg.norm(a); b = np.cross(t, a)
            for j in range(n): h = 2 * math.pi * j / n; P.append(p + (a * math.cos(h) + b * math.sin(h)) * rs[i])
        for i in range(len(pts) - 1):
            for j in range(n): k = i * n; F.append((k + j, k + (j + 1) % n, k + n + (j + 1) % n, k + n + j))
        F.append(tuple(range(n))[::-1]); F.append(tuple((len(pts) - 1) * n + j for j in range(n))); s.add(np.array(P), F, V(*col), [{bone: 1}] * len(P), mat)
    # out: the game's axes are y up, front -z. Blender's are z up: (x, y, z) -> (x, -z, y)
    def save(s, name, mats, tris):
        bpy.ops.wm.read_factory_settings(use_empty=True); P = np.concatenate(s.P); C = np.concatenate(s.C); me = bpy.data.meshes.new(name); me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], s.F); mi = {}
        for m, (r, two) in mats.items(): x = bpy.data.materials.new(m); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = r; at = x.node_tree.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'; x.node_tree.links.new(at.outputs[0], b.inputs['Base Color']); x.use_backface_culling = not two; mi[m] = len(me.materials); me.materials.append(x)
        me.polygons.foreach_set('material_index', [mi[m] for m in s.M]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).ravel())
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); G = {n: o.vertex_groups.new(name=n) for n in s.names}
        for i, d in enumerate(s.W):
            for n, w in d.items(): G[n].add([i], w, 'REPLACE')
        bpy.context.view_layer.objects.active = o; o.select_set(True); have = sum(len(p.vertices) - 2 for p in me.polygons)
        if have > tris: md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / have; bpy.ops.object.modifier_apply(modifier='d')
        ad = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', ad); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); E = {}
        for n, (h, par) in s.B.items(): e = ad.edit_bones.new(n); e.head = (h[0], -h[2], h[1]); e.tail = e.head + Vector((0, 0, .05)); e.parent = E.get(par); E[n] = e
        bpy.ops.object.mode_set(mode='OBJECT'); o.parent = ao; o.modifiers.new('a', 'ARMATURE').object = ao; f = os.path.join(OUT, name + '.glb')
        bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True); print(name, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles', os.path.getsize(f) // 1024, 'KB')

