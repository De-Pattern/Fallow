# The break in the wall where the ear hears (tools/graffiti.py, ear): plasterboard cracked through, its painted paper torn and lifted, the white broken edge, and what seeps out of it: python tools/wound.py
# One metre by 1.9, 1200 dots to the metre. -> public/scan/grown/wound.webp: the colour, and how much of the wall it covers; pure black is where one sees into the wall (src/island/wound.js looks in there)
#                                          -> public/scan/grown/wound_m.webp: which way the surface leans (red, green), how thick the fresh runs lie (blue), when they get there (alpha, from a quarter up)
import os, math, numpy as np
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'scan', 'grown'); W, H, PM = 1200, 2280, 1200.
g = np.random.default_rng(27); Y, X = np.mgrid[0:H, 0:W].astype(np.float32); X /= PM; Y /= PM   # metres from the top left
def blur(a, s): 
    k = np.exp(-np.arange(-int(3 * s) - 1, int(3 * s) + 2) ** 2 / (2 * s * s)); k = (k / k.sum()).astype(np.float32); n = len(k) // 2
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), k, 'valid'), ax, a)
    return a.astype(np.float32)
def noise(mm, oct=3):   # -1 to 1, the coarsest mm across
    o = np.zeros((H, W), np.float32); a = 1.; t = 0
    for i in range(oct):
        s = max(1., mm / 1000 * PM / 2 ** i); q = g.random((int(H / s) + 4, int(W / s) + 4)).astype(np.float32); o += a * (np.asarray(Image.fromarray(q, 'F').resize((int(q.shape[1] * s), int(q.shape[0] * s)), Image.BICUBIC))[:H, :W] * 2 - 1); t += a; a *= .5
    return o / t * 1.5
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
HX, HY = .454, .755   # the ear's hole in this picture
# ---------- where it is cracked: lines that wander and turn sharply, thin away from the hole; each point has its half width
def crack(x, y, an, L, w0, w1, turn=.32, st=.016):
    P = [(x, y, w0)]; d = 0; a = an
    while d < L: s = st * g.uniform(.45, 1.7); a = an + (a - an) * .55 + g.normal(0, turn); x += math.cos(a) * s; y += math.sin(a) * s; d += s; P.append((x, y, (w0 + (w1 - w0) * min(1, d / L) ** .7) * g.uniform(.65, 1.35)))
    return P
C = []
up = crack(HX + .01, HY - .02, -1.22, .58, .0065, .0009); dn = crack(HX, HY + .02, 1.86, .52, .0060, .0008); C += [up, dn]
def off(P, k, da, L, w): x, y, _ = P[k]; b = P[min(k + 1, len(P) - 1)]; a = math.atan2(b[1] - y, b[0] - x) + da; q = crack(x, y, a, L, w, .0004, .38, .011); C.append(q); return q
for P, sg in ((up, 1), (up, -1), (dn, 1), (dn, -1), (up, 1), (dn, -1), (up, -1)): q = off(P, int(g.uniform(.12, .8) * len(P)), sg * g.uniform(.6, 1.15), g.uniform(.10, .27), g.uniform(.0014, .0028)); off(q, int(len(q) * g.uniform(.3, .7)), -sg * g.uniform(.6, 1.), g.uniform(.05, .11), .0009)
for a in (.25, 2.75, -2.5, .95): C.append(crack(HX + .02 * math.cos(a), HY + .02 * math.sin(a), a, g.uniform(.10, .20), .0030, .0004, .36, .011))
D = np.full((H, W), 9., np.float32); DA = np.full((H, W), 9., np.float32)   # distance to the edge of the open crack; to its middle
for P in C:
    for (x0, y0, w0), (x1, y1, w1) in zip(P, P[1:]):
        R = .10; a0, a1, b0, b1 = [int(v * PM) for v in (min(y0, y1) - R, max(y0, y1) + R, min(x0, x1) - R, max(x0, x1) + R)]; a0, b0 = max(0, a0), max(0, b0); a1, b1 = min(H, a1), min(W, b1)
        if a0 >= a1 or b0 >= b1: continue
        px, py = X[a0:a1, b0:b1] - x0, Y[a0:a1, b0:b1] - y0; dx, dy = x1 - x0, y1 - y0; t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy + 1e-9), 0, 1); d = np.hypot(px - t * dx, py - t * dy); DA[a0:a1, b0:b1] = np.minimum(DA[a0:a1, b0:b1], d); D[a0:a1, b0:b1] = np.minimum(D[a0:a1, b0:b1], d - (w0 + (w1 - w0) * t))
r = np.hypot(X - HX, Y - HY); K = [(a + g.normal(0, .13), g.uniform(.034, .058) * (1.22 if math.sin(a) > .5 else 1)) for a in np.linspace(0, 2 * math.pi, 12)[:-1]]; K = [(HX + math.cos(a) * q * .82, HY + math.sin(a) * q) for a, q in K]   # a hole with corners, as board breaks
ins = np.zeros((H, W), bool); dh = np.full((H, W), 9., np.float32)
for (x0, y0), (x1, y1) in zip(K, K[1:] + K[:1]):
    t = np.clip(((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); dh = np.minimum(dh, np.hypot(X - x0 - t * (x1 - x0), Y - y0 - t * (y1 - y0)))
    if y0 != y1: ins ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
n1, n2, n3 = noise(14), noise(5), noise(1.9, 2); D = np.minimum(D, np.where(ins, -dh, dh)); D += .0013 * n2 + .0007 * n3
near = np.exp(-(r / .12) ** 2)
gyp = .0011 + .021 * near * np.clip(.75 + .9 * n1, .25, 1.6) + .0022 * np.clip(n1 + .15, 0, 1); brown = gyp + .0008 + .016 * near * np.clip(.35 + 1.2 * noise(26), 0, 1.4) + .0016 * np.clip(noise(9) + .1, 0, 1)   # how far the white shows, then the board's own paper
# ---------- the shape of it, in metres out of the wall: the plates of the board stand a little up along the breaks, the paper's edge curls, the white is crumbled
side = noise(70, 2); lift = (.0035 * np.exp(-np.maximum(D - brown, 0) / .020) + .0016 * np.exp(-np.maximum(D - brown, 0) / .004)) * (1 + .7 * side) * ss(0, .0008, D - brown) * (.35 + .65 * np.exp(-(r / .3) ** 2)); grain = noise(3.2) * .0011 + noise(1.7, 1) * .0005
ht = np.where(D < brown, -.0006 + noise(2.2, 2) * .00018, lift); ht = np.where(D < gyp, -.0028 * ss(0, 1, (gyp - D) / np.maximum(gyp, 1e-4)) + grain - .0012, ht); ht = np.where(D < 0, -.006, ht)
ht = blur(ht.astype(np.float32), .8); ny, nx = np.gradient(ht, 1 / PM); nx, ny = -nx, ny   # right, up
# ---------- colour
sh = np.clip(1 + .62 * np.clip(ny, -1.2, 1.) - .10 * np.abs(nx), .22, 1.6)[..., None]
col = np.zeros((H, W, 3), np.float32) + (.30, .28, .24); A = np.zeros((H, W), np.float32)
dark = np.clip((1 - sh[..., 0]) * 1.5, 0, .85) * ss(brown, brown + .001, D); A = np.maximum(A, dark); col[...] = np.where((A > 0)[..., None], np.array((.055, .050, .040)), col)
hi = np.clip((sh[..., 0] - 1) * 1.1, 0, .6) * ss(brown, brown + .001, D); m = hi > A; A = np.where(m, hi, A); col[m] = (.78, .76, .68)
gr = np.exp(-np.maximum(D, 0) / .011) * (.35 + .35 * n1) * (D > brown); m = gr > A; A = np.where(m, np.clip(gr, 0, .5), A); col[m] = (.10, .085, .06)   # dirt that has gathered along it
def lay(c, a): global col, A; a = a[..., None]; o = A[..., None]; col = (c * a + col * o * (1 - a)) / np.maximum(a + o * (1 - a), 1e-5); A = (a + o * (1 - a))[..., 0]
fib = noise(1.7, 1); lay(np.array((.36, .30, .215)) * (1 + .20 * fib + .14 * n1)[..., None] * sh, ss(.0004, -.0004, D - brown))
wh = np.array((.80, .785, .735)) * (1 + .12 * noise(1.7, 1) + .10 * noise(6))[..., None] * np.clip(sh, .35, 1.4) * (1 - .55 * ss(gyp * .5, 0, D))[..., None]; lay(wh, ss(.0004, -.0004, D - gyp))
# ---------- blood. It has soaked along the break first, then run: old runs dried dark at their rims, and fresh ones over them that are still on their way
below = ss(-.028, .030, Y - HY + .016 * n1); soak = (np.exp(-np.maximum(D, 0) / (.0022 + .020 * near * below + .016 * np.exp(-((X - HX) / .055) ** 2) * ss(.20, .03, Y - HY) * below + .002 * np.clip(n1, 0, 1))) * (.34 + .66 * near) * below * (1 + .5 * n1 + .35 * n2)); soak = np.clip(soak * 1.35 - .30, 0, 1)
old = np.zeros((H, W), np.float32); fresh = np.zeros((H, W), np.float32); when = np.ones((H, W), np.float32)
low = [(x, y, w) for P in C for x, y, w in P if y > HY - .25 and w > .0012]
TR = []   # where runs have gone: a new one that comes near an old one falls in with it, and they go on together, wider
def run(x, y, L, w, T, t0=0., t1=1.):   # down the wall: it wanders, waits at rough places and goes on aslant, leaves a thin film behind it and carries a drop at its end
    ph = g.uniform(0, 6.28, 5); st = .4 / PM; n = int(L / st); P = []; vx = 0.; hold = np.sort(g.uniform(.05, 1, int(L / .11) + 1)); me = len(TR); wf = 1.; j = None
    for i in range(n):
        u = i / max(1, n - 1); d = i * st; vx += g.normal(0, .010) - vx * .010; vx = max(-.45, min(.45, vx)); x += vx * st
        if j is None and i % 40 == 0 and d > .02:
            for q in TR:
                k = np.searchsorted(q[:, 1], y)
                if k < len(q) and abs(q[k, 0] - x) < .0055: j = q; wf = 1.22; break
        if j is not None:
            k = np.searchsorted(j[:, 1], y)
            if k < len(j): x += (j[k, 0] - x) * .012
            else: j = None
        bead = .7 * sum(math.exp(-abs((d - h * L) / (w * (2.6 if d < h * L else 1.5))) ** 1.7) for h in hold); e = (1 - u) * L; tip = math.exp(-(e / (w * 3.2)) ** 2); cap = math.sqrt(max(0, 1 - max(0, 1 - e / (w * 1.25)) ** 2))
        ww = max(.0004, w * wf * (.42 + .10 * math.sin(d * 43 + ph[0]) + .08 * math.sin(d * 19 + ph[1]) + .22 * bead + .62 * tip + .5 * math.exp(-d / .02)) * cap); P.append((x, y, ww, .30 + .28 * bead + .70 * tip + .25 * math.exp(-d / .05), u)); y += st
        if y > 1.875: break
    TR.append(np.array([(a, b) for a, b, *_ in P]))
    for xx, yy, ww, h, u in P:
        cx, cy, R = int(xx * PM), int(yy * PM), int(ww * PM) + 3
        if cx - R < 0 or cx + R >= W or cy >= H: continue
        xs = (np.arange(cx - R, cx + R) + .5) / PM - xx; v = np.sqrt(np.clip(1 - (xs / ww) ** 2, 0, 1)) * min(1, h); s = T[cy, cx - R:cx + R]
        if T is fresh: q = when[cy, cx - R:cx + R]; when[cy, cx - R:cx + R] = np.where(v > s, t0 + (t1 - t0) * u ** 1.25, q)
        T[cy, cx - R:cx + R] = np.maximum(s, v)
def foot(dx):   # the lower lip of the hole at this place
    c = int((HX + dx) * PM); q = np.nonzero(D[int(HY * PM):int((HY + .12) * PM), c] > 0)[0]; return HY + (q[0] if len(q) else 40) / PM - .002
for dx, L, w in ((-.012, .92, .0068), (.010, .60, .0050), (.022, .38, .0040), (-.028, .24, .0036), (.004, .19, .0058)): run(HX + dx, foot(dx), L, w, old)
for _ in range(11): x, y, w = low[g.integers(len(low))]; run(x, y, min(g.exponential(.16) + .02, 1.8 - y), g.uniform(.0016, .0040), old)
for k, (dx, L, w) in enumerate(((-.006, 1.06, .0058), (.017, .72, .0047), (-.022, .47, .0040), (.028, .21, .0032))): t0 = k * .12; run(HX + dx, foot(dx), L, w, fresh, t0, min(1, t0 + .6 + .1 * (k % 3)))
for k in range(5): x, y, w = low[g.integers(len(low))]; t0 = g.uniform(.1, .6); run(x, y, min(g.uniform(.06, .34), 1.86 - y), g.uniform(.0018, .0034), fresh, t0, min(1, t0 + g.uniform(.25, .4)))
old = blur(old, .9); fresh = blur(fresh, 1.0); rim = np.clip(blur(old, 2.6) - old * .75, 0, 1) * (old > .08); a = np.clip(old * 2.6 + .25 * n2 * old, 0, 1) * (.80 + .2 * np.clip(old * 2, 0, 1))
stain = np.clip(blur(old, 6.) * .55 - .05, 0, .34) * (1 + .4 * n1); lay(np.array((.20, .070, .035)) * np.ones((H, W, 1)), np.clip(stain, 0, .4) * (D > 0))
lay(np.array((.135, .016, .010)) * (1 - .45 * np.clip(soak - .4, 0, 1) + .10 * n3)[..., None] * np.clip(sh, .5, 1.25), np.clip(soak * 1.15, 0, .94))
lay(np.array((.120, .012, .008)) * (1.35 - .75 * old - 1.1 * rim + .08 * n3)[..., None], a * .95 * (D > 0))
hole = ss(.0005, -.0007, D); col = np.maximum(col, (.034, .008, .007)); lay(np.zeros((H, W, 3)), hole); keep = hole > .985; col[keep] = 0
hh = old * .0011; oy, ox = np.gradient(blur(hh, 1.), 1 / PM); nx = nx * (1 - .5 * a) - ox; ny = ny * (1 - .5 * a) + oy
edge = np.minimum(np.minimum(X, 1 - X), Y) / .05; A *= np.clip(edge, 0, 1); fresh *= ~blur(ins.astype(np.float32), 2.).astype(bool); enc = lambda v: np.clip(.5 + .5 * v / np.sqrt(1 + v * v), 0, 1)
if __name__ == '__main__':
    A = np.where(A < .012, 0, A); im = np.concatenate([np.clip(col, 0, 1) ** (1 / 2.2), A[..., None]], 2); Image.fromarray((im * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'wound.webp'), quality=88, alpha_quality=92, method=6, exact=True)
    m = np.stack([enc(nx), enc(ny), np.clip(fresh, 0, 1), .25 + .75 * when], 2); Image.fromarray((m * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'wound_m.webp'), quality=90, alpha_quality=100, method=6, exact=True)
    if os.environ.get('PV'): f = np.clip(fresh * 2.8, 0, .97)[..., None]; w = np.array((.40, .39, .32)); c = col * A[..., None] + w * (1 - A[..., None]); c = c * (1 - f) + np.array((.15, .008, .006)) * (1.25 - .8 * fresh[..., None]) * f; Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(os.environ['PV'])
