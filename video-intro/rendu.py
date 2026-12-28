# rendu.py scene.blend dossier pourcent echantillons images...   (images : "a-b" ou liste ; saute celles déjà faites)
import bpy, sys, os, time
from common import engine
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.open_mainfile(filepath=a[0]); s=bpy.context.scene; os.makedirs(a[1],exist_ok=True)
v=len(a)>5 and a[5]=='v'; s.render.image_settings.compression=5; engine(s,int(a[3]),True,*((720,1280) if v else (1920,1080)),pct=int(a[2]))
F=[f for x in a[4].split(',') for f in (range(int(x.split('-')[0]),int(x.split('-')[1])+1) if '-' in x else [int(x)])]
for f in F:
    p=f'{a[1]}/{f:04d}.png'
    if os.path.exists(p): continue
    t=time.time(); s.frame_set(f); s.render.filepath=a[1]+'/tmp%d.png'%os.getpid(); bpy.ops.render.render(write_still=True); os.replace(a[1]+'/tmp%d.png'%os.getpid(),p); print('IMG',f,round(time.time()-t,2),flush=True)
