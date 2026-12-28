# extrait.py video dossier images... : relit la vraie vidéo finale et mesure le son
import bpy, sys, os, aud, numpy as np
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.view_settings.view_transform='Standard'; s.sequencer_colorspace_settings.name='sRGB'
c=bpy.data.movieclips.load(a[0]); print('INFO',tuple(c.size),c.frame_duration,'images',round(c.fps,3),'i/s'); s.render.fps=30
st=s.sequence_editor_create().strips.new_movie('m',a[0],1,1); s.render.resolution_x,s.render.resolution_y=c.size; s.render.resolution_percentage=100; s.render.use_sequencer=True; os.makedirs(a[1],exist_ok=True)
for f in map(int,a[2:]): s.frame_set(f); s.render.filepath=f'{a[1]}/{f:04d}.png'; bpy.ops.render.render(write_still=True)
d=aud.Sound.file(a[0]); x=d.data(); print('SON',len(x)/d.specs[0],'s crête',round(float(np.abs(x).max()),3),'rms',round(float(np.sqrt((x**2).mean())),3))
