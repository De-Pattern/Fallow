# The two YouTube thumbnails with the wordmark.  py -3 thumb.py <folder of filmed shots> <fallow-logo-clear.png>
import sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance
A,L=sys.argv[1:3]; M=Image.open(L).crop((170,330,2230,690)); f=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf',42)
def th(n,pic,cx,mx,mw,br):
    im=Image.open(A+'/'+pic).convert('RGB'); w,h=im.size; cw=h*16/9; x=(w-cw)*cx; im=im.crop((int(x),0,int(x+cw),h)).resize((1280,720),Image.LANCZOS); im=ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(br)).enhance(1.08)
    m=M.resize((mw,int(mw*360/2060)),Image.LANCZOS); a=Image.new('L',(1280,720),0); a.paste(m.split()[3],(mx,44)); ImageDraw.Draw(a).text((mx+10,186),'everything here makes a sound',font=f,fill=235)
    s=a.filter(ImageFilter.GaussianBlur(22)).point(lambda v:min(200,int(v*1.8))); im=Image.composite(Image.new('RGB',im.size,(4,6,8)),im,s); im.paste((240,238,229),(0,0),a.point(lambda v:min(255,int(v*1.35)))); im.save(n)
th('youtube-thumbnail.png','consortstill/0150.jpg',.72,52,700,1.5); th('youtube-thumbnail-2.png','veins/0150.jpg',.5,290,700,1.6)
