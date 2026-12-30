# Ten more FALLOW wordmarks after the cut-tape one (wordmarks.py, 2): what happens to tape, done to letters, and kept quiet.
#   run in the folder the pictures should land in:  py -3 <here>/wordmarks-tape.py [numbers]
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from wordmarks import *
B=640
def roll(m,dx=0,dy=0): return np.roll(np.roll(m,int(dx),1),int(dy),0)
def warp(m,sx,sy=None):
    # each point of the picture taken from (sx, sy) of the letters, smoothly
    sy=Y if sy is None else sy; x0=np.clip(np.floor(sx),0,W-2).astype(int); y0=np.clip(np.floor(sy),0,H-2).astype(int); fx=np.clip(sx-x0,0,1); fy=np.clip(sy-y0,0,1)
    return (m[y0,x0]*(1-fx)+m[y0,x0+1]*fx)*(1-fy)+(m[y0+1,x0]*(1-fx)+m[y0+1,x0+1]*fx)*fy
def streak(seed,cx=9,cy=330): return noise(cx,cy,seed,2)
def cen(size=440,track=.12): return text('CENTAUR.TTF',size,track,B)
def bias():
    # every letter cut once with the blade at the block's angle and put back a hair out
    m,xs,f=cen(); o=np.zeros_like(m); r=np.random.default_rng(4); ends=xs[1:]+[W]; top=B-285
    for i,(a,b) in enumerate(zip(xs,ends)):
        a0=max(0,int(a-26)); b0=min(W,int(b-26)); c=np.zeros_like(m); c[:,a0:b0]=m[:,a0:b0]; w=f.getlength('FALLOW'[i]); cx=a+w*[.42,.5,.40,.40,.5,.5][i]; cy=B-[112,150,150,120,142,140][i]
        nx=[.55,.26,.62,.62,.62,.22][i]; d=(X-cx)*nx+(Y-cy)*(1-nx*nx)**.5; s=[7,-8,8,-7,9,-8][i]; o=np.maximum(o,np.where(d<-3,c,0)); o=np.maximum(o,np.where(d>3,roll(c,s*1.3,s*-.9),0))
    return wear(o)
def join():
    # one join in the whole word: a slanted cut between the two Ls, the second half a little low, the splicing tape still faintly there
    m,xs,f=cen(); c=(xs[2]+f.getlength('L')+xs[3])/2-8; d=(X-c)+(Y-(B-140))*.55; o=np.where(d<-2,m,0)+np.where(d>2,roll(m,8,17),0); o=wear(o)
    e=np.abs(d+(noise(5,9,71,2)-.5)*5); band=np.clip((118-e)/2,0,1)*np.clip((Y-(B-345))/14,0,1)*np.clip((B+62-Y)/14,0,1); rim=band*np.clip((e-112)/3,0,1)
    return np.maximum(o*(1-.20*band),band*(.050+.05*noise(60,24,72,3))+rim*.035+np.clip(1-np.abs(d)/1.6,0,1)*band*.14)
def dropout():
    # the signal lost for a moment here and there, along the tape
    m,xs,f=cen(); n=streak(81,5,95)*.62+streak(82,16,210)*.38; k=np.clip((n-.60)*16,0,1)*np.clip((noise(6,3,83,3)-.44)*7,0,1); lag=k*9
    return wear(warp(m,X-lag))*(1-.93*k)
def stretch():
    # the tape pulled: the word drawn out in one place and thin there
    m,xs,f=text('CENTAUR.TTF',400,.09,B); a,b=xs[4]-20,xs[4]+f.getlength('O')+14; g=1+.72*np.exp(-((np.arange(W)-(a+b)/2)/((b-a)*.46))**2); cum=np.cumsum(g); src=np.arange(W); R=xs[5]+f.getlength('W'); cum-=(np.interp(xs[0],src,cum)+np.interp(R,src,cum))/2-W/2; sx=np.interp(np.arange(W),cum,src); gx=np.interp(sx,src,g)
    o=warp(m,np.broadcast_to(sx,(H,W)).astype(np.float32),Y+((gx-1)*7*(Y-(B-135))/135)[...].astype(np.float32)); t=np.clip((gx-1)/.72,0,1); return wear(o)*(1-.38*t*np.clip((streak(91,3,260)-.36)*4,0,1))
def through():
    # print-through: the word heard faintly before and after itself, from the next turn of the reel
    m,xs,f=text('GOUDOS.TTF',420,.13,B); o=wear(m); g=np.zeros_like(m)
    for k,(dx,a) in enumerate([(-74,.17),(74,.07)]): g=np.maximum(g,blur(roll(m,dx,0),1.1)*a)
    return np.maximum(o,g*(1-blur(m,2))*(.55+.9*noise(180,240,101,3)))
def crease():
    # crumpled in the machine once and smoothed out: folds that shift it a little and have lost their coating
    m,xs,f=cen(); r=np.random.default_rng(9); sx=X.copy(); sy=Y.copy(); lost=np.zeros_like(m); q=xs[0]+30; sg=1
    while q<W-120:
        a=r.uniform(-.34,.34); d=(X-q)+(Y-(B-140))*a+(noise(4,10,int(q),2)-.5)*16; s=1/(1+np.exp(-d/2.)); sy+=s*sg*r.uniform(9,14); sx+=s*r.uniform(-7,7); lost=np.maximum(lost,np.exp(-(d/r.uniform(3.,7.))**2)*r.uniform(.8,1)); q+=r.uniform(90,190); sg=-sg
    sy-=(sy-Y).mean(); o=wear(warp(m,np.clip(sx,0,W-2),np.clip(sy,0,H-2))); return o*(1-lost*np.clip((noise(300,260,111,2)-.30)*5,0,1))
def shed():
    # coating worn off the way it ran past the head: fine lines lengthwise, heavier at one edge
    m,xs,f=text('GARABD.TTF',430,.12,B); t=np.clip((Y-(B-290))/290,0,1); n=streak(121,7,430)*.55+noise(60,420,122,2)*.45; k=np.clip((n-(.66-.20*t**2.2))*13,0,1); scr=np.zeros((H,W),np.float32); r=np.random.default_rng(6)
    for _ in range(16):
        y=int(r.uniform(B-290,B)); a=int(r.uniform(0,W*.7)); l=int(r.uniform(250,1300)); scr[y:y+int(r.integers(1,4)),a:a+l]=r.uniform(.5,1)
    return wear(m,.8)*(1-.86*k)*(1-.8*scr*np.clip((noise(90,4,123,3)-.35)*5,0,1))
def tracks():
    # two tracks with the bare strip between them, the lower one a moment late
    m,xs,f=cen(); y=B-176+(noise(3,2,131,2)-.5)*5; o=np.where(Y<y-6,m,0)+np.where(Y>y+6,roll(m,11,0),0); lo=Y>y
    return wear(o)*np.where(lo,.80+.28*(streak(132,8,300)-.5),1)
def torn():
    # torn across and laid back together: a ragged white edge that does not quite meet
    m,xs,f=cen(); e=(noise(9,2,141,5)[H//2]-.5)*92+(noise(130,2,142,3)[H//2]-.5)*17; line=(B-150)+(np.arange(W)-W/2)*.045+e; d=Y-line[None,:]; gap=7+5*noise(12,2,143,3)[H//2][None,:]
    o=np.where(d<-gap*.4,m,0)+np.where(d>gap*.6,roll(m,6,6),0); f1=np.clip(1-np.abs(d-gap*.6-7)/9,0,1)*(noise(420,300,144,2)>.45); return wear(o)*(1-.5*f1)
def slices():
    # cut into many short pieces and joined again: the oldest trick of tape music, a few pieces out by a little
    m,xs,f=text('PER_____.TTF',470,.12,B); o=np.zeros_like(m); r=np.random.default_rng(15); at=[(0,.60),(1,.50),(2,.62),(3,.62),(4,.30),(4,.62),(5,.29),(5,.70)]
    cut=[-99]+[xs[i]+k*f.getlength('FALLOW'[i]) for i,k in at]+[W+99]; dys=[0,-11,7,-6,9,-13,5,-9,8]
    for a,b,dy in zip(cut,cut[1:],dys):
        d=(Y-(B-140))*-.16; s=np.clip((X-a-d-1.5)/1.2,0,1)*np.clip((b+d-1.5-X)/1.2,0,1); o=np.maximum(o,roll(m,0,dy)*s*r.uniform(.88,1))
    return wear(o)
def chosen():
    # the owner's choice, 30 December 2026: the two tracks (8), with the F and the W cut on the slant (1); below every cut the same duller track
    m,xs,f=cen(); a=bias(); b=tracks(); low=.80+.28*(streak(132,8,300)-.5)
    for i,nx,k,dy in ((0,.55,.42,112),(5,.22,.5,140)):
        cx=xs[i]+f.getlength('FALLOW'[i])*k; d=(X-cx)*nx+(Y-(B-dy))*(1-nx*nx)**.5; x0=max(0,int(xs[i]-26)); x1=W if i==5 else int(xs[i+1]-26)
        b[:,x0:x1]=(a*np.where(d>0,low,1))[:,x0:x1]
    return b
T=[bias,join,dropout,stretch,through,crease,shed,tracks,torn,slices]
if __name__=='__main__':
    if sys.argv[1:]==['chosen']: save('fallow-logo',chosen()); sys.exit()
    pick=[int(a) for a in sys.argv[1:]] or range(1,11)
    for i in pick: save(f'tape-{i:02d}-{T[i-1].__name__}',T[i-1]())
    S=Image.new('RGB',(2*1200,5*440+0),(12,14,15)); ft=ImageFont.truetype(F+'consola.ttf',26); K=Image.new('RGB',(5*300,2*125))
    for i,g in enumerate(T):
        im=Image.open(f'tape-{i+1:02d}-{g.__name__}.png'); q=im.crop((0,90,W,970)).resize((1200,440),Image.LANCZOS); S.paste(q,((i%2)*1200,(i//2)*440)); ImageDraw.Draw(S).text(((i%2)*1200+24,(i//2)*440+20),str(i+1),font=ft,fill=(150,150,145)); K.paste(im.resize((300,125),Image.LANCZOS),((i%5)*300,(i//5)*125))
    S.save('tape-wordmarks.png'); K.save('tape-small.png'); print('done')
