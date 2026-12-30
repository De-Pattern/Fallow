# Paints what somebody has sprayed on the walls of the upper offices, and types the poem that lies on a desk there: python tools/graffiti.py
# The spray is worked out as a can does it: a cone of droplets that is solid in the middle of the stroke and breaks up into separate dots at its edge, more of it where the hand slows down, and where too
# much has gone on in one place it runs. Then years: it has flaked where the wall has, and been rubbed. -> public/scan/grown/graffiti.webp (eight squares of two metres, 4 by 2), public/scan/grown/poem.webp
import os, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'scan', 'grown'); N = 1024; PM = N / 2.0
rng = np.random.default_rng(11)
def blur(a, r): return np.asarray(Image.fromarray(a.astype(np.float32), 'F').filter(ImageFilter.GaussianBlur(r)))if r < 0 else _gb(a, r)
def _gb(a, s):
    k = np.exp(-np.arange(-int(3 * s) - 1, int(3 * s) + 2) ** 2 / (2 * s * s)); k /= k.sum(); f = lambda v: np.convolve(np.pad(v, len(k) // 2, 'reflect'), k, 'valid'); return np.apply_along_axis(f, 0, np.apply_along_axis(f, 1, a))
def noise(s):
    a = _gb(rng.random((N, N)), s) if s < 6 else np.asarray(Image.fromarray(rng.random((int(N / s) + 4,) * 2).astype(np.float32), 'F').resize((N, N), Image.BICUBIC)); r = a.argsort(axis=None).argsort().reshape(N, N) / (N * N); return r   # every value as often as any other
class Wall:
    def __init__(s): s.d = np.zeros((N, N)); s.dr = np.zeros((N, N)); s.col = np.zeros((N, N, 3)); s.a = np.zeros((N, N)); s.wet = np.zeros((N, N)); s.n = noise(.75); s.n2 = noise(1.6)
    def dab(s, x, y, r, f):
        R = int(r * 4.2) + 2; x0, x1, y0, y1 = max(0, int(x) - R), min(N, int(x) + R), max(0, int(y) - R), min(N, int(y) + R)
        if x0 >= x1 or y0 >= y1: return
        Y, X = np.mgrid[y0:y1, x0:x1]; q = np.hypot(X - x, Y - y) / r; s.d[y0:y1, x0:x1] += f * (1.25 / (1 + np.exp((q - 1) * 10)) + .036 * np.exp(-q * q / 3.6))
    def line(s, P, r=11, flow=.55, drip=1., sm=.030, crv=False):   # points in metres; r the half width in dots; crv: a curve through them
        P = np.array(P, float)
        if crv: E = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); u = np.linspace(0, 1, 12, False)[:, None]; P = np.concatenate([.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3) for a, b, c, d in zip(E, E[1:], E[2:], E[3:])] + [P[-1:]])
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = max(8, int(L[-1] / .003)); u = np.linspace(0, L[-1], n); Q = np.stack([np.interp(u, L, P[:, i]) for i in (0, 1)], 1); w = max(3, int(sm / .003)) | 1
        if n > w * 2: k = np.hanning(w + 2)[1:-1]; k /= k.sum(); Q = np.stack([np.convolve(np.pad(Q[:, i], w // 2, 'edge'), k, 'valid') for i in (0, 1)], 1)
        t = np.linspace(0, 1, len(Q)); ph = rng.uniform(0, 6.28, 6); Q[:, 0] += .004 * np.sin(u[:len(Q)] * 9 + ph[0]) + .002 * np.sin(u[:len(Q)] * 23 + ph[1]); Q[:, 1] += .004 * np.sin(u[:len(Q)] * 8 + ph[2]) + .002 * np.sin(u[:len(Q)] * 27 + ph[3]); sp = 1 + .30 * np.sin(u[:len(Q)] * 5 + ph[4]); end = 1 + 1.3 * np.exp(-t * len(Q) / 9) + .8 * np.exp(-(1 - t) * len(Q) / 7)
        tg = np.gradient(Q, axis=0); tg /= np.linalg.norm(tg, axis=1)[:, None] + 1e-9; turn = _g1(np.abs(tg[:-1, 0] * tg[1:, 1] - tg[:-1, 1] * tg[1:, 0]), 5); turn = np.append(turn, 0) if len(turn) == len(Q) - 1 else np.zeros(len(Q)); f = flow * sp * end * (1 + 10 * np.clip(turn, 0, .1)); rr = r * (1 + .10 * np.sin(u[:len(Q)] * 6 + ph[5]))
        for i, (x, y) in enumerate(Q): s.dab(x * PM, y * PM, rr[i], f[i] * .33)
        for i in rng.permutation(len(Q))[:int(len(Q) * .5)]: # runs, where a lot has gone on
            if rng.random() < drip * .016 * max(0, f[i] / flow - .75): s.run(Q[i, 0] * PM + rng.normal(0, r * .35), Q[i, 1] * PM + r * .5, rng.exponential(.16) * PM + 14, rng.uniform(1.5, 3.1))
    def run(s, x, y, l, w):
        l = min(l, .75 * PM); st = int(l / .7); wob = rng.uniform(0, 6.28); d0 = rng.uniform(-.02, .02)
        for i in range(st):
            u = i / st; ww = w * (1.15 - .45 * u) * (1 + .12 * math.sin(i * .11 + wob)); 
            if u > .97: ww = w * 1.28
            xx = x + 1.4 * math.sin(i * .021 + wob) + d0 * i * .7; yy = y + i * .7; R = int(ww) + 3; x0, y0 = int(xx) - R, int(yy) - R
            if x0 < 0 or y0 < 0 or x0 + 2 * R >= N or y0 + 2 * R >= N: break
            Y, X = np.mgrid[y0:y0 + 2 * R, x0:x0 + 2 * R]; v = np.clip(ww - np.hypot(X - xx, Y - yy) + .5, 0, 1); s.dr[y0:y0 + 2 * R, x0:x0 + 2 * R] = np.maximum(s.dr[y0:y0 + 2 * R, x0:x0 + 2 * R], v)
    def fill(s, poly, r=15, flow=.42):   # to and fro, as one fills a shape
        P = np.array(poly); ys = np.arange(P[:, 1].min() + .02, P[:, 1].max(), .030); pts = []
        for k, y in enumerate(ys):
            xs = []
            for a, b in zip(P, np.roll(P, -1, 0)):
                if (a[1] - y) * (b[1] - y) < 0: xs.append(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
            if len(xs) >= 2: a, b = min(xs) + .02, max(xs) - .02; pts += [(a, y), (b, y + .012)] if k % 2 == 0 else [(b, y), (a, y + .012)]
        if pts: s.line(pts, r, flow, .5)
    def coat(s, col, fade=0.):   # what has gone on becomes paint of one colour, over what is there
        d = s.d; e = s.n * 1.05 + .02; w = .10; a = np.clip((d - e + w) / (2 * w), 0, 1); a = np.maximum(a * np.clip(d * 6, 0, 1), np.clip((d - .85) * 3, 0, 1)); mist = np.clip(d * .9, 0, .22) * (s.n2 > .35); a = np.maximum(a, mist); a = np.maximum(a, s.dr) * (1 - fade)
        thick = np.clip((d - 1) * .35, 0, 1); c = np.array(col)[None, None] * (1.18 - .30 * thick + .16 * (noise(40) - .5) + .10 * (s.n2 - .5))[..., None]; c = c * (1 - .22 * s.dr[..., None]); A = a[..., None]; o = s.a[..., None]; s.col = (c * A + s.col * o * (1 - A)) / np.maximum(A + o * (1 - A), 1e-5); s.a = a + s.a * (1 - a); s.d = np.zeros((N, N)); s.dr = np.zeros((N, N))
    def age(s, k=1.):
        big, mid, fine = noise(90), noise(17), noise(3.2); fl = big * .50 + mid * .34 + fine * .16; off = np.clip((fl - (.845 - .05 * k)) * 26, 0, 1); a = s.a * (1 - off)   # flaked away with the wall under it
        a *= .90 + .10 * noise(1.1); a *= 1 - .22 * k * np.clip((noise(60) - .55) * 3, 0, 1) * (.4 + .6 * fine)
        scr = Image.new('L', (N, N), 0); g = ImageDraw.Draw(scr)
        for _ in range(46): x, y, an, l = rng.uniform(0, N), rng.uniform(0, N), rng.normal(0, .5), rng.exponential(70); g.line([x, y, x + math.cos(an) * l, y + math.sin(an) * l], fill=int(rng.uniform(90, 230)), width=int(rng.integers(1, 3)))
        a *= 1 - np.asarray(scr) / 255 * .8 * (noise(5) > .3); dust = np.clip(.10 + .22 * (noise(50) - .4), 0, .3)[..., None]; c = s.col * (1 - dust) + np.array((.40, .37, .31)) * dust; e = np.minimum(np.minimum(np.arange(N), np.arange(N)[::-1]) / 14., 1); a = a * e[None] * e[:, None]; return c, a
def _g1(a, s): k = np.exp(-np.arange(-3 * s, 3 * s + 1) ** 2 / (2 * s * s)); return np.convolve(a, k / k.sum(), 'same')
BLK, RED, TAR = (.030, .029, .031), (.300, .028, .022), (.050, .042, .036)
arc = lambda x, y, rx, ry, a0, a1, n=40, w=0.: [(x + math.cos(a) * rx * (1 + w * math.sin(a * 3)), y + math.sin(a) * ry) for a in np.linspace(a0, a1, n)]
LET = {'L': [[(0, 0), (.03, 1.36), (.78, 1.30)]], 'E': [[(.80, .0), (.0, .04), (.04, 1.37), (.86, 1.32)], [(.02, .66), (.64, .60)]], 'A': [[(-.02, 1.42), (.42, -.04), (.88, 1.44)], [(.12, .95), (.80, .87)]], 'V': [[(-.02, -.02), (.42, 1.40), (.88, -.08)]],
 'B': [[(.02, 1.40), (.0, .0), (.48, .02), (.64, .26), (.50, .56), (.06, .66), (.60, .74), (.78, 1.04), (.60, 1.36), (.0, 1.42)]], 'H': [[(0, -.02), (.03, 1.42)], [(.72, -.05), (.70, 1.46)], [(.0, .70), (.74, .63)]], 'I': [[(.05, 0), (.07, 1.40)]], 'N': [[(.0, 1.42), (.02, .0), (.70, 1.38), (.72, -.05)]], 'D': [[(.03, 1.38), (.0, .0), (.50, .10), (.78, .56), (.64, 1.16), (.0, 1.42)]], 'Y': [[(.0, .0), (.38, .66)], [(.82, -.06), (.36, .72), (.30, 1.48)]], 'O': [arc(.42, .70, .42, .72, -1.7, 4.9)], 'U': [[(.0, .0), (.02, 1.0), (.26, 1.38), (.60, 1.32), (.76, .96), (.74, -.04)]]}
def word(w, txt, x, y, sx, sy, gap, **k):
    for c in txt:
        dy = rng.normal(0, .018); r = rng.normal(0, .03)
        for st in LET[c]: w.line([(x + a * sx - b * sy * r, y + dy + b * sy + a * sx * r) for a, b in st], **k)
        x += sx * (.22 if c == 'I' else .86) + gap
def leave(): w = Wall(); word(w, 'LEAVE', .13, .50, .335, .60, .062, r=15, flow=.62, drip=1.5); w.coat(RED); w.line([(.10, 1.56), (.8, 1.50), (1.86, 1.55), (1.2, 1.60), (.3, 1.63)], 11, .5, 1.); w.coat(RED); return w.age()
def behind(): w = Wall(); word(w, 'BEHIND', .17, .34, .27, .42, .058, r=11, flow=.6, drip=1.1); word(w, 'YOU', .42, 1.10, .38, .44, .07, r=12.5, flow=.66, drip=1.6); w.coat(BLK); return w.age()
CLOAK = [(.47, 1.97), (.50, 1.55), (.55, 1.12), (.60, .86), (.70, .70), (.79, .60), (.765, .45), (.80, .28), (.90, .15), (1.0, .095), (1.10, .14), (1.20, .27), (1.235, .45), (1.21, .60), (1.31, .70), (1.41, .86), (1.45, 1.12), (1.51, 1.55), (1.56, 1.96)]
def cloak1():
    w = Wall(); w.line(CLOAK, 11, .60, 1.2, .04, True); w.line([(x + .012, y + .02) for x, y in CLOAK[3:15]], 7, .5, .5, .09); w.fill(arc(1.0, .43, .135, .215, 0, 6.283), 14, .55)
    for x, y, e, dx in ((.80, .86, 1.93, -.09), (.93, .94, 1.80, -.03), (1.06, .90, 1.95, .03), (1.19, .86, 1.86, .10), (1.0, 1.25, 1.96, .0)): w.line([(x, y), (x + dx * .4, (y + e) / 2), (x + dx, e)], 6.5, .5, .9, .05)
    w.line([(.62, .92), (.72, 1.18), (.93, 1.30), (1.0, 1.29), (1.10, 1.31), (1.29, 1.18), (1.39, .92)], 7, .5, 1., .03, True); w.coat(BLK); return w.age(.8)
def cloak2():   # one large and two behind, a ring over them
    w = Wall(); f = lambda x, y, k: [((a - 1) * k + x, (b - .1) * k + y) for a, b in CLOAK]
    for x, y, k in ((.42, .72, .64), (1.60, .70, .66)): w.line(f(x, y, k), 7, .5, .6, .03, True); w.fill([((a - 1) * k + x, (b - .1) * k + y) for a, b in arc(1.0, .43, .12, .20, 0, 6.283)], 9, .5)
    w.coat(TAR, .12); w.line(f(1.0, .42, .84), 12, .62, 1.5, .04, True); w.fill([((a - 1) * .84 + 1, (b - .1) * .84 + .42) for a, b in arc(1.0, .43, .135, .215, 0, 6.283)], 14, .55); w.coat(BLK); w.line(arc(1.0, .52, .56, .44, -3.5, .5), 8, .5, 1.); w.coat(RED); w.line([(.93, .70), (.945, .71)], 5, 1.); w.line([(1.06, .70), (1.07, .71)], 5, 1.); w.coat(RED); return w.age(.8)
def ring():
    w = Wall(); w.line(arc(1, .98, .72, .71, -1.4, 5.3, 80, .012), 12, .58, 1.1); w.line(arc(1, .98, .50, .50, .6, 6.7, 70, .02), 7, .5, .6); w.line([(1.0, .10), (1.01, 1.0), (.99, 1.90)], 9, .55, 1.)
    for a in (.5, 1.15, 2.0, 2.64, 3.7, 4.3, 5.2, 5.8): w.line([(1 + math.cos(a) * .50, .98 + math.sin(a) * .50), (1 + math.cos(a) * .86, .98 + math.sin(a) * .85)], 7, .55, .7)
    w.fill(arc(1, .98, .10, .10, 0, 6.283), 12, .55); w.coat(BLK); return w.age()
def eye():
    w = Wall(); w.line([(.15, .83), (.50, .53), (1.0, .38), (1.47, .52), (1.87, .82)], 11, .6, 1., .03, True); w.line([(1.85, .76), (1.46, 1.04), (1.0, 1.17), (.53, 1.05), (.17, .76)], 11, .6, 1., .03, True); w.line(arc(1, .77, .25, .25, -1.5, 5.0, 50), 11, .6, 1.4); w.fill([(.985, .55), (1.05, .77), (1.0, 1.0), (.94, .77)], 9, .6); w.coat(RED)
    for x, l in ((.42, .52), (.62, .72), (.82, .60), (1.02, .78), (1.22, .66), (1.42, .74), (1.60, .48)): w.line([(x, 1.22), (x + .01, 1.22 + l * .9)], 6.5, .5, 1.2)
    w.coat(BLK); return w.age()
def marks():   # a row of signs in nobody's writing, and a count kept in fives
    w = Wall(); y = .42
    S = [[[(0, .5), (.16, 0), (.32, .5), (0, .5)], [(.16, .18), (.16, .74)]], [arc(.16, .16, .15, .16, 0, 6.4), [(.16, .32), (.16, .74)], [(0, .52), (.32, .50)]], [[(0, 0), (.30, .30), (0, .60), (.30, .74)], [(.32, .0), (.02, .32)]], [arc(.16, .36, .17, .34, 1.7, 4.6), arc(.28, .36, .12, .30, 1.7, 4.6), [(.0, .36), (.36, .36)]], [[(.16, 0), (.15, .74)], [(0, .14), (.16, .30), (.32, .12)], [(0, .40), (.16, .56), (.32, .38)]]]
    for i, g in enumerate(S):
        for st in g: w.line([(.17 + i * .355 + a, y + b * .92) for a, b in st], 8.5, .58, 1., .02)
    w.coat(BLK)
    for r in range(2):
        for k in range(4):
            x = .20 + k * .43; yy = 1.36 + r * .30
            for j in range(4): w.line([(x + j * .062, yy + rng.normal(0, .01)), (x + j * .062 + rng.normal(0, .012), yy + .20)], 4.6, .55, .5)
            if not (r == 1 and k == 3): w.line([(x - .04, yy + .16), (x + .24, yy + .04)], 4.6, .55, .5)
    w.coat(RED); return w.age()
def ear():   # an ear as large as a man's chest; the wall is broken where it hears (tools/wound.py)
    w = Wall(); w.line([(.90, .97), (.76, .84), (.665, .58), (.76, .30), (1.0, .165), (1.27, .235), (1.43, .50), (1.415, .82), (1.29, 1.10), (1.19, 1.34), (1.12, 1.60), (.965, 1.755), (.81, 1.68), (.765, 1.47), (.735, 1.27)], 12, .62, 1.3, .03, True)
    w.line([(.83, .70), (.845, .47), (1.0, .345), (1.18, .40), (1.275, .59), (1.25, .84), (1.17, 1.02)], 8.5, .56, .9, .03, True); w.line([(.985, .53), (1.10, .66), (1.13, .86), (1.075, 1.10), (.985, 1.31), (.865, 1.37)], 8.5, .56, 1., .03, True)
    w.line([(.74, 1.0), (.835, 1.055), (.83, 1.17), (.74, 1.25)], 8.5, .58, .8, .02, True); w.line([(.90, .97), (1.0, .90), (1.03, .82)], 7.5, .52, .6, .03, True); w.coat(BLK); return w.age()
def poem():
    W, H = 1448, 2048; g0 = np.random.default_rng(5); n = lambda s: np.asarray(Image.fromarray(g0.random((int(H / s) + 3, int(W / s) + 3)).astype(np.float32), 'F').resize((W, H), Image.BICUBIC)); ink = Image.new('L', (W, H), 0); f = ImageFont.truetype('C:/Windows/Fonts/cour.ttf', 45); hand = ImageFont.truetype('C:/Windows/Fonts/Inkfree.ttf', 62)
    T = '''THIRD FLOOR, AFTER HOURS


We heard it first above the photocopier,
low, like a choir with its mouth shut,
out past the car park, where the trees begin.
Martin said pipes. Then Martin said wind.

On Thursday he put on his coat at ten past four
and told us he was only going to look.
He left his tea. He left the lamp on.
It is still on. None of us will touch it.

The cleaner says that there are men in there,
or what is left when men go out of cloth:
tall hoods, and nothing folded in the hoods,
and where they stand the birds forget their parts.

She says they do not walk. She says you blink.
She says they only want someone to listen,
and that he always was a listener.

Tonight there is one more of them. I counted.
The one at the end stands the way he stood,
one shoulder low, as if he held a bag.

I hum it now. I hum it while I type.
I have put on my coat to go and look.'''.split('\n')
    y = 150
    for ln in T:
        x = 96
        for c in ln:
            if c != ' ':
                t = Image.new('L', (60, 90), 0); d = ImageDraw.Draw(t); d.text((14, 14), c, font=f, fill=255, stroke_width=1); up = -5 if c == 'e' else 3 if c == 't' else 0; t = t.rotate(g0.normal(0, 1.0) + (2.2 if c == 'a' else 0), Image.BICUBIC); a = np.asarray(t) / 255. * g0.uniform(.72, 1.) * (.80 + .20 * np.linspace(0, 1, 90)[:, None] if g0.random() < .3 else 1); X, Y = int(x) - 14 + int(g0.integers(-1, 2)), int(y) - 14 + up + int(g0.integers(-1, 2)); b = np.asarray(ink.crop((X, Y, X + 60, Y + 90))) / 255.; ink.paste(Image.fromarray((np.maximum(a, b) * 255).astype(np.uint8)), (X, Y))
            x += 25.4
        y += 66 if ln else 46
    k = np.asarray(ink.filter(ImageFilter.GaussianBlur(.8))) / 255.; k = np.clip(k * 1.35 - .30 * g0.random((H, W)) * (n(3) > .3) - .15 * n(20), 0, 1)
    pen = Image.new('L', (W, H), 0); d = ImageDraw.Draw(pen); d.text((420, 1880), 'if it sounds like me, do not answer', font=hand, fill=255, stroke_width=1); pen = pen.rotate(2.4, Image.BICUBIC, center=(800, 1880)); p = np.asarray(pen.filter(ImageFilter.GaussianBlur(.9))) / 255. * (.75 + .25 * n(9))
    c = np.ones((H, W, 3)) * np.array((.830, .800, .715)); c *= (1 - .10 * n(260) - .05 * n(40) - .030 * g0.random((H, W)) - .03 * n(4))[..., None]
    Y, X = np.mgrid[0:H, 0:W].astype(float); e = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y)); c *= 1 - (.10 * np.exp(-e / 26) * (.5 + n(60)))[..., None] * np.array((.6, .85, 1.2))   # gone brown from the edges in
    for fy in (H * .335, H * .668): q = (Y - fy - 3 * np.sin(X * .004)) / 3.4; c *= (1 - .16 * np.exp(-q * q) + .07 * np.exp(-(q - 2.2) ** 2))[..., None]; c *= (1 - .05 * np.clip((Y - fy) / 260, 0, 1) * (Y - fy < 260))[..., None]   # folded in three
    r = np.hypot(X - 1130, Y - 1600) + 9 * (n(70) - .5); st = .50 * np.exp(-((r - 150) / 5.5) ** 2) * (.35 + .65 * n(55)) + .16 * np.exp(-((r - 141) / 15) ** 2) + .05 * (r < 145); c *= 1 - st[..., None] * np.array((.45, .75, 1.))   # his tea
    c = c * (1 - .88 * k[..., None]) + np.array((.055, .055, .070)) * .88 * k[..., None]; c = c * (1 - .85 * p[..., None]) + np.array((.05, .08, .26)) * .85 * p[..., None]; Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'poem.webp'), quality=88, method=6)
if __name__ == '__main__':
    A = np.zeros((N * 2, N * 4, 4))
    for i, f in enumerate((leave, behind, cloak1, cloak2, ring, eye, marks, ear)): c, a = f(); y, x = (i // 4) * N, (i % 4) * N; A[y:y + N, x:x + N, :3] = np.clip(c, 0, 1) ** (1 / 2.2); A[y:y + N, x:x + N, 3] = np.clip(a, 0, 1); print(f.__name__, flush=True)
    Image.fromarray((A * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'graffiti.webp'), quality=80, alpha_quality=88, method=6); poem()
    pv = Image.fromarray((np.clip(A[..., :3] * A[..., 3:] + np.array((.66, .63, .54)) * (1 - A[..., 3:]), 0, 1) * 255).astype(np.uint8)); pv.save(os.environ.get('PV', 'graffiti_preview.png')) if os.environ.get('PV') else None
