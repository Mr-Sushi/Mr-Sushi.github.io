"""The room around the case, for its light and for the soft picture far behind it. Metres, z up, the case in the middle of the desk at 0,0,0, the window behind it (+y).
   Renders a full round picture (equirectangular) from where the case stands."""
import bpy,math,os,random,sys,numpy as np
from mathutils import Vector
WORK=os.environ.get('WORK','/tmp/fretcase'); os.makedirs(WORK,exist_ok=True)
W=int(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else 1024; SPP=int(sys.argv[sys.argv.index('--')+2]) if '--' in sys.argv else 48
OUT=sys.argv[sys.argv.index('--')+3] if '--' in sys.argv else 'room'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(4)
lin=lambda h:tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in [int(h[i:i+2],16)/255 for i in (1,3,5)])
def mat(name,col,rough=.7,emit=0,metal=0,tex=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(*lin(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*lin(col),1); b.inputs['Emission Strength'].default_value=emit
    if tex:
        im=nt.nodes.new('ShaderNodeTexImage'); im.image=tex; uv=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(uv.outputs['UV'],im.inputs['Vector'])
        if emit: nt.links.new(im.outputs['Color'],b.inputs['Emission Color']); b.inputs['Base Color'].default_value=(0,0,0,1)
        else: nt.links.new(im.outputs['Color'],b.inputs['Base Color'])
    return m
def box(x0,x1,y0,y1,z0,z1,m,bev=0,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)); o=bpy.context.object; o.scale=(x1-x0,y1-y0,z1-z0); bpy.ops.object.transform_apply(scale=True); o.rotation_euler[2]=rot; o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    return o
def cyl(x,y,z0,z1,r,m,r2=None,n=48,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=z1-z0,location=(x,y,(z0+z1)/2),rotation=rot); o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(); return o
# outside: pale sky, a line of soft trees, a lawn. Drawn with noise, no photo
def outside(n=1024,h=640):
    rs=np.random.RandomState(5); y,x=np.mgrid[0:h,0:n]; v=1-y/h
    def noise(sc,oct=5,seed=0):
        r=np.random.RandomState(seed); o=np.zeros((h,n)); a=1; t=0
        for k in range(oct):
            s=sc*2**k; g=r.rand(int(h/n*s)+3,s+3); fx=x/n*s; fy=y/n*s; i=fx.astype(int); j=fy.astype(int); u=fx-i; w=fy-j; u=u*u*(3-2*u); w=w*w*(3-2*w); o+=a*((g[j,i]*(1-u)+g[j,i+1]*u)*(1-w)+(g[j+1,i]*(1-u)+g[j+1,i+1]*u)*w); t+=a; a*=.55
        return o/t
    sky=np.stack([.80+.16*(1-v),.90+.06*(1-v),1.0+0*v],-1); cl=np.clip((noise(5,5,2)-.5)*3.2,0,1)[...,None]; sky=sky*(1-cl)+np.array([1.05,1.02,.98])*cl
    top=.335+.10*(noise(4,4,3)-.5)*2+.03*(noise(26,3,4)-.5)*2; far=.255+.03*(noise(6,3,8)-.5)*2
    leaf=noise(40,4,6)[...,None]; tree=np.array([.30,.42,.17])*(.45+1.1*leaf)+np.array([.55,.50,.16])*np.clip(noise(9,4,9)[...,None]-.52,0,1)*2.2
    hill=np.array([.58,.68,.52])*(.9+.2*leaf); lawn=np.array([.46,.60,.26])*(.75+.5*noise(30,3,11)[...,None])
    im=sky; m=np.clip((far-v)*40,0,1)[...,None]; im=im*(1-m)+hill*m; m=np.clip((top-v)*50+(leaf[...,0]-.5)*6,0,1)*(np.clip((noise(3,3,12)-.38)*7,0,1)); m=m[...,None]; im=im*(1-m)+tree*m; m=np.clip((.13-v)*30,0,1)[...,None]; im=im*(1-m)+lawn*m
    img=bpy.data.images.new('out',n,h,float_buffer=True); a=np.ones((h,n,4),np.float32); a[...,:3]=im[::-1]; img.pixels.foreach_set(a.ravel()); return img
wall=mat('wall','#d5dbcb',.9); white=mat('white','#f4f1e8',.55); ceil=mat('ceil','#f6f3ec',.9); floor=mat('floor','#a77a52',.5); desk=mat('desk','#c9a277',.55); linen=mat('linen','#efe6d4',.95); dark=mat('dark','#6a4a30',.5)
box(-2.4,2.4,-3.2,.9,-.78,-.74,floor); box(-2.4,2.4,-3.2,.9,1.86,1.9,ceil); LY0,LY1,LZ0,LZ1=-2.05,-.55,.0,1.45
box(-2.44,-2.4,-3.2,LY0,-.74,1.86,wall); box(-2.44,-2.4,LY1,.9,-.74,1.86,wall); box(-2.44,-2.4,LY0,LY1,-.74,LZ0,wall); box(-2.44,-2.4,LY0,LY1,LZ1,1.86,wall)
for i,(a,b,c,d) in enumerate(((LY0,LY0+.05,LZ0,LZ1),(LY1-.05,LY1,LZ0,LZ1),(LY0+.003,LY1-.003,LZ0+.002,LZ0+.05),(LY0+.003,LY1-.003,LZ1-.05,LZ1-.002),(-1.325,-1.275,LZ0+.004,LZ1-.004),(LY0+.004,LY1-.004,.70,.735))): box(-2.43+i*.0011,-2.395+i*.0013,a,b,c,d,white)
box(2.4,2.44,-3.2,.9,-.74,1.86,wall); box(-2.4,2.4,-3.24,-3.2,-.74,1.86,wall)
# the window wall, 66 cm behind the case
X0,X1,Z0,Z1,Y=-.86,.80,.03,1.32,.66
box(-2.4,X0,Y,Y+.18,-.74,1.86,wall); box(X1,2.4,Y,Y+.18,-.74,1.86,wall); box(X0,X1,Y,Y+.18,-.74,Z0,wall); box(X0,X1,Y,Y+.18,Z1,1.86,wall)
box(X0-.05,X1+.05,Y-.05,Y+.16,Z0-.03,Z0,white,.006)
fr=.045
for i,(a,b,c,d) in enumerate(((X0,X0+fr,Z0,Z1),(X1-fr,X1,Z0,Z1),(X0+.003,X1-.003,Z0+.002,Z0+fr),(X0+.003,X1-.003,Z1-fr,Z1-.002))): box(a,b,Y+.07-i*.0013,Y+.12+i*.0011,c,d,white)
box(-.055,-.005,Y+.075,Y+.125,Z0+.01,Z1-.01,white); box(X0+.01,X1-.01,Y+.08,Y+.118,.95,.985,white)
for i,(a,b,c,d) in enumerate(((X0-.07,X0,Z0-.03,Z1+.07),(X1,X1+.07,Z0-.03,Z1+.07),(X0-.068,X1+.068,Z1,Z1+.069))): box(a,b,Y-.018-i*.0013,Y+.001*i,c,d,white)
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,3.4,2.1),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(11.6,7.25,1); OUTM=mat('out','#ffffff',1,1.9,tex=outside()); o.data.materials.append(OUTM)
bpy.ops.mesh.primitive_plane_add(size=1,location=(-5.2,-1.3,2.0),rotation=(math.pi/2,0,math.pi/2)); o=bpy.context.object; o.scale=(11.6,7.25,1); o.data.materials.append(OUTM)
# linen curtains, gathered at the sides
def curtain(x0,x1,seed):
    n=160; v=[];f=[]; r=random.Random(seed)
    for i in range(n+1):
        t=i/n; x=x0+(x1-x0)*t; y=Y-.055+.022*math.sin(t*math.pi*15+r.random()*.3)+.008*math.sin(t*40)
        v+= [(x,y,.012),(x,y,1.50)]
        if i: a=2*i; f.append((a-2,a,a+1,a-1))
    me=bpy.data.meshes.new('c'); me.from_pydata(v,[],f); ob=bpy.data.objects.new('c',me); sc.collection.objects.link(ob); me.materials.append(linen)
    for p in me.polygons: p.use_smooth=True
curtain(-1.22,-.84,1); curtain(.80,1.16,2)
cyl(0,Y-.055,-1.32,1.32,.011,dark,rot=(0,math.pi/2,0)).location=(0,Y-.055,1.51)
# the desk, seen from the middle of it
DK=box(-1.2,1.2,-.95,Y-.02,-.035,0,desk,.004)
if '--nodesk' in sys.argv: DK.visible_camera=False
# a guitar leaning by the window on the left, plants, pictures, and shelves of books behind whoever is looking
def guitar(x,y,z,ry,rz):
    e=bpy.data.objects.new('g',None); sc.collection.objects.link(e); wood=mat('spruce','#d9a45f',.35); side=mat('side','#7b4526',.4); neck=mat('neck','#4b2e1c',.4)
    pr=[(0,-.24),(.13,-.225),(.185,-.15),(.19,-.07),(.155,.01),(.125,.06),(.135,.12),(.145,.17),(.12,.225),(.06,.245),(0,.245)]
    out=[(a,b) for a,b in pr]+[(-a,b) for a,b in reversed(pr[1:-1])]
    c=bpy.data.curves.new('g','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; s=c.splines.new('NURBS'); s.points.add(len(out)-1); s.use_cyclic_u=True
    for i,(a,b) in enumerate(out): s.points[i].co=(a,b,0,1)
    c.extrude=.048; c.bevel_depth=.004
    for m in(wood,): c.materials.append(m)
    b=bpy.data.objects.new('body',c); sc.collection.objects.link(b); b.parent=e
    h=cyl(0,.055,.049,.0535,.048,mat('hole','#1d1410',.9)); h.parent=e
    for bx in((-.026,.026,.16,.66,.046,.062,neck),(-.034,.034,.66,.82,.035,.052,side),(-.07,.07,-.135,-.11,.05,.06,neck)): o=box(*bx); o.parent=e
    e.location=(x,y,z); e.rotation_euler=(math.pi/2,ry,rz)
guitar(1.52,.625,.50,0,0)
pot=mat('pot','#b9683d',.75); green=mat('leaf','#4d6b3a',.55); green2=mat('leaf2','#6f8a4b',.55)
def plant(x,y,z,s,n,m,seed):
    r=random.Random(seed); cyl(x,y,z,z+.12*s,.055*s,pot,.072*s)
    for i in range(n):
        a=r.random()*6.28; e=r.uniform(.5,1.25); L=r.uniform(.1,.24)*s; bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,radius=1,location=(x+math.cos(a)*L*.6*math.cos(e),y+math.sin(a)*L*.6*math.cos(e),z+.12*s+L*.75*math.sin(e))); o=bpy.context.object; o.scale=(L*.5,L*.15,L*.03); o.rotation_euler=(r.uniform(-.4,.4),-e,a); o.data.materials.append(m); bpy.ops.object.shade_smooth()
plant(.62,Y+.03,Z0,.9,26,green,1); plant(2.02,.18,-.74,3.0,40,green2,3); plant(-.72,Y+.03,Z0,.75,22,green2,7)
frame=mat('frame','#5b3f2a',.5)
for x,z,w,h,c in((2.02,1.02,.28,.38,'#c9b48b'),(-1.42,.86,.34,.44,'#7f9a8c'),(-1.90,1.02,.28,.36,'#c27a4e')): box(x-w/2-.018,x+w/2+.018,Y-.022,Y,z-h/2-.018,z+h/2+.018,frame); box(x-w/2,x+w/2,Y-.026,Y-.02,z-h/2,z+h/2,mat('p'+c,'#f3ecdc',.9)); box(x-w*.32,x+w*.32,Y-.029,Y-.025,z-h*.3,z+h*.3,mat('q'+c,c,.9))
cols=['#7c2f26','#b5632f','#d9b45c','#3c4c37','#27405c','#e6dcc6','#8a9a86','#a84a35','#54403a','#c9a77e']; bm=[mat('b'+c,c,.75) for c in cols]
def shelf(x0,x1,y,zs,seed,face=1):
    r=random.Random(seed)
    for k,z in enumerate(zs):
        box(x0,x1,y-.02,y+.24,z-.025,z,dark); x=x0+.03
        while x<x1-.06:
            w=r.uniform(.018,.05); h=r.uniform(.17,.27)
            if r.random()<.1: x+=r.uniform(.06,.2); continue
            box(x,x+w*.96,y+.02,y+.02+r.uniform(.13,.18),z,z+h,r.choice(bm)); x+=w
shelf(-1.9,-.1,-3.18,(-.5,-.12,.26,.64,1.02,1.4),2); shelf(.5,2.0,-3.18,(-.5,-.12,.26,.64,1.02),5)
box(.7,1.9,-2.2,-1.2,-.74,-.34,mat('sofa','#8d9b83',.95),.09); box(.7,1.9,-2.35,-2.1,-.5,.1,mat('sofa2','#8d9b83',.95),.09)
# light: the window does the work, a lamp far back adds a little warmth
def area(loc,rot,sx,sy,p,c): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=p; l.color=c; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=rot; sc.collection.objects.link(o); return o
area((-.03,Y+.2,.68),(-math.pi/2,0,0),1.6,1.25,20,(.94,.98,1)); area((-2.36,-1.3,.75),(0,-math.pi/2,0),1.35,1.4,62,(1,.965,.9)); area((-1.6,-2.2,.9),(0,0,0),.4,.4,16,(1,.78,.5)); area((0,-1.2,1.84),(0,0,0),2.6,2.6,24,(1,.96,.9))
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.03,.03,.03,1)
cam=bpy.data.cameras.new('c'); cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; co=bpy.data.objects.new('c',cam); co.location=(0,.0,.26); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=8; sc.cycles.diffuse_bounces=5; sc.cycles.device='CPU'
sc.render.resolution_x=W; sc.render.resolution_y=W//2; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='32'; sc.render.filepath=f'{WORK}/{OUT}.exr'; sc.view_settings.view_transform='Standard'
bpy.ops.render.render(write_still=True)
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='8'
im=bpy.data.images.load(sc.render.filepath); a=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(im.size[1],im.size[0],4)[::-1,:,:3]; np.save(f'{WORK}/{OUT}.npy',a.astype(np.float32)); print('mean',a.mean((0,1)),'max',a.max())
