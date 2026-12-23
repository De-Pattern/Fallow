# People, and the beasts whose movements were already made: new flesh for bodies that keep the bones and the clips they had (tools/beings-reskin.mjs puts it on them). Same tools as creatures.py.
#   python tools/blender/folk.py <out folder> [figure|mirror|gleaner|rabbit|cow|heron|owl ...]        (the bones' places are read from joints.json in that folder: node tools/beings-reskin.mjs joints)
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
JO = json.load(open(os.path.join(OUT, 'joints.json')))
def bones(m): return {n: (tuple(v[0]), v[1]) for n, v in JO[m].items()}
def fbm(p, f, s=0): return noise(p, f, s) * .55 + noise(p, f * 2.3, s + 1) * .3 + noise(p, f * 5.1, s + 2) * .15
# a head of half-height u about C (the middle of the eyes' line), looking +z. gaunt: 0 to 1. Returns its limbs
def skull(bn, jaw, C, u, col, g=.5, lean=0., nose=1., age=0.):
    C = V(*C); cs, sn = math.cos(lean), math.sin(lean)
    def q(x, y, z): return tuple(C + u * V(x, y * cs - z * sn, y * sn + z * cs))
    def l(a, b, ra, rb, k=.09, sc=(1, 1, 1), bone=None, cut=False, c=None): return L(bone or bn, q(*a), q(*b), ra * u, rb * u, c or col, k * u, sc, cut)
    A = [l((0, .4, -.2), (0, .38, .1), .6, .545, .2, (.86, 1, 1)), l((0, .16, -.46), (0, .05, -.3), .4, .36, .2, (.95, 1, 1)), l((0, .22, .38), (0, .3, .3), .32, .4, .2, (1.12, 1, 1)), l((0, -.2, .28), (0, -.52, .36), .4, .29, .14, (.86 - .1 * g, 1, 1)), l((0, -.47, .42), (0, -.55, .44), .27, .24, .1, (.8, .9, 1)), l((0, -.86, .52), (0, -.84, .5), .125, .12, .12, (1.25, .9, 1), jaw), l((0, .0, .56), (0, -.27, .79), .055, .085, .09, (.85, 1, 1)), l((0, -.27, .79), (0, -.3, .81), .078 * nose, .07 * nose, .05), l((0, -.36, .66), (0, -.44, .66), .07, .06, .07), l((-.13, -.475, .635), (0, -.455, .69), .042, .05, .05), l((.13, -.475, .635), (0, -.455, .69), .042, .05, .05), l((-.12, -.565, .625), (.12, -.565, .625), .05, .05, .05, bone=jaw), l((-.17, -.517, .68), (.17, -.517, .68), .013, .013, .02, cut=True), l((0, -.7, .5), (0, -.69, .5), .13, .13, .1, bone=jaw)]
    for s in (-1, 1): A += [l((s * .43, -.3, -.02), (s * .39, -.56, .1), .12, .125, .1, bone=jaw), l((s * .39, -.56, .1), (s * .14, -.84, .47), .115, .1, .1, bone=jaw), l((s * .33, -.2, .44), (s * .47, -.13, .16), .1, .075, .11), l((s * .1, .115, .625), (s * .34, .1, .5), .085, .07, .1), l((s * .055, -.3, .72), (s * .075, -.31, .69), .055 * nose, .05 * nose, .035), l((s * .235, -.02, .69), (s * .25, -.02, .74), .125 + .03 * g, .15, .12, cut=True), l((s * (.44 - .03 * g), -.42, .34), (s * .4, -.5, .3), .06 * g + .01, .05 * g + .01, .2, cut=True), l((s * .52, .13, .3), (s * .56, .12, .1), .05, .06, .24, cut=True), l((s * .23, .035, .555), (s * .3, .03, .53), .062, .055, .04), l((s * .23, -.085, .565), (s * .3, -.08, .54), .05, .045, .04), l((s * .035, -.335, .77), (s * .035, -.32, .74), .016, .016, .015, cut=True),
        l((s * .565, .1, -.02), (s * .6, .13, -.09), .07, .065, .05, (.4, 1, 1)), l((s * .6, .13, -.09), (s * .585, -.12, -.06), .065, .055, .05, (.42, 1, 1)), l((s * .565, -.12, -.04), (s * .555, -.21, .0), .055, .042, .04, (.5, 1, 1)), l((s * .63, .04, -.03), (s * .62, -.06, -.02), .035, .028, .03, cut=True)]
    if age: A += [l((s * .13, -.32, .67), (s * .25, -.56, .56), .02, .015, .05, cut=True) for s in (-1, 1)] + [l((-.26, .27 + .1 * i, .7 - .035 * i), (.26, .27 + .1 * i, .7 - .035 * i), .012, .012, .035, cut=True) for i in range(3)]
    return A, q
def eyes(b, bn, q, u, iris, deep=0., r=.118, white=(.36, .33, .3), pupil=(.003, .003, .003), which=None):
    for s in (-1, 1): bo = which[s] if which else bn; c = V(*q(s * .245, -.022, .545 - deep)); d = V(*q(s * .245, -.03, 1.4)) - c; d /= np.linalg.norm(d); b.ball(bo, c, r * u, white, 'eye', n=9); b.ball(bo, c + d * r * u * .2, r * u * .86, iris, 'eye', n=8); b.ball(bo, c + d * r * u * .55, r * u * .52, pupil, 'eye', n=7)

# ---------- the tall one, bare: a person in everything but how long it goes on. The right arm is a hand longer than the left (its bones are)
def person(col, dress=False):
    J = {n: V(*p[0]) for n, p in bones('figure').items()}; o = []; j = lambda n: tuple(J[n]); D = tuple(np.array(col) * .7)
    H, uu = (0, 2.175, .052), .178; hd, q = skull('Head', 'Head', H, uu, col, 1., .06, .95); o += hd
    T = lambda bn, a, b, ra, rb, k=.03, sc=(1, 1, 1), cut=False, c=col: o.append(L(bn, a, b, ra, rb, c, k, sc, cut))
    T('Neck', (0, 1.78, .0), (0, 2.03, .035), .062, .056, .05); T('Chest', (0, 1.69, -.012), (0, 1.52, .004), .128, .118, .06, (1.08, 1, .78)); T('Spine', (0, 1.5, .0), (0, 1.3, .0), .098, .088, .08, (1.02, 1, .74)); T('Hips', (0, 1.2, -.005), (0, 1.13, -.01), .108, .106, .07, (1.14, 1, .84)); T('Neck', (0, 1.98, .085), (0, 1.88, .072), .018, .014, .02)
    for y in range(13): T('Chest' if y > 5 else 'Spine', (0, 1.24 + y * .046, -.094 - .018 * math.sin(y * .24)), (0, 1.25 + y * .046, -.096 - .018 * math.sin(y * .24)), .0125, .0125, .018)
    for s, n in ((-1, 'Right'), (1, 'Left')):
        X = lambda x, y, z: (s * x, y, z); sh, el, wr, hp, kn, an = J[n + 'Arm'], J[n + 'ForeArm'], J[n + 'Hand'], J[n + 'UpLeg'], J[n + 'Leg'], J[n + 'Foot']
        T(n + 'Shoulder', X(.02, 1.795, .055), X(.18, 1.815, .012), .0165, .019, .022); T('Chest', X(.1, 1.7, .062), X(.17, 1.74, .035), .05, .04, .05, (1, .8, .6)); T('Chest', X(.09, 1.7, -.075), X(.1, 1.55, -.085), .052, .026, .035, (.9, 1, .5)); T('Neck', X(.045, 1.94, .0), X(.13, 1.815, -.02), .03, .035, .05); T('Neck', X(.052, 2.05, .015), X(.012, 1.81, .062), .0145, .013, .018)
        for r in range(8): y = 1.695 - r * .041; T('Chest', X(.075 + .003 * r, y + .035, -.085), X(.132 - .004 * max(0, r - 4), y - .005, .0), .0088, .0092, .014); T('Chest', X(.132 - .004 * max(0, r - 4), y - .005, .0), X(.05 + .008 * r, y - .045 + .004 * r, .088 - .003 * r), .0092, .0075, .014)
        T('Hips', X(.075, 1.235, -.07), X(.125, 1.2, .03), .026, .021, .035); T('Hips', X(.06, 1.09, -.06), X(.07, 1.06, -.055), .07, .06, .05)
        T(n + 'Arm', tuple(sh + V(-s * .008, .005, 0)), tuple(sh + (el - sh) * .3), .052, .041, .04); T(n + 'Arm', tuple(sh + (el - sh) * .25), tuple(el), .037, .028, .03); T(n + 'Arm', tuple(sh + (el - sh) * .35 + V(0, 0, .018)), tuple(sh + (el - sh) * .7 + V(0, 0, .016)), .024, .02, .03); T(n + 'ForeArm', tuple(el + V(0, .0, -.02)), tuple(el + V(0, -.02, -.018)), .019, .017, .02)
        T(n + 'ForeArm', tuple(el), tuple(el + (wr - el) * .35), .031, .033, .03); T(n + 'ForeArm', tuple(el + (wr - el) * .35), tuple(wr), .032, .0185, .03, (1, 1, .85)); T(n + 'ForeArm', tuple(wr + V(s * .012, .02, -.012)), tuple(wr + V(s * .013, .012, -.012)), .01, .01, .012)
        hb = n + 'Hand'; mid = J[hb + 'Middle1']; T(hb, tuple(wr), tuple(wr * .45 + mid * .55), .021, .024, .02, (1.25, 1, .66))
        for f in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'):
            a, b, c = (J[f'{hb}{f}{i}'] for i in (1, 2, 3)); e = c + (c - b) * V(.85, .95, .2) + V(0, 0, .004); k = {'Index': 1, 'Middle': 1.05, 'Ring': .97, 'Pinky': .84, 'Thumb': 1.18}[f]
            if f != 'Thumb': T(hb, tuple(wr + (a - wr) * .15), tuple(a), .0135, .0135 * k, .014, (1, 1, .8)); T(hb, tuple(a + V(0, .004, -.007)), tuple(a + V(0, 0, -.006)), .009 * k, .009 * k, .009)
            else: T(hb, tuple(wr + (a - wr) * .1), tuple(a), .016, .017, .018)
            T(f'{hb}{f}1', tuple(a), tuple(b), .0112 * k, .0094 * k, .005); T(f'{hb}{f}2', tuple(b), tuple(c), .0104 * k, .0084 * k, .005); T(f'{hb}{f}3', tuple(c), tuple(e), .0092 * k, .0056 * k, .005)
        T(n + 'UpLeg', tuple(hp + V(s * .012, .02, 0)), tuple(hp + (kn - hp) * .45), .083, .064, .05, (.95, 1, 1)); T(n + 'UpLeg', tuple(hp + (kn - hp) * .4), tuple(kn), .064, .046, .05); T(n + 'UpLeg', tuple(hp + (kn - hp) * .55 + V(-s * .018, 0, .022)), tuple(hp + (kn - hp) * .86 + V(-s * .02, 0, .026)), .032, .024, .04); T(n + 'Leg', tuple(kn + V(0, .01, .036)), tuple(kn + V(0, -.018, .034)), .025, .021, .025)
        T(n + 'Leg', tuple(kn), tuple(kn + (an - kn) * .3 + V(0, 0, -.022)), .044, .045, .04); T(n + 'Leg', tuple(kn + (an - kn) * .3 + V(0, 0, -.018)), tuple(an), .043, .0245, .05); T(n + 'Leg', tuple(kn + (an - kn) * .15 + V(0, 0, .026)), tuple(an + V(0, .02, .014)), .017, .013, .025); T(n + 'Leg', tuple(an + V(s * .021, .0, .0)), tuple(an + V(-s * .021, .008, .003)), .014, .015, .015)
        F = n + 'Foot'; T(F, tuple(an + V(0, -.01, -.012)), tuple(an + V(0, -.068, -.042)), .027, .027, .03); T(F, tuple(an + V(0, -.02, .02)), tuple(an + V(s * .006, -.078, .135)), .032, .019, .035, (1.05, 1, 1)); T(F, tuple(an + V(s * .02, -.084, -.03)), tuple(an + V(s * .025, -.088, .12)), .017, .0145, .025)
        for i, (x, l, r) in enumerate(((-.026, .062, .0135), (-.006, .06, .0095), (.01, .052, .0088), (.0245, .042, .0082), (.038, .03, .0078))): T(F, tuple(an + V(s * (x + .004), -.084, .13 - abs(x) * .3)), tuple(an + V(s * (x + .006), -.0915, .13 + l - abs(x) * .3)), r * 1.05, r, .008)
    return o, q, uu
def fleshcol(col):
    def paint(P, N, C): n = fbm(P, 9)[:, None]; v = np.clip(1 - np.abs(noise(P, 13, 5) - .5) * 13, 0, 1)[:, None]; low = np.clip(1 - P[:, 1:2] / 1.0, 0, 1); return C * (.55 + .9 * n) * (1 - .25 * v) * (1 - .35 * low)
    return paint
def body(name, col, extra=None, tris=24000, eye=True):
    o, q, u = person(col); b = Body(bones('figure')); p = fleshcol(col); cut = 1.93
    b.flesh(o, .0056, 'skin', p, .014, box=(V(-1, 2.0, -1), V(1, 3, 1))); b.flesh(o, .0105, 'skin', p, .014, box=(V(-.31, -.1, -1), V(.31, 2.003, 1)))
    b.flesh(o, .0105, 'skin', p, .012, box=(V(-1, 1.0, -1), V(-.307, 2, 1))); b.flesh(o, .0105, 'skin', p, .012, box=(V(.307, 1.0, -1), V(1, 2, 1))); b.flesh(o, .0048, 'skin', p, .006, box=(V(-1, .4, -1), V(-.307, 1.004, 1))); b.flesh(o, .0048, 'skin', p, .006, box=(V(.307, .4, -1), V(1, 1.004, 1)))
    if eye: eyes(b, 'Head', q, u, (.03, .032, .03), .03, white=(.075, .075, .07))
    if extra: extra(b, o, q, u)
    b.save(name, {'skin': (.62, False), 'eye': (.08, False), 'gown': (.9, True), 'hair': (.55, True)}, tris)
def figure(): body('figure', (.034, .0335, .036))
# the pair in the glass wear what they were put to bed in: a long shift, worn thin, and one of them its hair over its face
def mirror():
    def extra(b, o, q, u):
        P, F, W, C = [], [], [], []; rows, cols = 54, 84
        for i in range(rows):
            t = i / (rows - 1); y = 1.815 - 1.42 * t
            for k in range(cols):
                a = k / cols * 2 * math.pi; ca, sa = math.cos(a), math.sin(a); sh = math.sin(min(1, t * 9) * math.pi / 2); w = (.075 + .118 * sh) if t < .12 else .19 + .012 * math.sin((t - .12) * 5) + .1 * max(0, t - .3); d = .06 + .062 * sh if t < .12 else .125 + .075 * max(0, t - .1)
                fold = (.5 + .5 * math.sin(a * 9 + 2.2 * math.sin(a * 2 + t * 2.1) + t * 1.3)) ** 1.6 * .052 * max(0, t - .16) ** .8 + .012 * math.sin(a * 23 + t * 5) * max(0, t - .2); hang = 1 + (fold - .02 * t) / .2; P.append((ca * w * hang, y + .018 * math.sin(a * 5 + 1) * t - (.03 * abs(ca) if t < .12 else 0), sa * d * hang + .004)); n = noise(np.array([[ca, t * 3, sa]]), 3)[0]; st = max(0, t - .72) * 2.2; c = V(.215, .205, .18) * (.62 + .5 * n) * (1 - .55 * st) * (.72 + .5 * fold / (.052 * max(.2, t))); C.append(np.clip(c, .012, .6))
                if t < .3: W.append({'Chest': 1})
                elif t < .5: g = (t - .3) / .2; W.append({'Chest': 1 - g, 'Hips': g})
                else: g = min(.62, (t - .5) * 1.5); x = np.clip(ca * 1.6 * .5 + .5, 0, 1); W.append({'Hips': 1 - g, 'LeftUpLeg': g * x * .55, 'RightUpLeg': g * (1 - x) * .55, 'LeftLeg': g * x * .45, 'RightLeg': g * (1 - x) * .45})
        for i in range(rows - 1):
            for k in range(cols):
                if i > rows - 6 and noise(np.array([[k * .31, i * .5, 0]]), 1.1, 4)[0] > .56: continue
                F.append((i * cols + k, (i + 1) * cols + k, (i + 1) * cols + (k + 1) % cols, i * cols + (k + 1) % cols))
        b.add(np.array(P), F, np.array(C), W, 'gown')
        for i in range(330):   # hair: long, wet, in locks, parted over the face so that what is under it is guessed at
            a = R.random() * 2 * math.pi; th = R.random() * 1.15; r0 = V(math.sin(th) * math.cos(a) * .52, .36 + math.cos(th) * .56, -.1 + math.sin(th) * math.sin(a) * .66); front = math.sin(a) > .35; ln = (.42 + .32 * R.random()) * (1 if not front else .82); p = V(*q(*r0)); out = V(math.cos(a), 0, math.sin(a)); pts = [p]; side = V(-math.sin(a), 0, math.cos(a))
            for k in range(1, 9): t = k / 8; rad = .098 + .02 * math.sin(t * 3) + .012 * R.random(); y = p[1] - ln * t; c0 = V(0, 0, .052); tgt = c0 + V(math.cos(a) * rad * .92, 0, math.sin(a) * rad * (1.28 if front else 1.05)); m = min(1, t * 4); pts.append(V(p[0] * (1 - m) + tgt[0] * m, y + (.03 * (1 - m)), p[2] * (1 - m) + tgt[2] * m) + side * .006 * math.sin(t * 9 + i))
            w = .0075 + .006 * R.random(); Q, G2, Wt, Cc = [], [], [], []
            for k, c in enumerate(pts):
                t = k / 8
                for e in (-1, 1): Q.append(c + side * e * w * (1 - .75 * t) + out * .001 * e); Wt.append({'Head': 1 - max(0, t - .35) * .8, 'Chest': max(0, t - .35) * .8}); Cc.append(V(.02, .018, .017) * (.6 + .9 * R.random()))
            for k in range(8): G2.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
            b.add(np.array(Q), G2, np.array(Cc), Wt, 'hair')
    body('mirror', (.2, .19, .178), extra, 36000)

# ---------- the kneeling man: a suit that has been slept in and rained on, a bald head with a real skull under it, hands with every joint. Front +z; the pumpkin's flesh is his old one's
def gleaner():
    J = {n: V(*p[0]) for n, p in bones('gleaner').items()}; K, D, S = (.026, .026, .029), (.016, .016, .018), (.4, .265, .205); b = Body(bones('gleaner')); o = []
    T = lambda bn, a, b_, ra, rb, k=.02, sc=(1, 1, 1), c=K, cut=False: o.append(L(bn, tuple(a), tuple(b_), ra, rb, c, k, sc, cut))
    T('Spine', (0, .33, -.015), (0, .42, .02), .125, .122, .05, (1.12, 1, .95)); T('Spine', (0, .42, .03), (0, .6, .125), .122, .12, .05, (1.12, 1, .9)); T('Spine', (0, .6, .11), (0, .66, .14), .115, .085, .05, (1.35, .8, .95)); T('Spine', (0, .7, .15), (0, .735, .175), .062, .056, .03, (1.1, 1, 1)); T('Burial', (0, .27, -.03), (0, .3, .02), .13, .12, .06, (1.15, .85, 1.05))
    for s, n in ((-1, '-1'), (1, '1')):
        sh, el, wr = J['Shoulder' + n], J['Elbow' + n], J['Hand' + n]; T('Shoulder' + n, sh + V(-s * .03, .012, -.015), sh + V(0, 0, .02), .062, .058, .04); T('Shoulder' + n, sh, el, .057, .047, .03); T('Elbow' + n, el, wr - V(0, 0, .035), .047, .036, .02); T('Elbow' + n, wr - V(0, 0, .05), wr - V(0, 0, .03), .04, .0395, .006)
        T('Burial', (s * .075, .26, .0), (s * .115, .1, .29), .092, .073, .05); T('Burial', (s * .115, .1, .29), (s * .118, .085, .3), .072, .068, .04); T('Burial', (s * .115, .068, .28), (s * .1, .055, -.2), .06, .04, .04); T('Burial', (s * .1, .05, -.2), (s * .098, .048, -.235), .043, .045, .01); T('Burial', (s * .098, .04, -.24), (s * .1, .02, -.33), .036, .034, .02, c=(.012, .011, .01)); T('Burial', (s * .1, .02, -.33), (s * .104, .03, -.352), .034, .024, .02, c=(.012, .011, .01)); T('Spine', (s * .1, .3, -.03), (s * .13, .27, .09), .05, .03, .05, (1, 1.2, 1))
        T('Spine', (s * .02, .735, .235), (s * .064, .64, .262), .011, .022, .01, (1, 1, .5), D); T('Spine', (s * .064, .64, .262), (s * .024, .49, .205), .021, .01, .01, (1, 1, .5), D); T('Spine', (s * .03, .765, .2), (s * .055, .745, .14), .011, .012, .008, (1, 1, 1), (.3, .29, .27)); T('Spine', (s * .055, .75, .145), (0, .765, .105), .013, .012, .01, (1, 1, 1), D)
    def disp(P, N): a = np.abs(P[:, 0]); f = np.abs(np.sin(P[:, 2] * 88 + P[:, 1] * 41 + 5 * noise(P, 11, 3))) ** 2.2; el = np.exp(-((P[:, 2] - .46) / .07) ** 2) * (a > .1) * (P[:, 1] > .5) + np.exp(-((P[:, 1] - .42) / .07) ** 2) * (a < .17) * .8 + np.exp(-((P[:, 2] - .19) / .09) ** 2) * (P[:, 1] < .25); return (f * .0075 * np.clip(el + .16, 0, 1) - .0025) + (fbm(P, 26, 6) - .5) * .008
    def paint(P, N, C): n = fbm(P, 24)[:, None]; mud = np.clip(1 - P[:, 1:2] / .13, 0, 1) * (.45 + .8 * noise(P, 30, 8)[:, None]); wear = np.clip((noise(P, 50, 2)[:, None] - .62) * 3, 0, 1); C = C * (.6 + .75 * n) + V(.022, .021, .02) * wear; front = (np.abs(P[:, 0]) < .055 - (.73 - P[:, 1]) * .2) & (P[:, 1] > .49) & (P[:, 1] < .74) & (N[:, 2] > .2); C[front] = V(.31, .3, .275) * (.55 + .55 * n[front]); tie = (np.abs(P[:, 0]) < .0145 + (.72 - P[:, 1]) * .035) & front; C[tie] = V(.03, .012, .013) * (.6 + n[tie]); return C * (1 - np.clip(mud, 0, .85)) + V(.06, .047, .034) * np.clip(mud, 0, .85)
    b.flesh(o, .0062, 'suit', paint, .02, disp=disp)
    for i in range(3): b.ball('Spine', (.012, .5 - .055 * i, .213 - .042 * i), .0075, (.01, .01, .01), 'eye', (1, 1, .5), 5)
    u, C0 = .1135, (0, .8205, .272); h, q = skull('Occiput', 'Mandible', C0, u, S, .72, .1, 1.05, 1); h += [L('Spine', (0, .69, .15), (0, .76, .205), .05, .047, S, .03), L('Occiput', (0, .75, .2), (0, .81, .235), .047, .05, S, .03), L('Occiput', (0, .745, .252), (0, .765, .262), .012, .01, S, .012)]
    for s in (-1, 1): h.append(L('Spine', (s * .02, .7, .205), (s * .04, .775, .225), .009, .009, S, .012))
    qe = [V(*q(s * .245, -.02, .62)) for s in (-1, 1)]
    def pskin(P, N, C):
        n = fbm(P, 40)[:, None]; C = C * (.72 + .5 * n); red = np.zeros((len(P), 1))
        for c, r in ((q(0, -.28, .85), .028), (q(.4, -.25, .5), .034), (q(-.4, -.25, .5), .034), (q(.6, 0, -.05), .02), (q(-.6, 0, -.05), .02)): red += np.exp(-(np.linalg.norm(P - V(*c), axis=1) / r) ** 2)[:, None]
        C = C * (1 - .3 * red) + V(.36, .13, .1) * .3 * red; dk = sum(np.exp(-(np.linalg.norm(P - c, axis=1) / .0175) ** 2)[:, None] for c in qe); C = C * (1 - .5 * np.clip(dk, 0, 1)); st = np.clip((V(*C0)[1] - .035 - P[:, 1:2]) * 26, 0, 1) * np.clip((P[:, 2:3] - .27) * 22, 0, 1) * (noise(P, 420, 3)[:, None] * .5 + .3); C = C * (1 - .55 * st); lip = np.exp(-(np.abs(P[:, 1] - q(0, -.51, .7)[1]) / .0062) ** 2) * np.exp(-(P[:, 0] / .017) ** 2) * (P[:, 2] > q(0, 0, .55)[2]); C = C * (1 - .5 * lip[:, None]) + V(.19, .075, .06) * .5 * lip[:, None]; top = np.clip((P[:, 1:2] - .86) * 12, 0, 1) * np.clip((noise(P, 75, 9)[:, None] - .66) * 5, 0, 1); hair = np.clip((.26 - P[:, 2:3]) * 30, 0, 1) * np.clip((P[:, 1:2] - .775) * 40, 0, 1) * np.clip((.895 - P[:, 1:2]) * 26, 0, 1) * (.55 + .45 * noise(P, 500, 1)[:, None]); C = C * (1 - .4 * top) ; return C * (1 - .7 * hair) + V(.1, .095, .09) * .7 * hair
    b.flesh(h, .0027, 'flesh', pskin, .006, box=(V(-1, .725, .1), V(1, 2, 1))); eyes(b, 'Occiput', q, u, (.055, .06, .055), .015, r=.105, white=(.33, .27, .24), which={-1: 'Eclipse-1', 1: 'Eclipse1'})
    for s, n in ((-1, '-1'), (1, '1')):   # his hands, held half shut, palms in
        w = J['Hand' + n]; hh = 'Hand' + n; m = []; X = lambda x, y, z: tuple(w + V(-s * x, y, z)); m.append(L(hh, X(0, 0, -.045), X(0, 0, .012), .0225, .022, S, .015, (.82, 1, 1))); m.append(L(hh, X(.002, .0, .015), X(.006, .0, .062), .027, .029, S, .02, (.52, 1.25, 1)))
        for i, (y, l) in enumerate(((.029, .9), (.0105, 1), (-.0085, .94), (-.026, .76))): a, c = V(.006, y, .072), .0085 * (1 if i < 3 else .86); p1 = a + V(.012, 0, .034) * l; p2 = p1 + V(.021, -.001, .013) * l; p3 = p2 + V(.017, -.002, -.008) * l; m += [L(hh, X(.003, y * .8, .03), X(*a), c, c * 1.1, S, .008), L(hh, X(a[0] - .005, a[1], a[2]), X(a[0] - .004, a[1], a[2] + .002), c * .8, c * .8, S, .006), L(hh, X(*a), X(*p1), c, c * .9, S, .0045), L(hh, X(*p1), X(*p2), c * .95, c * .84, S, .0045), L(hh, X(*p2), X(*p3), c * .86, c * .6, S, .0045)]
        m += [L(hh, X(.012, .018, .008), X(.026, .031, .04), .0135, .0115, S, .012), L(hh, X(.026, .031, .04), X(.033, .029, .064), .0108, .0098, S, .005), L(hh, X(.033, .029, .064), X(.034, .022, .083), .0098, .0065, S, .005)]
        def ph(P, N, C): n = fbm(P, 60)[:, None]; d = np.clip((noise(P, 90, 4)[:, None] - .5) * 3, 0, 1); C = C * (.68 + .5 * n); C = C * (1 - .5 * d) + V(.11, .055, .02) * .5 * d; return C
        b.flesh(m, .0026, 'flesh', ph, .005)
    b.save('gleaner', {'suit': (.92, False), 'flesh': (.55, False), 'eye': (.1, False)}, 42000)

# ---------- a brown hare, up on what it stands on: long ears, long hind feet, an eye at the side that sees behind it. On the rabbit's bones. Front +z
def rabbit():
    G, B, W, D = (.2, .135, .082), (.3, .245, .18), (.42, .39, .33), (.05, .036, .027); b = Body(bones('rabbit')); T = []
    a = lambda bn, p, q, ra, rb, c=G, k=.03, sc=(1, 1, 1), cut=False: T.append(L(bn, p, q, ra, rb, c, k, sc, cut))
    a('Spine', (0, .185, -.15), (0, .19, .02), .103, .083, k=.05, sc=(.86, 1, 1)); a('Spine', (0, .17, .03), (0, .178, .115), .08, .064, k=.04, sc=(.86, 1, 1)); a('Spine', (0, .125, -.1), (0, .115, .1), .055, .045, W, .04); a('Spine', (0, .19, .1), (0, .25, .155), .058, .044, k=.04, sc=(.85, 1, 1)); a('Head', (0, .285, .165), (0, .282, .2), .045, .043, k=.025, sc=(.84, 1, 1)); a('Head', (0, .272, .205), (0, .254, .262), .034, .0225, k=.02, sc=(.9, 1, 1)); a('Head', (0, .247, .262), (0, .243, .272), .018, .015, W, .012, (1.15, 1, 1)); a('Head', (0, .24, .215), (0, .236, .245), .022, .014, W, .015); a('Scut', (0, .2, -.235), (0, .215, -.27), .03, .024, W, .015)
    for s, n in ((-1, 'R'), (1, 'L')):
        a('Spine', (s * .058, .165, -.14), (s * .078, .115, -.09), .07, .045, k=.03, sc=(.62, 1, 1)); a(f'Rear{n}Joint', (s * .082, .11, -.09), (s * .092, .05, -.19), .035, .018, k=.025); a(f'Rear{n}Foot', (s * .094, .045, -.195), (s * .094, .02, -.18), .0165, .017, k=.015); a(f'Rear{n}Foot', (s * .094, .017, -.185), (s * .096, .0145, -.045), .0165, .0145, B, .015); a(f'Rear{n}Foot', (s * .096, .0145, -.045), (s * .096, .012, -.025), .0135, .01, B, .01)
        a('Spine', (s * .042, .15, .09), (s * .058, .115, .125), .04, .026, k=.03, sc=(.7, 1, 1)); a(f'Front{n}Joint', (s * .06, .115, .13), (s * .062, .035, .13), .0195, .0118, k=.015); a(f'Front{n}Foot', (s * .062, .035, .13), (s * .062, .011, .152), .012, .0115, B, .01); a('Head', (s * .026, .268, .19), (s * .024, .262, .215), .021, .015, B, .015); a('Head', (s * .034, .294, .186), (s * .038, .295, .186), .0135, .014, k=.01, cut=True); a('Head', (s * .008, .249, .27), (s * .011, .243, .263), .0095, .009, W, .008)
    def paint(P, N, C): n = noise(P, 210)[:, None]; t = noise(P, 60, 3)[:, None]; back = np.clip(N[:, 1:2] * 1.4, 0, 1); C = C * (.6 + .8 * n) * (1 - .3 * back * t); und = np.clip(-N[:, 1:2] - .1, 0, 1); return C * (1 - und) + V(*W) * (.7 + .4 * n) * und
    b.flesh(T, .0062, 'coat', paint, .016)
    for s, e in ((-1, 'Ear-1'), (1, 'Ear1')):
        for k, (w, c1, c2) in enumerate(((.024, G, D), (.0175, (.26, .15, .115), (.2, .13, .1)))): b.blade(e, V(s * .021, .32, .152 + .0025 * k), V(s * .2, 1, -.26), V(1, 0, .55 * s), .162 - .012 * k, w, c1, c2, 'ear', bend=-.12, n=11, tipw=.3, cup=-.62)
        b.ball('Head', (s * .031, .2945, .1865), .0145, (.05, .026, .01), 'eye'); b.ball('Head', (s * .0355, .295, .188), .0111, (.004, .003, .002), 'eye')
        for i in range(7): b.rod('Head', [(s * .014, .25 + .0022 * (i % 4), .258 - .002 * i), (s * (.05 + .004 * i), .252 + .006 * (i - 3), .262 - .008 * i), (s * (.078 + .006 * i), .245 + .011 * (i - 3), .255 - .013 * i)], [.0006, .0004, .0001], (.5, .47, .42), 'whisker', 3)
    b.ball('Head', (0, .2545, .2805), .0062, (.09, .045, .04), 'nose', (1.3, .8, .7), 7); b.save('rabbit', {'coat': (.95, False), 'ear': (.85, True), 'eye': (.05, False), 'nose': (.4, False), 'whisker': (.6, True)}, 15000)

# ---------- cattle: hide over hips and ribs that show, a dewlap, a wet muzzle, horns that have grown as they liked. Two of them, on their old bones. Front +z
def cow():
    for name, sc, G, k2 in (('cow_chestnut', 1.0, (.15, .062, .035), 1.), ('cow_umber', .963, (.062, .042, .032), .8)):
        D = tuple(np.array(G) * .45); B = tuple(np.array(G) * 1.25 + V(.05, .045, .035)); b = Body(bones(name)); T = []; Z = lambda p: tuple(V(*p) * sc)
        a = lambda bn, p, q, ra, rb, c=G, k=.08, s3=(1, 1, 1), cut=False: T.append(L(bn, Z(p), Z(q), ra * sc, rb * sc, c, k * sc, s3, cut))
        a('Barrel', (0, 1.06, -.45), (0, 1.05, .25), .33, .31, k=.15, s3=(.84, 1.02, 1)); a('Barrel', (0, 1.14, -.72), (0, 1.17, -.9), .24, .19, k=.12, s3=(.98, 1, 1)); a('Barrel', (0, 1.1, .45), (0, 1.12, .62), .27, .22, k=.14, s3=(.78, 1.1, 1)); a('Barrel', (0, .84, -.2), (0, .86, .3), .2, .17, k=.12, s3=(1.05, .9, 1)); a('Barrel', (0, 1.36, -.88), (0, 1.37, .5), .035, .05, k=.08); a('Barrel', (0, 1.37, .45), (0, 1.36, .62), .06, .07, k=.1, s3=(.7, 1, 1)); a('Barrel', (0, .74, -.6), (0, .72, -.5), .085, .08, (.3, .2, .17), .05, (1.2, .8, 1))
        a('Barrel', (0, 1.19, .6), (0, 1.36, .93), .175, .125, k=.12, s3=(.72, 1.15, 1)); a('Barrel', (0, .9, .66), (0, 1.12, .92), .05, .045, k=.09, s3=(.4, 1, 1)); a('Poll', (0, 1.41, .98), (0, 1.385, 1.08), .105, .1, k=.07, s3=(.95, 1, 1)); a('Poll', (0, 1.34, 1.1), (0, 1.17, 1.34), .098, .069, k=.06, s3=(.86, 1, 1)); a('Poll', (0, 1.3, 1.02), (0, 1.15, 1.26), .072, .05, k=.05, s3=(.85, 1, 1)); a('Poll', (0, 1.155, 1.35), (0, 1.13, 1.4), .07, .061, (.05, .035, .033), .035, (1.1, .95, 1)); a('Poll', (0, 1.09, 1.3), (0, 1.085, 1.35), .045, .04, (.07, .05, .047), .025, (1.2, .8, 1))
        a('Tail', (0, 1.37, -.96), (0, 1.27, -1.06), .038, .03, k=.05); a('Tail', (0, 1.27, -1.06), (0, .74, -1.09), .026, .015, k=.03); a('Tail', (0, .74, -1.09), (0, .47, -1.08), .032, .014, D, .03, (.8, 1, 1))
        for s, n in ((-1, 'R'), (1, 'L')):
            a('Barrel', (s * .2, 1.33, -.62), (s * .235, 1.29, -.6), .045, .045, k=.07); a('Barrel', (s * .11, 1.31, -.93), (s * .1, 1.27, -.97), .042, .04, k=.05); a('Barrel', (s * .13, 1.33, .48), (s * .175, 1.02, .6), .075, .085, k=.09, s3=(.55, 1, 1)); a('Barrel', (s * .28, 1.2, -.44), (s * .27, 1.16, -.42), .06, .05, k=.16, cut=True)
            for r in range(9): z = .28 - r * .085; a('Barrel', (s * .16, 1.31, z), (s * (.268 + .008 * math.sin(r * .5)), 1.1, z - .02), .016, .018, k=.035); a('Barrel', (s * (.268 + .008 * math.sin(r * .5)), 1.1, z - .02), (s * .2, .87, z + .02), .018, .012, k=.035)
            a(f'Hind{n}', (s * .15, 1.12, -.76), (s * .2, .8, -.7), .165, .105, k=.09, s3=(.68, 1, 1)); a(f'Hind{n}', (s * .2, .8, -.7), (s * .21, .53, -.83), .095, .052, k=.06, s3=(.75, 1, 1)); a(f'Hind{n}Knee', (s * .21, .535, -.85), (s * .21, .49, -.83), .044, .046, k=.04, s3=(.85, 1, 1)); a(f'Hind{n}Knee', (s * .21, .48, -.82), (s * .21, .2, -.77), .036, .031, D, .035); a(f'Hind{n}Pastern', (s * .21, .185, -.77), (s * .21, .1, -.745), .038, .032, D, .025)
            a(f'Fore{n}', (s * .19, 1.02, .6), (s * .215, .74, .55), .1, .068, k=.07, s3=(.7, 1, 1)); a(f'Fore{n}', (s * .215, .74, .55), (s * .22, .52, .57), .066, .046, k=.05, s3=(.85, 1, 1)); a(f'Fore{n}Knee', (s * .22, .515, .58), (s * .22, .46, .58), .05, .046, k=.03); a(f'Fore{n}Knee', (s * .22, .45, .575), (s * .22, .2, .568), .034, .031, D, .03); a(f'Fore{n}Pastern', (s * .22, .185, .57), (s * .22, .1, .595), .038, .033, D, .025)
            for f, z0 in (('Hind', -.735), ('Fore', .605)):
                for t in (-1, 1): a(f'{f}{n}Pastern', (s * (.21 if f == 'Hind' else .22) + t * .0235, .075, z0), (s * (.21 if f == 'Hind' else .22) + t * .024, .03, z0 + .035), .03, .033, (.022, .018, .016), .008, (.72, 1, 1))
            a('Poll', (s * .068, 1.37, 1.09), (s * .078, 1.345, 1.12), .042, .036, k=.035); a('Poll', (s * .088, 1.335, 1.115), (s * .094, 1.335, 1.12), .022, .022, D, .02, cut=True); a('Poll', (s * .032, 1.152, 1.428), (s * .042, 1.158, 1.425), .013, .015, D, .012, cut=True); a('Poll', (s * .06, 1.2, 1.18), (s * .05, 1.13, 1.27), .035, .028, k=.05)
        def paint(P, N, C): p = P / sc; n = fbm(p, 14)[:, None]; w = np.clip((noise(p, 2.6, 7)[:, None] - .6) * 7, 0, 1) * (p[:, 1:2] > .5); C = C * (.55 + .85 * n); dirt = np.clip(1 - p[:, 1:2] / .55, 0, 1) * (.5 + .6 * noise(p, 12, 2)[:, None]) + np.clip((noise(p, 8, 11)[:, None] - .66) * 4, 0, 1) * (p[:, 2:3] < -.4); C = C * (1 - .55 * w * (k2 < 1)) + V(.3, .27, .23) * .55 * w * (k2 < 1); dirt = np.clip(dirt, 0, .8); return C * (1 - dirt) + V(.045, .035, .026) * dirt
        b.flesh(T, .0165, 'hide', paint, .03, box=(V(-2, -1, -2), V(2, 3, .95 * sc))); b.flesh(T, .0092, 'hide', paint, .02, box=(V(-2, -1, .945 * sc), V(2, 3, 3)))
        for s, n in ((-1, 'R'), (1, 'L')):
            for w, c1 in ((.062, G), (.045, (.12, .08, .07))): b.blade('Poll', V(s * .085, 1.405, .985) * sc, V(s, -.1 - .05 * s, -.12), V(0, 1, .35), .2 * sc, w * sc, c1, D, 'ear', bend=.18 * s, n=8, tipw=.3, cup=-.55)
            h = [V(s * .06, 1.47, .99), V(s * .15, 1.5, .99), V(s * .235, 1.545, 1.02), V(s * (.27 if s > 0 else .23), 1.63 + .05 * s, 1.07 + .03 * s), V(s * (.24 if s > 0 else .15), 1.7 + .05 * s, 1.1 + .06 * s)]; b.rod('Poll', [x * sc for x in h], [.032 * sc, .029 * sc, .022 * sc, .013 * sc, .002], (.3, .26, .2), 'horn', 10); b.ball('Poll', V(s * .083, 1.335, 1.113) * sc, .0235 * sc, (.02, .012, .008), 'eye', n=9); b.ball('Poll', V(s * .092, 1.336, 1.118) * sc, .0165 * sc, (.003, .003, .004), 'eye', (1, .6, 1), 8)
            for i in range(9): b.blade('Poll', V(s * (.088 + .008 * math.sin(i)), 1.353, 1.095 + .005 * i) * sc, V(s, -.35, .1 * (i - 4)), V(0, 0, 1), .026 * sc, .0012 * sc, D, D, 'ear', bend=.2, n=2)
        for i in range(60): t = R.random() * 6.28; b.blade('Tail', V(.02 * math.cos(t), .72 - .2 * R.random(), -1.09 + .02 * math.sin(t)) * sc, V(.12 * math.cos(t), -1, .12 * math.sin(t)), V(math.sin(t), 0, math.cos(t)), (.2 + .12 * R.random()) * sc, .008 * sc, D, G, 'ear', bend=.05, n=3, tipw=.2)
        for i in range(50): t = R.random() * 6.28; r = .06 * R.random() ** .5; b.blade('Poll', V(r * math.cos(t), 1.5, 1.0 + r * math.sin(t)) * sc, V(.4 * math.cos(t), .1, .9), V(1, 0, 0), (.09 + .05 * R.random()) * sc, .011 * sc, G, D, 'ear', bend=-.4, n=4, tipw=.25)
        b.save(name, {'hide': (.9, False), 'ear': (.85, True), 'horn': (.5, False), 'eye': (.05, False)}, 24000)

# ---------- the heron: a stick with a spear on it. Grey above, white below, black behind the eye and down the front of the neck. On its old bones. Front -z
def heron():
    J = {n: V(*p[0]) for n, p in bones('heron').items()}; G, W, K, Y = (.26, .285, .31), (.62, .62, .6), (.02, .021, .025), (.36, .27, .07); b = Body(bones('heron')); T = []; a = lambda bn, p, q, ra, rb, c=G, k=.03, sc=(1, 1, 1): T.append(L(bn, tuple(p), tuple(q), ra, rb, c, k, sc))
    a('body', (0, .505, -.16), (0, .49, .06), .078, .066, G, .05, (.8, 1, 1)); a('body', (0, .48, .06), (0, .47, .18), .058, .025, G, .04, (.85, .9, 1)); a('body', (0, .47, -.12), (0, .45, .03), .058, .045, W, .04, (.85, 1, 1)); nk = [V(0, .53, -.2), J['neck_1'], J['neck_2'], J['neck_3'], J['neck_4'], J['neck_5'], J['head']]; bn = ['body', 'neck_1', 'neck_2', 'neck_3', 'neck_4', 'neck_5']; ra = [.052, .034, .025, .0215, .02, .0205, .023]
    for i in range(6): a(bn[i], nk[i], nk[i + 1], ra[i], ra[i + 1], W if i else G, .02, (.86, 1, 1))
    h = J['head']; a('head', h + V(0, .012, -.012), h + V(0, .01, -.05), .0275, .0245, W, .02, (.8, 1, 1)); a('head', h + V(0, .006, -.06), h + V(0, .004, -.09), .0195, .0135, W, .015, (.8, 1, 1))
    for s, n in ((-1, 'R'), (1, 'L')): t, k, f = J[n + '_thigh'], J[n + '_shin'], J[n + '_foot']; a(n + '_thigh', t + V(0, .02, 0), t + (k - t) * .5, .032, .0165, G, .03); a(n + '_thigh', t + (k - t) * .5, k, .0115, .009, Y, .012); a(n + '_shin', k + V(0, .008, 0), k - V(0, .008, 0), .0115, .0105, Y, .008); a(n + '_shin', k, f, .0082, .0075, Y, .008)
    def paint(P, N, C): n = noise(P, 120)[:, None]; C = C * (.68 + .5 * n); fr = (P[:, 2] < J['neck_2'][2] - .012) & (P[:, 1] > .5) & (np.abs(P[:, 0]) < .0135) & (N[:, 2] < -.1) & (P[:, 1] < .84); st = np.clip(np.sin(P[:, 1] * 210 + np.sign(P[:, 0]) * 1.6) * 3, 0, 1)[:, None] * fr[:, None]; C = C * (1 - st) + V(*K) * st; r = (P - h) @ np.eye(3); bl = ((r[:, 1] > .017) & (np.abs(r[:, 0]) > .0075) & (r[:, 2] < .02) & (P[:, 1] > .86))[:, None] * 1.; return C * (1 - bl) + V(*K) * bl
    b.flesh(T, .0052, 'plumage', paint, .012); b.rod('head', [h + V(0, .0065, -.075), h + V(0, .004, -.13), h + V(0, -.002, -.24)], [.0125, .0082, .0007], (.42, .32, .11), 'horn', 9); b.rod('bill_lower', [h + V(0, -.0035, -.075), h + V(0, -.0035, -.13), h + V(0, -.004, -.232)], [.0095, .006, .0006], (.44, .3, .13), 'horn', 9)
    for s in (-1, 1): b.ball('head', h + V(s * .0165, .0125, -.053), .0068, (.52, .4, .06), 'eye', n=8); b.ball('head', h + V(s * .0193, .0128, -.0545), .0044, (.004, .004, .004), 'eye', n=7); b.blade('head', h + V(s * .01, .026, .008), V(s * .05, -.32, 1), V(1, 0, 0), .15, .0045, K, K, 'feather', bend=-.08, n=6, tipw=.2)
    for i in range(16): t = R.random() * 2 - 1; b.blade('neck_1', V(t * .025, .535 + .02 * R.random(), -.235), V(t * .15, -1, -.12), V(1, 0, 0), .12 + .05 * R.random(), .0055, W, (.4, .42, .43), 'feather', bend=.12, n=5, tipw=.2)
    for i in range(9): t = i / 4 - 1; b.blade('tail', V(t * .012, .485, .13), V(t * .14, -.12, 1), V(1, 0, 0), .15, .016, G, (.17, .19, .21), 'feather', n=4, tipw=.8)
    for s, n in ((-1, 'R'), (1, 'L')):
        sh, el, wr = J[n + '_wing'], J[n + '_elbow'], J[n + '_wrist']; b.flesh([L(n + '_wing', tuple(sh), tuple(el), .026, .017, G, .02, (.7, 1, 1)), L(n + '_elbow', tuple(el), tuple(wr), .017, .01, G, .02, (.7, 1, 1))], .0065, 'plumage', paint, .012)
        for row, (wl, wd, c1, c2, cnt) in enumerate(((.2, .02, (.05, .055, .065), K, 11), (.12, .021, (.17, .19, .21), G, 13), (.075, .02, G, (.33, .35, .37), 14), (.05, .017, (.3, .32, .34), G, 12))):
            for i in range(cnt): t = i / (cnt - 1); bone = n + ('_wrist' if t > .72 else '_elbow' if t > .3 else '_wing'); p = sh + (el - sh) * min(1, t / .5) if t < .5 else el + (wr - el) * (t - .5) * 2; b.blade(bone, p + V(s * (.012 + .003 * row), .014 * row - .012 - .012 * (t > .5), -.012 * row), V(-s * .1, -.3 + .13 * t, 1), V(-s * .3, 1, .1), wl * (1 + (.32 * t if row == 0 else 0)), wd, c1, c2, 'feather', bend=.05 * s, n=5, tipw=.62, cup=.2)
        f = J[n + '_foot']
        for g, l in ((-.45, .072), (0, .085), (.45, .07), (math.pi, .05)): e = V(math.sin(g) * l, 0, -math.cos(g) * l); b.rod(n + '_foot', [f + V(0, .0, 0), V(f[0], .008, f[2]) + e * .5, V(f[0], .003, f[2]) + e], [.0058, .0042, .0012], Y, 'horn', 6)
    b.save('heron', {'plumage': (.8, False), 'feather': (.75, True), 'horn': (.4, False), 'eye': (.05, False)}, 22000)

# ---------- the owl: a tawny one. Broad, round-headed, a face of two dishes, dark eyes that do not move in it. Its own bones. Front -z, 0.4 m
def owl():
    B, L1, D, C0 = (.17, .108, .062), (.4, .32, .22), (.05, .033, .022), (.29, .22, .15); bn = {'Chest': ((0, .14, 0), None), 'Neck': ((0, .272, -.02), 'Chest'), 'wing_L': ((-.055, .235, -.015), 'Chest'), 'wing_R': ((.055, .235, -.015), 'Chest'), 'tailb': ((0, .1, .055), 'Chest'), 'lid_L': ((-.03, .334, -.085), 'Neck'), 'lid_R': ((.03, .334, -.085), 'Neck')}; b = Body(bn); T = []; a = lambda bo, p, q, ra, rb, c=B, k=.03, sc=(1, 1, 1), cut=False: T.append(L(bo, p, q, ra, rb, c, k, sc, cut))
    a('Chest', (0, .2, -.005), (0, .12, .01), .084, .068, B, .05, (.98, 1, .9)); a('Chest', (0, .12, .012), (0, .085, .03), .06, .035, L1, .04); a('Chest', (0, .23, -.02), (0, .16, -.03), .07, .06, L1, .04, (.95, 1, .9)); a('Neck', (0, .262, -.01), (0, .3, -.012), .068, .074, B, .05, (1.05, 1, 1)); a('Neck', (0, .328, -.004), (0, .335, -.006), .078, .077, B, .04, (1.1, .93, .92)); a('Neck', (0, .318, -.076), (0, .347, -.074), .013, .015, C0, .02)
    for s in (-1, 1): a('Neck', (s * .034, .33, -.112), (s * .036, .332, -.12), .042, .05, D, .02, (1, 1, .55), True); a('Chest', (s * .032, .09, .0), (s * .033, .045, -.004), .026, .0125, L1, .02)
    def paint(P, N, C):
        n = noise(P, 170)[:, None]; bar = np.clip(np.sin(P[:, 1:2] * 260 + noise(P, 40, 3)[:, None] * 5) * 1.6 - .5, 0, 1); fr = np.clip(-N[:, 2:3] * 1.6, 0, 1) * (P[:, 1:2] < .27); C = C * (1 - fr) + V(*L1) * fr; st = np.clip(noise(P * V(1, .22, 1), 120, 6)[:, None] * 5 - 3.1, 0, 1) * fr; C = C * (.62 + .7 * n) * (1 - .45 * bar * (1 - fr)); C = C * (1 - .75 * st) + V(*D) * .75 * st
        for s in (-1, 1): r = np.linalg.norm((P - V(s * .034, .332, -.082)) * V(1, .95, .5), axis=1)[:, None]; f = np.clip((.044 - r) * 220, 0, 1) * (P[:, 2:3] < -.04); ring = np.exp(-((r - .044) / .0035) ** 2) * (P[:, 2:3] < -.035); C = C * (1 - f) + V(*C0) * (.75 + .4 * np.sin(r * 900) * .25 + .3 * n) * f; C = C * (1 - .85 * ring) + V(*D) * .85 * ring
        return C
    b.flesh(T, .0042, 'plumage', paint, .014)
    for s, n in ((-1, 'L'), (1, 'R')):
        b.ball('Neck', (s * .0305, .333, -.0755), .0135, (.012, .008, .006), 'eye', n=11); b.ball(f'lid_{n}', (s * .0305, .333, -.0752), .0141, (.23, .17, .12), 'lid', n=8)
        for i in range(34): g = i / 34 * 6.283; b.blade('Neck', V(s * .0315 + math.cos(g) * .0135, .333 + math.sin(g) * .0135, -.0775), V(math.cos(g), math.sin(g), .12), V(-math.sin(g), math.cos(g), 0), .027 + .003 * R.random(), .0026, (.33, .26, .185), (.2, .14, .09), 'feather', bend=-.12, n=3, tipw=.3)
        for row in range(7):
            for i in range(9 - row // 2): t = i / 8; b.blade(f'wing_{n}', V(s * (.078 + .006 * math.sin(t * 3) - .0035 * abs(row - 2)), .236 - .017 * row - .005 * t, -.05 + .013 * i + .004 * row), V(-s * (.02 + .02 * row), -1, .28 + .05 * row), V(0, .28, 1), .046 + .007 * row, .0115, B if (i + row) % 3 else L1, D if i % 2 else B, 'feather', bend=.1 * s, n=4, tipw=.7, cup=.2)
        for i in range(8): b.blade(f'wing_{n}', V(s * (.072 - .004 * i), .165 - .006 * i, .012 + .007 * i), V(-s * (.12 + .02 * i), -1, .32), V(0, .3, 1), .155 - .005 * i, .0125, B, D, 'feather', bend=.06 * s, n=6, tipw=.6)
        for g, l in ((-.5, .03), (.12, .034), (.7, .028), (2.9, .022)): c = V(s * .033, .012, -.008); e = V(math.sin(g) * l * s, -.004, -math.cos(g) * l); b.rod('Chest', [c + V(0, .02, 0), c + e * .55 + V(0, .003, 0), c + e], [.0085, .0068, .005], L1, 'plumage', 7); b.rod('Chest', [c + e, c + e * 1.22 + V(0, -.001, 0), c + e * 1.36 + V(0, -.009, 0)], [.0032, .0022, .0003], (.03, .025, .02), 'horn', 6)
    for i in range(9): t = i / 4 - 1; b.blade('tailb', V(t * .014, .115, .055), V(t * .13, -1, .42), V(1, 0, 0), .15, .0155, B, D, 'feather', n=5, tipw=.85)
    for i in range(130): g = R.random() * 2.6 - 1.3; y = .1 + .15 * R.random(); r = .083 * (1 - .35 * max(0, .16 - y) * 6); b.blade('Chest', V(math.sin(g) * r * .98, y, -math.cos(g) * r - .008), V(math.sin(g) * .2, -1, -math.cos(g) * .16), V(math.cos(g), 0, math.sin(g)), .03 + .012 * R.random(), .0085, L1, C0 if i % 3 else D, 'feather', bend=-.1, n=3, tipw=.55, cup=.25)
    b.rod('Neck', [(0, .322, -.082), (0, .312, -.0985), (0, .2975, -.1005)], [.0078, .0055, .0008], (.36, .32, .2), 'horn', 8); b.save('owl', {'plumage': (.9, False), 'feather': (.88, True), 'eye': (.03, False), 'lid': (.8, False), 'horn': (.4, False)}, 24000)
for w in WANT or ['figure', 'mirror', 'gleaner', 'rabbit', 'cow', 'heron', 'owl']: globals()[w]()
