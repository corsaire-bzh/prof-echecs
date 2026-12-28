# Bande son : début du jazz manouche + sa vraie fin (raccord sur la mesure), et bruits de bois des pièces.
import aud, numpy as np, sys, json, wave
from temps import *
SR=44100; mp3,out,mode=sys.argv[-3:]
d=aud.Sound.file(mp3).data().astype(np.float64); OFF=.012
at=lambda b:int((b*BEAT+OFF)*SR)
X=int(.05*SR); cutA,cutB=at(18*4)-int(.03*SR),at(82*4)-int(.03*SR)
a=d[:cutA+X//2]; b=d[cutB-X//2:]; w=np.sin(np.linspace(0,np.pi/2,X))[:,None]
a=a.copy(); mus=np.vstack([a[:-X],a[-X:]*w[::-1]+b[:X]*w,b[X:]])
N=int(END/FPS*SR); S=np.zeros((N,2)); i0=int(LEAD*SR)-int(OFF*SR); m=mus[:N-i0]; S[i0:i0+len(m)]=m*.92
rng=np.random.default_rng(3)
def clic(g,p,grave=1):          # petit choc de bois feutré
    t=np.arange(int(.22*SR))/SR; y=sum(A*np.sin(2*np.pi*f*grave*t+rng.uniform(0,6))*np.exp(-t/dk) for f,A,dk in((210,.9,.030),(480,.7,.022),(930,.45,.014),(1720,.25,.008)))
    n=rng.normal(size=len(t)); n=np.convolve(n,np.ones(6)/6,'same')*np.exp(-t/.004)*.9; y=(y+n)*np.minimum(1,t/.0006); return (y*g)[:,None]*np.array([[np.cos(p),np.sin(p)]])*1.41
W=dict(p=1.15,n=1.0,b=1.0,r=.92,q=.88,k=.82)
for beat,id,kind in json.load(open('sons.json')):
    i=int((LEAD+beat*BEAT)*SR); g=dict(pose=.20,sortie=.05,chute=.30)[kind]
    if id=='wr_h1' and kind=='pose' and beat>130: g=.26
    y=clic(g*rng.uniform(.88,1.1),np.pi/4+rng.uniform(-.12,.12),W[id[1]]*rng.uniform(.96,1.04)); e=min(N,i+len(y)); S[i:e]+=y[:e-i]
    if kind=='chute':
        for dt,k in((.22*5,.45),(.38*5,.2)):
            y=clic(g*k,np.pi/4,.9); j=i+int(dt*BEAT*SR); S[j:j+len(y)]+=y
pk=np.abs(S).max(); S*=min(1,.89/pk)
if mode=='court':          # mêmes coupes que l'image, fondu enchaîné de 30 ms juste avant chaque mesure
    P=[S[int((LEAD+a*BEAT)*SR)-1323:int((LEAD+b*BEAT)*SR)-1323] for a,b in SEG]; tail=[S[int((LEAD+b*BEAT)*SR)-1323:][:1323] for a,b in SEG]; r=np.linspace(0,1,1323)[:,None]
    for k in range(1,len(P)): P[k]=P[k].copy(); P[k][:1323]=P[k][:1323]*np.sqrt(r)+tail[k-1]*np.sqrt(1-r)
    P[0]=P[0][1323:].copy(); P[0][:2205]*=np.linspace(0,1,2205)[:,None]; S=np.vstack(P); N=round(NC/FPS*SR); S=np.vstack([S,np.zeros((max(0,N-len(S)),2))])[:N].copy()
f=int(.4*SR); S[-f:]*=np.linspace(1,0,f)[:,None]
with wave.open(out,'wb') as v: v.setnchannels(2); v.setsampwidth(2); v.setframerate(SR); v.writeframes((np.clip(S,-1,1)*32767).astype('<i2').tobytes())
print('durée',N/SR,'crête',pk,'rms par 4 s',[round(float(np.sqrt((S[k:k+4*SR]**2).mean())),3) for k in range(0,N,4*SR)])
print('raccord rms',[round(float(np.sqrt((mus[k:k+441]**2).mean())),3) for k in range(cutA-2205,cutA+2205,441)])
