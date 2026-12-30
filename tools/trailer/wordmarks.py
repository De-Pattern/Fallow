# FALLOW wordmarks, drawn: a mask of the letters, something done to it, then wear and grain. Each is saved clear (RGBA) and on the dark.
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=2400,1000; F='C:/Windows/Fonts/'; rng=np.random.default_rng(7)
def noise(cx,cy,seed=0,octs=4):
    r=np.random.default_rng(seed); o=np.zeros((H,W),np.float32); a=1;t=0
    for k in range(octs):
        n=r.random((max(2,int(cy*2**k))+1,max(2,int(cx*2**k))+1)).astype(np.float32)
        o+=a*np.asarray(Image.fromarray(n).resize((W,H),Image.BICUBIC)); t+=a; a*=.5
    return o/t
def text(font,size,track,y,s='FALLOW',kern={}):
    f=ImageFont.truetype(F+font,size); xs=[];x=0
    for i,c in enumerate(s):
        x+=kern.get(i,0)*size; xs.append(x); x+=f.getlength(c)+track*size
    tot=x-track*size; im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); x0=(W-tot)/2
    for c,q in zip(s,xs): d.text((x0+q,y),c,font=f,fill=255,anchor='ls')
    return np.asarray(im,np.float32)/255,[x0+q for q in xs],f
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),np.float32)/255
def wear(m,amt=1.):
    # letterpress: the edge eaten a little, specks missing, the ink uneven
    e=np.clip((blur(m,1.5)+(noise(420,180,3,2)-.5)*.20*amt-.5)*4+.5,0,1)
    big=noise(26,11,5,4); sp=noise(700,300,5,2); hole=np.clip((sp-.245-.13*np.clip((big-.5)*4,0,1))*16,0,1); tone=.88+.5*(noise(16,7,9,4)-.5)
    g=rng.normal(0,.085*amt,(H,W)); g=(g+blur(g*.5+.5,.7)-.5)
    return e*(1-(1-hole)*.5*amt)*np.clip(tone+g,0,1)
def save(n,a):
    a=np.clip(a,0,1); c=np.array([224,223,215],np.float32); rgba=np.zeros((H,W,4),np.uint8); rgba[...,:3]=c; rgba[...,3]=(a*255).astype(np.uint8); Image.fromarray(rgba).save(n+'-clear.png')
    bg=np.array([15,17,18],np.float32)+(noise(5,3,21)[...,None]-.5)*10+rng.normal(0,2.2,(H,W,1)); Image.fromarray(np.clip(bg*(1-a[...,None])+c*a[...,None],0,255).astype(np.uint8)).save(n+'.png')
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def furrows():
    m,xs,f=text('georgia.ttf',420,.10,640); top=640-f.getbbox('F',anchor='ls')[3]-300
    base=640; cap=292; t=np.clip((Y-(base-cap*.62))/(cap*.62),0,1)     # 0 high up, 1 at the foot
    wob=(noise(7,3,31,3)-.5)*26; per=15.; ph=((Y+wob)%per)/per; gap=.04+.60*t**1.2; cut=np.where(t>0,np.clip((np.abs(ph-.5)-gap/2)*per/1.6+.5,0,1),1)
    return wear(m*cut)
def splice():
    m,xs,f=text('CENTAUR.TTF',500,.11,650); line=490+(X-W/2)*-.055; up=Y<line
    s=np.roll(m,26,axis=1); o=np.where(Y<line-4,m,np.where(Y>line+5,s,0)); return wear(o)
def settle():
    m,xs,f=text('GARA.TTF',480,.09,620); t=np.clip((Y-420)/215,0,1)**1.3; keep=rng.random((H,W))*.6+noise(260,110,41,2)*.4; body=wear(m,.8)*np.clip((keep-t*.86)*7,0,1)
    r=np.random.default_rng(3); ys,xz=np.where((m>.5)&(t>.05)); k=r.random(len(ys))<.30*t[ys,xz]; ys,xz=ys[k],xz[k]; d=r.exponential(62,len(ys))*t[ys,xz]; ny=(ys+d).astype(int); nx=(xz+r.normal(0,1,len(ys))*d*.10).astype(int); ok=(ny<H)&(nx>=0)&(nx<W)
    fall=np.zeros_like(m); np.maximum.at(fall,(ny[ok],nx[ok]),(.35+.6*r.random(ok.sum()))*np.exp(-d[ok]/170)); return np.maximum(body,np.clip(blur(fall,.6)*1.5,0,1))
def masts():
    im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); b=640; h=250; t=15; x=330
    def L(a,c,w=t): d.line([a,c],fill=255,width=w)
    L((x,b),(x,b-h)); L((x,b-h+t//2),(x+150,b-h+t//2)); L((x,b-h*.5),(x+112,b-h*.5)); x+=250
    L((x,b),(x+118,b-h-6)); L((x+118,b-h-6),(x+236,b)); x+=330                      # A without its bar
    L((x,b),(x,b-h-215)); L((x-7,b-t//2+1),(x+128,b-t//2+1)); d.ellipse([x-13,b-h-241,x+13,b-h-215],fill=255); x+=215
    L((x,b),(x,b-h-118)); L((x-7,b-t//2+1),(x+128,b-t//2+1)); x+=215
    d.ellipse([x,b-h,x+h,b],outline=255,width=t); d.ellipse([x+h/2-15,b-h/2-15,x+h/2+15,b-h/2+15],fill=255); x+=h+72
    for p,q in [((0,b-h),(78,b)),((78,b),(156,b-h+44)),((156,b-h+44),(234,b)),((234,b),(312,b-h))]: L((x+p[0],p[1]),(x+q[0],q[1]))
    return wear(np.asarray(im.filter(ImageFilter.GaussianBlur(1.1)),np.float32)/255,.8)
def roots():
    m,xs,f=text('BASKVILL.TTF',430,.12,560); im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); r=np.random.default_rng(12); foot=np.where(m[553]>.5)[0]
    def grow(x,y,a,w,l):
        while l>0 and w>.7 and y<H-20:
            a+=r.normal(0,.17); a*=.95; nx=x+np.sin(a)*9; ny=y+np.cos(a)*9; d.line([(x,y),(nx,ny)],fill=int(255*min(1,.35+w/6)),width=max(1,int(round(w)))); x,y=nx,ny; w*=.978; l-=9
            if r.random()<.05: grow(x,y,a+r.choice([-1,1])*r.uniform(.4,.9),w*.62,l*.6)
    for x in r.choice(foot,46): grow(float(x),556,r.normal(0,.35),r.uniform(2,6.5),r.uniform(70,300)*(1 if r.random()<.8 else 1.3))
    return np.maximum(wear(m),np.asarray(im,np.float32)/255*np.clip(1.1-(Y-560)/420,0,1)*(.72+.3*noise(300,120,8,2)))
def wet():
    m,xs,f=text('PER_____.TTF',500,.11,560); b=560; refl=np.zeros_like(m); r=np.random.default_rng(5); n=noise(3,60,51,3)
    for y in range(b+10,min(H,b+330)):
        k=(y-b)/330; src=int(b-(y-b)*1.08); sh=int((n[y,W//2]-.5)*150*k+np.sin(y*.33)*9*k)
        if src>0: refl[y]=np.roll(m[src],sh)*(1-k)**1.5*.62*(1 if np.sin(y*.20*(1.25-.6*k))>-.55+.7*k else .15)
    line=np.exp(-((Y-b-3)/1.5)**2)*np.clip(1-np.abs(X-W/2)/1080,0,1)**.7*.6
    return np.maximum(np.maximum(wear(m*(Y<b+1)),wear(refl,.8)*.95),line*(noise(200,3,61,3)>.42))
if __name__=='__main__':
    A=[furrows,splice,settle,masts,roots,wet]
    for i,g in enumerate(A,1): save(f'{i}-{g.__name__}',g())
    S=Image.new('RGB',(2*1200,3*500)); ft=ImageFont.truetype(F+'consola.ttf',26)
    for i,g in enumerate(A): S.paste(Image.open(f'{i+1}-{g.__name__}.png').resize((1200,500),Image.LANCZOS),((i%2)*1200,(i//2)*500)); ImageDraw.Draw(S).text(((i%2)*1200+24,(i//2)*500+20),str(i+1),font=ft,fill=(150,150,145))
    S.save('sheet.png'); print('done')
