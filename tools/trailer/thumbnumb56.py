# The walkthrough's thumbnail, from the Numb: the loom, and somebody far off in the fog.  py -3 thumbnumb.py <folder of filmed shots> <fallow-logo-clear.png>
import sys, numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance
A,L=sys.argv[1:3]; M=Image.open(L).crop((170,330,2230,690))
def th(n,pic,x0,y0,k,br,mw,my):
    im=Image.open(A+'/'+pic).convert('RGB'); w,h=im.size; ch=h*k; cw=ch*16/9; x=min(w*x0,w-cw); y=h*y0; im=im.crop((int(x),int(y),int(x+cw),int(y+ch))).resize((1280,720),Image.LANCZOS)
    a=np.asarray(im).astype(np.float32)/255*br; a=np.clip(.5+(a-.5)*1.16,0,1); Y=np.mgrid[0:720,0:1280][0]/720; g=np.clip((Y-.50)/.42,0,1)**1.2; a*=(1-.82*g)[...,None]; im=Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.6,60,2))
    mh=int(mw*360/2060); m=M.resize((mw,mh),Image.LANCZOS); t=Image.new('L',(1280,720),0); t.paste(m.split()[3],(48,my)); f=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf',58); X=56
    for c in 'walkthrough': ImageDraw.Draw(t).text((X,my+mh+4),c,font=f,fill=240); X+=f.getlength(c)+7
    s=t.filter(ImageFilter.GaussianBlur(20)).point(lambda v:min(205,int(v*2.1))); im=Image.composite(Image.new('RGB',im.size,(3,6,7)),im,s); im.paste((240,238,229),(0,0),t.point(lambda v:min(255,int(v*1.4)))); im.save(n)
th('youtube-thumbnail-numb.png','loomfar/0100.jpg',.40,.10,.74,1.5,760,474)
th('b.png','loom/0120.jpg',.12,0,1,1.45,760,474)
