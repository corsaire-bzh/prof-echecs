import bpy, math
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(name,col,rough=.35,coat=0,metal=0,noise=0,scale=6,stretch=(1,1,1),sss=0,bump=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    c=lin(col) if isinstance(col,str) else col
    b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.05
    if noise:
        tc=nt.nodes.new('ShaderNodeTexCoord'); oi=nt.nodes.new('ShaderNodeObjectInfo'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
        ad=nt.nodes.new('ShaderNodeVectorMath'); ad.operation='ADD'; sc=nt.nodes.new('ShaderNodeVectorMath'); sc.operation='SCALE'; sc.inputs['Scale'].default_value=37
        co=nt.nodes.new('ShaderNodeCombineXYZ')
        for i in range(3): nt.links.new(oi.outputs['Random'],co.inputs[i])
        nt.links.new(co.outputs[0],sc.inputs[0]); nt.links.new(tc.outputs['Object'],ad.inputs[0]); nt.links.new(sc.outputs[0],ad.inputs[1]); nt.links.new(ad.outputs[0],mp.inputs[0])
        no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=6; no.inputs['Distortion'].default_value=.6
        nt.links.new(mp.outputs[0],no.inputs['Vector'])
        r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.72
        r.color_ramp.elements[0].color=tuple(x*(1-noise) for x in c[:3])+(1,); r.color_ramp.elements[1].color=tuple(min(1,x*(1+noise*.5)) for x in c[:3])+(1,)
        nt.links.new(no.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
    return m
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def engine(s,samples=48,cycles=True,w=1920,h=1080,pct=100):
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=pct
    if cycles:
        import addon_utils; addon_utils.enable('cycles')
        s.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
        for d in p.devices: d.use=d.type=='OPTIX'
        c=s.cycles; c.device='GPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPTIX'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.sample_clamp_indirect=4; c.caustics_reflective=False; c.caustics_refractive=False
        s.render.use_persistent_data=True
    else:
        s.render.engine='BLENDER_EEVEE'; e=s.eevee; e.taa_render_samples=samples; e.use_raytracing=True
def area(name,loc,target,size,power,col=(1,1,1)):
    from mathutils import Vector
    l=bpy.data.lights.new(name,'AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new(name,l); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
