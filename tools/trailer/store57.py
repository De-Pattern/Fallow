# The store pages' pictures with the chosen wordmark (docs/logo/fallow-logo-clear.png) in place of the old lettering; each picture is otherwise the one that was there.
#   py store57.py <folder with wood.jpg and reel.jpg> <the old Gumroad cover> <logo> <out folder>
import sys, numpy as np
from PIL import Image, ImageFilter
S, G, LG, O = sys.argv[1:5]; logo = Image.open(LG).convert('RGBA').crop((170, 330, 2230, 690)); rng = np.random.default_rng(5)
def cover(im, w, h, cx=.5, cy=.5):
    k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x = min(max(0, round(im.width * cx - w / 2)), im.width - w); y = min(max(0, round(im.height * cy - h / 2)), im.height - h); return im.crop((x, y, x + w, y + h))
def mark(im, w, cx, cy, shade=.6, blur=.05, up=1.):
    l = logo.resize((w, round(w * logo.height / logo.width)), Image.LANCZOS); q = l.getchannel('A').point(lambda v: min(255, int(v * up))); l = Image.merge('RGBA', (*l.convert('RGB').point(lambda v: min(255, int(v * up))).split(), q)); x, y = round(cx - w / 2), round(cy - l.height / 2); a = Image.new('L', im.size, 0); a.paste(l.getchannel('A'), (x, y)); gl = a.filter(ImageFilter.GaussianBlur(w * blur)).point(lambda v: int(min(255, v * 1.7) * shade)); im = Image.composite(Image.new('RGB', im.size, (8, 10, 10)), im, gl); im.paste(l.convert('RGB'), (x, y), l.getchannel('A')); return im
o = lambda n: Image.open(f'{S}/{n}.jpg').convert('RGB')
mark(cover(o('wood'), 1920, 620, .5, .42), 1010, 960, 310, .95, .035, 1.4).save(f'{O}/itch-banner.jpg', quality=93)
mark(cover(o('reel'), 1260, 1000, .52, .6), 860, 630, 150, .6).save(f'{O}/itch-cover.jpg', quality=94)
# Gumroad's: the wall behind the old letters is laid again, each row carried across from what is beside it, with the picture's own grain; the line under them stays
g = Image.open(G).convert('RGB'); a = np.asarray(g).astype(float); x0, x1, y0, y1 = 78, 850, 385, 497; b = np.asarray(g.filter(ImageFilter.GaussianBlur(9))).astype(float); L = b[y0:y1, x0 - 24:x0 - 23]; R = b[y0:y1, x1 + 14:x1 + 15]; t = np.linspace(0, 1, x1 - x0)[None, :, None]; patch = L * (1 - t) + R * t
grain = a[y0 - 150:y1 - 150, x0:x1] - b[y0 - 150:y1 - 150, x0:x1]; patch = patch + grain; m = np.zeros(a.shape[:2]); m[y0:y1, x0:x1] = 255; m = np.asarray(Image.fromarray(m.astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float)[..., None] / 255; full = a.copy(); full[y0:y1, x0:x1] = patch; a = a * (1 - m) + full * m
mark(Image.fromarray(a.clip(0, 255).astype('uint8')), 760, 462, 436, .3).save(f'{O}/gumroad-cover.png', optimize=True)
