# The three cars left on the island: a saloon, an estate and a small pickup of no make, as such things were pressed about 1981 and as they stand after thirty winters.
#   python tools/blender/cars.py <folder> [car_sedan|car_wagon|car_pickup ...] [--pic]      then: node tools/cars-pack.mjs <folder>
# Every panel is a piece of one continuous skin, cut out with its own edges turned in, so that the shut lines are real gaps. Normals are taken from the skin itself, not from its triangles.
# A corner carries its colour and the light that reaches it (C), and what the surface is told (K): how ready to rust, how dirty, how rough, and what it is (0 plain, .2 printed wood, .4 bare metal, 1 paint).
# x to the right, y up, the front toward -z; the wheels stand on y = 0. Each car is written twice, whole and plain (for far off and for weak machines).
import sys, os, math, json, random
import numpy as np
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.bvhtree import BVHTree
A = np.array; pi = math.pi
OUT = os.path.abspath(sys.argv[1]); WHAT = [a for a in sys.argv[2:] if a.startswith('car_')] or ['car_sedan', 'car_wagon', 'car_pickup']; PIC = '--pic' in sys.argv
def hexc(c): return [((c >> s) & 255) / 255 for s in (16, 8, 0)]
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smoothline(pts, s=0.07):   # a line through heights, its corners eased
    X = np.linspace(-3, 3, 2401); Y = np.interp(X, [p[0] for p in pts], [p[1] for p in pts]); k = np.exp(-0.5 * (np.arange(-120, 121) * 0.0025 / s) ** 2); k /= k.sum(); Y = np.convolve(np.pad(Y, 120, mode='edge'), k, 'valid'); return lambda z: np.interp(z, X, Y)
# what a surface is: colour, readiness to rust, dirt, roughness, kind
class Mt:
    def __init__(s, c, rust=0., dirt=.3, rough=.6, kind=0., a=1.): s.c = hexc(c) if isinstance(c, int) else c; s.rust = rust; s.dirt = dirt; s.rough = rough; s.kind = kind; s.a = a
    def but(s, **k): m = Mt(s.c, s.rust, s.dirt, s.rough, s.kind, s.a); [setattr(m, q, hexc(v) if q == 'c' and isinstance(v, int) else v) for q, v in k.items()]; return m
CHROME = Mt(0xb9bcbd, .35, .35, .22, .4); STEEL = Mt(0x8a8c8c, .55, .5, .45, .4); BLACK = Mt(0x17181a, 0, .4, .62); DARK = Mt(0x0b0b0c, 0, .2, .9); RUB = Mt(0x1b1b1c, 0, .5, .82); UNDER = Mt(0x1d1a18, .75, .5, .9); IRON = Mt(0x3a2f29, .9, .5, .85); ALU = Mt(0xa9adb0, 0, .35, .4, .4); WHITE = Mt(0xb4ae9c, 0, .5, .7)
GLASS = Mt(0x55605a, 0, .55, .12, 0, .34); LENS = Mt(0xc9d2d0, 0, .5, .16, .6, .30); AMBER = Mt(0xb8561a, 0, .4, .25, .6, .86); RED = Mt(0x8e1512, 0, .4, .25, .6, .88); CLEAR = Mt(0xb9b8ae, 0, .4, .25, .6, .72)

class Build:
    def __init__(s, low, seed): s.low = low; s.side = 1; s.X = None; s.part = ''; s.g = {'body': [[], [], [], [], [], 0], 'glass': [[], [], [], [], [], 0]}; s.R = random.Random(seed)
    # corners with their normals and triangles; which way round a triangle goes is found from the normals
    def raw(s, P, N, T, m, rust=None, dirt=None, to=None):
        P = np.array(P, float); N = unit(np.array(N, float)); T = np.array(T, int).reshape(-1, 3); n = len(P)
        if not len(T): return
        if s.X is not None: R, o = s.X; P = (P - o) @ R.T + o; N = N @ R.T
        if s.side < 0: P = P * [-1, 1, 1]; N = N * [-1, 1, 1]
        fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-10; T = T[ok]; fn = fn[ok]; fl = np.einsum('ij,ij->i', fn, N[T].sum(1)) < 0; T[fl] = T[fl][:, [0, 2, 1]]
        g = s.g.setdefault(s.part or to or ('glass' if m.a < 1 else 'body'), [[], [], [], [], [], 0]); C = np.tile([*m.c, m.a], (n, 1)); K = np.zeros((n, 4)); K[:, 0] = m.rust if rust is None else rust; K[:, 1] = m.dirt if dirt is None else dirt; K[:, 2] = m.rough; K[:, 3] = m.kind
        g[0].append(P); g[1].append(N); g[2].append(C); g[3].append(K); g[4].append(T + g[5]); g[5] += n
    # a shape from its faces, soft where they meet at less than ang
    def mesh(s, P, F, m, ang=38, vol=True, **k):
        P = np.array(P, float); T = A([(f[0], f[i], f[i + 1]) for f in F for i in range(1, len(f) - 1)], int); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-11; T = T[ok]; fn = fn[ok]
        if vol and np.einsum('ij,ij->i', P[T[:, 0]] - P.mean(0), fn).sum() < 0: fn = -fn; T = T[:, [0, 2, 1]]
        # corners at one place are one corner
        _, inv = np.unique(np.round(P * 20000).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); W = inv[T]; un = unit(fn); by = {}
        for i, t in enumerate(W):
            for v in t: by.setdefault(v, []).append(i)
        ca = math.cos(math.radians(ang)); key = {}; NP, NN, NT = [], [], []
        for i in range(len(T)):
            tr = []
            for c in range(3):
                L = by[W[i, c]]; n = un[i]; q = [j for j in L if un[j] @ n > ca]; v = fn[q].sum(0); l = np.linalg.norm(v); v = v / l if l > 1e-12 else n; kk = (W[i, c], round(v[0], 2), round(v[1], 2), round(v[2], 2))
                if kk not in key: key[kk] = len(NP); NP.append(P[T[i, c]]); NN.append(v)
                tr.append(key[kk])
            NT.append(tr)
        s.raw(NP, NN, NT, m, **k)
    def box(s, c, d, r, m, rot=None, seg=None, fn=None, skip=(), **k):   # a box with soft edges: middle, size, softness
        h = A(d, float) / 2; r = min(r, h.min() * .98); n = (1 if r > .02 and seg != 0 else 0) if s.low else (seg if seg is not None else 1); r = r if n else 1e-5; cs = [A([-q, q]) if not n else np.unique(np.concatenate([[-q, q], [-q + r * (1 - math.cos(a)) for a in np.linspace(0, pi / 2, n + 1)], [q - r * (1 - math.cos(a)) for a in np.linspace(0, pi / 2, n + 1)]]).round(6)) for q in h]; P, N, T = [], [], []
        for ax in range(3):
            a, b = (ax + 1) % 3, (ax + 2) % 3
            for sg in (-1, 1):
                if (ax, sg) in skip: continue
                U, V = np.meshgrid(cs[a], cs[b], indexing='ij'); q = np.zeros((U.size, 3)); q[:, a] = U.ravel(); q[:, b] = V.ravel(); q[:, ax] = sg * h[ax]; cl = np.clip(q, -(h - r), h - r); nn = unit(q - cl); o = len(P); w = len(cs[b]); P += list(cl + nn * r); N += list(nn)
                for i in range(len(cs[a]) - 1):
                    for j in range(w - 1): x = o + i * w + j; T += [(x, x + w, x + w + 1), (x, x + w + 1, x + 1)]
        P = A(P); N = A(N)
        if fn: P = fn(P)
        if rot is not None: P = P @ rot.T; N = N @ rot.T
        s.raw(P + A(c, float), N, T, m, **k)
    def sweep(s, path, sec, m, up=(0, 1, 0), caps=True, ang=38, scale=None, closed=False, **k):   # a section drawn along a line. sec: (across, along the up)
        p = A(path, float); n = len(p); t = unit(np.gradient(p, axis=0)) if not closed else unit(np.roll(p, -1, 0) - np.roll(p, 1, 0)); P = []; up = np.broadcast_to(A(up, float), (n, 3)); a = unit(np.cross(up, t)); b = np.cross(t, a); q = len(sec)
        for i in range(n):
            mi = 1.
            if 0 < i < n - 1: c = float(unit(p[i] - p[i - 1]) @ unit(p[i + 1] - p[i])); mi = min(1.6, 1 / math.sqrt(max(.2, (1 + c) / 2)))
            sc = 1 if scale is None else scale[i]
            for (u, v) in sec: P.append(p[i] + a[i] * u * mi * sc + b[i] * v * sc)
        F = [(i * q + j, (i + 1) * q + j, (i + 1) * q + (j + 1) % q, i * q + (j + 1) % q) for i in range(n - 1) for j in range(q)]
        if closed: F += [((n - 1) * q + j, j, (j + 1) % q, (n - 1) * q + (j + 1) % q) for j in range(q)]
        elif caps: F += [tuple(range(q)), tuple((n - 1) * q + j for j in reversed(range(q)))]
        s.mesh(P, F, m, ang=ang, **k)
    def tube(s, path, r, m, n=8, **k): n = max(4, n // 2) if s.low else n; s.sweep(path, [(r * math.cos(i / n * 2 * pi), r * math.sin(i / n * 2 * pi)) for i in range(n)], m, ang=60, **k)
    # a turned thing. prof: (along, radius); it stands along ax at o; mod(points, step round) may move what it likes
    def lathe(s, prof, n, m, o=(0, 0, 0), ax=(1, 0, 0), ang=38, mod=None, arc=(0, 2 * pi), vol=True, **k):
        full = abs(arc[1] - arc[0] - 2 * pi) < 1e-6; ax = unit(A(ax, float)); e1 = unit(np.cross(ax, [0, 0, 1] if abs(ax[2]) < .9 else [0, 1, 0])); e2 = np.cross(ax, e1); P, F = [], []; q = len(prof); c = n if full else n + 1
        for i in range(c):
            a = arc[0] + (arc[1] - arc[0]) * i / n
            for j, (h, r) in enumerate(prof): r2 = mod(i, j, r) if mod else r; P.append(A(o) + ax * h + (e1 * math.cos(a) + e2 * math.sin(a)) * r2)
        for i in range(n):
            for j in range(q - 1): F.append((i * q + j, ((i + 1) % c) * q + j, ((i + 1) % c) * q + j + 1, i * q + j + 1))
        if k.get('shape'): P = k.pop('shape')(A(P))
        s.mesh(P, F, m, ang=ang, vol=vol, **k)
    # a panel: the part of a skin inside a line, with its edge turned in
    def patch(s, f, poly, m, holes=(), h=.05, lip=.014, fil=.003, ref=(1, 1, 0), back=0., backm=None, us=(), vs=(), rust=None, dirt=None, er=.62, lift=0., out=None, hlip=None, soft=True):
        if s.low: h = h * 3.4; fil = .004
        ref = A(ref, float); mk = lambda L, sg: (lambda q: q if (area(q) > 0) == (sg > 0) else q[::-1])(dens(A(L, float), h)); loops = [mk(poly, 1)] + [mk(q, -1) for q in holes]; loops = loops if s.low else [knots(q, us, vs) for q in loops]
        def skin(Q):
            e = .0012; p = f(Q[:, 0], Q[:, 1]); n = unit(np.cross(f(Q[:, 0] + e, Q[:, 1]) - f(Q[:, 0] - e, Q[:, 1]), f(Q[:, 0], Q[:, 1] + e) - f(Q[:, 0], Q[:, 1] - e))); sg = np.sign(n @ ref); sg[sg == 0] = 1; n = n * sg[:, None]; return p + n * lift, n
        r1 = [inset(q, fil) for q in loops]; pts = [np.concatenate(r1)]; E = []; o = 0
        for q in r1: E += [(o + i, o + (i + 1) % len(q)) for i in range(len(q))]; o += len(q)
        cand = []
        if not s.low and soft: cand += [inset(dens(q, h)[::1 if h < .06 else 1], .022) for q in loops]
        mn, mx = loops[0].min(0), loops[0].max(0); gu = [u for u in np.arange(mn[0] + h * .5, mx[0], h)] ; gv = [v for v in np.arange(mn[1] + h * .5, mx[1], h)]
        def join(g, ex, only=False): g = [x for x in g if all(abs(x - e) > h * .3 for e in ex)] if not only else []; return sorted(g + [e for e in ex])
        gu = join(gu, [u for u in us if mn[0] < u < mx[0]]); gv = join(gv, [v for v in vs if mn[1] < v < mx[1]], len(vs) > 9); U, V = np.meshgrid(gu, gv, indexing='ij'); V = V.copy(); cand.append(np.stack([U.ravel(), V.ravel()], 1))
        for i, c in enumerate(cand):
            if not len(c): continue
            c = c[inside(c, loops)]; 
            if not len(c): continue
            c = c[dist(c, loops) > (.018 if (i < len(cand) - 1) else (.032 if not s.low else h * .35))]; 
            if len(c): pts.append(c)
        Q = np.concatenate(pts); r = delaunay_2d_cdt([Vector(q) for q in Q], E, [], 0, 1e-6); vv = A([(q[0], q[1]) for q in r[0]]); T = A(r[2]); c = vv[T].mean(1); T = T[inside(c, r1)]; P, N = skin(vv); D = dist(vv, loops)
        ru = lambda p, d: np.clip((m.rust if rust is None else rust(p)) * 1. + er * np.exp(-d / .02) * (m.rust > 0), 0, 1); di = lambda p, d: np.clip((m.dirt if dirt is None else dirt(p)) + .35 * np.exp(-d / .012), 0, 1)
        s.raw(P, N, T, m, rust=ru(P, D), dirt=di(P, D), to=out)
        if lip:
            for li, (q, q1) in enumerate(zip(loops, r1)):
                L = lip if li == 0 or hlip is None else hlip; p0, n0 = skin(q); p1, n1 = skin(q1); od = unit(p0 - p1); k = len(q); a = p1; b = p0 - n0 * fil * .8; c = p0 - n0 * L; V = np.concatenate([a, b, c]); NN = np.concatenate([n1, unit(n0 * .6 + od), od]); T2 = []
                for i in range(k): j = (i + 1) % k; T2 += [(i, j, k + j), (i, k + j, k + i), (k + i, k + j, 2 * k + j), (k + i, 2 * k + j, 2 * k + i)]
                s.raw(V, NN, T2, m, rust=ru(V, np.zeros(len(V))), dirt=np.full(len(V), .8), to=out)
        if back: s.raw(P - N * back, -N, T, backm or m, rust=np.full(len(P), (backm or m).rust), to=out)
def area(q): x, y = q[:, 0], q[:, 1]; return .5 * float((x * np.roll(y, -1) - np.roll(x, -1) * y).sum())
def dens(L, h):
    o = []
    for i in range(len(L)): a, b = L[i], L[(i + 1) % len(L)]; n = max(1, int(math.ceil(np.linalg.norm(b - a) / h - .2))); o += [a + (b - a) * k / n for k in range(n)]
    return A(o)
def knots(q, us, vs):   # a line given a corner wherever it crosses one of the skin's own
    o = []
    for i in range(len(q)):
        a, b = q[i], q[(i + 1) % len(q)]; k = sorted((v - a[j]) / (b[j] - a[j]) for j, V in ((0, us), (1, vs)) if abs(b[j] - a[j]) > 1e-9 for v in V if 0 < (v - a[j]) / (b[j] - a[j]) < 1); l = np.linalg.norm(b - a); o.append(a); p = 0
        for x in k:
            if (x - p) * l > .006 and (1 - x) * l > .006: o.append(a + (b - a) * x); p = x
    return A(o)
def inset(q, d): t0 = unit(q - np.roll(q, 1, 0)); t1 = unit(np.roll(q, -1, 0) - q); n = unit(np.stack([-(t0 + t1)[:, 1], (t0 + t1)[:, 0]], 1)); c = np.maximum(.45, (n * np.stack([-t1[:, 1], t1[:, 0]], 1)).sum(1)); return q + n * (d / c)[:, None]
def inside(p, loops):
    r = np.zeros(len(p), bool)
    for q in loops:
        a, b = q, np.roll(q, -1, 0)
        for i in range(len(q)):
            if a[i, 1] == b[i, 1]: continue
            r ^= ((a[i, 1] > p[:, 1]) != (b[i, 1] > p[:, 1])) & (p[:, 0] < (b[i, 0] - a[i, 0]) * (p[:, 1] - a[i, 1]) / (b[i, 1] - a[i, 1]) + a[i, 0])
    return r
def dist(p, loops):
    r = np.full(len(p), 9.)
    for q in loops: a, b = q, np.roll(q, -1, 0); d = b - a; l = np.maximum((d * d).sum(1), 1e-12); t = np.clip(((p[:, None] - a) * d).sum(2) / l, 0, 1); r = np.minimum(r, np.linalg.norm(p[:, None] - a - t[..., None] * d, axis=2).min(1))
    return r
def rnd(L, r, n=4):   # a line round a face with its corners rounded; r one number or one each
    L = A(L, float); o = []
    for i in range(len(L)):
        a, b, c = L[i - 1], L[i], L[(i + 1) % len(L)]; q = r[i] if isinstance(r, (list, tuple)) else r
        if q <= 0: o.append(b); continue
        u, v = unit(a - b), unit(c - b); w = math.acos(max(-1, min(1, float(u @ v)))); d = min(q / math.tan(w / 2), np.linalg.norm(a - b) * .48, np.linalg.norm(c - b) * .48); p0, p2 = b + u * d, b + v * d
        for k in range(n + 1): t = k / n; o.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p2)
    return A(o)
def rect(x0, y0, x1, y1, r=0., n=4): return rnd([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r, n)
def clipv(L, v, keep):   # what of a line lies above (keep 1) or below (-1) v
    o = []; L = A(L)
    for i in range(len(L)):
        a, b = L[i], L[(i + 1) % len(L)]; ia, ib = (a[1] - v) * keep >= 0, (b[1] - v) * keep >= 0
        if ia: o.append(a)
        if ia != ib: o.append(a + (b - a) * (v - a[1]) / (b[1] - a[1]))
    return A(o)
def Rx(a): c, s = math.cos(a), math.sin(a); return A([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = math.cos(a), math.sin(a); return A([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = math.cos(a), math.sin(a); return A([[c, -s, 0], [s, c, 0], [0, 0, 1]])

RHO = .042; RF = .05; H0 = .6
class Car:
    def __init__(s, kind, low):
        s.kind = kind; s.low = low; s.b = Build(low, {'car_sedan': 3, 'car_wagon': 8, 'car_pickup': 21}[kind]); s.R = s.b.R; pk = s.pk = kind == 'car_pickup'; wg = s.wg = kind == 'car_wagon'; s.sd = not pk and not wg
        s.zf, s.zr = (-2.2, 2.24) if not pk else (-2.14, 2.24); s.W0 = .885 if not pk else .845; s.ys = .215 if not pk else .33; s.fa, s.ra = (-1.37, 1.33) if not pk else (-1.36, 1.32); s.wy = .262 if not pk else .29; s.wr = .312 if not pk else .335; s.ar = .362 if not pk else .39; s.ay = .315 if not pk else .37
        s.yb = smoothline([(-2.3, .775), (-1.0, .872), (-.7, .9), (1.3, .915), (2.3, .865 if s.sd else .90)] if not pk else [(-2.3, .87), (-1.0, .945), (-.7, .965), (.4, .975), (.47, .97), (2.3, .97)])
        s.yd = (1.335 if not wg else 1.35) if not pk else 1.44
        s.a0, s.a1 = ((-.87, -.29) if not pk else (-.84, -.33)); s.c0, s.c1 = {'car_sedan': (1.46, 1.0), 'car_wagon': (2.18, 1.98), 'car_pickup': (.42, .36)}[kind]; s.bow0, s.bow1 = .11, .07; s.rb0, s.rb1 = (.05, .04) if not pk else (.02, .02)
        s.paint = {'car_sedan': Mt(0x5a6b62, .22, .3, .5, 1.), 'car_wagon': Mt(0x7d6f55, .22, .3, .5, 1.), 'car_pickup': Mt(0x6b3a30, .24, .3, .5, 1.)}[kind]; s.trim = {'car_sedan': Mt(0x4a2a22, 0, .12, .6), 'car_wagon': Mt(0x6b5638, 0, .12, .6), 'car_pickup': Mt(0x33383d, 0, .12, .65)}[kind]; s.cloth = s.trim.but(c=[c * 1.15 for c in s.trim.c], rough=.85); s.plast = s.trim.but(c=[c * .62 for c in s.trim.c], rough=.55)
        R = s.R; s.dents = [(R.uniform(-2, 2), R.uniform(.35, .8), R.uniform(.05, .16), R.uniform(.002, .007), R.choice([-1, 1])) for _ in range(9)] + {'car_sedan': [(-1.72, .62, .13, .02, -1), (.55, .52, .2, .013, 1)], 'car_wagon': [(1.75, .55, .16, .02, 1)], 'car_pickup': [(1.7, .66, .2, .022, -1), (-.3, .6, .15, .012, 1)]}[kind]
        s.t1 = H0 + RHO * pi / 2; s.build()
    # ---------- the skin
    def W(s, z): z = np.asarray(z, float); return s.W0 * (1 - .05 * (np.abs(z - .1) / 2.2) ** 2.4)
    def ends(s, u):   # near the ends the skin turns the corner: u goes on round the bend
        u = np.asarray(u, float); f = s.zf + RF; r = s.zr - RF; af = np.clip((f - u) / RF, 0, 1.5); ar = np.clip((u - r) / RF, 0, 1.5); z = np.where(af > 0, f - RF * np.sin(af), np.where(ar > 0, r + RF * np.sin(ar), u)); return z, RF * ((1 - np.cos(af)) + (1 - np.cos(ar)))
    def ins(s, q): q = np.asarray(q, float); return .07 * (1 - ss(-.02, .2, q)) + .018 * (1 - ss(.1, .5, q)) + .009 * ss(.735, .765, q) + .045 * np.clip((q - .66) / .34, 0, 1) ** 1.7 - .006 * np.exp(-((q - .735) / .035) ** 2)
    def Xe(s, z): return s.W(z) - s.ins(1.) - RHO    # where the shoulder has turned over and the top begins
    def deck(s, x, z, sh=0.): X = s.Xe(z); c = np.abs(x) / X; f = .032 if not s.pk else .028; y = s.yb(z) + f * (1 - c ** 2.2); fr = ss(-.8, -1.1, z) * ss(s.zf + .06, s.zf + .5, z); return y + fr * .007 * (1 - ss(.30, .36, np.abs(x) - (-1.1 - z) * .03)) - sh
    def y_of(s, z, q): return s.ys + q * (s.yb(z) - RHO - s.ys)
    def t_of(s, z, y): return (y - s.ys) / (s.yb(z) - RHO - s.ys) * H0
    def S(s, sg=1):   # the side: u along the car, t up the side, over the shoulder and inward
        def f(u, t):
            z, sh = s.ends(u); q = np.clip(t / H0, -.2, 1); a = np.clip((t - H0) / RHO, 0, pi / 2); d = np.maximum(0, t - H0 - RHO * pi / 2); X = s.W(z) - s.ins(q); x = X - RHO * (1 - np.cos(a)) - d; y = np.where(d > 0, s.deck(x, z), np.where(t > H0, s.yb(z) - RHO + RHO * np.sin(a), s.y_of(z, t / H0)))
            for (zz, yy, r, k, si) in s.dents:
                if si == sg: x = x - k * np.exp(-((z - zz) ** 2 * .6 + (y - yy) ** 2) / r ** 2)
            x = x + .0011 * np.sin(z * 7.1 + sg) * np.sin(y * 11 + sg * 2); return np.stack([x - sh * (1 - ss(0, .125, d)), y - sh * (t > H0 * .5) * ss(H0 * .5, H0, t), z], 1)
        return f
    def D(s, dx=0.): # the top, seen from above: bonnet, boot
        def f(x, u): z, sh = s.ends(u); return np.stack([x, s.deck(x, z) - sh + .0012 * np.sin(x * 9) * np.sin(z * 6), z], 1)
        return f
    def Xg(s, z, y): yb = s.yb(z); d = y - yb; return s.Xe(z) - .02 - .19 * d - .16 * d * d
    def Gl(s, k=0.): return lambda z, y: np.stack([s.Xg(z, y) - k, y, z], 1)
    # the line of the corner post, front (0) and back (1)
    def aline(s, v): return s.a0 + (s.a1 - s.a0) * v, s.yb(s.a0) + .004 + (s.yd - s.yb(s.a0) - .004) * v
    def cline(s, v): return s.c0 + (s.c1 - s.c0) * v, s.yb(s.c0) + .004 + (s.yd - s.yb(s.c0) - .004) * v
    def prof(s, a): a = np.abs(a); return .046 * (1 - a * a) + .026 * (1 - a ** 7)
    def scr(s, back, k=0.):   # windscreen or rear window: a from side to side (-1..1, times .7), v up (0..1, times .7)
        l = s.cline if back else s.aline; (z0, y0), (z1, y1) = l(0), l(1); b0, b1 = ((-s.rb0, -s.rb1) if back else (s.bow0, s.bow1)); X0, X1 = float(s.Xg(z0, y0)), float(s.Xg(z1, y1))
        def f(U, V):
            a, v = U / .7, V / .7; c = 1 - a * a; x = a * (X0 + (X1 - X0) * v); y = y0 + .03 * c + v * (y1 + s.prof(np.clip(a, -1, 1)) - y0 - .03 * c); z = (z0 - b0 * c) + v * ((z1 - b1 * c) - (z0 - b0 * c)); bu = .018 * np.sin(np.clip(v, 0, 1) * pi) * (1 if back else -1); return np.stack([x, y + abs(1) * .006 * np.sin(np.clip(v, 0, 1) * pi) - k, z + bu + k * (1 if not back else -1)], 1)
        return f
    def roof(s, k=0.):
        X0, X1 = float(s.Xg(s.a1, s.yd)), float(s.Xg(s.c1, s.yd))
        def f(U, V): a, v = U / .7, V / 1.; c = 1 - a * a; z = (s.a1 - s.bow1 * c) * (1 - v) + (s.c1 + s.rb1 * c) * v; x = a * s.Xg(z, s.yd); return np.stack([x, s.yd + s.prof(np.clip(a, -1, 1)) + .022 * np.sin(np.clip(v, 0, 1) * pi) + .0014 * np.sin(x * 8) * np.sin(z * 5) - k, z], 1)
        return f
    def prust(s, p): y = p[:, 1]; z = p[:, 2]; r = s.paint.rust + .55 * ss(s.ys + .2, s.ys + .02, y); 
    def rustf(s):
        def f(p):
            y, z = p[:, 1], p[:, 2]; r = .16 + .62 * ss(s.ys + .2, s.ys + .01, y)
            for c in (s.fa, s.ra): d = np.hypot(z - c, y - s.ay) - s.ar; r = r + .5 * np.exp(-np.maximum(d, 0) / .045) * (np.abs(p[:, 0]) > .7)
            return np.clip(r + .1 * (y > s.yd), 0, .95)
        return f
    def dirtf(s): return lambda p: .22 + .55 * ss(s.ys + .3, s.ys, p[:, 1])
    def build(s):
        b = s.b; low = s.low; c0 = 0
        for n in ('skin', 'glasshouse', 'front', 'rear', 'wheels', 'under', 'inside', 'trims') + (('bed',) if s.pk else ()) + (() if low else ('litter',)):
            getattr(s, n)(); c = sum(len(x) for q in b.g.values() for x in q[4])
            if '--dry' in sys.argv: print('   ', n, c - c0)
            c0 = c
        s.shade()
    def P(s, f, poly, **k): k.setdefault('rust', s.rustf()); k.setdefault('dirt', s.dirtf()); s.b.patch(f, poly, k.pop('m', s.paint), **k)
    def arch(s, c, g=0., a0=None, a1=None, n=22, y0=None):   # the arch's own line in (u, t), from the front of it to the back; a little flat on top
        n = 9 if s.low else n; r = s.ar + g; y0 = s.ys if y0 is None else y0; L = []; e = math.asin(max(-1, min(1, (y0 - s.ay) / r)))
        for i in range(n + 1): a = pi - e + (2 * e - pi) * i / n; y = s.ay + r * math.sin(a) * (1. if math.sin(a) < 0 else .985); z = c + r * math.cos(a); L.append((z, float(s.t_of(z, y))))
        return L
    def skin(s):
        b = s.b; uf, ur = s.zf + RF - RF * 1.45, s.zr - RF + RF * 1.45; T = H0 + RHO * pi / 2; us = [s.zf + RF * k for k in (-.2, .15, .5, .85, 1.1)] + [s.zr - RF * k for k in (-.2, .15, .5, .85, 1.1)]; vs = [H0 * q for q in (.1, .2, .33, .47, .6, .7, .735, .77, .88, 1.)] + [H0 + RHO * a for a in (.4, .8, 1.2, 1.57)]
        if low := s.low: us = [s.zf + RF * .4, s.zr - RF * .4]; vs = [H0 * .15, H0 * .75, H0, H0 + RHO * .8, T]
        kw = dict(us=us, vs=vs, h=.12); s.kw = kw; BW = s.BW = .655 if not s.pk else .63; tin = lambda z: float(T + s.Xe(z) - BW - .004); g = .0028; s.df = df = -.80 if not s.pk else -.775; s.dm = dm = .13 if not s.pk else .335; s.dr = 1.03; lo = s.lo = float(s.t_of(0, s.ys + .075)); tl = s.tl = T + .016
        fz = [(uf + (s.a0 + .06 - uf) * k / 8) for k in range(9)]; fz = [(uf + (s.a0 + .045 - uf) * k / 8) for k in range(9)]; ft = float(s.t_of(s.zf, s.ys + .055)); fr = float(s.t_of(s.zr, s.ys + .055))
        # the front wing: round its arch, up over the shoulder to the bonnet's edge
        wing = [(uf, ft)] + [(x, y) for x, y in s.arch(s.fa) if x < s.fa or y > 0] + [(df - g, 0.)] + [(df - g, tl)] + [(s.a0 + .045, tl), (s.a0 + .045, tin(s.a0))] + [(z, tin(z)) for z in reversed(fz)]
        a = s.arch(s.fa); wing = [(uf, ft), (a[0][0], ft)] + [p for p in a if p[1] > ft + .004 or p[0] > s.fa] + [(df - g, 0.), (df - g, tl), (s.a0 + .045, tl)] + [(z, tin(z)) for z in reversed(fz)]; s.wing = wing
        for sg in (1, -1): b.side = sg; s.P(s.S(sg), wing, **kw)
        # doors, and the sill under them
        def arcback(gg, y0): L = [(x, y) for x, y in s.arch(s.ra, .05 + gg, y0=y0) if x < s.ra - .05]; return L
        s.doors = []
        if s.pk: s.doors = [('f', [(df + g, lo), (dm - g, lo), (dm - g, tl), (df + g, tl)])]
        else:
            ab = arcback(0, s.ys + .075); k = [p for p in ab if p[0] <= s.dr - .02 and p[1] < H0 * .82]; top = k[-1]; s.rback = lambda g2: [(x - g2, y) for x, y in k] + [(s.dr - g2, min(H0 * .9, top[1] + .10))]
            s.doors = [('f', [(df + g, lo), (dm - g, lo), (dm - g, tl), (df + g, tl)]), ('r', [(dm + g, lo)] + s.rback(g) + [(s.dr - g, tl), (dm + g, tl)])]
        s.dx = {}
        for sg in (1, -1):
            b.side = sg
            for n, L in s.doors: s.door(n, L, sg)
            b.X = None; e = (s.ra - s.ar - .02) if not s.pk else dm + .13; q = lo - .006
            if s.pk: s.P(s.S(sg), [(df + g, 0.), (.425, 0.), (.425, q), (df + g, q)], **kw); 
            else: s.P(s.S(sg), [(df + g, 0.), (a_ := s.arch(s.ra)[0][0], 0.)] + [p for p in s.arch(s.ra) if p[1] < q and p[0] < s.ra] + [(s.arch(s.ra, .05, y0=s.ys + .075)[0][0] - .002, q), (df + g, q)], **kw)
            # behind: the quarter, or the side of the bed
            if s.pk: ar = s.arch(s.ra); s.P(s.S(sg), [(.455, .03), (ar[0][0], .03)] + [p for p in ar if p[1] > .034] + [(ar[-1][0], fr), (ur, fr), (ur, T + .05), (.455, T + .05)], **kw); s.P(s.S(sg), [(dm + g, 0. + q + .006), (.425, q + .006), (.425, tl), (dm + g, tl)], **kw)
            else:
                ar = s.arch(s.ra); zz = np.linspace(s.c0 + .02, ur, 8); tb = lambda z: float(T + s.Xe(z) - .66 - .004); fl = (1.62, H0 * .62); hole = [(fl[0] + .075 * c, fl[1] + .07 * d) for c, d in rect(-1, -1, 1, 1, .3)]
                L = [(x + 2 * g, y) for x, y in s.rback(-g)][0:]; L = [(p[0], p[1]) for p in s.rback(-g)]; first = [(L[0][0], lo - .002)] if False else []
                # its front edge runs up the back of the door; under that it is the arch
                edge = [p for p in L]; bt = [p for p in ar if p[0] < s.ra and p[1] >= lo - .004]; fwd = [(edge[0][0], edge[0][1])]
                poly = list(reversed(edge)) + bt + [p for p in ar if p[0] >= s.ra] + [(ar[-1][0] + .001, fr), (ur, fr)] + ([(z, tb(z)) for z in reversed(zz)] + [(s.c0 + .02, tl), (s.dr + g, tl)] if s.sd else [(ur, tl), (s.dr + g, tl)])
                seen = []; [seen.append(p) for p in poly if not seen or math.hypot(p[0] - seen[-1][0], p[1] - seen[-1][1]) > .002]; s.quart = seen; hs = [hole] if sg > 0 and not low else []; s.P(s.S(sg), seen, holes=hs, **kw)
                if hs: s.P(s.S(sg), inset(A(hole) if area(A(hole)) > 0 else A(hole)[::-1], .003), **kw); z, t = fl; p = s.S(sg)(A([z + .055]), A([t]))[0]; b.box(p, (.008, .03, .012), .004, s.paint)
            # the turned lip of each arch
            for c in (s.fa, s.ra):
                L = A([p for p in s.arch(c) if p[1] > .01]); p = s.S(sg)(L[:, 0], L[:, 1]); cc = A([0, s.ay, c]); rad = unit((p - cc) * [0, 1, 1]); b.sweep(p - A([.004, 0, 0]) - rad * .003, [(-.006, -.004), (.006, -.004), (.006, .004), (-.006, .004)], s.paint, up=rad, rust=.85, dirt=.7)
                if s.wg and not low: b.sweep(p + A([.002, 0, 0]) + rad * .009, [(.004 * math.cos(q), .009 * math.sin(q)) for q in np.linspace(0, 2 * pi, 7)[:-1]], CHROME, up=rad)
        b.side = 1
        # the bonnet, the panel before it, and the dark under it
        zc = lambda x: s.a0 - .075 - s.bow0 * (1 - np.asarray(x) ** 2 / .47); xs = np.linspace(-BW + .001, BW - .001, 5 if low else 13); zh = s.zf + .115; bon = [(x, zh) for x in xs] + [(x, float(zc(x))) for x in xs[::-1]]; ang = {'car_sedan': 0, 'car_wagon': .042, 'car_pickup': .02}[s.kind]; hinge = A([0, float(s.yb(s.a0 - .1)), s.a0 - .12])
        # the estate's lifts (src/island/hood/): it and the dark under it are parts of their own in the file, the hinge at `hinge`, its rest a hand's breadth of nothing open
        if ang: b.X = (Rx(ang), hinge)
        if s.wg: b.part = 'hood'
        s.P(s.D(), bon, ref=(0, 1, 0), us=[-.35, -.31, .31, .35], vs=[], lip=.026, back=.024, backm=UNDER); b.X = None; b.part = ''
        s.P(s.D(), [(x, uf) for x in xs] + [(x, zh - .005) for x in xs[::-1]], ref=(0, 1, -.6), vs=us, us=[-.35, -.31, .31, .35], lip=.03)
        if s.wg: b.part = 'fill'
        z0, z1 = s.zf + .08, s.a0 - .12; b.raw([(-.72, .66, z0 - .04), (.72, .66, z0 - .04), (.72, .74, z1), (-.72, .74, z1)], [(0, 1, 0)] * 4, [(0, 1, 2), (0, 2, 3)], UNDER)
        if not low and ang > .03: b.box((0, .68, -1.55), (.42, .12, .55), .03, IRON); b.lathe([(0, 0), (0, .17), (.05, .18), (.07, .17), (.075, 0)], 24, Mt(0x4a4a48, .5, .6, .6), o=(0, .715, -1.5), ax=(0, 1, 0))
        b.part = ''
        # the scuttle: a trough with slots under the glass, where everything that falls comes to rest
        zg = lambda x: s.a0 - .002 - s.bow0 * (1 - np.asarray(x) ** 2 / .5) + .03; sc = lambda x, z: np.stack([x, s.deck(x, z) - .02 - .012 * np.sin(np.clip((z - zc(x)) / .1, 0, 1) * pi), z], 1); x2 = np.linspace(-.66, .66, 5 if low else 13); b.patch(sc, [(x, float(zc(x)) - .004) for x in x2] + [(x, float(zg(x))) for x in x2[::-1]], BLACK.but(dirt=.95), ref=(0, 1, 0), h=.04, lip=.03)
        if not low:
            for i in range(26):
                x = -.5 + i * .04
                if abs(x) < .05: continue
                z = float(zc(x)) + .035; y = float(s.deck(A([x]), A([z]))[0]) - .028; b.box((x, y, z), (.012, .006, .04), .002, DARK, seg=0)
        # the boot lid
        if s.sd:
            z0 = s.c0 + .055; x3 = np.linspace(-.655, .655, 5 if low else 11); lid = [(x, z0 + .045 * (1 - x * x / .43)) for x in x3] + [(x, ur) for x in x3[::-1]]; b.X = (Rx(-.0), A([0, .9, z0])); s.P(s.D(), lid, ref=(0, 1, .6), vs=us, lip=.026); b.X = None
            sc2 = lambda x, z: np.stack([x, s.deck(x, z) - .012, z], 1); b.patch(sc2, [(-.66, s.c0 - .03), (.66, s.c0 - .03)] + [(x, z0 - .003 + .045 * (1 - x * x / .43)) for x in x3[::-1]], s.paint, ref=(0, 1, 0), lip=.02, rust=lambda p: np.full(len(p), .6), dirt=lambda p: np.full(len(p), .95))
    def door(s, n, L, sg):
        b = s.b; low = s.low; f = n == 'f'; b.side = sg; b.X = None; z0 = L[0][0]; z1 = max(p[0] for p in L); s.ajar = {'car_sedan': (.3, -1, 'f'), 'car_pickup': (0, 1, 'f'), 'car_wagon': (.05, 1, 'r')}[s.kind]
        if s.ajar[0] and s.ajar[1] == sg and s.ajar[2] == n: b.X = (Rz(-.012) @ Ry(-s.ajar[0]), A([float(s.W(z0)) - .05, .5, z0 + .01]))
        s.P(s.S(sg), L, lip=.05, **s.kw); b.patch(s.S(sg), L, s.trim, ref=(-1, -1, 0), lift=.045, lip=0, h=.16, vs=[H0, s.t1], soft=False)
        # above the belt: a frame round the glass
        y0 = lambda z: float(s.yb(z)) + .005; yt = s.yd - .012; az = lambda y: s.aline((y - s.aline(0)[1]) / (s.yd - s.aline(0)[1]))[0] + .05
        if f: O = [(az(y0(z0)) + .0, y0(-.8)), (z1, y0(z1)), (z1, yt), (az(yt), yt)]; w = .036
        elif s.sd: O = [(z0, y0(z0)), (z1, y0(z1)), (z1 - .16, yt), (z0, yt)]
        else: O = [(z0, y0(z0)), (z1, y0(z1)), (z1, yt), (z0, yt)]
        w = .034; O = A(O); I = inset(O, w); I[0][1] -= w - .012; I[1][1] -= w - .012; Oq = rnd(O, [0, 0, .03, .03]); Iq = rnd(I, .03); b.patch(s.Gl(), Oq, s.paint if not s.pk else s.paint, holes=[Iq], h=.06, lip=.03, hlip=.012, ref=(1, .2, 0), back=.03, backm=s.plast, rust=lambda p: np.full(len(p), .14), dirt=lambda p: np.full(len(p), .4), soft=False)
        # rubber round it, then the glass; some of it is broken, one is gone
        rub = inset(A(Iq) if area(A(Iq)) > 0 else A(Iq)[::-1], -.002); pr = s.Gl(.006)(rub[:, 0], rub[:, 1])
        if not low: b.sweep(pr, [(-.006, -.006), (.006, -.006), (.006, .006), (-.006, .006)], RUB, up=(1, 0, 0), closed=True)
        gone = (s.kind, sg, n) in (('car_sedan', 1, 'r'), ('car_pickup', -1, 'f')); down = {('car_wagon', 1, 'f'): .19}.get((s.kind, sg, n), 0); G = inset(rub, -.004)
        if gone: s.shards(s.Gl(.010), G)
        else:
            if down: G = clipv(G, s.yd - down, -1)
            b.patch(s.Gl(.010), G, GLASS, h=.12, lip=.004, ref=(1, .2, 0), soft=False)
            if (s.kind, sg, n) == ('car_wagon', 1, 'r') and not low: s.crack(s.Gl(.0085), G, (.62, 1.12), (1, .2, 0))
        # a bar for the quarter light, belt strip, handle, lock, strip down the side
        if f and not low and not s.pk: zq = z0 + .30; yq = s.aline((zq - s.a0 - .045) / (s.a1 - s.a0))[1] - .012; p = [s.Gl(.004)(A([zq + (.01 * k)]), A([y0(zq) + (yq - y0(zq)) * k]))[0] for k in np.linspace(0, 1, 5)]; b.sweep(p, [(-.008, -.008), (.008, -.008), (.008, .008), (-.008, .008)], BLACK, up=(1, 0, 0))
        zz = np.linspace(z0 + .012, z1 - .012, 4 if low else 10); be = A([[float(s.Xe(z)) - .004, float(s.yb(z)) + .006, z] for z in zz]); b.sweep(be, [(-.010, -.004), (.008, -.004), (.010, .002), (.004, .007), (-.008, .008)], CHROME if not s.pk else RUB)
        zh, th = z1 - .12, H0 * .80
        if n == 'r' and not s.pk: zh = z1 - .13
        p = s.S(sg)(A([zh]), A([th]))[0]
        if not low:
            rc = lambda u, v: s.S(sg)(u + zh, v + th) - A([.0005, 0, 0]); b.patch(lambda u, v: s.S(sg)(u + zh, v + th) + A([.0035, 0, 0]), rect(-.075, -.022, .075, .022, .016), DARK, lip=.006, fil=.001, h=.05, soft=False); b.box(p + A([.016, .004, 0]), (.012, .022, .13), .005, CHROME, seg=2); b.box(p + A([.007, .004, -.058]), (.02, .018, .012), .004, CHROME, seg=0); b.box(p + A([.007, .004, .058]), (.02, .018, .012), .004, CHROME, seg=0)
            if f: q = s.S(sg)(A([zh + .02]), A([th - .055]))[0]; b.lathe([(0, 0), (0, .011), (.005, .010), (.006, .006), (.004, .0055), (.004, 0)][::1], 14, CHROME, o=q - A([.001, 0, 0]))
        else: b.box(p + A([.012, .004, 0]), (.02, .022, .13), .005, CHROME)
        # the door's inside: card, arm rest, winder, pull
        P0 = lambda z, y, k: A([float(s.S(sg)(A([z]), A([float(s.t_of(z, y))]))[0][0]) - k, y, z]); m1 = (z0 + z1) / 2 - .02; zz = m1; yy = s.ys + .36; b.box(P0(zz, yy, .085), (.05, .055, min(.5, (z1 - z0) * .55)), .02, s.plast)
        if not low:
            b.lathe([(0, 0), (0, .022), (-.012, .018), (-.02, .01), (-.02, 0)], 12, CHROME, o=P0(m1 + (.1 if f else -.12), yy + .09, .05)); b.tube([P0(m1 + (.1 if f else -.12), yy + .09, .066), P0(m1 + (.1 if f else -.12) + .06, yy + .06, .075)], .007, CHROME, 6); b.box(P0(m1 + (.1 if f else -.12) + .06, yy + .06, .088), (.03, .016, .016), .006, BLACK); b.box(P0(m1, s.ys + .53, .05), (.012, .10, (z1 - z0) * .78), .005, s.cloth); b.lathe([(0, .075), (-.006, .075), (-.008, .065), (-.004, .06), (-.004, 0)], 16, BLACK, o=P0(z0 + .17 if f else z1 - .2, s.ys + .22, .046))
        if f:   # the mirror on its foot
            zq = z0 + .07; q = A([float(s.Xg(zq, y0(zq) + .06)), y0(zq) + .055, zq]); 
            if (s.kind, sg) != ('car_wagon', 1): b.box(q + A([.10, .035, -.01]), (.17, .105, .07), .028, CHROME if s.sd else BLACK, seg=2, rot=Ry(-.12)); b.box(q + A([.10, .035, .0275]), (.145, .082, .004), .002, Mt(0x9fb0b4, 0, .5, .08, .4), rot=Ry(-.12)); b.box(q + A([.018, .0, -.005]), (.05, .05, .055), .015, CHROME if s.sd else BLACK)
            else: b.box(q + A([.012, .0, -.005]), (.02, .05, .055), .008, BLACK); b.tube([q + A([.02, 0, 0]), q + A([.05, -.03, .01]), q + A([.055, -.09, .015])], .004, BLACK, 5)
        # printed wood down the estate's flanks
        if s.wg: s.wood(L, sg)
        b.X = None
    def wood(s, L, sg): W = clipv(clipv(inset(A(L) if area(A(L)) > 0 else A(L)[::-1], .009), H0 * .30, 1), H0 * .70, -1); W = clipv(clipv(W[:, ::-1], s.zf + .075, 1), s.zr - .075, -1)[:, ::-1]; s.b.patch(s.S(sg), W, Mt(0x6a4526, 0, .35, .55, .2), lift=.0012, lip=.0015, fil=.0008, h=.06, soft=False)
    def shards(s, f, G):
        b, R = s.b, s.R; 
        if s.low: return
        G = dens(A(G), .035); n = len(G); I = inset(G, .001)
        for i in range(n):
            if R.random() < .55: h = R.uniform(.01, .055) * (2 if R.random() < .15 else 1); a, c = I[i], I[(i + 1) % n]; m = inset(G, h)[i] + A([R.uniform(-.015, .015), R.uniform(-.01, .01)]); Q = A([a, c, m]); P = f(Q[:, 0], Q[:, 1]); nn = np.cross(P[1] - P[0], P[2] - P[0]); nn = unit(nn if nn[0] > 0 else -nn); b.raw(P, [nn] * 3, [(0, 1, 2)], GLASS.but(a=.5))
    def crack(s, f, G, c, ref):   # lines running out from a blow, and a few round it
        b, R = s.b, s.R; c = A(c, float); L = [dens(A(G), .05)]; W = Mt(0xc4cbc8, 0, .2, .3, 0, .8); arms = []
        def line(p, w):
            p = p[inside(p, L)]
            if len(p) < 2: return
            t = unit(np.gradient(p, axis=0)); q = np.stack([-t[:, 1], t[:, 0]], 1); wd = w * np.linspace(1, .3, len(p))[:, None]; V = np.concatenate([p + q * wd, p - q * wd]); k = len(p); b.raw(f(V[:, 0], V[:, 1]), np.tile(ref, (2 * k, 1)), [x for i in range(k - 1) for x in ((i, i + 1, k + i), (k + i, i + 1, k + i + 1))], W)
        for i in range(15):
            a = i / 15 * 2 * pi + R.uniform(-.15, .15); l = R.uniform(.08, .55); p = [c]; 
            for k in range(int(l / .025)): a += R.uniform(-.12, .12); p.append(p[-1] + .025 * A([math.cos(a), math.sin(a)]))
            arms.append(p); line(A(p), .0011)
        for rr in (1, 2, 4):
            for i in range(15):
                p, q = arms[i], arms[(i + 1) % 15]
                if len(p) > rr and len(q) > rr and R.random() < .75: line(A([p[rr], (p[rr] + q[rr]) / 2 + R.uniform(-.004, .004), q[rr]]), .0008)
    def glasshouse(s):
        b = s.b; low = s.low; yb = lambda z: float(s.yb(z)) + .005; pr = lambda p: np.full(len(p), .14); dk = lambda p: np.full(len(p), .4); kw = dict(rust=pr, dirt=dk, ref=(1, .2, 0), h=.07)
        for sg in (1, -1):
            b.side = sg; al = lambda v, k=0: (lambda p: (float(p[0]) + k, float(p[1])))(s.aline(v)); b.patch(s.Gl(-.001), [al(0), al(0, .046), al(1, .046), al(1)], s.paint, back=.03, backm=s.plast, soft=False, **kw)
            cl = lambda v, k=0: (lambda p: (float(p[0]) + k, float(p[1])))(s.cline(v))
            if s.sd: b.patch(s.Gl(-.001), [(s.dr + .003, yb(1.03)), cl(0), cl(1), (s.dr - .157, s.yd)], s.paint, back=.03, backm=s.trim, **kw); 
            elif s.pk: b.patch(s.Gl(-.001), [(s.dm + .003, yb(.4)), cl(0), cl(1), (s.dm + .003, s.yd)], s.paint, back=.03, backm=s.plast, **kw)
            else:
                O = [(s.dr + .003, yb(1.03)), cl(0), cl(1), (s.dr + .003, s.yd)]; I = rnd([(s.dr + .05, yb(1) + .02), (2.045, yb(2) + .02), (1.90, s.yd - .05), (s.dr + .05, s.yd - .05)], .05); b.patch(s.Gl(-.001), O, s.paint, holes=[I], back=.03, backm=s.trim, hlip=.012, **kw); r = inset(A(I), -.003); p = s.Gl(-.002)(r[:, 0], r[:, 1])
                if not low: b.sweep(p, [(-.007, -.004), (.007, -.004), (.007, .004), (-.007, .004)], CHROME, up=(1, 0, 0), closed=True)
                b.patch(s.Gl(.006), r, GLASS, h=.14, lip=0, ref=(1, .2, 0), soft=False)
            # the corner posts, rounded, and the gutter: up the front post, along the roof, down behind
            for ln, e in ((s.aline, .012), (s.cline, -.012)):
                if s.wg and e < 0: e = -.02
                p = []
                for v in np.linspace(-.01, 1, 3 if low else 9): z, y = ln(v); p.append((float(s.Xg(z, y)) - .018, float(y), float(z) + e))
                sec = [(.021 * np.sign(math.cos(a)) * abs(math.cos(a)) ** .6, .019 * np.sign(math.sin(a)) * abs(math.sin(a)) ** .6) for a in np.linspace(0, 2 * pi, 6 if low else 13)[:-1]]; b.sweep(p, sec, s.paint, up=(1, 0, 0), ang=60, rust=.2)
            g = []; vs = np.linspace(.0, .93, 3 if low else 8)
            for v in vs: z, y = s.aline(v); g.append((float(s.Xg(z, y)) + .002, float(y), float(z) + .03))
            for z in np.linspace(s.a1 + .05, s.c1 - .05, 4 if low else 12): g.append((float(s.Xg(z, s.yd)) + .003, s.yd + .002, z))
            for v in vs[::-1]:
                if s.pk and v < .5: continue
                z, y = s.cline(v); g.append((float(s.Xg(z, y)) + .002, float(y), float(z) - .03))
            b.sweep(g, [(-.004, -.006), (.011, -.004), (.015, .006), (.012, .007), (.008, .001), (-.004, .001)], CHROME if s.sd else s.paint, up=(1, .0, 0) if False else [unit((.35, 1, -.9 if i < len(vs) else (.9 if i >= len(vs) + (4 if low else 12) else 0))) for i in range(len(g))], rust=.5, dirt=.8)
        b.side = 1; s.P(s.roof(), rect(-.703, .004, .703, .996), ref=(0, 1, 0), h=.07, us=[-.68, -.64, .64, .68], lip=.02, dirt=lambda p: np.full(len(p), .45)); b.patch(s.roof(.03), rect(-.69, .02, .69, .98), s.cloth.but(c=0x8a8270), h=.12, lip=0, ref=(0, -1, 0), soft=False)
        # glass before and behind, in rubber with a bright strip
        for bk in (0, 1):
            f = s.scr(bk); ref = (0, .5, 1 if bk else -1); e = .015; I = rect(-.7 + .03, .02 + e * bk, .7 - .03, .672, .05); fr = rect(-.7, .0, .7, .7); b.patch(f, fr, s.paint, holes=[I], h=.09, lip=.0, hlip=.012, fil=.002, ref=ref, back=.02, backm=s.plast, soft=False, rust=pr, dirt=dk); r = inset(A(I), -.002); p = f(r[:, 0], r[:, 1])
            if s.pk or not bk or s.sd or s.wg:
                nn = unit(np.cross(f(r[:, 0] + .002, r[:, 1]) - p, f(r[:, 0], r[:, 1] + .002) - p)); nn *= np.sign(nn @ A(ref, float))[:, None]
                b.sweep(p, [(-.011, -.003), (.011, -.003), (.009, .005), (-.009, .005)], RUB, up=nn, closed=True)
                if not low and not s.pk: b.sweep(p + nn * .004, [(-.004, -.002), (.004, -.002), (.002, .003), (-.002, .003)], CHROME, up=nn, closed=True)
            b.patch(s.scr(bk, .004), r, GLASS, h=.1, lip=0, ref=ref, soft=False)
            if not low and s.sd and not bk: s.crack(s.scr(bk, .0025), r, (.27, .37), (0, .6, -.8))
        # wipers where they stopped
        if not low:
            f = s.scr(0, -.012); f2 = s.scr(0, -.022)
            for x0, x1, v1, x2, v2 in ((-.33, -.10, .20, -.40, .06), (.17, .33, .30, .06, .10)):
                p0 = f(A([x0]), A([-.035]))[0]; b.lathe([(0, 0), (0, .013), (.014, .011), (.018, 0)], 10, BLACK, o=p0, ax=(0, 1, -.4)); L = f2(A([x0, (x0 * .7 + (x1 + x2) / 2 * .3), (x1 + x2) / 2]), A([-.03, .04, (v1 + v2) / 2])); b.tube(L, .0045, BLACK, 5); k = np.linspace(0, 1, 8); q = f(x1 + (x2 - x1) * k, v1 + (v2 - v1) * k); b.sweep(q, [(-.003, -.007), (.003, -.007), (.004, .006), (-.004, .006)], RUB, up=(0, .6, -.8))
    def endline(s, e, y0, x1):   # the side's own last line from y0 up and over to x1
        u = s.zf + RF - RF * 1.45 if e < 0 else s.zr - RF + RF * 1.45; t = np.concatenate([np.linspace(float(s.t_of(s.zf if e < 0 else s.zr, y0)), H0, 7), H0 + RHO * A([.4, .8, 1.2, 1.57]), H0 + RHO * 1.571 + A([.02, .05, .085, .12])]); p = s.S(0)(np.full(len(t), u), t); return [(float(x), float(y)) for x, y, z in p if x > x1]
    def front(s):
        b = s.b; low = s.low; zf = s.zf + .0004; pk = s.pk; yt = float(s.yb(s.zf)) - RF * .9; s.yt = yt; yl = s.ys + .055; ed = lambda y: float(s.W(s.zf) - s.ins((y - s.ys) / (s.yb(s.zf) - RHO - s.ys)) - RF * .9)
        ys = np.linspace(yl, yt - .02, 7); top = lambda x: float(s.deck(A([x]), A([s.zf + .001]))[0]) - RF * (1 - math.cos(1.45)); El = s.endline(-1, yl, s.BW); O = El + [(x, top(x)) for x in np.linspace(s.BW - .01, -s.BW + .01, 13)] + [(-x, y) for x, y in El[::-1]]; gy0, gy1 = yt - .185, yt - .022; s.gy = (gy0, gy1); gx = s.gx = ed(gy1) - .025
        F = lambda x, y: np.stack([x, y, np.full(len(x), zf)], 1); H = [rect(-gx, gy0, gx, gy1, .014)] ; by = s.by = gy0 - .095; 
        if not low: H += [rect(-.42, yl + .035, -.05, yl + .075, .01), rect(.05, yl + .035, .42, yl + .075, .01)]
        s.P(F, O, holes=H, ref=(0, 0, -1), lip=.02, hlip=.055, h=.07); zz = zf + .055; b.raw([(-gx - .03, yl, zz + .03), (gx + .03, yl, zz + .03), (gx + .03, gy1 + .03, zz), (-gx - .03, gy1 + .03, zz)], [(0, 0, -1)] * 4, [(0, 1, 2), (0, 2, 3)], DARK)
        ym = (gy0 + gy1) / 2; hh = (gy1 - gy0) / 2
        # lamps: a bright surround, a silvered bowl gone dull, a bulb, a ribbed glass
        def lamp(x, w, h, round_=False, m=CHROME, g=LENS, bulb=True, dead=False, z=zf + .012):
            ox = x; rr = w if round_ else .012; rl = A([(ox + w * math.cos(a), ym + w * math.sin(a)) for a in np.linspace(0, 2 * pi, 10 if low else 28)[:-1]]) if round_ else rect(ox - w, ym - h, ox + w, ym + h, .012, 2)
            pl = lambda x, y: np.stack([x, y, np.full(len(x), z)], 1); q = pl(rl[:, 0], rl[:, 1]); b.sweep(q, [(-.006, -.004), (.006, -.004), (.004, .006), (-.004, .006)], m, up=(0, 0, -1), closed=True)
            bowl = lambda x, y: np.stack([x, y, z + .004 + .042 * np.clip(1 - ((x - ox) / (w * 1.02)) ** 2, 0, 1) * np.clip(1 - ((y - ym) / (h * 1.02)) ** 2, 0, 1) ** .7 if not round_ else z + .05 * np.clip(1 - ((x - ox) ** 2 + (y - ym) ** 2) / (w * 1.02) ** 2, 0, 1)], 1); b.patch(bowl, rl, Mt(0xb8b6aa, .25, .5, .24, .4) if g is LENS or g is CLEAR else Mt(0x9a968a, 0, .4, .4), h=.022, lip=0, ref=(0, 0, -1), soft=False)
            if dead: return
            if bulb and not low: b.lathe([(0, 0), (0, .012), (-.008, .013), (-.02, .009), (-.026, 0)], 10, Mt(0xd8d6c8, 0, .3, .2), o=(ox, ym, z + .044), ax=(0, 0, 1))
            n = 0 if low else 1; k = 46 if g is LENS else 70; bul = .012; le = lambda x, y: np.stack([x, y, z - .004 - bul * np.clip(1 - ((x - ox) / w) ** 4, 0, 1) * np.clip(1 - ((y - ym) / h) ** 4, 0, 1)], 1)
            b.patch(le, rl, g, h=.022 if not low else .05, lip=.004, fil=.001, ref=(0, 0, -1), soft=False)
        s.lampf = lamp; b.side = 1; bars = CHROME if not pk else ALU.but(c=0x8d9092)
        for sg in (1, -1):
            b.side = 1; x = lambda q: sg * q
            if s.sd: lamp(x(gx - .185), .105, hh - .012, dead=False); lamp(x(gx - .038), .033, hh - .012, g=AMBER, bulb=False); gw = gx - .305
            elif s.wg: lamp(x(gx - .165), .078, hh - .018); lamp(x(gx - .335), .078, hh - .018, dead=sg > 0); lamp(x(gx - .04), .034, hh - .012, g=AMBER, bulb=False); gw = gx - .43
            else: lamp(x(gx - .20), hh - .008, hh - .008, True); lamp(x(gx - .05), .034, hh - .02, g=AMBER, bulb=False); gw = gx - .30
            # by the lamp a post, painted
            b.box((x(gw + .008), ym, zf + .02), (.012, 2 * hh + .01, .05), .004, CHROME)
        b.sweep([(-gw, gy1 - .006, zf + .004), (gw, gy1 - .006, zf + .004)], [(-.012, -.006), (.012, -.006), (.012, .006), (-.012, .006)], CHROME); b.sweep([(-gw, gy0 + .006, zf + .004), (gw, gy0 + .006, zf + .004)], [(-.012, -.006), (.012, -.006), (.012, .006), (-.012, .006)], CHROME)
        nh, nv = {'car_sedan': (5, 34), 'car_wagon': (1, 46), 'car_pickup': (4, 3)}[s.kind]
        if low: nh, nv = min(nh, 3), min(nv, 9)
        for i in range(nh): y = gy0 + (i + 1) / (nh + 1) * (gy1 - gy0); b.box((0, y, zf + .016), (2 * gw, .007 if not pk else .016, .03), .002, bars if not s.sd else ALU.but(c=0x868a8b), seg=0)
        for i in range(nv):
            xx = -gw + (i + 1) / (nv + 1) * 2 * gw
            if s.wg and i in (13, 14, 31): continue     # teeth lost
            b.box((xx, ym, zf + (.008 if s.wg else .013)), (.006 if not pk else .014, 2 * hh - .02, .03), .0018, bars if s.wg or pk else ALU.but(c=0x9a9e9f), seg=0)
        s.bumper(-1)
    def bumper(s, e):   # e: -1 before, 1 behind. A pressed blade that turns the corner, a strip of rubber let into it, two stubs
        b = s.b; low = s.low; pk = s.pk; y = s.by if e < 0 else s.byr; z0 = s.zf if e < 0 else s.zr; o = .085; X = float(s.W(z0)) + .012; zz = z0 + e * o; back = z0 - e * (.40 if e < 0 else .44); 
        if e < 0: back = min(back, s.fa - s.ar - .03)
        else: back = max(back, s.ra + s.ar + .03)
        pt = [(X + .014 - .006, back)]; r = .09; pt += [(X + .016, back + (zz - e * r - back) * .5), (X + .010, zz - e * r)] + [(X + .006 - r + r * math.cos(a), zz - e * r + e * r * math.sin(a)) for a in np.linspace(.25, pi / 2, 3 if low else 7)] + [(X - .24, zz + e * .008), (X * .33, zz + e * .018)]; L = [(-x, y, z) for x, z in pt] + [(x, y, z) for x, z in reversed(pt)]
        if pk and e > 0: L = [(-.80, y, zz), (-.30, y, zz), (.30, y, zz), (.80, y, zz)]
        k = -e; h = .058; sec = [(-.03, -h), (-.004, -h), (.010, -h * .86), (.016, -h * .45), (.018, -.012), (.018, .012), (.016, h * .45), (.010, h * .86), (-.004, h), (-.03, h), (-.03, h - .006), (-.006, h - .006), (-.006, -h + .006), (-.03, -h + .006)]
        if low or (pk and e > 0): sec = [(-.03, -h), (.004, -h), (.018, 0), (.004, h), (-.03, h)]
        # the section's outside is away from the car
        t = unit(np.gradient(A(L, float), axis=0)); a = np.cross([0, 1, 0], t); mid = len(L) // 2; sgn = 1 if a[mid][2] * e > 0 else -1; sec = [(u * sgn, v) for u, v in sec]; m = CHROME if not pk or e < 0 else s.paint.but(c=0x9a9a90); b.sweep(L, sec, m, ang=30, rust=.45, dirt=.55)
        rs = [(.016 * sgn, -.017), (.027 * sgn, -.013), (.029 * sgn, 0), (.027 * sgn, .013), (.016 * sgn, .017)]
        if not pk: b.sweep(L[1:-1], rs, RUB, ang=50)
        for x in (-.42, .42): b.box((x, y - .004, zz + e * .022), (.05, .15, .05), .016, RUB if not pk else CHROME, seg=2); b.box((x, y, z0 + e * .02), (.05, .06, .12), .005, UNDER)
        if not low:   # what held a number, empty and bent
            zp = zz + e * .035; b.box((0 if e < 0 else (0 if not pk else -.45), y - .012, zp), (.31, .15, .004), .002, STEEL.but(rust=.8), rot=Rz(.03 * e) @ Rx(.06)); [b.lathe([(0, 0), (0, .006), (.004, .005), (.005, 0)], 6, CHROME, o=(x, y + .045, zp + e * .002), ax=(0, 0, e)) for x in ((-.11, .11) if e < 0 or not pk else (-.56, -.34))]
        if e > 0 and not low: b.tube([(.45, .235, 1.2), (.47, .20, 1.9), (.48, .19, zz - .03), (.48, .175, zz + .035)], .022, IRON, 10)
    def rear(s):
        b = s.b; low = s.low; zr = s.zr - .0004; W = float(s.W(s.zr)); yt = float(s.yb(s.zr)) - RF * .9; yl = s.ys + .055; ed = lambda y: float(W - s.ins((y - s.ys) / (s.yb(s.zr) - RHO - s.ys)) - RF * .9); ys = np.linspace(yl, yt - .02, 7); F = lambda x, y: np.stack([x, y, np.full(len(x), zr)], 1); ref = (0, 0, 1); s.byr = yl + .165
        def lens(x0, y0, x1, y1, m, rib=80, vert=False):
            n = 0 if low else 1; f = lambda x, y: F(x, y) + np.stack([0 * x, 0 * x, .010 * np.clip(1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 6, 0, 1) * np.clip(1 - ((y - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 6, 0, 1)], 1); b.patch(f, rect(x0, y0, x1, y1, .006, 2), m, h=.03 if not low else .06, lip=.005, fil=.001, ref=ref, soft=False)
        if s.pk:   # the tailgate, plain, with a pressed panel; upright lamps at its sides
            O = [(.63, yl + .1), (.63, float(s.yb(s.zr)) - .004), (-.63, float(s.yb(s.zr)) - .004), (-.63, yl + .1)]; pf = lambda x, y: F(x, y) - np.stack([0 * x, 0 * x, .012 * ss(.55, .53, np.abs(x)) * ss(yl + .17, yl + .19, y) * ss(yt - .02, yt - .04, y)], 1); s.P(pf, O, ref=ref, back=.045, lip=.045, us=[-.55, -.53, .53, .55], vs=[yl + .17, yl + .19, yt - .04, yt - .02], h=.09)
            s.P(F, [(ed(yl) - .02, yl), (-ed(yl) + .02, yl), (-ed(yl + .1), yl + .095), (ed(yl + .1), yl + .095)], ref=ref)
            for sg in (1, -1):
                L = [(.636, yl + .1)] + s.endline(1, yl + .1, .69) + [(.636, yt + .036)]; H = rect(.655, yl + .22, .765, yt - .05, .01); b.side = sg; s.P(F, L, holes=[H], ref=ref, hlip=.02); b.side = 1; y0, y1 = yl + .222, yt - .052; k = y0 + (y1 - y0) * .55; k2 = y0 + (y1 - y0) * .78; xs = sorted([sg * .657, sg * .763])
                if sg > 0: lens(xs[0], y0, xs[1], k, RED); 
                lens(xs[0], k + .002, xs[1], k2, AMBER); lens(xs[0], k2 + .002, xs[1], y1, CLEAR); b.side = sg; b.raw([(.64, y0 - .02, zr - .022), (.752, y0 - .02, zr - .022), (.752, y1 + .02, zr - .022), (.64, y1 + .02, zr - .022)], [ref] * 4, [(0, 1, 2), (0, 2, 3)], Mt(0x9a968a, .3, .4, .5)); b.side = 1
            b.box((0, yt - .045 + .02, zr + .006), (.16, .03, .014), .006, BLACK); s.by_ = 0; s.bumper(1); return
        top = lambda x: float(s.deck(A([x]), A([s.zr - .001]))[0]) - RF * (1 - math.cos(1.45))
        if s.sd:
            El = s.endline(1, yl, .66); O = El + [(x, top(x)) for x in np.linspace(.65, -.65, 13)] + [(-x, y) for x, y in El[::-1]]; y0, y1 = yt - .17, yt - .03; X = ed(y1) - .02; xi = .43; H = [rect(xi, y0, X, y1, .01), rect(-X, y0, -xi, y1, .01)]; s.P(F, O, holes=H, ref=ref, hlip=.02, h=.07)
            for sg in (1, -1):
                q = lambda a, c, m, **k: lens(*sorted([sg * a, sg * c])[:1], y0 + .002, sorted([sg * a, sg * c])[1], y1 - .002, m, **k); q(xi + .002, xi + .10, CLEAR)
                q(xi + .102, xi + .235, RED); q(xi + .237, X - .002, AMBER if sg > 0 else RED); b.raw([(sg * (xi - .02), y0 - .02, zr - .034), (sg * (X + .02), y0 - .02, zr - .034), (sg * (X + .02), y1 + .02, zr - .034), (sg * (xi - .02), y1 + .02, zr - .034)], [ref] * 4, [(0, 1, 2), (0, 2, 3)], Mt(0xa9a59a, .2, .4, .4))
            pn = lambda x, y: F(x, y) + A([0, 0, .003]); b.patch(pn, rect(-xi + .02, y0 + .005, xi - .02, y1 - .005, .006), BLACK.but(c=0x26282a), ref=ref, h=.09, lip=.004, soft=False)
            if not low: b.lathe([(0, 0), (0, .014), (.006, .012), (.006, .005), (.003, .004), (.003, 0)], 16, CHROME, o=(0, y0 + .075, zr + .003), ax=(0, 0, 1)); [b.sweep([(-xi + .03, y, zr + .008), (xi - .03, y, zr + .008)], [(-.003, -.004), (.003, -.004), (.003, .004), (-.003, .004)], CHROME) for y in (y0 + .012, y1 - .012)]
        else:   # the estate: a tailgate as high as the car, lamps standing beside it
            yb = top(.5); x1 = .60; s.P(F, [(x1, yl + .09), (x1, yb), (-x1, yb), (-x1, yl + .09)], ref=ref, h=.08, lip=.03, back=.04, backm=s.trim); s.P(F, [(ed(yl) - .01, yl), (ed(yl + .085), yl + .085), (-ed(yl + .085), yl + .085), (-ed(yl) + .01, yl)], ref=ref)
            for sg in (1, -1):
                b.side = sg; y0, y1 = yl + .21, yt - .02; H = rect(x1 + .03, y0, ed(y1) - .012, y1, .01); s.P(F, [(x1 + .006, yl + .09)] + s.endline(1, yl + .09, x1 + .02) + [(x1 + .006, top(.62))], holes=[H], ref=ref, hlip=.02); b.side = 1; X = ed(y1) - .014; a, c = sorted([sg * (x1 + .032), sg * X]); k = y1 - y0; lens(a, y0 + .002, c, y0 + k * .3, CLEAR); lens(a, y0 + k * .3 + .002, c, y0 + k * .75, RED); lens(a, y0 + k * .75 + .002, c, y1 - .002, AMBER); b.raw([(sg * .61, y0 - .02, zr - .034), (sg * .82, y0 - .02, zr - .034), (sg * .82, y1 + .02, zr - .034), (sg * .61, y1 + .02, zr - .034)], [ref] * 4, [(0, 1, 2), (0, 2, 3)], Mt(0xa9a59a, .2, .4, .4))
            # the ledge under the rear glass
            b.patch(lambda x, z: np.stack([x, s.deck(x, z) - .006, z], 1), rect(-.735, s.c0 - .06, .735, s.zr - .012), s.paint, ref=(0, 1, 0), lip=.02, rust=lambda p: np.full(len(p), .5), dirt=lambda p: np.full(len(p), .8)); b.patch(lambda x, y: F(x, y) + A([0, 0, .0012]), rect(-x1 + .03, yl + .13, x1 - .03, yb - .10, .01), Mt(0x6a4526, 0, .35, .55, .2), ref=ref, lip=.002, h=.1, soft=False)
            if not low: b.box((0, yb - .055, zr + .012), (.22, .028, .02), .008, CHROME); b.lathe([(0, 0), (0, .012), (.005, .01), (.005, 0)], 14, CHROME, o=(.16, yb - .055, zr), ax=(0, 0, 1))
        s.bumper(1)
    def wheel(s, o, sg, cap, n, spare=False):
        b = s.b; low = s.low; R = s.wr; rr = R - .134; k = 22 if low else 56; b.side = sg; bul = s.wy; hw = .094 if not s.pk else .10; fl = not spare; so = b.X
        half = [(hw * .62, rr + .004), (hw * .83, rr + .013), (hw * .96, rr + .034), (hw * .985, rr + .043), (hw * 1.03, rr + .070), (hw * 1.0, rr + .096), (hw * .93, rr + .114), (hw * .86, R - .008)]; tr = [(.074, 0), (.040, .0015), (.0385, -.008), (.0315, -.008), (.030, .002), (.0055, .0025), (.004, -.008)]; sc = hw / .094; prof = half + [(x * sc, R + d) for x, d in tr] + [(-x * sc, R + d) for x, d in reversed(tr)] + [(-x, r) for x, r in [half[7], half[4], half[2], half[0]]]; nt = len(half)
        if low: prof = [(hw * .62, rr), (hw, rr + .04), (hw, R - .03), (hw * .8, R), (-hw * .8, R), (-hw, R - .03), (-hw, rr + .04), (-hw * .62, rr)]
        blk = set(range(nt - 1, nt + 2)) | set(range(nt + 10, nt + 13)) if not low else set(); mod = (lambda i, j, r: r - (.004 if j in blk and i % 2 == 0 else 0)) if not low else None; pos = A(o, float)
        def shape(P):   # no air in it: what would be under the ground is spread out sideways
            y = P[:, 1] + pos[1]; r = np.hypot(P[:, 1], P[:, 2]); w = np.clip((r - rr) / .05, 0, 1); sq = ss(.13, -.03, y) * w; sidew = np.sin(np.clip((r - rr) / (R - rr), 0, 1) * pi) ; Q = P.copy(); Q[:, 0] *= 1 + sq * (.10 + .32 * sidew); lim = .001 + .0; y2 = np.where(y < .05, .05 * np.exp((y - .05) / .05 * 1.0) - .05 * math.exp(-1.0) * 1.0 * ss(.05, -.02, y), y); y2 = np.maximum(y2, lim); Q[:, 1] = np.where(w > 0, y2, y) - pos[1]; return Q
        if spare: b.X = (Rz(pi / 2) if sg > 0 else Rz(-pi / 2), A([0, 0, 0]))
        def put(fn):   # everything of the wheel is made about its own middle, then taken to its place
            st = {q: len(g[0]) for q, g in b.g.items()}; fn()
            for q, g in b.g.items():
                for i in range(st[q], len(g[0])): g[0][i] = g[0][i] + (A(o, float) * [sg if not spare else 1, 1, 1])
        def make():
            b.lathe(prof, k, RUB if spare else Mt((float(s.pk), .11, .11), 0, .3, .8, .06), mod=mod, shape=shape if fl else (lambda P: P), ang=42)   # kind .06: a tyre, its sidewall moulded in src/island/cars.js, which finds the hub from which car it is (the red)
            if s.wg and not low: w0 = [(hw * 1.01, rr + .082), (hw * 1.045, rr + .076), (hw * 1.045, rr + .066), (hw * 1.025, rr + .060)]; b.lathe(w0, k, WHITE, shape=shape, vol=False, ang=60)
            st = Mt(0x767a78, .75, .55, .5, 0) if not s.pk else Mt(0x9b9a8e, .75, .55, .5, 0); m = 12 if low else 28; b.lathe([(hw * .5, rr - .002), (hw * .74, rr + .012), (hw * .78, rr + .010), (hw * .74, rr + .002), (hw * .55, rr - .010), (hw * .30, rr - .016), (hw * .22, rr - .03), (hw * .40, rr - .046), (hw * .46, rr - .06), (hw * .44, rr - .088), (hw * .34, rr - .105), (hw * .34, .03), (hw * .34, 0)], m, st, vol=False, ang=50)
            if cap == 0:   # bare: the hub and its nuts, the holes round the disc
                b.lathe([(hw * .34, .034), (hw * .34 + .03, .032), (hw * .34 + .035, .026), (hw * .34 + .035, 0)], 12, IRON, vol=False)
                for i in range(5 if not low else 0): a = i / 5 * 2 * pi + n; b.lathe([(0, 0), (0, .0115), (.016, .010), (.018, .004), (.018, 0)], 6, IRON, o=(hw * .34, .057 * math.cos(a), .057 * math.sin(a)), ang=25)
            elif cap == 1: b.lathe([(hw * .42, .112), (hw * .50, .114), (hw * .56, .106), (hw * .60, .092), (hw * .60, .078), (hw * .66, .070), (hw * .78, .045), (hw * .80, .02), (hw * .80, 0)], 14 if low else 28, CHROME, vol=False, ang=50)
            else:   # a full trim, with its fins
                b.lathe([(hw * .72, rr + .006), (hw * .84, rr + .002), (hw * .84, rr - .012), (hw * .66, rr - .022), (hw * .70, rr - .07), (hw * .80, .062), (hw * .88, .054), (hw * .92, .03), (hw * .92, 0)], 14 if low else 32, ALU, vol=False, ang=40)
                for i in range(0 if low else 30): a = i / 30 * 2 * pi; r = (rr - .022 + .064) / 2; b.box((hw * .75, r * math.cos(a), r * math.sin(a)), (.012, .046, .0055), .002, ALU, rot=Rx(a), seg=0)
            if cap != 2 and not low:
                for i in range(10): a = i / 10 * 2 * pi + .2 + n; r = rr - .046; b.box((hw * .405, r * math.cos(a), r * math.sin(a)), (.004, .016, .036), .0019, DARK, rot=Rx(a), seg=0)
            b.lathe([(-.09, 0), (-.09, .12), (-.02, .125), (-.02, 0)], 10 if low else 18, IRON)
        put(make); b.X = so; b.side = 1
    def wheels(s):
        C = {'car_sedan': [1, 0, 1, 1], 'car_wagon': [2, 2, 0, 2], 'car_pickup': [0, 1, 1, 0]}[s.kind]; i = 0
        for z in (s.fa, s.ra):
            for sg in (-1, 1): s.wheel((s.W0 - .118, s.wy, z), sg, C[i], i * 1.1); i += 1
    def under(s):
        b = s.b; low = s.low; y = s.ys + .035; xi = .50; r = s.ar + .02
        for z0, z1 in ((s.zf + .06, s.fa - r + .02), (s.fa - r + .02, s.fa + r - .02), (s.fa + r - .02, s.ra - r + .02), (s.ra - r + .02, s.ra + r - .02), (s.ra + r - .02, s.zr - .05)):
            w = xi if (z0 + z1) / 2 in ((2 * s.fa) / 2, (2 * s.ra) / 2) or abs((z0 + z1) / 2 - s.fa) < .05 or abs((z0 + z1) / 2 - s.ra) < .05 else s.W0 - .085; b.raw([(-w, y, z0), (w, y, z0), (w, y, z1), (-w, y, z1)], [(0, -1, 0)] * 4, [(0, 1, 2), (0, 2, 3)], UNDER)
            if z1 < s.fa + r + .02 or z0 > s.ra - r: b.raw([(-w, y + .01, z0), (w, y + .01, z0), (w, y + .01, z1), (-w, y + .01, z1)], [(0, 1, 0)] * 4, [(0, 1, 2), (0, 2, 3)], UNDER)
        for sg in (1, -1):
            b.side = sg
            for c in (s.fa, s.ra):   # the wells the wheels stand in
                n = 8 if low else 18; e = -.35; a = [e + (pi - 2 * e) * i / n for i in range(n + 1)]; q = [(c + r * math.cos(t), s.ay + r * math.sin(t)) for t in a]; xo = [min(s.W0 - .012, float(s.S(sg)(A([z]), A([min(H0, float(s.t_of(z, max(yy, s.ys))))]))[0][0]) - .008) for z, yy in q]; P = [(x, yy, z) for (z, yy), x in zip(q, xo)] + [(xi, yy, z) for z, yy in q]; N = [(0, -math.sin(t), -math.cos(t)) for t in a] * 2; k = n + 1; b.raw(P, N, [t for i in range(n) for t in ((i, i + 1, k + i), (i + 1, k + i + 1, k + i))], UNDER)
                b.raw([(xi, s.ay, c)] + [(xi, yy, z) for z, yy in q], [(1, 0, 0)] * (k + 1), [(0, i + 1, i + 2) for i in range(n)], UNDER); b.raw([(xi, s.ys - .0, c - r), (xi, s.ys, c + r), (xi, s.ay, c + r), (xi, s.ay, c - r)], [(1, 0, 0)] * 4, [(0, 1, 2), (0, 2, 3)], UNDER)
        b.side = 1
        for c in (s.fa, s.ra): b.tube([(-.7, s.wy, c), (.7, s.wy, c)], .035 if c == s.fa else .042, IRON, 10)
        if not low: b.lathe([(-.12, 0), (-.12, .06), (-.07, .11), (.07, .11), (.12, .06), (.12, 0)], 16, IRON, o=(0, s.wy, s.ra)); b.tube([(-.25, y - .02, s.fa + .4), (-.25, y - .03, 0), (-.3, y - .025, .6)], .025, IRON, 8); b.lathe([(-.28, 0), (-.28, .07), (.28, .07), (.28, 0)], 14, IRON, o=(-.3, y - .05, .75), ax=(0, 0, 1))
    def inside(s):
        b = s.b; low = s.low; y = s.ys + .055; z0, z1 = s.a0 - .18, {'car_sedan': 1.0, 'car_wagon': s.zr - .06, 'car_pickup': s.c0 - .03}[s.kind]; w = s.W0 - .1; car = s.cloth.but(c=[c * .55 for c in s.cloth.c], rough=.95, dirt=.8); tr = s.trim; cl = s.cloth; pl = s.plast
        q = lambda P, n, m, **k: b.raw(P, [n] * 4, [(0, 1, 2), (0, 2, 3)], m, **k)
        # the floor, and the walls that shut it off before and behind
        zf = s.ra - s.ar - .02; q([(-w, y, z0), (w, y, z0), (w, y, min(z1, zf)), (-w, y, min(z1, zf))], (0, 1, 0), car)
        q([(-w, y, z0), (w, y, z0), (w - .04, .84, z0), (-w + .04, .84, z0)], (0, 0, 1), BLACK); b.box((0, y + .05, (z0 + min(z1, zf)) / 2), (.24, .16, min(z1, zf) - z0), .07, car, seg=2)
        for sg in (1, -1):   # sill, the post between the doors, kick panel
            b.side = sg; x = s.W0 - .10; b.box((x, s.ys + .05, (s.df + min(z1, zf)) / 2), (.09, .11, min(z1, zf) - s.df + .02), .015, s.paint.but(rust=.7)); L = [(float(s.Xg(s.dm, yy)) - .05 if yy > .9 else s.W0 - .125, yy, s.dm) for yy in np.linspace(s.ys + .05, s.yd, 3 if low else 8)]; b.sweep(L, [(-.045, -.016), (.045, -.016), (.045, .016), (-.045, .016)], pl, up=(1, 0, 0)); b.box((s.W0 - .13, (s.ys + .9) / 2, s.df - .03), (.03, .82 - s.ys, .09), .01, s.paint.but(rust=.5))
            if not low: b.tube([(float(s.Xg(s.dm, s.yd - .12)) - .075, s.yd - .12, s.dm + .01), (s.W0 - .2, .8, s.dm + .02), (s.W0 - .22, .45, s.dm + .06)], .006, BLACK, 4)
        b.side = 1
        # the board: a padded shelf, a hood over the dials, a drawer
        yb = float(s.yb(s.a0)); zd = s.a0 + .02; xx = np.linspace(-.72, .72, 3 if low else 15); sec = [(-.20, -.0), (-.02, .0), (.05, -.018), (.075, -.05), (.06, -.10), (.02, -.17), (-.02, -.25), (-.20, -.25)]; b.sweep([(x, yb + .0 , zd + .16 - .05 * (1 - x * x / .52) * 0) for x in xx], [(-u, v) for u, v in sec] if np.cross([0, 1, 0], [1, 0, 0])[2] > 0 else sec, pl, ang=45, dirt=.7)
        dx = -.37; b.box((dx, yb + .012, zd + .17), (.44, .06, .15), .025, pl, seg=2)
        if not low:
            b.box((dx, yb - .045, zd + .238), (.38, .085, .01), .004, Mt(0x1a1b1b, 0, .5, .3)); fz = zd + .245
            for x, r in ((dx - .10, .036), (dx + .03, .036), (dx + .13, .02)): b.lathe([(0, 0), (0, r), (.005, r), (.004, r - .004), (.001, r - .005), (.001, 0)], 22, Mt(0xb0b0a6, 0, .4, .4), o=(x, yb - .045, fz), ax=(0, 0, 1)); b.lathe([(.0015, 0), (.0015, r - .006), (.0014, r - .006)], 16, Mt(0x111213, 0, .3, .4), o=(x, yb - .045, fz), ax=(0, 0, 1), vol=False); b.box((x + r * .3, yb - .045 + r * .25, fz + .004), (r * .9, .002, .001), .0004, Mt(0xb4502a, 0, 0, .5), rot=Rz(.7), seg=1)
            b.box((.02, yb - .10, zd + .235), (.20, .055, .02), .004, Mt(0x24272a, 0, .5, .35)); [b.lathe([(0, 0), (0, .011), (.016, .010), (.016, 0)], 10, CHROME, o=(x, yb - .10, zd + .245), ax=(0, 0, 1)) for x in (-.065, .105)]; b.box((.02, yb - .10, zd + .246), (.09, .024, .003), .001, Mt(0x9a9f8f, 0, .4, .3)); b.box((.42, yb - .125, zd + .205), (.36, .10, .03), .012, pl); b.box((.42, yb - .10, zd + .222), (.05, .014, .01), .003, CHROME); [b.box((x, yb - .032, zd + .24), (.11, .035, .008), .003, DARK) for x in (.30, .54)]
            # the wheel on its column
        wy = yb - .015; wo = A([dx, wy, zd + .40]); T = Rx(-.42); n = 14 if low else 36; ring = [wo + T @ A([.195 * math.cos(a), .195 * math.sin(a), 0]) for a in np.linspace(0, 2 * pi, n + 1)[:-1]]; b.sweep(ring, [(.013 * math.cos(a), .013 * math.sin(a)) for a in np.linspace(0, 2 * pi, 5 if low else 9)[:-1]], BLACK.but(dirt=.6), up=T @ A([0, 0, 1.]), closed=True, ang=70)
        for a in (.12, pi - .12, -pi / 2): c, d = math.cos(a), math.sin(a); b.sweep([wo + T @ A([.045 * c, .045 * d, -.028]), wo + T @ A([.12 * c, .12 * d, -.022]), wo + T @ A([.188 * c, .188 * d, 0])], [(-.018, -.004), (.018, -.004), (.018, .004), (-.018, .004)], BLACK, up=T @ A([0, 0, 1.]))
        b.box(wo + T @ A([0, 0, -.02]), (.15, .085, .035), .014, pl, rot=T, seg=2); b.tube([wo + T @ A([0, 0, -.02]), wo + T @ A([0, 0, -.22])], .032, BLACK, 10)
        if not low: b.tube([wo + T @ A([0, 0, -.08]), wo + T @ A([-.16, .01, -.075])], .005, BLACK, 6); b.tube([wo + T @ A([0, 0, -.10]), wo + T @ A([.13, .06, -.05])], .006, CHROME, 6); [b.box((x, y + .14, z0 + .14), (.06, .07 if x < -.3 else .06, .014), .005, RUB, rot=Rx(-.5)) for x in (-.50, -.37, -.24)]; b.box((0, s.yd + .0, s.a1 + .03), (.20, .052, .018), .008, BLACK); b.box((0, s.yd - .0, s.a1 + .041), (.185, .04, .002), .001, Mt(0x9fb0b4, 0, .5, .08, .4)); b.tube([(0, s.yd + .02, s.a1 + .02), (0, s.yd + .045, s.a1 + .01)], .006, CHROME, 6); [b.box((x, s.yd + .022, s.a1 + .045), (.36, .012, .13), .006, cl, rot=Rx(.12)) for x in (-.33, .33)]
        # seats: rolls of stuffing side by side, a back that leans, one torn
        def seat(x, z, wd, back=.56, head=False, rake=.24):
            yy = y + (.14 if not s.pk else .13); b.box((x, yy - .04, z + .02), (wd * .9, .16, .42), .02, BLACK)
            nr = max(3, int(wd / (.085 if wd < .8 else .125))); 
            if low: b.box((x, yy + .09, z), (wd, .13, .52), .045, cl); b.box((x, yy + .16 + back / 2, z + .27 + .06), (wd, back, .13), .045, cl, rot=Rx(rake)); return
            for i in range(nr): xx = x - wd * .39 + (i + .5) / nr * wd * .78; p = wd * .78 / nr; b.box((xx, yy + .095, z - .005), (p * 1.06, .115, .46), .03, cl, skip=((1, -1), (2, 1), (0, 1), (0, -1))); T = Rx(rake); b.box(A([xx, yy + .14, z + .27]) + T @ A([0, back * .47, 0]), (p * 1.06, back * .84, .09), .03, cl, rot=T, skip=((1, -1), (2, 1), (0, 1), (0, -1)))
            T = Rx(rake); 
            for e in (-1, 1): b.box((x + e * wd * .45, yy + .10, z), (wd * .13, .135, .50), .045, tr); b.box(A([x + e * wd * .45, yy + .14, z + .27]) + T @ A([0, back * .48, -.008]), (wd * .13, back * .96, .125), .045, tr, rot=T)
            b.box((x, yy + .088, z - .24), (wd * .98, .125, .07), .032, tr); b.box(A([x, yy + .14, z + .27]) + T @ A([0, back * .94, 0]), (wd * .98, .075, .115), .034, tr, rot=T); b.box(A([x, yy + .14, z + .27]) + T @ A([0, back * .48, .05]), (wd * .97, back * .96, .035), .015, tr, rot=T)
            if head: b.box(A([x, yy + .14, z + .27]) + T @ A([0, back + .10, 0]), (.25, .14, .085), .035, tr, rot=T); [b.tube([A([x + e, yy + .14, z + .27]) + T @ A([0, back - .03, 0]), A([x + e, yy + .14, z + .27]) + T @ A([0, back + .06, 0])], .005, CHROME, 6) for e in (-.06, .06)]
        zs = -.13 if not s.pk else -.17
        if s.pk: seat(0, zs, 1.28, .58, rake=.17)
        else: seat(-.36, zs, .54, head=True); seat(.36, zs, .54, head=not s.wg, rake=.24 if s.sd else .55); seat(0, .62 if s.sd else .60, 1.28, .50, rake=.30)
        if not low: k = (.10 if s.pk else .04); b.box((.0, y + .16, zs - .16), (.12, .06, .2), .02, pl); b.tube([(0, y + .17, zs - .22), (.01, y + .28, zs - .21), (.015, y + .36, zs - .17)], .007, CHROME, 6); b.lathe([(-.022, 0), (-.018, .015), (0, .021), (.016, .016), (.021, 0)], 12, BLACK, o=(.016, y + .375, zs - .165), ax=(0, 1, 0))
        if s.sd: ps = lambda x, z: np.stack([x, 0 * x + .86, z], 1); b.patch(ps, rect(-.70, .96, .70, s.c0 + .06), tr.but(c=0x3b3129, dirt=.8), ref=(0, 1, 0), h=.15, lip=0, soft=False); q([(-.76, y, .98), (.76, y, .98), (.74, .87, 1.02), (-.74, .87, 1.02)], (0, 0, -1), BLACK)
        if s.wg:   # the long floor behind, a spare thing or two left on it
            yf = .56; q([(-.72, yf, .98), (.72, yf, .98), (.72, yf, z1), (-.72, yf, z1)], (0, 1, 0), car); q([(-.76, y, .98), (.76, y, .98), (.76, yf, .98), (-.76, yf, .98)], (0, 0, -1), BLACK); [q([(e * .72, yf, .98), (e * .72, yf, z1), (e * .76, .92, z1), (e * .76, .92, .98)], (-e, 0, 0), tr) for e in (-1, 1)]
            if not low: b.box((-.32, yf + .11, 1.62), (.42, .22, .30), .012, Mt(0x6e5a3c, 0, .5, .95), rot=Ry(.3)); b.tube([(.2, yf + .02, 1.3), (.35, yf + .02, 1.7), (.3, yf + .03, 2.0)], .012, RUB, 6)
        if s.pk: q([(-.78, y, z1 + .02), (.78, y, z1 + .02), (.76, .97, z1 + .035), (-.76, .97, z1 + .035)], (0, 0, -1), tr); b.box((0, (s.ys + 1.0) / 2, s.c0 + .0), (1.50, .94 - s.ys, .02), .004, s.paint); 
    def trims(s):
        b = s.b; low = s.low
        for sg in (1, -1):   # the strip along the side, with a length of it missing
            b.side = sg; T = H0 * (.45 if not s.wg else .30); segs = [(s.zf + .10, s.fa - s.ar - .02), (s.fa + s.ar + .02, s.df - .008)] + [(L[0][0] + .006, None) for n, L in s.doors] + ([(s.ra + s.ar + .03, s.zr - .10)] if True else [])
            for i, (z0, z1) in enumerate(segs):
                dn = None
                if z1 is None: n, L = s.doors[i - 2]; dn = n; z1 = min(clipv(clipv(L, T - .02, 1), T + .02, -1)[:, 0].max(), *[max(a[0], c[0]) for a, c in zip(L, L[1:] + L[:1]) if (a[1] - T) * (c[1] - T) <= 0 and max(a[0], c[0]) > L[0][0] + .2]) - .012; z1 = min(z1, s.ra - s.ar - .075) if not s.pk else z1
                if (s.kind, sg, dn) in (('car_sedan', 1, 'f'), ('car_pickup', 1, 'f')): continue
                if dn and s.ajar[0] and s.ajar[1] == sg and s.ajar[2] == dn: zz0 = [L for n, L in s.doors if n == dn][0][0][0]; b.X = (Rz(-.012) @ Ry(-s.ajar[0]), A([float(s.W(zz0)) - .05, .5, zz0 + .01]))
                for TT in ([T] if not s.wg else [T, H0 * .70]):
                    zz = np.linspace(z0, z1, 3 if low else max(3, int((z1 - z0) / .25))); p = s.S(sg)(zz, np.full(len(zz), TT)); 
                    if s.wg: b.sweep(p, [(-.002, -.010), (.006, -.008), (.009, 0), (.006, .008), (-.002, .010)], Mt(0xa08a5c, 0, .4, .5), ang=50) if sg * 1 else None
                    else: b.sweep(p, [(-.002, -.017), (.007, -.015), (.011, -.006), (.011, .006), (.007, .015), (-.002, .017)], RUB, ang=50); not low and b.sweep(p + A([.0095, 0, 0]), [(-.002, -.004), (.003, -.003), (.003, .003), (-.002, .004)], CHROME)
                b.X = None
            if s.wg:   # the wood on the wings and quarter
                s.wood(s.quart, sg); s.wood(s.wing, sg)
                if not low: pass
        b.side = 1
        if not low:   # the aerial, bent; the roof rack; washers on the bonnet; side lamps on the wings
            z = s.fa + .12; x = .71; p0 = A([x, float(s.deck(A([x]), A([z]))[0]), z]); b.lathe([(0, 0), (0, .016), (.012, .012), (.02, .006), (.02, 0)], 12, CHROME, o=p0, ax=(.1, 1, 0)); k = np.linspace(0, 1, 9); b.tube([p0 + A([.02 * t + (.12 * max(0, t - .6) ** 1.5 if s.sd else 0), .72 * t - (.3 * max(0, t - .7) ** 1.4 if s.sd else 0), .13 * t + (.5 * max(0, t - .6) ** 1.3 if s.sd else 0)]) for t in k], .0022, CHROME, 5)
            for x in (-.22, .22): zq = -1.12; b.box((x, float(s.deck(A([x]), A([zq]))[0]) + .003, zq), (.022, .010, .018), .004, BLACK)
            for sg in (1, -1):
                b.side = sg
                for zz, m in ((s.zf + .17, AMBER), (s.zr - .17, RED)): f = lambda u, v, zz=zz: s.S(sg)(u + zz, v + H0 * .635) + A([1, 0, 0]) * (.004 + 0 * u)[:, None]; b.patch(f, rect(-.045, -.016, .045, .016, .005, 2), m.but(a=.93), h=.05, lip=.005, fil=.001, ref=(1, 0, 0), soft=False); q = s.S(sg)(A([zz]), A([H0 * .635]))[0]; b.box(q + A([.0, 0, 0]), (.006, .042, .10), .003, CHROME)
            b.side = 1
        if s.wg:
            rf = s.roof()
            for sg in (1, -1):
                vv = np.linspace(.20, .93, 3 if low else 12); p = rf(np.full(len(vv), sg * .56), vv) + A([0, .055, 0]); b.sweep(p, [(-.011, -.008), (.011, -.008), (.011, .008), (-.011, .008)], CHROME.but(rough=.35)); 
                for i in (0, len(vv) // 2, -1): b.box(p[i] - A([0, .03, 0]), (.03, .055, .07), .01, BLACK)
            for v in (.36, .68): u = np.linspace(-.56, .56, 3 if low else 7); p = rf(u, np.full(len(u), v)); p[:, 1] = p[0, 1] + .058 + .012 * (1 - (u / .56) ** 2); b.sweep(p, [(-.018, -.005), (.018, -.005), (.018, .005), (-.018, .005)], CHROME.but(rough=.35))
            for u in ([] if low else [-.3, -.15, 0, .15, .3]): vv = np.linspace(.24, .9, 8); b.sweep(rf(np.full(8, u), vv) + A([0, .004, 0]), [(-.012, -.004), (.012, -.004), (.010, .003), (-.010, .003)], CHROME.but(rough=.4))
    def bed(s):
        b = s.b; low = s.low; y0 = .62; z0, z1 = .46, s.zr - .05; pt = s.paint.but(c=[c * .8 for c in s.paint.c]); yr = float(s.yb(1.3)); xi = s.W0 - .045 - RHO - .05; ru = lambda p: np.clip(.45 + .5 * ss(y0 + .12, y0, p[:, 1]), 0, 1)
        for sg in (1, -1):
            b.side = sg; f = lambda z, y: np.stack([np.full(len(z), xi) - .012 * ss(yr - .06, yr - .09, y), y, z], 1); b.patch(f, rect(z0, y0, z1, yr - .003), pt, ref=(-1, 0, 0), h=.12, lip=.0, rust=ru, vs=[yr - .09, yr - .06], soft=False); p = [(xi - .006, yr - .002, z) for z in np.linspace(z0, z1, 4)]; b.sweep(p, [(-.014, -.02), (.008, -.02), (.012, -.004), (.008, .006), (-.012, .006)], pt, rust=.6)
            n = 6 if low else 14; r = .41; q = [(s.ra + r * 1.05 * math.cos(t), .40 + r * math.sin(t)) for t in np.linspace(.62, pi - .62, n + 1)]; x1 = .46; k = n + 1; b.raw([(xi, yy, z) for z, yy in q] + [(x1, yy, z) for z, yy in q], [(0, yy - .4, z - s.ra) for z, yy in q] * 2, [t for i in range(n) for t in ((i, i + 1, k + i), (i + 1, k + i + 1, k + i))], pt, rust=.75, dirt=.8); b.raw([(x1, .5, s.ra)] + [(x1, yy, z) for z, yy in q], [(-1, 0, 0)] * (k + 1), [(0, i + 1, i + 2) for i in range(n)], pt, rust=.7)
        b.side = 1; xs = []; x = -xi
        rib = lambda x, z: np.stack([x, y0 + .010 * (np.abs(((x + 10) / .11) % 1 - .5) > .22), z], 1)
        L = []; X = [-xi]; k = -xi
        while k < xi - .02:   # the ribbed floor, drawn as a section across
            for d, h in ((0, 0), (.012, .012), (.055, .012), (.067, 0)): L.append((min(k + d, xi), y0 + h))
            k += .115
        L.append((xi, y0)); 
        if low: L = [(-xi, y0), (xi, y0)]
        P = [(x, y, z0) for x, y in L] + [(x, y, z1) for x, y in L]; n = len(L); b.mesh(P, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], pt, vol=False, rust=.8, dirt=.95, ang=20); 
        g = b.g['body']; N = g[1][-1]; T = g[4][-1]; bad = N[:, 1] < -.05
        if bad.any(): g[1][-1] = -N; g[4][-1] = T[:, [0, 2, 1]]
        b.patch(lambda x, y: np.stack([x, y, np.full(len(x), z0)], 1), rect(-xi, y0, xi, yr - .01), pt, ref=(0, 0, 1), h=.2, lip=0, rust=ru, soft=False); b.box((0, yr - .012, z0 - .008), (2 * xi + .06, .03, .03), .006, pt, rust=.6); b.box((0, (yr + s.ys) / 2, z0 - .012), (1.56, yr - s.ys - .06, .006), .002, pt)
        s.wheel((-.18, y0 + .115, .98), 1, 0, .3, spare=True)
        if not low: b.box((.42, y0 + .10, .70), (.30, .17, .26), .008, Mt(0x4a5560, .8, .6, .6), rot=Ry(.12)); b.box((.42, y0 + .195, .70), (.31, .03, .27), .008, Mt(0x4a5560, .9, .8, .6), rot=Ry(.12)); b.box((.05, y0 + .03, 1.62), (.14, .035, .9), .004, Mt(0x5d5346, 0, .7, .95), rot=Ry(.35))
    def litter(s):   # leaves and what they rot into, where they would lodge
        b, R = s.b, s.R; col = [0x5a3f22, 0x6b4a26, 0x3f2f1e, 0x7a5a2c, 0x4c4426, 0x33281b]
        def leaf(p, n, k=1.):
            n = unit(A(n, float) + A([R.uniform(-.35, .35), 0, R.uniform(-.35, .35)])); a = R.uniform(0, 6.28); u = unit(np.cross(n, [math.cos(a), .1, math.sin(a)])); v = np.cross(n, u); l = R.uniform(.022, .045) * k; w = l * R.uniform(.5, .8); c = R.uniform(-.2, .5) * l; P = [p + u * x * l + v * y * w + n * (.003 + c * abs(y) + .25 * l * x * x) for x, y in ((-1, 0), (-.45, .6), (.25, .55), (1, 0), (.25, -.55), (-.45, -.6), (0, 0))]; m = Mt(R.choice(col), 0, .2, .85); b.raw(P, [n] * 7, [(6, i, (i + 1) % 6) for i in range(6)], m)
        def on(f, u, v, k=1.): p = f(A([u]), A([v]))[0]; leaf(p, (0, 1, 0), k)
        zc = lambda x: s.a0 - .075 - s.bow0 * (1 - x ** 2 / .47)
        for i in range(74): x = R.uniform(-.62, .62) * (1 if R.random() < .5 else 1); x = math.copysign(abs(x) ** .7 * .9, x) if R.random() < .5 else x; z = zc(x) + R.uniform(.0, .085); leaf(A([x, float(s.deck(A([x]), A([z]))[0]) - .022 + R.uniform(0, .014), z]), (0, 1, -.2))
        for i in range(16): on(s.roof(), R.uniform(-.6, .6), R.uniform(.05, .95), .9)
        for i in range(14): on(s.D(), R.uniform(-.6, .6), R.uniform(s.zf + .15, -1.1), .9)
        if s.sd:
            for i in range(34): x = R.uniform(-.63, .63); z = s.c0 + R.uniform(.0, .05) + .04 * (1 - x * x / .43); leaf(A([x, float(s.deck(A([x]), A([z]))[0]) - .010, z]), (0, 1, .1))
            for i in range(8): on(s.D(), R.uniform(-.6, .6), R.uniform(1.6, 2.15), .9)
            for i in range(14): leaf(A([R.uniform(.2, .6), s.ys + .30 + R.uniform(0, .02) , .6 + R.uniform(-.2, .2)]), (0, 1, 0))
        if s.pk:
            for i in range(150): x = R.choice([-1, 1]) * R.uniform(.2, .72) if i % 2 else R.uniform(-.7, .7); z = R.choice([.5 + abs(R.gauss(0, .12)), s.zr - .08 - abs(R.gauss(0, .15)), R.uniform(.5, 2.1)]); leaf(A([x, .637 + R.uniform(0, .012) + (.3 if abs(x) > .46 and abs(z - s.ra) < .22 else 0) * 0, z]), (0, 1, 0), 1.2) if not (abs(x) > .45 and abs(z - s.ra) < .3) else None
        for i in range(10): leaf(A([R.uniform(-.7, .7), s.ys + .062, R.uniform(-.7, 0)]), (0, 1, 0))

    def shade(s):   # the dark under a car: a sheet over the ground, as dark as the sky is hidden from there (write)
        n, m = (15, 27) if not s.low else (8, 14); X = np.linspace(-1.3, 1.3, n); Z = np.linspace(-2.8, 2.8, m); P = [(x, .012, z) for z in Z for x in X]; s.b.raw(P, [(0, 1, 0)] * len(P), [q for j in range(m - 1) for i in range(n - 1) for a in [j * n + i] for q in ((a, a + 1, a + n), (a + 1, a + n + 1, a + n))], Mt(0, 0, 0, 1, 1, .5))

# ---------- how much light reaches each corner, by looking out from it
def light(g, n=40):
    V, F, o = [], [], 0
    for k in g:
        if k != 'glass' and g[k][0]: V += [Vector(p) for p in np.concatenate(g[k][0])]; F += [tuple(int(i) + o for i in t) for t in np.concatenate(g[k][4])]; o = len(V)
    o = len(V); V += [Vector((x, -.002, z)) for x, z in ((-6, -6), (6, -6), (6, 6), (-6, 6))]; F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]; tree = BVHTree.FromPolygons(V, F); rg = random.Random(5); D = []
    for i in range(n): u = (i + .5) / n; r = math.sqrt(u); a = i * 2.39996; D.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    out = {}
    for k in g:
        if not g[k][0]: continue
        P = np.concatenate(g[k][0]); N = np.concatenate(g[k][1]); ao = np.zeros(len(P))
        for i in range(len(P)):
            n0 = Vector(N[i]); p = Vector(P[i]) + n0 * .004; u = n0.orthogonal().normalized(); v = n0.cross(u); c = 0.; w = 0.; a = rg.random() * 6.28; ca, sa = math.cos(a), math.sin(a)
            for x, y, z in D:
                d = u * (x * ca - y * sa) + v * (x * sa + y * ca) + n0 * z; h = tree.ray_cast(p, d, 2.5); w += 1
                if h[0] is None: c += 1
                else: c += .55 * min(1, h[3] / 2.5) ** 1.0 * .9
            ao[i] = c / w
        out[k] = ao
    return out
def write(name, lods):
    head = {'name': name, 'lods': []}; blob = b''
    for low, g in lods:
        ao = light(g, 14 if low else 36); L = {'low': low, 'prims': []}
        for k in g:
            P, N, C, K, T = [np.concatenate(g[k][i]) for i in range(5)]
            if k != 'glass': C[:, 3] = ao[k]
            else: K[:, 0] = ao[k]; sh = K[:, 3] > .9; e = np.minimum(1.3 - np.abs(P[:, 0]), 2.8 - np.abs(P[:, 2])); C[sh, 3] = (np.clip((1 - ao[k]) * 1.05, 0, .92) * ss(0, .22, e))[sh]
            rec = {'name': k, 'n': len(P), 't': len(T)}
            for key, a in (('P', P.astype('<f4')), ('N', N.astype('<f4')), ('C', np.clip(C * 255 + .5, 0, 255).astype('u1')), ('K', np.clip(K * 255 + .5, 0, 255).astype('u1')), ('T', T.astype('<u4'))): rec[key] = [len(blob), a.nbytes]; blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
            L['prims'].append(rec); print(name, 'plain' if low else 'whole', k, len(P), 'corners', len(T), 'triangles', flush=True)
        head['lods'].append(L)
    open(os.path.join(OUT, name + '.bin'), 'wb').write(blob); json.dump(head, open(os.path.join(OUT, name + '.json'), 'w'))
def picture(name, g):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    for k in ('body', 'glass'):
        P, N, C, K, T = [np.concatenate(g[k][i]) for i in range(5)]; P = P[:, [0, 2, 1]] * [1, -1, 1]; N = N[:, [0, 2, 1]] * [1, -1, 1]; me = bpy.data.meshes.new(k); me.from_pydata(P.tolist(), [], T.tolist()); me.normals_split_custom_set_from_vertices(N.tolist()); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); C = C.copy(); C[:, 3] = 1 if k == 'body' else C[:, 3]; ca.data.foreach_set('color', C.ravel()); ob = bpy.data.objects.new(k, me); sc.collection.objects.link(ob)
        mt = bpy.data.materials.new(k); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .35 if k == 'body' else .1; mt.use_backface_culling = True
        ge = nt.nodes.new('ShaderNodeNewGeometry'); mx = nt.nodes.new('ShaderNodeMixShader'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); ou = nt.nodes['Material Output']; nt.links.new(ge.outputs['Backfacing'], mx.inputs[0]); nt.links.new(bs.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ou.inputs[0])
        if k == 'glass': nt.links.new(vc.outputs[1], bs.inputs['Alpha'])
        me.materials.append(mt)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; sc.render.resolution_x = 1100; sc.render.resolution_y = 640; w = bpy.data.worlds.new('w'); w.use_nodes = True; sc.world = w; nt = w.node_tree; bg = nt.nodes['Background']; gr = nt.nodes.new('ShaderNodeTexGradient'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, pi / 2, 0); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], gr.inputs[0]); nt.links.new(gr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.6
    me = bpy.data.meshes.new('fl'); me.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); fl = bpy.data.objects.new('fl', me); sc.collection.objects.link(fl); su = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); su.data.energy = 2.; su.rotation_euler = (.8, .3, .6); sc.collection.objects.link(su); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 38
    for i, (e, t) in enumerate((((-3.6, -4.6, 1.5), (-.1, -.3, .6)), ((3.6, 4.4, 1.9), (0, .2, .6)), ((-5.6, 0, 1.0), (0, 0, .7)), ((-1.7, 3.2, 1.0), (-.6, 1.9, .55)), ((-2.0, .9, 1.45), (0, .0, .85)), ((1.8, -3.2, 1.3), (.3, -1.8, .6)))):
        e = (e[0], e[1] * -1 if False else e[1], e[2]); cam.location = e; d = Vector(t) - Vector(e); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(OUT, f'{name}-{i}.png'); bpy.ops.render.render(write_still=True)
os.makedirs(OUT, exist_ok=True)
for k in WHAT:
    whole = Car(k, False).b.g; plain = Car(k, True).b.g
    if '--dry' in sys.argv: print(k, [sum(len(t) for t in g[q][4]) for g in (whole, plain) for q in ('body', 'glass')])
    if PIC: picture(k, whole)
    if '--dry' not in sys.argv: write(k, [(False, whole), (True, plain)])
