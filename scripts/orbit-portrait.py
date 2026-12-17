"""Orbit art master. Blender 4.3 -b -t 2 -P scripts/orbit-portrait.py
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

bone=paint('Ivory • fired porcelain',(.83,.745,.67),.29,.085,coat=.36,tooth=170)
trim=paint('Pearl enamel',(.51,.49,.5),.26,.34,coat=.25,tooth=160)
gold=paint('Machined champagne',(.87,.435,.126),.232,.92,tooth=220)
bronze=paint('Anodised copper',(.34,.14,.054),.32,.82,tooth=100)
steel=paint('Titanium',(.178,.151,.15),.275,.83,tooth=165)
ink=paint('Graphite gasket',(.015,.017,.024),.42,.39,tooth=90)
glass=paint('Obsidian lens',(.008,.015,.032),.189,.32,coat=.56)
led=paint('Ice phosphor',(.19,.62,1),.23,.1,9)
aqua=paint('Reactor',(.01,.38,1),.21,.2,4)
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

def bolt(p,pos,axis,r=.023):
    g=aim(link('Captive hex',None,p,pos),axis)
    band(g,ink,-.006,r,.012,n=24)
    band(g,steel,.002,r*.82,.008,n=24)
    band(g,ink,.009,r*.47,.002,n=6)

bot=link('ORBIT | flight assembly',None)
bot.rotation_euler.z=.435
head=link('Helmet pivot',None,bot,(0,0,1.679))
head.rotation_euler.x=.104
head.scale=(.944,.944,.941)
front=aim(link('Visor axis',None,head),(0,-1,0))
def radius(z):
    return .973*(1-abs(z/.889)**2.32)**.49
def profile(lo,hi,off=0):
    return [(z,radius(z)+off) for z in [lo+(hi-lo)*i/36 for i in range(37)]]
shell('Liner',front,ink,profile(-.888,.548,-.012),128,ratio=.929)
for lo,hi,cuts in [(-.885,-.356,3),(-.346,.111,4),(.119,.509,5)]:
    for j in range(cuts):
        a=tau*j/cuts+.38
        shell('Porcelain helmet panel',front,bone,profile(lo,hi),40,(a+.004,a+tau/cuts-.004),.929)
for z in [-.35,.115]:
    o=band(front,steel,z-.005,radius(z)-.002,.01)
    o.scale.y=.929
for j in range(12):
    a=j*tau/12+.125
    for z in [.069,.161]:
        bolt(front, (radius(z)*sin(a),-.929*radius(z)*cos(a),z),(sin(a),-cos(a),z),.014)
for z,r,h,m,inside in [(.492,.838,.101,trim,.69),(.579,.806,.039,steel,.68),(.615,.793,.045,gold,.674),(.651,.772,.049,ink,.664),(.696,.738,.022,bronze,.655)]:
    o=band(front,m,z,r,h,inside,.016,n=144);o.scale.y=.938
for j in range(24):
    a=j*pi/12
    if j%3==0:bolt(front,(.763*sin(a),-.714*cos(a),.657),(0,0,1),.012)
def dome(x,y):
    return .71+.266*sqrt(max(0,1-(x/.708)**2-(y/.666)**2))
shell('Convex optical glass',front,glass,[(.71+.266*sin(j*pi/100),.708*cos(j*pi/100)) for j in range(51)],144,ratio=.94)
for side in [-1,1]:
    # tapered crescents conform to the convex display
    vs=[];fs=[]
    for j in range(49):
        u=j/24-1;x=side*.303+.118*u
        for k in range(9):
            y=.025+.105*(1-u*u)+(.088*k/8-.06)*sqrt(1-u*u)
            vs.append((x,y,dome(x,y)+.003))
            if j and k:
                i=len(vs)-1;fs.append((i-10,i-1,i,i-9))
    mesh('Smiling crescent',front,vs,fs,led)
wire(front,led,[(x,y,dome(x,y)+.004) for x in [j*.005 for j in range(-23,24)] for y in [-.167+5*x*x]],.018,'Smile')
for side in [-1,1]:
    hub=aim(link('Telemetry module',None,head,(side*.851,-.063,-.164)),(side,0,0))
    for z,r,h,m,inner in [(0,.325,.125,ink,0),(.09,.306,.046,steel,0),(.125,.292,.109,gold,.197),(.227,.266,.021,bronze,.17),(.241,.244,.034,steel,.133),(.269,.204,.039,ink,.09),(.3,.126,.016,gold,.073)]:
        band(hub,m,z,r,h,inner,.012)
    ball(hub,aqua,(0,0,.309),.086,(1,1,.41))
    for j in range(8):
        a=j*pi/4
        bolt(hub,(.215*cos(a),.215*sin(a),.273),(0,0,1),.013)
    for j in range(20):
        a=j*tau/20
        wire(hub,bronze,[(.292*cos(a),.292*sin(a),z) for z in [.144,.207]],.003)
# Raised service hatch, gasket and narrow cooling ports
hatch=link('Service hatch',None,head,(0,.037,.838))
for m,z0,r in [(steel,0,.286),(trim,.019,.275),(bone,.036,.261)]:
    o=shell('Dorsal cowl',hatch,m,[(z0,r),(z0+.025,r*.95),(z0+.044,r*.86),(z0+.055,r*.64)],64,ratio=1.2)
for i in range(-2,3):
    ball(hatch,ink,(.045*i,-.041,.091),.012,(1,9,.42),'Cooling slot',n=20)
for side in [-1,1]:
    for j in range(3):
        q=(-.147+.093*j)
        a=side*1.14
        r=radius(q)
        center=(r*sin(a),-.929*r*cos(a),q)
        g=aim(link('Audio pickup',None,front,center),(sin(a),-cos(a),q))
        ball(g,ink,(0,0,0),.021,(1,2.1,.38),'Microphone',n=20)
mast=aim(link('Spring antenna',None,head,(-.57,-.104,.629)),(-.57,-.06,.97))
for z,r,h,m in [(0,.17,.083,steel),(.078,.128,.045,gold),(.119,.094,.079,ink),(.19,.05,.266,steel),(.398,.073,.08,gold)]:
    band(mast,m,z,r,h,w=.012)
ball(mast,steel,(0,0,.547),.19)
band(mast,gold,.49,.192,.106,w=.015)
ball(mast,led,(0,-.189,.561),.029)
torso=link('Chassis',None,bot)
shell('Flexible pressure suit',torso,steel,[(.166,.24),(.2,.37),(.32,.566),(.55,.65),(.75,.612),(.91,.42)],ratio=.88)
for a1,a2 in [(-.73,.73),(.745,2.1),(2.11,4.173),(4.187,tau-.745)]:
    for lo,hi in [(-1.17,-.023),(0,1.14)]:
        path=[(.58+.419*sin(a),.674*cos(a)**.75) for a in [lo+(hi-lo)*i/21 for i in range(22)]]
        shell('Tailored breastplate',torso,bone,path,38,(a1,a2),.9)
band(torso,bronze,.555,.666,.027,.63).scale.y=.91
band(torso,steel,.842,.535,.115,w=.02)
band(torso,gold,.828,.536,.027)
heart=aim(link('Gyroscope',None,bot,(0,-.565,.588)),(0,-1,.08))
for z,r,h,m,i in [(0,.179,.048,bronze,0),(.04,.161,.064,gold,.103),(.091,.118,.043,steel,.069),(.128,.081,.013,ink,.05)]:
    band(heart,m,z,r,h,i,.014)
ball(heart,aqua,(0,0,.139),.057,(1,1,.6))
for side in [-1,1]:
    for j in range(3):
        a=side*(.29+j*.18)
        bolt(torso,(.654*sin(a),-.589*cos(a),.47),(sin(a),-cos(a),-.31),.015)
    ball(torso,gold,(side*.279,-.374,.84),.048)
    arm=aim(link('Shoulder gimbal',None,bot,(side*.565,0,.717)),(side*.624,-.492,-.57))
    ball(arm,ink,(0,0,0),.245)
    for z,r,h,m in [(.043,.244,.056,bronze),(.094,.227,.072,steel),(.161,.191,.041,gold),(.198,.172,.12,ink),(.24,.205,.048,trim)]:
        band(arm,m,z,r,h,w=.012)
    shell('Gauntlet',arm,bone,[(.263,.188),(.282,.209),(.31,.22),(.379,.229),(.429,.22),(.448,.209)])
    band(arm,steel,.444,.211,.031)
    band(arm,gold,.47,.212,.018)
    wrist=aim(link('Palm',None,arm,(0,0,.467)),(side*.048,.34,.92))
    shell('Porcelain cuff',wrist,bone,[(0,.183),(.031,.22),(.101,.232),(.158,.214),(.19,.178)])
    band(wrist,steel,.183,.178,.035)
    for j in [-1,0,1]:
        finger=link('Articulated digit',None,wrist,(j*.103,0,.192))
        finger.rotation_euler.y=j*.085
        shell('Knuckle',finger,bone,[(0,.043),(.016,.058),(.055,.058),(.093,.051),(.113,.038),(.119,.017)],32,ratio=2)
    ball(wrist,steel,(-.026,-.187,.158),.074,(1,1.11,1.31))
    for j in range(6):
        a=j*pi/3
        bolt(arm,(.229*sin(a),-.229*cos(a),.38),(sin(a),-cos(a),0),.015)
    foot=link('Magnetic boot',None,bot,(side*.388,-.141,0))
    foot.rotation_euler.z=side*.16
    foot.scale=(1.08,1,.916)
    for m,path in [(ink,[(.009,.193),(.019,.213),(.055,.218),(.065,.211)]),(steel,[(.071,.211),(.119,.212),(.176,.201),(.229,.171),(.284,.118),(.304,.065)]),(bronze,[(.06,.212),(.068,.217),(.075,.21)])]:
        o=shell('Boot contour',foot,m,path,72,ratio=1.48)
        for v in o.data.vertices:
            v.co.y+=v.co.z*.44-.123
            if v.co.y<-.18:v.co.z*=.96
    bolt(foot,(side*.179,-.198,.159),(side,-.5,.4),.026)
    band(foot,gold,.234,.15,.046)
# landscape
rock=paint('Basalt',(.168,.126,.118),.63,tooth=16)
moss=paint('Moss',(.125,.221,.024),.66,tooth=32)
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
# The luminous trajectory passes behind the head, tilted in depth.
beam=paint('Ion trail',(.048,.36,1),emit=8)
pts=[]
for j in range(165):
    a=-1.173+j*5.545/164
    pts.append((.023+1.46*cos(a),1.05+1.14*sin(a),1.635+.204*cos(a)+.34*sin(a)))
wire(ground,beam,pts,.0068,'Orbital path')
for i in [3,67,145]:ball(ground,led,pts[i],.021)
leaves=[paint('Sage',c,.34,tooth=70,coat=.24) for c in [(.075,.235,.026),(.138,.356,.033),(.195,.37,.036),(.017,.113,.031)]]
vein=paint('Leaf vein',(.24,.41,.074))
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
cyan=paint('Blue spinel',(.012,.44,.74),.086,.45,.115,.5)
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
    for c in [(.01,.17,.48),(.009,.36,.78),(.19,.88,1)]:
        gem.data.materials.append(paint('Spinel dispersion',c,.138,.42,.3,.38))
    for f in gem.data.polygons:
        f.material_index=rng.choice([0,0,1,1,2,3])

crystal((-1.15,.095,.096),.78,.197,-.18)
crystal((-1.37,.014,.006),.53,.145,-.482)
crystal((-1.038,-.049,.06),.375,.097,.238)
crystal((1.24,.006,.071),.31,.102,.31)
for x,y,z in [(1.277,-.266,.128),(1.03,-.492,.137),(1.416,-.086,.164)]:
    for j in range(7):
        a=j*tau/7
        ball(ground,bone,(x+.061*cos(a),y+.061*sin(a),z+.025*sin(a)),.044,(1.52,.68,.48),'Starwort',n=16).rotation_euler.z=a
    ball(ground,gold,(x,y,z+.024),.039,n=16)

# camera and studio
cam=link('Portrait',b.data.cameras.new('Portrait'),None,(0,-12,3.54))
cam.rotation_euler=(V((0,0,1.17))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=3.93;S.camera=cam
back=paint('Indigo infinity',(.009,.015,.031),emit=.73)
bg=mesh('Infinity',None,[(-9,6,-6),(9,6,-6),(9,6,9),(-9,6,9)],[(0,1,2,3)],back)
bg.visible_shadow=False
nodes=back.node_tree.nodes
E=nodes.new("ShaderNodeEmission");E.inputs[0].default_value=(.012,.018,.036,1)
back.node_tree.links.new(E.outputs[0],nodes.get("Material Output").inputs[0])
def light(pos,color,w,size,sy=None,target=(0,0,1.38)):
    l=link('Softbox',b.data.lights.new('Softbox','AREA'),None,pos)
    l.rotation_euler=(V(target)-l.location).to_track_quat('-Z','Y').to_euler()
    l.data.color=color;l.data.energy=w;l.data.size=size
    l.data.shape='DISK'
    if sy:l.data.shape='RECTANGLE';l.data.size_y=sy
    return l
light((-3.5,-4,6.6),(.82,.88,1),395,2.4,1.15)
light((3,1.1,3.67),(1,.533,.192),625,2,.61)
light((-2.3,1.67,3.45),(.32,.59,1),458,2,.42)
light((1.65,-4,2.81),(1,.758,.64),65,1.33,.69)
S.render.engine='CYCLES';S.cycles.samples=int(os.getenv('SAMPLES','3'))
S.cycles.max_bounces=4;S.cycles.use_denoising=False;S.cycles.sample_clamp_indirect=3
S.render.resolution_x=S.render.resolution_y=int(os.getenv('SIZE','512'))
S.render.resolution_percentage=100
S.view_settings.look='AgX - Medium High Contrast'
S.use_nodes=True
tree=S.node_tree
glare=tree.nodes.new('CompositorNodeGlare')
glare.glare_type='FOG_GLOW';glare.quality='HIGH';glare.threshold=1.6;glare.size=8
tree.links.new(tree.nodes.get('Render Layers').outputs['Image'],glare.inputs[0])
tree.links.new(glare.outputs[0],tree.nodes.get('Composite').inputs[0])
S.render.filepath=os.getenv('OUT','/tmp/orbit.png')
if os.getenv('MASTER'):b.ops.wm.save_as_mainfile(filepath=os.getenv('MASTER'),compress=True)
b.ops.render.render(write_still=True)
