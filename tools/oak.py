# Old quarter-sawn oak for the church's organ, from the plain-sawn CC0 oak_veneer_01 of polyhaven.com: the pale flecks a quarter-sawn board shows are laid across its grain, its pores opened, and a
# hundred years of varnish put over it (darker in the pores, dull where hands and damp have been).      python tools/oak.py <folder with oak_diff.jpg oak_nor_gl.jpg oak_arm.jpg> <out folder>
import sys, os, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; N = 1024; rs = np.random.RandomState(11); L = lambda f: np.asarray(Image.open(os.path.join(src, f)).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32) / 255
D, NM, A = L('oak_diff.jpg'), L('oak_nor_gl.jpg'), L('oak_arm.jpg'); K = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.rfftfreq(N)[None] ** 2; blur = lambda a, r: np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * np.pi ** 2 * r * r * K), (N, N)).astype(np.float32)
def cloud(rx, ry, s):
    q = np.random.RandomState(s).rand(max(2, int(N / ry)), max(2, int(N / rx))).astype(np.float32); return np.asarray(Image.fromarray(np.tile(q, (3, 3)), 'F').resize((3 * N, 3 * N), Image.BICUBIC))[N:2 * N, N:2 * N]
# the flecks: short ribbons lying across the grain (which runs up the picture) at a slant, in drifts
F = np.zeros((N, N), np.float32); Y, X = np.mgrid[0:N, 0:N].astype(np.float32); drift = cloud(150, 260, 3)
for i in range(4200):
    x, y = rs.rand(2) * N
    if drift[int(y), int(x)] < .42 + .3 * rs.rand(): continue
    l = 6 + 30 * rs.rand() ** 2.2; w = 1.0 + 2.2 * rs.rand(); a = .30 + .28 * rs.randn() * .5; b = int(l + 6); ys = (np.arange(-b, b + 1) + int(y)) % N; xs = (np.arange(-b, b + 1) + int(x)) % N; v, u = np.mgrid[-b:b + 1, -b:b + 1].astype(np.float32)
    p = u * np.cos(a) + v * np.sin(a); q = -u * np.sin(a) + v * np.cos(a) + 2.2 * np.sin(p * .13 + i); k = np.clip(1.3 - (p / l) ** 2 * 1.3, 0, 1) * np.exp(-(q / w) ** 2); g = np.ix_(ys, xs); F[g] = np.maximum(F[g], k * (.5 + .5 * rs.rand()))
lum = D.mean(2); fine = lum - blur(lum, 5); pore = np.clip(-fine * 14, 0, 1); age = cloud(210, 420, 5) * .6 + cloud(60, 130, 6) * .4
C = np.clip((D / D.mean((0, 1))) ** 1.5, 0, 3) * np.array([.200, .098, .038], np.float32) * 1.15; C *= (1 - .5 * pore)[..., None]; C *= (.74 + .52 * age)[..., None]; C = C * (1 - .40 * F[..., None]) + np.array([.40, .235, .105], np.float32) * .40 * F[..., None]
H = fine * 2.2 - .5 * pore + .16 * F; H = blur(H, .7); gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * .9; gy = (np.roll(H, 1, 0) - np.roll(H, -1, 0)) * .9; n = np.dstack([-gx + (NM[..., 0] - .5), -gy + (NM[..., 1] - .5), np.ones_like(H)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
R = np.clip(.40 + .26 * pore + .20 * (cloud(90, 200, 12) - .4) - .10 * F, .2, .95); ao = 1 - .35 * pore
sr = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055); S = lambda a, f, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(out, f), quality=q, method=6)
os.makedirs(out, exist_ok=True); S(sr(C), 'organ_oak_diff.webp', 88); S(n * .5 + .5, 'organ_oak_nor.webp', 90); S(np.dstack([ao, R, np.zeros_like(R)]), 'organ_oak_arm.webp', 82); print({f: os.path.getsize(os.path.join(out, f)) // 1024 for f in os.listdir(out) if 'organ_oak' in f})
