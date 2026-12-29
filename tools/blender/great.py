# The great stem (src/game/fauna.js): where the growth has sent one stem over a long gap, 26 m from foot to foot along x. The stems of growth.py are 1.5 m, and drawn out to that length they were smooth and cornered.
#   python tools/blender/great.py <out folder> [preview]      then  node tools/carcass-pack.mjs <out folder> stem_great        y up, metres
# Worked at a sixth of its size, so that growth.py's tools keep their grain, and brought up at the end.
import os, sys; here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
exec(open(os.path.join(here, 'growth.py'), encoding='utf8').read().split('# ==== the growth')[0])
S = 6.; R = np.random.default_rng(23)
def tint(mat, k): q = PARTS[mat]; q['C'][-1] = np.array(q['C'][-1]) * k
line = [(-14.6, -1.5, .1), (-13.3, -.35, 0), (-8.7, 1.25, .45), (-3.5, 3.3, -.35), (2.1, 3.65, .3), (7.8, 1.6, .6), (13.3, -.35, 0), (14.6, -1.5, -.1)]
N = 230; c, L0 = curve([tuple(v / S for v in p) for p in line], N); g, A, B = frames(c); u = np.linspace(0, 1, N)
Rb = (.60 + .24 * np.abs(u * 2 - 1) ** 3 + .05 * np.sin(u * 17) + .04 * np.sin(u * 31 + 1)) / S   # how far the cords lie from the middle: broad at both feet
at = lambda j, th, k=1.: c[j] + (A[j] * math.cos(th) + B[j] * math.sin(th)) * Rb[j] * k
# a dark core, and nine cords run together and twisted round it, no two of a thickness; now and then one leaves its place and crosses its neighbour
arm([tuple(c[j]) for j in range(0, N, 12)], .108, .1, n=110, M=16, lobes=3, twist=1, seed=3, base=.02, tipk=1.); tint('stalk', .35)
nC = 9; TH = []
for i in range(nC):
    t0 = i / nC * 6.283 + R.normal(0, .09); w = R.uniform(0, 6.28); k = R.uniform(.82, 1.28); th = t0 + 5.2 * u + .3 * np.sin(u * 11 + w) + .16 * np.sin(u * 23 + w * 2); TH.append(th); out_ = 1 + .16 * np.sin(u * 13 + w * 3)
    arm([tuple(at(j, th[j], out_[j])) for j in range(0, N, 5)], .052 * k, .050 * k, n=N, M=20, lobes=4, twist=3.2, seed=i * 7 + 1, base=.02, deep=.24, tipk=1.); tint('stalk', V(1., .96, .9) * R.uniform(.72, 1.12))
for i in range(9):   # thin ones over them, going their own way
    a = int(R.uniform(.03, .45) * N); b = int(min(N - 6, a + R.uniform(.2, .5) * N)); t0 = R.uniform(0, 6.28); tw = R.choice((-1, 1)) * R.uniform(3, 8); J = np.linspace(a, b, 16).astype(int); r = R.uniform(.009, .019)
    arm([tuple(at(j, t0 + tw * u[j], 1.62 if 0 < q < 15 else 1.2)) for q, j in enumerate(J)], r, r * .5, n=80, M=10, lobes=3, twist=5, seed=60 + i, base=.05, tipk=1.); tint('stalk', V(.8, .66, .5) * R.uniform(.7, 1.1))
FEET = []
# what it stands on: roots out of its sides and down, each parting in two or three before it goes under
for i, (t, s) in enumerate(((.13, 1), (.2, -1), (.29, 1), (.43, -1), (.52, 1), (.63, -1), (.74, 1), (.83, -1), (.9, 1))):
    j = int(t * N); side = V(R.normal(0, .15), 0, s); p = c[j] + side * Rb[j] * .75; h = c[j][1]; o = R.uniform(.13, .30) + .09 * h; r = R.uniform(.026, .042) * (1.15 if h > .3 else 1); FEET.append([round(float(p[0]) * S, 2), round(float(c[j][2] + s * (Rb[j] + o * 1.15)) * S, 2)]); knee = p + side * o * .75 + V(0, -.02 - h * .06, 0); foot = V(p[0] + R.normal(0, .1), -.02, c[j][2] + s * (Rb[j] + o * 1.15))
    arm([tuple(c[j]), tuple(p), tuple(knee), tuple(knee * .45 + foot * .55 + side * .05), tuple(foot), tuple(foot + V(R.normal(0, .03), -.26, s * .03))], r, r * .62, n=84, M=18, lobes=4, twist=5, seed=80 + i, base=.02, tipk=1.); tint('stalk', V(.95, .88, .8) * R.uniform(.75, 1.05))
    for k in range(R.integers(2, 5)):
        m = knee * .35 + foot * .65; d = V(R.normal(0, .16), 0, s * R.uniform(.03, .2)); arm([tuple(m + V(0, .03, 0)), tuple(m * .5 + foot * .5 + d * .5), tuple(foot + d), tuple(foot + d * 1.5 + V(0, -.2, 0))], r * .5, r * .22, n=34, M=10, lobes=3, twist=6, seed=120 + i * 5 + k, base=.02, tipk=1.); tint('stalk', V(.8, .7, .58))
surf = lambda j, a: (c[j] + (V(0, 1, 0) * math.cos(a) + nz(np.cross(g[j], V(0, 1, 0))) * math.sin(a)) * (Rb[j] + .040))   # a point on its skin, a from straight up
# caps: three great ones on its back as there were, and families of small ones, thick where one has started
for t, s, a in ((.5, .115, -.25), (.555, .10, .2), (.7, .13, .1)): j = int(t * N); p = surf(j, a); cap(p - V(0, .055, 0), (R.normal(0, .22), 1, R.normal(0, .25)), s, s * .62, s * 1.75, q=1.35, seed=int(t * 99), col=V(.185, .08, .05) * R.uniform(.85, 1.25))
for i in range(15):
    j0 = R.uniform(.08, .92) * N; a0 = R.normal(0, .75)
    for k in range(R.integers(4, 10)): j = int(np.clip(j0 + R.normal(0, 2.6), 4, N - 5)); a = a0 + R.normal(0, .2); p = surf(j, a); n = nz(p - c[j]); s = R.uniform(.010, .034); cap(p - n * .034, n * .5 + V(R.normal(0, .15), .8, R.normal(0, .15)), s, s * R.uniform(.55, .95), s * R.uniform(1.2, 2.6), q=.5, seed=i * 10 + k, col=V(.17, .075, .05) * R.uniform(.7, 1.45), bell=R.choice((0, .5)))
# brackets in tiers up its flanks, always level
for i in range(17):
    j0 = R.uniform(.1, .9) * N; s = R.choice((-1, 1)); a0 = s * R.uniform(1.0, 1.75)
    for k in range(R.integers(2, 6)): j = int(np.clip(j0 + R.normal(0, 3), 4, N - 5)); a = a0 + s * (k - 1.5) * .17; p = surf(j, a); o = p - c[j]; o[1] *= .15; bracket(p - nz(o) * .030, o, R.uniform(.035, .10), R.uniform(.010, .021), seed=i + k, q=.85)
for i in range(70): j = int(R.uniform(.12, .88) * N); p = surf(j, 3.14 + R.normal(0, .5)); thread(p + V(0, .015, 0), R.uniform(.03, .22) * min(1.6, c[j][1] * 3 + .2), R.uniform(.0011, .0030))   # it hangs wet under the arch
# wet and dark where it stands in the ground, green along its back, pale where it has rubbed
q = PARTS['stalk']; P = np.concatenate(q['P']); C = np.concatenate([np.array(x) for x in q['C']]); y = P[:, 1] * S; lowk = np.clip(1 - (y + .1) / .8, 0, 1)[:, None] * .6; C = C * (1 - lowk) + C * V(.42, .34, .26) * lowk
mid = np.stack([np.interp(P[:, 0], c[:, 0], c[:, i]) for i in range(3)], 1); up = np.clip((P[:, 1] - mid[:, 1]) / (Rb.mean() * 1.2), 0, 1); mo = (np.clip((fbm(P, 2.2, 31) - .47) * 9, 0, 1) * np.clip(up * 2.2 - .5, 0, 1) * (.35 + .65 * noise(P, 46, 9)))[:, None] * .8; C = C * (1 - mo) + V(.10, .125, .038) * (.6 + .9 * noise(P, 70, 4))[:, None] * mo; st = np.clip((fbm(P * V(.5, 1.6, 1.6), 3.4, 44) - .5) * 6, 0, 1)[:, None] * .45; C = C * (1 - st) + C * V(.62, .47, .34) * st; q['P'], q['C'] = [P], [C]
for m in PARTS: PARTS[m]['P'] = [x * S for x in PARTS[m]['P']]
print('FEET', FEET); out('stem_great_low', dict(stalk=26000, cap=9000, gill=8000, flesh=2500)); out('stem_great', dict(stalk=120000, cap=42000, gill=34000, flesh=9000)); look('gr', (((3, 1.7, 13), (0, 1.8, 0), 24), ((-7.5, 1.6, 5), (-3, 2.2, 0), 28), ((3.2, 1.7, 3.4), (.8, 3.6, 0), 30), ((8, 2.4, 2.6), (6.5, 2.0, 0), 34)))
