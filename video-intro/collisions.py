import bpy, sys
bpy.ops.wm.open_mainfile(filepath=sys.argv[-1]); s=bpy.context.scene
R=dict(p=.27,r=.32,b=.31,n=.32,q=.345,k=.355); H=dict(p=.89,r=.98,b=1.28,n=1.15,q=1.47,k=1.72)
O=[o for o in s.objects if len(o.name)==5 and o.name[2]=='_']; assert len(O)==32
bad={}; near={}
for f in range(1,s.frame_end+1):
    s.frame_set(f); L=[(o.name,o.matrix_world.translation.copy()) for o in O]; c=s.camera.matrix_world.translation
    for i,(a,p) in enumerate(L):
        d=((p.x-c.x)**2+(p.y-c.y)**2)**.5
        if d<R[a[1]]+.5 and p.z-.3<c.z<p.z+H[a[1]]+.3: near.setdefault(a,[]).append(f)
        if f>1240 and a=='bk_e8': continue
        for b,q in L[i+1:]:
            if f>1240 and b=='bk_e8': continue
            e=R[a[1]]+R[b[1]]-((p.x-q.x)**2+(p.y-q.y)**2)**.5
            if e>.03 and p.z<q.z+H[b[1]] and q.z<p.z+H[a[1]]: bad.setdefault((a,b),[]).append((f,round(e,2)))
for k,v in bad.items(): print('TOUCHE',k,v[0][0],v[-1][0],'max',max(x[1] for x in v))
print('caméra trop près',{k:(v[0],v[-1]) for k,v in near.items()})
