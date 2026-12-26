# What somebody sprayed on the walls of the Fault, at the ends of ways that go nowhere: python tools/graffiti-under.py  -> public/scan/grown/graffiti-under.webp (four squares of two metres, side by side)
# The same can as the offices' (graffiti.py), in bone white and red, because the wall down there is dark.
import os, math, numpy as np
from PIL import Image
import graffiti as gr
from graffiti import Wall, word, arc, N, OUT, RED, rng
gr.LET.update({'T': [[(0, .02), (.80, -.04)], [(.40, .0), (.38, 1.42)]], 'M': [[(0, 1.42), (.06, 0), (.42, .84), (.78, -.03), (.86, 1.44)]], 'S': [[(.76, .20), (.52, .0), (.14, .08), (.04, .36), (.24, .62), (.60, .76), (.78, 1.06), (.56, 1.38), (.18, 1.40), (-.02, 1.16)]],
  'C': [[(.78, .22), (.52, .0), (.16, .10), (.0, .60), (.10, 1.16), (.42, 1.42), (.80, 1.20)]], 'K': [[(.0, -.02), (.03, 1.42)], [(.74, -.04), (.06, .76), (.80, 1.44)]]})
BONE = (.60, .56, .46)
def hums():
    w = Wall(); word(w, 'IT', .66, .10, .30, .34, .06, r=11.5, flow=.62, drip=1.3); word(w, 'HUMS', .20, .70, .34, .36, .06, r=12, flow=.64, drip=1.5); word(w, 'BACK', .22, 1.30, .34, .36, .06, r=12, flow=.62, drip=1.4); w.coat(BONE); return w.age()
def under():   # a knot, what goes up from it, and a small church standing on the top of that
    w = Wall(); g = np.random.default_rng(3)
    for k in range(9): a = g.uniform(0, 6.28); w.line([(1 + math.cos(a + t) * (.30 + .09 * math.sin(3 * t + k)) * (1 + .15 * math.sin(k)), 1.32 + math.sin(a + t) * (.27 + .08 * math.cos(2 * t + k * 2))) for t in np.linspace(0, 5.6, 40)], 7, .52, .8, .03, True)
    for x0, x1, m in ((.90, .72, .60), (.97, .90, .95), (1.04, 1.10, 1.04), (1.10, 1.30, 1.42)): w.line([(x0, 1.10), (m, .92), (x1, .74), (x1 + (1 - x1) * .3, .60)], 7, .55, .7, .03, True)
    for a in (.35, 1.0, 1.7, 2.4, 2.9, -.1, 3.3): w.line([(1 + math.cos(a) * .36, 1.32 + math.sin(a) * .32), (1 + math.cos(a) * .58 + .05 * math.sin(a * 7), 1.32 + math.sin(a) * .46), (1 + math.cos(a) * .82, 1.36 + math.sin(a) * .52)], 7, .52, 1.1, .03, True)
    w.coat(BONE); w.line([(.76, .60), (.76, .36), (1.0, .19), (1.24, .36), (1.24, .60), (.74, .60)], 8.5, .6, 1.); w.line([(1.0, .19), (1.0, .02)], 7, .6, .3); w.line([(.93, .08), (1.07, .08)], 7, .6, .3); w.line([(.95, .60), (.95, .46), (1.0, .41), (1.05, .46), (1.05, .60)], 6, .55, .6); w.coat(RED); return w.age()
def eyes():   # a great many, all open, none a pair
    w = Wall(); g = np.random.default_rng(8); P = []
    for _ in range(400):
        x, y, s = g.uniform(.2, 1.8), g.uniform(.2, 1.8), g.uniform(.10, .23)
        if all(math.hypot((x - a) * .8, y - b) > (s + c) * .93 for a, b, c in P): P.append((x, y, s))
    for x, y, s in P[:26]: w.line([(x - s, y), (x - s * .4, y - s * .52), (x + s * .4, y - s * .5), (x + s, y + .01), (x + s * .4, y + s * .5), (x - s * .4, y + s * .52), (x - s * .98, y)], 5 + 14 * s, .55, .9, .02, True)
    w.coat(BONE)
    for x, y, s in P[:26]: w.fill(arc(x, y, s * .24, s * .30, 0, 6.283), 5 + 12 * s, .58)
    w.coat(RED); return w.age()
def way():   # arrows, each corrected by another, and a count of days
    w = Wall()
    for y, d, r in ((.35, 1, 12), (.72, -1, 11), (1.08, 1, 12)): a, b = (.30, 1.68) if d > 0 else (1.70, .32); w.line([(a, y + rng.normal(0, .03)), ((a + b) / 2, y - .03), (b, y)], r, .6, 1.2, .03, True); w.line([(b - d * .26, y - .17), (b, y), (b - d * .24, y + .18)], r, .6, 1.2)
    w.coat(BONE); w.line([(.36, .20), (1.62, .56)], 11, .6, 1.4); w.line([(1.60, .54), (.44, .94)], 11, .6, 1.4)
    for k in range(6):
        x = .28 + k * .25
        for j in range(4): w.line([(x + j * .042, 1.46 + rng.normal(0, .01)), (x + j * .042, 1.68)], 4.6, .55, .6)
        if k < 5: w.line([(x - .03, 1.65), (x + .17, 1.49)], 4.6, .55, .5)
    w.coat(RED); return w.age()
if __name__ == '__main__':
    A = np.zeros((N, N * 4, 4))
    for i, f in enumerate((hums, under, eyes, way)): c, a = f(); A[:, i * N:(i + 1) * N, :3] = np.clip(c, 0, 1) ** (1 / 2.2); A[:, i * N:(i + 1) * N, 3] = np.clip(a, 0, 1); print(f.__name__, flush=True)
    Image.fromarray((A * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'graffiti-under.webp'), quality=80, alpha_quality=88, method=6)
    if os.environ.get('PV'): Image.fromarray((np.clip(A[..., :3] * A[..., 3:] + np.array((.20, .15, .11)) * (1 - A[..., 3:]), 0, 1) * 255).astype(np.uint8)).resize((2000, 500)).save(os.environ['PV'])
