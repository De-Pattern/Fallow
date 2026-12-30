# The wall that can be torn open behind the ear (src/island/veins.js): python tools/veinwall.py
#   public/scan/grown/tear.webp     1.4 m square round the hole: when the painted paper has gone from here (red), when the board itself has (green), when its white core shows (blue). 255: never
#   public/scan/grown/flesh.webp, flesh_m.webp   what is behind: colour; which way it leans (red, green) and how wet it is (blue)
#   public/scan/grown/veinrun.webp  what runs down from the rim, 1.4 m wide and one high from the floor: lean (red, green), thickness (blue), when it gets there (alpha, from a quarter up)
#   src/island/tearpieces.js        the pieces that come away: when, and their outline in metres from the middle of the hole (across, up)
import os, math, json, numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'public', 'scan', 'grown'); N, S = 1024, 1.4
g = np.random.default_rng(54); Y, X = np.mgrid[0:N, 0:N].astype(np.float32); X = (X + .5) / N * S - S / 2; Y = S / 2 - (Y + .5) / N * S
def noise(mm, oct=3, h=N, w=N, pm=N / S):
    o = np.zeros((h, w), np.float32); a = 1.; t = 0
    for i in range(oct):
        s = max(1., mm / 1000 * pm / 2 ** i); q = g.random((int(h / s) + 4, int(w / s) + 4)).astype(np.float32); o += a * (np.asarray(Image.fromarray(q, 'F').resize((int(q.shape[1] * s) + 1, int(q.shape[0] * s) + 1), Image.BICUBIC))[:h, :w] * 2 - 1); t += a; a *= .5
    return o / t * 1.5
def blur(a, s):
    k = np.exp(-np.arange(-int(3 * s) - 1, int(3 * s) + 2) ** 2 / (2 * s * s)); k = (k / k.sum()).astype(np.float32); n = len(k) // 2
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), k, 'valid'), ax, a)
    return a.astype(np.float32)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
# ---------- the opening: a big ragged one, taller than it is round, with corners where the board broke
ang = np.arctan2(Y, X); R = (np.abs(X / .585) ** 3.2 + np.abs(Y / .60) ** 3.2) ** (1 / 3.2); rag = noise(210, 2) * .075 + noise(60) * .035 + noise(16) * .012; inside = R + rag < .97
# ---------- its pieces: small by the old hole, larger outward; the borders wander
pts = [(0., 0.)]; tries = 0
while tries < 6000:
    tries += 1; x, y = g.uniform(-.6, .6), g.uniform(-.62, .62); r = math.hypot(x, y); need = .055 + .17 * min(1, r / .5)
    if all(math.hypot(x - a, y - b) > need for a, b in pts): pts.append((x, y))
P = np.array(pts); wx, wy = X + noise(90) * .030 + noise(22) * .010 + noise(6, 2) * .0028, Y + noise(90) * .030 + noise(22) * .010 + noise(6, 2) * .0028
lab = np.zeros((N, N), int); best = np.full((N, N), 9., np.float32)
for i, (x, y) in enumerate(pts): d = np.hypot(wx - x, wy - y) * (1 + .12 * math.sin(i * 7.)); m = d < best; best[m] = d[m]; lab[m] = i
order = np.argsort(np.hypot(P[:, 0], P[:, 1]) + g.uniform(-.055, .055, len(P))); when = np.zeros(len(P)); n = len(P); last = 7
for k, i in enumerate(order): u = k / max(1, n - last - 1); when[i] = .05 + .85 * min(1, u) ** .92 if k < n - last else .985
gone = np.where(inside, when[lab], 1.2).astype(np.float32)
# ---------- the painted paper goes first, in long strips that run downwards, and further than the board does
st = np.floor((X + noise(120) * .035 + noise(14) * .004) / .052); jag = noise(260, 2) * .16 + g.uniform(-.11, .11, 60)[(st.astype(int) % 60)] ; reach = R + jag * .8 + noise(11) * .012
strip = np.clip(gone - .035 - .05 * (noise(80) + 1), .02, 1.2); ring = np.clip(.12 + .92 * (reach - .10), .03, 1.3); strip = np.minimum(strip, np.where(reach < 1.09, ring, 1.3)); strip = np.where(reach < 1.09, np.minimum(strip, .97), np.where(gone < 1, np.minimum(strip, .97), 1.3))
# ---------- the white core stands out from under the brown paper by so much along every break
def least(a, r):   # the least of a within r of here, r differing from place to place: a few sizes, chosen among
    o = a.copy(); best = [a]
    for k in range(1, 17):
        q = best[-1]; c = np.minimum(q, np.minimum(np.minimum(np.roll(q, 1, 0), np.roll(q, -1, 0)), np.minimum(np.roll(q, 1, 1), np.roll(q, -1, 1))))
        if k % 2: c = np.minimum(c, np.minimum(np.minimum(np.roll(np.roll(q, 1, 0), 1, 1), np.roll(np.roll(q, -1, 0), 1, 1)), np.minimum(np.roll(np.roll(q, 1, 0), -1, 1), np.roll(np.roll(q, -1, 0), -1, 1))))
        best.append(c)
    r = np.clip(r, 0, 16).astype(int); B = np.stack(best); return np.take_along_axis(B, r[None], 0)[0]
white = least(gone, (5 + 6 * noise(38) + 3 * noise(9)))
strip = np.minimum(strip, white)
im = np.stack([np.clip(v * 250, 0, 255) for v in (strip, gone, white)], -1); im[im > 250.5] = 255; Image.fromarray(im.astype(np.uint8)).save(os.path.join(OUT, 'tear.webp'), lossless=True)
pc = []
for i in range(n):
    m = (lab == i) & inside; c = m.sum()
    if c < 260: continue
    cx, cy = X[m].mean(), Y[m].mean(); ol = []
    for k in range(44):
        a = k / 44 * 2 * math.pi; r = 0; hit = 0
        while r < .4:
            r += .0012; px, py = int((cx + r * math.cos(a) + S / 2) / S * N), int((S / 2 - cy - r * math.sin(a)) / S * N)
            if not (0 <= px < N and 0 <= py < N) or not m[py, px]:
                hit += 1
                if hit > 4: break
            else: hit = 0
        ol.append(round(max(.004, r - .006), 4))
    pc.append([round(float(when[i]), 3), round(float(cx), 4), round(float(cy), 4)] + ol)
pc.sort(key=lambda q: q[0]); low = [float(Y[:, k][inside[:, k]].min()) if inside[:, k].any() else 9 for k in range(N)]
# where the painted paper is left hanging: on its last edge, which way it hangs, how wide and how long
fl = []
for k in range(26):
    a = (k + g.uniform(.15, .85)) / 26 * 2 * math.pi; r = .3
    while r < .69:
        px, py = int((r * math.cos(a) + S / 2) / S * N), int((S / 2 - r * math.sin(a)) / S * N)
        if not (0 <= px < N and 0 <= py < N) or strip[py, px] > 1: break
        r += .002
    if r < .69: x, y = r * math.cos(a), r * math.sin(a); d = math.atan2(-y - .55, -x * .55 + g.normal(0, .12)); fl.append([round(x, 4), round(y, 4), round(d if y > -.25 else math.atan2(-y, -x) + g.normal(0, .3), 3), round(g.uniform(.022, .062), 4), round(g.uniform(.04, .13) * (1 if y > -.25 else .6), 4), round(g.uniform(.55, .97), 3)])
open(os.path.join(ROOT, 'src', 'island', 'tearpieces.js'), 'w', newline='\n').write('// Written by tools/veinwall.py. Each piece of the board: when it goes (0 to 1), its middle across and up from the middle of the hole, then how far its edge is from there every 1/44 of a turn; metres\nexport const PIECES = ' + json.dumps(pc, separators=(',', ':')) + ';\n// what is left hanging of the painted paper: across, up, which way it hangs, width, length, when it comes loose\nexport const FLAPS = ' + json.dumps(fl, separators=(',', ':')) + ';\n')
print(n, 'pieces', len(pc), 'open', round(float(inside.mean() * S * S), 2), 'square metres; low edge', round(min(low), 3))
# ---------- flesh: bundles of muscle under a thin skin, yellow-white fat in the furrows, dark where blood stands, small vessels over all of it
def ridge(mm, sx=1., sy=1., o=3): return 1 - np.abs(noise(mm, o))
wa = noise(300, 2) * .10; bund = np.sin((X * 1.0 + wa + .35 * Y * noise(500, 1)) * 2 * math.pi / .085 + noise(140) * 2.2); fibre = np.sin((X + wa * 1.0 + noise(60) * .004) * 2 * math.pi / .0062 + noise(18) * 2.4) * .5 + .5
fat = ss(.25, .95, -bund * .7 + noise(120) * .9 + .12); lob = 1 - np.minimum.reduce([np.abs(noise(16, 1)), np.abs(noise(16, 1)), np.abs(noise(22, 1))]) * 3.2; ht = .0055 * (bund * .5 + .5) * (1 - .6 * fat) + .0045 * fat * np.clip(lob, 0, 1) + .0011 * fibre * (1 - fat) + noise(9) * .0009 + noise(70) * .006
ves = np.zeros((N, N), np.float32); vk = np.zeros((N, N), np.float32)
def vessel(x, y, a, w, L, kind, dep=0):
    d = 0
    while d < L and abs(x) < .72 and abs(y) < .72:
        a += g.normal(0, .20); x += math.cos(a) * .004; y += math.sin(a) * .004; d += .004; ww = w * (1 - .55 * d / L); r = int(ww * 2.2 / S * N) + 2; px, py = int((x + S / 2) / S * N), int((S / 2 - y) / S * N)
        if r < px < N - r and r < py < N - r:
            sl = np.s_[py - r:py + r + 1, px - r:px + r + 1]; e = np.clip(1 - (np.hypot(X[sl] - x, Y[sl] - y) / ww) ** 2, 0, 1) ** .5; m = e > ves[sl]; ves[sl] = np.maximum(ves[sl], e); vk[sl] = np.where(m & (e > .05), kind, vk[sl]); ht[sl] += 0
        if dep < 3 and g.random() < .045: vessel(x, y, a + g.choice([-1, 1]) * g.uniform(.5, 1.1), ww * g.uniform(.45, .75), L * .5, kind, dep + 1)
for i in range(22): s = g.choice([-1, 1]); vessel(g.uniform(-.7, .7), s * .69, -s * math.pi / 2 + g.normal(0, .3), g.uniform(.0022, .0062), g.uniform(.5, 1.3), 1 + i % 2)
ht += ves * .0042
nyy, nxx = np.gradient(blur(ht.astype(np.float32), 1.1), S / N); nx, ny = -nxx, nyy; lean = np.sqrt(1 + nx * nx + ny * ny)
mus = np.array((.36, .048, .040)) * (1 + .30 * (fibre - .5) + .30 * noise(50))[..., None]; ft = np.array((.66, .45, .25)) * (1 + .16 * noise(8) + .16 * noise(40))[..., None] * np.where(np.clip(lob, 0, 1)[..., None] < .35, np.array((.82, .55, .48)), 1); col = mus * (1 - fat[..., None] * .82) + ft * fat[..., None] * .82
sheen = ss(.1, .9, noise(200) + .2)[..., None] * .20; col = col * (1 - sheen) + np.array((.60, .42, .42)) * sheen
vc = np.where((vk == 1)[..., None], np.array((.42, .022, .020)), np.array((.115, .040, .105))) * (1 + .5 * (ves - .6))[..., None]; e = ss(.12, .55, ves)[..., None] * .9; col = col * (1 - e) + vc * e
pool = ss(.35, .9, noise(110) * .9 - ht / .012 + .55 + .4 * ss(.1, -.6, Y)); col = col * (1 - .74 * pool[..., None]) + np.array((.085, .004, .004)) * .74 * pool[..., None]
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - .055)
Image.fromarray((np.clip(srgb(np.clip(col, 0, 1)), 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'flesh.webp'), quality=90)
wet = np.clip(.62 + .3 * noise(30) + .5 * pool - .25 * fat, .15, 1); Image.fromarray((np.clip(np.stack([nx / lean * .5 + .5, ny / lean * .5 + .5, wet], -1), 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'flesh_m.webp'), quality=92)
# ---------- the runs from the rim to the floor: they start where the edge hangs lowest, wander, fall in with one another, stand in a bead at the end
RW, RH, PM = 1024, 768, 1024 / S; th = np.zeros((RH, RW), np.float32); at = np.ones((RH, RW), np.float32); edge = 1.275 - S / 2; TR = []
def bead(x, y, w, t, k=1.):
    r = int(w * 1.6 * PM) + 2; px, py = int((x + S / 2) * PM), int((RH / PM - y) * PM); a0, a1, b0, b1 = max(0, py - r), min(RH, py + r + 1), max(0, px - r), min(RW, px + r + 1)
    if a0 >= a1 or b0 >= b1: return
    yy, xx = np.mgrid[a0:a1, b0:b1]; e = np.clip(1 - (((xx - px) / PM) ** 2 + ((yy - py) / PM) ** 2) / (w * w), 0, 1) ** .5 * k; m = e > th[a0:a1, b0:b1]; th[a0:a1, b0:b1] = np.maximum(th[a0:a1, b0:b1], e); at[a0:a1, b0:b1] = np.where((e > .02), np.minimum(at[a0:a1, b0:b1], t), at[a0:a1, b0:b1])
for i in range(34):
    x = float(np.clip(g.normal(0, .27), -.52, .52)); k = int((x + S / 2) / S * N); y = 1.275 + low[k] + .004; w = g.uniform(.0018, .0052); t = g.uniform(0, .55) ** 1.2; sp = g.uniform(.5, 1.6) * (w / .0035); end = 0. if w > .0036 and g.random() < .75 else g.uniform(.05, .62); y0 = y
    while y > end:
        for q in TR:
            if abs(q[0](y) - x) < .006 and y < q[1]: x += (q[0](y) - x) * .25; w = min(.0062, w * 1.0012)
        x += g.normal(0, .00042); y -= .0016; t += .0016 / sp * .55 * (1 + .6 * (g.random() < .02)); bead(x, y, w * (1 + .18 * math.sin(y * 90 + i)), min(t, 1), .62 + .12 * math.sin(y * 40 + i))
        if t > 1: break
    bead(x, y, w * 1.75, min(t, 1), 1.)
    if y0 - y > .3: xs = x; TR.append((lambda yy, xs=xs: xs, y0))
soft = blur(th, .8); hy, hx = np.gradient(soft * .004, 1 / PM); a = np.clip(at, 0, 1); A = blur(np.where(th > .02, a, 1).astype(np.float32), .7)
Image.fromarray((np.clip(np.stack([-hx * 1.2 + .5, hy * 1.2 + .5, soft, .25 + .75 * np.where(soft > .01, np.minimum(A, 1), 1)], -1), 0, 1) * 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'veinrun.webp'), lossless=True)
D = os.environ.get('SHOW')
if D: os.makedirs(D, exist_ok=True); [Image.open(os.path.join(OUT, f + '.webp')).convert('RGB').resize((640, 640)).save(os.path.join(D, f + '.png')) for f in ('tear', 'flesh', 'flesh_m', 'veinrun')]
