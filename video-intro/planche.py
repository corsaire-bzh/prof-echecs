# planche.py sortie colonnes largeur images...
import sys; from PIL import Image, ImageDraw
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=sys.argv[4:]; I=[Image.open(p).convert('RGB') for p in L]; h=round(w*I[0].height/I[0].width)
S=Image.new('RGB',(c*w,-(-len(I)//c)*h))
for k,i in enumerate(I):
    S.paste(i.resize((w,h)),(k%c*w,k//c*h)); ImageDraw.Draw(S).text((k%c*w+6,k//c*h+4),L[k].replace('\\','/').split('/')[-1][:-4],fill='yellow')
S.save(o)
