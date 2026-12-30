# Three collages, 2400 wide: rows of pictures, each picture cut from the film's frames; the wordmark in its own band.
import sys
from PIL import Image,ImageDraw,ImageFont
D='./film/'; W=2400; G=14; PAPER=(11,12,13)
def cut(spec,w,h):
    # (shot, picture, across 0..1, down 0..1, how near)
    s,f,cx,cy,z=(list(spec)+[.5,.5,1][len(spec)-2:])[:5]; im=Image.open(f'{D}dm/full/{s}/{f:04d}.jpg').convert('RGB'); iw,ih=im.size; k=min(iw/w,ih/h)/z; cw,ch=w*k,h*k; x=(iw-cw)*cx; y=(ih-ch)*cy
    return im.crop((int(x),int(y),int(x+cw),int(y+ch))).resize((w,h),Image.LANCZOS)
def mark(w): m=Image.open(D+'logo/tape/fallow-logo-clear.png').crop((170,330,2230,690)); return m.resize((w,int(w*360/2060)),Image.LANCZOS)
def make(name,rows,line):
    H=G+sum(h+G for h,_ in rows); S=Image.new('RGB',(W,H),PAPER); y=G
    for h,cells in rows:
        if cells=='mark':
            m=mark(int(h*3.7)); S.paste(m,((W-m.width)//2,y+int(h*.40)-m.height//2),m); ImageDraw.Draw(S).text((W/2,y+h*.80),line,font=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf',int(h*.095)),fill=(176,176,168),anchor='mm'); y+=h+G; continue
        tot=sum(c[0] for c in cells); room=W-G*(len(cells)+1); x=G; left=room
        for i,(q,*spec) in enumerate(cells):
            w=left if i==len(cells)-1 else round(room*q/tot); left-=w; S.paste(cut(spec,w,h),(x,y)); x+=w+G
        y+=h+G
    S.save(f'{name}.png'); S.resize((W//2,H//2),Image.LANCZOS).save(f'{name}-s.jpg',quality=88); print(name,S.size)
A=[(860,[(1,'dive',330)]),(520,[(1,'nave',90),(1,'sky',190)]),(520,[(1.25,'sea',40),(.9,'goats2',86,.5,.4),(1.05,'wood',170)]),(420,'mark'),(520,[(1.1,'heath',90),(1,'spire',86)]),(560,[(1,'heart',115),(.95,'nine',70),(1.1,'hoodlift',20)])]
B=[(760,[(1.15,'consortstill',150),(.85,'keepers',60,.45,.6)]),(620,[(1,'chicks2',90,.5,.35,1.3),(1,'lookup',170,.45,.5,1.25),(1,'pair',100,.5,.5,1.05)]),(420,'mark'),(620,[(1,'drums',116),(1,'under',86)]),(640,[(1,'recfinch',60),(.8,'fawn',60),(1,'smoke',130,.5,.1,1.05)])]
C=[(700,[(1.2,'veins',150),(1,'plates',70)]),(560,[(1,'sampler',130),(1,'contact',78),(1,'loom',120)]),(420,'mark'),(560,[(1,'tree',150),(1,'cords',60),(1,'chain',60)]),(700,[(1,'fields',100),(1.15,'tape',150)])]
if __name__=='__main__':
    for n,r,l in [('1-places',A,'a wet, grey country where everything makes a sound'),('2-beings',B,'you are not the only one listening'),('3-hands',C,'take a recorder, and put your hands on things')]:
        if len(sys.argv)<2 or n[0] in sys.argv[1]: make(n,r,l)
