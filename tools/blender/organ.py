# The organ in the church (src/world/organ.js): an oak case with a raised middle, a console of two manuals under it with its stops, music ledge, bench and pedals, and nineteen pipes standing on it, thirteen
# in an arch and three taller at each side. Every pipe is a shape of its own, because each is struck, scraped and blown by itself.
#   python tools/blender/organ.py <out folder> [preview]        then  node tools/organ-pack.mjs <out folder>
# x across, y up, f out from the wall into the church; metres; the church's floor at 0, its end wall at f = 0
import sys, os, math, random, numpy as np, bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
LOW = '--low' in sys.argv; sys.argv = [a for a in sys.argv if a != '--low']; OUT = sys.argv[1]; SEE = len(sys.argv) > 2; rnd = random.Random(7); u = rnd.uniform; os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
TILE = .92; GEO = {}          # (object, material) -> dict of lists: P (x, y, f), N, UV, C, F
def give(ob, mat, P, N, UV, C, F):
    q = GEO.setdefault((ob, mat), dict(P=[], N=[], UV=[], C=[], F=[], n=0)); q['F'] += [tuple(i + q['n'] for i in f) for f in F]; q['P'] += P; q['N'] += N; q['UV'] += UV; q['C'] += C; q['n'] += len(P)
# a bmesh in (x, y, f) made part of the whole: cut fine enough for shade to lie on it, its hard edges parted, the great faces deciding how the light falls near a rounded edge; grain: which way the wood runs
def finish(bm, ob, mat, grain=0, tone=None, cut=.13, hard=50, warp=0):
    tone = tone if tone is not None else u(.84, 1.12); bm.verts.ensure_lookup_table()
    if LOW and cut: cut = max(cut, .55)
    if cut:
        lo = [min(v.co[k] for v in bm.verts) for k in range(3)]; hi = [max(v.co[k] for v in bm.verts) for k in range(3)]
        for k in range(3):
            n = int((hi[k] - lo[k]) / cut); no = [0, 0, 0]; no[k] = 1
            for i in range(1, n): co = [0, 0, 0]; co[k] = lo[k] + (hi[k] - lo[k]) * i / n; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ed = [e for e in bm.edges if len(e.link_faces) != 2 or e.calc_face_angle(0) > math.radians(hard)]; bmesh.ops.split_edges(bm, edges=ed)
    ou, ov = u(0, 1), u(0, 1); P, N, UV, C, F = [], [], [], [], []; seen = {}
    for f in bm.faces: f.normal_update()
    for v in bm.verts: n = Vector((0, 0, 0)); [n.__iadd__(f.normal * f.calc_area() ** 1.5) for f in v.link_faces]; v.normal = n.normalized() if n.length else Vector((0, 1, 0))
    for f in bm.faces:
        a = max(range(3), key=lambda k: abs(f.normal[k])); ax = [k for k in range(3) if k != a]; g = grain if grain in ax else ax[0]; o = ax[0] if ax[1] == g else ax[1]; ids = []
        for v in f.verts:
            k = (v.index, a)
            if k not in seen: seen[k] = len(P); P.append(tuple(v.co)); N.append(tuple(v.normal)); UV.append((v.co[o] / TILE + ou + a * .31, v.co[g] / TILE + ov)); C.append((tone,) * 3)
            ids.append(seen[k])
        F.append(tuple(ids))
    give(ob, mat, P, N, UV, C, F); bm.free()
def cube(x0, x1, y0, y1, f0, f1, r=.003, seg=2):
    if LOW: seg = 1; r = 0 if min(x1 - x0, y1 - y0, f1 - f0) < .02 else r
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (f0 + f1) / 2)) @ Matrix.Diagonal((x1 - x0, y1 - y0, f1 - f0, 1)))
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, (x1 - x0) * .3, (y1 - y0) * .3, (f1 - f0) * .3), segments=seg, affect='EDGES', profile=.5)
    return bm
def box(x0, x1, y0, y1, f0, f1, r=.003, mat='oak', grain=None, ob='case', M=None, **k):
    d = [x1 - x0, y1 - y0, f1 - f0]; bm = cube(x0, x1, y0, y1, f0, f1, r); M and bmesh.ops.transform(bm, matrix=M, verts=bm.verts); finish(bm, ob, mat, d.index(max(d)) if grain is None else grain, **k)
# a moulding along the front and both sides of a case, its corners mitred. prof: (out, y) from the wood at the foot round to the wood at the top
def mould(x0, x1, f0, f1, y, prof, ob='case', mat='oak', **k):
    bm = bmesh.new(); path = lambda o: [(x0 - o, f0), (x0 - o, f1 + o), (x1 + o, f1 + o), (x1 + o, f0)]; R = [[bm.verts.new((px, y + py, pf)) for px, pf in path(o)] for o, py in prof]
    for a, b in zip(R, R[1:] + R[:1]):
        for i in range(3): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    for i in (0, 3): bm.faces.new([r[i] for r in R])
    finish(bm, ob, mat, 0, **k)
OGEE = lambda o, h: [(0, 0), (o * .12, 0), (o * .12, h * .12), (o * .30, h * .18), (o * .52, h * .30), (o * .62, h * .45), (o * .66, h * .56), (o * .84, h * .60), (o * .84, h * .68), (o, h * .70), (o, h * .95), (o * .95, h), (0, h)]
FOOT = lambda o, h: [(0, 0), (o, 0), (o, h * .62), (o * .86, h * .72), (o * .5, h * .80), (o * .34, h * .92), (o * .2, h), (0, h)]
# a frame with raised panels in it, on the plane f (facing out) or, with M, anywhere. cols: how many panels side by side
def panels(x0, x1, y0, y1, f, cols=1, w=.075, t=.022, ob='case', M=None, rows=1):
    k = dict(ob=ob, M=M); box(x0, x0 + w, y0, y1, f - t, f, .0025, grain=1, **k); box(x1 - w, x1, y0, y1, f - t, f, .0025, grain=1, **k); box(x0 + w, x1 - w, y0, y0 + w, f - t, f, .0025, grain=0, **k); box(x0 + w, x1 - w, y1 - w, y1, f - t, f, .0025, grain=0, **k)
    W = (x1 - x0 - w * 2 - w * .8 * (cols - 1)) / cols; H = (y1 - y0 - w * 2 - w * .8 * (rows - 1)) / rows
    for c in range(cols - 1): a = x0 + w + (c + 1) * W + c * w * .8; box(a, a + w * .8, y0 + w, y1 - w, f - t, f - .0004, .0025, grain=1, **k)
    for r in range(rows - 1): b = y0 + w + (r + 1) * H + r * w * .8; box(x0 + w, x1 - w, b, b + w * .8, f - t, f - .0008, .0025, grain=0, **k)
    for c in range(cols):
        for r in range(rows):
            a, b = x0 + w + c * (W + w * .8), y0 + w + r * (H + w * .8); bm = bmesh.new(); L = []; e = min(.045, W * .22, H * .22)
            for i, z in ((0, -.004), (.004, -.0015), (.009, -.0045), (.0095, -.013), (e, -.0055), (e + .003, -.0025), (e + .006, -.002)): L.append([bm.verts.new(v) for v in ((a + i, b + i, f + z), (a + W - i, b + i, f + z), (a + W - i, b + H - i, f + z), (a + i, b + H - i, f + z))])
            for p, q in zip(L, L[1:]):
                for i in range(4): bm.faces.new((p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]))
            bm.faces.new(L[-1]); M and bmesh.ops.transform(bm, matrix=M, verts=bm.verts); finish(bm, ob, 'oak', 1 if H > W * .8 else 0, hard=30, cut=.09)
# turned work: rings (r, h) about an axis from a point
def turned(at, d, prof, mat, ob='case', n=20, tone=1., hard=40):
    d = Vector(d).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); n = max(6, n // 2) if LOW else n; at = Vector(at); bm = bmesh.new(); R = []
    for r, h in prof: R.append([bm.verts.new(at + d * h + (a * math.cos(t) + b * math.sin(t)) * max(r, 1e-5)) for t in [6.283185 * i / n for i in range(n)]])
    for p, q in zip(R, R[1:]):
        for i in range(n): bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); finish(bm, ob, mat, 1, tone=tone, cut=0, hard=hard)
turnM = lambda ang, at: Matrix.Translation(at) @ Matrix.Rotation(ang, 4, 'Y') @ Matrix.Translation(-Vector(at)); tilt = lambda ang, at: Matrix.Translation(at) @ Matrix.Rotation(ang, 4, 'X') @ Matrix.Translation(-Vector(at))

# ---------- the case
X, XC, YS, YC = 2.2, 1.27, 1.10, 1.56; FS, FC = .92, .84
mould(-X, X, .02, FS, 0, FOOT(.045, .15))
for s in (-1, 1):
    a, b = sorted((s * XC, s * X)); box(a, b, .10, YS, .04, FS - .024, .002, grain=1, tone=.7); panels(a, b, .15, YS, FS, 1, .09); S = turnM(s * math.pi / 2, (s * X, 0, FS)); panels(*sorted((s * X, s * X + s * .87)), .15, YS, FS + .002, 2, .08, M=S)
    mould(a - (.0 if s > 0 else 0), b, .02, FS, YS, OGEE(.055, .085)); box(a + .002, b - .002, YS + .06, YS + .092, .03, FS - .002, .003, grain=0)
box(-XC, XC, .10, YC, .04, FC - .024, .002, grain=0, tone=.7); panels(-XC, XC, 1.10, YC, FC, 5, .075); panels(-XC, -.80, .15, 1.10, FC, 1, .075); panels(.80, XC, .15, 1.10, FC, 1, .075); mould(-XC, XC, .02, FC, YC, OGEE(.06, .09)); box(-XC + .002, XC - .002, YC + .065, YC + .098, .03, FC - .002, .003, grain=0)
for s in (-1, 1): box(*sorted((s * XC, s * (XC - .03))), YS + .08, YC, .04, FC, .003, grain=1)
# the uprights, the rails behind the pipes that hold them, a crown on each post
YT0, YP = YS + .092, YC + .098; TOP = {}
for s in (-1, 1):
    for x, y0, h, f in ((s * (X - .035), YT0, 2.62, .36), (s * (XC + .055), YT0, 3.02, .36)):
        box(x - .036, x + .036, y0, h, f - .036, f + .036, .006, grain=1); mould(x - .036, x + .036, f - .036, f + .036, y0, FOOT(.014, .07)); box(x - .05, x + .05, h, h + .02, f - .05, f + .05, .005); box(x - .042, x + .042, h + .02, h + .034, f - .042, f + .042, .004)
        turned((x, h + .034, f), (0, 1, 0), [(0, 0), (.026, 0), (.030, .006), (.022, .014), (.014, .022), (.017, .032), (.034, .052), (.040, .074), (.034, .096), (.018, .114), (.010, .122), (.012, .130), (.006, .142), (0, .146)], 'oak', n=24)
    a, b = sorted((s * (XC + .06), s * (X - .04)))
    for y in (2.02, 2.50): box(a, b, y, y + .07, .335, .365, .004, grain=0)
for y in (2.18, 2.62): box(-XC - .03, XC + .03, y, y + .075, .255, .285, .004, grain=0)
for s in (-1, 1): box(*sorted((s * (XC + .02), s * (XC - .05))), YP, 2.74, .24, .30, .005, grain=1)

# ---------- the console: cheeks, key desk, two manuals, the stops, the ledge for the book
XK, KF = .80, 1.46
for s in (-1, 1):
    a, b = sorted((s * (XK - .05), s * XK)); box(a, b, .10, .70, FC - .03, KF - .16, .004, grain=1); box(a, b, 0, .10, FC - .03, KF - .06, .01, grain=2); box(a - .004, b + .004, .70, 1.03, FC - .03, KF - .05, .012, grain=2); box(a - .012, b + .012, 1.03, 1.055, FC - .03, KF - .03, .008, grain=2)
    turned((s * (XK - .025), .10, KF - .115), (0, 1, 0), [(.038, 0), (.040, .02), (.028, .035), (.022, .05), (.034, .08), (.039, .14), (.032, .24), (.022, .36), (.019, .42), (.028, .44), (.028, .455), (.020, .47), (.034, .50), (.036, .52), (.036, .60)], 'oak', n=28)
box(-XK + .05, XK - .05, .68, .735, FC - .03, KF - .05, .008, grain=0); box(-XK + .05, XK - .05, .63, .68, KF - .10, KF - .07, .004, grain=0); panels(-XK + .05, XK - .05, .15, .63, FC + .10, 3, .07); box(-XK + .05, XK - .05, .735, 1.36, FC - .02, FC + .045, .002, grain=0, tone=.6)
KX = .384; KW = KX * 2 / 33; BLACK = {0, 1, 3, 4, 5}
def manual(y, f0, f1, tag):
    box(-KX - .03, -KX - .002, y - .03, y + .022, f0 - .01, f1 + .004, .004, 'ebony', tone=1); box(KX + .002, KX + .03, y - .03, y + .022, f0 - .01, f1 + .004, .004, 'ebony', tone=1); box(-KX - .03, KX + .03, y - .045, y - .017, f0 - .01, f1 + .012, .004, grain=0)
    for i in range(33):
        x = -KX + i * KW; low = -.0045 if (tag, i) in (('a', 9), ('a', 17), ('b', 24)) else u(-.0006, .0005); t = u(.80, 1.02); box(x + .0005, x + KW - .0005, y - .016 + low, y + low, f0, f1 + u(-.0006, .0006), .0012, 'ivory' if (tag, i) != ('a', 22) else 'oak', ob='keys', tone=t, cut=0)
        if i < 32 and i % 7 in BLACK: box(x + KW - .0062, x + KW + .0062, y - .006, y + .0105 + u(-.0005, .0005), f0, f1 - .052, .0022, 'ebony', ob='keys', tone=1, cut=0)
manual(.800, 1.225, 1.372, 'a'); manual(.872, 1.075, 1.222, 'b'); box(-KX - .03, KX + .03, .735, .772, 1.20, 1.40, .003, grain=0); box(-KX - .03, KX + .03, .735, .842, 1.05, 1.21, .003, grain=0); box(-KX - .05, KX + .05, .86, .955, 1.035, 1.068, .004, grain=0)
turned((-.052, .925, 1.068), (0, 0, 1), [(0, .0035), (.011, .0035), (.013, .0022), (.0135, 0)], 'ivory', n=28); box(.030, .078, .912, .938, 1.066, 1.0705, .0015, 'brass', tone=1, cut=0)
for s in (-1, 1): [turned((s * (KX + .040 - .002), .8 + .072 * i, 1.30 - .15 * i), (-s, 0, 0), [(0, .0), (.003, 0), (.003, .001), (0, .0014)], 'brass', n=10) for i in (0, 1)]
# the stops: six a side in the jambs, which are turned a little toward whoever sits there; ivory faces, some pulled
for s in (-1, 1):
    M = turnM(-s * .30, (s * .60, 0, 1.12)); box(s * .60 - .165, s * .60 + .165, .735, .955, 1.095, 1.125, .005, M=M, grain=0)
    for r in range(3):
        for c in range(4):
            x, y = s * .60 - .110 + c * .0733, .778 + r * .066; out = .032 if (r, c, s) in ((0, 1, 1), (2, 0, 1), (1, 2, -1), (0, 3, -1), (2, 1, -1)) else u(.004, .009)
            if (r, c, s) == (2, 3, 1): turned(M @ Vector((x, y, 1.121)), M.to_3x3() @ Vector((0, 0, 1)), [(.0105, .0045), (.0085, .0050), (.0083, -.012), (0, -.012)], 'ebony', n=20); continue
            d = M.to_3x3() @ Vector((0, 0, 1)); p = M @ Vector((x, y, 1.125)); turned(p, d, [(.0165, 0), (.0165, .002), (.0125, .0035), (.0075, .0042)], 'oak', n=24, tone=.75); turned(p + d * out, d, [(.0072, -.03), (.0072, .010), (.0105, .015), (.0165, .020), (.0185, .026), (.0180, .031), (.0165, .0325)], 'ebony', n=24); turned(p + d * out, d, [(.0165, .0322), (.0155, .0340), (.009, .0352), (0, .0355)], 'ivory', n=24, tone=u(.82, 1.))
# the lid that slopes back over the manuals, in two panels, the ledge at its foot with a lip, and a coping at the top
A = -.40; B = Vector((0, .985, 1.06)); M = tilt(A, B); panels(-XK + .055, XK - .055, .985, 1.385, 1.06, 2, .07, t=.028, M=M); box(-XK + .055, XK - .055, .955, .985, 1.03, 1.155, .006, grain=0); box(-XK + .055, XK - .055, .985, 1.004, 1.143, 1.155, .004, grain=0); box(-XK - .02, XK + .02, 1.352, 1.382, FC - .02, FC + .10, .009, grain=0)
for s in (-1, 1):   # the sides of the lid: a wedge each, down to the cheek
    bm = bmesh.new(); a, b = sorted((s * (XK - .055), s * (XK - .02))); q = [(.99, FC), (.99, 1.10), (1.055, 1.10), (1.30, .985), (1.352, .93), (1.352, FC)]; L = [[bm.verts.new((x, y, f)) for y, f in q] for x in (a, b)]; bm.faces.new(L[0]); bm.faces.new(L[1][::-1])
    for i in range(6): bm.faces.new((L[0][i], L[0][(i + 1) % 6], L[1][(i + 1) % 6], L[1][i]))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.004, segments=2, affect='EDGES', profile=.5); finish(bm, 'case', 'oak', 1)
# the pedals: a frame, twenty-seven long and short, hollowed where feet have been
PF0, PF1 = 1.02, 1.76; box(-.53, .53, 0, .035, PF1 - .05, PF1, .006, grain=0); box(-.53, .53, 0, .10, PF0 - .02, PF0 + .03, .006, grain=0)
for s in (-1, 1): box(*sorted((s * .53, s * .495)), 0, .085, PF0, PF1, .008, grain=2)
i = 0
for n in range(27):
    k = n % 12; sharp = k in (1, 3, 6, 8, 10); x = -.455 + .910 * n / 26; y = .062 + u(-.002, .002)
    if n == 19: y -= .02
    if sharp: box(x - .0115, x + .0115, y - .022, y + .004, PF0 + .02, PF0 + .40, .004, grain=2, tone=.6); box(x - .0115, x + .0115, y + .002, y + .036, PF0 + .26, PF0 + .395, .007, 'ebony', grain=2, tone=1)
    else: box(x - .0125, x + .0125, y - .022, y + .004, PF0 + .02, PF1 - .045, .005, grain=2, tone=u(.9, 1.25))
# the bench, over the pedals: it stands clear of them on two shaped ends
BF, BD = 1.93, .16
box(-.64, .64, .555, .592, BF - BD, BF + BD, .012, grain=0, tone=1.1); box(-.60, .60, .20, .255, BF - .012, BF + .012, .004, grain=0); box(-.60, .60, .505, .555, BF - .10, BF - .078, .004, grain=0); box(-.60, .60, .505, .555, BF + .078, BF + .10, .004, grain=0)
for s in (-1, 1):
    pr = [(-.150, 0), (-.150, .035), (-.105, .075), (-.082, .16), (-.078, .26), (-.092, .38), (-.128, .47), (-.132, .555)]; q = pr + [(-f, y) for f, y in reversed(pr)]; q += [(.085, 0), (.060, .035), (.0, .052), (-.060, .035), (-.085, 0)]; bm = bmesh.new(); a, b = sorted((s * .565, s * .600)); L = [[bm.verts.new((x, y, BF + f)) for f, y in q] for x in (a, b)]; bm.faces.new(L[0]); bm.faces.new(L[1][::-1])
    for j in range(len(q)): bm.faces.new((L[0][j], L[0][(j + 1) % len(q)], L[1][(j + 1) % len(q)], L[1][j]))
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); finish(bm, 'case', 'oak', 1, hard=35, cut=0); box(*sorted((s * .600, s * .625)), .215, .24, BF - .03, BF + .03, .004, grain=1)
# the trunk that brings the wind from the bellows
box(X - .05, 2.62, .20, .44, .30, .56, .004, grain=0, tone=.72); [box(x, x + .03, .185, .455, .285, .575, .004, grain=1, tone=.7) for x in (2.24, 2.54)]
for i in range(16): s = 1 if i % 2 else -1; j = i // 4; turned(((-1.94, -1.53, 1.53, 1.94)[j] , .17 + .85 * (i % 4 // 2) + .05, FS), (0, 0, 1), [(.0065, 0), (.0062, .0012), (.004, .0022), (0, .0025)], 'oak', n=10, tone=.55) if i % 2 else None

# ---------- the pipes. A flue pipe of old tin and lead: a cone for a foot, a mouth with a lower lip pressed flat and an upper one drawn up to a point, both burnished, the dark slot between, a soldered seam and dents
def pipe(k, x, y, f, L, r, foot):
    ob = 'pipe_%02d' % k; n = 20 if LOW else 36; P, N, UV, C, F = [], [], [], [], []; mw = .72; ym = foot; cu = r * .42; lean = (u(-.004, .004), u(-.003, .003)); ph = [u(0, 6.28) for _ in range(6)]
    # how far the skin is from the middle, by the angle from the front (a) and the height h
    def rad(a, h):
        R = r * (.17 + .83 * min(1, max(0, h) / foot) ** .93) if h < foot else r; w = mw * (1 if abs(h - ym) < cu * 1.2 else max(0, 1 - (abs(h - ym) - cu * 1.2) / (r * 3.2))); d = abs((a + math.pi) % (2 * math.pi) - math.pi)
        if w > 0 and d < w: R = min(R, R * math.cos(w) / math.cos(d)) * (1 - .0) + 0
        R += r * .010 * math.sin(a * 2 + ph[0] + h * 2.2) + r * .008 * math.sin(a * 3 + ph[1] - h * 5.1); dn = (h - L * (.45 + .1 * math.sin(ph[2]))) / (r * 1.1); da = ((a - ph[3] + math.pi) % 6.2832 - math.pi) / .5; return R - r * .05 * math.exp(-dn * dn - da * da)
    at = lambda a, h, e=0: ((rad(a, h) + e) * math.sin(a) + lean[0] * h / L, h, (rad(a, h) + e) * math.cos(a) + lean[1] * h / L)
    hs = sorted(set([0, .012, foot * .3, foot * .6, foot * .85, ym - cu * .5, ym, ym + cu, ym + cu * 1.8, ym + r * 3.0, ym + r * 4.2] + [ym + r * 4.2 + (L - ym - r * 4.2) * i / 9 for i in range(1, 10, 3 if LOW else 1)] + [L])); G = [[at(6.283185 * j / n, h) for j in range(n)] for h in hs]
    for i, h in enumerate(hs):
        for j in range(n + 1):
            a = 6.283185 * j / n; p = Vector(at(a, h)); t1 = Vector(at(a + .02, h)) - p; t2 = Vector(at(a, h + .002)) - p; nn = t1.cross(t2) * -1; nn = nn if nn.dot(Vector((p.x, 0, p.z))) > 0 else -nn; nn.normalize(); P.append(tuple(p)); N.append(tuple(nn)); UV.append((j / n * .25, h * .5)); C.append((1, 1, 1))
    for i in range(len(hs) - 1):
        if abs(hs[i] - ym) < 1e-9:   # the mouth's own row is open in front
            row = [j for j in range(n) if not (6.283185 * (j + .5) / n < mw or 6.283185 * (j + .5) / n > 6.283185 - mw)]
        else: row = range(n)
        for j in row: a = i * (n + 1) + j; F.append((a, a + 1, a + n + 2, a + n + 1))
    b = len(P)                       # the open top: a rim, and the dark going down inside
    for h, e in ((L, 0), (L, -.0016), (L - .02, -.0016), (L - r * 2.4, -.002)):
        for j in range(n + 1): a = 6.283185 * j / n; q = at(a, h, e); P.append(q); N.append((0, 1, 0) if h == L else (-math.sin(a), 0, -math.cos(a))); UV.append((j / n, h)); C.append((1, 1, 1) if h == L else ((.35,) * 3 if h > L - .03 else (.02,) * 3))
    for i in range(3):
        for j in range(n): a = b + i * (n + 1) + j; F.append((a, a + 1, a + n + 2, a + n + 1))
    give(ob, 'tin', P, N, UV, C, F)
    # the lips: a pointed leaf over the mouth and a shorter one under it, their edges scribed
    def leaf(y0, up, h, dark):
        P, N, UV, C, F = [], [], [], [], []; nu, nv = (6, 7) if LOW else (12, 14)
        for i in range(nv + 1):
            t = i / nv; w = mw * 1.02 * (1 - t ** 1.55) ** .92 + .0001
            for j in range(nu + 1): a = -w + 2 * w * j / nu; q = Vector(at(a, y0 + up * h * t, .0011)); g = Vector(at(a + .02, y0 + up * h * t)) - Vector(at(a - .02, y0 + up * h * t)); v = Vector(at(a, y0 + up * h * t + .002)) - Vector(at(a, y0 + up * h * t - .002)); nn = g.cross(v); nn = nn if nn.z > 0 else -nn; nn.normalize(); e = abs(2 * j / nu - 1); P.append(tuple(q)); N.append(tuple(nn)); UV.append((j / nu, t)); C.append((.45 if e > .99 or i == nv else 1 - dark * (1 - t),) * 3)
        for i in range(nv):
            for j in range(nu): a = i * (nu + 1) + j; F.append((a, a + 1, a + nu + 2, a + nu + 1))
        give(ob, 'lip', P, N, UV, C, F)
    leaf(ym + cu, 1, r * 3.3, 0); leaf(ym, -1, min(foot * .62, r * 2.2), .1)
    # the slot, and what is behind it: the languid's edge, and dark
    fz = rad(0, ym) ; w = math.sin(mw) * r * .99; bm = cube(-w, w, ym - .001, ym + cu + .001, fz - r * .9, fz - r * .88, 0); T = Matrix.Translation((lean[0] * ym / L, 0, 0)); finish(bm, ob, 'dark', 0, tone=.02, cut=0); bm = cube(-w, w, ym - .004, ym + .001, fz - r * .85, fz - .0035, .0008, 1); finish(bm, ob, 'tin', 0, tone=.4, cut=0)
    for s in (-1, 1): bm = cube(s * w - .0011, s * w + .0011, ym - cu * .5, ym + cu * 1.5, fz - r * .30, fz + r * .17, .0006, 1); finish(bm, ob, 'tin', 0, tone=.9, cut=0)
    SPOT[ob] = (x, y, f, L, r)
SPOT = {}
# the notes go as they do in a real front: the lowest in the towers, then outward from the middle by turns
TW = [(-1.74, 2.42), (1.74, 2.42), (-1.995, 2.12), (1.995, 2.12), (-1.485, 2.12), (1.485, 2.12)]; k = 0
for x, L in TW: pipe(k, x, YT0, .50, L, .066 if L > 2.2 else .060, .30); k += 1
for i in range(13): j = (i + 1) // 2 * (-1 if i % 2 else 1); q = abs(j) / 6; pipe(k, j * .182, YP, .43, 1.86 - .80 * q ** 1.45, .062 - .017 * q, .245 - .05 * q); k += 1
for ob, (x, y, f, L, r) in SPOT.items():   # toe-holes, and the hooks behind
    turned((x, y, f), (0, 1, 0), [(r * .45, 0), (r * .45, .003), (r * .24, .005)], 'ebony', n=16)
    for h in ((2.055, 2.535) if y < 1.4 else (2.2175, 2.6575)):
        if h < y + L - .05: turned((x, h, .285 if y > 1.4 else .365), (0, 0, 1), [(.004, -.004), (.004, max(.004, f - r - (.285 if y > 1.4 else .365)))], 'brass', n=8)

# ---------- shade: how much of the room each point sees, from everything there with the floor and the wall behind
def bake():
    V, T = [], []
    for (ob, m), q in GEO.items():
        ox, oy, of = SPOT[ob][:3] if ob in SPOT else (0, 0, 0); b = len(V); V += [(p[0] + ox, p[1] + oy, p[2] + of) for p in q['P']]; T += [tuple(i + b for i in f) for f in q['F']]
    b = len(V); V += [(-6, 0, 0), (6, 0, 0), (6, 0, 6), (-6, 0, 6), (-6, 6, 0), (6, 6, 0)]; T += [(b, b + 1, b + 2, b + 3), (b, b + 1, b + 5, b + 4)]; tree = BVHTree.FromPolygons(V, T); rs = random.Random(3); D = []
    for i in range(36): z = math.sqrt((i + .5) / 36); a = i * 2.39996; s = math.sqrt(1 - z * z); D.append((s * math.cos(a), s * math.sin(a), z))
    for (ob, m), q in GEO.items():
        ox, oy, of = SPOT[ob][:3] if ob in SPOT else (0, 0, 0); memo = {}
        for i, (p, n) in enumerate(zip(q['P'], q['N'])):
            key = tuple(round(c, 4) for c in p + tuple(n))
            if key not in memo:
                n = Vector(n); a = n.orthogonal().normalized(); c = n.cross(a); o = Vector((p[0] + ox, p[1] + oy, p[2] + of)) + n * .0025; s = 0
                for dx, dy, dz in D: h = tree.ray_cast(o, a * dx + c * dy + n * dz, .75); s += 1 if h[0] is None else min(1, h[3] / .75) ** .8 * .9
                memo[key] = .10 + .90 * (s / len(D)) ** 1.15
            q['C'][i] = tuple(c * memo[key] for c in q['C'][i])
import time; t0 = time.time(); bake(); print('shaded in %.0f s' % (time.time() - t0))

MT = {'oak': (.42, 0), 'tin': (.45, 1), 'lip': (.28, 1), 'dark': (1, 0), 'ivory': (.35, 0), 'ebony': (.4, 0), 'brass': (.4, 1)}; COL = {'oak': (1, 1, 1), 'tin': (.30, .33, .31), 'lip': (.62, .63, .60), 'dark': (.01, .01, .01), 'ivory': (.66, .58, .42), 'ebony': (.022, .016, .012), 'brass': (.42, .30, .13)}
mats = {}
for m, (r, me) in MT.items(): q = mats[m] = bpy.data.materials.new(m); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me; b.inputs['Base Color'].default_value = (*COL[m], 1)
tot = 0
for ob in sorted({k[0] for k in GEO}):
    P, F, N, UV, C, MI, ms = [], [], [], [], [], [], []
    for (o2, m), q in GEO.items():
        if o2 != ob: continue
        b = len(P); P += [(p[0], -p[2], p[1]) for p in q['P']]; N += [(n[0], -n[2], n[1]) for n in q['N']]; UV += q['UV']; C += q['C']; F += [tuple(i + b for i in f) for f in q['F']]; MI += [len(ms)] * len(q['F']); ms.append(m)
    me = bpy.data.meshes.new(ob); NP = np.array(P); fixed = []   # wound so that each face looks the way its corners' normals say
    for f in F: a, b_, c = (Vector(P[i]) for i in f[:3]); g = (b_ - a).cross(c - a); s = sum((Vector(N[i]) for i in f), Vector((0, 0, 0))); fixed.append(f if g.dot(s) >= 0 else f[::-1])
    me.from_pydata(P, [], fixed); [me.materials.append(mats[m]) for m in ms]; me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', [True] * len(F)); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    ul = me.uv_layers.new(name='UVMap'); ul.data.foreach_set('uv', np.array(UV)[li].ravel()); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.column_stack([np.clip(np.array(C), 0, 1), np.ones(len(C))]).ravel()); me.normals_split_custom_set_from_vertices(N)
    o = bpy.data.objects.new(ob, me); bpy.context.collection.objects.link(o); x, y, f = SPOT[ob][:3] if ob in SPOT else (0, 0, 0); o.location = (x, -f, y); t = sum(len(p) - 2 for p in F); tot += t; print(ob, t, ms) if ob[:4] != 'pipe' or ob == 'pipe_00' else None
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'organ_low.glb' if LOW else 'organ.glb'), export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True); print('organ', tot, 'triangles', os.path.getsize(os.path.join(OUT, 'organ_low.glb' if LOW else 'organ.glb')) // 1024, 'KB')
if SEE:
    T = sys.argv[2]; sc = bpy.context.scene
    for m, q in mats.items():
        nt = q.node_tree; b = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(vc.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*COL[m], 1); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        if m == 'oak':
            for f, cs in (('diff', 'sRGB'), ('nor', 'Non-Color'), ('arm', 'Non-Color')):
                im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(os.path.join(T, f'organ_oak_{f}.webp'))); im.image.colorspace_settings.name = cs
                if f == 'diff': nt.links.new(im.outputs[0], mx.inputs[7])
                if f == 'nor': nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(im.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs['Normal'])
                if f == 'arm': sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(im.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness'])
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 28; sc.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .56, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; sc.world = w; me = bpy.data.meshes.new('fl'); me.from_pydata([(-6, 0, 0), (6, 0, 0), (6, -8, 0), (-6, -8, 0), (-6, 0, 6), (6, 0, 6)], [], [(0, 3, 2, 1), (0, 1, 5, 4)]); sc.collection.objects.link(bpy.data.objects.new('fl', me))
    al = bpy.data.lights.new('a', 'AREA'); al.energy = 260; al.size = 2.5; lo = bpy.data.objects.new('a', al); lo.location = (-3.6, -4.2, 4.2); lo.rotation_euler = (Vector((0, -.5, 1.2)) - lo.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(lo); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    for i, (e, t, l, wh) in enumerate((((0, -5.6, 1.7), (0, 0, 1.75), 30, (1100, 900)), ((.55, -2.3, 1.62), (-.12, -.95, .92), 28, (1100, 750)), ((-2.7, -2.1, 1.65), (-1.5, -.4, 1.35), 28, (900, 1000)))): cam.location = e; cam.data.lens = l; cam.rotation_euler = (Vector(t) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x, sc.render.resolution_y = wh; sc.render.filepath = os.path.join(OUT, f'organ-{i}.png'); bpy.ops.render.render(write_still=True)
