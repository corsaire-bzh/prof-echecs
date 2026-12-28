# Construit la scène animée et l'enregistre. Contrôle ensuite chaque position contre les règles (partie.json).
import bpy, math, random, sys
from mathutils import Vector
from common import *; from temps import *; import pieces
out=sys.argv[-1]; import os; VERT=os.environ.get('FORMAT')=='v'
reset(); s=bpy.context.scene; s.render.fps=FPS; s.frame_start=1; s.frame_end=END; C=s.collection
M=pieces.build_all()
IV=mat('ivoire','#e9ddbf',.28,.5,noise=.14,scale=5,stretch=(1,1,.3),sss=.12); EB=mat('ebene','#1d231d',.22,.6,noise=.35,scale=5,stretch=(1,1,.3))
CL=mat('case claire','#e3dabd',.30,.35,noise=.13,scale=3.5,stretch=(1,6,1)); FO=mat('case foncee','#6d8063',.28,.35,noise=.25,scale=3.5,stretch=(1,6,1))
NO=mat('noyer','#2e1b10',.32,.4,noise=.45,scale=3,stretch=(1,5,1)); TA=mat('table','#1a120c',.58 if VERT else .34,0 if VERT else .2,noise=.5,scale=1.2,stretch=(.6,6,1)); OR=mat('or','#e8bd55',.25,metal=1)
def put(o,m): o.data.materials.append(m); return o
for f in range(8):
    for r in range(8):
        o=put(pieces.box(f'case_{"abcdefgh"[f]}{r+1}',.996,.996,.12,(0,0,-.06)),FO if (f+r)%2==0 else CL); pieces.bevel(o,.006,2); o.location=(f-3.5,r-3.5,0)
for k,(x,y,sx,sy) in enumerate([(0,-4.36,9.44,.64),(0,4.36,9.44,.64),(-4.36,0,.64,8.08),(4.36,0,.64,8.08)]):
    o=put(pieces.box('cadre',sx,sy,.34,(0,0,-.17+.012)),NO); pieces.bevel(o,.03,4); o.location=(x,y,0)
for x,y,sx,sy in [(0,-4.02,8.08,.035),(0,4.02,8.08,.035),(-4.02,0,.035,8.08),(4.02,0,.035,8.08)]: put(pieces.box('filet',sx,sy,.05,(x,y,-.008)),OR)
fo=bpy.data.fonts.load('C:/Windows/Fonts/georgia.ttf')
def txt(t,x,y,rz):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.font=fo; c.size=.26; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=.002; c.materials.append(OR); o=bpy.data.objects.new('t',c); o.location=(x,y,.013); o.rotation_euler[2]=rz; C.objects.link(o)
for i in range(8):
    txt('abcdefgh'[i],i-3.5,-4.36,0); txt('abcdefgh'[i],i-3.5,4.36,math.pi); txt(str(i+1),-4.36,i-3.5,0); txt(str(i+1),4.36,i-3.5,math.pi)
put(pieces.box('table',60,60,.2,(0,0,-.33-.1)),TA)
TZ=-.33
# lumières d'ambiance, floues au loin
rnd=random.Random(5)
for i in range(64):
    a=rnd.uniform(0,2*math.pi); d=rnd.uniform(17,27); bpy_m=pieces.bmesh.new(); pieces.bmesh.ops.create_icosphere(bpy_m,subdivisions=2,radius=rnd.uniform(.06,.17)); me=bpy.data.meshes.new('l'); bpy_m.to_mesh(me); bpy_m.free()
    m=bpy.data.materials.new('l'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=lin(rnd.choice(['#ffc070','#ffb050','#e8bd55','#ff9a50','#9cc583'])); e.inputs[1].default_value=rnd.uniform(5,14); q=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],q.inputs[0])
    o=bpy.data.objects.new('lueur',me); me.materials.append(m); o.location=(d*math.cos(a),d*math.sin(a),rnd.uniform(.6,6.5)); C.objects.link(o)
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.010,.012,.011,1)
key=area('cle',(-5,-4,8),(0,0,0),2.2,900,(1,.86,.66)); rim=area('contre',(5,8,5),(0,0,0),3,520,(.72,.86,1)); fill=area('appoint',(8,-7,5),(0,0,0),5,170,(1,.9,.8))
sp=bpy.data.lights.new('roi','SPOT'); sp.color=(1,.80,.5); sp.spot_size=math.radians(34); sp.spot_blend=.8; sp.shadow_soft_size=.3; so=bpy.data.objects.new('roi',sp); so.location=(.1,.2,7); so.rotation_euler=(Vector((.2,3.1,.3))-so.location).to_track_quat('-Z','Y').to_euler(); C.objects.link(so)
def kf(ob,path,vals,idx=-1):
    for f,v in vals: 
        setattr(ob,path,v); ob.keyframe_insert(path,frame=f)
kf(sp,'energy',[(fr(128),0),(fr(133),2200)]); kf(key.data,'energy',[(fr(128),900),(fr(134),330)]); kf(rim.data,'energy',[(fr(128),520),(fr(134),330)])

# pièces
def P(q): return Vector((ord(q[0])-97-3.5,int(q[1])-1-3.5,0))
O={}
for p in GAME['start']:
    o=bpy.data.objects.new(p['id'],None if 0 else M[p['type']].copy()); o.data.materials.append(IV if p['color']=='w' else EB); C.objects.link(o); O[p['id']]=o; o.location=P(p['sq'])
    side=1 if p['color']=='w' else -1; t=p['type']; o.rotation_euler[2]=(side*math.pi/2+(.22 if o.location.x<0 else -.22)*-side if t=='n' else side*math.pi/2+.5 if t=='b' else rnd.uniform(-3,3) if t in 'pr' and t=='p' else 0)
    o.keyframe_insert('location',frame=1); o.keyframe_insert('rotation_euler',frame=1)
def smo(t): return t*t*t*(t*(6*t-15)+10)
def move(o,b,t0,t1,lift,hold=0,ease=smo):
    a=o.location.copy(); f0,f1=fr(t0),fr(t1); n=max(2,int(math.ceil(f1-f0)))
    o.keyframe_insert('location',frame=f0)
    for k in range(1,n+1):
        t=k/n; u=ease(t); v=a.lerp(b,u); v.z=a.z+(b.z-a.z)*u+lift*(4*t*(1-t))**.75 if k<n else b.z; o.location=v; o.keyframe_insert('location',frame=f0+(f1-f0)*t)
    o.location=b
lost=dict(w=0,b=0); T=[]
for i,p in enumerate(GAME['plies']):
    L,D=LAND[i],DUR[i]
    for j,(id,a,b) in enumerate(p['moves']):
        o=O[id]; assert (o.location-P(a)).length<1e-5,(p['san'],id)
        if len(p['moves'])==2: t0,t1,li=((L-3.6,L-1.8,.25) if j==0 else (L-2.2,L,2.7))
        else: t0,t1=L-D,L; li=1.85 if id[1]=='n' else .5 if id[1]=='q' and D>5 else .10 if D>8 else .4 if 'captured' in p else .2
        move(o,P(b),t0,t1,li); T.append((t1,id,'pose'))
    if 'captured' in p:
        c=O[p['captured']]; k=p['captured'][0]; n=lost[k]; lost[k]+=1; dest=Vector((5.35,-3.3+.95*n,TZ)) if k=='b' else Vector((-5.35,3.3-.95*n,TZ))
        d0=L-D-.62 if p['type']=='n' else L-.45*D-1.08; a=c.location.copy(); f0,f1=fr(d0),fr(d0+4.2); N=int(f1-f0); c.keyframe_insert('location',frame=f0)
        for q in range(1,N+1):
            t=q/N; u=smo(max(0,(t-.10)/.90)); v=a.lerp(dest,u); up=min(1,t/.24); v.z=a.z*(1-u)+dest.z*u+2.3*(math.sin(up*math.pi/2) if t<.24 else math.cos((t-.24)/.76*math.pi/2)**.6 if t<1 else 0); c.location=v if q<N else dest; c.keyframe_insert('location',frame=f0+(f1-f0)*t)
        c.location=dest; T.append((d0+4.2,p['captured'],'sortie'))
# le roi maté se couche vers d6, pivot au bord du socle
K=O['bk_e8']; base=K.location.copy(); dr=Vector((-.5,-.866,0)); axis=Vector((0,0,1)).cross(dr); piv=base+dr*.33; K.rotation_mode='QUATERNION'
from mathutils import Quaternion
F0,F1=fr(136),fr(141)
def pose(a):
    q=Quaternion(axis,a); K.rotation_quaternion=q; K.location=piv+q@(base-piv)
for f in range(int(F0),int(F1)+1):
    t=(f-F0)/(F1-F0); t=max(0,t); g=math.radians(84.5)
    a=g*min(1,(t/.62)**2.6) if t<.62 else g-math.radians(7)*math.sin((t-.62)/.22*math.pi) if t<.84 else g-math.radians(1.6)*math.sin((t-.84)/.16*math.pi) if t<1 else g
    pose(a); K.keyframe_insert('location',frame=f); K.keyframe_insert('rotation_quaternion',frame=f)
pose(0); K.keyframe_insert('rotation_quaternion',frame=1); T.append((136+5*.62,'bk_e8','chute'))
json.dump(T,open(os.path.join(HERE,'sons.json'),'w'))

# caméra
cd=bpy.data.cameras.new('cam'); cam=bpy.data.objects.new('cam',cd); C.objects.link(cam); s.camera=cam; cd.dof.use_dof=True; cd.sensor_width=36
Q=lambda id:O[id]
V=Vector
SHOTS=[ # début, fin, loc0, vise0, loc1, vise1, focale, ouverture, suivi
 (-3,5.7,V((-5.0,-.9,.62)),V((-1.6,-3.4,.62)),V((-2.2,-.2,.95)),V((.6,-3.5,.80)),50,.9,None),
 (5.7,23,V((-4.4,-10.2,6.0)),V((-.1,.25,.25)),V((1.2,-10.5,5.6)),V((.1,.3,.25)),42,4,None),
 (23,40,V((7.2,-6.9,3.9)),V((.2,.1,.4)),V((3.7,-8.0,3.4)),V((-.2,.4,.45)),43,2.8,None),
 (40,59.6,V((-7.6,-4.8,3.6)),V((-.8,.7,.45)),V((-6.8,-2.0,3.1)),V((-1.0,1.3,.55)),42,2.2,None),
 (59.6,66,V((1.5,-7.6,2.2)),V((-.8,-3.2,.75)),V((.4,-7.7,2.0)),V((-1.1,-3.2,.75)),42,1.6,None),
 (66,78,V((-5.0,7.2,3.5)),V((-.3,2.0,.45)),V((-3.9,7.6,3.2)),V((-.4,2.1,.45)),43,2.0,None),
 (78,96.5,V((-3.6,-6.8,3.6)),V((-.3,1.3,.2)),V((-2.6,-5.2,3.2)),V((-.1,2.4,.3)),46,2.2,None),
 (96.5,109.5,V((-6.0,-3.4,2.0)),None,V((-5.5,-1.3,2.6)),None,42,1.2,'wq_d1'),
 (109.5,119.5,V((-6.3,7.0,3.2)),V((-1.4,3.0,.95)),V((-5.4,7.5,2.8)),V((-1.6,3.0,.85)),44,1.6,None),
 (119.5,133,V((-2.75,.9,1.25)),None,V((-2.9,-1.5,1.9)),None,42,1.4,'wr_h1'),
 (133,999,V((-2.9,-1.5,1.9)),V((-.05,3.3,.75)),V((-3.5,-3.0,3.3)),V((-.1,2.75,.75)),42,1.4,None)]
if VERT:   # cadrages pour téléphone, plans calés sur les mesures de la version courte
    SHOTS[1]=(4,23,V((-3.2,-11.2,13.2)),V((0,-.1,.1)),V((1.0,-11.8,12.6)),V((.1,.1,.1)),28,5,None); SHOTS[0]=(-3,4)+SHOTS[0][2:]
    SHOTS[6]=SHOTS[6][:1]+(96,)+SHOTS[6][2:]
    SHOTS[7]=(96,109.5,V((-6.6,-4.6,2.5)),None,V((-6.2,-2.0,3.0)),None,44,1.4,'wq_d1')
    SHOTS[9]=(119.5,133,V((-3.3,.7,1.7)),None,V((-3.3,-1.9,2.3)),None,40,1.6,'wr_h1')
    SHOTS[10]=(133,150,V((-3.3,-1.9,2.3)),V((0,3.3,.80)),V((-3.7,-3.6,4.0)),V((-.05,2.8,.6)),40,1.6,None)
dg=bpy.context.evaluated_depsgraph_get(); prev=None
for f in range(1,END+1):
    b=((f-1)/FPS-LEAD)/BEAT; i=max(k for k,x in enumerate(SHOTS) if b>=x[0] or k==0); a,z,l0,v0,l1,v1,le,ap,fo_=SHOTS[i]; z=min(z,((END-1)/FPS-LEAD)/BEAT)
    t=min(1,max(0,(b-a)/(z-a)))
    if i==len(SHOTS)-2: t=t*t*(3-2*t)
    if i==len(SHOTS)-1: t=t*t*(3-2*t)
    loc=l0.lerp(l1,t)
    if fo_:
        s.frame_set(f); q=O[fo_].matrix_world.translation
        if i==len(SHOTS)-2:
            m=smo(min(1,max(0,(b-126)/6.5))); tg=V((q.x,q.y,.62)).lerp(V((0,3.3,.80)) if VERT else V((-.05,3.3,.75)),m); foc=V((q.x,q.y,.6))
        else: tg=V((q.x*.6-.9*.4,q.y+.5,.62)); tg=V((q.x,q.y+.15,.80)) if VERT else V((-1.9,q.y*.9+.25,.88)); foc=V((q.x,q.y,.8))
    else: tg=v0.lerp(v1,t); foc=tg
    if i==len(SHOTS)-1: foc=V((-.2,3.0,.5))
    if i==0: foc=V((-.9,-3.5,.7))if 0 else tg
    cam.location=loc; cam.rotation_euler=(tg-loc).to_track_quat('-Z','Y').to_euler('XYZ',prev) if prev else (tg-loc).to_track_quat('-Z','Y').to_euler(); prev=cam.rotation_euler.copy()
    cd.lens=le; dv=(tg-loc).normalized(); cd.dof.focus_distance=max(.3,(foc-loc).dot(dv)); cd.dof.aperture_fstop=ap*.18   # 1 unité = 1 case : ouverture mise à l'échelle
    cam.keyframe_insert('location',frame=f); cam.keyframe_insert('rotation_euler',frame=f); cd.keyframe_insert('lens',frame=f); cd.dof.keyframe_insert('focus_distance',frame=f); cd.dof.keyframe_insert('aperture_fstop',frame=f)
# interpolation linéaire, sauf lumières
def curves(ad):
    for la in ad.action.layers:
        for st in la.strips:
            for cb in st.channelbags: yield from cb.fcurves
for x in list(bpy.data.objects)+list(bpy.data.cameras):
    if x.animation_data and x.animation_data.action:
        for fc in curves(x.animation_data):
            for k in fc.keyframe_points: k.interpolation='LINEAR'
# contrôle : après chaque coup, les objets sont exactement où les règles les veulent
def near(o,q): return (o.matrix_world.translation-P(q)).length<1e-3
for i,p in enumerate(GAME['plies']):
    nxt=min([LAND[i+1]-(3.6 if len(GAME['plies'][i+1]['moves'])==2 else DUR[i+1])]) if i<32 else 135
    s.frame_set(math.ceil(fr(LAND[i]))); 
    assert fr(nxt)>=fr(LAND[i])-1e-6,('chevauchement',p['san'])
    on={q:id for q,id in p['after'].items()}
    for q,id in on.items(): assert near(O[id],q),(p['san'],q,id,O[id].matrix_world.translation)
    s.frame_set(math.ceil(fr(LAND[i]+3)) if i<32 else math.ceil(fr(135)))
    for id,o in O.items():
        if id not in on.values() : assert abs(o.matrix_world.translation.x)>1 or o.matrix_world.translation.z>.3,(p['san'],id)
print('CONTROLE OK : 33 positions conformes ; fin image',END)
s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=.35
s.render.use_motion_blur=True; s.render.motion_blur_shutter=.35
s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGB'
bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
