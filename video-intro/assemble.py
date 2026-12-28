# assemble.py images son.wav sortie.mp4 : H.264 + AAC avec le FFmpeg intégré à Blender
import bpy, sys, os
from temps import *
im,wav,out=sys.argv[-3:]; bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
s.render.fps=FPS; s.frame_start=1; END=len([x for x in os.listdir(im) if x.endswith('.png')]); s.frame_end=END; s.display_settings.display_device='sRGB'; s.view_settings.view_transform='Standard'; s.view_settings.look='None'; s.sequencer_colorspace_settings.name='sRGB'
F=sorted(x for x in os.listdir(im) if x.endswith('.png')); assert END in (NC,globals().get('END'))
i=bpy.data.images.load(im+'/'+F[0]); s.render.resolution_x,s.render.resolution_y=i.size; s.render.resolution_percentage=100
se=s.sequence_editor_create(); st=se.strips.new_image('i',im+'/'+F[0],1,1)
for x in F[1:]: st.elements.append(x)
st.frame_final_duration=END
se.strips.new_sound('s',wav,2,1)
r=s.render; r.use_sequencer=True; r.image_settings.media_type='VIDEO'; r.image_settings.file_format='FFMPEG'; f=r.ffmpeg
f.format='MPEG4'; f.codec='H264'; f.constant_rate_factor='LOW' if i.size[1]>i.size[0] else 'HIGH'; f.ffmpeg_preset='BEST'; f.gopsize=30; f.audio_codec='AAC'; f.audio_bitrate=96 if i.size[1]>i.size[0] else 192; f.audio_mixrate=48000; f.audio_channels='STEREO'
r.filepath=out; bpy.ops.render.render(animation=True); print('VIDEO',out,os.path.getsize(out)/1e6,'Mo')
