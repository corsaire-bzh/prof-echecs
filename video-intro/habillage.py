# Titre, légende et fondus sur les images calculées -> dossier final. habillage.py source dest pas_de_processus
import sys, os; from multiprocessing import Pool; from PIL import Image, ImageDraw, ImageFont, ImageFilter
from temps import *
S,D=sys.argv[1:3]; G='C:/Windows/Fonts/'; INK=(243,240,230); GOLD=(232,189,85)
sm=lambda t:(lambda t:t*t*(3-2*t))(min(1,max(0,t)))
def line(dr,W,y,t,f,sp,c,a):
    w=sum(f.getlength(x)+sp for x in t)-sp; x=(W-w)/2
    for ch in t: dr.text((x,y),ch,font=f,fill=c+(a,),anchor='ls'); x+=f.getlength(ch)+sp
def do(f,n=None):
    im=Image.open(f'{S}/{f:04d}.png').convert('RGB'); W,H=im.size; u=W/1080 if H>W else W/1920; t=(f-1)/FPS; T0=LEAD+139*BEAT
    k=sm((t-T0)/1.2)
    if k>0: im=im.filter(ImageFilter.GaussianBlur(9*u*k)); im=Image.blend(im,Image.new('RGB',im.size,(20,25,21)),.58*k)
    ov=Image.new('RGBA',im.size,(0,0,0,0)); dr=ImageDraw.Draw(ov)
    a=sm((t-.5)/.5)*(1-sm((t-2.25)/.35))
    if a>0 and W>H:
        g=Image.linear_gradient('L').resize(im.size).point(lambda v:int(max(0,v-120)/135*225*a)); im=Image.composite(Image.new('RGB',im.size,(8,10,8)),im,g)
        x,y=int(90*u),int(H-120*u); dr.text((x,y),"La partie de l’Opéra",font=ImageFont.truetype(G+'georgia.ttf',int(46*u)),fill=INK+(int(255*a),),anchor='ls',stroke_width=0)
        dr.text((x,y+int(46*u)),"Paul Morphy, Paris, 1858",font=ImageFont.truetype(G+'georgiai.ttf',int(30*u)),fill=GOLD+(int(255*a),),anchor='ls')
        sh=ov.filter(ImageFilter.GaussianBlur(8*u)); al=sh.getchannel('A').point(lambda v:min(255,v*2)); bk=Image.new('RGBA',im.size,(0,0,0,255)); bk.putalpha(al); ov=Image.alpha_composite(bk,ov)
    a=sm((t-T0-.35)/.9); a2=sm((t-T0-1.1)/.8)
    if a>0:
        cy=H/2; line(dr,W,cy+20*u-(1-a)*-14*u,"Prof d’échecs",ImageFont.truetype(G+'georgia.ttf',int((118 if H>W else 150)*u)),2*u,INK,int(255*a))
        L=300*u*a2; dr.line([(W/2-L,cy+72*u),(W/2+L,cy+72*u)],fill=GOLD+(int(255*a2),),width=max(1,int(3*u)))
        line(dr,W,cy+140*u,"Apprends, joue, progresse",ImageFont.truetype(G+'georgiai.ttf',int(50*u)),1*u,GOLD,int(255*a2))
    im=Image.alpha_composite(im.convert('RGBA'),ov).convert('RGB')
    b=sm(t/.7)*sm((END/FPS-t)/.6) if n is None else sm(n/12)*sm((NC-1-n)/15)
    if b<1: im=Image.blend(Image.new('RGB',im.size),im,b)
    im.save(f'{D}/{f if n is None else n+1:04d}.png',compress_level=1); return f
if __name__=='__main__':
    os.makedirs(D,exist_ok=True); L=[int(x) for x in sys.argv[3:] if x!='court'] or list(range(1,END+1))
    if 'court' in sys.argv:
        with Pool(5) as p: print(len(p.starmap(do,[(f,n) for n,f in enumerate(COURT)],8)),'images'); sys.exit()
    with Pool(5) as p: print(len(p.map(do,L,8)),'images')
