# The demo film's sound, after mix50.mjs: the very beginning brought up out of nothing, and the five playing on under the last two cards.
#   py -3 tools/trailer/tail56.py <mix.wav> <consort/sound.raw> <first card's start, s> <film's length, s>
import sys,wave,numpy as np
f,raw,a,b=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]); w=wave.open(f); p=w.getparams(); x=np.frombuffer(w.readframes(p.nframes),np.int16).reshape(-1,2).astype(np.float32)/32768; w.close()
k=48000; n=int(3*k); s=int(1.0*k); x[:s]=0; x[s:s+n]*=np.linspace(0,1,n)[:,None]**1.5
c=np.fromfile(raw,np.float32).reshape(-1,2); i=int(a*k); m=min(int(b*k)-i,len(c),len(x)-i); c=c[len(c)-m:]*.62; e=np.ones(m); q=int(1.2*k); z=int(3.2*k); e[:q]=np.linspace(0,1,q); e[-z:]*=np.linspace(1,0,z)**1.4; x[i:i+m]+=c*e[:,None]
w=wave.open(f,'wb'); w.setparams(p); w.writeframes((np.clip(x,-.98,.98)*32767).astype(np.int16).tobytes()); w.close(); print('tail',m/k,'s, peak',abs(x).max())
