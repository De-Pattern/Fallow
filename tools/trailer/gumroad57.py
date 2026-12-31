# The Gumroad page's two pictures: the recorder as it is now, recording in the church, photographed from the game with the walker's lamp left on it.
#   py gumroad57.py <wide photograph> <centred photograph, no writing> <logo> <out folder>
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
A, B, LG, O = sys.argv[1:5]; logo = Image.open(LG).convert('RGBA').crop((170, 330, 2230, 690))
lift = lambda im, g=.84: Image.fromarray((255 * (np.asarray(im.convert('RGB')) / 255.) ** g).clip(0, 255).astype('uint8'))
im = lift(Image.open(A)); W, H = im.size; w = round(W * .45); cx = round(W * .282); l = logo.resize((w, round(w * logo.height / logo.width)), Image.LANCZOS); y = round(H * .455 - l.height / 2)
f = ImageFont.truetype('C:/Windows/Fonts/cour.ttf', round(W * .0243)); t = 'a field recording game'; gap = W * .0032; tw = sum(f.getlength(c) + gap for c in t) - gap
ink = Image.new('L', im.size, 0); ink.paste(l.getchannel('A'), (cx - w // 2, y)); d = ImageDraw.Draw(ink); x = cx - tw / 2; ty = y + l.height + H * .022
for c in t: d.text((x, ty), c, font=f, fill=235, stroke_width=1, stroke_fill=235); x += f.getlength(c) + gap
sh = ink.filter(ImageFilter.GaussianBlur(W * .012)).point(lambda v: int(min(255, v * 1.6) * .6)); im = Image.composite(Image.new('RGB', im.size, (6, 7, 7)), im, sh)
col = Image.new('RGB', im.size, (226, 224, 216)); col.paste(l.convert('RGB'), (cx - w // 2, y), l.getchannel('A')); im = Image.composite(col, im, ink); im.resize((1920, 1080), Image.LANCZOS).save(f'{O}/gumroad-cover.png', optimize=True)
b = lift(Image.open(B)); s = round(b.height * .98); x = round(b.width * .505 - s / 2); b.crop((x, 0, x + s, s)).resize((1000, 1000), Image.LANCZOS).save(f'{O}/gumroad-thumb.png', optimize=True)
