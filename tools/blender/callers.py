# The two who answer their doors in the Quiet, and the one on the porch swing. Bodies: tools/blender/mh.py. Everything else is made here: how they stand, their eyes and teeth, every lash and
# lock, the clothes let fall on them as cloth, the gloves, and the skin painted at the size of a pore.
#   FALLOW_MH=<folder> python tools/blender/callers.py <out folder> [woman man ghost]        then: node tools/callers-pack.mjs <out folder>
import sys, os, math, json, time, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, mh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
OUT = sys.argv[1]; WHO = sys.argv[2:] or ['woman', 'man']; os.makedirs(OUT, exist_ok=True); FAST = bool(os.environ.get('FAST')); E = 'expression/units/caucasian/'; A = lambda *a: np.array(a, float); nrm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def h3(c, s): q = np.sin(c @ A(127.1, 311.7, 74.7) + s * 17.3) * 43758.5453; return q - np.floor(q)
def noise(p, f, s=0):
    q = p * f; i = np.floor(q); u = q - i; u = u * u * (3 - 2 * u); t = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): t = t + h3(i + A(x, y, z), s) * (u[:, 0] if x else 1 - u[:, 0]) * (u[:, 1] if y else 1 - u[:, 1]) * (u[:, 2] if z else 1 - u[:, 2])
    return t
def fbm(p, f, s=0, o=3): return sum(noise(p, f * 2.1 ** i, s + i) * .5 ** i for i in range(o)) / sum(.5 ** i for i in range(o))
def cell(p, f, s=0):
    q = p * f; i = np.floor(q); m = np.full(len(p), 9.)
    for x in (-1, 0, 1):
        for y in (-1, 0, 1):
            for z in (-1, 0, 1): c = i + A(x, y, z); o = np.stack([h3(c, s), h3(c, s + 1), h3(c, s + 2)], 1); m = np.minimum(m, ((c + o - q) ** 2).sum(1))
    return np.sqrt(m)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def turn(axis, a): axis = axis / np.linalg.norm(axis); K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def onto(a, b): a, b = nrm(a), nrm(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-8 else turn(c, math.atan2(s, a @ b))
def mesh(name, P, F): me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in P], [], [tuple(f) for f in F]); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def normals(P, F): n = np.zeros_like(P); F = np.asarray(F); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]) if F.shape[1] == 4 else F; c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, i], c) for i in range(3)]; return nrm(n)
# one round of subdivision as something done to any numbers that lie on the points: places, weights, how far a shape moves them
class Sub:
    def __init__(s, F, UV=None, levels=1):
        ids = sorted({i for f in F for i in f}); s.ids = np.array(ids); m = {a: i for i, a in enumerate(ids)}; s.f0 = [tuple(m[i] for i in f) for f in F]; s.o = mesh('sub', np.zeros((len(ids), 3)), s.f0)
        if UV is not None: l = s.o.data.uv_layers.new(name='u'); l.data.foreach_set('uv', np.array([q for f in UV for q in f]).ravel())
        d = s.o.modifiers.new('s', 'SUBSURF'); d.levels = levels; d.use_limit_surface = False; d.boundary_smooth = 'PRESERVE_CORNERS'; s.F = None
    def __call__(s, D):
        D = np.asarray(D, float)[s.ids]; one = D.ndim == 1; D = D[:, None] if one else D; w = D.shape[1]; pad = (-w) % 3; D = np.pad(D, ((0, 0), (0, pad))); out = []
        for i in range(0, w + pad, 3):
            s.o.data.vertices.foreach_set('co', D[:, i:i + 3].ravel()); s.o.data.update(); dg = bpy.context.evaluated_depsgraph_get(); e = s.o.evaluated_get(dg).data; a = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', a); out.append(a.reshape(-1, 3).astype(float))
            if s.F is None:
                s.F = np.array([tuple(p.vertices) for p in e.polygons]); s.UV = None
                if e.uv_layers: u = np.empty(len(e.loops) * 2, np.float32); e.uv_layers[0].data.foreach_get('uv', u); s.UV = u.reshape(-1, 4, 2)
        r = np.concatenate(out, 1)[:, :w]; return r[:, 0] if one else r
    def done(s): bpy.data.objects.remove(s.o)
# how each of them is made, and how they stand: where the elbows and wrists go, how the hands turn and the fingers curl
FEM = {'macrodetails/caucasian-female-young': .60, 'macrodetails/caucasian-female-old': .40, 'macrodetails/height/female-young-averagemuscle-averageweight-maxheight': .18, 'head/head-fat-decr': .6, 'head/head-scale-vert-incr': .4, 'cheek/*-cheek-bones-incr': .7, 'cheek/*-cheek-volume-decr': .7, 'nose/nose-scale-horiz-decr': .35, 'nose/nose-hump-incr': .2, 'mouth/mouth-scale-horiz-incr': .25, 'mouth/mouth-angles-down': .35, 'eyes/*-eye-bag-incr': .6, 'eyes/*-eye-scale-incr': .35, 'neck/neck-scale-vert-incr': .5, 'chin/chin-jaw-drop-incr': .2}
MAS = {'macrodetails/caucasian-male-young': .45, 'macrodetails/caucasian-male-old': .55, 'macrodetails/height/male-young-averagemuscle-averageweight-maxheight': .16, 'head/head-fat-decr': .7, 'head/head-rectangular': .4, 'cheek/*-cheek-bones-incr': .6, 'cheek/*-cheek-volume-decr': .9, 'nose/nose-hump-incr': .6, 'nose/nose-scale-vert-incr': .35, 'eyes/*-eye-bag-incr': .9, 'eyes/*-eye-scale-incr': .25, 'forehead/forehead-temple-decr': .5, 'neck/neck-scale-vert-incr': .25, 'mouth/mouth-angles-down': .4, 'mouth/mouth-upperlip-volume-decr': .4}
OLD = {**FEM, 'macrodetails/caucasian-female-young': .15, 'macrodetails/caucasian-female-old': .85, 'cheek/*-cheek-volume-decr': 1., 'eyes/*-eye-bag-incr': 1.}
WAYS = {'woman': dict(mix=FEM, seed=3, tone=(.565, .395, .320), glove=(.028, .105, .270), cuff=.105, r=((-.30, -.075, -.165), (-.150, -.235, .055)), l=((.105, .045, -.235), (-.055, -.225, .055)), hair='long', sex=0, hip=.13),
        'man': dict(mix=MAS, seed=8, tone=(.530, .350, .275), glove=(.030, .240, .215), cuff=.085, r=((-.29, -.085, -.175), (-.160, -.225, .060)), l=((.115, .030, -.240), (-.015, -.205, .075)), hair='short', sex=1)}
WAYS['ghost'] = dict(mix=OLD, seed=21, tone=(.42, .40, .385), glove=(.4, .4, .4), cuff=.02, r=((-.085, -.075, -.27), (.105, -.215, -.050)), l=((.085, -.070, -.27), (-.085, -.225, -.035)), hair='long', sex=0, leg=1.06, sit=1)
MORPH = {'open': {E + 'mouth-open': .85, E + 'mouth-depression': .15}, 'wide': {E + 'eye-left-opened-up': 1.75, E + 'eye-right-opened-up': 1.75}, 'brow': {E + 'eyebrows-left-up': .9, E + 'eyebrows-right-up': .9, E + 'eyebrows-left-inner-up': 1.1, E + 'eyebrows-right-inner-up': 1.1}, 'blink': {E + 'eye-left-closure': 1., E + 'eye-right-closure': 1.}}
JOIN = [('toe', None), ('foot', 'root'), ('lowerleg', 'root'), ('upperleg', 'root'), ('pelvis', 'root'), ('breast', 'spine02'), ('shoulder01', None), ('metacarpal', 'wrist')]
def home(b):   # which of the bones that are kept a bone's share goes to
    side = b[-2:] if b[-2:] in ('.L', '.R') else ''
    if b.startswith(('toe', 'foot')): return 'foot' + side
    if b.startswith('lowerleg'): return 'lowerleg01' + side
    if b.startswith('upperleg'): return 'upperleg01' + side
    if b.startswith('pelvis'): return 'root'
    if b.startswith('breast'): return 'spine02'
    if b.startswith('metacarpal'): return 'wrist' + side
    if b.startswith('finger'): return b[:7] + '-' + ('1' if b[8] == '1' else '2') + side
    if b.startswith(('spine', 'neck', 'clavicle', 'shoulder', 'upperarm', 'lowerarm', 'wrist', 'root')): return b
    return 'head'
def cloth(o, pin, body, frames, bend=.4, mass=.3, gap=.004, stiff=14, shrink=0., fr=10):
    k = body.modifiers.get('k') or body.modifiers.new('k', 'COLLISION'); body.collision.thickness_outer = gap; body.collision.cloth_friction = fr
    g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(w), 'REPLACE') for i, w in pin]
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = 5; s.bending_stiffness = bend; s.air_damping = 2.; s.vertex_group_mass = 'pin'; s.shrink_min = shrink
    c = m.collision_settings; c.collision_quality = 3; c.distance_min = gap; c.use_self_collision = True; c.self_distance_min = .004; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; t0 = time.time(); sc = bpy.context.scene
    for f in range(1, frames + 1): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; P = np.array([v.co[:] for v in e.vertices]); o.modifiers.remove(m); print('  cloth', o.name, len(P), 'points', round(time.time() - t0, 1), 's', flush=True); return P
def smooth(P, F, n, k=.5, keep=None):
    F = np.asarray(F); ed = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1), axis=0); c = np.bincount(ed.ravel(), minlength=len(P))[:, None]; P = P.copy()
    for _ in range(n): S = np.zeros_like(P); np.add.at(S, ed[:, 0], P[ed[:, 1]]); np.add.at(S, ed[:, 1], P[ed[:, 0]]); Q = P + (S / np.maximum(c, 1) - P) * k; P = Q if keep is None else np.where(keep[:, None], P, Q)
    return P
def rim(F): e = {}; [e.__setitem__(tuple(sorted((f[i], f[(i + 1) % len(f)]))), e.get(tuple(sorted((f[i], f[(i + 1) % len(f)]))), 0) + 1) for f in F for i in range(len(f))]; return np.array(sorted({i for k, n in e.items() if n == 1 for i in k}))
# the edge of a cut that follows the squares of the body goes in steps: its line drawn even, and the cloth behind it brought along (the same done to every set of places in Q)
def even(F, *Q):
    F = np.asarray(F); e = {}; [e.__setitem__(k, e.get(k, 0) + 1) for f in F for i in range(4) for k in [tuple(sorted((int(f[i]), int(f[(i + 1) % 4]))))]]; ed = np.array([k for k, n in e.items() if n == 1]); al = np.array(list(e)); n = len(Q[0]); B = np.zeros(n, bool); B[ed.ravel()] = True; out = []
    def mean(X, ed): c = np.bincount(ed.ravel(), minlength=n)[:, None]; S = np.zeros_like(X); np.add.at(S, ed[:, 0], X[ed[:, 1]]); np.add.at(S, ed[:, 1], X[ed[:, 0]]); return S / np.maximum(c, 1)
    for P in Q:
        R = P.copy()
        for _ in range(30 if FAST else 150): M = mean(R, ed); R[B] = R[B] * .5 + M[B] * .5
        d = R - P; d[~B] = 0
        for _ in range(20 if FAST else 60): M = mean(d, al); d[~B] = M[~B] * .97
        out.append(P + d)
    return out
class Man:
    def __init__(s, name):
        s.name, s.w = name, WAYS[name]; s.prims = []; s.rng = np.random.default_rng(s.w['seed']); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.gravity = (0, 0, -9.81)
        v, vt, g = mh.base(); s.vt, s.g = vt, g; n = len(v); v = mh.shaped(v, s.w['mix']); sk = mh.skeleton(v); s.floor = mh.zup(v)[[i for f in g['body'] for i, _ in f], 2].min(); s.calm = mh.zup(v) - A(0, 0, s.floor)
        s.D = {k: mh.zup(sum(mh.shift(t, n, w) for t, w in m.items())) for k, m in MORPH.items()}
        s.J = {b: (mh.zup(h) - A(0, 0, s.floor), mh.zup(t) - A(0, 0, s.floor), p) for b, (h, t, p) in sk.items()}; s.tall(w=s.w.get('leg', 1.13)); s.stand(); s.weigh(n); print(name, 'height', round(s.calm[[i for f in g['body'] for i, _ in f], 2].max(), 3), flush=True)
    def tall(s, w):   # longer in the leg than anybody
        h = s.J['upperleg01.L'][0][2] - .06; f = lambda a: np.concatenate([a[..., :2], np.where(a[..., 2:] < h, a[..., 2:] * w, a[..., 2:] + h * (w - 1))], -1); hp = h + .06; nar = s.w.get('hip', 0.); g = f; f = lambda a: (lambda q: np.concatenate([q[..., :1] * (1 - nar * np.exp(-((a[..., 2:] - hp + .02) / .20) ** 2) * (np.abs(q[..., :1]) < .30)), q[..., 1:]], -1))(g(a)); s.calm = f(s.calm); s.J = {b: (f(p), f(q), k) for b, (p, q, k) in s.J.items()}
    # where every bone goes when they stand at the door
    def stand(s):
        R, T = {}, {}; J = s.J; w = s.w; extra = {}
        for sd, sg in (('.R', -1), ('.L', 1)):
            up, fo = w['r' if sg < 0 else 'l']; sh, el, wr = J['upperarm01' + sd][0], J['lowerarm01' + sd][0], J['wrist' + sd][0]; r1 = onto(el - sh, A(*up)); r2 = onto(r1 @ (wr - el), A(*fo)) ; extra['upperarm01' + sd] = r1; extra['lowerarm01' + sd] = r2; f = nrm(A(*fo))
            # the hand: turned about the forearm, then bent at the wrist
            tw = {('woman', -1): 1.15, ('woman', 1): -.55, ('man', -1): 1.1, ('man', 1): -.5, ('ghost', -1): .9, ('ghost', 1): .9}.get((s.name, sg), 0) * sg; extra['lowerarm02' + sd] = turn(f, tw * .55); extra['wrist' + sd] = turn(f, tw * .45)
            for i in range(1, 6):
                for k in (1, 2, 3):
                    c = {-1: (.55, .75, .5), 1: (.30, .42, .28)}[sg][k - 1] * (1 + .12 * (i - 3) * sg + (.1 * math.sin(i * 7 + k))) ; extra[f'finger{i}-{k}{sd}'] = ('curl', c * (.55 if i == 1 else 1))
        for sd, sg in (('.R', -1), ('.L', 1)): extra['upperleg01' + sd] = turn(A(0, 1, 0), .125 * sg); extra['foot' + sd] = turn(A(0, 1, 0), -.10 * sg)
        if s.w.get('sit'):
            for sd, sg in (('.R', -1), ('.L', 1)): extra['upperleg01' + sd] = turn(A(0, 0, 1), -.06 * sg) @ turn(A(1, 0, 0), -1.42) @ turn(A(0, 1, 0), .20 * sg); extra['lowerleg01' + sd] = turn(A(1, 0, 0), 1.36 + .10 * sg); extra['foot' + sd] = turn(A(1, 0, 0), .30)
            extra['spine04'] = turn(A(1, 0, 0), .10); extra['neck03'] = turn(A(1, 0, 0), .20); extra['head'] = turn(A(0, 1, 0), .10)
        if s.w.get('kneel'):
            for sd, sg in (('.R', -1), ('.L', 1)): extra['upperleg01' + sd] = turn(A(0, 0, 1), .20 * sg) @ turn(A(1, 0, 0), -1.10 - .03 * sg); extra['lowerleg01' + sd] = turn(A(0, 0, 1), .32 * sg) @ turn(A(1, 0, 0), 2.60 + .03 * sg); extra['foot' + sd] = turn(A(1, 0, 0), .95)
        extra['spine03'] = turn(A(1, 0, 0), .06); extra['spine01'] = turn(A(1, 0, 0), .05); extra['neck01'] = turn(A(1, 0, 0), -.11)
        seen = []; go = lambda b: b in seen or ((go(J[b][2]) if J[b][2] else 0), seen.append(b)); [go(b) for b in J]
        for b in seen:
            h, t, p = J[b]; pr = R.get(p, np.eye(3)) if p else np.eye(3)
            q = extra.get(b, np.eye(3))
            if isinstance(q, tuple):   # a finger bends about the line across the palm
                sd = b[-2:]; k = nrm(J['finger2-1' + sd][0] - J['finger5-1' + sd][0]); d = nrm(J['finger3-1' + sd][0] - J['wrist' + sd][0]); pn = nrm(np.cross(k, d)); ax = k if not b.startswith('finger1') else nrm(np.cross(pn, nrm(J['finger1-3' + sd][1] - J['finger1-1' + sd][0]))); s.palm = pn; dn = pr @ ax; q = turn(dn, q[1] * (1 if sd == '.L' else 1) * s.sign(b, sd, ax, pn))
            R[b] = q @ pr; T[b] = (T[p] + pr @ (h - J[p][0])) if p else h.copy()
        s.R, s.T = R, T
    # which way round closes the hand: the way that brings the tip nearer the palm's side the thumb hangs on
    def sign(s, b, sd, ax, pn): d = nrm(s.J[b][1] - s.J[b][0]); th = s.J['finger1-2' + sd][0] - s.J['finger3-1' + sd][0]; pal = pn * np.sign(pn @ th); return 1 if (np.cross(ax, d) @ pal) > 0 else -1
    def weigh(s, n):
        W = {}
        for b, l in mh.weights().items():
            a = W.setdefault(b, np.zeros(n)); l = np.array(l); a[l[:, 0].astype(int)] += l[:, 1]
        tot = np.maximum(sum(W.values()), 1e-9); P = np.zeros((n, 3)); s.names = []; s.B = {}
        for b, a in W.items():
            a = a / tot; P += a[:, None] * ((s.calm - s.J[b][0]) @ s.R[b].T + s.T[b]); k = home(b)
            if k not in s.B: s.B[k] = np.zeros(n)
            s.B[k] += a
        free = sum(W.values()) < 1e-6; h = s.T['head'] - s.J['head'][0]; P[free] = (s.calm[free] - s.J['head'][0]) @ s.R['head'].T + s.T['head']; s.B['head'][free] = 1; s.P = P; s.dz = 0.
        if s.w.get('kneel'):
            s.dz = P[[i for f in s.g['body'] for i, _ in f], 2].min() - .012; P[:, 2] -= s.dz
            for b in s.T: s.T[b] = s.T[b] - A(0, 0, s.dz)
        for b in ('eye.L', 'eye.R'): s.B[b] = np.zeros(n)
        s.names = [b for b in s.J if b in s.B]; s.W = np.stack([s.B[b] for b in s.names], 1); s.hR = s.R['head']; s.M = {k: d @ s.hR.T for k, d in s.D.items()}
        par = lambda b: (lambda p: None if p is None else p if p in s.B else par(p))(s.J[b][2]); s.bones = [(b, [float(x) for x in (s.eye(b[-1])[0] if b.startswith('eye') else s.T[b])], 'head' if b.startswith('eye') else par(b)) for b in s.names]
    def eye(s, sd): ids = sorted({i for f in s.g['helper-%s-eye' % sd.lower()] for i, _ in f}); p = s.P[ids]; c = (p.max(0) + p.min(0)) / 2; return c, float(np.ptp(p, 0).max() / 2)
    # a piece for the file: four strongest bones, colours, two sets of places on a picture, shapes
    def put(s, mat, P, F, W, N=None, C=None, UV=None, morphs=None, X=None): s.prims.append(dict(mat=mat, P=np.asarray(P, float), F=np.asarray(F), W=W, N=N, C=C, UV=UV, M=morphs, X=X)); print('  ', mat, len(P), 'points', flush=True)
    # ---- the head: the body's own mesh once finer, its picture laid out afresh so that the face has most of it
    def head(s):
        J = s.J; zc = J['neck01'][0][2] - .075; body = s.g['body']; Fv, Fu, kind = [], [], []
        for f in body:
            c = np.mean([s.calm[i] for i, _ in f], 0); u = np.mean([s.vt[t] for _, t in f], 0)
            if c[2] < zc or abs(c[0]) > .15 and c[2] < J['neck02'][0][2]: continue
            k = 1 if u[0] > .74 and u[1] < .145 else 2 if u[0] < .16 and .53 < u[1] < .65 else 3 if u[0] < .62 else 0
            Fv.append([i for i, _ in f]); Fu.append([s.lay(s.vt[t], k) for _, t in f]); kind.append(k)
        sub = Sub(Fv, Fu, 1); s.hc = sub(s.calm); s.hP = sub(s.P); s.hF = sub.F; s.hUV = sub.UV; s.kind = np.repeat(np.array(kind), 4)
        s.hW = sub(s.W); s.hM = {k: sub(d) for k, d in s.M.items()}; sub.done(); s.hN = normals(s.hP, s.hF); s.hNc = normals(s.hc, s.hF); s.eyec = {}
        for sd in 'LR': ids = sorted({i for f in s.g['helper-%s-eye' % sd.lower()] for i, _ in f}); p = s.calm[ids]; s.eyec[sd] = (p.max(0) + p.min(0)) / 2
        s.runs = (s.eyec['L'] + A(.012, -.012, -.043)) if not s.w['sex'] else (s.eyec['R'] + A(-.010, -.010, -.050))
        a = {int(i) for f, k in zip(s.hF, s.kind) if k == 1 for i in f}; b = {int(i) for f, k in zip(s.hF, s.kind) if k == 0 for i in f}; s.seam = s.hc[sorted(a & b)]; print('  seam', len(s.seam), s.seam.min(0).round(3), s.seam.max(0).round(3))
    def lay(s, t, k):
        S = 2445.
        if k == 0: return ((t[0] - .635) * S / 1024 + .01, (t[1] - .145) * S / 2048 + .003)
        if k == 3: return ((t[0] - .20) * S / 1024 + .06, (t[1] - .985) * S / 2048 + .997)
        return (.985, .985) if k == 1 else (.985, .97)
    def raster(s, W=1024, H=2048):
        pos = np.zeros((H, W, 3)); nor = np.zeros((H, W, 3)); on = np.zeros((H, W), bool)
        for q, (f, k) in enumerate(zip(s.hF, s.kind)):
            if k in (1, 2): continue
            u = s.hUV[q] * A(W, H); u[:, 1] = H - u[:, 1]
            for t in ((0, 1, 2), (0, 2, 3)):
                a, b, c = u[list(t)]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - 1.5).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + 1.5).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
                if x1 <= x0 or y1 <= y0: continue
                X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
                if abs(d) < 1e-9: continue
                v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; e = 1.6 / math.sqrt(abs(d) + 1e-6); m = (v > -e) & (w > -e) & (v + w < 1 + e); inn = (v >= 0) & (w >= 0) & (v + w <= 1); m &= inn | ~on[y0:y1, x0:x1]
                if not m.any(): continue
                i = [int(f[j]) for j in t]; r = lambda D: D[i[0]] * (1 - v - w)[..., None] + D[i[1]] * v[..., None] + D[i[2]] * w[..., None]; pos[y0:y1, x0:x1][m] = r(s.hc)[m]; nor[y0:y1, x0:x1][m] = r(s.hNc)[m]; on[y0:y1, x0:x1] |= inn & m
        return pos, nor, np.abs(pos).sum(-1) > 0
    # how far a place on the head is over (above 0) the line the hair starts from
    def scalp(s, p):
        ec = (s.eyec['L'] + s.eyec['R']) / 2; c = A(0, s.J['head'][0][1] - .005, ec[2] + .035); d = nrm(p - c); az = np.abs(np.degrees(np.arctan2(d[..., 0], -d[..., 1]))); el = np.degrees(np.arcsin(np.clip(d[..., 2], -1, 1)))
        sx = s.w['sex']; line = np.interp(az, [0, 25, 45, 62, 78, 92, 104, 125, 180], [[40, 39, 33, 13, -8, -22, -12, -48, -56], [43, 47, 45, 24, 4, -18, -9, -36, -46]][sx]); return el - line
    def paint(s):
        W, H = 1024, 2048; pos, nor, on = s.raster(W, H); p, n = pos[on], nrm(nor[on]); w = s.w; sx = w['sex']; ec = s.eyec; hz = (ec['L'][2] + ec['R'][2]) / 2; m0 = s.seam.mean(0); hw = np.ptp(s.seam[:, 0]) / 2; print('  painting', len(p), 'texels', flush=True)
        col = np.tile(A(*w['tone']), (len(p), 1)); ht = np.zeros(len(p)); ro = np.full(len(p), .56)
        bl = fbm(p, 38, 1, 4) - .5; bl2 = fbm(p, 120, 5, 3) - .5; col *= (1 + .22 * bl + .10 * bl2)[:, None]; red = np.zeros(len(p))
        nose = A(0, 0, 0); front = p[:, 1] < s.J['head'][0][1] - .03; ny = p[(np.abs(p[:, 0]) < .006) & front & (p[:, 2] < hz - .01) & (p[:, 2] > m0[2] + .012)]; nose = ny[np.argmin(ny[:, 1])]; g = lambda c, r: np.exp(-((p - c) ** 2 / A(*np.broadcast_to(r, 3)) ** 2).sum(1))
        red += .8 * g(nose, (.015, .022, .013)); 
        for sd, sg in (('L', 1), ('R', -1)): red += .55 * g(ec[sd] + A(sg * .014, -.004, -.036), (.022, .03, .016)); ear = ss(.066, .076, p[:, 0] * sg) * ss(.05, .03, np.abs(p[:, 2] - hz + .02)) * (p[:, 1] > ec[sd][1] + .05); red += .7 * ear
        red = red * (.6 + 1.2 * np.clip(bl + .5, 0, 1)) + .35 * np.clip(bl2 * 3, 0, 1) * (p[:, 2] < hz); col *= 1 - np.clip(red, 0, 1.3)[:, None] * A(.05, .30, .30)
        for sd, sg in (('L', 1), ('R', -1)):   # tired: brown and violet in the hollows, wet pink at the rims
            d = (p - ec[sd]) / A(.019, .03, .0135); r = np.linalg.norm(d, axis=1); hol = np.exp(-((r - 1.0) / .42) ** 2) * front * np.where(p[:, 2] < ec[sd][2], 1., .75); col *= 1 - hol[:, None] * A(.26, .36, .27); e = (p - ec[sd]); rr = np.linalg.norm(e, axis=1); rim_ = ss(.0158, .0138, rr) * front; col = col * (1 - rim_[:, None] * .5) + rim_[:, None] * .5 * A(.56, .24, .21); ro = np.where(rim_ > .4, .28, ro)
            a = np.arctan2(e[:, 2], e[:, 0] * sg); crow = ss(.019, .024, rr) * ss(.045, .030, rr) * ss(.9, .3, np.abs(a)) * front; ht -= crow * 1.0e-4 * (.5 + .5 * np.sin(a * 24 + 3 * fbm(p, 90, 9, 2))) ** 3 * (1.6 if sx else 1); bag = np.exp(-((e[:, 2] + .0125 + 14 * e[:, 0] ** 2 + .0018 * np.sin(e[:, 0] * 300)) / .0011) ** 2) * ss(.022, .012, np.abs(e[:, 0])) * front; ht -= bag * 1.4e-4; col *= 1 - .12 * bag[:, None]
        # lips: from the mouth's seam outward, narrowing to the corners
        d = np.full(len(p), 9.); near = np.abs(p - m0).max(1) < .05; q = p[near]; d[near] = np.min(np.stack([np.linalg.norm(q - a, axis=1) for a in s.seam]), 0); lim = np.where(p[:, 2] > m0[2], .0075 if sx else .0085, .0095 if sx else .0105) * np.sqrt(np.clip(1 - (p[:, 0] / (hw * 1.08)) ** 2, 0, 1)); lip = ss(lim + .0009, lim - .0011, d + .0012 * bl2) * front * (lim > 0)
        col = col * (1 - lip[:, None]) + lip[:, None] * (A(.400, .205, .185) if sx else A(.430, .175, .170)) * (1 + .35 * bl2 + .15 * bl)[:, None]; ht -= lip * 1.5e-4 * (.5 + .5 * np.sin(p[:, 0] * 2600 + 5 * fbm(p, 300, 3, 2))) ** 2; ro = np.where(lip > .5, .40, ro)
        # pores and the net of lines between them; the lines of a forehead
        c1 = cell(p, 760, 2); c2 = cell(p, 1500, 7); oily = np.clip(1.2 * g(nose, (.02, .03, .03)) + .9 * sum(g(ec[k] + A(q * .008, -.01, -.036), (.024, .04, .018)) for k, q in (('L', 1), ('R', -1))) + .5 * g(A(0, nose[1], hz + .045), (.05, .05, .025)), 0, 1.2); face = front & (p[:, 2] > m0[2] - .06)
        ht -= (1 - lip) * ((1.1e-4 * oily + .22e-4 * face) * np.exp(-(c1 / .32) ** 2) + .32e-4 * np.exp(-(c2 / .4) ** 2)); ht += (1 - lip) * 2.4e-5 * (noise(p, 900, 4) - .5) + 9e-5 * (fbm(p, 210, 8, 2) - .5) * (1.5 if sx else 1); col *= (1 - .22 * oily * np.exp(-(c1 / .24) ** 2))[:, None]; ro -= .15 * oily; ro += .08 * bl2
        z = p[:, 2] - hz; wv = z + .003 * np.sin(p[:, 0] * 60) + .004 * (fbm(p, 60, 11, 2) - .5); fh = ss(.030, .040, z) * ss(.078, .062, z) * ss(.055, .03, np.abs(p[:, 0])) * front; ln = np.abs(((wv / .0105) % 1) - .5); ht -= fh * (1.7e-4 if sx else .9e-4) * np.exp(-((ln) / .055) ** 2) * (.4 + noise(p, 45, 13)); nk = (p[:, 2] < m0[2] - .07); ln = np.abs((((p[:, 2] + .15 * p[:, 1] + .006 * fbm(p, 30, 21, 2)) / .021) % 1) - .5); ht -= nk * 1.6e-4 * np.exp(-(ln / .04) ** 2)
        for k in range(26): c = p[s.rng.integers(len(p))]; r = s.rng.uniform(.0006, .0016); q = np.exp(-((p - c) ** 2).sum(1) / r ** 2); col *= 1 - q[:, None] * A(.35, .5, .55); ht += q * 6e-5 * (k % 3 == 0)
        if sx and not s.w.get('shaven'): # three days of beard
            bd = ss(.012, -.006, z + .052 - .55 * np.clip(np.abs(p[:, 0]) - .035, 0, 1)) * ss(-.155, -.125, z) * (1 - lip) * (p[:, 1] < s.J['head'][0][1] + .012); bd *= 1 - .7 * g(A(0, m0[1], m0[2] - .018), (.02, .03, .006)); c3 = cell(p, 900, 31); col *= (1 - bd * (.16 + .52 * np.exp(-(c3 / .30) ** 2)))[:, None]; col = col * (1 - .10 * bd[:, None]) + .10 * bd[:, None] * A(.25, .27, .29); ht += bd * 7e-5 * np.exp(-(c3 / .28) ** 2)
        if s.w.get('face'): col, ht, ro = s.w['face'](s, p, n, col, ht, ro, dict(hz=hz, m0=m0, hw=hw, ec=ec, nose=nose, front=front, g=g, lip=lip, bl=bl, bl2=bl2))
        else: hs = s.scalp(p); up = ss(-3, 7, hs + 14 * (noise(p, 420, 17) - .5)) * (.72 if sx else .92); col = col * (1 - up[:, None]) + up[:, None] * A(.050, .036, .027)
        # the place that has begun to run: raw, thin, wet
        mel = s.melt(p) * (0 if s.w.get('face') else 1); col = col * (1 - .42 * mel[:, None]) + .42 * mel[:, None] * A(.50, .185, .150); ro = ro * (1 - mel) + .20 * mel; ht *= 1 - .75 * mel
        img = np.tile(A(*w['tone']), (H, W, 1)); img[on] = np.clip(col, .004, 1); hh = np.zeros((H, W)); hh[on] = ht; rr = np.full((H, W), .55); rr[on] = np.clip(ro, .12, .95); img[:12, -40:] = 1
        tx = 2.7e-4; dx = (np.roll(hh, -1, 1) - np.roll(hh, 1, 1)) / (2 * tx); dy = (np.roll(hh, -1, 0) - np.roll(hh, 1, 0)) / (2 * tx); ok = on & np.roll(on, 1, 0) & np.roll(on, -1, 0) & np.roll(on, 1, 1) & np.roll(on, -1, 1); dx[~ok] = dy[~ok] = 0; N = nrm(np.stack([-dx, dy, np.ones_like(dx)], -1)); s.pic('skin_c', img, srgb=True); s.pic('skin_n', N * .5 + .5); s.pic('skin_r', np.stack([np.ones_like(rr), rr, np.zeros_like(rr)], -1), half=True)
    def melt(s, p):   # a small place under one eye, and three runs down from it
        d = p - s.runs; m = np.exp(-((d[:, 0] / .0125) ** 2 + (d[:, 1] / .03) ** 2 + (d[:, 2] / .0095) ** 2) ** 1.4)
        for x, l, r in ((-.006, .030, .0030), (.0015, .043, .0036), (.0085, .022, .0026)): t = np.clip(-d[:, 2] / l, 0, 1); q = np.exp(-((d[:, 0] - x - .002 * np.sin(d[:, 2] * 160)) / (r * (1 - .35 * t + .55 * np.exp(-((t - .93) / .09) ** 2)))) ** 2) * ss(.004, -.004, d[:, 2]) * ss(l * 1.05, l * .93, -d[:, 2]); m = np.maximum(m, q)
        return m * (np.abs(d[:, 1]) < .035)
    def pic(s, name, a, srgb=False, half=False, alpha=None):
        from PIL import Image
        a = np.clip(a, 0, 1); a = np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055) if srgb else a; im = Image.fromarray((a * 255 + .5).astype(np.uint8))
        if alpha is not None: im.putalpha(Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8)))
        if half: im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        im.save(os.path.join(OUT, f'{s.name}_{name}.png'))
    def skin(s):
        for ks, mat in (((0, 3), 'skin'), ((1, 2), 'mouth')):
            sel = np.isin(s.kind, ks); F = s.hF[sel]; C = np.ones((len(s.hP), 3))
            if mat == 'mouth': deep = ss(-.004, .030, s.hc[:, 1] - s.seam[:, 1].min()); C = (A(.36, .10, .09) * (1 - deep[:, None]) + A(.030, .006, .006) * deep[:, None]); soc = np.linalg.norm(s.hc - s.eyec['L'], axis=1) < .03; soc |= np.linalg.norm(s.hc - s.eyec['R'], axis=1) < .03; C[soc] = A(.30, .10, .09)
            s.put(mat, s.hP, F, s.hW, s.hN, C, s.hUV[sel] if mat == 'skin' else None, s.hM, s.melt(s.hc) if mat == 'skin' and not s.w.get('face') else None)
    def eyes(s):
        P, F, W, C, UV = [], [], [], [], []; n0 = 0; na, nr = 48, 26
        for sd in 'LR':
            c, r = s.eye(sd); r *= .992; pts, uv = [], []
            for i in range(nr + 1):
                th = 2.3 * (i / nr) ** 1.15; R = r * (1 + .055 * ss(.56, .30, th)); fl = R * math.cos(th) - (0)
                for k in range(na): a = k / na * 2 * math.pi; q = A(math.sin(th) * math.cos(a) * R, -fl, math.sin(th) * math.sin(a) * R); pts.append(s.hR @ q + c); uv.append((.5 + .49 * th / 2.3 * math.cos(a), .5 + .49 * th / 2.3 * math.sin(a)))
            f = [(i * na + k, i * na + (k + 1) % na, (i + 1) * na + (k + 1) % na, (i + 1) * na + k) for i in range(nr) for k in range(na)]; P += pts; F += [tuple(n0 + j for j in q) for q in f]; UV += [[uv[j] for j in q] for q in f]; w = np.zeros((len(pts), len(s.names))); w[:, s.names.index('eye.' + sd)] = 1; W.append(w); n0 += len(pts)
        P = np.array(P); F = np.array(F)[:, ::-1]; UV = np.array(UV)[:, ::-1]; N = normals(P, F); s.put('eye', P, F, np.concatenate(W), N, None, UV); S = 768; y, x = np.mgrid[0:S, 0:S]; x = (x + .5) / S * 2 - 1; y = 1 - (y + .5) / S * 2; r = np.hypot(x, y) / .98 * 2.3; a = np.arctan2(y, x); q = np.stack([x, y, 0 * x], -1).reshape(-1, 3); nz = lambda f, k: fbm(q, f, k, 3).reshape(S, S); ang = np.stack([np.cos(a) * 9, np.sin(a) * 9, r * 2.2], -1).reshape(-1, 3); fib = fbm(ang, 2.6, 3, 3).reshape(S, S); fib2 = fbm(ang, 6, 9, 2).reshape(S, S)
        col = np.stack([.66 - .10 * ss(.7, 1.3, r), .60 - .19 * ss(.7, 1.3, r), .54 - .18 * ss(.7, 1.3, r)], -1); vn = np.abs(nz(9, 5) - .5) + .35 * np.abs(nz(22, 8) - .5); ve = np.exp(-(vn / .013) ** 2) * ss(.62, .95, r); col = col * (1 - .55 * ve[..., None]) + .55 * ve[..., None] * A(.50, .10, .08); ir = ss(.515, .485, r + .012 * (fib2 - .5)); ic = (A(*s.w['iris']) if s.w.get('iris') else A(.115, .150, .165) if not s.w['sex'] else A(.120, .110, .070)) * (.35 + 1.5 * fib[..., None] ** 1.5 + .5 * np.exp(-((r[..., None] - .22) / .06) ** 2)); ic = ic * (1 - .8 * ss(.42, .50, r)[..., None]); col = col * (1 - ir[..., None]) + ir[..., None] * ic; pu = ss(.165, .140, r + .010 * (fib2 - .5)); col *= (1 - .985 * pu)[..., None]; s.pic('eye_c', col, srgb=True)
    def teeth(s):
        rng = s.rng; P, F, C, M = [], [], [], []; n0 = 0; nu, nv = 10, 8; body = [i for f in s.g['helper-upper-teeth'] for i, _ in f]
        for up in (1, 0):
            ids = np.array(sorted({i for f in s.g['helper-upper-teeth' if up else 'helper-lower-teeth'] for i, _ in f})); q = s.calm[ids]; x1 = np.abs(q[:, 0]).max(); yf, yb = q[:, 1].min(), q[:, 1].max(); zt, zb = q[:, 2].max(), q[:, 2].min(); wd = [.0085, .0068, .0078, .0072, .0070, .0100, .0098] if up else [.0054, .0060, .0070, .0072, .0072, .0108, .0100]; arc = lambda t: (x1 * .93 * math.sin(t), yb - (yb - yf - .003) * math.cos(t) ** 1.0)
            ts = np.linspace(0, 1.5, 200); L = np.cumsum([0] + [math.dist(arc(ts[i]), arc(ts[i + 1])) for i in range(199)])
            for sg in (1, -1):
                at = 0
                for j, wt in enumerate(wd):
                    t = np.interp(at + wt / 2, L, ts); at += wt * .985; x, y = arc(t); t2 = arc(t + .01); tn = nrm(A(t2[0] - x, t2[1] - y, 0)); ou = A(tn[1], -tn[0], 0); h = (.0105 if j < 3 else .0085) * (1.08 if j == 2 or j == 0 else 1) * (1 if up else .9); mid = A(x, y, (zt - .0065 - h / 2) if up else (zb + .006 + h / 2)); jit = rng.normal(0, 1, 4)
                    pts = []
                    for a in range(nv + 1):
                        ph = -math.pi / 2 + math.pi * a / nv
                        for b in range(nu): th = b / nu * 2 * math.pi; e = lambda v, k: math.copysign(abs(v) ** k, v); taper = 1 - .14 * (math.sin(ph) if up else -math.sin(ph)); pts.append(mid + tn * (e(math.cos(ph), .45) * e(math.cos(th), .55) * wt * .5 * taper) + ou * (e(math.cos(ph), .7) * e(math.sin(th), .8) * (.0036 if j < 3 else .0052)) + A(0, 0, e(math.sin(ph), .6) * h / 2) + ou * jit[0] * .0003 + A(0, 0, jit[1] * .0003))
                    pts = np.array(pts); pts[:, 0] *= sg; f = np.array([(a * nu + b, a * nu + (b + 1) % nu, (a + 1) * nu + (b + 1) % nu, (a + 1) * nu + b) for a in range(nv) for b in range(nu)]); f = f if sg > 0 else f[:, ::-1]; near = ids[np.argsort(np.linalg.norm(q - pts.mean(0), axis=1))[:4]]; v = (pts[:, 2] - mid[2]) / h * (1 if up else -1); stain = np.clip(.5 + v, 0, 1) ** 2; c = A(.60, .53, .40)[None] * (1 + .05 * jit[2]) * (1 - .45 * stain[:, None] * A(.3, .6, 1)); P.append(pts); F.append(f[:, ::-1] + n0); C.append(c); M.append({k: np.tile(d[near].mean(0), (len(pts), 1)) for k, d in s.M.items()}); n0 += len(pts)
            # the gum they stand in
            g = []; ng, nk = 40, 10; gz = (zt - .0055) if up else (zb + .005)
            for i in range(ng + 1):
                t = (i / ng * 2 - 1) * 1.5; x, y = arc(abs(t)); x = math.copysign(x, t); t2 = arc(abs(t) + .01); tn = nrm(A(t2[0] - abs(x), t2[1] - y, 0)); ou = A(tn[1] * math.copysign(1, t), -tn[0], 0)
                for k in range(nk): a = k / nk * 2 * math.pi; g.append(A(x, y, gz) + ou * .0050 * math.cos(a) + A(0, 0, .0052 * math.sin(a) + .0008 * math.sin(i * 1.9)))
            g = np.array(g); f = np.array([(i * nk + k, i * nk + (k + 1) % nk, (i + 1) * nk + (k + 1) % nk, (i + 1) * nk + k) for i in range(ng) for k in range(nk)]); P.append(g); F.append(f + n0); C.append(np.tile(A(.36, .115, .105), (len(g), 1))); n0 += len(g); d2 = np.argmin(np.linalg.norm(g[:, None] - q[None], axis=2), 1); M.append({k: d[ids[d2]] for k, d in s.M.items()})
        tg = s.g['helper-tongue']; sub = Sub([[i for i, _ in f] for f in tg]); tp = sub(s.calm); tm = {k: sub(d) for k, d in s.M.items()}; P.append(tp); F.append(sub.F + n0); C.append(A(.40, .15, .14) * (.8 + .4 * noise(tp, 700, 2))[:, None]); M.append(tm); sub.done()
        P = np.concatenate(P); F = np.concatenate(F); W = np.zeros((len(P), len(s.names))); W[:, s.names.index('head')] = 1; N = normals(P, F); Q = (P - s.J['head'][0]) @ s.hR.T + s.T['head']; back = ss(-.004, .030, P[:, 1] - s.seam[:, 1].min()); C = np.concatenate(C) * (1 - .8 * back[:, None]); s.put('mouth', Q, F, W, N @ s.hR.T, C, None, {k: np.concatenate([m[k] for m in M]) for k in s.M})
    # thin blades: lashes, brows. paths: (n, rows, 3), each blade as wide as wide, turned to face out
    def blades(s, mat, path, out, wide, w, m, C):
        n, r, _ = path.shape; tn = nrm(np.gradient(path, axis=1)); sd = nrm(np.cross(tn, out[:, None])); wd = wide[:, None, None] * (1 - np.linspace(0, 1, r) ** 1.6 * .92)[None, :, None] / 2; P = np.stack([path - sd * wd, path + sd * wd], 2).reshape(-1, 3); i = np.arange(n)[:, None] * r * 2 + np.arange(r - 1)[None] * 2; F = np.stack([i, i + 1, i + 3, i + 2], -1).reshape(-1, 4); rp = lambda a: np.repeat(a, r * 2, 0); s.put(mat, P, F, rp(w), rp(nrm(out)), rp(C), None, {k: rp(v) for k, v in m.items()})
    def lashes(s):
        rng = s.rng; paths, outs, ms, wide = [], [], [], []
        for sd in 'lr':
            c, _ = s.eye(sd.upper())
            for h, L, cnt, cu in (('2', .86, 2, 1), ('1', .5, 1, -1)):
                for f in s.g[f'helper-{sd}-eyelashes-{h}']:
                    ids = [i for i, _ in f]; o = np.argsort(np.linalg.norm(s.P[ids] - c, axis=1)); a, b = ids[o[0]], ids[o[1]]; cd = [ids[o[2]], ids[o[3]]]; ia = ids.index(a); nb = [ids[(ia + 1) % 4], ids[(ia - 1) % 4]]; d = nb[0] if nb[1] == b else nb[1]; e = [i for i in cd if i != d]; e = e[0] if e else cd[0]
                    if d == b: continue
                    for _ in range(cnt):
                        t = rng.uniform(); r0 = s.P[a] * (1 - t) + s.P[b] * t; r1 = s.P[d] * (1 - t) + s.P[e] * t; v = (r1 - r0); v = nrm(v) * rng.uniform(.0062, .0088) * L * (.75 if s.w['sex'] else 1); fw = s.hR @ A(0, -1, 0); u = np.linspace(0, 1, 5)[:, None]; up = s.hR @ A(0, 0, 1); paths.append(r0 + v * u * (1 - .15 * u) + up * cu * .0022 * L * u ** 2 + s.hR @ A(rng.normal(0, .0009), 0, 0) * u); outs.append(nrm(up * cu * .6 + fw)); ms.append([a, b, t]); wide.append(.00021)
        n = len(paths); m = {k: np.array([d[a] * (1 - t) + d[b] * t for a, b, t in ms]) for k, d in s.M.items()}; w = np.zeros((n, len(s.names))); w[:, s.names.index('head')] = 1; s.blades('lash', np.array(paths), np.array(outs), np.array(wide), w, m, np.tile(A(.018, .012, .010), (n, 1)))
        # the brows: hair by hair, up at the nose and lying outward further on
        p = s.hc; ids = np.where(s.hW[:, s.names.index('head')] > .9)[0]; paths, outs, mi = [], [], []; bv = BVHTree.FromPolygons([tuple(q) for q in s.hc], [tuple(map(int, f)) for f in s.hF])
        for sd, sg in (('L', 1), ('R', -1)):
            e = s.eyec[sd]
            for k in range(330 if s.w['sex'] else 210):
                t = rng.uniform() ** .85; th = (.0052 if s.w['sex'] else .0036) * (1 - .75 * t ** 2) * (.6 + .4 * ss(0, .12, t)); x = e[0] + sg * (-.017 + .046 * t); z = e[2] + .0205 + .0062 * math.sin(min(t / .68, 1) * 1.57) - .010 * max(0, t - .68) / .32 + rng.normal(0, .42) * th; hit = bv.ray_cast(Vector((x, e[1] - .08, z)), Vector((0, 1, 0)))
                if hit[0] is None: continue
                o, nn = np.array(hit[0]), np.array(hit[1]); nn = nn if nn[1] < 0 else -nn; dr = nrm(A(sg * (.35 + .9 * t), 0, .95 * (1 - t) ** 1.4 - .12 + rng.normal(0, .12))); dr = nrm(dr - nn * (dr @ nn)); L = rng.uniform(.0055, .0095); u = np.linspace(0, 1, 5)[:, None]; path = o + dr * L * u + nn * (.0003 + .0011 * np.sin(u * 2.6) * rng.uniform(.5, 1.2)); paths.append((path - s.J['head'][0]) @ s.hR.T + s.T['head']); outs.append(s.hR @ nn); mi.append(ids[np.argmin(((p[ids] - o) ** 2).sum(1))])
        n = len(paths); w = np.zeros((n, len(s.names))); w[:, s.names.index('head')] = 1; s.blades('lash', np.array(paths), np.array(outs), np.full(n, .00030), w, {k: d[mi] for k, d in s.hM.items()}, np.tile(A(*s.w.get('brow', (.045, .031, .022))), (n, 1)) * rng.uniform(.7, 1.5, (n, 1)))
    # ---- clothes. The body as it stands is what they fall on
    def solid(s):
        F = [[i for i, _ in f] for f in s.g['body']]; s.body = mesh('body', s.P, F); return s.body
    def arm(s, p):   # how far down the arm a place is from the shoulder (metres), and which arm; and how far up from the wrist
        sd = np.where(p[:, 0] > 0, 1, -1); out = np.full(len(p), -1.); up = np.full(len(p), 9.); ang = np.zeros(len(p))
        for k, sg in (('.L', 1), ('.R', -1)):
            a, e, w = s.J['upperarm01' + k][0], s.J['lowerarm01' + k][0], s.J['wrist' + k][0]; m = sd == sg; q = p[m]; d1, d2 = nrm(e - a), nrm(w - e); L1, L2 = np.linalg.norm(e - a), np.linalg.norm(w - e); t1 = (q - a) @ d1; t2 = (q - e) @ d2; lo = t2 > 0; t = np.where(lo, L1 + t2, np.minimum(t1, L1)); ax = np.where(lo[:, None], d2, d1); c = np.where(lo[:, None], e + t2[:, None] * d2, a + t1[:, None] * d1); r = q - c; u = nrm(np.cross(ax, A(0, 0, 1))); v = np.cross(ax, u); far = np.linalg.norm(r, axis=1) > .16; t = np.where(far, -1, t); out[m] = t; up[m] = L1 + L2 - t; ang[m] = np.arctan2((r * v).sum(1), (r * u).sum(1))
        return out, up, ang
    def clothuv(s, Pc, F, k=10.):
        t, _, ang = s.arm(Pc); fm = (t[F] > .015).all(1); th = np.arctan2(Pc[:, 0], -Pc[:, 1] - .02); uv = np.zeros((len(F), 4, 2)); a = np.where(fm[:, None], ang[F], th[F]); a = a[:, :1] + (a - a[:, :1] + np.pi) % (2 * np.pi) - np.pi; uv[..., 0] = a * np.where(fm, .058, .165)[:, None] * k; uv[..., 1] = np.where(fm[:, None], -t[F], Pc[F, 2]) * k; return uv
    def garment(s, lo, hi, cut, levels=2, skirt=None, hole=None):
        F = []
        for f in s.g['helper-tights']:
            c = np.mean([s.calm[i] for i, _ in f], 0)
            if c[2] < lo or c[2] > hi or (s.arm(c[None])[1][0] < cut): continue
            if hole and hole(c): continue
            F.append([i for i, _ in f])
        sub = Sub(F, None, levels); Pc, P, W = sub(s.calm), sub(s.P), sub(s.W); F = sub.F; sub.done(); return Pc, P, W, F
    def fold(s, P, F, W, UV, C, deep=.016, inn=.004):   # the turned-in edge of cloth, so that it has a thickness
        e = {}
        for q, f in enumerate(F):
            for i in range(4): a, b = int(f[i]), int(f[(i + 1) % 4]); e.setdefault((min(a, b), max(a, b)), []).append((a, b, q, i))
        N = normals(P, F); ed = [v[0] for v in e.values() if len(v) == 1]; R = sorted({i for a, b, _, _ in ed for i in (a, b)}); m = {i: len(P) + k for k, i in enumerate(R)}; ins = {i: np.zeros(3) for i in R}
        for a, b, q, i in ed: c = P[F[q]].mean(0) - (P[a] + P[b]) / 2; ins[a] += c; ins[b] += c
        P2 = np.array([P[i] - N[i] * inn + nrm(ins[i]) * deep for i in R]); F2 = np.array([(b, a, m[a], m[b]) for a, b, _, _ in ed]); U2 = np.array([[UV[q][(i + 1) % 4], UV[q][i], UV[q][i] + A(0, .1), UV[q][(i + 1) % 4] + A(0, .1)] for a, b, q, i in ed]); return np.concatenate([P, P2]), np.concatenate([F, F2]), np.concatenate([W, W[R]]), np.concatenate([UV, U2]), np.concatenate([C, C[R] * .5])
    def tile(s, name, fn, S=512, amp=1.):   # a small piece of cloth that repeats: how high it is, and how dark
        y, x = (np.mgrid[0:S, 0:S] + .5) / S; h, c = fn(x, y); dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * S / 2 * amp; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * S / 2 * amp; s.pic(name + '_n', nrm(np.stack([-dx, dy, np.ones_like(h)], -1)) * .5 + .5); s.pic(name + '_c', np.repeat(c[..., None], 3, 2), srgb=True)
    # how cloth creases where it is bent, drawn along or let fall in a heap: on the cut's own places (Pc), after the cloth has fallen. Gives the cloth moved, and how far up a ridge each place is
    def crease(s, Q, F, Pc, coat=0):
        J = s.J; N = normals(Q, F); rid = lambda p, sd=0, k=1.7: (1 - np.abs(2 * fbm(p, 1., 31 + sd, 2) - 1)) ** k; bell = lambda x, w: np.exp(-(x / w) ** 2); x, y, z = Pc.T; w = .62 if coat else 1.
        t, up, ang = s.arm(Pc); sl = ss(-.01, .05, t); L1 = np.linalg.norm(J['lowerarm01.L'][0] - J['upperarm01.L'][0]); sg = np.sign(x); a = np.stack([np.cos(ang) * 1.5, np.sin(ang) * 1.5], 1)
        r1 = rid(np.stack([t * 36 * w + .8 * np.sin(ang * 1. + sg), a[:, 0] + sg * 9, a[:, 1]], 1)); am = sl * (.0030 + .0100 * bell(t - L1, .075) + .0085 * bell(up - s.w['cuff'] - .075, .050) + .0055 * bell(t - .07, .06)); h = am * (r1 - .42); tot = am * r1; av = am.copy()
        hip = J['root'][0][2]; top = J['upperarm01.L'][0][2]; b = 1 - sl; ax = np.abs(x)
        for q, am, k in ((np.stack([x * 6, y * 6, z * 44 * w + 1.3 * np.sin(x * 11 + 1)], 1), .0085 * bell(z - hip - (.17 if coat else .075), .055), 1), (np.stack([(ax * .62 + z * .78) * 30 * w, (z * .62 - ax * .78) * 5 + sg * 7, y * 7], 1), .0060 * bell(z - top + .17, .10) * ss(.03, .12, ax), 2), (np.stack([x * 30 * w, y * 24 * w, z * 4.5], 1), .0040 * ss(top - .10, top - .28, z), 3), (np.stack([x * 34, y * 20, z * 8], 1), .0030 * bell(z - top - .01, .05), 4)):
            rr = rid(q, k); h = h + b * am * (rr - .42); tot = tot + b * am * rr; av = av + b * am
        return Q + N * h[:, None], np.clip(tot / np.maximum(av, 1e-6), 0, 1), av
    def finer(s, F, *D): x = Sub([tuple(int(i) for i in f) for f in F], None, 1); out = [x(d) for d in D]; F = x.F; x.done(); return (F, *out)
    def upper(s):   # (cut from coarser cloth than the trousers: finer, it gathered in small waves like nothing anybody wears)
        sx = s.w['sex']; J = s.J; hipz = J['root'][0][2] + (.0 if sx else -.030); fr = 14 if True else 46; hole = (lambda c: c[1] < J['neck01'][0][1] - .02 and c[2] > J['spine01'][0][2] + .035 and abs(c[0]) < .62 * (c[2] - J['spine01'][0][2] - .035)) if sx else (lambda c: c[1] < J['neck01'][0][1] and c[2] > J['neck01'][0][2] - .035 and abs(c[0]) < .05)
        Pc, P, W, F = s.garment(hipz, 9, s.w['cuff'] - .035, 1 if True else 2, hole=hole); n0 = len(P); P, Pc = even(F, P, Pc); N = normals(P, F); t, up, _ = s.arm(Pc); arm = ss(0, .06, t); P = P + N * ((.020 if sx else .011) + (.006 if sx else .010) * arm + (0 if sx else .012) * ss(hipz + .10, hipz + .02, Pc[:, 2]))[:, None]; B = rim(F); hem = [i for i in B if Pc[i, 2] < hipz + .06]; wr = [i for i in B if up[i] < .2]; nk = [i for i in B if i not in set(hem) | set(wr)]; pin = [(i, 1.) for i in nk] + [(i, .85) for i in wr]
        shoulder = np.where((Pc[:, 2] > J['upperarm01.L'][0][2] - .02) & (np.abs(Pc[:, 0]) < .16))[0]; pin += [(i, .12) for i in shoulder if i not in set(nk)]
        if sx: # the skirt of the coat: ring under ring down to the calf
            R = 20 if False else 9; H = P[hem].mean(0)[2] - s.w.get('tail', .40); hs = set(hem); ed = []
            for f in F:
                for i in range(4):
                    a, b = int(f[i]), int(f[(i + 1) % 4])
                    if a in hs and b in hs: ed.append((a, b))
            cnt = {}; [cnt.__setitem__((min(a, b), max(a, b)), cnt.get((min(a, b), max(a, b)), 0) + 1) for a, b in ed]; ed = [(a, b) for a, b in ed if cnt[(min(a, b), max(a, b))] == 1]; idx = {i: k for k, i in enumerate(hem)}; c = A(0, P[hem][:, 1].mean() * .5 + .0, 0); PP, WW, FF, CC = [P], [W], [F], [Pc]; prev = {i: i for i in hem}; b0 = P[hem]; z0 = b0[:, 2].mean()
            for r in range(1, R + 1): k = r / R; z = b0[:, 2] * (1 - k) + (H) * k; d = b0 - c; d[:, 2] = 0; q = c + d * (1 + .34 * k ** .8) + nrm(d) * .008; q[:, 2] = z; base = sum(len(x) for x in PP); cur = {i: base + idx[i] for i in hem}; FF.append(np.array([(b, a, cur[a], cur[b]) for a, b in ed])); prev_map = prev; FF[-1] = np.array([(prev_map[b], prev_map[a], cur[a], cur[b]) for a, b in ed]); prev = cur; PP.append(q); wb = np.zeros((len(hem), W.shape[1])); wb[:, s.names.index('root')] = 1; WW.append(wb); cc = Pc[hem].copy(); cc[:, 2] += z - b0[:, 2]; CC.append(cc)
            P, W, F, Pc = np.concatenate(PP), np.concatenate(WW), np.concatenate(FF), np.concatenate(CC)
            waist = J['spine04'][0][2] + .02; belt = [i for i in range(n0) if abs(Pc[i, 2] - waist) < .02 and t[i] < 0] if not s.w.get('suit') else []; pin += [(i, .8) for i in belt]
        else: pin += [(i, .55) for i in hem]
        o = mesh('upper', P, F); Q = cloth(o, pin, s.body, fr, bend=2.2 if sx else .9, mass=.4, gap=.004, stiff=22, shrink=-.035 if sx else -.055, fr=12); Q = smooth(Q, F, 2, .5); bpy.data.objects.remove(o)
        if sx: # the raw edge of the neck is laid flat and low, under the fall of the collar; and what is left of the sewing's ripples on the shoulders is pressed out
            nz = s.T['neck01'][2]; c = A(0, s.T['neck01'][1] + .014); r = np.hypot(Q[:, 0] - c[0], Q[:, 1] - c[1]); fr_ = ss(-.02, .03, Q[:, 1] - c[1] + .05); lim = nz - .046 - .030 * (1 - fr_); k = ss(.135, .100, r) * (Q[:, 2] > lim); Q[:, 2] = Q[:, 2] * (1 - k) + lim * k; sh = ss(.215, .175, r) * (Pc[:, 2] > nz + s.dz - .16); S = smooth(Q, F, 14, .5); Q = Q * (1 - sh[:, None]) + S * sh[:, None]; Q[:, 2] += .003 * sh
        else: nz = s.T['neck01'][2]; c = A(0, s.T['neck01'][1] + .012); r = np.hypot(Q[:, 0] - c[0], Q[:, 1] - c[1]); lim = nz - .038 + .30 * (Q[:, 1] - c[1]); k = ss(.108, .088, r) * (Q[:, 2] > lim); Q[:, 2] = Q[:, 2] * (1 - k) + lim * k; S = smooth(Q, F, 8, .5); k = ss(.150, .115, r) * (Pc[:, 2] > nz - .14); Q = Q * (1 - k[:, None]) + S * k[:, None] # the edge of the neck lies under the roll
        F, Q, Pc, W = s.finer(F, Q, Pc, W); Q, rd, ra = s.crease(Q, F, Pc, sx)
        if sx: # the skirt goes with the legs under it: below the hip each side of it is half its own leg's
            zh = J['root'][0][2] - .02; W = s.skirted(W, Pc[:, 0], Pc[:, 2], Q[:, 1])
        s.up = (Q, F, Pc)
        t, up, _ = s.arm(Pc); col = A(*s.w['suit']) if s.w.get('suit') else A(.205, .170, .118) if sx else A(.470, .405, .315); C = np.tile(col, (len(Q), 1)) * (.80 + .36 * fbm(Pc, 9, 4, 3))[:, None] * (1 + ss(.0, .006, ra) * .55 * (rd - .45))[:, None]; dirt = ss(.52, .78, fbm(Pc, 5, 77, 4)) * ss(J['spine01'][0][2], J['root'][0][2] - .3, Pc[:, 2]) + .8 * ss(.10, .0, up - s.w['cuff']) * (t > .05); C = C * (1 - .30 * np.clip(dirt, 0, 1)[:, None] * A(.7, .9, 1.15)); UV = s.clothuv(Pc, F, 10. if sx else 5.); N = normals(Q, F)
        if not sx: # ribbed ends
            rb = np.maximum(ss(.075, .065, Pc[:, 2] - hipz), ss(s.w['cuff'] + .035, s.w['cuff'] + .02, up) * (t > .1)); th = np.arctan2(Pc[:, 0], -Pc[:, 1] - .02); Q = Q - N * (rb * np.where(t > .1, .004, -.002))[:, None]; C *= (1 - .10 * rb)[:, None]
        Q, F2, W2, UV2, C2 = s.fold(Q, F, W, UV, C); s.put('coat' if sx else 'knit', Q, F2, W2, None, C2, UV2); s.upb = BVHTree.FromPolygons([tuple(p) for p in Q], [tuple(map(int, f)) for f in F2])
        if sx:
            s.tile('coat', lambda x, y: (.0011 * np.sin((x * 60 + y * 110) * 2 * np.pi) + .0004 * np.sin(y * 200 * np.pi), .86 + .14 * np.sin((x * 60 + y * 110) * 2 * np.pi)), amp=.9); s.dress()
        else:
            # a tile is twenty centimetres: two panels, each a cable of two strands crossing between columns of plain stitch, with a purl ditch at each side
            def knit(x, y):
                pa = (x * 2) % 1; cx = (pa - .30) / .17; ins = np.abs(cx) < 1; ph = y * 2 * np.pi * 3; c1, c2 = .48 * np.sin(ph), -.48 * np.sin(ph); b1, b2 = [np.sqrt(np.clip(1 - ((cx - c) / .50) ** 2, 0, 1)) for c in (c1, c2)]; over = np.cos(ph) > 0; rope = np.where(over, np.maximum(b1, .62 * b2), np.maximum(b2, .62 * b1)); lean = np.where((over & (b1 > .25)) | (~over & (b2 <= .25)), 1, -1) * np.cos(ph) * .9
                u = x * 34; v = y * 44; a = u % 1; m = np.abs(a - .5); wv = (v + m * 1.6 + np.where(ins, lean * cx * 1.6, 0)) % 1; st = np.sin(np.pi * np.clip(m / .5, 0, 1)) ** .6 * (.45 + .55 * np.sin(np.pi * wv) ** .8); ditch = np.exp(-((np.abs(cx) - 1.16) / .13) ** 2); moss = (np.sin(np.pi * u) * np.sin(np.pi * v)) ** 2; pl = pa > .62; body = np.where(pl & (pa < .92), .55 * moss + .25, st)
                rng = np.random.default_rng(5); S = x.shape[0]; fz = rng.normal(0, 1, (S, S)); fz = sum(np.roll(fz, k, 1) for k in range(5)) / 5; h = 1.6 * rope * ins + .62 * body * (1 - .55 * ditch) - .75 * ditch + .10 * fz; return .0062 * h, np.clip(.34 + .40 * body + .30 * rope * ins - .34 * ditch + .06 * fz, 0, 1)
            s.tile('knit', knit, 1024, amp=1.); s.roll()
    def ring(s, z, n=96, off=.006, bv=None, c=None, tilt=0., most=9.):   # a loop round whatever is there at a height
        out = []; c = A(0, -.01, 0) if c is None else c
        for i in range(n):
            a = i / n * 2 * math.pi; d = A(math.sin(a), -math.cos(a), 0); zz = z + tilt * math.cos(a); hit = (bv or s.upb).ray_cast(Vector(c + d * .6 + A(0, 0, zz)), Vector(-d), .59); out.append((np.array(hit[0]) if hit[0] is not None else c + d * .1 + A(0, 0, zz)) + d * off)
        out = np.array(out); r = np.minimum(np.linalg.norm((out - c)[:, :2], axis=1), most + off)
        for _ in range(6): r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2)
        for i in range(n): a = i / n * 2 * math.pi; out[i, :2] = c[:2] + A(math.sin(a), -math.cos(a)) * r[i]
        return out
    def loft(s, mat, rows, closed, col, w=None, uvk=10., N=None):
        rows = np.array(rows); m, n, _ = rows.shape; P = rows.reshape(-1, 3); nn = n if closed else n - 1; F = np.array([(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(m - 1) for k in range(nn)]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rows[m // 2], axis=0), axis=1))]); V = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rows[:, 0], axis=0), axis=1))]); L = np.append(L, L[-1] + .01); UV = np.array([[(L[k], V[i]), (L[k + 1], V[i]), (L[k + 1], V[i + 1]), (L[k], V[i + 1])] for i in range(m - 1) for k in range(nn)]) * uvk
        if w is None: w = s.near(P)
        if mat == 'coat': w = s.skirted(w, P[:, 0], P[:, 2] + s.dz, P[:, 1])
        s.put(mat, P, F, w, None, np.tile(A(*col), (len(P), 1)) if np.ndim(col) == 1 else col, UV)
    def skirted(s, W, x, z, y):   # whatever hangs below the hip: its front goes with the thigh under it, wholly, or the thigh comes through it; its back rather less
        n = s.names; zh = s.J['root'][0][2] - .02; armed = sum(W[:, i] for i, b in enumerate(n) if b.startswith(('upperarm', 'lowerarm', 'wrist', 'finger'))); leg = [i for i, b in enumerate(n) if 'leg' in b or b.startswith('foot')]; k = ss(zh + .07, zh - .07, z) * (.72 + .28 * ss(.06, -.03, y - s.J['root'][0][1])) * (armed < .02); sd = ss(-.075, .075, x)
        W = W.copy(); under = z < zh + .08; root = n.index('root'); W[:, root] += np.where(under & (armed < .02), W[:, leg].sum(1), 0); W[np.ix_(under & (armed < .02), leg)] = 0; W = W * (1 - k[:, None]); W[:, n.index('upperleg01.L')] += k * sd; W[:, n.index('upperleg01.R')] += k * (1 - sd); return W
    def near(s, P):   # the weights of the body where it is nearest
        ids = np.arange(13380); out = np.zeros((len(P), len(s.names)))
        for i in range(0, len(P), 400): d = ((P[i:i + 400, None] - s.P[None, ids]) ** 2).sum(2); k = np.argpartition(d, 6, 1)[:, :6]; w = 1 / (np.take_along_axis(d, k, 1) + 1e-5); out[i:i + 400] = (s.W[k] * w[..., None]).sum(1) / w.sum(1)[:, None]
        return out
    def roll(s):   # the roll of the sweater's neck
        z = s.T['neck01'][2]; bv = BVHTree.FromPolygons([tuple(p) for p in s.P], [tuple(i for i, _ in f) for f in s.g['body']]); c = A(0, s.T['neck01'][1] + .012, 0); rows = []
        for a, dz in ((.012, -.040), (.013, -.028), (.011, -.012), (.010, .004), (.013, .013), (.018, .010), (.020, -.003), (.021, -.020), (.022, -.036), (.019, -.044)): r = s.ring(z + dz, 110, a, bv, c, -.026, .068); th = np.linspace(0, 2 * np.pi, 110, False); r += nrm((r - c) * A(1, 1, 0)) * (.0011 * np.sin(th * 55))[:, None]; rows.append(r)
        s.loft('knit', rows[::-1], True, (.445, .380, .295))
    def dress(s):   # everything on a trench coat that is not the coat: the lap of its front, lapels, collar, buttons, belt, straps; and the shirt and tie under it
        J = s.J; T = s.T; col = A(.190, .156, .108); zt = J['spine01'][0][2] + .035; zw = J['spine04'][0][2] + .02; zh = J['root'][0][2] - .38; k0 = s.names.index('root')
        def on(x, z, off): h = s.upb.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return (np.array(h[0]) if h[0] is not None else A(x, -.13, z)) + A(0, -off, 0)
        zs = np.linspace(zt - .01, zh + .01, 60); s.loft('coat', [[on(-.062 - .010 * ss(zw, zt, z), z, o) for o in (.000, .0075)] + [on(-.055 + q, z, .0085 - .0085 * (q / .11) ** 3) for q in np.linspace(0, .11, 6)] for z in zs][::-1], False, col * 1.02)
        for sg in (1, -1): # lapels: from the lap up to the shoulder, folded back
            rows = []
            for i in range(15): u = i / 14; z = zt - .03 + .150 * u; inn = sg * (.006 + .085 * u ** 1.15); wd = .078 * math.sin(min(1, u * 1.35) * math.pi / 2) ** .8 * (1 if u < .72 else 1 - .9 * (u - .72)); rows.append([on(inn + sg * wd * q, z - .030 * q * u, .006 + .011 * math.sin(math.pi * min(1, q + .12)) + .002) for q in np.linspace(0, 1, 9)] + [on(inn + sg * wd, z - .030 * u, .0005)])
            rows = np.array(rows); K = rows.copy()
            for _ in range(14): K[1:-1] = K[1:-1] * .5 + (K[:-2] + K[2:]) * .25
            rows[:, :, 1] = np.minimum(K[:, :, 1], rows[:, :, 1]); rows = list(rows); s.loft('coat', rows if sg > 0 else [r[::-1] for r in rows], False, col * 1.06)
        c = A(0, T['neck01'][1] + .014, 0); bv = BVHTree.FromPolygons([tuple(p) for p in s.P], [tuple(i for i, _ in f) for f in s.g['body']]); n = 90; rows = []
        for off, dz in ((.015, -.044), (.016, -.020), (.018, .004), (.022, .016), (.028, .014), (.037, -.006), (.046, -.032), (.052, -.054), (.048, -.054)):
            r = s.ring(T['neck01'][2] + dz, n, off, bv, c, -.030, .072); r = r[8:-7]; th = np.linspace(-1, 1, len(r)); r[:, 2] -= .034 * np.abs(th) ** 4 * (1.2 if off > .03 else .8); r[:, 1] -= .006 * np.abs(th) ** 4; rows.append(r)
        s.loft('coat', rows[::-1], False, col * 1.05)
        # shirt and tie
        rows = [s.ring(T['neck01'][2] + dz, 80, o, bv, c, -.030, .070) for o, dz in ((.006, -.075), (.0065, -.05), (.006, -.02), (.0055, .004), (.0085, .010), (.0125, .004), (.0155, -.018), (.0165, -.030))]; s.loft('shirt', rows, True, (.50, .49, .455)); sub = []
        for f in s.g['body']:
            q = np.mean([s.calm[i] for i, _ in f], 0)
            if zt - .10 < q[2] < J['neck01'][0][2] - .015 and abs(q[0]) < .086 and q[1] < 0: sub.append([i for i, _ in f])
        x = Sub(sub, None, 1); P = x(s.P); W = x(s.W); P = P + normals(P, x.F) * .0055 + A(0, 0, 0); s.put('shirt', P, x.F, W, None, np.tile(A(.50, .49, .455), (len(P), 1)), np.array([[(p[0] * 10, p[2] * 10) for p in P[f]] for f in x.F])); x.done(); sb = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(map(int, f)) for f in s.prims[-1]['F']])
        def ons(x, z, off): h = sb.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return A(x, (h[0][1] if h[0] is not None else -.10) - off, z)
        top = T['neck01'][2] - .040; s.loft('tie', [[ons((.012 + .016 * ss(.02, .16, d)) * q, top - d, .010 - .006 * q * q) for q in np.linspace(-1, 1, 7)] for d in np.linspace(.018, .20, 16)][::-1], False, (.050, .022, .024)); s.loft('tie', [[ons((.017 - .006 * u) * q * (1 + .1 * math.sin(3.14 * u)), top + .012 - .036 * u, .013 + .008 * (1 - q * q) * math.sin(3.14 * (.15 + .7 * u))) for q in np.linspace(-1, 1, 9)] for u in np.linspace(0, 1, 8)][::-1], False, (.055, .024, .026))
        # buttons, four holes each; the belt pulled through its buckle and left hanging
        bt = []; [bt.append((x, z)) for z in np.linspace(zt - .055, zh + .24, 5) for x in (-.030, .085) if abs(z - zw) > .05]
        for x, z in bt: p = on(x, z, .010); n = 20; s.loft('horn', [[p + A(math.cos(-a) * r, -y, math.sin(-a) * r) for a in np.linspace(0, 2 * np.pi, n, False)] for r, y in ((.0132, -.004), (.0138, .000), (.0128, .0026), (.0105, .0030), (.0095, .0018), (.004, .0018), (.0002, .0018))], True, (.060, .036, .020))
        r = [s.ring(T['spine04'][2] + .02 + dz, 120, o) for o, dz in ((.004, -.026), (.0085, -.025), (.0095, 0), (.0085, .025), (.004, .026))]; s.loft('coat', r, True, col * .92); p = on(.02, T['spine04'][2] + .02, .012)
        for i, (x0, x1, z0, z1) in enumerate(((-.034, .034, .026, .034), (-.034, .034, -.034, -.026), (-.034, -.026, -.034, .034), (.026, .034, -.034, .034), (-.004, .004, -.034, .034))): q = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]; s.loft('horn', [[p + A(a, -y, b) for a, b in q] for y in (-.004, .005)] + [[p + A((x0 + x1) / 2, -.006, (z0 + z1) / 2)] * 4], True, (.070, .042, .022))
        s.loft('coat', [[on(.055 + .05 * u + q * .022, T['spine04'][2] + .01 - .30 * u, .012 + .006 * math.sin(u * 7) + .004 * q) for q in np.linspace(-1, 1, 5)] for u in np.linspace(0, 1, 18)][::-1], False, col * .94)
    def lower(s):
        sx = s.w['sex']; J = s.J; hi = J['spine04'][0][2] - .01; lo = J['foot.L'][0][2] + .0; Pc, P, W, F = s.garment(lo, hi, 0, 1); N = normals(P, F); kn = J['lowerleg01.L'][0][2]; hz = J['root'][0][2] - .015; P = P + N * (.0035 + .0035 * ss(hz, hz - .05, Pc[:, 2]) + .016 * ss(kn + .25, lo, Pc[:, 2]))[:, None]; B = rim(F); pin = [(int(i), 1.) for i in np.where(Pc[:, 2] > hz)[0]] + [(i, .10) for i in B if Pc[i, 2] < lo + .05]; o = mesh('lower', P, F); Q = cloth(o, pin, s.body, 14 if FAST else 40, bend=1.6, mass=.45, gap=.003, stiff=26, shrink=-.03, fr=16); Q = smooth(Q, F, 1); bpy.data.objects.remove(o); Q = Q - normals(Q, F) * (.009 * ss(J['root'][0][2] - .035, J['root'][0][2] - .012, Pc[:, 2]))[:, None]
        F, Q, Pc, W = s.finer(F, Q, Pc, W); N = normals(Q, F); sg = np.where(Pc[:, 0] > 0, 1, -1); zc = J['upperleg01.L'][0][2] - .075; ccx = sg * np.interp(Pc[:, 2], [lo, kn, J['upperleg01.L'][0][2]], [J['foot.L'][0][0], J['lowerleg01.L'][0][0], .10]); ta = np.arctan2(Pc[:, 0] - ccx, -Pc[:, 1]); cs = np.stack([np.cos(ta) * 1.6 + sg * 5, np.sin(ta) * 1.6], 1); bell = lambda v, w: np.exp(-(v / w) ** 2); rid = lambda p, k: (1 - np.abs(2 * fbm(p, 1., 60 + k, 2) - 1)) ** 1.7; z = Pc[:, 2]; bk = .5 - .5 * np.cos(ta)
        dv = np.stack([Pc[:, 0] - sg * .015, z - zc], 1); dr = np.hypot(dv[:, 0], dv[:, 1]); da = np.arctan2(dv[:, 1], dv[:, 0] * sg); h = tot = av = 0
        for q, am, k in ((np.stack([z * 42 + .9 * np.sin(ta * 2 + sg), cs[:, 0], cs[:, 1]], 1), .0085 * bell(z - kn - .01, .075) * (.25 + .75 * bk) + .0120 * ss(lo + .24, lo + .04, z), 1), (np.stack([da * 7, dr * 6, sg * 4.], 1), .0050 * ss(.30, .06, dr) * ss(.3, -.4, np.cos(ta - np.pi)), 2), (np.stack([z * 9, cs[:, 0] * 3, cs[:, 1] * 3], 1), .0035 * np.ones(len(z)), 3), (np.stack([(z + .35 * Pc[:, 0] * sg) * 30, cs[:, 0], cs[:, 1]], 1), .0045 * bell(z - zc + .02, .06) * bk, 4)): rr = rid(q, k); h = h + am * (rr - .42); tot = tot + am * rr; av = av + am
        Q = Q + N * (h * ss(hz + .02, hz - .05, z))[:, None]; rd = np.clip(tot / av, 0, 1)
        a = np.where(Pc[:, 0] > 0, 1, -1); cx = a * np.interp(Pc[:, 2], [lo, kn, J['upperleg01.L'][0][2]], [J['foot.L'][0][0], J['lowerleg01.L'][0][0], .10]); th = np.arctan2(Pc[:, 0] - cx, -Pc[:, 1]); q = th[F]; q = q[:, :1] + (q - q[:, :1] + np.pi) % (2 * np.pi) - np.pi; UV = np.stack([q * .8, Pc[F, 2] * 10], -1); fade = ss(-.03, -.12, Pc[:, 1]) * ss(kn - .05, kn + .02, Pc[:, 2]) * ss(kn + .36, kn + .22, Pc[:, 2]); wear = (.62 + .7 * fbm(Pc, 14, 6, 3)) * (1 + .9 * (rd - .42)); mud = ss(.45, .7, fbm(Pc, 9, 88, 3) + .5 * ss(lo + .30, lo, Pc[:, 2]) - .15); C = np.tile(A(.060, .060, .062) if sx else A(.080, .125, .200), (len(Q), 1)) * wear[:, None]; C = C * (1 - .45 * fade[:, None]) + .45 * fade[:, None] * (A(.09, .09, .092) if sx else A(.24, .31, .40)); C = C * (1 - .55 * mud[:, None]) + .55 * mud[:, None] * A(.115, .092, .066); q0, f0 = Q, F; Q, F, W2, UV, C = s.fold(Q, F, W, UV, C); s.put('denim', Q, F, W2, None, C, UV)
        if not s.w.get('kneel'): s.sewn(q0, f0, lo, kn, hz, Pc)
        s.tile('denim', lambda x, y: ((lambda t, n: (.0016 * t + .0003 * n, .50 + .5 * np.clip(.5 + .5 * t + .25 * n, 0, 1)))(np.sin((x * 70 + y * 70) * 2 * np.pi), np.sin(x * 2 * np.pi * 140) * np.sin(2 * np.pi * (y * 35 + 2 * np.sin(x * 2 * np.pi * 3))))), amp=.8)
        for k, sg in (('.L', 1), ('.R', -1)) if not s.w.get('kneel') else (): # shoes
            f = s.T['foot' + k]; rows = []; n = 28
            for i in range(19):
                t = i / 18; y = .085 - .285 * t; wd = np.interp(t, [0, .04, .2, .45, .72, .92, 1], [.004, .024, .036, .036, .047, .034, .003]); ht = np.interp(t, [0, .04, .2, .35, .6, .85, .97, 1], [.05, .085, .105, .095, .066, .048, .034, .02]); rows.append([A(f[0] + sg * .010 * t + math.sin(a) * wd * (1 if math.cos(a) < .1 else .92), f[1] + y, max(0, .5 * ht - .5 * ht * math.copysign(abs(math.cos(a)) ** .6, math.cos(a)))) for a in np.linspace(0, 2 * np.pi, n, False)])
            s.loft('shoe', rows, True, (.030, .022, .017))
    # what a pair of trousers is sewn with: a flat seam down the outside and inside of each leg with its two rows of thread, the front pockets' edges, the fly
    def sewn(s, Q, F, lo, kn, hz, Pc):
        J = s.J; bv = BVHTree.FromPolygons([tuple(p) for p in Q], [tuple(map(int, f)) for f in F]); sx = s.w['sex']; cl = A(.052, .052, .054) if sx else A(.105, .155, .235); th = A(.10, .10, .10) if sx else A(.42, .27, .10); fc = Q[F].mean(1); hem = Q[:, 2].min()
        def band(at, w, col, off):   # at: middle of the strip; laid on the cloth along the normal there
            rows = []
            for i, (c, d) in enumerate(at):
                e = nrm(at[min(i + 1, len(at) - 1)][0] - at[max(i - 1, 0)][0]); sd = nrm(np.cross(e, d)); rows.append([c + sd * q * w / 2 + d * (off if abs(q) < .9 else -.0004) for q in (-1, -.8, 0, .8, 1)])
            s.loft('denim', rows, False, col)
        def ray(c, d): h = bv.ray_cast(Vector(c + d * .4), Vector(-d), .6); return None if h[0] is None else (np.array(h[0]), (lambda n: n if n @ d > 0 else -n)(np.array(h[1])))
        for k, sg in (('.L', 1), ('.R', -1)):
            hipj, knj, ft = s.T['upperleg01' + k], s.T['lowerleg01' + k], s.T['foot' + k]
            for out in (1, -1):
                L = []
                for z in np.linspace(hz - .02 if out > 0 else hipj[2] - .13, hem + .01, 70): c = A(*[np.interp(z, [ft[2], knj[2], hipj[2]], [ft[i], knj[i], hipj[i]]) for i in (0, 1)], z); q = ray(c, A(sg * out, 0, 0)); L.append(q) if q else 0
                if len(L) < 9: continue
                P = np.array([q[0] for q in L]); N = np.array([q[1] for q in L]); L = list(zip(P, nrm(N))); band(L, .011, cl, .0016)
                for o in (-.0036, .0036): band([(p + nrm(np.cross(A(0, 0, 1), n)) * o + n * .0012, n) for p, n in L], .0011, th, .0008)
            L = [ray(A(sg * x, s.T['root'][1], z), A(0, -1, 0)) for x, z in [(.055 + .085 * math.sin(u * 1.57), hz + .005 - .10 * (1 - math.cos(u * 1.57))) for u in np.linspace(0, 1, 14)]]; L = [q for q in L if q]; band(L, .006, cl * 1.1, .0018) if len(L) > 5 else 0
    def gloves(s):
        cuff = s.w['cuff']; ix = [s.names.index('wrist' + k) for k in ('.L', '.R')]
        for k, sg in (('.L', 1), ('.R', -1)):
            w0, e0 = s.J['wrist' + k][0], s.J['lowerarm01' + k][0]; ax = nrm(e0 - w0); F = [[i for i, _ in f] for f in s.g['body'] if (lambda c: c[0] * sg > .2 and (c - w0) @ ax < cuff and (c - w0) @ ax < 9)(np.mean([s.calm[i] for i, _ in f], 0)) and np.linalg.norm(np.mean([s.calm[i] for i, _ in f], 0) - w0) < .30 and s.W[[i for i, _ in f]][:, [q for q, b in enumerate(s.names) if b.endswith(k) and b.startswith(('wrist', 'lowerarm', 'finger'))]].sum() > 2]; sub = Sub(F, None, 2); c, P, W = sub(s.calm), sub(s.P), sub(s.W); F = sub.F; sub.done(); B = rim(F); keep = np.zeros(len(P), bool); keep[B] = True
            P = smooth(P, F, 3, .5, keep); N = normals(P, F); t = (c - w0) @ ax; wr = ss(-.03, .02, t); q = c - w0; u = nrm(np.cross(ax, A(0, 0, 1))); v = np.cross(ax, u); an = np.arctan2(q @ v, q @ u); cu = ss(.02, cuff, t); rid = 1 - np.abs(2 * fbm(np.stack([q @ u * 22, q @ v * 22, t * 90], 1), 1., 5, 2) - 1); cr = (rid ** 4); h = .0013 + .0022 * cr * wr * (1 - .4 * cu) + .0045 * cu + .0032 * cu * np.sin(an * 3 + 5 * t / cuff + 1.2 * sg) + .0007 * (fbm(c, 120, 3, 2) - .5) + .0010 * (1 - wr) * (1 - np.abs(2 * fbm(c, 75, 9, 2) - 1)) ** 5; bead = np.exp(-((t - cuff + .004) / .0022) ** 2); P = P + N * (h + .0016 * bead)[:, None]; g = A(*s.w['glove']); C = np.tile(g, (len(P), 1)) * (.80 + .40 * fbm(c, 55, 2, 3) + .22 * cr * wr)[:, None]; C += (.10 * ss(.55, .8, fbm(c, 30, 15, 3)))[:, None] * A(.6, .8, .9); UV = np.zeros((len(F), 4, 2)); P, F, W, UV, C = s.fold(P, F, W, UV, C, .02, .003); s.put('glove', P, F, W, None, C, None)
    # ---- hair: flat locks, each a picture of a couple of dozen hairs, let down from the scalp a step at a time and kept off whatever is under them
    def hair(s):
        rng = s.rng; long = s.w['hair'] == 'long'; tri = np.concatenate([s.hF[:, [0, 1, 2]], s.hF[:, [0, 2, 3]]]); kd = np.concatenate([s.kind, s.kind]); tri = tri[kd == 0]; uvc = np.concatenate([s.hUV.mean(1), s.hUV.mean(1)])[kd == 0]; m = s.hc[tri].mean(1); ears = np.zeros(len(tri), bool)
        for y in (338, 592): e = A((760 / 900 - .635) * 2445 / 1024 + .01, (1 - y / 900 - .145) * 2445 / 2048 + .003); ears |= np.hypot((uvc[:, 0] - e[0]) * 1024, (uvc[:, 1] - e[1]) * 2048) < 95
        sc = s.scalp(m); ok = (sc > (1 if long else 0)) & ~ears; tri, m, sc = tri[ok], m[ok], sc[ok]; a = np.linalg.norm(np.cross(s.hP[tri[:, 1]] - s.hP[tri[:, 0]], s.hP[tri[:, 2]] - s.hP[tri[:, 0]]), axis=1); n = (1500 if long else 6400) if not FAST else 500; pk = rng.choice(len(tri), n, p=a / a.sum()); b = rng.dirichlet((1, 1, 1), n); mix = lambda D: (D[tri[pk]] * b[..., None]).sum(1); p, nn, c = mix(s.hP), nrm(mix(s.hN)), mix(s.hc); sc = sc[pk]
        vs = [tuple(q) for q in s.hP]; fs = [tuple(map(int, f)) for f, k in zip(s.hF, s.kind) if k == 0]; b1 = BVHTree.FromPolygons(vs, fs); Q, F, _ = s.up; b2 = BVHTree.FromPolygons([tuple(q) for q in Q], [tuple(map(int, f)) for f in F]); part = .012; side = np.sign(c[:, 0] - part + rng.normal(0, .002, n)); top = ss(20, 50, sc); lay = rng.uniform(0, 1, n)
        if long: L = rng.uniform(.33, .45, n) * (1 - .25 * ss(16, 3, sc) * (np.abs(c[:, 0]) < .08)); st = 26; d = nrm(nn * .55 + np.stack([side * (.75 + .3 * top), .25 * np.ones(n) + .35 * (c[:, 1] > 0), .1 * top], 1)); 
        else: L = np.interp(sc, [0, 8, 45], [.013, .026, .046]) * rng.uniform(.75, 1.2, n); st = 7; d = nrm(nn * .16 + np.stack([side * .22 + rng.normal(0, .10, n), .85 + rng.normal(0, .08, n), -.75 * (np.abs(c[:, 0]) > .055) - .10 + .1 * top], 1))
        path = [p - nn * .002]; cur = p + nn * .0008; h = L / st; wob = rng.normal(0, 1, (n, 3)); ph = rng.uniform(0, 6.28, n)
        for k in range(1, st + 1):
            cur = cur + d * h[:, None]; g = A(0, 0, -1)
            no_ = np.zeros((n, 3))
            for i in range(n):
                q, no, _, ds = b1.find_nearest(Vector(cur[i])); no = np.array(no); no_[i] = no; q = np.array(q); gap = (.0035 + .0125 * lay[i] * min(1, k / 5)) if long else (.0010 + .0065 * lay[i] * min(1, k / 3)); dist = (cur[i] - q) @ no
                if dist < gap and ds < .05: cur[i] = q + no * gap
                elif not long and dist > gap + .002: cur[i] = q + no * (gap + .002)   # combed flat
                if long:
                    q, no, _, ds = b2.find_nearest(Vector(cur[i]), .06)
                    if q is not None:
                        no = np.array(no); q = np.array(q); dist = (cur[i] - q) @ no; gap = .003 + .010 * lay[i]
                        if dist < gap: cur[i] = q + no * gap
            path.append(cur.copy()); v = nrm(cur - path[-2]); d = nrm(v * .62 + g * (.50 if long else .10) + (np.stack([np.sin(ph + k * .33), np.cos(ph * 1.7 + k * .27), 0 * ph], 1) * .055 + wob * .02 if long else wob * .035 - no_ * .30))
            if long: f = (cur[:, 1] < s.T['head'][1] - .055) & (cur[:, 2] > s.T['head'][2] - .10); d[f] = nrm(d[f] + np.stack([side[f] * .55, .28 * np.ones(f.sum()), 0 * side[f]], 1) * (np.abs(cur[f, 0]) < .082)[:, None]) # it falls beside the face, never over it
        P = np.stack(path, 1); hc = s.T['head'] + A(0, .01, .06); out = nrm(P - hc - A(0, 0, 1) * ((P - hc)[..., 2:] * .9)); tn = nrm(np.gradient(P, axis=1)); sd = nrm(np.cross(tn, out)); tw = rng.normal(0, .35, n)[:, None, None]; sd = nrm(sd + out * tw); r = st + 1; u = np.linspace(0, 1, r); wd = (rng.uniform(.010, .019, n) if long else rng.uniform(.0042, .0080, n))[:, None, None] * (np.interp(u, [0, .12, .7, 1], [.55, 1, .95, .35]) if long else np.interp(u, [0, .3, 1], [.8, 1, .45]))[None, :, None] / 2
        V = np.stack([P - sd * wd, P + sd * wd], 2).reshape(-1, 3); i = (np.arange(n)[:, None] * r * 2 + np.arange(st)[None] * 2); F = np.stack([i, i + 1, i + 3, i + 2], -1).reshape(-1, 4); cd = rng.integers(0, 4, n); fl = rng.integers(0, 2, n); u0 = np.where(fl, cd + .98, cd + .02) / 4; u1 = np.where(fl, cd + .02, cd + .98) / 4; e = lambda z: np.broadcast_to(z, (n, st)); va, vb = e(1 - u[:-1][None]), e(1 - u[1:][None]); UV = np.stack([np.stack([e(u0[:, None]), va], -1), np.stack([e(u1[:, None]), va], -1), np.stack([e(u1[:, None]), vb], -1), np.stack([e(u0[:, None]), vb], -1)], 2).reshape(-1, 4, 2)
        Z = V[:, 2]; W = np.zeros((len(V), len(s.names))); w = ss(s.T['neck01'][2] - .06, s.T['head'][2] - .015, Z); W[:, s.names.index('head')] = w; W[:, s.names.index('spine01')] = 1 - w; N = nrm(V - hc - A(0, 0, 1) * ((V - hc)[:, 2:] * .55)); base = A(.36, .355, .345) if s.w.get('sit') else A(.105, .068, .043) if long else A(.062, .050, .042); dk = (.42 + .58 * np.repeat(np.tile(u[None], (n, 1)), 2).reshape(-1) ** .5) * np.repeat(.55 + .45 * lay, r * 2) * np.repeat(rng.uniform(.75, 1.3, n), r * 2); C = np.tile(base, (len(V), 1)) * dk[:, None]
        if not long: gr = np.repeat(rng.uniform(0, 1, n) < .22, r * 2) * ss(.045, .08, np.abs(V[:, 0])); C = C * (1 - gr[:, None]) + gr[:, None] * A(.22, .21, .20)
        s.put('hair', V, F, W, N, C, UV); H, WW = 1024, 512; al = np.zeros((H, WW)); co = np.zeros((H, WW)); y = np.arange(H) / H; x = np.arange(WW)
        for q in range(4):
            for j in range(34 if long else 40):
                x0 = rng.uniform(.06, .94); am = rng.uniform(.01, .05); fq = rng.uniform(1, 3); p0 = rng.uniform(0, 6.28); t0 = rng.uniform(-.2, 0); t1 = rng.uniform(.78, 1.0); wdt = rng.uniform(1.0, 2.3); xc = (q + np.clip(x0 + am * np.sin(y * fq * 3.1 + p0) + (x0 - .5) * -.35 * y ** 2, .03, .97)) * WW / 4; sh = np.clip((wdt * (1 - np.clip((y - t1 + .25) / .25, 0, 1) * .8))[:, None] - np.abs(x[None] - xc[:, None]) + .5, 0, 1) * ((y > t0) & (y < t1))[:, None]; co = np.where(sh > al, rng.uniform(.45, 1), co); al = np.maximum(al, sh)
        co = np.where(al > 0, co, .6); s.pic('hair_c', np.repeat(co[..., None], 3, 2), alpha=al)
    # the one on the swing: a nightgown, bare hands and feet
    def gown(s):
        J = s.J; hipz = J['root'][0][2] + .02; fr = 12 if FAST else 44; Pc, P, W, F = s.garment(hipz, 9, .012, 1 if FAST else 2, hole=lambda c: c[1] < J['neck01'][0][1] and c[2] > J['neck01'][0][2] - .035 and abs(c[0]) < .05); N = normals(P, F); t, up, _ = s.arm(Pc); P = P + N * (.007 + .016 * ss(0, .2, t))[:, None]; B = rim(F); pin = [(i, 1.) for i in B]; o = mesh('gown', P, F); Q = smooth(cloth(o, pin, s.body, fr, bend=.25, mass=.18, shrink=-.09, fr=9), F, 1); bpy.data.objects.remove(o); s.up = (Q, F, Pc); C = np.tile(A(.47, .46, .43), (len(Q), 1)) * (.8 + .4 * fbm(Pc, 7, 4, 3))[:, None]; Q, F, W, UV, C = s.fold(Q, F, W, s.clothuv(Pc, F), C); s.put('gown', Q, F, W, None, C, UV)
        sub = Sub([[i for i, _ in f] for f in s.g['helper-skirt']], None, 2 if FAST else 3); Pc, P, W = sub(s.calm), sub(s.P), sub(s.W); F = sub.F; sub.done(); N = normals(P, F); hem = Pc[:, 2].min(); P = P + N * .010; B = rim(F); pin = [(i, 1.) for i in B if Pc[i, 2] > hem + .3]; o = mesh('skirt', P, F); Q = smooth(cloth(o, pin, s.body, fr + 10, bend=.2, mass=.18, shrink=-.04, fr=20), F, 1); bpy.data.objects.remove(o); C = np.tile(A(.47, .46, .43), (len(Q), 1)) * (.75 + .4 * fbm(Pc, 7, 4, 3))[:, None] * (1 - .35 * ss(hem + .25, hem, Pc[:, 2]) * fbm(Pc, 16, 8, 3))[:, None]; W2 = np.zeros_like(W); W2[:, s.names.index('root')] = 1; Q, F, W2, UV, C = s.fold(Q, F, W2, s.clothuv(Pc, F), C); s.put('gown', Q, F, W2, None, C, UV)
        s.tile('gown', lambda x, y: (.0006 * np.sin(x * 2 * np.pi * 90) * np.sin(y * 2 * np.pi * 90), .88 + .12 * np.sin(x * 2 * np.pi * 90) * np.sin(y * 2 * np.pi * 90)), amp=.8)
    def flesh(s):
        F = []; hw = [s.names.index(b) for b in ('wrist.L', 'wrist.R')]
        for f in s.g['body']:
            i = [a for a, _ in f]; c = np.mean([s.calm[a] for a in i], 0)
            if c[2] < .30 or s.arm(c[None])[1][0] < .06: F.append(i)
        sub = Sub(F, None, 1); c, P, W = sub(s.calm), sub(s.P), sub(s.W); s.put('flesh', P, sub.F, W, None, np.tile(A(*s.w['tone']), (len(P), 1)) * (.7 + .5 * fbm(c, 60, 4, 3))[:, None], None); sub.done()
    # how much sky each place sees, cast on all of it as it stands
    def shade(s):
        V, F, n = [], [], 0
        for p in s.prims:
            if p['mat'] in ('hair', 'lash', 'eye'): continue
            V += [tuple(q) for q in p['P']]; F += [tuple(int(i) + n for i in f) for f in p['F']]; n += len(p['P'])
        bv = BVHTree.FromPolygons(V, F); K = 8 if FAST else 16; D = np.array([(math.sqrt(1 - (1 - (i + .5) / K) ** 2) * math.cos(i * 2.39996), math.sqrt(1 - (1 - (i + .5) / K) ** 2) * math.sin(i * 2.39996), 1 - (i + .5) / K) for i in range(K)])
        for p in s.prims:
            if p['N'] is None: p['N'] = normals(p['P'], p['F'])
            if p['mat'] in ('hair', 'lash', 'eye', 'mouth'): continue
            N = p['N']; T1 = nrm(np.cross(N, np.where(np.abs(N[:, :1]) > .8, A(0, 1, 0), A(1, 0, 0)))); T2 = np.cross(N, T1); a = np.zeros(len(N)); O = p['P'] + N * .003; far = .05 if p['mat'] == 'skin' else .20
            for d in D:
                R = T1 * d[0] + T2 * d[1] + N * d[2]
                for i in range(len(N)):
                    if bv.ray_cast(Vector(O[i]), Vector(R[i]), far)[0] is not None: a[i] += 1
            a = 1 - a / K; a = a ** (1.2 if p['mat'] != 'skin' else .7); p['C'] = p['C'] * (.22 + .78 * a)[:, None]
    def write(s):
        out = []; blob = []; at = 0
        def add(a, t): nonlocal at; b = np.ascontiguousarray(a, t).tobytes(); blob.append(b); o = at; at += len(b); return [o, int(np.asarray(a).size), np.dtype(t).name]
        by = {}
        for p in s.prims: by.setdefault(p['mat'], []).append(p)
        fl = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)   # y up, facing +z, as the game has it
        for mat, ps in by.items():
            P, N, C, W, U, M, X, I = [], [], [], [], [], {k: [] for k in s.M}, [], []; n = 0; hasuv = any(p['UV'] is not None for p in ps); hasm = any(p['M'] for p in ps)
            for p in ps:
                F = p['F']
                if hasuv: # a point for every place on the picture it has
                    uv = p['UV'] if p['UV'] is not None else np.zeros((len(F), 4, 2)); key = np.concatenate([F.reshape(-1, 1).astype(float), np.round(uv.reshape(-1, 2) * 1e4)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = F.reshape(-1)[first]; F = inv.reshape(-1, 4); U.append(uv.reshape(-1, 2)[first])
                else: used, inv = np.unique(F, return_inverse=True); vi = used; F = inv.reshape(-1, 4)
                P.append(p['P'][vi]); N.append(p['N'][vi]); C.append((np.ones_like(p['P']) if p['C'] is None else p['C'])[vi]); W.append(p['W'][vi]); X.append(np.zeros(len(vi)) if p['X'] is None else p['X'][vi]); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]) + n; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; I.append(T); n += len(vi)
                if hasm:
                    for k in s.M: M[k].append((p['M'][k] if p['M'] else np.zeros_like(p['P']))[vi])
            P, N, C, W, X, I = map(np.concatenate, (P, N, C, W, X, I)); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); o[w < 1e-4] = 0; e = dict(mat=mat, n=n, pos=add(fl(P), 'f4'), nor=add(fl(nrm(N)), 'f4'), col=add(np.clip(C, 0, 1), 'f4'), jo=add(o, 'u2'), we=add(w, 'f4'), ix=add(I, 'u4'))
            if hasuv: u = np.concatenate(U); e['uv'] = add(np.stack([u[:, 0], 1 - u[:, 1]], 1), 'f4')
            if X.max() > 0: e['x'] = add(X, 'f4')
            if hasm: e['morph'] = {k: add(fl(np.concatenate(M[k])), 'f4') for k in s.M}
            out.append(e)
        g = lambda p: [p[0], p[2], -p[1]]; json.dump(dict(name=s.name, prims=out, bones=[[b, g(p), q] for b, p, q in s.bones], runs=g(list((s.runs - s.J['head'][0]) @ s.hR.T + s.T['head']))), open(os.path.join(OUT, s.name + '.json'), 'w')); open(os.path.join(OUT, s.name + '.bin'), 'wb').write(b''.join(blob)); print(s.name, 'written', at // 1024, 'KB', sum(e['ix'][1] for e in out) // 3, 'triangles', flush=True)
# ==== RUN
if __name__ == '__main__':
    for who in WHO:
        t0 = time.time(); m = Man(who)
        for step in ('head', 'paint', 'skin', 'eyes', 'teeth', 'lashes', 'solid', *(('gown', 'flesh') if who == 'ghost' else ('upper', 'lower', 'gloves')), 'hair', 'shade', 'write'): getattr(m, step)(); print(who, step, round(time.time() - t0, 1), 's', flush=True)
        if os.environ.get('KEEP'): import pickle; pickle.dump((m.prims, m.bones, m.names), open(os.path.join(OUT, who + '.pkl'), 'wb'))
