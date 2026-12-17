"""Pflanziska art master. Blender 4.3 -b -t 2 -P scripts/pflanziska-portrait.py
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
    data.dimensions='3D';data.bevel_depth=r;data.bevel_resolution=2
    sp=data.splines.new('POLY');sp.points.add(len(pts)-1)
    for pt,x in zip(sp.points,pts):pt.co=(*x,1)
    sp.use_cyclic_u=cycle
    data.materials.append(m)
    return link(name,data,p)

root=link("Pflanziska",None)
def polar(a,r,z):return (sin(a)*r,-cos(a)*r,z)
def strand(name,mat,path,r):
    return wire(root,mat,path,r,name,True)
canes=[paint('Willow',c,.57,tooth=107) for c in [(.42,.255,.142),(.535,.365,.213),(.338,.194,.108),(.62,.44,.276)]]
soil=paint('Earth',(.037,.016,.009),.91,tooth=36)
shell('Liner',root,soil,[(.04,.42),(.76,.584),(.83,.592)])
def width(z):return .46+.192*z+.019*sin(z*pi)
for i in range(44):
    a=tau*i/44
    wire(root,canes[i%3],[polar(a+.052*z,width(z),z) for z in [k*.044 for k in range(21)]],.018,'Warp')
for i in range(21):
    path=[]
    for j in range(352):
        a=tau*j/352
        z=.034+i*.039+.003*sin(5*a+i*.6)
        path.append(polar(a+.052*z,width(z)+.023*cos(22*a+i*pi)+.003*cos(a*8),z))
    strand('Over under',rng.choice(canes),path,.0205)
for z in [.028,.837]:
    for k in range(3):
        path=[]
        for j in range(576):
            a=tau*j/576;u=47*a+tau*k/3
            path.append(polar(a,width(z)+.016*sin(u),z+.017*cos(u)))
        strand('Twisted rim',canes[k],path,.023)
for i in range(100):
    a=rng.random()*tau
    ball(root,soil,polar(a,rng.random()*.54,.828),rng.uniform(.022,.055),(1,.96,.53),'Compost',10)
bark=[paint('Yucca bark',c,.63,tooth=25) for c in [(.225,.086,.029),(.292,.132,.047),(.169,.063,.022),(.374,.179,.063)]]
def stalk(x,y,top,r,bias):
    base=link('Cane',None,root,(x,y,.806))
    base.rotation_euler.y=bias
    h=top-.806
    shell('Heartwood',base,bark[2],[(0,r),(h,r*.82)])
    for i in range(int(h/.072)+1):
        z=i*.072;relief=.23 if .661<z<.921 and r>.15 else 1
        pts=[];fs=[]
        for k,(dz,w) in enumerate([(-.03,.944),(-.003,1.014),(.009,1.042),(.019,1.02),(.088,.934)]):
            for j in range(64):
                a=tau*j/64
                d=r*(1-.155*z/h)*(.98+relief*(w-.98+.025*sin(8*a+i)+.022*cos(a*4+i*.44)))
                pts.append(polar(a,d,z+dz+relief*(.012*sin(3*a+i*.4)+.007*cos(a*5+i)+.003*sin(14*a+i))))
                u=k*64+j;v=k*64+(j+1)%64
                if k:fs.append((u-64,v-64,v,u))
        o=mesh('Leaf scar',base,pts,fs,bark[rng.choice([0,1,0,2])])
        o.data.materials.append(bark[3])
        for f in o.data.polygons[64:128]:f.material_index=1
    return base,(x+h*sin(bias),y,.806+h*cos(bias))
trunk,high=stalk(-.132,.003,2.18,.19,-.031)
_,low=stalk(.238,.124,1.454,.089,.092)
_,bud=stalk(.348,-.067,1.035,.051,.184)
eye=paint('Espresso',(.024,.009,.006),.174,coat=.6)
blush=paint('Rosy cheeks',(.91,.17,.106),.46)
white=paint('Dew',(.93,.96,1),emit=.85)
face=link('Smile',None,trunk,(0,0,.79))
face.rotation_euler.z=.091
for s in [-1,1]:
    pivot=link('Eyelid',None,face,(.085*s,-.158,0))
    ball(pivot,eye,(0,0,0),.039,(1,.857,1.28),'Eye')
    ball(pivot,white,(-.009,-.026,.018),.009)
    ball(pivot,white,(.009,-.029,-.009),.004)
    ball(face,blush,(.123*s,-.139,-.057),.033,(1,.63,.54),'Freckles').rotation_euler.z=s*.67
    for f,k in [(1,1),(57,1),(60,.069),(64,1),(138,1),(140,.08),(144,1),(181,1)]:
        pivot.scale.z=k;pivot.keyframe_insert('scale',frame=f)
wire(face,eye,[(x,-.178+x*x*2.7,-.071+12*x*x) for x in [i*.002 for i in range(-20,21)]],.009,'Smile')
# Folded, twisted lanceolate blades. Evaluate the centreline at the paper ties too.
greens=[]
for col in [(.128,.364,.021),(.076,.224,.017),(.255,.468,.034),(.38,.57,.046),(.044,.156,.016)]:
    m=paint('Yucca',col,.355,coat=.152,tooth=100)
    tree=m.node_tree;v=tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Fibres'
    tree.links.new(v.outputs[0],tree.nodes.get('Principled BSDF').inputs['Base Color'])
    greens.append((m,col))
def blade(base,a,L,w,bend,col,phase):
    mat,color=greens[col]
    D=V((sin(a),-cos(a),0));T=V((cos(a),sin(a),0))
    origin=V(base)
    verts=[];faces=[];colors=[]
    for i in range(41):
        u=i/40
        mid=origin+D*(L*(.122*u+.878*u**1.36)*sin(bend))+V((0,0,L*(u*cos(bend)+.33*sin(bend)*sin(pi*u))))+T*(.074*L*u*u*cos(phase))
        width=w*(.46+.76*sin(pi*u**.86))*(1-u**2.5)**.87
        twist=.72*u*sin(phase)+.22
        for j in range(13):
            v=(j-6)/6
            verts.append(mid+T*(v*width*cos(twist))+V((0,0,width*(v*sin(twist)+.386*abs(v)**1.5+.09*sin(u*8)*v)))-D*(abs(v)*width*.297))
            value=(.275+.845*sin(pi*.72*u))*(1.55 if j in (0,12) else 1.31 if j==6 else .91+.14*cos(j*2.3))
            colors.extend([*(q*value for q in color),1])
            k=i*13+j
            if i*j:faces.append((k-14,k-13,k,k-1))
    o=mesh('Sword leaf',root,verts,faces,mat)
    attr=o.data.color_attributes.new(name='Fibres',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',colors)
    o.shape_key_add(name='Still')
    key=o.shape_key_add(name='Breeze')
    for j,p in enumerate(key.data):
        u=(j//13)/40
        p.co+=V((.054,.02,.031*cos(a)))*(L*u*u)
    key.slider_min=-1
    for f in range(1,182,6):
        key.value=.69*sin(tau*(f-1)/180+phase)+.27*sin(3*tau*(f-1)/180+a)
        key.keyframe_insert('value',frame=f)
    return o
for base,scale,count in [(high,1,36),(low,.55,19),(bud,.338,14)]:
    for j in range(count):
        u=j/count
        a=j*2.399+.73
        bend=.053+1.67*u
        if cos(a)>.42:bend*=.83
        if scale==1 and sin(a)<-.35 and cos(a)>.3 and bend>1.16:bend-=.37
        blade(base,a,scale*rng.uniform(1.10,1.52),scale*rng.uniform(.064,.112),bend,rng.choice([0,2,3]) if u<.35 else rng.choice([0,1,4,0]),j*3.48)
thread=paint('Cotton',(.74,.518,.285),.77)
pencil=paint('Pencil',(.108,.047,.021),.78)
paper=[paint('Construction paper',c,.725,tooth=70) for c in [(1,.665,.038),(.474,.808,.059),(1,.329,.177),(.884,.197,.287),(.956,.269,.042),(.089,.458,.68),(.4,.69,.34),(.938,.616,.218),(.698,.412,.787)]]
def cut(parent,outline,m,fold=.016):
    vs=[(0,-fold,0)]+[(x,0,z) for x,z in outline]
    o=mesh('Folded paper',parent,vs,[(0,j+1,(j+1)%len(outline)+1) for j in range(len(outline))],m,False)
    o.modifiers.new('Card stock','SOLIDIFY').thickness=.006
    bevel(o,.002)
    return o
def tag(i,base,a,L,bend,hang,size,shape,tilt):
    leaf=blade(base,a,L,.078*L,bend,i%3,i*2.7)
    idx=30*13+6
    anchor=link('Cotton tie',None,root)
    for f in range(1,182,6):
        S.frame_set(f)
        anchor.location=leaf.evaluated_get(b.context.evaluated_depsgraph_get()).data.vertices[idx].co.copy()
        anchor.keyframe_insert('location',frame=f)
    wire(anchor,thread,[(0,0,0),(0,0,-hang)],.0033,'Thread')
    holder=link('Paper charm',None,anchor,(0,0,-hang))
    if shape=='star':
        path=[(sin(j*pi/5)*(.46 if j%2 else 1),cos(j*pi/5)*(.46 if j%2 else 1)) for j in range(10)]
    elif shape=='heart':
        path=[(sin(t)**3,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16) for t in (tau*j/40 for j in range(40))]
    elif shape=='flower':
        path=[(sin(t)*(.824+.16*cos(6*t)),cos(t)*(.824+.16*cos(6*t))) for t in (tau*j/48 for j in range(48))]
    elif shape=='diamond':path=[(0,1.14),(.87,0),(.01,-1.09),(-.86,0)]
    else:path=[(-.38,1),(.4,1),(.415,-1),(-.394,-1)]
    cut(holder,[(x*size,z*size) for x,z in path],paper[i])
    top=size*(.87 if shape!='heart' else .411)
    wire(holder,thread,[(0,0,0),(0,-.021,top),(0,.012,top+.033),(0,.018,0)],.003)
    ball(holder,pencil,(0,-.019,top),.008)
    if i in (1,2,6,8):
        for j in range(3):
            wire(holder,pencil,[(size*(k-8)/18,-.021,size*(.152-j*.172+.033*sin(k*2+j))) for k in range(17-j)],.0019,'Pencil marks')
    for f in range(1,182,6):
        t=tau*(f-1)/180
        anchor.rotation_euler.y=.056*sin(2*t+i)+.031*sin(3*t+i)
        holder.rotation_euler=(.046*cos(2*t+i),tilt+.046*sin(3*t+i),.34*cos(2*t+i))
        anchor.keyframe_insert('rotation_euler',frame=f);holder.keyframe_insert('rotation_euler',frame=f)
tag(0,high,-.62,1.553,1.38,.276,.193,'star',-.135)
tag(1,high,-1.262,1.55,1.585,.449,.163,'diamond',.104)
tag(2,high,-.776,1.454,1.608,.52,.139,'heart',-.14)
tag(3,high,.469,1.12,1.297,.35,.144,'tag',.13)
tag(4,high,.866,1.556,1.324,.373,.174,'diamond',.065)
tag(5,low,1.172,.923,1.555,.255,.141,'diamond',-.188)
tag(6,high,1.373,1.386,1.58,.529,.146,'heart',-.23)
tag(7,high,1.649,1.691,1.506,.431,.129,'tag',.086)
tag(8,low,.57,.621,1.605,.252,.098,'flower',.126)
for base,scale in [(high,1),(low,.55),(bud,.338)]:
    for j in range(10):
        blade((base[0],base[1],base[2]-.086),j*tau/10,.33*scale,.075*scale,1.14,1,j)
# Class label
card=link('Name card',None,root,(-.094,-.434,1.031))
card.rotation_euler=(.066,-.055,.046)
cream=paint('Recycled paper',(.946,.824,.636),.81,tooth=106)
cut(card,[(-.357,.166),(.351,.166),(.358,-.179),(-.349,-.178)],cream,0)
olive=paint('Olive ink',(.124,.24,.062),.73)
for i in [-1,1]:
    wire(card,olive,[(i*(.273+.028*sin(j*.135)),-.011,-.118+.009*j) for j in range(24)],.0026)
    ball(card,pencil,(i*.313,-.01,.126),.012)
    for k in range(4):
        ball(card,olive,(i*(.271+.028*sin(k*.57+.38)+(.013 if k%2 else -.013)),-.014,-.092+.048*k),.014,(.56,.225,1.58),'Laurel',14).rotation_euler.y=i*(.69 if k%2 else -.931)
font=b.data.curves.new('Pflanziska','FONT')
font.body='Pflanziska';font.align_x='CENTER';font.align_y='CENTER';font.size=.119;font.shear=.189
font.materials.append(pencil)
label=link('Name',font,card,(0,-.012,.011));label.rotation_euler.x=pi/2
S.frame_end=180;S.render.fps=30;S.frame_set(1)
# camera and studio
cam=link('Portrait',b.data.cameras.new('Portrait'),None,(0,-12,3.79))
cam.rotation_euler=(V((0,0,1.8))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=4.15;S.camera=cam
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
light((3,1.1,3.67),(1,.84,.452),625,2,.61)
light((-2.3,1.67,3.45),(.525,.765,1),458,2,.42)
light((1.65,-4,2.81),(1,.758,.64),65,1.33,.69)
S.render.engine='CYCLES';S.cycles.samples=int(os.getenv('SAMPLES','3'))
S.cycles.max_bounces=4;S.cycles.use_denoising=False;S.cycles.sample_clamp_indirect=3
S.render.resolution_x=S.render.resolution_y=int(os.getenv('SIZE','512'))
S.render.resolution_percentage=100
S.view_settings.look='AgX - Medium High Contrast'
S.render.filepath=os.getenv('OUT','/tmp/plant.png')
if os.getenv('MASTER'):
    destination=S.render.filepath
    S.render.filepath='//Pflanziska.png'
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
