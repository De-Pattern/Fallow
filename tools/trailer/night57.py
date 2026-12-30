# The suburb at night: itch.io's banner and the walkthrough's second thumbnail.
#   py night57.py <wide picture> <16:9 picture> <logo> <out folder>
import sys
from PIL import Image, ImageFilter, ImageDraw, ImageFont
W, N, LG, O = sys.argv[1:5]; logo = Image.open(LG).convert('RGBA').crop((170, 330, 2230, 690))
def put(im, a, col, shade, blur):
    im = Image.composite(Image.new('RGB', im.size, (5, 6, 6)), im, a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(min(255, v * 2) * shade))); im.paste(col, (0, 0), a); return im
def mark(im, w, cx, cy, up=1.35, shade=.75):
    l = logo.resize((w, round(w * logo.height / logo.width)), Image.LANCZOS); p = (round(cx - w / 2), round(cy - l.height / 2)); a = Image.new('L', im.size, 0); a.paste(l.getchannel('A').point(lambda v: min(255, int(v * up))), p); c = Image.new('RGB', im.size); c.paste(l.convert('RGB').point(lambda v: min(255, int(v * up))), p); return put(im, a, c, shade, w * .03)
def words(im, t, size, cx, cy, track, font='georgia.ttf', shade=.8):
    f = ImageFont.truetype('C:/Windows/Fonts/' + font, size); ws = [f.getlength(c) for c in t]; w = sum(ws) + track * (len(t) - 1); a = Image.new('L', im.size, 0); d = ImageDraw.Draw(a); x = cx - w / 2
    for c, k in zip(t, ws): d.text((x, cy), c, font=f, fill=255, anchor='lm'); x += k + track
    return put(im, a, Image.new('RGB', im.size, (236, 231, 219)), shade, size * .4)
lift = lambda im: im.point(lambda v: min(255, int(255 * (v / 255) ** .86)))
b = lift(Image.open(W).convert('RGB').resize((1920, 750), Image.LANCZOS)).crop((0, 65, 1920, 685)); mark(b, 1000, 960, 452).save(f'{O}/itch-banner-night.jpg', quality=93)
t = lift(Image.open(N).convert('RGB').resize((1280, 720), Image.LANCZOS)); t = mark(t, 800, 640, 500, 1.4, .85); t = words(t, 'walkthrough', 50, 640, 602, 7); t = words(t, 'version 0.57.1', 30, 640, 657, 3, 'consola.ttf'); t.save(f'{O}/youtube-thumbnail-suburb.png', optimize=True)
