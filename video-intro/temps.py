# Calage de la partie sur la musique (196 Ã  la noire, 4 temps par mesure).
import json, os
HERE=os.path.dirname(os.path.abspath(__file__)); FPS=30; BEAT=60/196; LEAD=.8
LAND=[8+2*i for i in range(16)]+[42,45,48,52,56,59,64,68,72,76,80,84,90,94,106,115,132]
DUR=[1.6]*16+[2,2,2.2,2,2.2,2.2,2,2,2.4,2.2,2.4,2.2,2.6,2.2,8,3,9]
END=round((LEAD+34*4*BEAT+3.5+1.8)*FPS)
def fr(b): return 1+(LEAD+b*BEAT)*FPS
GAME=json.load(open(os.path.join(HERE,'partie.json'),encoding='utf8'))
assert len(LAND)==len(DUR)==len(GAME['plies'])==33

# version courte : passages gardés, en temps de musique (raccords sur les mesures)
SEG=[(6,20),(96,108),(120,148.5)]
NC=round(sum(b-a for a,b in SEG)*BEAT*FPS)
def beat_court(n):
    x=n/FPS/BEAT
    for a,b in SEG:
        if x<b-a or (a,b)==SEG[-1]: return a+x
        x-=b-a
COURT=[round(fr(beat_court(n))) for n in range(NC)]
COURT[129]=COURT[130]   # première image du plan de la dame : évite une image floue sur la coupe
