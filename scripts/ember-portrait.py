"""Ember art master. Blender 4.3 -b -t 2 -P scripts/ember-portrait.py
Set SIZE, SAMPLES and OUT for final export. Coordinates in local manufacturing frame."""
import bpy as b, os, random
from math import pi, sin, cos, sqrt, radians
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
S.world=b.data.worlds.new("Midnight")
S.world.color=(.12,.15,.25)
rng=random.Random(44)
V=Vector
tau=pi*2
def link(name,data,parent=None,loc=(0,0,0)):
    o=b.data.objects.new(name,data)
    S.collection.objects.link(o)
    o.parent=parent
    o.location=loc
    return o

def aim(o,axis):
    o.rotation_euler=V(axis).to_track_quat('Z','Y').to_euler()
    return o

def paint(name,c,rough=.3,metal=0,emit=0,coat=0,tooth=0):
    m=b.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    p=nodes.get('Principled BSDF')
    for key,val in [('Base Color',(*c,1)),('Roughness',rough),('Metallic',metal),('Coat Weight',coat),('Coat Roughness',.15),('Emission Color',(*c,1)),('Emission Strength',emit)]:
        p.inputs[key].default_value=val
    if emit: m.cycles.emission_sampling='NONE'
    if tooth:
        N=nodes.new('ShaderNodeTexNoise')
        N.inputs['Scale'].default_value=tooth
        N.inputs['Detail'].default_value=3
        N.location=(-600,-170)
        B=nodes.new('ShaderNodeBump')
        B.inputs['Strength'].default_value=.21 if tooth<50 else .105
        B.inputs['Distance'].default_value=.017 if tooth<50 else .0016
        B.location=(-280,-170)
        m.node_tree.links.new(N.outputs[0],B.inputs['Height'])
        m.node_tree.links.new(B.outputs[0],p.inputs['Normal'])
    return m

def mesh(name,parent,pts,fs,m,smooth=True):
    geo=b.data.meshes.new(name)
    geo.from_pydata(pts,[],fs)
    geo.materials.append(m)
    if smooth:geo.polygons.foreach_set('use_smooth',[True]*len(fs))
    return link(name,geo,parent)

def bevel(o,w=.006):
    mod=o.modifiers.new('Machined fillet','BEVEL')
    mod.width=w
    mod.segments=3
    o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o

def shell(name,parent,m,profile,n=96,arc=(0,tau),ratio=1):
    # profiles (height, radius), bottom to top, open sectors get real wall thickness
    closed=arc==(0,tau)
    stride=n if closed else n+1
    pts=[];fs=[]
    for i,(z,r) in enumerate(profile):
        for j in range(stride):
            a=arc[0]+(arc[1]-arc[0])*j/n
            pts.append((r*sin(a),-r*cos(a)*ratio,z))
            if i and j<n:
                u=i*stride+j;v=i*stride+(j+1)%stride
                fs.append((u-stride,v-stride,v,u))
    if closed and profile[0]!=profile[-1]:
        fs.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    o=mesh(name,parent,pts,fs,m)
    if not closed:
        mod=o.modifiers.new('Panel wall','SOLIDIFY');mod.thickness=.017
        bevel(o,.005)
    return o

def band(p,m,z,r,h,inner=0,w=.005,name="Bezel",n=96):
    w=min(h*.31,w)
    path=[(z,r-w),(z+w*.37,r-w*.28),(z+w,r),(z+h-w,r),(z+h-w*.37,r-w*.28),(z+h,r-w)]
    if inner:path+=[(z+h,inner+w),(z+h-w,inner),(z+w,inner),(z,inner+w),path[0]]
    return shell(name,p,m,path,n)

def ball(p,m,xyz,r,scale=(1,1,1),name='Bearing',n=40):
    o=shell(name,p,m,[(r*sin(a*pi/n),r*cos(a*pi/n)) for a in range(-n//2,n//2+1)],n)
    o.location=xyz;o.scale=scale
    return o

def wire(p,m,pts,r,name='Inlay',cycle=False):
    data=b.data.curves.new(name,'CURVE')
    data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=4
    sp=data.splines.new('POLY');sp.points.add(len(pts)-1)
    for pt,x in zip(sp.points,pts):pt.co=(*x,1)
    sp.use_cyclic_u=cycle
    data.materials.append(m)
    return link(name,data,p)

fire=link('EMBER | living flame',None)
def fireglass(name,alpha,strength):
    m=paint(name,(1,.28,.01),.31,emit=strength,coat=.19)
    tree=m.node_tree
    p=tree.nodes.get('Principled BSDF')
    v=tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Spectrum';v.location=(-420,120)
    for pin in ('Base Color','Emission Color'):
        tree.links.new(v.outputs[0],p.inputs[pin])
    p.inputs['Alpha'].default_value=alpha
    return m

core=fireglass('Apricot • furnace core',1,.84)
mantle=fireglass('Liquid amber • envelope',.69,1.04)
wisp=fireglass('Hollow foil • outer lick',.45,1.16)
hot=paint('Corona',(1,.41,.026),emit=4)
lighttip=paint('Hot edge',(1,.79,.22),emit=5)
def sample(rows,u):
    f=u*(len(rows)-1)
    k=min(len(rows)-2,int(f));t=f-k
    a,b0,c,d=[rows[min(len(rows)-1,max(0,k+i))] for i in [-1,0,1,2]]
    return tuple(y+.5*t*(z-x+t*(2*x-5*y+4*z-w+t*(3*(y-z)+w-x))) for x,y,z,w in zip(a,b0,c,d))
def plume(name,path,m,aspect=1,phase=0,streaks=()):
    # Control stations in x, depth, elevation and cross-section radius.
    pts=[];fs=[];colors=[]
    count=72;steps=88
    def vertex(u,a,off=0):
        x,y,z,r=sample(path,u)
        d=max(.0006,r)*(1+.045*cos(3*a+phase+5*u)+.015*sin(5*a+7*u))+off
        return (x+d*sin(a),y-aspect*d*cos(a),z)
    for j in range(steps+1):
        u=j/steps
        for i in range(count):
            a=tau*i/count
            x,y,z=vertex(u,a)
            pts.append((x,y,z))
            g=.36+.39*max(0,1-z*.89)-.336*min(1,max(0,(z-1.05)/1.44))
            g+=.064*sin(4*a+6*u+phase)+.055*cos(2*a-8*u)
            if m==core:g-=.066
            if m==wisp:g+=.051
            colors.extend([1,max(.008,g*.68+(.29 if m==core else .081)*max(0,min(1,(1.57-z)*1.12))),.001+.008*max(0,z-1.3),1])
            k=j*count+i;l=j*count+(i+1)%count
            if j:fs.append((k-count,l-count,l,k))
    obj=mesh(name,fire,pts,fs,m)
    attr=obj.data.color_attributes.new(name='Spectrum',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',colors)
    parts=[obj]
    for angle,turn,lo,hi,width in streaks:
        vs=[];faces=[]
        for i in range(65):
            t=i/64;u=lo+(hi-lo)*t
            a=angle+turn*t+.115*sin(t*tau+phase)
            for s in [-1,1]:
                vs.append(vertex(u,a+s*width*sin(pi*t)**.86,.003))
            if i:faces.append((2*i-2,2*i-1,2*i+1,2*i))
        parts.append(mesh('Incandescent ribbon',fire,vs,faces,hot if width>.04 else lighttip))
    # Local travelling waves deform the silks and their highlights together.
    for o in parts:
        o.shape_key_add(name='Rest')
        for q in range(2):
            key=o.shape_key_add(name='Convection '+str(q))
            for v in key.data:
                x,y,z=v.co
                a=z*4+phase+q*pi/2
                weight=max(0,z-.95)**1.55 if m==core else z*.64
                v.co+=V((.042*sin(a),.024*cos(a),.045*sin(a+.7)))*weight
            key.slider_min=-1
            for frame in range(1,122,5):
                key.value=sin((frame-1)*tau/120*(2+q)+q*pi/2)
                key.keyframe_insert('value',frame=frame)
    return obj

plume('Heart',[(0,0,.088,0),(0,0,.135,.32),(0,0,.293,.562),(-.018,0,.56,.742),(-.024,0,.91,.796),(-.022,0,1.23,.745),(.012,0,1.52,.604),(.146,0,1.828,.392),(.269,0,2.139,.216),(.24,0,2.435,.117),(.423,0,2.608,0)],core,.88,0,[(1.19,-.45,.42,.957,.037),(-1.32,.56,.39,.79,.066),(-.72,.42,.61,.963,.019)])
plume('Crimson crest',[(.13,.14,1.12,.22),(.26,.12,1.53,.42),(.38,.09,1.856,.366),(.395,.066,2.13,.255),(.398,.04,2.41,.148),(.516,.02,2.661,.069),(.68,0,2.764,0)],mantle,.83,2,[(1.2,-.25,.25,1,.05),(-1.3,.52,.33,1,.068),(.24,-.41,.5,.9,.026)])
plume('West flare',[(-.21,.04,.17,.082),(-.5,.03,.43,.31),(-.586,.02,.89,.385),(-.56,.022,1.335,.338),(-.45,.03,1.664,.297),(-.322,.05,1.983,.159),(-.369,.05,2.237,.073),(-.558,.03,2.438,0)],mantle,.85,1,[(-1.33,.26,.23,.99,.126),(-.75,1.29,.22,.85,.042),(.21,.57,.53,.98,.054)])
plume('East curl',[(.16,.09,.16,.11),(.563,.05,.429,.255),(.659,0,.8,.307),(.704,0,1.139,.22),(.731,.03,1.448,.121),(.875,0,1.702,0)],mantle,.95,3,[(1.45,-1,.21,1,.085),(.36,-.56,.37,.87,.112)])
for side in [-1,1]:
    plume('Cupped flame',[(side*.17,-.28,.136,.01),(side*.516,-.331,.398,.156),(side*.724,-.284,.707,.162),(side*.791,-.242,1.028,.116),(side*.81,-.18,1.329,.05),(side*.966,-.137,1.532,0)],wisp,1.08,side,[(side*.36,side*.4,.11,.95,.16)])
    plume('Kindling',[(.02,-.31,.11,.01),(side*.158,-.531,.268,.095),(side*.245,-.591,.431,.073),(side*.26,-.674,.625,0)],wisp,.7,side,[(.26,.66,.01,.95,.16)])

eyes=paint('Obsidian',(.026,.005,.006),.243,coat=.5)
blush=paint('Peach',(.99,.068,.015),.58,emit=.8)
glint=paint('Catchlight',(1,.88,.62),emit=2)
for side in [-1,1]:
    x=side*.233-.08
    o=ball(fire,eyes,(x,-.696,1.057),.072,(1,.742,1.39),'Eye')
    o.rotation_euler.y=.107
    spot=ball(fire,glint,(x-.016,-.747,1.1),.012)
    for f,k in [(1,1),(39,1),(42,.065),(45,1),(108,1),(110,.07),(113,1),(121,1)]:
        o.scale.z=k*1.39
        spot.location.z=1.057+.043*k
        spot.scale=(k,)*3
        spot.keyframe_insert('location',frame=f)
        spot.keyframe_insert('scale',frame=f)
        o.keyframe_insert('scale',frame=f)
    o=ball(fire,blush,(side*.391-.066,-.628,.915),.085,(1,.36,.605),'Warm cheek')
    o.rotation_euler.z=side*.54
wire(fire,eyes,[(x-.079,-.731+.56*x*x,.875+4*x*x) for x in [j*.004 for j in range(-27,28)]],.018,'Smile')
for s in [-1,1]:ball(fire,eyes,(s*.108-.079,-.724,.922),.018)
for i in range(36):
    x=(-1 if i%2 else 1)*rng.uniform(1.025,1.427)
    z=.889+1.663*((i*.309017)%1)
    r=.018 if i%11 else .043
    if i%3:r*=.49
    o=shell('Drifting cinder',fire,hot,[(-r*1.7,.001),(-r*.53,r*.85),(0,r),(.69*r,.79*r),(r*2,.001)],16)
    o.location=(x,rng.uniform(-.51,.44),z)
    o.rotation_euler.y=x*.42
    for f in range(1,122):
        t=((f-1)*(1+i%2)/120+(z-.62)/2.19)%1
        o.location.z=.62+2.19*t
        o.location.x=x+.067*sin(6*t+i)
        o.scale=(min(1,5*sin(pi*t))*(1+.29*cos(t*tau+i)),)*3
        o.keyframe_insert('location',frame=f);o.keyframe_insert('scale',frame=f)
S.frame_end=120
S.render.fps=30
S.frame_set(int(os.getenv('POSE','1')))
# landscape
rock=paint('Basalt',(.168,.126,.118),.63,tooth=16)
moss=paint('Moss',(.44,.097,.012),.66,tooth=32)
ground=link('Meteor garden',None)
def asteroid():
    vs=[];fs=[]
    for i,(z,r) in enumerate([(-.48,.8),(-.42,1.29),(-.32,1.456),(-.086,1.52),(-.039,1.466),(-.005,1.342),(0,1.123),(0,.3)]):
        for j in range(76):
            a=j*tau/76
            d=r+.045*sin(a*7)+.033*rng.uniform(-1,1)
            vs.append((d*cos(a),.76*d*sin(a),z+rng.uniform(-.016,.016)*(i<6)))
            u=76*i+j;v=76*i+(j+1)%76
            if i:fs.extend([(u-76,v-76,u),(u,v-76,v)])
    fs.append(tuple(range(532,608)))
    bevel(mesh('Fractured meteorite',ground,vs,fs,rock,False),.014)
asteroid()
leaves=[paint('Sage',c,.34,tooth=70,coat=.24) for c in [(.69,.055,.006),(.91,.18,.018),(.97,.376,.012),(.38,.023,.005)]]
vein=paint('Leaf vein',(.98,.48,.035))
def leaf(base,a,L,w,z):
    vs=[];fs=[];rib=[]
    D=V((cos(a),sin(a),0));T=V((-sin(a),cos(a),0))
    twist=rng.uniform(-.67,.67)
    for i in range(19):
        u=i/18
        mid=V(base)+D*(L*u)+V((0,0,z*u+.16*sin(u*pi)))
        rib.append(mid)
        for j in range(7):
            v=(j-3)/3
            width=w*max(.001,sin(u*pi))**.81
            vs.append(mid+T*(v*width)+V((0,0,width*(twist*v*u-.47*abs(v)))))
            k=len(vs)-1
            if i*j:fs.append((k-8,k-7,k,k-1))
    mesh('Lanceolate leaf',ground,vs,fs,rng.choice(leaves))
    wire(ground,vein,rib[:15],.002,'Midrib')
for x,y in [(-1.22,.034),(-1.14,-.27),(1.2,.046),(1.21,-.19),(.984,-.45)]:
    for j in range(14):
        a=j*2.39
        leaf((x,y,-.021),a,rng.uniform(.33,.556) if cos(a)*x>0 else rng.uniform(.14,.28),rng.uniform(.059,.101),rng.uniform(-.23,.22))
for j in range(310):
    a=rng.random()*tau;d=rng.uniform(1.02,1.42)
    if abs(cos(a))<.38:continue
    ball(ground,moss if j%5 else rock,(d*cos(a),.749*d*sin(a),-.024),rng.uniform(.024,.085),(1,1,.42),'Lichen',n=10)
cyan=paint('Fire opal',(.95,.23,.01),.086,.45,.115,.5)
cyan.node_tree.nodes.get('Principled BSDF').inputs['Transmission Weight'].default_value=.23
def crystal(pos,h,r,lean):
    base=link('Spinel cluster',None,ground,pos);base.rotation_euler.y=lean
    pts=[];fs=[]
    for i,(z,w) in enumerate([(0,.51),(.38,1),(.67,.89),(1,.007)]):
        for j in range(7):
            a=j*tau/7+.22*i
            pts.append((r*w*cos(a),r*w*sin(a),h*z))
            k=7*i+j;l=7*i+(j+1)%7
            if i:fs.extend([(k-7,l-7,k),(l-7,l,k)])
    gem=bevel(mesh('Prismatic cut',base,pts,fs,cyan,False),.003)
    for c in [(.84,.031,.009),(1,.42,.008),(1,.84,.38)]:
        gem.data.materials.append(paint('Spinel dispersion',c,.138,.42,.3,.38))
    for f in gem.data.polygons:
        f.material_index=rng.choice([0,0,1,1,2,3])

crystal((1.12,.05,.106),.581,.187,.395)
crystal((1.148,.063,.071),.31,.119,-.234)
char=paint('Obsidian coal',(.064,.021,.017),.39,.24,tooth=21)
for i,(x,y,r) in enumerate([(-.659,-.201,.223),(-.38,-.413,.145),(-.845,.11,.138),(.694,-.146,.225),(.322,-.52,.184),(.04,.023,.24),(.89,.06,.153)]):
    b.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r,location=(x,y,.089))
    o=b.context.object;o.name='Cracked coal';o.data.materials.append(char)
    o.scale=(1.11,1,.804)
    for v in o.data.vertices:v.co*=rng.uniform(.902,1.094)
    bevel(o,.018)
    o.rotation_euler.y=rng.uniform(-.6,.6)
for side in [-1,1]:
    for j in range(3):
        leaf((side*1.14,-.066,.036),side*1.45+j*2.39,.236,.065,.201)
    l=link('Firelight',b.data.lights.new('Bouncing heat','POINT'),None,(side*.608,-.483,.337))
    l.data.color=(1,.135,.009);l.data.shadow_soft_size=.26
    for f in range(1,122,5):
        l.data.energy=12+3*sin((f-1)*tau/24+side)
        l.data.keyframe_insert('energy',frame=f)

# camera and studio
cam=link('Portrait',b.data.cameras.new('Portrait'),None,(0,-12,3.54))
cam.rotation_euler=(V((0,0,1.168))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=3.93;S.camera=cam
back=paint('Indigo infinity',(.009,.015,.031),emit=.73)
bg=mesh('Infinity',None,[(-9,6,-6),(9,6,-6),(9,6,9),(-9,6,9)],[(0,1,2,3)],back)
bg.visible_shadow=False
nodes=back.node_tree.nodes
E=nodes.new("ShaderNodeEmission");E.inputs[0].default_value=(.009,.014,.028,1)
back.node_tree.links.new(E.outputs[0],nodes.get("Material Output").inputs[0])
def light(pos,color,w,size,sy=None,target=(0,0,1.38)):
    l=link('Softbox',b.data.lights.new('Softbox','AREA'),None,pos)
    l.rotation_euler=(V(target)-l.location).to_track_quat('-Z','Y').to_euler()
    l.data.color=color;l.data.energy=w;l.data.size=size
    l.data.shape='DISK'
    if sy:l.data.shape='RECTANGLE';l.data.size_y=sy
    return l
light((-3.5,-4,6.6),(1,.62,.34),96,2.4,1.15)
light((3,1.1,3.67),(1,.533,.192),625,2,.61)
light((-2.3,1.67,3.45),(.32,.59,1),113,2,.42)
light((-1.6,-4,3.83),(1,.758,.64),34,1.09,.46)
S.render.engine='CYCLES';S.cycles.samples=int(os.getenv('SAMPLES','3'))
S.cycles.max_bounces=4;S.cycles.use_denoising=False;S.cycles.sample_clamp_indirect=3
S.render.resolution_x=S.render.resolution_y=int(os.getenv('SIZE','512'))
S.render.resolution_percentage=100
S.view_settings.view_transform='Standard';S.view_settings.exposure=-.542
S.use_nodes=True
tree=S.node_tree
glare=tree.nodes.new('CompositorNodeGlare')
glare.glare_type='FOG_GLOW';glare.quality='HIGH';glare.threshold=1.26;glare.size=8
tree.links.new(tree.nodes.get('Render Layers').outputs['Image'],glare.inputs[0])
tree.links.new(glare.outputs[0],tree.nodes.get('Composite').inputs[0])
S.render.filepath=os.getenv('OUT','/tmp/ember.png')
if os.getenv('MASTER'):
    destination=S.render.filepath
    S.render.filepath='//Ember.png'
    for screen in b.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL'
    for m in b.data.materials:
        if m.use_nodes:
            m.diffuse_color=m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value[:]
    b.ops.wm.save_as_mainfile(filepath=os.getenv('MASTER'),compress=True)
    S.render.filepath=destination
b.ops.render.render(write_still=True)
