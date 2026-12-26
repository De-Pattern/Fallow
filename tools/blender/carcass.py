# The dead ox on the north slope (src/world/sites.js). It lies on its left side and has lain a winter: the hide has dried onto the bones and torn, the ribs stand out of it, the backbone and neck are bare.
# Bones are each modelled once and laid along the back; the hide over the ribs is a sheet that sags between them, cut where it has torn, its edges curled. Same tools as creatures.py.
#   python tools/blender/carcass.py <out folder> [preview]      then  node tools/carcass-pack.mjs <out folder>        x along the body (head at -x), y up, metres, the ground at 0
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
nz = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def fbm(p, f, s=0): return noise(p, f, s) * .5 + noise(p, f * 2.1, s + 1) * .27 + noise(p, f * 4.4, s + 2) * .15 + noise(p, f * 9.1, s + 3) * .08
def curve(pts, n):
    pts = [V(*p) for p in pts]; f = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]; o = []
    for i in range(1, len(pts)):
        for k in range(n): t = k / n; o.append(.5 * (2 * f[i] + (f[i + 1] - f[i - 1]) * t + (2 * f[i - 1] - 5 * f[i] + 4 * f[i + 1] - f[i + 2]) * t * t + (3 * f[i] - f[i - 1] - 3 * f[i + 1] + f[i + 2]) * t ** 3))
    return np.array(o + [pts[-1]])
def resample(c, n):
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); q = np.linspace(0, l[-1], n); return np.stack([np.interp(q, l, c[:, i]) for i in range(3)], 1), l[-1]
PARTS = {}   # material -> lists
def put(mat, P, F, C):
    q = PARTS.setdefault(mat, dict(P=[], F=[], C=[], n=0)); q['F'] += [tuple(int(i) + q['n'] for i in f) for f in F]; q['P'].append(P); q['C'].append(np.broadcast_to(C, (len(P), 3))); q['n'] += len(P)
BONE, OLD, STAIN, MOSS = V(.60, .53, .40), V(.44, .36, .25), V(.17, .105, .06), V(.16, .19, .08)
HIDE, HID2, RAW, DARK = V(.125, .08, .05), V(.23, .155, .10), V(.16, .045, .032), V(.028, .018, .014)
# how a bone has weathered: pale on top, stained below and in its hollows, moss where the wet stays
def bonecol(P, N, dark=0.):
    a = fbm(P, 9, 3); b = fbm(P, 38, 5); up = N[:, 1]; k = np.clip(.62 - up * .42 + (a - .5) * 1.5 + dark, 0, 1)[:, None]; c = BONE * (1 - k) + OLD * k; w = np.clip((.17 - P[:, 1]) / .17 + (a - .5) * 1.2, 0, 1)[:, None] * .75; c = c * (1 - w) + STAIN * w
    m = np.clip((fbm(P, 6, 11) - .56) * 7, 0, 1)[:, None] * np.clip(.4 + up, 0, 1)[:, None] * .55; c = c * (1 - m) + MOSS * m; return np.clip(c * (.72 + .56 * b)[:, None], 0, 1)
def vnormals(P, F):
    n = np.zeros_like(P)
    for f in F:
        q = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])
        for i in f: n[i] += q
    return nz(n)
# ---- one vertebra, in its own directions: x along the back, y the side, z out of the back (the spine). sp: how long its spine is, tr: its side wings, arch: it has a canal
def vert(L0, r, sp, tr, lean=.25, step=.0075, seed=0):
    ls = [L('b', (-L0 * .47, 0, 0), (-L0 * .3, 0, 0), r, r * .82, k=.012, sc=(1, 1.08, .92)), L('b', (-L0 * .3, 0, 0), (L0 * .3, 0, 0), r * .78, r * .78, k=.012, sc=(1, 1.05, .9)), L('b', (L0 * .3, 0, 0), (L0 * .47, 0, 0), r * .84, r * 1.03, k=.012, sc=(1, 1.08, .92))]
    for s in (-1, 1): ls += [L('b', (-L0 * .22, s * r * .75, r * .5), (L0 * .12, s * r * .62, r * 1.75), r * .3, r * .27, k=.012), L('b', (-L0 * .1, s * r * .5, r * 1.6), (-L0 * .1, s * (r * .8 + tr), r * (1.25 if tr < .06 else 1.0)), max(.0135, r * .36), .0115, k=.012, sc=(1.6, 1, .85) if tr > .06 else (1.5, 1, .7)), L('b', (L0 * .1, s * r * .5, r * 1.75), (L0 * .52, s * r * .55, r * 1.95), r * .26, r * .2, k=.01), L('b', (-L0 * .1, s * r * .5, r * 1.75), (-L0 * .5, s * r * .62, r * 1.7), r * .26, r * .2, k=.01)]
    ls += [L('b', (-L0 * .15, 0, r * 1.85), (L0 * (.1 + lean), 0, r * 1.9 + sp), r * .42, r * .27, k=.014, sc=(1.15, .5, 1)), L('b', (L0 * (.06 + lean), 0, r * 1.9 + sp), (L0 * (.16 + lean), 0, r * 1.9 + sp), r * .32, r * .3, k=.01, sc=(1.1, .72, 1))]
    ls += [L('', (-L0, 0, r * 1.22), (L0, 0, r * 1.22), r * .44, r * .44, k=.006, cut=True), L('', (-L0 * .72, 0, 0), (-L0 * .56, 0, 0), r * .8, r * .8, k=.006, cut=True)]
    P, F, N = skin(ls, step, pad=.02); N = nz(N); P = P + N * ((fbm(P + seed, 60, seed) - .5) * .004)[:, None]; return P, F
# ---- the back: from behind the skull to the tail, and which way is out of the back and up along it
BACK = curve([(-1.34, .17, -.16), (-1.2, .17, -.33), (-1.0, .19, -.46), (-.76, .25, -.5), (-.4, .315, -.53), (0, .335, -.55), (.35, .32, -.54), (.66, .3, -.49), (.92, .25, -.41), (1.12, .13, -.31), (1.3, .05, -.17), (1.42, .03, .02)], 40)
Bl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(BACK, axis=0), axis=1))])
def at(l):
    p = V(*[np.interp(l, Bl, BACK[:, i]) for i in range(3)]); t = nz(V(*[np.interp(l + .02, Bl, BACK[:, i]) - np.interp(l - .02, Bl, BACK[:, i]) for i in range(3)])); o = V(0, .42, -1.); o = nz(o - t * (o @ t)); return p, t, o, np.cross(o, t)
VS = []; l = .03
plan = [('c', .088, .034, .012, .045)] * 7 + [('t', .066, .027, .11, .016)] * 13 + [('l', .072, .029, .045, .10)] * 6 + [('s', .055, .03, .03, .035)] * 4 + [('q', .045, .013, .004, .008)] * 9
done = {}
for i, (k, L0, r, sp, tr) in enumerate(plan):
    if k == 't': n = i - 7; sp = .055 + .1 * math.exp(-((n - 3) / 4.) ** 2)
    if k == 'q': r *= 1 - (i - 30) * .06
    if l + L0 > Bl[-1]: break
    key = (k, round(sp, 2) if k == 't' else 0)
    if key not in done: done[key] = vert(L0, r if k != 'q' else .013, sp, tr, lean=.55 if k == 't' else .1, step=.0072 if k != 'q' else .0048, seed=len(done))
    P, F = done[key]; p, t, o, s = at(l + L0 / 2); a, b, c = R.normal(0, .05), R.normal(0, .06), R.normal(0, .05)
    if k == 'c' and i in (2, 5): b += .22   # two in the neck have rolled
    q = P * (r / (plan[i][2]) if k != 'q' else r / .013); q = q @ np.array([[1, a, b], [-a, 1, c], [-b, -c, 1]]); W = p + q[:, :1] * t + q[:, 1:2] * s + q[:, 2:3] * o; W += V(0, R.normal(0, .003), R.normal(0, .004)); VS.append((k, l + L0 / 2)); put('bone', W, F, bonecol(W, vnormals(W, F), .06)); l += L0 * 1.06
T = [l for k, l in VS if k == 't']
# ---- the ribs. th: 0 at the backbone, round the barrel to where the gristle was. up: the side turned to the sky
def hoop(i, up):
    n = min(1, (i - 5.5) / 6.5); p, t, o, s = at(T[int(np.clip(i, 0, 12))]); depth = .335 * (1 - .32 * max(0, -n) ** 1.6 - .16 * max(0, n) ** 2); wide = (.235 if up else .27) * (1 - .4 * max(0, -n) ** 1.5 - .05 * max(0, n)); s = s if s[1] > 0 else -s; return p, t, o, s if up else -s, depth, wide, .10 + .11 * (n + 1) * .5
def rib(i, up, th, out=0.):
    a = int(np.clip(math.floor(i), 0, 11)); f = i - a; A, B = hoop(a, up), hoop(a + 1, up); p, t, o, s, d, w, sw = [x * (1 - f) + y * f for x, y in zip(A, B)]; th = np.asarray(th)[..., None]
    q = p - o * (d + out) * (1 - np.cos(th)) + s * (w + out) * np.sin(th) * (1 + .12 * np.sin(th)) + t * sw * np.maximum(th / 2.4, 0) ** 1.3 - s * .02; q[..., 1] = np.maximum(q[..., 1], .022 + .01 * np.sin(q[..., 0] * 30) if not up else .03); return q
LEN = {(5, 1): 1.02, (6, 1): 1.75, (9, 1): 1.3, (11, 1): 1.9, (12, 1): 1.75, (0, 1): 1.7, (1, 1): 2.0}
for up in (1, 0):
    for i in range(13):
        e = LEN.get((i, up), 2.42 + R.uniform(-.12, .1)); n = 34; th = np.linspace(.1, e, n); c = rib(i, up, th); broke = (i, up) in ((5, 1), (6, 1), (9, 1))
        if (i, up) == (6, 1): k = np.clip((th - 1.0) / .75, 0, 1)[:, None]; c = c + V(.05, -.16, .0) * k ** 1.5      # one has cracked through and hangs in
        c = c + np.cumsum(R.normal(0, .0009, (n, 3)), 0); m, tt, oo, ss = at(T[i]); P, F = [], []; M = 12
        for j in range(n):
            u = j / (n - 1); g = nz(c[min(j + 1, n - 1)] - c[max(j - 1, 0)]); a = tt - g * (tt @ g); a = nz(a); b = np.cross(g, a); w = .0125 + .0085 * math.sin(min(1, u * 1.15) * math.pi * .62) + .008 * math.exp(-(u / .05) ** 2); h = .0085 + .004 * math.exp(-(u / .16) ** 2) - .002 * u
            if u > .93 and not broke: w *= 1.08
            for q in range(M): x = 2 * math.pi * q / M; jag = R.normal(0, .009) if broke and j == n - 1 else 0; P.append(c[j] + a * math.cos(x) * w * (1 + .1 * math.cos(x)) + b * math.sin(x) * h * (.75 if math.sin(x) < 0 else 1) + g * jag)
        for j in range(n - 1):
            for q in range(M): F.append((j * M + q, j * M + (q + 1) % M, (j + 1) * M + (q + 1) % M, (j + 1) * M + q))
        P.append(c[0]); P.append(c[-1] - nz(c[-1] - c[-2]) * (.012 if broke else -.004)); P = np.array(P)
        for q in range(M): F.append((M * n, (q + 1) % M, q)); F.append((M * n + 1, (n - 1) * M + q, (n - 1) * M + (q + 1) % M))
        N = vnormals(P, F); P = P + N * ((fbm(P, 45, i) - .5) * .0035)[:, None]; put('bone', P, F, bonecol(P, N, 0 if up else .35))
# ---- the skull, lying on its cheek, face toward -x and a little to the feet. In its own directions: f toward the nose, u up out of the brow, r its right
def skull():
    b, c = BONE, None; ls = []; a = lambda p, q, ra, rb, k=.03, sc=(1, 1, 1), cut=False: ls.append(L('' if cut else 'b', p, q, ra, rb, b, k, sc, cut))
    a((-.05, 0, .0), (.07, 0, .018), .078, .082, sc=(1, 1.02, .82)); a((.07, 0, .015), (.2, 0, -.005), .078, .058, sc=(1, 1.0, .82)); a((.2, 0, -.008), (.37, 0, -.045), .056, .036, sc=(1, .92, .85)); a((.34, 0, -.055), (.418, 0, -.074), .034, .026, sc=(1, 1.25, .6))
    a((-.06, -.07, .035), (-.06, .07, .035), .04, .04, k=.03); a((-.1, 0, -.045), (-.05, 0, -.06), .05, .05)                          # the poll, the back of the head
    for s in (-1, 1):
        a((-.055, s * .075, .035), (-.06, s * .135, .045), .036, .03, k=.025)                                                         # the horn's core
        a((.085, s * .076, .035), (.14, s * .078, .012), .024, .021, k=.02); a((.05, s * .088, .0), (.07, s * .088, .035), .017, .019, k=.018); a((.14, s * .075, .01), (.1, s * .088, -.03), .018, .015, k=.018)   # round the eye
        a((.06, s * .088, -.02), (-.05, s * .088, -.032), .013, .012, k=.014); a((.1, s * .082, -.03), (.2, s * .058, -.045), .017, .013, k=.02)      # the cheekbone
        a((.12, s * .046, -.055), (.29, s * .036, -.07), .021, .018, k=.02); a((-.075, s * .045, -.075), (-.085, s * .05, -.11), .017, .011, k=.015)   # the tooth row's bone; a prong behind the jaw
    for s in (-1, 1):
        a((.095, s * .115, .012), (.088, s * .055, .006), .037, .027, k=.012, cut=True); a((.0, s * .088, .0), (.025, s * .078, -.012), .021, .02, k=.018, cut=True)   # the eye's hollow; the temple's
        a((.31, s * .03, -.105), (.39, s * .02, -.104), .012, .008, k=.012, cut=True)
    a((.32, 0, .004), (.40, 0, -.022), .015, .022, k=.012, sc=(1, 1.05, 1), cut=True); a((.33, 0, -.03), (.42, 0, -.05), .02, .021, k=.01, cut=True); a((-.14, 0, -.045), (-.07, 0, -.045), .02, .017, k=.01, cut=True)  # the nose open to the back, where the neck went in
    P, F, N = skin(ls, .0055, pad=.02); N = nz(N); return P + N * ((fbm(P, 30, 2) - .5) * .0045 - np.clip(fbm(P, 90, 9) - .62, 0, 1) * .012)[:, None], F, N
def jaw():
    ls = []; a = lambda p, q, ra, rb, k=.02, sc=(1, 1, 1): ls.append(L('b', p, q, ra, rb, BONE, k, sc))
    for s in (-1, 1): a((.4, s * .012, -.03), (.3, s * .022, -.015), .014, .016); a((.3, s * .022, -.015), (.1, s * .05, 0), .017, .028, sc=(1, .55, 1)); a((.1, s * .05, .0), (.02, s * .062, .02), .036, .042, sc=(1, .4, 1)); a((.02, s * .062, .02), (.035, s * .07, .12), .03, .016, sc=(1, .42, 1)); a((.035, s * .07, .12), (.02, s * .076, .135), .013, .013)
    P, F, N = skin(ls, .0055, pad=.02); N = nz(N); return P + N * ((fbm(P, 35, 4) - .5) * .004)[:, None], F, N
def place(P, o, f, u): f = nz(f); u = nz(u - f * (u @ f)); r = np.cross(f, u); return o + P[:, :1] * f + P[:, 1:2] * r + P[:, 2:3] * u, (f, r, u)
SO, SF, SU = V(-1.47, .135, -.10), V(-.8, -.06, .62), V(-.42, .5, -.62)
P, F, N = skull(); W, fr = place(P, SO, SF, SU); H = np.stack(fr); Nw = N @ H; hol = np.clip(1 - np.linalg.norm((P - V(.09, 0, .008)) / V(.05, .085, .045), axis=1), 0, 1) * 1.2 + np.clip(1 - np.linalg.norm((P - V(.37, 0, -.02)) / V(.07, .03, .03), axis=1), 0, 1) * 1.6; C = bonecol(W, Nw); C = C * (1 - np.clip(hol, 0, .9))[:, None]; put('bone', W, F, C)
def tooth(p, f, u, w, h, col=V(.5, .44, .32)):
    P = []; r = np.cross(f, u)
    for j, (z, k) in enumerate(((0, .86), (.6, 1), (.9, .93), (1, .6))):
        for q in range(8): x = 2 * math.pi * (q + .5) / 8; e = 1 + .12 * math.cos(4 * x); P.append(p + (f * math.cos(x) * .5 + r * math.sin(x) * .42) * w * k * e + u * z * h)
    F = [(j * 8 + q, j * 8 + (q + 1) % 8, j * 8 + 8 + (q + 1) % 8, j * 8 + 8 + q) for j in range(3) for q in range(8)] + [tuple(24 + q for q in range(8))]; P = np.array(P); put('bone', P, F, col * (.55 + .6 * R.random()))
f, r, u = fr
for s in (-1, 1):
    for i in range(6): tooth(SO + f * (.135 + i * .026) + r * s * (.047 - i * .002) + u * (-.066 - i * .0035), f, -u, .025 - .001 * i, .024)
# the horns: old horn, ringed at its root, split in the grain
for s in (-1, 1):
    c = curve([tuple(SO + f * -.055 + r * s * .1 + u * .04), tuple(SO + f * -.075 + r * s * .22 + u * .055), tuple(SO + f * -.03 + r * s * .335 + u * .1), tuple(SO + f * .05 + r * s * .385 + u * .19), tuple(SO + f * .08 + r * s * .37 + u * .275)], 14); c[:, 1] = np.maximum(c[:, 1], .035); n, M = len(c), 20; P, C = [], []
    for j in range(n):
        v = j / (n - 1); g = nz(c[min(j + 1, n - 1)] - c[max(j - 1, 0)]); a = nz(np.cross(g, V(.3, .9, .2))); b = np.cross(g, a); rr = .041 * (1 - v) ** .72 + .0015; rr *= 1 + .05 * math.sin(v * 95) * max(0, 1 - v * 2.4)
        for q in range(M): x = 2 * math.pi * q / M; P.append(c[j] + (a * math.cos(x) + b * math.sin(x)) * rr * (1 + .03 * math.sin(q * 5 + j * .4))); C.append((V(.21, .155, .10) * (1 - v) + V(.045, .036, .03) * v) * (.7 + .6 * noise(np.array([[q * .9, j * .22, s * 7.]]), 1.3)[0]))
    F = [(j * M + q, j * M + (q + 1) % M, (j + 1) * M + (q + 1) % M, (j + 1) * M + q) for j in range(n - 1) for q in range(M)]; put('horn', np.array(P), F, np.array(C))
# the jaw has come away and lies by it
P, F, N = jaw(); W, fj = place(P, V(-1.42, .07, .47), V(-.93, .02, .12), V(.1, .55, .7)); W[:, 1] = np.maximum(W[:, 1], .008); put('bone', W, F, bonecol(W, N @ np.stack(fj), .1)); f, r, u = fj
for s in (-1, 1):
    for i in range(6): tooth(W.mean(0) * 0 + V(-1.42, .07, .47) + f * (.13 + i * .025) + r * s * (.045 - i * .0035) + u * (.022 - i * .003), f, u, .024 - .001 * i, .02)
for i in range(7): k = (i - 3) / 3; tooth(V(-1.42, .07, .47) + f * (.405 - .012 * k * k) + r * k * .024 + u * -.024, r, nz(f + u * .5), .011, .026)
# three long bones that something has pulled away and gnawed
for i, (a, an, ln) in enumerate((((-.12, .034, .66), .5, .2), ((.1, .032, .76), -.35, .17), ((.33, .034, .82), 1.1, .185))):
    d = V(math.cos(an), 0, math.sin(an)); s = V(-d[2], 0, d[0]); a = V(*a); e = a + d * ln; b = a - d * ln; h = V(0, .006, 0); ls = [L('b', tuple(b), tuple(a + h), .017, .0135, BONE, .02), L('b', tuple(a + h), tuple(e), .0135, .018, BONE, .02)]
    for q in (-1, 1): ls += [L('b', tuple(e + s * q * .017), tuple(e + s * q * .019 + d * .012), .021, .019, BONE, .014), L('b', tuple(b + s * q * .012 - d * .004), tuple(b + s * q * .012 - d * .012), .017, .015, BONE, .014)]
    P, F, N = skin(ls, .006, pad=.02); N = nz(N); P = P + N * ((fbm(P, 40, i) - .5) * .004)[:, None]; put('bone', P, F, bonecol(P, N, .1))
# ---- the hide over shoulder, haunch and legs: dried down onto what is under it, with the bones showing through
def hide(ls, step=.0125, seed=0):
    def disp(P, N): w = np.abs(fbm(P * V(1, 1.6, 1), 11, seed) - .5) * 2; return -(1 - w) ** 6 * .011 + (fbm(P, 26, seed + 4) - .5) * .010 + (fbm(P, 5, seed + 9) - .5) * .02
    P, F, N = skin(ls, step); N = nz(N); P = P + N * disp(P, N)[:, None]; P[:, 1] = np.maximum(P[:, 1], .004); solid = [l for l in ls if not l.cut]; D = np.stack([l.d(P) for l in solid], 1); w = np.exp(-np.maximum(D - D.min(1, keepdims=True), 0) / .03); w /= w.sum(1, keepdims=True); C = w @ np.stack([l.col for l in solid]); return P, F, C * (.55 + .9 * fbm(P, 14, seed + 2))[:, None] * (.8 + .3 * np.clip(N[:, 1], 0, 1))[:, None]
def limb(ls, pts, rs, col=HIDE, k=.03, sc=(1, 1, 1)):
    for a, b, ra, rb in zip(pts, pts[1:], rs, rs[1:]): ls.append(L('b', a, b, ra, rb, col, k, sc))
HOOF = []
def leg(ls, pts, rs, tip):   # below the knee: the shin, the two cords behind it, a knob at the joint, two toes
    a, b, c = V(*pts[0]), V(*pts[1]), V(*pts[2]); limb(ls, pts, rs, HID2, .018); g = nz(b - a); s = nz(np.cross(g, V(0, 1, 0)));
    for q in (-1, 1): ls.append(L('b', tuple(a + s * .024 * q * tip), tuple(b + s * .02 * q * tip), .009, .008, HIDE, .012)); ls.append(L('b', tuple(b + s * .014 * q), tuple(c + s * .018 * q), .017, .016, HIDE, .012)); HOOF.append((c + s * .02 * q, nz(c - b), s * q))
A = []; limb(A, [(-.62, .41, -.40), (-.70, .43, -.18), (-.76, .39, .0)], [.075, .1, .072], k=.06, sc=(1, .6, 1)); limb(A, [(-.76, .39, .0), (-.6, .36, .2)], [.066, .05], k=.05); limb(A, [(-.6, .36, .2), (-.70, .24, .5)], [.054, .036], k=.03); A.append(L('b', (-.56, .37, .2), (-.53, .36, .17), .028, .02, HID2, .03)); leg(A, [(-.70, .23, .51), (-.62, .1, .8), (-.655, .05, .92)], [.041, .023, .024], 1); A.append(L('b', (-.71, .43, -.36), (-.75, .435, -.1), .017, .015, HID2, .02)); A.append(L('', (-.6, .55, -.32), (-.68, .55, -.12), .075, .06, HIDE, .05, cut=True))
B = []; limb(B, [(-.72, .14, -.1), (-.66, .12, .16)], [.1, .06], k=.06); limb(B, [(-.66, .12, .16), (-.96, .08, .4)], [.055, .036], k=.03); leg(B, [(-.97, .075, .41), (-1.0, .05, .72), (-1.07, .04, .82)], [.041, .023, .024], 1)
H = []; limb(H, [(.72, .42, -.36), (.92, .38, -.3), (1.06, .33, -.25)], [.075, .1, .055], k=.06, sc=(1, .8, 1)); limb(H, [(.86, .4, -.22), (.66, .4, .12)], [.125, .075], k=.07, sc=(1, .8, 1)); limb(H, [(.66, .39, .13), (.98, .25, .4)], [.068, .034], k=.04); H.append(L('b', (.98, .25, .4), (1.06, .25, .37), .026, .018, HID2, .02)); leg(H, [(.99, .235, .42), (.86, .1, .77), (.88, .05, .9)], [.038, .024, .025], 1)
H += [L('b', (.68, .465, -.38), (.72, .46, -.33), .032, .026, HID2, .025), L('b', (1.05, .37, -.27), (1.08, .34, -.25), .028, .024, HID2, .025), L('b', (.88, .49, -.2), (.86, .48, -.16), .03, .024, HID2, .03), L('', (.8, .6, -.02), (.92, .56, .08), .08, .06, HIDE, .05, cut=True), L('b', (.7, .16, -.3), (1.0, .14, -.2), .13, .1, HIDE, .08)]
J = []; limb(J, [(.84, .13, -.1), (.8, .12, .16)], [.12, .07], k=.07); limb(J, [(.8, .12, .16), (1.17, .085, .38)], [.062, .034], k=.04); leg(J, [(1.18, .08, .4), (1.2, .055, .74), (1.27, .04, .85)], [.036, .024, .025], 1)
for i, q in enumerate((A, B, H, J)): put('hide', *hide(q, seed=i * 5))
for c, d, s in HOOF:
    up = nz(V(0, 1, 0) - d * d[1]); s = nz(np.cross(d, up)) * (1 if s @ np.cross(d, up) > 0 else -1); P, C = [], []; M = 16
    for j, (z, k) in enumerate(((-.012, .74), (.0, .82), (.012, .84), (.03, .95), (.05, 1.05), (.062, 1.1), (.064, .9))):
        for q in range(M): x = 2 * math.pi * q / M; P.append(c + d * (z + .022 * max(0, math.cos(x)) * (j > 2)) + (up * math.cos(x) * .027 + s * math.sin(x) * .02 * (.7 if math.sin(x) < 0 else 1)) * k); C.append(V(.05, .042, .036) * (.6 + .7 * R.random() + .25 * math.sin(j * 9)))
    P = np.array(P); P[:, 1] = np.maximum(P[:, 1], .004); put('horn', P, [(j * M + q, j * M + (q + 1) % M, (j + 1) * M + (q + 1) % M, (j + 1) * M + q) for j in range(6) for q in range(M)] + [tuple(6 * M + q for q in range(M))], np.array(C))
# ---- the hide over the ribs: a sheet hung on them, sagging between, torn. Cut along the line where it stops, not along its squares
def sheet(up, i0, i1, t0, t1, nu, nv, keep, sag, off):
    U = np.linspace(i0, i1, nu); Tn = np.linspace(t0, t1, nv); P = np.array([rib(float(np.clip(a, 0, 11.999)), up, Tn, out=0.) for a in U]); X = np.array([[a, b] for a in U for b in Tn]); ext = np.array([at(T[12] + (a - 12) * .07)[0] - at(T[12])[0] if a > 12 else (at(T[0] + a * .07)[0] - at(T[0])[0] if a < 0 else V(0, 0, 0)) for a in U]); P = P + ext[:, None, :]; P = P.reshape(-1, 3)
    G = P.reshape(nu, nv, 3); N = nz(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))).reshape(-1, 3); m = P.mean(0) * V(1, .7, 1); N *= np.sign(np.sum(N * (P - m), 1))[:, None]; between = np.sin(np.pi * (X[:, 0] % 1)) ** 2 * (X[:, 0] < 12); K = keep(X, P); w = (fbm(P, 16, 40) - .5) * .014 + (fbm(P, 45, 41) - .5) * .006; curl = np.exp(-np.clip(K, 0, 9) / .05) * .022 * (noise(P, 13, 44) * 1.6 - .5)
    Q = P + N * (off - sag * between * (.5 + noise(P, 7, 43)) + w + curl)[:, None]; Q[:, 1] = np.maximum(Q[:, 1], .006); fl = np.clip((X[:, 0] - 12.4) / 2.6, 0, 1); fl = fl * fl * (3 - 2 * fl); Q[:, 1] -= up * fl * np.sin(np.clip(X[:, 1], 0, 2.6) / 2.6 * np.pi) * (.13 + .05 * noise(P, 5, 48)); Q[:, 1] += up * fl * .012 * np.sin(X[:, 1] * 16 + 5 * noise(P, 4, 49)); e = np.exp(-np.clip(K, 0, 9) / .035)[:, None]; C = HIDE * (1 - between[:, None] * .35) + HID2 * (1 - between[:, None]) * .45; C = C * (1 - e) + RAW * e * 1.1; C = C * (.55 + .9 * fbm(P, 18, 45))[:, None]; V0, Cc, F = list(Q), list(C), []; mem = {}
    def cut(a, b):
        k = (min(a, b), max(a, b))
        if k not in mem: s = K[a] / (K[a] - K[b]); mem[k] = len(V0); V0.append(Q[a] * (1 - s) + Q[b] * s); Cc.append((C[a] * (1 - s) + C[b] * s) * .8)
        return mem[k]
    for i in range(nu - 1):
        for j in range(nv - 1):
            a, b, c, d = i * nv + j, i * nv + j + 1, i * nv + nv + j + 1, i * nv + nv + j
            for tri in ((a, b, c), (a, c, d)):
                o = []
                for x, y in zip(tri, tri[1:] + tri[:1]):
                    if K[x] > 0: o.append(x)
                    if (K[x] > 0) != (K[y] > 0): o.append(cut(x, y))
                if len(o) > 2: F.append(tuple(o))
    V0 = np.array(V0); used = sorted({i for f in F for i in f}); ix = {v: i for i, v in enumerate(used)}; put('hide2', V0[used], [tuple(ix[i] for i in f) for f in F], np.array(Cc)[used])
def keep_up(X, P):
    i, th = X[:, 0], X[:, 1]; edge = .62 - np.clip((i + .5) / 3.4, 0, 1) * .85 + np.clip((i - 9.4) / 3, 0, 1) * .8; strip = np.exp(-((i % 1 - .5) / .5) ** 2); q = (fbm(P * V(1.6, 1, 1), 5.5, 31) - .5) * 1.5 + (noise(P, 24, 32) - .5) * .22 + (noise(P, 60, 33) - .5) * .08; top = np.clip((th - .15) / .3, 0, 1); return .24 * (edge * 1.9) + q + .13 * np.clip((2.0 - th) / .6, -1, .3) - .20 * strip * 0 - .15 * (1 - top)
def keep_dn(X, P): return .5 + (fbm(P, 6, 35) - .5) * 1.6 - np.clip((X[:, 1] - 1.9) / .5, 0, 1) * .9 + (noise(P, 30, 36) - .5) * .15
sheet(1, -1.2, 18.6, .1, 2.45, 260, 90, keep_up, .034, .013); sheet(0, -1, 13.2, .05, 2.6, 90, 50, keep_dn, .02, .008)
# ---- cords and dried threads: from rib to rib, along the neck, hanging from the torn edge
def cord(pts, r0, r1, col, n=16, M=6, mat='sinew'):
    c, _ = resample(curve(pts, 8), n); P = []
    for j in range(n):
        g = nz(c[min(j + 1, n - 1)] - c[max(j - 1, 0)]); a = nz(np.cross(g, V(.3, .2, .9))); b = np.cross(g, a); rr = (r0 + (r1 - r0) * abs(2 * j / (n - 1) - 1)) * R.uniform(.75, 1.25)
        for q in range(M): x = 2 * math.pi * q / M; P.append(c[j] + (a * math.cos(x) + b * math.sin(x) * .6) * rr)
    F = [(j * M + q, j * M + (q + 1) % M, (j + 1) * M + (q + 1) % M, (j + 1) * M + q) for j in range(n - 1) for q in range(M)]; put(mat, np.array(P), F, np.repeat(np.array([col * R.uniform(.6, 1.35) for _ in range(n)]), M, 0))
SIN = V(.21, .10, .065); G = lambda s: V(*R.normal(0, s, 3))
for _ in range(54):
    i = int(R.integers(0, 12)); th = R.uniform(.25, 1.9); a = rib(i, 1, th); b = rib(min(i + 1, 12), 1, th + R.normal(0, .25)); lim = min(LEN.get((i, 1), 2.4), LEN.get((min(i + 1, 12), 1), 2.4))
    if th > lim - .15: continue
    cord([tuple(a), tuple((a + b) / 2 - V(0, R.uniform(.01, .06), 0) + G(.006)), tuple(b)], R.uniform(.0008, .002), R.uniform(.002, .0045), SIN if R.random() < .7 else RAW)
for q in range(9):   # the neck's cords, dried hard, from the skull to the shoulders
    o = G(.02) + V(0, .02, .03) * (q % 3); cord([tuple(at(.02)[0] + o), tuple(at(.22)[0] + o * 1.4 - V(0, .02, 0)), tuple(at(.42)[0] + o * 1.6 - V(0, .015, 0)), tuple(at(.64)[0] + o * 1.2 + V(0, .05, .04))], .004, .009, SIN * .8, 30, 7)
for _ in range(16): i = R.uniform(1.5, 11); a = rib(i, 1, R.uniform(.7, 2.1)); l = R.uniform(.05, .17); cord([tuple(a), tuple(a + V(R.normal(0, .01), -l * .5, R.normal(0, .012))), tuple(a + V(R.normal(0, .02), -l, R.normal(0, .02)))], .0022, .0012, SIN, 12)
# what is left inside: dark, dried, lying along the ribs beneath
I = []; limb(I, [(-.5, .05, -.36), (-.15, .045, -.2), (.2, .05, -.25), (.55, .06, -.3), (.8, .1, -.25)], [.06, .05, .06, .055, .05], RAW * .28, .05, (1, .55, 1)); limb(I, [(-.3, .035, -.1), (0, .035, .0), (.3, .035, -.08), (.5, .04, .02)], [.04, .05, .04, .03], RAW * .22, .04, (1, .5, 1)); P, F, C = hide(I, .012, 50); P[:, 1] = np.maximum(.006, P[:, 1] + (np.abs(fbm(P * V(1, 1, 2), 14, 52) - .5) - .12) * -.12); put('sinew', P, F, C)
# ---- the coat that is left: short hair in tufts, lying the way it grew (back toward the tail and down the leg), thick on haunch and shoulder, worn off elsewhere
HP, HF_, HC = [], [], []; q = PARTS['hide']; P = np.concatenate(q['P']); n = 0; tri = []
for f in q['F']:
    for k in range(1, len(f) - 1): tri.append((f[0], f[k], f[k + 1]))
tri = np.array(tri); a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; cr = np.cross(b - a, c - a); ar = np.linalg.norm(cr, axis=1); fn = nz(cr); keep = np.clip((fbm(a, 4.5, 60) - .43) * 6, 0, 1) * (fn[:, 1] > -.35); pr = ar * keep; pr /= pr.sum(); pick = R.choice(len(tri), 6000, p=pr)
for t in pick:
    x, y = R.random(2)
    if x + y > 1: x, y = 1 - x, 1 - y
    p = a[t] + (b[t] - a[t]) * x + (c[t] - a[t]) * y; nn = fn[t]; low = p[2] > .2; g = V(.15, -.3, 1.) if low else V(1, -.15, .35); g = g + G(.28); g = nz(g - nn * (g @ nn)); sd = np.cross(nn, g); l = R.uniform(.016, .036) * (1.3 if not low else .7); w = R.uniform(.0022, .0045); m = p + g * l * .5 + nn * l * .16; e = p + g * l + nn * l * .1 - V(0, l * .1, 0)
    HP += [p - sd * w - nn * .002, p + sd * w - nn * .002, m + sd * w * .8, m - sd * w * .8, e]; HF_ += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]; cc = (HIDE * R.uniform(.35, 1.0) if R.random() < .8 else HID2 * .9); HC += [cc * .5, cc * .5, cc, cc, cc * 1.35]; n += 5
put('hair', np.array(HP), HF_, np.array(HC))
# ---- out: one mesh to each stuff
bpy.ops.wm.read_factory_settings(use_empty=True); tot = 0; TR = {'bone': 50000, 'hide': 20000, 'hide2': 21000, 'sinew': 10000}
for m, q in PARTS.items():
    P = np.concatenate(q['P']); C = np.clip(np.concatenate(q['C']), 0, 1); me = bpy.data.meshes.new(m); me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], q['F']); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); x = bpy.data.materials.new(m); x.use_nodes = True; bs = x.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = {'bone': .72, 'horn': .5, 'hide': .62, 'hide2': .6, 'sinew': .45, 'hair': .8}[m]; vc = x.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; x.node_tree.links.new(vc.outputs[0], bs.inputs['Base Color']); x.use_backface_culling = m in ('bone', 'horn', 'hide'); me.materials.append(x); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).ravel()); o = bpy.data.objects.new(m, me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; have = sum(len(p.vertices) - 2 for p in me.polygons)
    if have > TR.get(m, 1e9): md = o.modifiers.new('d', 'DECIMATE'); md.ratio = TR[m] / have; bpy.ops.object.modifier_apply(modifier='d')
    t = sum(len(p.vertices) - 2 for p in o.data.polygons); tot += t; print(m, have, '->', t)
print('all', tot); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'carcass.glb'), export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
if 'preview' in WANT:
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 9; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.render.resolution_x = 900; sc.render.resolution_y = 560; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .66, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9; sc.view_settings.view_transform = 'Standard'
    bpy.ops.mesh.primitive_plane_add(size=20); su = bpy.data.lights.new('s', 'SUN'); su.energy = 2.4; su.angle = .3; so = bpy.data.objects.new('s', su); so.rotation_euler = (.7, .3, 0); bpy.context.collection.objects.link(so); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam
    for i, (e, t, fl) in enumerate((((.3, 1.9, 2.6), (0, .15, 0), 32), ((-.6, 1.5, -2.6), (-.1, .2, -.1), 32), ((-2.6, .9, .9), (-1.2, .15, -.05), 38), ((.5, .7, -1.5), (-.1, .3, -.3), 38))):
        cam.location = (e[0], -e[2], e[1]); d = Vector((t[0], -t[2], t[1])) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = fl; sc.render.filepath = os.path.join(OUT, f'p{i}.png'); bpy.ops.render.render(write_still=True)
