# The bird of the Numb (src/numb/bird.js): no bird there is. As heavy as a big grouse, dark, deep in the breast, with a shaggy beard of long feathers under a thick hooked bill that stands out when it sings, a small
# pale-lidded eye, trousers, and a long barred tail. Laid feather by feather: every feather is a strip bent over what is under it, its vane, barbs and bars drawn by the game (uv: which kind, how far down it).
# Two sets of wings: folded on its sides, and open for flying, each on bones of its own, the one or the other drawn small.
#   python tools/blender/numbbird.py <out folder>        then  node tools/wolf-pack.mjs <out folder>        Front -z, metres, feet at nothing.
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
exec(open(os.path.join(HERE, 'goat.py'), encoding='utf8').read().split('\ndef goat(')[0].replace('os.path.abspath(__file__)', 'os.path.abspath(HERE)'))
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mixv = lambda a, b, k: a + (b - a) * k; CELLS = 6
INK, SOOT, ASH, UMB, HORN = V(.012, .013, .015), V(.030, .031, .034), V(.090, .092, .094), V(.052, .045, .038), V(.060, .056, .050)
# kinds of feather: 0 plain and loose, 1 finely barred, 2 pale at the edge, 3 a long quill, 4 down, 5 a hackle, narrow and pointed
B = {'trunk': ((0, .17, .03), None), 'breast': ((0, .235, -.055), 'trunk'), 'neck': ((0, .305, -.020), 'trunk'), 'throat': ((0, .350, -.085), 'neck'), 'head': ((0, .395, -.050), 'neck'), 'jaw': ((0, .390, -.090), 'head'), 'tail': ((0, .120, .085), 'trunk'), 'fold': ((0, .22, .02), 'trunk')}
for s, n in ((-1, 'L'), (1, 'R')): B[f'wing_{n}_1'] = ((s * .070, .285, -.005), 'trunk'); B[f'wing_{n}_2'] = ((s * .250, .285, -.045), f'wing_{n}_1'); B[f'wing_{n}_3'] = ((s * .385, .285, -.030), f'wing_{n}_2'); B[f'leg_{n}'] = ((s * .040, .105, .000), 'trunk'); B[f'foot_{n}'] = ((s * .043, .022, -.008), f'leg_{n}'); B[f'lid_{n}'] = ((s * .0320, .412, -.0835), 'head')
b = Goat(B); T = []; a = lambda bn, p, r, ra, rb, k=.05, sc=(1, 1, 1): T.append(L(bn, tuple(p), tuple(r), ra, rb, tuple(SOOT), k, sc))
a('trunk', (0, .125, .062), (0, .235, .012), .066, .094, k=.06, sc=(1, 1, 1)); a('trunk', (0, .235, .012), (0, .285, -.008), .092, .070, k=.06); a('breast', (0, .165, -.018), (0, .255, -.052), .072, .074, k=.06, sc=(1.05, 1, 1)); a('neck', (0, .290, -.020), (0, .370, -.040), .066, .050, k=.05); a('throat', (0, .330, -.070), (0, .372, -.076), .036, .030, k=.045); a('head', (0, .402, -.040), (0, .405, -.070), .0440, .0385, k=.03, sc=(.95, .95, 1)); a('head', (0, .398, -.085), (0, .392, -.104), .0260, .0190, k=.025, sc=(.95, 1, 1)); a('trunk', (0, .128, .080), (0, .098, .108), .040, .022, k=.04, sc=(1.25, .8, 1))
for s in (-1, 1): a('head', (s * .012, .4245, -.082), (s * .030, .4275, -.070), .0085, .0075, k=.014)
for s, n in ((-1, 'L'), (1, 'R')): a(f'leg_{n}', (s * .042, .118, -.004), (s * .044, .062, -.006), .036, .021, k=.03); a(f'leg_{n}', (s * .044, .062, -.006), (s * .043, .024, -.008), .017, .0105, k=.02)
solid = list(T); names = np.array([l.bone for l in solid])
def Gd(p, e=.0025): return unit(np.stack([(FIELD(solid, p + V(*(e if q == i else 0 for q in range(3)))) - FIELD(solid, p - V(*(e if q == i else 0 for q in range(3))))) for i in range(3)], 1))
def onto(p, off):
    for _ in range(4): p = p + Gd(p) * (off - FIELD(solid, p))[:, None] * .95
    return p
def wt(p, soft=.016): D = np.stack([l.d(p) for l in solid], 1); w = np.exp(-np.maximum(D - D.min(1, keepdims=True), 0) / soft); w[w < .06] = 0; return w / w.sum(1, keepdims=True)
def dct(row):
    d = {}
    for n, w in zip(names, row):
        if w > .02: d[n] = d.get(n, 0) + float(w)
    return d
b.flesh(solid, .0075, 'skin', lambda P, N, C: np.broadcast_to(SOOT * .7, C.shape) * (.6 + .8 * noise(P, 160)[:, None]), .016)
base, hairs = 0, []
# a feather: pts from root to tip (n x 3), the way it faces at each, half its width, its colour, its kind, how much its end curls up; the bones of each row
def lay(pts, nor, half, col, kind, W, curl=0., arch=.12):
    global base
    n = len(pts); tn = unit(np.gradient(pts, axis=0)); sd = unit(np.cross(tn, nor)); v = np.arange(n) / (n - 1); at = {u: (pts + sd * half * u + nor * ((arch * half if u == 0 else 0) + curl * v * v)[:, None], unit(nor + sd * u * .28), np.column_stack([np.full(n, (kind + .5 + u * .485) / CELLS), 1 - (.01 + .98 * v)])) for u in (-1, 0, 1)}
    for l, r in ((-1, 0), (0, 1)):   # two strips, the half on either side of the shaft
        for K_, i in (('P', 0), ('N', 1), ('U', 2)): b.hair[K_].append(np.stack([at[l][i], at[r][i]], 1).reshape(2 * n, -1))
        b.hair['C'].append(np.broadcast_to(col, (2 * n, 3))); b.hair['W'] += [w for w in W for _ in (0, 1)]; hairs.append((base, 2, n)); base += 2 * n
# ---------- the coat of the body, the neck, the head and the trousers
P0 = np.concatenate(b.P); F0 = np.array(b.F); ce = P0[F0].mean(1); ar = np.linalg.norm(np.cross(P0[F0[:, 2]] - P0[F0[:, 0]], P0[F0[:, 3]] - P0[F0[:, 1]]), axis=1) * .5; bn = names[np.stack([l.d(ce) for l in solid], 1).argmin(1)]
isH, isN, isL, isT = bn == 'head', np.isin(bn, ('neck', 'throat')), np.char.startswith(bn, 'leg'), bn == 'throat'; dens = np.where(isH, 6.5, np.where(isN, 2.6, np.where(isL, 2.4, 1.))) * 1.; eye = np.min([np.linalg.norm(ce - V(s * .036, .412, -.090), axis=1) for s in (-1, 1)], 0); dens[eye < .0125] = 0; dens[isH & (ce[:, 2] < -.082)] *= 2.2; dens[(ce[:, 2] < -.1165) & isH] = 0; dens[isL & (ce[:, 1] < .026)] = 0
N_ = 6200; pr = ar * dens; pick = R.choice(len(ce), N_, p=pr / pr.sum()); jt = R.random((N_, 2)); tri = P0[F0[pick]]; ro = (tri[:, 0] * (1 - jt[:, :1]) + tri[:, 1] * jt[:, :1]) * (1 - jt[:, 1:]) + (tri[:, 3] * (1 - jt[:, :1]) + tri[:, 2] * jt[:, :1]) * jt[:, 1:]; N0 = Gd(ro); k = bn[pick]; H_, N__, L_ = isH[pick], isN[pick], isL[pick]; back = step(-.1, .45, N0[:, 2] + .25 * N0[:, 1])
g0 = np.where(H_[:, None], np.column_stack([ro[:, 0] * 3, -.35 + 0 * ro[:, 0], np.ones(N_)]), np.where(L_[:, None], V(0, -1, .12), np.column_stack([ro[:, 0] * 1.5, -np.ones(N_), .30 * back - .05]))); g0 = unit(g0 + (R.random((N_, 3)) - .5) * .42); tg = unit(g0 - N0 * (g0 * N0).sum(1, keepdims=True)); Ln = np.where(H_, np.where(ro[:, 2] < -.084, .0095, .0145), np.where(N__, .030, np.where(L_, .026, .040 + .012 * back))) * (.8 + .45 * R.random(N_)); wd = Ln * np.where(H_, .30, np.where(L_, .26, .30 + .08 * R.random(N_))); rows = [ro]; nrs = [N0]; Ws = [wt(ro)]; M = 3
for i in range(1, M + 1): v = i / M; p = onto(rows[-1] + tg * (Ln / M)[:, None], .0006 + (.0035 + .0045 * R.random(N_)) * v * np.where(H_, .35, 1)); d = unit(p - rows[-1]); rows.append(p); nr = Gd(p); nrs.append(nr); tg = unit(d - nr * (d * nr).sum(1, keepdims=True)); Ws.append(wt(p))
for i in range(N_):
    y = ro[i, 1]; bk = back[i]; q = R.random(); col = mixv(INK, SOOT, .4 + .6 * R.random()); kind = 0
    if k[i] in ('trunk', 'breast') and bk > .5: kind = 1 if q < .55 else 2; col = mixv(SOOT, UMB, .7 * R.random()) * 1.25
    elif k[i] in ('trunk', 'breast'): kind = 1 if y < .215 + .02 * R.random() else 0; col = mixv(SOOT, ASH, .55 * step(.24, .14, y)) * (1 if kind else .8)
    elif N__[i]: kind = 5 if q < .75 else 0; col = mixv(INK, SOOT, R.random()) * 1.1
    elif H_[i]: kind = 0; col = mixv(INK, ASH, .5 * R.random() ** 2 + .25 * step(.010, .0, abs(abs(ro[i, 0]) - .028)) * (ro[i, 1] > .425))
    elif L_[i]: kind = 4; col = mixv(SOOT, ASH, .5 + .4 * R.random())
    lay(np.array([r[i] for r in rows]), np.array([r[i] for r in nrs]), wd[i], col * (.78 + .44 * R.random()), kind, [dct(w[i]) for w in Ws], .001 + .006 * R.random() ** 2 * (0 if H_[i] else 1))
# ---------- the beard: long narrow feathers from the chin and the throat, hanging, each on its own; they stand out when the throat fills
for i in range(330):
    u = R.random(); x = (R.random() - .5) * .062 * (1 - .35 * u); p = V(x, .385 - .085 * u, -.100 + .010 * u + abs(x) * .5); p = onto(p[None], .001)[0]; n = Gd(p[None])[0]; d = unit(V(x * 7, -1, -.62 + .15 * R.random()) + (R.random(3) - .5) * .55); ln = (.055 + .070 * R.random() ** 1.4) * (1.1 - .3 * u); P = [p]
    for j in range(1, 6): d = unit(d + V(0, -.22, .05)); q = P[-1] + d * ln / 5; dd = FIELD(solid, q[None])[0]; q = q + Gd(q[None])[0] * max(0, .003 + .002 * j - dd); P.append(q)
    P = np.array(P); lay(P, unit(np.array([n] * 6) + V(0, 0, -.35)), .0042 + .0022 * R.random(), mixv(INK, ASH, .15 + .45 * R.random() ** 2), 5, [{'throat': 1. if j else .8, 'neck': 0 if j else .2} for j in range(6)], .004 * R.random())
# ---------- a loose crest, laid back from the brow over the nape, and two darker tufts over the eyes that never lie flat
for i in range(90): u = R.random(); x = (R.random() - .5) * .046; p = onto(V(x, .447, -.082 + .062 * u)[None], .001)[0]; n = Gd(p[None])[0]; d = unit(V(x * 6, .42 - .25 * u, 1) + (R.random(3) - .5) * .35); ln = .026 + .026 * R.random(); P = np.array([p + d * ln * j / 4 - V(0, .020 * (j / 4) ** 2, 0) for j in range(5)]); lay(P, np.array([unit(n + V(0, .4, 0))] * 5), .0036 + .002 * R.random(), mixv(INK, ASH, .5 * R.random() ** 2), 5, [{'head': 1}] * 5, .003)
# ---------- the folded wings: quills that cross over the rump, three rows of cover, and the shoulder
for s in (-1, 1):
    for r, (n, ln, y0, half, kind, off) in enumerate(((11, .215, .225, .0145, 3, .008), (12, .150, .238, .0150, 3, .012), (14, .092, .262, .0150, 2, .016), (15, .066, .284, .0135, 1, .018), (15, .050, .300, .0120, 2, .017), (13, .042, .312, .0105, 1, .012))):
        for i in range(n):
            u = i / (n - 1); th = mixv(1.05 if r < 2 else .85, 3.12, u); th1 = mixv(1.95 if r < 2 else 1.25, 3.34, u); l = ln * (mixv(1., .80, u) if r < 2 else .88 + .24 * R.random()); pts = []
            for j in range(8): v = j / 7; an = mixv(th, th1, v * .95); y = y0 - .02 * u - l * v * .94; rr = .105 - .03 * v; pts.append(V(s * math.sin(an) * rr, max(y, .012), -math.cos(an) * rr + .01))
            v = np.arange(8) / 7; pts = onto(np.array(pts), off + .004 * u + .002 * v); pts[:, 2] += (.030 * v * v if r < 2 else 0); nr = unit(Gd(pts) + V(0, .15, .1)); lay(pts, nr, half * (.9 + .2 * R.random()), (mixv(SOOT, UMB, .6 * R.random()) if r > 1 else SOOT) * (.85 + .4 * R.random()) * (1.15 if r > 1 else 1), kind, [{'fold': 1}] * 8, .002 * R.random())
# ---------- the tail: fourteen long feathers, the middle ones longest, spread a little
for i in range(14):
    u = i / 13 * 2 - 1; ln = .245 - .050 * u * u; d = unit(V(u * .20, -.86, .50)); p0 = V(u * .026, .112, .098 + .004 * (1 - abs(u))); P = np.array([p0 + d * ln * (j / 7) + V(0, 0, -.018 * (j / 7) ** 2) for j in range(8)]); lay(P, np.array([unit(V(u * .35, .45, .85))] * 8), .0185, SOOT * (.9 + .4 * R.random()), 3, [{'tail': 1}] * 8, .0)
for i in range(46): u = R.random() * 2 - 1; ln = .07 + .05 * R.random(); d = unit(V(u * .25, -.80, .55 if i % 2 else .25)); z = 1 if i % 2 else -1; p0 = V(u * .030, .122, .098 + z * .006); P = np.array([p0 + d * ln * j / 4 for j in range(5)]); lay(P, np.array([unit(V(u * .35, .45 * z, .85 * z))] * 5), .0135, mixv(SOOT, UMB, R.random()) * 1.2, 2 if z > 0 else 1, [{'tail': 1}] * 5, .002)
# ---------- the open wings: ten fingers, thirteen behind the arm, and cover above and below
for s, n in ((-1, 'L'), (1, 'R')):
    def bone(x): w2 = step(.215, .285, x); w3 = step(.345, .425, x); return {f'wing_{n}_1': (1 - w2), f'wing_{n}_2': w2 * (1 - w3), f'wing_{n}_3': w2 * w3}
    def edge(x): return .285 + .010 * math.sin(x * 6), -.005 - .045 * step(.07, .25, x) + .020 * step(.27, .52, x)
    def fea(x, ang, ln, half, col, kind, dy, dz=0., row=8, bend=.0):
        y, z = edge(x); d = V(s * math.cos(ang), 0, math.sin(ang)); P = np.array([V(s * x, y + dy, z + dz) + d * ln * j / (row - 1) + V(0, .012 * math.sin(math.pi * j / (row - 1) * .8) + bend * (j / (row - 1)) ** 2, 0) for j in range(row)]); lay(P, np.array([V(0, 1. if dy >= 0 else -1., 0)] * row), half, col, kind, [bone(x + (.06 if x > .4 else 0))] * row)
    for i in range(10): u = i / 9; fea(mixv(.520, .392, u), mixv(.22, 1.28, u), mixv(.235, .215, u), .0165, SOOT * (.9 + .3 * R.random()), 3, .0008 * i, bend=.012 * (1 - u))
    for i in range(13): u = i / 12; fea(mixv(.380, .055, u), mixv(1.32, 1.62, u), mixv(.200, .165, u), .0175, SOOT * (.9 + .3 * R.random()), 3, -.001 + .0006 * i)
    for up in (1, -1):
        for r, (cn, ln, dz) in enumerate(((26, .115, -.004), (28, .080, -.010), (30, .055, -.016), (30, .038, -.020))):
            for i in range(cn): u = (i + .4 * R.random()) / cn; x = mixv(.530, .035, u); fea(x, mixv(.45, 1.6, min(1, u * 1.9)), ln * (.85 + .3 * R.random()) * (.72 if x > .45 else 1), .0135 - .001 * r, (mixv(SOOT, UMB, R.random()) * 1.2 if up > 0 else mixv(SOOT, ASH, .5 * R.random())), (2, 1, 2, 1)[r] if up > 0 else 1, up * (.004 + .0035 * r), dz, 5)
    b.rod(f'wing_{n}_1', [(s * .055, .284, .004), (s * .150, .284, -.018), (s * .250, .285, -.043)], [.020, .014, .010], SOOT, 'skin', 10); b.rod(f'wing_{n}_2', [(s * .245, .285, -.043), (s * .385, .285, -.031)], [.0105, .0085], SOOT, 'skin', 10); b.rod(f'wing_{n}_3', [(s * .380, .285, -.031), (s * .520, .285, -.024)], [.0085, .003], SOOT, 'skin', 8)
# ---------- the bill: thick, bowed, hooked, closed over a shorter lower half; nostrils under bristles
def horn(bone_, top, ha, wa, col): 
    n, m = len(top), 14; P, F, C = [], [], []
    for i, p in enumerate(top):
        t = i / (n - 1)
        for q in range(m): h = 2 * math.pi * q / m; r = 1 - .12 * abs(math.sin(2 * h)); P.append(p + V(math.sin(h) * wa(t) * r, math.cos(h) * ha(t) * r, 0)); C.append(col * (.8 + .35 * R.random()) * (1 + .5 * t))
    for i in range(n - 1):
        for q in range(m): e = i * m; F.append((e + q, e + (q + 1) % m, e + m + (q + 1) % m, e + m + q))
    F.append(tuple((n - 1) * m + q for q in range(m))); b.add(np.array(P), F, np.array(C), [{bone_: 1}] * len(P), 'horn')
horn('head', [V(0, .3990 - .004 * t - .022 * t ** 3.2, -.098 - .047 * math.sin(t * 1.50)) for t in np.linspace(0, 1, 18)], lambda t: .0160 * (1 - t) ** .55 + .0008, lambda t: .0135 * (1 - t) ** .6 + .0008, HORN * .8)
horn('jaw', [V(0, .3875 + .001 * t, -.096 - .034 * t) for t in np.linspace(0, 1, 12)], lambda t: .0062 * (1 - t) ** .5 + .0006, lambda t: .0100 * (1 - t) ** .55 + .0006, HORN * .6)
for i in range(260): s = R.choice((-1, 1)); p = V(s * (.004 + .009 * R.random()), .396 + .012 * R.random(), -.100 - .006 * R.random()); b.blade('head', p, unit(V(s * .35, -.15 - .5 * R.random(), -1)), V(0, 1, 0), .015 + .017 * R.random(), .0008, tuple(INK), tuple(SOOT), 'lash', bend=.2 * R.random(), n=3, tipw=.1)
# ---------- eyes, small and dark, with pale scaly lids; a brow above
for s, n in ((-1, 'L'), (1, 'R')):
    c = V(*B[f'lid_{n}'][0]); g = unit(V(s * .82, .03, -.56)); up = unit(V(0, 1, 0) - g * g[1]); rt = np.cross(up, g); r = .0104; P, F, U = [], [], []
    for i in range(15):
        for q in range(24): t, ph = math.pi * i / 14, 2 * math.pi * q / 24; P.append(c + (g * math.cos(t) + (rt * math.cos(ph) + up * math.sin(ph)) * math.sin(t)) * r * (1 + .06 * max(0, math.cos(t)) ** 6)); U.append((.5 + .5 * math.cos(ph) * min(1.1, math.sin(t) / .9 if t < 1.571 else 1.1), .5 + .5 * math.sin(ph) * min(1.1, math.sin(t) / .9 if t < 1.571 else 1.1)))
    for i in range(14):
        for q in range(24): F.append((i * 24 + q, i * 24 + (q + 1) % 24, (i + 1) * 24 + (q + 1) % 24, (i + 1) * 24 + q))
    b.add(np.array(P), F, V(1, 1, 1), [{'head': 1}] * len(P), 'eye', np.array(U))
    for bone_, d0, wide in ((f'lid_{n}', unit(up + g * .06), 1.02), ('head', unit(-up - g * .06), .98)):
        x = unit(np.cross(d0, V(.1, .2, 1.))); y = np.cross(d0, x); LP, N1, M1 = [c + d0 * r * 1.10], 8, 24
        for i in range(1, N1 + 1): LP += [c + r * (1.10 + (.10 if i == N1 - 1 else 0)) * (d0 * math.cos(wide * i / N1) + math.sin(wide * i / N1) * (x * math.cos(q / M1 * 6.2832) + y * math.sin(q / M1 * 6.2832))) for q in range(M1)]
        LF = [(0, 1 + q, 1 + (q + 1) % M1) for q in range(M1)] + [(1 + (i - 1) * M1 + q, 1 + i * M1 + q, 1 + i * M1 + (q + 1) % M1, 1 + (i - 1) * M1 + (q + 1) % M1) for i in range(1, N1) for q in range(M1)]; b.add(np.array(LP), LF, V(.200, .190, .180), [{bone_: 1}] * len(LP), 'lid')
# ---------- feet: feathered to the toes, three before and one behind, bowed over what it sits on, and claws
for s, n in ((-1, 'L'), (1, 'R')):
    for an, ln in ((-.42, .044), (.03, .052), (.46, .044), (math.pi - .25 * s, .032)):
        o = V(s * .043, .013, -.008); d = V(math.sin(an) * 1., 0, -math.cos(an)); rr = .030
        q = [o + d * ln * t + V(0, .006 * math.sin(math.pi * min(1, t * 1.15)) - .016 * t ** 2.2, 0) for t in np.linspace(0, 1, 11)]; b.rod(f'foot_{n}', [tuple(p) for p in q], [.0062 - .0016 * t + .0010 * math.sin(t * 19) for t in np.linspace(0, 1, 11)], ASH * .8, 'toe', 10); e = q[-1]; b.rod(f'foot_{n}', [tuple(e + d * .017 * math.sin(t * 1.6) + V(0, -.016 * (1 - math.cos(t * 1.6)), 0)) for t in np.linspace(0, 1, 8)], [.0040 * (1 - t) ** .7 + .0002 for t in np.linspace(0, 1, 8)], INK * 1.4, 'horn', 8)
        for i in range(26): t = .02 + .62 * R.random(); p = q[int(t * 10)] + V(0, .004, 0); sd = unit(np.cross(d, V(0, 1, 0))); f = (R.random() - .5) * 2.6; nn = unit(V(0, 1, 0) * math.cos(f) + sd * math.sin(f)); P = np.array([p + nn * .0025 + d * .011 * j - V(0, .0035 * j * t, 0) + nn * .0008 * j for j in range(3)]); lay(P, np.array([nn] * 3), .0036, mixv(SOOT, ASH, .4 + .5 * R.random()), 4, [{f'foot_{n}': 1}] * 3)
b.save('numbbird', {'skin': (.9, False), 'horn': (.45, False), 'eye': (.05, False), 'lid': (.7, True), 'lash': (.7, True), 'toe': (.8, False), 'hair': (.8, True)}, 99999, hairs)
