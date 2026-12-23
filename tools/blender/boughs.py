# Grows a spruce bough and three broadleaf sprays out of real twigs, needles and leaves, and renders each flat on: colour with a cut-out, and the slope of every needle as a normal map.
# run: C:/Users/<you>/blender-py/.venv/Scripts/python tools/blender/boughs.py <out folder>
import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.cycles.transparent_max_bounces = 32; sc.cycles.pixel_filter_type='BLACKMAN_HARRIS'
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA'):
            try: pr.compute_device_type = t; pr.get_devices(); break
            except Exception: pass
        for d in pr.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception as e: print('cpu', e)
    return sc

def emit(name, attr=None, normal=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], o.inputs[0])
    if normal:
        g = nt.nodes.new('ShaderNodeNewGeometry'); t = nt.nodes.new('ShaderNodeVectorTransform'); t.vector_type='NORMAL'; t.convert_from='WORLD'; t.convert_to='CAMERA'; nt.links.new(g.outputs['Normal'], t.inputs[0])
        k = nt.nodes.new('ShaderNodeVectorMath'); k.operation='MULTIPLY_ADD'; k.inputs[1].default_value=(.5,.5,-.5); k.inputs[2].default_value=(.5,.5,.5); nt.links.new(t.outputs[0], k.inputs[0]); nt.links.new(k.outputs[0], e.inputs[0])
    else:
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='Col'; nt.links.new(a.outputs[0], e.inputs[0])
    return m

class Mesh:
    def __init__(s): s.v=[]; s.f=[]; s.c=[]
    def tri(s, a,b,c,col): k=len(s.v); s.v+= [a,b,c]; s.f.append((k,k+1,k+2)); s.c.append(col)
    def quad(s,a,b,c,d,col): k=len(s.v); s.v+=[a,b,c,d]; s.f.append((k,k+1,k+2,k+3)); s.c.append(col)
    def tube(s, p, q, r0, r1, col, n=6):
        d=(q-p); 
        if d.length<1e-6: return
        d=d.normalized(); a=d.orthogonal().normalized(); b=d.cross(a)
        for i in range(n):
            t0=i/n*6.2832; t1=(i+1)/n*6.2832; e0=a*math.cos(t0)+b*math.sin(t0); e1=a*math.cos(t1)+b*math.sin(t1)
            j=random.uniform(.8,1.2); s.quad(p+e0*r0,p+e1*r0,q+e1*r1,q+e0*r1,(col[0]*j,col[1]*j,col[2]*j))
    def obj(s, name, mat):
        me=bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in s.v],[],s.f); at=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); buf=[]
        for f,c in zip(s.f,s.c): buf += [c[0],c[1],c[2],1.0]*len(f)
        at.data.foreach_set('color', buf); me.materials.append(mat); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o

def shoot(sc, o, w, h, res, name):
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=max(w,h); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); co.location=(0,h/2,5); sc.camera=co
    sc.render.resolution_x=int(res*w/max(w,h)); sc.render.resolution_y=int(res*h/max(w,h)); sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'
    for kind in ('diff','nor'):
        o.data.materials[0]=emit(kind, normal=kind=='nor'); sc.view_settings.view_transform = 'Standard' if kind=='diff' else 'Raw'; sc.render.filepath=os.path.join(OUT,f'{name}_{kind}.png'); bpy.ops.render.render(write_still=True)
    print('made', name, len(o.data.polygons))

R=random
def needle(M, p, d, up, L, w, col):
    # a needle has four sides; two faces of it meeting along a ridge are what is seen
    s=d.cross(up).normalized()*w; r=up*w*.9; tip=p+d*L; mid=p+d*L*.5
    M.quad(p-s, mid-s*.95, mid+r, p+r, col); M.quad(p+r, mid+r, mid+s*.95, p+s, (col[0]*.86,col[1]*.86,col[2]*.86)); M.tri(mid-s*.95, tip, mid+r, col); M.tri(mid+r, tip, mid+s*.95, (col[0]*.86,col[1]*.86,col[2]*.86))

def twig(M, p, d, L, r, dens, age):
    n=max(3,int(L/.02)); step=L/n; cur=p.copy(); dr=d.copy(); wob=Vector((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-.5,.2)))*.05; pts=[cur.copy()]
    for i in range(n):
        nx=cur+dr*step; t=i/n; M.tube(cur,nx,r*(1-.7*t),r*(1-.7*(t+1/n)),(.055,.036,.022))
        k=int(step*dens)
        for j in range(k):
            a=R.uniform(0,6.2832); u=R.random(); q=cur.lerp(nx,u); o=dr.orthogonal().normalized(); s=dr.cross(o); side=(o*math.cos(a)+s*math.sin(a))
            if side.z<-.35: side.z*=.4
            nd=(dr*R.uniform(.55,.95)+side*R.uniform(.7,1.05)+Vector((0,0,.12))).normalized(); tt=(t+u/n)
            dead = R.random() < (.05+.22*age*(1-tt)); g=R.uniform(.72,1.25)*(.72+.42*tt)
            col=(.105*g,.062*g,.026*g) if dead else (.026*g*(1+.5*tt),.052*g*(1+.35*tt),.027*g)
            needle(M,q,nd,side.cross(nd).cross(nd).normalized()*-1 if abs(side.dot(nd))<.99 else Vector((0,0,1)),R.uniform(.0125,.021)*(1-.25*tt),.00115,col)
        cur=nx; dr=(dr+wob*step*8+Vector((R.uniform(-1,1),R.uniform(-1,1),0))*.03).normalized(); pts.append(cur.copy())
    return pts

def bough(name, seed, sparse):
    R.seed(seed); sc=clean(); M=Mesh(); H=1.0; W=1.0; p=Vector((0,0,0)); d=Vector((R.uniform(-.03,.03),1,0)); main=twig(M,p,d,.96,.0085,900,.8)
    n=len(main)
    for i in range(2,n-1):
        t=i/n
        for sd in (-1,1):
            if R.random()<sparse*(1.3-t): continue
            L=(.50*(1-t)**.72+.05)*R.uniform(.72,1.08); an=math.radians(R.uniform(46,64)-14*t); dd=Vector((sd*math.sin(an),math.cos(an),R.uniform(-.16,.05))).normalized()
            if i%2==(0 if sd>0 else 1) and L>.12: continue
            q=twig(M,main[i],dd,L,.0042*(1-.5*t),1500,.6*(1-t))
            if L>.13:
                m=len(q)
                for k in range(2,m-1,2):
                    for s2 in (-1,1):
                        if R.random()<.22: continue
                        l2=L*.42*(1-k/m)**.8*R.uniform(.6,1.1)+.018; b=math.radians(R.uniform(38,58))*s2; e=Vector((dd.x*math.cos(b)-dd.y*math.sin(b),dd.x*math.sin(b)+dd.y*math.cos(b),R.uniform(-.2,.05))).normalized(); twig(M,q[k],e,l2,.002,1700,.3)
    # lichen: pale strands hanging from the older wood
    for i in range(46):
        q=R.choice(main[:n*2//3])+Vector((R.uniform(-.2,.2)*(1-0),R.uniform(-.05,.1),-.02)); c=q.copy(); dv=Vector((R.uniform(-1,1),R.uniform(-.6,.2),0)).normalized()
        for k in range(9):
            nx=c+dv*.006; M.tube(c,nx,.0006,.0005,(.17,.19,.145),3); c=nx; dv=(dv+Vector((R.uniform(-1,1),R.uniform(-1,1),0))*.5).normalized()
    shoot(sc,M.obj(name,emit('x')),W,H,2048,name)

def sprig(name, seed, gaps):
    # one small hanging sprig, a hand's length or two, drawn large: a stem, side twigs with air between them
    R.seed(seed); sc=clean(); M=Mesh(); global NL; 
    def tw(p,d,L,r):
        n=max(4,int(L/.03)); step=L/n; cur=p.copy(); dr=d.copy(); pts=[p.copy()]
        for i in range(n):
            nx=cur+dr*step; t=i/n; M.tube(cur,nx,r*(1-.6*t),r*(1-.6*(t+1/n)),(.06,.038,.022))
            for j in range(int(step*620)):
                a=R.uniform(0,6.2832); u=R.random(); q=cur.lerp(nx,u); o=dr.orthogonal().normalized(); s2=dr.cross(o); side=(o*math.cos(a)+s2*math.sin(a)); 
                if side.z<-.35: side.z*=.4
                nd=(dr*R.uniform(.7,1.1)+side*R.uniform(.6,.95)+Vector((0,0,.1))).normalized(); g=R.uniform(.7,1.3)*(.7+.45*t); dead=R.random()<.07
                col=(.115*g,.068*g,.028*g) if dead else (.030*g*(1+.6*t),.056*g*(1+.4*t),.030*g)
                needle(M,q,nd,Vector((0,0,1)) if abs(nd.z)<.9 else Vector((1,0,0)),R.uniform(.034,.05)*(1-.3*t),.0034,col)
            cur=nx; dr=(dr+Vector((R.uniform(-1,1),R.uniform(-1,1),0))*.05).normalized(); pts.append(cur.copy())
        return pts
    m=tw(Vector((0,0,0)),Vector((0,1,0)),.93,.010); n=len(m)
    for i in range(3,n-2,3):
        t=i/n
        for sd in (-1,1):
            if R.random()<gaps: continue
            L=(.44*(1-t)**.8+.07)*R.uniform(.6,1.1); an=math.radians(R.uniform(42,58)); d=Vector((sd*math.sin(an),math.cos(an),R.uniform(-.12,.05))).normalized(); q=tw(m[min(n-1,i+(1 if sd>0 else 0))],d,L,.005)
            if L>.26 and R.random()<.7: k=len(q)//2; b=math.radians(R.uniform(35,50))*R.choice((-1,1)); e=Vector((d.x*math.cos(b)-d.y*math.sin(b),d.x*math.sin(b)+d.y*math.cos(b),-.05)).normalized(); tw(q[k],e,L*.4,.003)
    shoot(sc,M.obj(name,emit('x')),1.0,1.0,2048,name)

def leafy(name, seed, kind):
    R.seed(seed); sc=clean(); M=Mesh(); col0=(.05,.037,.027)
    def leaf(p,d,L):
        up=Vector((R.uniform(-.5,.5),R.uniform(-.5,.5),1)).normalized(); s=d.cross(up).normalized(); up=s.cross(d); g=R.uniform(.6,1.25); y=R.random()
        col={'birch':(.20*g,.125*g+.02*y,.028*g),'alder':(.055*g+.05*y,.058*g,.022*g),'oak':(.135*g,.066*g,.027*g)}[kind]
        prof=[(0,.03),(.14,.27),(.34,.40),(.56,.34),(.78,.17),(1,0)] if kind!='oak' else [(0,.03),(.12,.16),(.2,.13),(.34,.30),(.42,.2),(.58,.36),(.66,.22),(.82,.26),(.93,.14),(1,0)]
        cur=R.uniform(-.25,.5); prev=None
        for u,w in prof:
            c=p+d*L*u+up*(cur*L*u*u*.5); l=c-s*w*L+up*w*L*R.uniform(.05,.35); r=c+s*w*L+up*w*L*R.uniform(.05,.35); jj=R.uniform(.82,1.15)
            if prev: M.quad(prev[0],l,c,prev[1],(col[0]*jj,col[1]*jj,col[2]*jj)); M.quad(prev[1],c,r,prev[2],(col[0]*jj*.88,col[1]*jj*.88,col[2]*jj*.88))
            prev=(l,c,r)
    def grow(p,d,L,r,dep):
        n=max(3,int(L/.045)); c=p.copy()
        for i in range(n):
            nx=c+d*(L/n); t=i/n; M.tube(c,nx,r*(1-.65*t),r*(1-.65*(t+1/n)),col0)
            if dep<3 and R.random()<.62-.1*dep: a=R.choice((-1,1))*R.uniform(.45,1.0); e=Vector((d.x*math.cos(a)-d.y*math.sin(a),d.x*math.sin(a)+d.y*math.cos(a),R.uniform(-.25,.25))).normalized(); grow(c.copy(),e,L*R.uniform(.35,.6)*(1-t*.4),r*.55,dep+1)
            if dep>=1 and R.random()<.55:
                a=R.uniform(-1.6,1.6); e=Vector((d.x*math.cos(a)-d.y*math.sin(a),d.x*math.sin(a)+d.y*math.cos(a)-.55,R.uniform(-.4,.4))).normalized(); st=c+e*.016; M.tube(c,st,.0009,.0007,col0,3); leaf(st,e,R.uniform(.035,.062))
            c=nx; d=(d+Vector((R.uniform(-1,1)*.16,.03-.05*dep,R.uniform(-1,1)*.1))).normalized()
    grow(Vector((0,0,0)),Vector((0,1,0)),.9,.009,0); grow(Vector((0,.1,0)),Vector((-.5,.8,0)).normalized(),.62,.006,1); grow(Vector((0,.12,0)),Vector((.55,.8,0)).normalized(),.6,.006,1)
    shoot(sc,M.obj(name,emit('x')),1.0,1.0,1024,name)

sprig('bough_spruce_a',5,.08); sprig('bough_spruce_b',29,.3)
leafy('spray_birch',3,'birch'); leafy('spray_alder',8,'alder'); leafy('spray_oak',14,'oak')
