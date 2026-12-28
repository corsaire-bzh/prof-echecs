# Pièces Staunton modélisées par le code. 1 unité = 1 case.
import bpy, bmesh, math, numpy as np
import openvdb

def cat(pts, n=8, closed=False):
    P=[np.array(p,float) for p in pts]; N=len(P); out=[]
    for i in range(N if closed else N-1):
        g=(lambda k:P[k%N]) if closed else (lambda k:P[min(max(k,0),N-1)])
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(n):
            t=k/n; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return out
def bead(r,z,h,o=None,n=10):          # bourrelet de hauteur h, saillie o
    o=h/2 if o is None else o
    return [(r+o*math.cos(a),z+h/2+h/2*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,n)]
def ball(r,zc,z0=None,n=20,top=True):
    a0=math.asin(max(-1,min(1,(z0-zc)/r))) if z0 is not None else -math.pi/2
    return [(max(r*math.cos(a),0),zc+r*math.sin(a)) for a in np.linspace(a0,math.pi/2,n)]
def foot(R):
    return [(0,0),(R*.96,0)]+bead(R*.93,.0,.11,R*.07)+[(R*.90,.115),(R*.90,.13)]+bead(R*.80,.13,.085,R*.08)

def mesh_from(name,verts,faces):
    m=bpy.data.meshes.new(name); m.from_pydata(verts,[],faces); m.update(); return m
def lathe(name,prof,seg=96):
    pr=[prof[0]]
    for p in prof[1:]:
        if math.dist(p,pr[-1])>1e-4: pr.append(p)
    bm=bmesh.new(); rings=[]
    for r,z in pr:
        rings.append([bm.verts.new((0,0,z))] if r<1e-4 else [bm.verts.new((r*math.cos(2*math.pi*k/seg),r*math.sin(2*math.pi*k/seg),z)) for k in range(seg)])
    for a,b in zip(rings,rings[1:]):
        for k in range(seg):
            q=[a[k%len(a)],a[(k+1)%len(a)],b[(k+1)%len(b)],b[k%len(b)]]
            q=list(dict.fromkeys(q))
            if len(q)>2: bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); return m
def obj(name,m):
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
def box(name,sx,sy,sz,loc=(0,0,0),rot=(0,0,0)):
    from mathutils import Matrix, Euler
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
    bm.transform(Matrix.Translation(loc)@Euler(rot).to_matrix().to_4x4()@Matrix.Diagonal((sx,sy,sz,1)))
    m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); return obj(name,m)
def apply_mods(o):
    dg=bpy.context.evaluated_depsgraph_get(); dg.update()
    m=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=m; return o
def cut(o,cutters):
    for c in cutters:
        md=o.modifiers.new('b','BOOLEAN'); md.operation='DIFFERENCE'; md.solver='EXACT'; md.object=c
    apply_mods(o)
    for c in cutters: bpy.data.objects.remove(c)
def bevel(o,w=.008,seg=3,angle=40):
    md=o.modifiers.new('v','BEVEL'); md.width=w; md.segments=seg; md.limit_method='ANGLE'; md.angle_limit=math.radians(angle); apply_mods(o)
def join(o,others):
    bm=bmesh.new(); bm.from_mesh(o.data)
    for x in others: bm.from_mesh(x.data); bpy.data.objects.remove(x)
    m=bpy.data.meshes.new(o.name); bm.to_mesh(m); bm.free(); o.data=m
def smooth(o,angle=38):
    m=o.data; m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    m.set_sharp_from_angle(angle=math.radians(angle)); m.update()

def pawn():
    R=.27
    p=foot(R)+cat([(R*.74,.225),(R*.50,.32),(.092,.45),(.080,.56)])+bead(.10,.565,.05,.045)+[(.085,.62)]+ball(.145,.745,.625)
    return obj('P',lathe('P',p))
def rook():
    R=.32
    p=foot(R)+cat([(R*.78,.225),(R*.60,.33),(.172,.52),(.168,.66)])+bead(.18,.665,.05,.035)+[(.19,.72)]+cat([(.19,.72),(.215,.76),(.235,.79)],5)+[(.24,.80),(.24,.98),(.165,.98),(.165,.86),(0,.86)]
    o=obj('R',lathe('R',p)); cs=[box('c',.6,.062,.2,(0,0,.99),(0,0,a)) for a in (0,math.pi/3,2*math.pi/3)]
    cut(o,cs); bevel(o,.007,3); return o
def bishop():
    R=.31
    p=foot(R)+cat([(R*.75,.225),(R*.50,.34),(.100,.52),(.082,.72)])+bead(.12,.725,.035,.055)+bead(.09,.77,.045,.04)
    p+=cat([(.075,.82),(.135,.89),(.152,.97),(.125,1.07),(.065,1.17),(.028,1.21)],8)+ball(.042,1.243,1.215,12)
    o=obj('B',lathe('B',p)); cut(o,[box('c',.30,.5,.030,(.13,0,1.10),(0,math.radians(-52),0))]); bevel(o,.005,2,50); return o
def queen():
    R=.345
    p=foot(R)+cat([(R*.76,.225),(R*.52,.36),(.120,.58),(.098,.90)])+bead(.14,.905,.04,.06)+bead(.105,.955,.045,.045)+[(.10,1.005)]
    p+=cat([(.095,1.005),(.110,1.10),(.150,1.22),(.205,1.33)],8)+[(.196,1.345),(.150,1.300),(.10,1.325),(.045,1.375)]+ball(.055,1.415,1.375,14)
    o=obj('Q',lathe('Q',p)); cs=[]
    for k in range(10):
        a=2*math.pi*k/10; bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=.040)
        m=bpy.data.meshes.new('c'); bm.to_mesh(m); bm.free(); c=obj('c',m); c.location=(.215*math.cos(a),.215*math.sin(a),1.357); cs.append(c)
    bpy.context.view_layer.update(); cut(o,cs); bevel(o,.005,2,50); return o
def king():
    R=.355
    p=foot(R)+cat([(R*.77,.225),(R*.54,.38),(.130,.62),(.108,.98)])+bead(.15,.985,.045,.065)+bead(.115,1.04,.05,.05)+[(.108,1.095)]
    p+=cat([(.105,1.095),(.120,1.20),(.155,1.32),(.190,1.42)],8)+cat([(.190,1.42),(.180,1.445),(.12,1.48),(.05,1.51)],5)+bead(.035,1.505,.03,.02)+[(.02,1.54),(0,1.54)]
    o=obj('K',lathe('K',p))
    # croix pattée
    w,n=.036,.017; H=.20; z=1.525; c=z+H*.56; a=.085; b=.088
    pts=[(-w,z),(w,z),(n,c-n),(a,c-w),(a,c+w),(n,c+n),(w,c+b),(-w,c+b),(-n,c+n),(-a,c+w),(-a,c-w),(-n,c-n)]
    t=.026; v=[(x,s*t,zz) for s in(-1,1) for x,zz in pts]; N=len(pts)
    f=[list(range(N))[::-1],[N+i for i in range(N)]]+[[i,(i+1)%N,N+(i+1)%N,N+i] for i in range(N)]
    # la croix est vue de face par les joueurs
    x=obj('x',mesh_from('x',v,f)); bm=bmesh.new(); bm.from_mesh(x.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(x.data); bm.free()
    bevel(x,.007,3); join(o,[x]); return o

def sd_poly(P,X,Z):
    d=np.full(X.shape,1e9); ins=np.zeros(X.shape,bool); idx=np.zeros(X.shape); N=len(P)
    for i in range(N):
        a,b=P[i],P[(i+1)%N]; e=b-a; wx,wz=X-a[0],Z-a[1]
        t=np.clip((wx*e[0]+wz*e[1])/(e@e),0,1); q=(wx-e[0]*t)**2+(wz-e[1]*t)**2
        m=q<d; d=np.where(m,q,d); idx=np.where(m,i+t,idx)
        c=((a[1]<=Z)!=(b[1]<=Z)); 
        with np.errstate(divide='ignore',invalid='ignore'): ins^=c&(X<a[0]+(Z-a[1])*(e[0]/e[1] if e[1] else 0))
    d=np.sqrt(d); return np.where(ins,-d,d),idx
def blur(F,s):
    r=int(3*s)+1; k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum()
    for ax in range(3): F=np.apply_along_axis(lambda v:np.convolve(np.pad(v,r,mode='edge'),k,'valid'),ax,F)
    return F
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def seg3(X,Y,Z,a,b):
    a,b=np.array(a,float),np.array(b,float); e=b-a; t=np.clip(((X-a[0])*e[0]+(Y-a[1])*e[1]+(Z-a[2])*e[2])/(e@e),0,1)
    return np.sqrt((X-a[0]-e[0]*t)**2+(Y-a[1]-e[1]*t)**2+(Z-a[2]-e[2]*t)**2)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)

def knight(vox=.006):
    R=.32
    base=lathe('N',foot(R)+cat([(R*.80,.225),(R*.84,.25),(R*.78,.285)],6)+[(0,.285)])
    front=[(.235,.24),(.262,.34),(.235,.44),(.165,.52),(.105,.585),(.085,.635),(.13,.650),(.20,.625),(.27,.590),(.325,.588),(.362,.625),(.372,.675),(.345,.725),(.285,.795),(.225,.875),(.175,.950),(.135,1.000)]
    top=[(.10,1.045),(.03,1.050),(-.05,1.040)]
    back=[(-.15,.995),(-.235,.905),(-.29,.79),(-.318,.66),(-.322,.53),(-.305,.40),(-.285,.24)]
    P=cat(front+top+back,6,closed=True); nb=(len(front)+len(top)-2)*6
    x=np.arange(-.42,.47,vox); y=np.arange(-.34,.34,vox); z=np.arange(.20,1.22,vox)
    X2,Z2=np.meshgrid(x,z,indexing='ij'); s,idx=sd_poly(P,X2,Z2)
    T=np.interp(Z2,[.22,.35,.50,.66,.80,1.05],[.265,.235,.175,.150,.135,.095])
    T=T*(1-.36*ss(.13,.36,X2)*ss(.50,.60,Z2))
    T=T+.020*np.exp(-(((X2-.115)/.085)**2+((Z2-.735)/.085)**2))        # joue
    T=T-.018*np.exp(-(((X2-.215)/.045)**2+((Z2-.735)/.09)**2))         # creux sous l'oeil
    T=T+.012*np.exp(-(((X2-.325)/.045)**2+((Z2-.655)/.045)**2))        # naseaux
    d=np.clip(-s,0,None); Rr=.15; h=T*np.sqrt(np.clip(1-(1-np.clip(d/Rr,0,1))**2,0,1))
    # crinière : mèches obliques le long de l'encolure
    u=(idx-nb)/6; on=ss(-.5,.6,u)*(1-ss(5.6,6.6,u))
    dep=np.clip(d,0,.2); wm=.150; band=on*(1-ss(wm*.80,wm,dep))
    h=h+band*(.024+.018*np.cos(2*math.pi*(u*1.9+dep*9)))*ss(0,.02,d)
    s2=s+on*.008*np.cos(2*math.pi*(u*1.9))*(np.abs(s)<.06)
    X,Y,Z=np.meshgrid(x,y,z,indexing='ij'); h3=h[:,None,:]; s3=s2[:,None,:]
    F=np.where(s3<0,np.maximum(np.abs(Y)-h3,s3*.9),np.sqrt(np.maximum(s3,0)**2+np.maximum(np.abs(Y)-h3,0)**2))
    AY=np.abs(Y)
    def yy(px,pz): return float(h[int(np.argmin(abs(x-px))),int(np.argmin(abs(z-pz)))])   # surface en ce point
    # oreilles
    ax=seg3(X,AY,Z,(.050,.052,1.01),(.090,.066,1.155)); tt=np.clip((Z-1.01)/.145,0,1); ear=ax-(.046*(1-tt)**.8+.007)
    ear=np.maximum(ear,-(seg3(X,AY,Z,(.108,.078,1.03),(.125,.080,1.12))-.020)); F=smin(F,ear,.025)
    # joue : disque de la mâchoire, bien marqué
    jx,jz=.085,.745; jr=np.sqrt((X-jx)**2+(Z-jz)**2); F=smin(F,np.sqrt(np.maximum(jr-.055,0)**2+((AY-yy(jx,jz)+.022)*1.0)**2)-.036,.020)
    F=blur(F,1.3)
    # oeil, arcade, naseau, bouche
    ex,ez=.150,.858; ey=yy(ex,ez)
    r=np.sqrt((X-ex)**2+(AY-ey)**2+(Z-ez)**2); F=np.maximum(F,-(r-.034))
    F=smin(F,seg3(X,AY,Z,(ex-.045,yy(ex-.045,ez+.022)-.004,ez+.022),(ex+.030,yy(ex+.030,ez+.028)-.002,ez+.028))-.013,.012)
    F=np.minimum(F,np.sqrt((X-ex)**2+(AY-ey+.016)**2+(Z-ez)**2)-.027)
    F=np.maximum(F,-(seg3(X,AY,Z,(.318,yy(.318,.672)+.004,.672),(.332,yy(.332,.690)+.004,.690))-.013))
    for p,q2 in (((.360,.622),(.315,.622)),((.315,.622),(.262,.640))): F=np.maximum(F,-(seg3(X,AY,Z,(p[0],yy(*p)+.002,p[1]),(q2[0],yy(*q2)+.002,q2[1]))-.0085))
    F=blur(F,.8)
    g=openvdb.FloatGrid(1.0); g.copyFromArray(F.astype(np.float32)); 
    v,t,q=g.convertToPolygons(0.0,0.0) if True else None
    v=v*vox+np.array([x[0],y[0],z[0]])
    faces=[list(map(int,f)) for f in t]+[list(map(int,f)) for f in q]
    o=obj('H',mesh_from('H',v.tolist(),faces)); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    b=obj('N',base); join(b,[o]); return b

def build_all():
    out={}
    for k,f in dict(p=pawn,r=rook,b=bishop,q=queen,k=king,n=knight).items():
        o=f(); o.data.materials.clear(); smooth(o,60 if k=='n' else 38)
        if k!='n': md=o.modifiers.new('w','WEIGHTED_NORMAL'); md.keep_sharp=True; md.weight=100; apply_mods(o)
        out[k]=o.data; bpy.data.objects.remove(o)
    return out
