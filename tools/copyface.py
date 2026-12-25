# The sheet the photocopier gives: the face of the woman who answers a door, as a machine with a tired drum would have it, run further than a face runs.
#   python tools/copyface.py <picture of the face, front on> public/scan/grown/copy.webp
import sys, numpy as np
from PIL import Image, ImageFilter
rng = np.random.default_rng(5); W, H = 1240, 1754
im = Image.open(sys.argv[1]).convert('L'); s = max(W / im.width, H / im.height) * 1.0; im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); x0 = (im.width - W) // 2; y0 = (im.height - H) // 2; a = np.asarray(im.crop((x0, y0, x0 + W, y0 + H)), float) / 255
y, x = np.mgrid[0:H, 0:W].astype(float)
def soft(n, sg): v = rng.normal(0, 1, n + 8); k = np.exp(-np.linspace(-3, 3, int(sg * 6) | 1) ** 2 / 2); v = np.convolve(np.tile(v, 3), k / k.sum(), 'same')[n:n * 2]; return (v - v.min()) / (np.ptp(v) + 1e-9)
def tap(img, X, Y): X = np.clip(X, 0, W - 1.001); Y = np.clip(Y, 0, H - 1.001); i, j = X.astype(int), Y.astype(int); fx, fy = X - i, Y - j; return (img[j, i] * (1 - fx) + img[j, i + 1] * fx) * (1 - fy) + (img[j + 1, i] * (1 - fx) + img[j + 1, i + 1] * fx) * fy
ss = lambda p, q, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - p) / (q - p), 0, 1))
# what is under the eyes slides down, each strip its own way: the further down the face the further it has come
run = soft(W, 26) ** 1.6 * .75 + soft(W, 9) ** 3 * .45; side = .45 + .75 * ss(.42, .75, x / W); fall = run[None, :] * side * 330 * ss(.36, .66, y / H) * (1 - .35 * ss(.80, 1., y / H)); wave = 16 * np.sin(y / 95 + 3 * soft(W, 60)[None, :]) * ss(.42, .7, y / H)
b = tap(a, x + wave, y - fall)
# one eye has started to go too
ex, ey = W * .655, H * .405; d = np.exp(-(((x - ex) / 150) ** 2 + ((y - ey - 50) / 190) ** 2)); b = b * (1 - d) + tap(b, x + 22 * np.sin(y / 40) * d, y - 105 * d * soft(W, 14)[None, :]) * d
# the original was pulled on the glass while the light went by: a band of it drags sideways
band = np.exp(-((y - H * .565) / 62) ** 2) + .7 * np.exp(-((y - H * .235) / 26) ** 2); jag = np.repeat(np.cumsum(rng.normal(0, 1, H // 6 + 1)), 6)[:H]; b = tap(b, x - band * (95 + 6 * (jag - jag.mean())[:, None]), y)
for k in range(5): b = b * .72 + tap(b, x - 9 * 2 ** (k * .6) * ss(.05, .6, band), y) * .28
# toner: contrast up, the middle greys lost, darker at edges of things, empty in the broad blacks
bl = lambda v, r: np.asarray(Image.fromarray(np.uint8(np.clip(v, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), float) / 255
b = np.clip(b, 0, 1) ** .9; g, G = bl(b, 9), bl(b, 70); mid = np.percentile(b, 62); t = .56 + (b - mid) * 1.25 + (b - g) * 2.6 + (g - G) * 1.5; t = ss(.12, .92, np.clip(t, 0, 1)); t = t * .93 + .07 * ss(.5, 1, t)
hollow = np.asarray(Image.fromarray(np.uint8((t < .22) * 255)).filter(ImageFilter.GaussianBlur(20)), float) / 255; t = t + .22 * ss(.75, 1., hollow) * (t < .3)
# fading: the drum gives less down one side and in slow bands across; lines where it is scored; specks
lay = 1 - .30 * soft(H, 120)[:, None] - .30 * ss(.55, 1., x / W) * soft(H, 200)[:, None] - .10 * (np.sin(y / H * np.pi * 34) > .93); ink = (1 - t) * np.clip(lay, .2, 1)
grain = rng.normal(0, 1, (H, W)); grain = np.asarray(Image.fromarray(np.uint8(np.clip(grain * 40 + 128, 0, 255))).filter(ImageFilter.GaussianBlur(.8)), float) / 128 - 1; ink = np.clip(ink + grain * (.10 + .55 * ink * (1 - ink) * 2), 0, 1); ink = ss(.10, .80, ink) * .95
for q in rng.integers(40, W - 40, 7): w = rng.choice([1, 1, 2, 3]); k = rng.uniform(.12, .5) * soft(H, 60); ink[:, q:q + w] = np.maximum(ink[:, q:q + w], k[:, None])
for q in rng.integers(40, W - 40, 5): w = rng.integers(2, 7); ink[:, q:q + w] *= (1 - .7 * soft(H, 90))[:, None]
sp = rng.random((H, W)); ink = np.maximum(ink, (sp > .99955) * .8)
for _ in range(70): cx, cy, r = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1, 4.5) ** 1.1; X0, X1, Y0, Y1 = int(max(0, cx - 9)), int(min(W, cx + 9)), int(max(0, cy - 9)), int(min(H, cy + 9)); m = (x[Y0:Y1, X0:X1] - cx) ** 2 + (y[Y0:Y1, X0:X1] - cy) ** 2 < r * r; ink[Y0:Y1, X0:X1][m] = .85
# the edge of the glass: a black border on two sides, the sheet's own white margin round all
edge = np.maximum(ss(W - 46 - 14 * soft(H, 80)[:, None], W - 30, x), ss(H - 60 - 20 * soft(W, 90)[None, :], H - 38, y)); ink = np.maximum(ink, edge * (.86 + .10 * grain)); mar = ss(14, 20, x) * ss(14, 20, W - x) * ss(16, 22, y) * ss(16, 22, H - y); ink *= mar
paper = .925 + .012 * grain; out = paper * (1 - ink) + .055 * ink; rgb = np.stack([out * 1., out * .992, out * .968], -1)
Image.fromarray(np.uint8(np.clip(rgb, 0, 1) * 255)).resize((880, 1245), Image.LANCZOS).save(sys.argv[2], quality=88)
