# The machine under the station wagon's hood (src/island/hood/): an engine nobody knows, opened up. Cast iron, valve springs under their rockers, pipes, hoses, leads, a camshaft, a rusty chain wheel,
# rods and a crank, and between them twelve thin glasses with red in them. All of it engine: the owner wants no circuit board and no tower on it.
#   uv run --python 3.13 --with bpy --with numpy python tools/blender/hood.py <folder> [--pic] [--quick]      then: node tools/hood-pack.mjs <folder>
# Everything is drawn ten times its size (a decimetre is 1), so that edges of a tenth of a millimetre come out as edges, and written at its own. x across, y up the view, z toward the eye.
# Beside what a car's corner carries (tools/blender/cars.py: colour and light; rust, dirt, roughness, kind) each has J: what moves or lights it (0 nothing, 1..24 a plate, 40.. a pin, 60.. what a blow moves,
# 100.. a wire, 300.. a lamp), two numbers of its place on it, and the middle of the stiff piece it belongs to, for when the layers part.
import sys, os, math, json, random
ARG = list(sys.argv); HERE = os.path.dirname(os.path.abspath(__file__)); sys.argv = [ARG[0], ARG[1]]
src = open(os.path.join(HERE, 'cars.py'), encoding='utf8').read(); exec(compile(src[:src.index('os.makedirs(OUT')], 'cars.py', 'exec'), globals())
PIC = '--pic' in ARG; QUICK = '--quick' in ARG; OUT = os.path.abspath(ARG[1]); os.makedirs(OUT, exist_ok=True); TAU = 2 * pi
def Rot(rx=0, ry=0, rz=0):
    c, s = math.cos, math.sin; X = A([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = A([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = A([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]]); return Z @ Y @ X
CAST = Mt(0x34312e, .6, .55, .8, .5); DCAST = Mt(0x201d1b, .5, .7, .85, .5); MACH = Mt(0x8b8d8c, .35, .35, .38, .4); BOLT = Mt(0x7b7873, .6, .5, .45, .4); RUSTY = Mt(0x4f3a2d, .95, .45, .82, .5); BONE = Mt(0xa79f8a, 0, .55, .62, 0); GASK = Mt(0x3a2b1c, 0, .6, .85, .7); GREASE = Mt(0x0d0b08, 0, .15, .2); ALUM = Mt(0x6f7070, .12, .65, .55, .5); EXH = Mt(0x4a2c1c, 1., .3, .9, .5)
COP = Mt(0x8f5236, .3, .35, .4, .6); BRASS = Mt(0x87713f, .25, .4, .42, .6); RUBB = Mt(0x131312, 0, .55, .8); TIN = Mt(0xa19f95, .1, .3, .42, .4); BLK = Mt(0x0f0f10, 0, .4, .55); CER = Mt(0xc4bca8, 0, .35, .3); GLS = Mt(0xaab4b0, 0, .5, .1, .6, .22); RGL = Mt(0x7a100c, 0, .4, .12, .6, .5); DROP = Mt(0xff1a08, 0, 0, .3, 1.)

class Mach(Build):
    def __init__(s, seed): super().__init__(False, seed); s.g = {}; s.node = 'block'; s.stack = [(np.eye(3), np.zeros(3))]; s.tag = None; s.id = 0; s.piv = None
    class _At:
        def __init__(q, s, c, R, piv): q.s, q.c, q.R, q.p = s, c, R, piv
        def __enter__(q): R0, t0 = q.s.stack[-1]; q.s.stack.append((R0 @ q.R, R0 @ A(q.c, float) + t0)); q.old = q.s.piv; q.s.piv = q.s.piv if q.p is None else (q.s.stack[-1][1][0] if q.p == 'x' else q.p)
        def __exit__(q, *a): q.s.stack.pop(); q.s.piv = q.old
    def at(s, c, R=None, piv=None): return Mach._At(s, c, np.eye(3) if R is None else R, piv)
    def world(s, p): R, t = s.stack[-1]; return A(p, float) @ R.T + t
    def raw(s, P, N, T, m, rust=None, dirt=None, to=None, J=None):
        P = np.array(P, float).reshape(-1, 3); N = unit(np.array(N, float).reshape(-1, 3)); T = np.array(T, int).reshape(-1, 3); n = len(P)
        if not len(T): return
        R, t = s.stack[-1]; L = P; P = P @ R.T + t; N = N @ R.T
        fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-10; T = T[ok]; fn = fn[ok]; fl = np.einsum('ij,ij->i', fn, N[T].sum(1)) < 0; T[fl] = T[fl][:, [0, 2, 1]]
        g = s.g.setdefault((s.node, 'glass' if m.a < 1 else 'body'), [[], [], [], [], [], 0, []]); C = np.tile([*m.c, m.a], (n, 1)); K = np.zeros((n, 4)); K[:, 0] = m.rust if rust is None else rust; K[:, 1] = m.dirt if dirt is None else dirt; K[:, 2] = m.rough; K[:, 3] = m.kind
        if J is None: J = np.zeros((n, 4)); J[:, 0] = s.id; J[:, 1:3] = (L[:, :2] if s.tag is None else s.tag(L)); J[:, 3] = P[:, 0] if s.piv is None else s.piv
        g[0].append(P); g[1].append(N); g[2].append(C); g[3].append(K); g[4].append(T + g[5]); g[5] += n; g[6].append(J)
    # a flat piece cut out of sheet: its outline and holes, how thick; bend lifts it across; e: what its cut edge is made of
    def sheet(s, poly, th, m, holes=(), h=.22, bend=None, e=None, back=True, fil=.012, both=False):
        f = (lambda u, v: np.stack([u, v, np.zeros_like(u) if bend is None else bend(u, v)], 1)); s.patch(f, poly, m, holes=holes, h=h, lip=0 if e else th, fil=fil, ref=(0, 0, 1), back=th if back else 0, backm=m, er=.5, soft=False)
        if e:
            for q0, sg in [(poly, 1)] + [(q, -1) for q in holes]:
                q = dens(A(q0, float), h * 1.2); q = q if (area(q) > 0) == (sg > 0) else q[::-1]; r1 = inset(q, fil); a = f(r1[:, 0], r1[:, 1]); b = f(q[:, 0], q[:, 1]); od = np.concatenate([unit(q - r1), np.zeros((len(q), 1))], 1); up = A([0, 0, 1.]); L = [(a, unit(od + up)), (b - up * fil, od), (b - up * (th - fil), od), (a - up * th, unit(od - up))]; k = len(q); J = np.zeros((4 * k, 4)); J[:, 0] = s.id; J[:, 1] = np.tile(np.cumsum(np.linalg.norm(q - np.roll(q, 1, 0), axis=1)), 4); J[:, 2] = np.repeat([0, fil, th - fil, th], k); J[:, 3] = (np.concatenate([x[0] for x in L]) @ s.stack[-1][0].T + s.stack[-1][1])[:, 0] if s.piv is None else s.piv
                T = [t for r in range(3) for i in range(k) for j in [(i + 1) % k] for t in ((r * k + i, r * k + j, (r + 1) * k + j), (r * k + i, (r + 1) * k + j, (r + 1) * k + i))]; s.raw(np.concatenate([x[0] for x in L]), np.concatenate([x[1] for x in L]), T, e, J=J)
    def ring(s, o, prof, m, n=20, ax=(0, 0, 1), **k): s.lathe([(h, r) for r, h in prof], n, m, o=o, ax=ax, **k)
    # a bolt with its washer, its head worn: r the head's half width
    def bolt(s, o, r=.07, m=None, washer=True, ax=(0, 0, 1), sock=False, a=None):
        m = m or BOLT; R = s.R; a = R.uniform(0, 1) if a is None else a; ax = unit(A(ax, float)); o = A(o, float); w = r * .28
        if washer: s.lathe([(0, r * 1.55), (w * .7, r * 1.55), (w, r * 1.45), (w, r * .6)], 18, m.but(rust=min(1, m.rust + .2)), o=o, ax=ax)
        e1 = unit(np.cross(ax, [0, 0, 1] if abs(ax[2]) < .9 else [0, 1, 0])); e2 = np.cross(ax, e1)
        if sock: s.lathe([(w * .9, r), (w + r * .95, r), (w + r * 1.1, r * .9), (w + r * 1.1, r * .55), (w + r * .5, r * .5), (w + r * .5, 0)], 16, m, o=o, ax=ax); return
        P, F = [], []; pr = [(w * .9, 1.), (w + r * .9, 1.), (w + r * 1.12, .86), (w + r * 1.16, .0)]
        for j, (h, k) in enumerate(pr):
            for i in range(12): q = (i // 2 + (.06 if i % 2 else -.06)) / 6 * TAU + a; P.append(o + ax * h + (e1 * math.cos(q) + e2 * math.sin(q)) * r * 1.12 * k)
        F = [(j * 12 + i, j * 12 + (i + 1) % 12, (j + 1) * 12 + (i + 1) % 12, (j + 1) * 12 + i) for j in range(3) for i in range(12)]; s.mesh(P, F, m, ang=30)
    # drops and lumps: grease, sealant squeezed out, a run of weld; never quite round
    def beads(s, pts, r, m=GREASE, n=9, flat=.9):
        P, N, T = [], [], []
        for p in pts:
            k = r * s.R.uniform(.7, 1.25); o = len(P); q = s.R.uniform(.75, 1.2); a0 = s.R.uniform(0, 6)
            for j, (rr, zz) in enumerate(((1, 0), (.86, .42), (.5, .76))):
                for i in range(n): a = a0 + i / n * TAU; P.append(A(p) + [math.cos(a) * rr * k * q, math.sin(a) * rr * k / q, zz * k * flat]); N.append([math.cos(a) * rr, math.sin(a) * rr, .15 + zz])
            P.append(A(p) + [0, 0, k * .9 * flat]); N.append([0, 0, 1])
            for j in range(2):
                for i in range(n): a, b = o + j * n + i, o + j * n + (i + 1) % n; T += [(a, b, b + n), (a, b + n, a + n)]
            for i in range(n): T.append((o + 2 * n + i, o + 2 * n + (i + 1) % n, o + 3 * n))
        s.raw(P, N, T, m)
    # a wire along a line of points, light runs along it: u from 0 to 1
    def wire(s, path, r, m, id=0, n=6, step=.05, wob=.25, layer=0):
        p = curve(path, step); k = len(p); t = unit(np.gradient(p, axis=0)); a = np.zeros((k, 3)); v = unit(np.cross(t[0], [.3, .9, .2])); u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); L = u[-1]
        for i in range(k): v = v - t[i] * (v @ t[i]); v = v / np.linalg.norm(v); a[i] = v
        b = np.cross(t, a); q = np.arange(n) / n * TAU; rr = r * (1 + wob * .3 * np.sin(u * 7 + r * 900)); D = a[:, None] * np.cos(q)[None, :, None] + b[:, None] * np.sin(q)[None, :, None]; P = (p[:, None] + D * rr[:, None, None]).reshape(-1, 3); N = D.reshape(-1, 3); T = []
        for i in range(k - 1):
            for j in range(n): x = i * n + j; y = i * n + (j + 1) % n; T += [(x, y, y + n), (x, y + n, x + n)]
        J = np.zeros((k * n, 4)); J[:, 0] = id; J[:, 1] = np.repeat(u / L, n); J[:, 2] = np.repeat(u, n); J[:, 3] = P[:, 0]; s.raw(P, N, T, m, J=J); return p, L
def curve(pts, step):   # a soft line through points
    p = A(pts, float); p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); o = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]; n = max(2, int(np.linalg.norm(c - b) / step)); t = np.arange(n)[:, None] / n; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(o + [p[-2:-1]])
def circ(x, y, r, n=14, a0=0.): return [(x + r * math.cos(a0 + i / n * TAU), y + r * math.sin(a0 + i / n * TAU)) for i in range(n)]
def rrect(w, h, r, x=0, y=0, n=3): return [(x + sx * (w / 2 - r) + r * math.cos(a0 + k / n * pi / 2), y + sy * (h / 2 - r) + r * math.sin(a0 + k / n * pi / 2)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for k in range(n + 1)]
b = Mach(77); R = b.R

# ---------- the parts an engine is made of. Each stands on z = 0 looking at the eye, unless it says otherwise
def spring(o, r, h, turns, w, m=None, ax=None, n=8):   # a coil, its ends ground flat
    m = m or MACH.but(rust=.55, dirt=.6, rough=.42); k = int(turns * 22); P = []
    for i in range(k + 1): t = i / k; a = t * turns * TAU; e = min(1, t * turns, (1 - t) * turns); P.append((math.cos(a) * r, math.sin(a) * r, w + (h - 2 * w) * (t if e >= 1 else t)))
    with b.at(o): b.wire(P, w, m, id=b.id, n=n, step=9, wob=0)
def valve(o, r=.17, h=.42, id=0):   # a spring with its cup, its collets and the end of the stem
    b.ring(o, [(r * 1.3, -.06), (r * 1.3, .0), (r * 1.18, .012), (r * .5, .012)], CAST.but(rust=.5), 26, vol=False); b.id = id; spring(o, r, h, 5.2, r * .15); spring(o, r * .62, h * .96, 7, r * .09, n=6); z = o[2] + h
    b.ring((o[0], o[1], z), [(r * 1.12, -.03), (r * 1.16, -.01), (r * 1.12, .015), (r * .6, .03), (r * .52, .055), (r * .34, .06), (r * .3, .035), (r * .22, .035), (r * .22, .13), (r * .18, .145), (0, .147)], MACH.but(rough=.32, rust=.35, dirt=.5), 28); b.id = 0
def rocker(o, a, L=.55, id=0):   # a cast lever on its shaft: a pad over the stem at one end, a screw and its lock nut at the other
    b.id = id; m = CAST.but(c=0x3c3834, rough=.62, rust=.5)
    with b.at(o, Rot(0, 0, a), 'x'):
        P = rnd([(-L * .55, -.055), (-L * .2, -.075), (-.02, -.13), (.10, -.12), (L * .3, -.06), (L * .52, -.075), (L * .56, 0), (L * .52, .075), (L * .3, .06), (.10, .12), (-.02, .13), (-L * .2, .075), (-L * .55, .055), (-L * .62, 0)], .04, 3); b.sheet(P, .1, m, [circ(.03, 0, .062, 18)], h=.09, bend=lambda u, v: .05 - .32 * np.abs(u) ** 1.7 - .8 * v ** 2, fil=.016)
        b.lathe([(-.15, .064), (-.15, .105), (.15, .105), (.15, .064)], 22, m, o=(.03, 0, -.02), ax=(0, 1, 0), vol=False)
        b.bolt((L * .44, 0, .0), .05); b.ring((L * .44, 0, .05), [(.026, 0), (.026, .06), (.02, .07), (.006, .07), (.006, .055), (0, .055)], MACH.but(rough=.3), 14, vol=False)
    b.id = 0
def nut(o, ax, r, L, m=None):   # a union on a pipe: six flats, a taper each side
    m = m or BRASS; ax = unit(A(ax, float)); b.lathe([(-L / 2, r * .7), (-L / 2, r * .95), (-L * .42, r * 1.06), (L * .3, r * 1.06), (L * .4, r * .95), (L / 2, r * .7)], 6, m, o=o, ax=ax, ang=20, vol=False)
def pipe(P, r, m, n=12, fit=True, step=.045):   # a bent pipe with a union at each end
    p, L = b.wire(P, r, m, n=n, step=step, wob=.12)
    if fit: nut(p[3], p[4] - p[2], r * 1.7, r * 3.2); nut(p[-4], p[-3] - p[-5], r * 1.7, r * 3.2)
    return p
def flange(o, R_, r, th=.08, m=CAST, ears=2, a=0):   # where a pipe is bolted down, its gasket showing under it
    with b.at(o, Rot(*(R_ if len(R_) == 3 else (0, 0, 0)))):
        P = [(math.cos(t) * r * (1.32 + (.5 * max(0, math.cos((t - a) * ears)) ** 3)), math.sin(t) * r * (1.32 + (.5 * max(0, math.cos((t - a) * ears)) ** 3))) for t in np.linspace(0, TAU, 40)[:-1]]; b.sheet(P, th, m, [circ(0, 0, r * .92, 24)], h=.12, fil=.012)
        with b.at((0, 0, -th)): b.sheet([(x * 1.03, y * 1.03) for x, y in P], .016, GASK, h=.3, fil=.003)
        for k in range(ears): t = a + k * TAU / ears; b.bolt((math.cos(t) * r * 1.52, math.sin(t) * r * 1.52, 0), r * .22 + .012)
def plug(o, R_, L=1., lead=None, id=0):   # a sparking plug standing in its seat: hexagon, ribbed china, the cap or the bare end
    with b.at(o, Rot(*R_)):
        b.ring((0, 0, 0), [(.13, -.05), (.13, .012), (.1, .02), (.095, .02)], RUSTY, 22, vol=False); b.lathe([(.015, .085), (.02, .105), (.11, .105), (.12, .09)], 6, MACH.but(rust=.6, dirt=.5), ax=(0, 0, 1), ang=20, vol=False); b.ring((0, 0, .11), [(.08, 0), (.078, .03), (.062, .045), (.06, .06)] + [q for k in range(4) for q in ((.06, .075 + k * .035), (.05, .085 + k * .035), (.06, .1 + k * .035))] + [(.045, .235), (.035, .25), (.02, .25), (.02, .3), (.028, .305), (.028, .34), (.018, .35), (0, .35)], CER, 20)
def gear(o, r, n, th=.09, m=RUSTY, hub=.3, slots=0, a=0, helix=.0):
    P = []
    for i in range(n): P += [((r * k) * math.cos((i + t) / n * TAU + a), (r * k) * math.sin((i + t) / n * TAU + a)) for t, k in ((-.40, .93), (-.27, .925), (-.17, .985), (-.09, 1.04), (.09, 1.04), (.17, .985), (.27, .925))]
    H = [circ(math.cos(k * TAU / slots) * r * .58, math.sin(k * TAU / slots) * r * .58, r * .17, 18) for k in range(slots)] if slots else []
    with b.at(o): b.sheet(P, th, m, H, h=.09, fil=.008); b.ring((0, 0, 0), [(r * hub, 0), (r * hub * .96, .04), (r * hub * .7, .05), (r * hub * .62, .1), (r * hub * .3, .105), (r * hub * .28, .08), (0, .08)], CAST.but(dirt=.7), 34); b.ring((0, 0, .0), [(r * .86, .0), (r * .85, .012), (r * .79, .012), (r * .78, 0)], m, 48, vol=False)
def cam(x0, x1, y, z, r, lobes, id=0):   # a camshaft lying across
    b.id = id; L = x1 - x0; pr = []; b.lathe([(x0, 0), (x0, r * .8), (x0 + .02, r * .85), (x1 - .02, r * .85), (x1, r * .8), (x1, 0)], 24, MACH.but(rough=.3, rust=.3, dirt=.5), o=(0, y, z), ax=(1, 0, 0))
    for i in range(lobes):
        x = x0 + (i + .7) * L / (lobes + .4); a0 = i * 2.4; P = [(math.cos(t) * r * (1.25 + .62 * max(0, math.cos(t - a0)) ** 4), math.sin(t) * r * (1.25 + .62 * max(0, math.cos(t - a0)) ** 4)) for t in np.linspace(0, TAU, 34)[:-1]]
        with b.at((x + .05, y, z), A([[0, 0, 1], [0, 1, 0], [-1, 0, 0]])): b.sheet(P, .1, MACH.but(rough=.2, rust=.25, dirt=.45), h=.12, fil=.01)
    b.id = 0
def cap(o, w, a=0, ax='y'):   # half a bearing bolted over a shaft
    with b.at(o, Rot(0, 0, a)):
        P = [(-w, 0), (-w, .12), (-w * .55, .15)] + [(math.cos(t) * w * .62, .10 + math.sin(t) * w * .62) for t in np.linspace(pi * .85, pi * .15, 9)] + [(w * .55, .15), (w, .12), (w, 0)]
        with b.at((0, .09, 0), A([[1, 0, 0], [0, 0, -1], [0, 1, 0]])): b.sheet(P[::-1], .18, CAST.but(rust=.55), h=.12, fil=.012)
        for sg in (-1, 1): b.bolt((sg * w * .8, 0, .13), .05)
def rod(p, q, r0, r1, z, id=0):   # a connecting rod: two eyes, a web between with its middle sunk
    p, q = A(p, float), A(q, float); d = q - p; L = np.linalg.norm(d); a = math.atan2(d[1], d[0]); b.id = id; m = CAST.but(c=0x46403a, rough=.6, rust=.6, dirt=.55)
    with b.at((p[0], p[1], z), Rot(0, 0, a)):
        P = [(math.cos(t) * r0 * 1.42, math.sin(t) * r0 * 1.42) for t in np.linspace(.42, TAU - .42, 22)] + [(L - math.cos(t) * r1 * 1.42, -math.sin(t) * r1 * 1.42) for t in np.linspace(.5, TAU - .5, 18)]; b.sheet(P, .14, m, [circ(0, 0, r0, 26), circ(L, 0, r1, 20)], h=.09, bend=lambda u, v: -.035 * ((u > r0 * 1.7) & (u < L - r1 * 1.8) & (np.abs(v) < r1 * .55)), fil=.014)
        for sg in (-1, 1): b.lathe([(-.18, 0), (-.18, .05), (.16, .05), (.17, .04), (.17, 0)], 14, BOLT, o=(0.02, sg * r0 * 1.28, -.07), ax=(1, 0, 0)); nut((-.15, sg * r0 * 1.28, -.07), (1, 0, 0), .07, .09, BOLT)
        b.ring((0, 0, .0), [(r0 * 1.1, 0), (r0 * 1.09, .012), (r0 * .96, .012), (r0 * .95, -.14)], BRASS.but(rough=.3), 30, vol=False); b.ring((0, 0, -.02), [(r0 * .93, 0), (r0 * .9, .02), (r0 * .2, .02), (r0 * .17, -.03), (0, -.03)], MACH.but(rough=.25, dirt=.4), 30)
        b.ring((L, 0, -.0), [(r1 * .98, 0), (r1 * .94, .03), (r1 * .5, .03), (r1 * .48, -.05), (0, -.05)], MACH.but(rough=.25, dirt=.4), 24)
    b.id = 0
def barrel(o, r, h, n, m=CAST):   # a cylinder with fins round it
    pr = [(r * .8, 0)]
    for i in range(n): z = h * i / n; e = r * (1.28 + .03 * math.sin(i * 2.3)); pr += [(r, z), (e, z + .008), (e, z + h / n * .32), (r, z + h / n * .42)]
    b.ring(o, pr + [(r, h), (r * .75, h)], m, 36, vol=False)
def throat(o, r, h):   # a carburettor's mouth: a trumpet, a flap on its spindle across the dark
    b.ring(o, [(r * 1.55, -.18), (r * 1.55, 0), (r * 1.25, .03), (r * 1.2, h * .6), (r * 1.34, h * .85), (r * 1.3, h), (r * 1.12, h * .98), (r * .96, h * .72), (r * .92, 0), (r * .9, -.7)], ALUM.but(dirt=.8), 40, vol=False)
    with b.at((o[0], o[1], o[2] + h * .1), Rot(.35, .3, .4)): b.sheet(circ(0, 0, r * .86, 30), .012, BRASS.but(rough=.35, dirt=.5), h=.1, fil=.003); b.lathe([(-r * 1.1, .018), (r * 1.1, .018)], 10, MACH, o=(0, 0, .01), ax=(1, 0, 0)); [b.bolt((x, 0, .02), .016, washer=False) for x in (-r * .3, r * .3)]
def smear(o, n, sp, r):   # old grease, pushed aside in lumps, with what stuck to it: laid on what is really there by land() once everything is drawn
    SMEARS.append((b.node, o, n, sp, r)); return
    b.beads([(o[0] + R.gauss(0, sp), o[1] + R.gauss(0, sp), o[2] - R.uniform(0, .02)) for _ in range(n)], r * 1.5, flat=.28)
SMEARS = []
def land():
    Vq, Tq, o = [], [], 0
    for (n, kd), g in b.g.items():
        if kd == 'glass' or n in ('bay', 'under', 'wheel', 'small', 'link0', 'link1', 'loop', 'bat', 'push', 'plates', 'pins', 'wa', 'wb', 'wc'): continue
        P = np.concatenate(g[0]); T = np.concatenate(g[4]); Vq += [Vector(p) for p in P]; Tq += [tuple(int(i) + o for i in t) for t in T]; o += len(P)
    tr = BVHTree.FromPolygons(Vq, Tq); q = random.Random(3); lost = 0
    for node, c, n, sp, r in SMEARS:
        b.node = node; P, N, T = [], [], []
        for _ in range(n):
            x, y = c[0] + q.gauss(0, sp), c[1] + q.gauss(0, sp); h, nn, _i, d = tr.ray_cast(Vector((x, y, c[2] + .12)), Vector((0, 0, -1)), .4)
            if h is None or nn.z < .55: lost += 1; continue
            nn = Vector(nn); u = nn.orthogonal().normalized(); v = nn.cross(u); o = len(P); k = r * q.uniform(1., 3.2); m = 11; a0 = q.uniform(0, 6); w = [q.uniform(.6, 1.25) for _ in range(m)]
            for rr, zz in ((1, -.06), (.8, .16), (.42, .27)):
                for i in range(m): a = a0 + i / m * TAU; e = rr * k * w[i]; P.append(h + u * math.cos(a) * e + v * math.sin(a) * e * .8 + nn * zz * k); N.append(nn * (.5 + zz * 3) + (u * math.cos(a) + v * math.sin(a)) * rr)
            P.append(h + nn * .3 * k); N.append(nn)
            for j in range(2):
                for i in range(m): a, e = o + j * m + i, o + j * m + (i + 1) % m; T += [(a, e, e + m), (a, e + m, a + m)]
            for i in range(m): T.append((o + 2 * m + i, o + 2 * m + (i + 1) % m, o + 3 * m))
        if P: b.raw(P, N, T, GREASE)
    print('grease that found nothing under it', lost)
def lead(P, r=.035, boot=True):   # a thick lead with a rubber boot over its end
    p, L = b.wire(P, r, Mt(R.choice([0x141313, 0x1d1a17, 0x3c1210]), 0, .55, .6), n=10, step=.05, wob=.1)
    if boot: t = unit(p[-6] - p[-1]); b.lathe([(-.05, r * 1.7), (-.02, r * 2.1), (.05, r * 2.05), (.07, r * 1.7), (.09, r * 1.85), (.11, r * 1.5), (.13, r * 1.65), (.16, r * 1.1)], 16, RUBB, o=p[-1], ax=t, vol=False)
    return p

# ---------- the casting: an engine's outline, its bores, its flanges
RIM = [(-2.78, 1.58), (-1.98, 1.86), (-.86, 1.80), (.28, 1.92), (1.30, 1.80), (2.62, 1.70), (2.98, .12), (2.86, -.30), (2.70, -1.66), (1.86, -1.84), (.92, -1.78), (-.40, -1.92), (-1.96, -1.80), (-2.88, -1.48), (-3.02, -.10), (-2.92, .44)]
def ray(P, t):   # how far out a closed line is, looked along t from the middle
    d = A([math.cos(t), math.sin(t)]); r = 0
    for i in range(len(P)):
        a, c = A(P[i]), A(P[(i + 1) % len(P)]); e = c - a; k = d[0] * e[1] - d[1] * e[0]
        if abs(k) < 1e-9: continue
        u = (a[0] * e[1] - a[1] * e[0]) / k; v = (a[0] * d[1] - a[1] * d[0]) / k
        if 0 <= v <= 1 and u > r: r = u
    return r
def round_(P, B, rb, sg, n=230):   # a line pushed out (or in) by the bosses round the bolts, then eased
    o = []
    for i in range(n):
        t = i / n * TAU; r = ray(P, t); d = A([math.cos(t), math.sin(t)])
        for x, y, q in B:
            c = x * d[0] + y * d[1]; h = abs(x * d[1] - y * d[0])
            if c > 0 and h < q: e = math.sqrt(q * q - h * h); r = max(r, c + e) if sg > 0 else min(r, c - e)
        o.append(r)
    o = A(o); k = A([1, 2, 3, 4, 3, 2, 1]) / 16; o = np.convolve(np.concatenate([o[-3:], o, o[:3]]), k, 'valid'); return [(math.cos(i / n * TAU) * r, math.sin(i / n * TAU) * r) for i, r in enumerate(o)]
def casting():
    b.node = 'block'; bo = [(x, y, .235) for x, y in RIM]; hb = [(-2.66, .95, .37), (-2.66, -.66, .39), (2.60, .84, .39), (2.62, -.82, .37)]
    O = round_(rnd([(-3.0, -1.4), (-2.5, -1.88), (.1, -1.86), (1.2, -1.92), (2.6, -1.84), (3.0, -1.1), (2.95, .1), (3.02, .9), (2.6, 1.84), (.7, 1.90), (-.5, 1.94), (-2.4, 1.86), (-3.04, 1.2), (-3.0, 0)], .3), bo + hb, 0, 1); I = round_(rnd([(-2.28, -1.42), (-1.2, -1.50), (.2, -1.44), (2.26, -1.5), (2.30, .1), (2.24, 1.46), (.9, 1.52), (-.8, 1.46), (-2.24, 1.5), (-2.32, .2)], .25), [(x, y, .2) for x, y in RIM] + [(x, y, r - .03) for x, y, r in hb], 0, -1)
    lump = lambda u, v: .02 * np.sin(u * 3 + v * 2) + .008 * np.sin(v * 9 + u * 5) + .05 * ss(.4, 1.6, v) - .06 * ss(-.8, -1.7, v)
    bores = [(-2.66, .95, .225), (-2.66, -.66, .245), (2.60, .84, .245), (2.62, -.82, .225)]; oil = [(-1.5, 1.66, .05), (.80, 1.67, .06), (2.05, 1.62, .045), (-1.25, -1.64, .06), (.30, -1.60, .05), (1.40, -1.65, .05), (-2.60, .12, .06), (2.56, .02, .055)]
    b.sheet(O, .28, CAST, [I] + [circ(x, y, r, 30) for x, y, r in bores] + [circ(x, y, r, 14) for x, y, r in oil], h=.14, bend=lump, fil=.03, back=False)
    # its lower lip, and the walls of the well, stepped and ribbed
    for z0, k, m in ((-.28, 1.0, DCAST), (-.95, .955, DCAST), (-1.9, .93, DCAST)):
        q = A(O) * k; n = len(q); zz = [z0, z0 - .08, z0 - .62, z0 - .72, z0 - 1.0]; kk = [1., .985, .97, .99, .95]; P = [(x * s, y * s, z) for z, s in zip(zz, kk) for x, y in q]; b.mesh(P, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(4) for i in range(n)], m, ang=40)
    q = A(I); n = len(q); zz = [-.2, -.5, -.54, -1.2, -1.24, -2.3, -2.34, -3.7]; kk = [1., 1., .97, .965, .99, .985, .95, .95]; P = [(x * s + .012 * math.sin(i * 1.7), y * s, z) for z, s in zip(zz, kk) for i, (x, y) in enumerate(q)]; b.mesh(P, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(zz) - 1) for i in range(n)], DCAST, ang=40, vol=False)
    for i, (x, y, r) in enumerate(bores):   # a sleeve let into each bore, and a tappet standing in it that jumps when the machine knocks
        b.ring((x, y, .02), [(r, -.03), (r * 1.02, .015), (r * .93, .02), (r * .9, -.01), (r * .885, -.9), (.03, -.9)], MACH.but(rust=.45, dirt=.5), 40, vol=False); b.id = 61 + i; b.ring((x, y, -.32), [(r * .86, -.5), (r * .86, 0), (r * .8, .035), (r * .52, .04), (r * .48, .0), (r * .2, .0), (r * .16, .06), (r * .1, .075), (0, .075)], MACH.but(rough=.42, dirt=.65, rust=.4), 34)
        for k in range(3): a = k * TAU / 3 + i; b.bolt((x + math.cos(a) * r * .66, y + math.sin(a) * r * .66, -.285), .022, sock=True, washer=False)
        b.id = 0
    for x, y in RIM: b.bolt((x, y, float(lump(A([x]), A([y]))[0])), R.uniform(.082, .1), a=R.uniform(0, 1), sock=R.random() < .15)
    # bosses, ribs and pipes on its sides
    for sg in (-1, 1):
        for i in range(5): y = -1.4 + i * .7; b.box((sg * 2.86, y, -.75), (.14, .07, .8), .02, DCAST)
    with b.at((0, 0, -.265)): b.sheet([(x * 1.012, y * 1.016) for x, y in O], .03, GASK, [[(x * .985, y * .98) for x, y in I]], h=.3, fil=.005, back=False)   # its gasket, squeezed out
    # what is bolted on round it: a neck for oil with its cap, a housing the top hose comes to, a stick to measure by, a dynamo at one corner, a finned box at another
    with b.at((-2.05, 1.70, .02), Rot(-.35, .25, 0)): b.ring((0, 0, 0), [(.30, -.25), (.27, .0), (.22, .05), (.21, .32), (.25, .34)], CAST, 34, vol=False); b.lathe([(.33, .27), (.36, .29), (.47, .285), (.50, .25), (.505, .1), (.53, .09), (.53, 0)], 40, ALUM.but(dirt=.8), ax=(0, 0, 1), mod=lambda i, j, r: r * (1.05 if i % 5 < 2 and j in (1, 2) else 1)); b.box((0, 0, .535), (.36, .07, .07), .02, ALUM.but(dirt=.7))
    with b.at((1.02, 1.92, .0), Rot(-.5, -.1, 0)): b.ring((0, 0, 0), [(.34, -.3), (.33, .06), (.29, .1), (.24, .22), (.2, .28), (.195, .42), (.22, .44), (.22, .5), (.19, .52)], ALUM.but(dirt=.75), 34, vol=False)
    p, L = b.wire([(1.02, 2.06, .30), (1.03, 2.2, .56), (1.5, 2.36, .66), (2.5, 2.24, .42), (3.32, 1.5, .0), (3.62, .2, -.5), (3.66, -1.4, -.95), (3.3, -2.75, -1.35)], .235, RUBB, n=26, step=.06); clamp_(p, 4, .235); clamp_(p, 7, .235)
    b.wire([(2.95, 1.35, -.5), (2.98, 1.38, .1), (3.02, 1.42, .55)], .035, MACH.but(rust=.7), n=10); b.wire([(3.02, 1.42, .52), (3.03, 1.43, .62), (3.08, 1.50, .72), (3.03, 1.60, .74), (2.97, 1.52, .69), (3.02, 1.43, .62)], .014, MACH.but(rust=.5), n=7, step=.03)
    with b.at((-3.15, -1.72, -.25), Rot(.25, .3, 0)):   # the dynamo: a ribbed drum, a fan behind its pulley, slots with copper in them
        b.ring((0, 0, 0), [(.42, -.75), (.44, -.7), (.44, .06), (.41, .12), (.2, .16), (.18, .2), (.06, .2)], ALUM.but(dirt=.85), 44, mod=lambda i, j, r: r * (1.04 if i % 4 < 2 and j in (1, 2) else 1)); b.ring((0, 0, .2), [(.1, 0), (.33, .0), (.35, .02), (.35, .04), (.27, .08), (.27, .11), (.35, .15), (.35, .17), (.3, .18), (.12, .18), (.1, .21), (.05, .21)], RUSTY.but(rust=.7), 40); nut((0, 0, .43), (0, 0, 1), .11, .1, BOLT)
        for k in range(9): a = k * TAU / 9; b.box((math.cos(a) * .31, math.sin(a) * .31, .135), (.13, .045, .03), .01, Mt(0x050505, 0, .5, .9), rot=Rot(0, 0, a))
def floor():   # what closes the well, far down
    with b.at((0, 0, -3.62)): b.sheet(rrect(4.3, 3.0, .28), .06, Mt(0x070707, .3, .7, .9, .5), h=.3)

# ---------- the first layer
PL = dict(n=24, x0=-1.62, dx=.141, y=-.98, z=-.1)
def plates():
    b.node = 'plates'; steel = [Mt(0x6f706d, .5, .4, .42, .4), Mt(0x5d5a54, .7, .45, .5, .4), Mt(0x83847f, .3, .35, .36, .4)]
    for i in range(PL['n']):
        x = PL['x0'] + i * PL['dx']; b.id = 1 + i; tab = -.3 + .6 * ((i * 7) % 24) / 23; t = R.uniform(.011, .016); top = .30 + R.gauss(0, .008); q = [(-.42, -.26), (.42, -.26), (.42, top - .1), (.36, top - .03), (tab + .12, top - .02), (tab + .095, top + .055), (tab - .095, top + .055), (tab - .12, top - .02), (-.36, top - .03), (-.42, top - .1)]
        if i in (6, 17): q[2:4] = [(.42, top - .2), (.30, top - .14), (.31, top - .05)]   # a corner gone
        with b.at((x, PL['y'], PL['z']), A([[0, 0, 1], [0, 1, 0], [-1, 0, 0]]) @ Rot(0, 0, 0), 'x'):   # its face looks along x; its top toward the eye would hide the rest: it leans back
            b.sheet([(u, v) for u, v in q], t, steel[i % 3].but(rust=steel[i % 3].rust * R.uniform(.7, 1.3)), [circ(.26, -.02, .05, 14), circ(-.27, .05, .03, 10)] if i % 2 else [circ(-.2, -.05, .06, 14)], h=.11, fil=.005)
    b.id = 0; b.node = 'a'
    # the comb they stand in: two notched rails, end cheeks, a rod through
    L = PL['n'] * PL['dx'] + .1; cx = PL['x0'] + (PL['n'] - 1) * PL['dx'] / 2
    for dy, dz in ((-.27, .34), (-.27, -.36)):
        P = [(-L / 2, -.06)]; [P.extend([(-L / 2 + .05 + (i + .5) * PL['dx'] - .028, .055), (-L / 2 + .05 + (i + .5) * PL['dx'] - .016, -.01), (-L / 2 + .05 + (i + .5) * PL['dx'] + .016, -.01), (-L / 2 + .05 + (i + .5) * PL['dx'] + .028, .055)]) for i in range(PL['n'])]; P += [(L / 2, -.06)]
        with b.at((cx, PL['y'] + dy, PL['z'] + dz)): b.sheet(P, .05, MACH.but(c=0x5f5b54, rust=.6, dirt=.6), h=.3, fil=.006)
    for sg in (-1, 1):
        with b.at((cx + sg * (L / 2 + .04), PL['y'] - .05, PL['z']), Rot(0, pi / 2, 0), 'x'): b.sheet(rrect(.96, .62, .08), .07, CAST.but(rust=.7), [circ(-.3, .12, .05), circ(.3, .12, .05)], h=.16)
        b.bolt((cx + sg * (L / 2 + .09), PL['y'] - .1, PL['z'] + .1), .06, ax=(sg, 0, 0))
    b.lathe([(-L / 2 - .1, .022), (L / 2 + .1, .022)], 12, MACH.but(rough=.3), o=(cx, PL['y'] - .29, PL['z']))
SG = [(-1.5 + i * .2727, 1.02 + .02 * math.sin(i * 2.1), .02) for i in range(12)]
def tube(x, y, z, r, L, k, node, ends=True):   # a glass column with the lamp's drop in it (k: which lamp)
    b.node = node; b.lathe([(-L / 2, r), (L / 2, r)], 18, GLS, o=(x, y, z), ax=(0, 1, 0), vol=False); b.id = 300 + k; b.tag = lambda P: np.stack([(P[:, 1] - y) / L + .5, np.full(len(P), k)], 1); b.lathe([(-L / 2 + .01 + j * (L - .02) / 24, r * .62) for j in range(25)], 9, DROP, o=(x, y, z), ax=(0, 1, 0), vol=False); b.id = 0; b.tag = None
    if ends:
        for sg in (-1, 1): b.lathe([(sg * (L / 2 - r * .9), r * 1.05), (sg * (L / 2 - r * .9), r * 1.55), (sg * (L / 2 + r * .6), r * 1.6), (sg * (L / 2 + r * .9), r * 1.3), (sg * (L / 2 + r * 1.9), r * 1.25), (sg * (L / 2 + r * 2.1), r * .8)], 12, BRASS.but(dirt=.6), o=(x, y, z), ax=(0, 1, 0), vol=False)
def layer1():
    b.node = 'a'
    # at each side a bank of valves: springs, rockers on their shaft, a trough of old oil under them. They jump with the knocks, left and right
    for sg, ids in ((-1, (62, 61)), (1, (64, 63))):
        with b.at((sg * 1.55, .18, -.62)): b.sheet([(x + .01 * math.sin(9 * y), y) for x, y in rrect(1.12, 1.62, .12, n=4)], .16, CAST.but(dirt=.75), [circ(-.2 * sg, y, .06, 12) for y in (-.35, .32)], h=.12, fil=.02, bend=lambda u, v: .015 * np.sin(u * 7) * np.sin(v * 5))
        for i in range(4):
            y = -.42 + i * .39; k = ids[i // 2]; valve((sg * 1.80, y, -.60), .15, .40 + .02 * (i % 2), k); rocker((sg * 1.52, y + .0, -.13 + .025 * (i % 2)), 0 if sg < 0 else pi, .56, k) if sg > 0 else rocker((sg * 1.52, y, -.13 + .025 * (i % 2)), pi, .56, k)
            b.id = k; b.lathe([(-.62, .035), (-.02, .035), (.0, .045), (.03, .03), (.03, 0)], 12, MACH.but(rough=.28), o=(sg * 1.27, y, -.13), ax=(0, 0, 1)); b.id = 0
        b.lathe([(-.86, 0), (-.86, .06), (.86, .06), (.86, 0)], 20, MACH.but(rough=.25, rust=.3, dirt=.5), o=(sg * 1.52 + (.03 if sg > 0 else -.03) * -1, .165, -.15), ax=(0, 1, 0))
        for y in (-.62, .165, .95): b.box((sg * 1.52, y, -.38), (.24, .11, .46), .03, CAST.but(rust=.5)); b.bolt((sg * 1.52, y, -.15), .06)
        smear((sg * 1.5, .1, -.6), 60, .3, .022)
    # in the middle the mouths it breathes through, and the pipes that carry it down past each other into the dark
    for x, r in ((-.30, .165), (.34, .185)): throat((x, .50, -.06), r, .34)
    with b.at((.02, .50, -.10)): b.sheet(rrect(1.45, .66, .2, n=5), .12, ALUM.but(dirt=.8), [circ(-.32, 0, .2, 26), circ(.32, 0, .2, 26)], h=.12, fil=.02); [b.bolt((x, y, 0), .05) for x in (-.62, .62) for y in (-.2, .2)]; b.bolt((0, .22, 0), .04, sock=True); b.bolt((0, -.22, 0), .04, sock=True)
    for x0, x1, r in ((-.55, -1.05, .125), (-.18, -.42, .12), (.25, .42, .125), (.62, 1.05, .12)): b.wire([(x0, .52, -.18), (x0 * 1.1, .28, -.38), (x1, .02, -.74), (x1 * 1.05, -.28, -1.05), (x1 * 1.05, -.45, -1.5)], r, ALUM.but(dirt=.75, rust=.2), n=20, step=.05); flange((x1 * 1.03, -.12, -.86), (.95, 0, 0), .13, .06, ALUM, 2, .4)
    # what it burned went out this way: rusted through in places
    for x0, x1 in ((-1.15, -.75), (-.3, -.25), (.45, .35), (1.2, .8)): b.wire([(x0, -.62, -.95), (x0, -.66, -.62), (x1, -.60, -.5), (x1 + .12, -.56, -.62), (x1 + .3, -.62, -1.0)], .1, EXH, n=18, step=.05); flange((x0, -.63, -.86), (-.2, 0, 0), .1, .05, EXH, 2, 0)
    # six leads to six plugs, from a cap nobody has turned for thirty years
    b.ring((-.98, 1.30, -.34), [(.24, -.2), (.24, .02), (.225, .1), (.19, .16), (.1, .19), (0, .19)], Mt(0x17110e, 0, .5, .38), 36); b.ring((-.98, 1.30, -.34), [(.27, -.22), (.27, -.05), (.24, -.03)], CAST, 32, vol=False)
    LP = [((1.03, .98, -.22), (0, .25, 0)), ((1.13, .28, -.25), (0, .3, .2)), ((1.13, -.12, -.3), (.1, .3, 0)), ((-1.13, .30, -.25), (0, -.3, 0)), ((-1.13, -.10, -.3), (.1, -.3, 0)), ((.62, 1.18, -.35), (-.4, 0, 0))]
    for i, (o, r_) in enumerate(LP):
        plug(o, r_); d = Rot(*r_) @ A([0, 0, 1.]); e = A(o) + d * .42; t = i / 6 * TAU + .5; c0 = A([-.98 + math.cos(t) * .15, 1.30 + math.sin(t) * .13, -.19]); b.ring(c0, [(.05, -.02), (.05, .06), (.04, .075)], Mt(0x17110e, 0, .5, .4), 14, vol=False)
        if i != 2: lead([c0, c0 + [0, 0, .2], (c0 + e) / 2 + [R.gauss(0, .07), R.gauss(0, .07), .2], e + d * .16, e])
        else: lead([c0, c0 + [0, 0, .16], c0 + [.35, -.2, .15], c0 + [.75, -.62, .1], c0 + [.9, -.85, -.1]], boot=False)   # this one has come off
    # small pipes with their unions, bent round whatever was there first
    for P, r, m in (([(-2.1, -.55, -.1), (-1.9, -.62, .06), (-1.2, -.60, .05), (-.9, -.45, -.1), (-.75, .1, -.1), (-.72, .5, -.3)], .032, COP), ([(2.1, 1.25, -.2), (1.9, 1.25, .02), (1.1, 1.3, .0), (.95, 1.12, -.06), (.8, .75, -.12), (.72, .5, -.3)], .034, COP.but(c=0x6a5a48)), ([(-2.1, 1.2, -.3), (-1.75, 1.22, -.05), (-1.35, 1.28, -.08), (-1.2, 1.1, -.3), (-1.2, .8, -.8)], .045, MACH.but(rust=.7)), ([(2.15, -.6, -.3), (1.85, -.62, -.02), (1.3, -.62, -.08), (1.0, -.5, -.3), (.75, -.3, -.9)], .042, MACH.but(rust=.75)), ([(-.05, .15, -.4), (0, -.1, -.3), (.1, -.42, -.35), (.05, -.62, -.8)], .03, COP)): pipe(P, r, m)
    b.ring((.05, -.18, -.62), [(.17, -.4), (.17, .05), (.15, .09), (.1, .11), (.1, .17), (.07, .19), (0, .19)], ALUM.but(dirt=.85), 30); b.bolt((.05, -.18, -.44), .045)   # a float chamber
    for x, y, z in ((-2.05, -.35, -.3), (2.08, -.1, -.3), (-2.05, 1.38, -.32), (2.05, 1.4, -.32), (-1.0, 1.42, -.35), (.2, 1.42, -.35)): b.lathe([(-.6, .045), (.16, .045), (.17, .035), (.17, 0)], 14, BOLT, o=(x, y, z), ax=(0, 0, 1)); b.bolt((x, y, z), .075)
    # the sight glasses, in two drilled rails
    for k, (x, y, z) in enumerate(SG): tube(x, y, z + .06, .036, .52, k, 'a')
    b.node = 'a'
    for sg in (-1, 1): P = rrect(3.24, .13, .03); ctx = b.at((0, 1.02 + sg * .285, .04)); ctx.__enter__(); b.sheet(P, .1, MACH.but(c=0x4b4843, rust=.65, dirt=.6), h=.14); [b.bolt((x, 0, 0), .04, sock=True) for x in (-1.56, -.55, .55, 1.56)]; ctx.__exit__()
    # the bead that lights when it beeps: a small round glass in a brass collar
    BE = (2.02, 1.02, .02); b.ring(BE, [(.1, -.12), (.1, .02), (.085, .045), (.06, .045), (.055, .02)], BRASS, 24, vol=False); b.id = 330; b.ring(BE, [(.056, .0), (.052, .035), (.034, .058), (0, .066)], Mt(0x10264a, 0, .1, .08, 1.), 18, vol=False); b.id = 0
    # the seams the breath comes out of: a slot in a cast lip with a thin flap over it
    for i, (x, y, a) in enumerate(SEAM[:3]):
        with b.at((x, y, .0), Rot(0, 0, a), 'x'): b.sheet(rrect(.62, .26, .07), .12, CAST, [rrect(.44, .075, .03)], h=.1); b.id = 70 + i; b.sheet(rrect(.47, .1, .02, 0, .012), .008, MACH.but(rust=.4), h=.12, fil=.003); b.id = 0; [b.bolt((sg * .26, 0, 0), .03, washer=False) for sg in (-1, 1)]
    # what goes down into it: hoses with their clamps
    for P, r in (([(-2.30, 1.36, .10), (-2.26, 1.32, .34), (-2.08, .98, .36), (-1.98, .62, .06), (-1.96, .2, -.5), (-1.6, 0, -1.2)], .075), ([(2.52, -.24, .06), (2.48, -.25, .32), (2.24, -.33, .38), (2.04, -.44, .04), (1.98, -.5, -.6), (1.5, -.5, -1.3)], .085), ([(-.30, 1.70, .06), (-.28, 1.68, .28), (-.16, 1.48, .32), (-.05, 1.26, .1), (0, .95, -.4), (.05, .7, -1.2)], .06)): p, L = b.wire(P, r, RUBB, n=14, step=.05); b.ring((P[0][0], P[0][1], P[0][2] - .16), [(r * 1.9, 0), (r * 1.85, .07), (r * 1.2, .09), (r * .96, .1), (r * .96, .3)], BRASS.but(dirt=.7), 22, vol=False); clamp_(p, 4, r); clamp_(p, len(p) // 2, r)
def clamp_(p, i, r): t = unit(p[i + 1] - p[i - 1]); b.lathe([(-.03, r * 1.02), (-.03, r * 1.13), (.03, r * 1.13), (.03, r * 1.02)], 18, MACH.but(rust=.6), o=p[i], ax=t, vol=False); n = unit(np.cross(t, [0, 0, 1])); u = np.cross(n, t); u = u if u[2] > 0 else -u; b.bolt(p[i] + u * r * 1.12, .02, washer=False, ax=n)
SEAM = [(-.95, -.38, .1), (1.0, -.36, -.12), (2.1, .55, 1.5), (-.7, .75, .3), (.8, -.7, -.2), (-.45, .3, 0.), (.4, -.38, 0)]

# ---------- the second: the chain wheel. Its teeth are the ones the voice knows (CHAIN in src/hoodworks.js)
NT = 28; WR = .82; PI_ = 2 * WR * math.sin(pi / NT); W0 = (-.1, -.12, -1.55)
def wheel():
    b.node = 'wheel'; gone, loose = (9, 10, 23), (11, 17, 24); P = []; q = random.Random(5)
    for i in range(NT):
        a = i / NT * TAU; st = TAU / NT
        if i in gone: pr = [(-.42, .90), (-.3, .905 + q.uniform(0, .03)), (-.16, .925 + q.uniform(-.02, .04)), (-.02, .91 + q.uniform(-.02, .05)), (.12, .93 + q.uniform(-.02, .03)), (.28, .9)]
        else: s = q.gauss(0, .02) + (.07 if i in loose else 0); t = q.uniform(-.015, .01); pr = [(-.42, .925), (-.33, .905), (-.25, .925), (-.17 + s, .985), (-.10 + s, 1.055 + t), (-.045 + s, 1.09 + t), (.045 + s, 1.09 + t), (.10 + s, 1.055 + t), (.17 + s, .985), (.25, .925), (.33, .905)]
        P += [(math.cos(a + k * st) * r * WR, math.sin(a + k * st) * r * WR) for k, r in pr]
    slots = []
    for k in range(5): a0 = k * TAU / 5 + .2; w = .42; ro, ri = .70 * WR, .40 * WR; slots.append([(math.cos(a0 + t) * ro, math.sin(a0 + t) * ro) for t in np.linspace(-w, w, 9)] + [(math.cos(a0 + t) * ri, math.sin(a0 + t) * ri) for t in np.linspace(w * .72, -w * .72, 7)])
    with b.at((0, 0, .025)): b.sheet(P, .05, RUSTY.but(rust=.72, dirt=.35), slots + [circ(math.cos(k * TAU / 10) * .775 * WR, math.sin(k * TAU / 10) * .775 * WR, .022, 10) for k in range(10)], h=.055, fil=.006)
    b.ring((0, 0, .02), [(.29, 0), (.285, .03), (.24, .05), (.2, .055), (.19, .1), (.13, .115), (.12, .16), (.05, .17), (.045, .14), (0, .14)], CAST.but(dirt=.8, rust=.6), 44); [b.bolt((math.cos(k * TAU / 5 + .2 + .63) * .235, math.sin(k * TAU / 5 + .2 + .63) * .235, .05), .034) for k in range(5)]
    for k in range(3):   # a patch riveted on where it once broke
        a = 24.6 / NT * TAU + (k - 1) * .16; b.bolt((math.cos(a) * .7, math.sin(a) * .7, .035), .022, washer=False, sock=False)
    with b.at((math.cos(24.6 / NT * TAU) * .7, math.sin(24.6 / NT * TAU) * .7, .036), Rot(0, 0, 24.6 / NT * TAU + pi / 2)): b.sheet(rrect(.3, .1, .03), .014, MACH.but(rust=.7), h=.08, fil=.004)
    b.node = 'small'; n = 10; r0 = PI_ / 2 / math.sin(pi / n); Q = []
    for i in range(n): Q += [(math.cos((i + k) / n * TAU) * r * r0, math.sin((i + k) / n * TAU) * r * r0) for k, r in ((-.4, .78), (-.26, .76), (-.15, .95), (-.06, 1.24), (.06, 1.24), (.15, .95), (.26, .76))]
    with b.at((0, 0, .025)): b.sheet(Q, .05, RUSTY.but(rust=.7), [circ(math.cos(k * TAU / 4) * .16, math.sin(k * TAU / 4) * .16, .035, 10) for k in range(4)], h=.06, fil=.006)
    b.ring((0, 0, .02), [(.11, 0), (.1, .05), (.07, .06), (.06, .12), (0, .125)], MACH.but(rust=.5, dirt=.6), 22); return r0
def links():
    for nm, z, m in (('link0', .043, MACH.but(c=0x4a4845, rust=.42, dirt=.72, rough=.34)), ('link1', .062, MACH.but(c=0x8d8a84, rust=.40, dirt=.42, rough=.30))):
        b.node = nm; h = PI_ / 2
        for sg in (-1, 1):
            P = [(math.cos(a) * .068 + sx * h, math.sin(a) * .068) for sx, a0 in ((1, -pi / 2), (-1, pi / 2)) for a in np.linspace(a0, a0 + pi, 7)]; P = P[:7] + [(0, .05)] + P[7:] + [(0, -.05)]
            with b.at((0, 0, sg * z + (.008 if sg > 0 else .008))): b.sheet(P, .016, m, h=.08, fil=.004)
        for sx in (-1, 1): b.lathe([(-.05, .046), (.05, .046)], 14, MACH.but(rust=.5, dirt=.7), o=(sx * h, 0, 0), ax=(0, 0, 1), vol=False) if nm == 'link0' else b.lathe([(-.088, 0), (-.088, .024), (.08, .024), (.088, .018), (.088, 0)], 10, BOLT, o=(sx * h, 0, 0), ax=(0, 0, 1))
def belt(C):   # the line round circles, wound left: [(x, y, r)] in order; gives its length and a walker
    seg = []; n = len(C)
    for i in range(n):
        (x0, y0, r0), (x1, y1, r1) = C[i], C[(i + 1) % n]; d = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); g = a - math.acos((r0 - r1) / d); seg.append((g, (x0 + r0 * math.cos(g), y0 + r0 * math.sin(g)), (x1 + r1 * math.cos(g), y1 + r1 * math.sin(g))))
    L = 0
    for i in range(n): g0 = seg[i - 1][0]; g1 = seg[i][0]; L += ((g1 - g0) % TAU) * C[i][2] + math.dist(seg[i][1], seg[i][2])
    return L
def layer2(r0):
    C = [(W0[0], W0[1], WR), (1.42, .72, r0), (-1.3, .95, r0)]; lo, hi = 0., .5; want = math.ceil(belt(C) / PI_ / 2) * 2
    for _ in range(50):
        mid = (lo + hi) / 2; C[1] = (1.42 + mid * .6, .72 + mid * .5, r0)
        if belt(C) < want * PI_: lo = mid
        else: hi = mid
    b.node = 'b'
    # behind it a plate with windows, bearings, and cliffs of board at both sides
    with b.at((0, 0, -1.72)): b.sheet(rrect(3.9, 2.75, .2), .07, CAST.but(dirt=.75), [circ(W0[0], W0[1], .33, 36), rrect(.9, .5, .1, 1.1, -.72), rrect(.7, .55, .1, -1.35, -.7), rrect(1.1, .3, .08, .1, 1.05), circ(-.8, .55, .13, 20), circ(.75, .45, .16, 22), circ(1.7, .1, .1), circ(-1.7, .2, .12)], h=.16)
    for x, y, r in ((W0[0], W0[1], .33), (C[1][0], C[1][1], .15), (C[2][0], C[2][1], .15)): b.ring((x, y, -1.72), [(r * 1.18, 0), (r * 1.15, .06), (r * .8, .07), (r * .55, .05), (r * .42, .09), (.05, .09), (.05, .2)], MACH.but(rust=.55, dirt=.7), 36)
    for x, y in ((-1.75, 1.2), (1.75, 1.22), (-1.78, -1.2), (1.78, -1.2), (0, -1.25), (.62, 1.22), (-.7, 1.24), (.68, -.25)): b.bolt((x, y, -1.72), .075)
    # the camshaft over it, in its caps; gears that drove it; at the sides rods hanging, a finned barrel, pipes
    cam(-1.95, 1.95, 1.22, -1.32, .11, 9)
    for x in (-1.35, -.35, .55, 1.62): cap((x, 1.13, -1.22), .21)
    gear((1.92, -.12, -1.38), .40, 24, .1, RUSTY.but(rust=.75), .34, 5, .1); gear((1.50, .33, -1.62), .22, 13, .08, RUSTY.but(rust=.6), .4, 0, .0); gear((-1.86, -.02, -1.36), .34, 20, .1, RUSTY.but(rust=.8), .34, 4, .05)
    barrel((-1.72, -.98, -1.6), .30, .62, 9, CAST.but(rust=.55)); b.ring((-1.72, -.98, -1.0), [(.29, 0), (.28, .02), (.07, .03), (.06, .07), (0, .07)], ALUM, 32)
    barrel((1.78, -1.05, -1.6), .28, .55, 8, CAST.but(rust=.65)); b.ring((1.78, -1.05, -1.07), [(.27, 0), (.26, .02), (0, .03)], ALUM, 32)
    for y in (.45, .78): rod((-1.98, y), (-1.45, y + .1), .10, .055, -1.25 - (y - .45) * .5)
    for P, r, m in (([(-1.3, -1.3, -1.5), (-1.1, -1.2, -1.2), (-.4, -1.16, -1.15), (.3, -1.2, -1.2), (.55, -1.05, -1.4), (.7, -.8, -1.75)], .055, COP.but(dirt=.55)), ([(1.95, 1.0, -1.2), (1.98, .7, -1.05), (1.95, .4, -1.05), (2.0, .2, -1.2)], .04, COP), ([(-1.0, -1.35, -1.6), (-.6, -1.32, -1.3), (.6, -1.33, -1.28), (1.3, -1.3, -1.3), (1.42, -1.2, -1.6)], .075, MACH.but(rust=.7)), ([(-2.0, 1.1, -1.7), (-2.02, 1.0, -1.2), (-2.0, .3, -1.1), (-2.05, -.4, -1.15), (-2.0, -.6, -1.5)], .045, MACH.but(rust=.6))): pipe(P, r, m)
    smear((W0[0], W0[1], -1.64), 90, .4, .024); smear((1.8, -.1, -1.42), 30, .2, .02); smear((-1.3, .95, -1.6), 30, .2, .022)
    # the block's lung: folds of rubber in a steel hoop, low down; it moves with the pump and the thud
    b.node = 'b'; X = (1.12, -.74, -1.78); b.ring(X, [(.34, -.2), (.34, .05), (.31, .09), (.27, .08)], MACH.but(rust=.7), 40, vol=False); b.id = 60; b.tag = lambda P: np.stack([np.clip(1 - np.hypot(P[:, 0] - X[0], P[:, 1] - X[1]) / .28, 0, 1), P[:, 0] * 0], 1); b.ring(X, [(.275, .04), (.255, .085), (.225, .03), (.195, .10), (.165, .045), (.135, .115), (.11, .07), (.1, .13), (.04, .14), (0, .14)], RUBB.but(dirt=.7), 44, vol=False); b.bolt((X[0], X[1], X[2] + .14), .035); b.id = 0; b.tag = None
    # a dynamo's windings, black with varnish, seen past the wheel's rim
    X = (-1.35, -.7, -1.78); b.ring(X, [(.33, -.1), (.33, .02), (.13, .02), (.13, -.1)], DCAST, 36, vol=False)
    for k in range(9):
        a = k / 9 * TAU; e = A([math.cos(a), math.sin(a), 0]); t = A([-e[1], e[0], 0]); [b.wire([A(X) + e * .17 + t * w_ + [0, 0, .02], A(X) + e * .17 + t * w_ * .8 + [0, 0, .07], A(X) + e * .29 + t * w_ * .9 + [0, 0, .075], A(X) + e * .3 + t * w_ + [0, 0, .02]], .012, COP.but(c=0x4a2a1c, rough=.3, dirt=.5), n=4, step=.04) for w_ in (-.045, -.02, .005, .03, .05)]
    for P, r in (([(-2.1, .3, -.9), (-1.6, .1, -1.2), (-1.05, -.1, -1.75), (-.9, -.3, -2.2)], .06), ([(2.1, -.4, -.9), (1.7, -.25, -1.25), (1.2, -.1, -1.7), (1.1, .1, -2.2)], .07)): p, L = b.wire(P, r, RUBB, n=12); clamp_(p, 6, r)
    return C, want
# ---------- the third, right inside: twelve columns, two bars across them, four pins in each
CO = [(-.66 + i * .12, 0., -2.98) for i in range(12)]; PN = [((-.54 + (i % 4) * .36 + (.12 if i > 3 else 0), .27 if i < 4 else -.27, -2.80)) for i in range(8)]
def layer3():
    for k, (x, y, z) in enumerate(CO): tube(x, y, z, .027, .92, k, 'c')
    b.node = 'c'
    for sg in (-1, 1):
        for q, (yy, m) in enumerate(((.5, MACH.but(c=0x46423c, rust=.7, dirt=.7)),)):
            with b.at((0, sg * yy, -2.95)): b.sheet(rrect(1.72, .13, .03), .13, m, h=.09); [b.bolt((x, 0, 0), .032) for x in (-.79, .79)]
        with b.at((0, sg * .27, -2.86)): b.sheet(rrect(1.7, .19, .05), .055, MACH.but(c=0x6a665e, rust=.55, dirt=.5), h=.06, fil=.006); [b.bolt((x, 0, 0), .03, sock=True) for x in (-.79, .79)]
    for i, (x, y, z) in enumerate(PN): b.ring((x, y, -2.86), [(.052, 0), (.052, .02), (.046, .03), (.034, .03), (.03, .0)], BRASS, 22, vol=False)
    with b.at((0, 0, -3.2)): b.sheet(rrect(2.6, 2.1, .2), .08, CAST.but(dirt=.8), [circ(x, y, .07, 16) for x in (-.6, -.2, .2, .6) for y in (-.12, .14)] + [circ(-.42, .0, .05, 12), circ(.42, 0, .05, 12)], h=.09, fil=.014, bend=lambda u, v: .02 * np.sin(u * 6) * np.sin(v * 7) + .03 * (np.abs(np.sin(u * 5.2)) > .93))
    # the crank's webs at each side, rods on their pins, the caps that hold them
    for sg in (-1, 1):
        rod((sg * 1.12, -.12), (sg * .90, .62), .15, .07, -2.86); b.ring((sg * 1.16, .56, -3.0), [(.24, -.1), (.24, .08), (.22, .1), (.1, .1), (.09, .16), (0, .165)], CAST.but(rust=.6), 34); cap((sg * 1.1, -.62, -2.92), .2, sg * .3); gear((sg * 1.02, .12 - .0, -3.05), .27, 18, .07, RUSTY.but(rust=.6), .4, 0, .1)
        spring((sg * .90, -.40, -3.0), .06, .3, 6, .011); spring((sg * .86, .28, -3.05), .05, .28, 7, .009)
    for i in range(5): x = -.62 + i * .31; b.lathe([(-.3, .038), (.1, .038), (.12, .03), (.12, 0)], 14, MACH.but(rough=.3, dirt=.5), o=(x, .72, -2.95), ax=(0, 0, 1)); nut((x, .72, -2.92), (0, 0, 1), .06, .07, BOLT); b.lathe([(-.3, .034), (.06, .034), (.08, .026), (.08, 0)], 14, MACH.but(rough=.3, dirt=.5), o=(x + .1, -.72, -2.95), ax=(0, 0, 1)); nut((x + .1, -.72, -2.93), (0, 0, 1), .055, .07, BOLT)
    for P, r, m in (([(-.95, .85, -3.1), (-.86, .62, -2.86), (-.80, .2, -2.80), (-.84, -.3, -2.82), (-.95, -.7, -3.1)], .022, COP), ([(.95, .85, -3.1), (.82, .6, -2.84), (.80, .0, -2.79), (.82, -.5, -2.84), (.95, -.8, -3.1)], .025, COP.but(c=0x6a5a48)), ([(-.8, -.62, -3.05), (-.4, -.60, -2.84), (.3, -.61, -2.82), (.75, -.58, -3.05)], .02, MACH.but(rust=.5)), ([(-.8, .62, -3.05), (-.3, .605, -2.84), (.4, .61, -2.82), (.75, .60, -3.05)], .02, COP)): pipe(P, r, m, step=.03)
    smear((0, 0, -3.18), 120, .5, .014); smear((-1.1, -.1, -2.84), 25, .1, .012); smear((1.1, -.1, -2.84), 25, .1, .012)
    b.node = 'pins'
    for i, (x, y, z) in enumerate(PN): b.id = 40 + i; b.ring((x, y, z), [(.0285, -.2), (.0285, .0), (.044, .004), (.047, .012), (.047, .05), (.042, .06), (.018, .062), (.014, .054), (0, .054)], MACH.but(rough=.3, rust=.2, dirt=.35), 26, mod=lambda i_, j, r: r * (1 + (.045 if i_ % 2 else 0)) if 2 < j < 5 else r)
    b.id = 0

# ---------- the wires that carry what sets off what, one for every pair, in each layer; and others that carry nothing
KIND = ['thud', 'pump', 'tick', 'pulse', 'dots', 'bed', 'wet', 'knock', 'cut', 'static', 'dash', 'puff', 'beep', 'steam']
PAIR = [('steam', 'wet'), ('steam', 'knock'), ('steam', 'pulse'), ('thud', 'steam'), ('thud', 'puff'), ('thud', 'cut'), ('thud', 'pulse'), ('thud', 'dots'), ('pump', 'puff'), ('pump', 'steam'), ('pump', 'knock'), ('pump', 'tick'), ('tick', 'pulse'), ('tick', 'knock'), ('pulse', 'wet'), ('pulse', 'tick'), ('pulse', 'beep'), ('pulse', 'knock'), ('dots', 'pulse'), ('dots', 'beep'), ('bed', 'wet'), ('bed', 'knock'), ('wet', 'bed'), ('wet', 'pulse'), ('wet', 'knock'), ('wet', 'tick'), ('knock', 'puff'), ('knock', 'wet'), ('knock', 'cut'), ('knock', 'tick'), ('knock', 'pulse'), ('cut', 'static'), ('cut', 'knock'), ('cut', 'dash'), ('cut', 'pulse'), ('static', 'cut'), ('static', 'steam'), ('static', 'dash'), ('dash', 'cut'), ('dash', 'wet'), ('dash', 'beep'), ('dash', 'knock'), ('dash', 'pulse'), ('puff', 'pulse'), ('puff', 'knock'), ('beep', 'thud'), ('beep', 'dots')]
WHERE = [dict(thud=(.1, -.62, -.62), pump=(.5, -.5, -.66), tick=(-1.27, -.2, -.1), pulse=(-.3, .74, -.02), dots=(-.98, 1.22, -.1), bed=(.15, .5, -.55), wet=(-.55, .15, -.6), knock=(-2.3, .85, .1), cut=(1.2, .30, .05), static=(1.2, -.1, .0), dash=(1.1, .95, .05), puff=(-.95, -.22, .04), beep=(1.88, .98, .06), steam=(1.0, -.2, .04)),
         dict(thud=(.95, -.55, -1.55), pump=(1.3, -.5, -1.6), tick=(-1.05, .75, -1.5), pulse=(-.75, .55, -1.62), dots=(-1.6, .35, -1.1), bed=(.8, .5, -1.6), wet=(.1, .98, -1.6), knock=(1.62, .05, -1.5), cut=(1.75, .55, -1.0), static=(1.7, -.35, -1.0), dash=(-1.7, -.4, -1.0), puff=(-.7, -1.1, -1.05), beep=(-1.75, .9, -1.15), steam=(.75, -1.15, -1.05)),
         dict(thud=(.8, -.62, -2.8), pump=(.3, -.66, -2.78), tick=(-.72, .4, -2.84), pulse=(.72, .4, -2.84), dots=(-.95, .3, -2.75), bed=(-.95, -.3, -2.75), wet=(.95, .0, -2.76), knock=(-.4, -.7, -2.76), cut=(.92, .5, -2.75), static=(-.92, .62, -2.76), dash=(.3, .7, -2.78), puff=(-.8, -.6, -2.76), beep=(.95, -.45, -2.75), steam=(-.35, .72, -2.76))]
LOOM = [(0, .16, 1.22, .66, -.16), (0, -.05, 1.28, 1.02, -1.36), (0, 0, .86, .60, -2.72)]
def wires():
    W = []; cols = [Mt(0x141414, 0, .5, .7), Mt(0x1b1a18, 0, .6, .8), Mt(0x2a2826, 0, .5, .6), Mt(0x8d8674, 0, .6, .75), Mt(0x101113, 0, .4, .45), Mt(0x4a1411, 0, .6, .7), Mt(0x59564c, 0, .6, .8)]
    for l in range(3):
        b.node = 'w' + 'abc'[l]; sc = (1, .9, .55)[l]; r0 = (.017, .015, .0085)[l]
        ALLP = []
        for i, (p, q) in enumerate(PAIR):
            j = lambda k: A([R.gauss(0, k), R.gauss(0, k), R.gauss(0, k * .5)]) * sc; P, Q = A(WHERE[l][p]) + j(.05), A(WHERE[l][q]) + j(.05); cx, cy, ex, ey, ez = LOOM[l]; a0, a1 = [math.atan2((v[1] - cy) / ey, (v[0] - cx) / ex) for v in (P, Q)]; d = (a1 - a0 + pi) % TAU - pi; m = max(1, int(abs(d) / .55)); via = []
            for k in range(1, m + 1): a = a0 + d * k / (m + 1); via.append(A([cx + math.cos(a) * ex, cy + math.sin(a) * ey, ez + .04 * math.sin(a * 3)]) + j(.055))
            up = A([0, 0, 1.]) * sc; path = [P - up * .1, P + up * .05 + j(.02)] + [v + up * R.uniform(0, .10) - A([0, R.uniform(0, .06), 0]) * sc for v in via] + [Q + up * .05 + j(.02), Q - up * .1]; pp, L = b.wire(path, r0 * R.uniform(.8, 1.35), R.choice(cols), id=100 + l * 50 + i, n=6, step=.045 * sc)
            ALLP += list(pp[::2])
            for e, d in ((pp[2], pp[4] - pp[2]), (pp[-3], pp[-5] - pp[-3])): b.lathe([(0, r0 * 2.0), (r0 * 5, r0 * 1.9), (r0 * 6.5, r0 * 1.2)], 8, TIN, o=e, ax=unit(d), vol=False)
            k = np.linspace(0, len(pp) - 1, 14).astype(int); W.append([l, p, q, round(L / 10, 4), [[round(float(v) / 10, 4) for v in pp[n]] for n in k]])
        tr = [(cx + math.cos(a) * ex, cy + math.sin(a) * ey, ez) for cx, cy, ex, ey, ez in [LOOM[l]] for a in np.linspace(.3, 6.0, 8)]
        for i in range((22, 20, 14)[l]):   # the ones that only go down into the dark
            t = A(R.choice(tr)); a = R.uniform(0, TAU); d = A([-t[1] * .8, t[0] * .8, 0]); d = d / max(.01, np.linalg.norm(d)) * R.uniform(.3, .75) * sc; j = lambda k: A([R.gauss(0, k), R.gauss(0, k), R.gauss(0, k * .6)]) * sc; b.wire([t + d - A([0, 0, .35]) * sc, t + d * .6 + j(.06), t + j(.05), t - d * .5 + j(.08) + A([0, 0, .04]) * sc, t - d * .9 - A([0, 0, .4]) * sc], r0 * R.uniform(.5, 1.), R.choice(cols), n=5, step=.06 * sc)
        for t in tr:   # tied where they run together
            near = A([q for q in ALLP if np.linalg.norm(A(q) - A(t)) < .19 * sc]); c = near.mean(0) if len(near) else None
            if c is not None: rr = float(np.quantile(np.linalg.norm(near - c, axis=1), .8)) + r0 * 1.3; b.lathe([(-.022 * sc, rr * .92), (-.02 * sc, rr * 1.08), (.02 * sc, rr * 1.08), (.022 * sc, rr * .92)], 16, BLK, o=c, ax=(-t[1], t[0], 0), vol=False)
    return W

# ---------- the looper's bracket, and what is pressed on it
def looper():
    b.node = 'loop'; W, H = 1.02, .5; b.sheet(rrect(W, H, .05, n=4), .035, MACH.but(c=0x5b5853, rust=.75, dirt=.55), [circ(-.33, .03, .062, 20), circ(-.07, .03, .062, 20), circ(.32, .03, .098, 26)], h=.06, fil=.007)
    for sg in (-1, 1): b.sweep([(-W / 2 + .04, sg * H / 2, -.017), (W / 2 - .04, sg * H / 2, -.017)], [(-.014, -.12), (.014, -.12), (.014, .018), (-.014, .018)], MACH.but(c=0x55524c, rust=.85, dirt=.6), up=(0, 0, 1))
    for x, y in ((-.46, .2), (.46, .2), (-.46, -.2), (.46, -.2)): b.bolt((x, y, 0), .024, sock=x * y > 0)
    for x in (-.33, -.07): b.ring((x, .03, 0), [(.095, 0), (.095, .01), (.062, .012)], MACH, 26, vol=False); b.lathe([(.01, .072), (.045, .072), (.052, .062), (.052, .05)], 6, BOLT.but(rough=.35, rust=.3), o=(x, .03, 0), ax=(0, 0, 1), ang=20, vol=False); b.ring((x, .03, 0), [(.05, -.05), (.05, .06), (.044, .068), (.03, .062), (.028, .02)], MACH.but(rough=.3), 24, vol=False)
    b.ring((.32, .03, 0), [(.135, 0), (.135, .02), (.125, .055), (.105, .06), (.097, .05), (.095, -.05)], CAST.but(rust=.7), 34, vol=False)
    for x, k in ((-.33, 331), (-.07, 332)): b.ring((x, .175, 0), [(.034, 0), (.034, .012), (.027, .018), (.023, .012)], BRASS, 16, vol=False); b.id = k; b.ring((x, .175, 0), [(.024, .008), (.02, .02), (.01, .027), (0, .029)], Mt(0x0f1c36 if k == 331 else 0x3a0a07, 0, .1, .12, 1.), 14, vol=False); b.id = 0
    # its arm: two flat links with a wing nut at each joint
    for (x0, y0, z0), (x1, y1, z1) in (((-.3, -.1, -.07), (-.75, -.55, -.1)), ((-.75, -.55, -.13), (-1.5, -.6, -.16))):
        d = A([x1 - x0, y1 - y0]); L = np.linalg.norm(d)
        with b.at(((x0 + x1) / 2, (y0 + y1) / 2, z0), Rot(0, 0, math.atan2(d[1], d[0]))): b.sheet(rrect(L + .14, .12, .055, n=5), .03, MACH.but(c=0x4c4943, rust=.85), [rrect(L * .5, .035, .015)], h=.08, fil=.006); b.bolt((L / 2, 0, 0), .04)
    b.node = 'bat'; b.lathe([(0, .024), (.06, .021), (.17, .033), (.2, .036), (.22, .032), (.232, .016), (.234, 0)], 18, MACH.but(rough=.24, rust=.15, dirt=.3), ax=(0, 0, 1)); b.node = 'push'; b.ring((0, 0, 0), [(.088, -.05), (.088, .018), (.08, .028), (.05, .024), (0, .022)], Mt(0x1a1a19, 0, .5, .5), 28)

# ---------- what it stands in: the car's own bay, and the underside of the bonnet. Drawn where they are in the car, in decimetres (across, up, back), and turned into the machine's own space
SEAT = dict(at=(0, .66, -1.5), tilt=math.radians(35), scale=1.3); PAINT = Mt(0x5d5341, .5, .75, .6, .5); FELT = Mt(0x16130f, 0, .8, .97); POLY = Mt(0x8f8560, 0, .6, .5)
_c, _s = math.cos(SEAT['tilt']), math.sin(SEAT['tilt']); MC = A([[-1, 0, 0], [0, _s, _c], [0, _c, -_s]]) / SEAT['scale']; MO = -(MC @ (A(SEAT['at']) * 10))   # from the car to the machine
def wall(o, u, v):   # a sheet standing in the car: its own across and up
    u, v = unit(A(u, float)), unit(A(v, float)); return b.at(o, np.stack([u, v, np.cross(u, v)], 1))
def tub(o, w, h, d, m, r=.3): b.box(o, (w, h, d), r, m)
def bay():
    b.node = 'bay'
    with b.at(MO, MC):
        rib = lambda u, v: .10 * ss(.35, .15, np.abs(np.mod(u, 2.6) - 1.3)) * ss(-2.2, -1.6, v) * ss(2.3, 1.7, v) + .05 * np.sin(u * .9) * np.sin(v * 1.1)
        for sg in (-1, 1):   # the inner wings, their ribs, the hump over each wheel, the folded ledge along the top with its bolts
            with wall((sg * 6.95, 5.1, -15.7), (0, 0, sg), (0, 1, 0)): b.sheet([(-5.3, -2.7), (5.3, -2.7), (5.3, 2.9), (-5.3, 2.35)], .06, PAINT, [circ(3.2, 1.2, .33, 22), circ(-3.6, 1.0, .22, 18), circ(-2.7, 1.25, .12, 12), circ(.4, 1.7, .16, 14)], h=.3, fil=.02, bend=rib)
            b.lathe([(-.9, 2.5), (.2, 2.45), (.75, 2.15), (1.05, 1.6), (1.12, .9), (1.1, 0)], 44, PAINT.but(dirt=.95), o=(sg * 7.0, 3.2, -13.7), ax=(-sg, .25, 0))
            b.sweep([(sg * 6.8, 7.72, -20.9), (sg * 6.75, 8.05, -16), (sg * 6.72, 8.38, -10.6)], [(-.36, -.03), (.36, -.03), (.36, .03), (.30, .03), (-.30, .03), (-.36, .03)], PAINT, up=(0, 1, 0))
            for i in range(9): z = -20.4 + i * 1.15; b.bolt((sg * 6.75, 7.78 + .057 * (z + 20.9), z), .10, ax=(0, 1, 0))
        # the bulkhead, pressed and tarred, with what goes through it
        with wall((0, 5.3, -10.35), (-1, 0, 0), (0, 1, 0)):
            b.sheet([(-6.9, -3.1), (6.9, -3.1), (6.9, 3.0), (3.4, 3.15), (-3.4, 3.15), (-6.9, 3.0)], .07, PAINT, [circ(-4.2, 1.4, .3, 20), circ(3.1, 1.9, .24, 18), circ(4.9, .4, .4, 24), circ(-1.7, 2.3, .15, 14)], h=.28, fil=.02, bend=lambda u, v: .16 * ss(.5, .3, np.abs(np.abs(u) - 2.2)) * ss(2.4, 1.9, np.abs(v)) + .04 * np.sin(u * 1.7 + v))
            with b.at((-.2, .3, .12)): b.sheet([(-2.9, -2.6), (2.8, -2.5), (2.95, 1.2), (1.9, 1.45), (1.6, .9), (.3, 1.5), (-2.7, 1.4)], .14, FELT, h=.2, fil=.05, bend=lambda u, v: .07 * np.sin(u * 2.3) * np.sin(v * 1.9) + .05 * np.sin(u * 5 + v * 3))
            for x, y, r in ((-4.2, 1.4, .3), (3.1, 1.9, .24), (4.9, .4, .4)): b.ring((x, y, 0), [(r * 1.35, -.02), (r * 1.4, .1), (r * 1.1, .2), (r * .8, .2), (r * .75, .05)], RUBB, 26, vol=False)
            for x, y in ((-6.3, 2.4), (6.3, 2.4), (-6.3, -.6), (6.3, -.6), (0, 2.8), (-3.2, -1.6), (3.4, -1.4)): b.bolt((x, y, .05), .11)
            # the brake's cylinder with its reservoir, a motor that moved the wipers
            b.lathe([(0, .95), (.25, .98), (.5, .9), (.75, .45), (.8, .3), (2.1, .3), (2.15, .24), (2.4, .22), (2.42, 0)], 40, DCAST.but(rust=.75), o=(-5.0, 1.0, .1), ax=(0, 0, 1)); tub((-5.0, 1.62, 1.55), .8, .65, 1.2, POLY, .12); b.lathe([(0, .3), (.22, .3), (.26, .25), (.26, 0)], 26, BLK, o=(-5.0, 1.94, 1.55), ax=(0, 1, 0), mod=lambda i, j, r: r * (1.05 if i % 3 == 0 and j < 2 else 1))
            b.lathe([(0, .5), (.1, .52), (1.2, .52), (1.3, .42), (1.32, .12), (1.5, .1), (1.5, 0)], 34, ALUM.but(rust=.5, dirt=.9), o=(4.6, 2.2, .75), ax=(-1, 0, 0)); tub((4.9, 2.2, .35), .9, .9, .5, DCAST, .1)
        # the front: the panel the lock is in, the radiator behind it with its cap, its fins furred with dirt
        b.sweep([(-6.9, 7.45, -20.75), (-3.5, 7.55, -21.0), (0, 7.58, -21.05), (3.5, 7.55, -21.0), (6.9, 7.45, -20.75)], [(-.5, -.05), (.45, -.05), (.5, -.6), (.42, -.6), (.38, .02), (-.5, .02)], PAINT, up=(0, 1, 0))
        for x in (-6.2, -4.4, -2.4, 2.4, 4.4, 6.2): b.bolt((x, 7.58, -20.9), .11, ax=(0, 1, 0))
        tub((0, 7.7, -20.9), .9, .1, .7, MACH.but(rust=.8), .03); b.sweep([(-.2, 7.75, -21.0), (-.2, 8.0, -21.0), (.0, 8.1, -21.0), (.2, 8.0, -21.0), (.2, 7.75, -21.0)], [(.05 * math.cos(a), .05 * math.sin(a)) for a in np.arange(8) * TAU / 8], MACH.but(rust=.7), ang=60)
        b.sweep([(-4.7, 6.75, -19.75), (-4.4, 6.85, -19.75), (4.4, 6.85, -19.75), (4.7, 6.75, -19.75)], [(.48 * math.copysign(abs(math.cos(a)) ** .6, math.cos(a)), .42 * math.copysign(abs(math.sin(a)) ** .6, math.sin(a))) for a in np.arange(18) * TAU / 18], BRASS.but(c=0x2b2722, rust=.35, dirt=.9), up=(0, 1, 0), ang=60)
        with wall((0, 4.5, -19.35), (1, 0, 0), (0, 1, 0)): b.sheet([(-4.6, -2.2), (4.6, -2.2), (4.6, 2.0), (-4.6, 2.0)], .7, Mt(0x23211e, .3, .9, .85, .5), h=.12 if not QUICK else .3, fil=.01, bend=lambda u, v: .035 * np.sin(u * 26) + .03 * np.abs(np.sin(v * 7)))
        for x in (-4.75, 4.75): b.box((x, 4.5, -19.6), (.16, 4.7, .95), .03, PAINT.but(rust=.7))
        b.lathe([(0, .36), (.3, .36), (.32, .55), (.36, .57), (.48, .57), (.52, .5), (.56, .2), (.56, 0)], 34, MACH.but(rust=.55), o=(-2.7, 7.15, -19.75), ax=(0, 1, 0), mod=lambda i, j, r: r * (1.07 if i % 17 < 4 and j in (2, 3, 4) else 1))
        # a floor of old dirt so that no ground is seen, and the beam that crosses it
        with wall((0, 2.35, -15.6), (1, 0, 0), (0, 0, -1)): b.sheet([(-7, -5.4), (7, -5.4), (7, 5.4), (-7, 5.4)], .05, Mt(0x15120e, .4, 1., .95, .5), h=.4, bend=lambda u, v: .12 * np.sin(u * 1.1 + v) + .1 * np.sin(v * 2.3 - u * .6))
        b.sweep([(-6.9, 3.2, -14.6), (-4, 2.9, -14.6), (4, 2.9, -14.6), (6.9, 3.2, -14.6)], [(-.7, -.35), (.7, -.35), (.7, .35), (-.7, .35)], IRON.but(rust=.8, dirt=.9), up=(0, 1, 0))
        # the battery, its clamps furred white and green, its cables; the washer's bottle gone yellow
        X = (5.45, 5.9, -18.0); tub(X, 1.75, 1.75, 2.5, BLK.but(dirt=.75, rough=.65), .1); tub((X[0], X[1] + .92, X[2]), 1.82, .12, 2.56, BLK.but(dirt=.8), .05)
        for i in range(6): b.lathe([(0, .17), (.06, .17), (.09, .14), (.09, 0)], 18, BLK.but(c=0x3a1512), o=(X[0] + .35, X[1] + .97, X[2] - 1.0 + i * .4), ax=(0, 1, 0))
        for k, z in enumerate((-.95, .95)):
            q = A([X[0] - .5, X[1] + .97, X[2] + z]); b.lathe([(0, .16), (.24, .14), (.27, .11), (.27, 0)], 18, TIN, o=q, ax=(0, 1, 0)); b.lathe([(.05, .17), (.05, .28), (.19, .28), (.19, .16)], 20, MACH.but(rust=.5), o=q, ax=(0, 1, 0), vol=False); b.box(q + [-.32, .12, 0], (.4, .14, .22), .03, MACH.but(rust=.6)); b.bolt(q + [-.36, .2, 0], .07, ax=(0, 1, 0))
            cr = Mt(0x8f9c92 if k else 0xa8a698, 0, .3, .95); PP = [q + [R.gauss(0, .16), .05 + R.uniform(0, .16), R.gauss(0, .16)] for _ in range(70)]
            for w in PP: b.lathe([(-.035, 0), (-.02, .035), (.02, .038), (.045, 0)], 6, cr.but(rough=.95), o=w, ax=(R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1) + .01), vol=False)
            b.wire([q + [-.5, .12, 0], q + [-1.0, .2, .1], q + [-1.35, -.4, .4], q + [-1.5, -1.6, .9], q + [-1.2, -3.2, 1.2]], .13, Mt(0x3a0d0a if k else 0x121212, 0, .7, .7), n=14, step=.12)
        X = (-5.5, 5.8, -18.2); tub(X, 1.7, 2.3, 2.1, POLY, .28); b.lathe([(0, .4), (.35, .4), (.36, .5), (.6, .5), (.66, .42), (.66, 0)], 30, BLK, o=(X[0], X[1] + 1.1, X[2] + .3), ax=(0, 1, 0), mod=lambda i, j, r: r * (1.05 if i % 3 == 0 and j in (2, 3) else 1)); b.wire([(X[0] + .5, X[1] - .8, X[2] + 1.0), (X[0] + .6, X[1] - .2, X[2] + 2.0), (X[0] - .6, 7.4, -13.5), (X[0] - .3, 7.6, -10.6)], .055, Mt(0x4a4a40, 0, .5, .4), n=8, step=.1)
        # a loom along each wing, tied to it, branches dropping off; two hoses from the bulkhead to the block; a cable for the throttle
        for sg in (-1, 1):
            base = [(sg * 6.55, 7.25, -20.4), (sg * 6.6, 7.35, -17.0), (sg * 6.5, 7.5, -13.8), (sg * 6.3, 7.45, -11.2), (sg * 5.2, 7.3, -10.5)]
            for i in range(11): j = lambda k: A([R.gauss(0, k), R.gauss(0, k), 0]); b.wire([A(p) + j(.09) for p in base], R.uniform(.03, .055), R.choice([Mt(0x141414, 0, .7, .7), Mt(0x211d19, 0, .8, .8), Mt(0x54160f, 0, .6, .7), Mt(0x6f6752, 0, .7, .8), Mt(0x1b2a20, 0, .7, .7)]), n=6, step=.22)
            for t in (.12, .33, .55, .78): k = t * 4; i = int(k); q = A(base[i]) * (1 - k + i) + A(base[i + 1]) * (k - i); b.lathe([(-.12, .2), (-.1, .25), (.1, .25), (.12, .2)], 16, BLK, o=q, ax=(0, .05, 1), vol=False); b.box(q + [sg * .22, 0, 0], (.3, .08, .2), .02, MACH.but(rust=.7))
            for i in range(5): z = -19 + i * 1.7; b.wire([(sg * 6.55, 7.3, z), (sg * 6.2, 6.9, z + .2), (sg * R.uniform(5.2, 6.2), 5.2, z + .5), (sg * R.uniform(4.6, 6.0), 3.0, z + .3)], R.uniform(.035, .06), Mt(0x161513, 0, .8, .8), n=6, step=.16)
        for x, r in ((-2.6, .26), (-1.7, .22)): p, L = b.wire([(x, 7.2, -10.45), (x, 7.5, -10.9), (x + .3, 7.5, -11.8), (x + .6, 6.3, -12.3), (x + .8, 4.5, -12.3)], r, RUBB, n=18, step=.12); clamp_(p, 3, r); clamp_(p, len(p) // 2, r)
        # what the bonnet leaned on when somebody held it up
        b.wire([(6.45, 7.75, -20.6), (6.4, 7.9, -20.2), (6.3, 8.0, -14.4), (6.1, 7.95, -14.1)], .06, MACH.but(rust=.8), n=10, step=.2)
        smear_ = [(R.uniform(-6, 6), R.uniform(-20, -11)) for _ in range(260)]
        for x, z in smear_:   # leaves and grit of thirty autumns, lying where they fell
            a = R.uniform(0, 6); l = R.uniform(.12, .34); c, s_ = math.cos(a), math.sin(a); y = 2.55 + R.uniform(0, .1); w = l * R.uniform(.35, .6); m = Mt(R.choice([0x2a1c10, 0x35260f, 0x1c140c, 0x40321c]), 0, .6, .9); q = [(-l, 0, 0), (-l * .3, w, .07), (l * .5, w * .8, .03), (l, 0, .12), (l * .5, -w * .8, .05), (-l * .3, -w, .02)]; P = [(x + u * c - v * s_, y + h, z + u * s_ + v * c) for u, v, h in q]; b.raw(P, [(0, 1, 0)] * 6, [(0, 1, 5), (1, 2, 5), (2, 4, 5), (2, 3, 4)], m)
def under():   # the bonnet from below: its pressed frame, the torn pad, the striker, the lip. In the car's own decimetres
    car = Car('car_wagon', True); b.node = 'under'; xw = car.b and .70; z0, z1 = car.zf + .135, car.a0 - .14; dk = lambda u, v: -(car.deck(u / 10, v / 10) * 10 - .34)
    with b.at((0, 0, 0), A([[1, 0, 0], [0, 0, -1], [0, 1, 0]])):
        O = [(-6.75, z0 * 10), (6.75, z0 * 10), (6.75, z1 * 10 + .1), (3.5, z1 * 10 - .55), (0, z1 * 10 - .8), (-3.5, z1 * 10 - .55), (-6.75, z1 * 10 + .1)]
        tri = lambda *q: [tuple(p) for p in rnd(q, .35, 4)]; ym = (z0 + z1) * 5; big = [tri((-5.9, z0 * 10 + .9), (-1.1, z0 * 10 + .9), (-1.3, ym - .5), (-5.2, ym - .7)), tri((1.1, z0 * 10 + .9), (5.9, z0 * 10 + .9), (5.2, ym - .7), (1.3, ym - .5)), tri((-5.9, z1 * 10 - 1.0), (-5.3, ym + .5), (-1.3, ym + .4), (-.9, z1 * 10 - 1.6)), tri((5.9, z1 * 10 - 1.0), (.9, z1 * 10 - 1.6), (1.3, ym + .4), (5.3, ym + .5))]
        small = [circ(x, y, .16, 14) for x in (-6.3, 6.3) for y in np.linspace(z0 * 10 + 1.2, z1 * 10 - 1.2, 7)] + [circ(0, y, .2, 16) for y in np.linspace(z0 * 10 + 1.4, z1 * 10 - 1.8, 6)]
        b.sheet(O, .22, PAINT.but(rust=.55), big + small, h=.24, fil=.05, bend=lambda u, v: dk(u, v) + .1, both=True)
        b.sheet([(x * .985, y) for x, y in O], .03, PAINT.but(c=0x3b352b, rust=.6, dirt=.85), h=.4, bend=lambda u, v: dk(u, v) - .14)
        for k, q in enumerate(big):   # the pad, glued on once; at one corner it hangs
            c = A(q).mean(0); P = [(c[0] + (x - c[0]) * (.9 + .05 * math.sin(i * 2.1 + k)), c[1] + (y - c[1]) * (.9 + .06 * math.sin(i * 1.7))) for i, (x, y) in enumerate(q)]; sag = .9 if k == 2 else .05; b.sheet(P, .1, FELT, h=.2, fil=.05, bend=lambda u, v, c=c, k=k, sag=sag: dk(u, v) - .03 + .07 * np.sin(u * 2.1 + k) * np.sin(v * 2.7) + sag * ss(1.4, 0, np.hypot(u - c[0] + 2.2, v - c[1] - 1.2)))
            for i in range(0, len(q), 5): x, y = c + (A(q[i]) - c) * .8; b.lathe([(0, .22), (.05, .2), (.09, .1), (.1, 0)], 16, BLK, o=(x, y, float(dk(A([x]), A([y]))[0]) + .08), ax=(0, 0, 1))
        y = z0 * 10 + .5; z = float(dk(A([0.]), A([y]))[0]); b.box((0, y, z + .16), (1.4, .7, .1), .03, MACH.but(rust=.8)); b.sweep([(-.28, y, z + .2), (-.28, y, z + .75), (-.14, y, z + .92), (.14, y, z + .92), (.28, y, z + .75), (.28, y, z + .2)], [(.07 * math.cos(a), .07 * math.sin(a)) for a in np.arange(10) * TAU / 10], MACH.but(rust=.6), up=(0, 1, 0), ang=60); [b.bolt((x, y, z + .21), .09) for x in (-.55, .55)]
        for sg in (-1, 1): x = sg * 5.7; y = z1 * 10 - .35; z = float(dk(A([x]), A([y]))[0]); b.box((x, y, z + .2), (.9, 1.3, .1), .04, PAINT.but(rust=.75)); b.sweep([(x, y - .3, z + .25), (x, y + .6, z + .5), (x, y + 1.3, z + 1.1)], [(-.35, -.05), (.35, -.05), (.35, .05), (-.35, .05)], PAINT.but(rust=.75), up=(0, 0, 1)); [b.bolt((x + q, y - .35, z + .27), .09) for q in (-.25, .25)]
r0 = wheel(); links(); casting(); floor(); plates(); layer1(); C, want = layer2(r0); layer3(); W = wires(); looper(); land(); bay(); under(); print('drawn', {k: sum(len(t) for t in g[4]) for k, g in b.g.items()}, sum(sum(len(t) for t in g[4]) for g in b.g.values()), flush=True)
_w = Car('car_wagon', True); HG = (0, float(_w.yb(_w.a0 - .1)), _w.a0 - .12)
# what the page needs to know of where things are, in metres
r3 = lambda v: [round(float(x) / 10, 5) for x in v]
WH = dict(seat=dict(at=SEAT['at'], tilt=SEAT['tilt'], scale=SEAT['scale']), hinge=[0, round(float(HG[1]), 5), round(float(HG[2]), 5)], pitch=PI_ / 10, teeth=NT, wheel=r3(W0), wheelR=WR / 10, circles=[r3(c) for c in C], links=want, chainZ=W0[2] / 10, plates=dict(n=24, x0=PL['x0'] / 10, dx=PL['dx'] / 10, y=PL['y'] / 10, z=PL['z'] / 10, foot=(PL['y'] - .29) / 10), sights=[r3((x, y, z + .06)) for x, y, z in SG], sightL=.052, columns=[r3(c) for c in CO], columnL=.092, pins=[r3(p) for p in PN], seams=[r3((x, y, .03)) for x, y, a in SEAM[:3]] + [r3((SEAM[3][0], SEAM[3][1], -1.4)), r3((SEAM[4][0], SEAM[4][1], -1.4)), r3((-.45, .5, -2.75)), r3((.5, -.5, -2.75))], bead=[.202, .102, .006], lung=[.112, -.074, -.168], where=[{k: r3(v) for k, v in w.items()} for w in WHERE], wires=W)
json.dump(WH, open(os.path.join(OUT, 'where.json'), 'w'))
# ---------- how much light reaches each corner: near things (the gaps between plates and wires) and the block as a whole. What parts or moves is shaded as it stands at rest
names = sorted({k[0] for k in b.g}); own = {'wheel': W0, 'small': C[1][:2] + (W0[2],), 'link0': None, 'link1': None, 'loop': None, 'bat': None, 'push': None, 'under': None}; Va, Ta = [], []; o = 0
for (n, kd), g in b.g.items():
    if kd == 'glass' or (n in own and own[n] is None): continue
    P = np.concatenate(g[0]) + (A(own[n]) if n in own else 0); K = np.concatenate(g[6]); T = np.concatenate(g[4]); T = T[K[T[:, 0], 0] < 299]; Va += [Vector(p) for p in P]; Ta += [tuple(int(i) + o for i in t) for t in T]; o += len(P)
big = BVHTree.FromPolygons(Va, Ta); rays = 10 if QUICK else 40; Ds = [(math.sqrt((i + .5) / rays) * math.cos(i * 2.39996), math.sqrt((i + .5) / rays) * math.sin(i * 2.39996), math.sqrt(1 - (i + .5) / rays)) for i in range(rays)]; rg = random.Random(5); head = []; blob = b''
for n in names:
    rec = {'name': n, 'prims': []}
    for kd in ('body', 'glass'):
        g = b.g.get((n, kd))
        if not g: continue
        P, N, Cc, K, T = [np.concatenate(g[i]) for i in range(5)]; J = np.concatenate(g[6]); off = A(own[n]) if own.get(n) is not None else A([0, 0, 0.]); alone = n in own and own[n] is None; tree = big
        if alone: tree = BVHTree.FromPolygons([Vector(p) for p in P], [tuple(int(i) for i in t) for t in T])
        ao = np.zeros(len(P)); memo = {}
        for i in range(len(P)):
            key = (*np.round(P[i], 3), *np.round(N[i], 1))
            if key in memo: ao[i] = memo[key]; continue
            nn = Vector(N[i]); p = Vector(P[i] + off) + nn * .003; u = nn.orthogonal().normalized(); v = nn.cross(u); s1 = s2 = 0.; a = rg.random() * 6.28; ca, sa = math.cos(a), math.sin(a)
            for x, y, z in Ds:
                h = tree.ray_cast(p, u * (x * ca - y * sa) + v * (x * sa + y * ca) + nn * z, 2.2)
                if h[0] is None: s1 += 1; s2 += 1
                else: s1 += min(1, h[3] / .22); s2 += min(1, h[3] / 2.2) ** .8
            ao[i] = memo[key] = (s1 / rays) ** 1.1 * (.25 + .75 * (s2 / rays) ** .75)
        if kd == 'body': Cc[:, 3] = ao
        else: K[:, 0] = ao
        q = {'name': kd, 'n': len(P), 't': len(T)}
        for key, a in (('P', (P / 10).astype('<f4')), ('N', N.astype('<f4')), ('C', np.clip(Cc * 255 + .5, 0, 255).astype('u1')), ('K', np.clip(K * 255 + .5, 0, 255).astype('u1')), ('J', J.astype('<f4')), ('T', T.astype('<u4'))): q[key] = [len(blob), a.nbytes]; blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
        rec['prims'].append(q)
    head.append(rec); print(n, [(q['name'], q['n'], q['t']) for q in rec['prims']], flush=True)
open(os.path.join(OUT, 'hood.bin'), 'wb').write(blob); json.dump(head, open(os.path.join(OUT, 'hood.json'), 'w'))
