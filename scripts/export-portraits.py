"""blender -b <studio.blend> -P scripts/export-portraits.py -- /tmp/name.glb"""
import bpy as b, sys
s=b.context.scene
s.frame_set(1)
for obj in list(s.objects):
    if obj.type in ('LIGHT','CAMERA') or obj.name=='Infinity':
        b.data.objects.remove(obj,do_unlink=True)
    elif obj.type=='CURVE':
        obj.data.bevel_resolution=1
        if obj.name.startswith(('Over under','Warp','Twisted')):obj.data.bevel_resolution=0
    elif obj.type=='MESH' and obj.modifiers and not obj.data.shape_keys:
        b.context.view_layer.objects.active=obj
        for mod in list(obj.modifiers):b.ops.object.modifier_apply(modifier=mod.name)
# Batch rigid surfaces in each joint's local frame.
b.ops.object.select_all(action='DESELECT')
for o in s.objects:
    if o.type in ('CURVE','FONT'):o.select_set(True);b.context.view_layer.objects.active=o
b.ops.object.convert(target='MESH')
b.ops.object.select_all(action='DESELECT')
sets={}
for o in list(s.objects):
    if o.type!='MESH' or o.data.shape_keys or o.name.startswith(('Smiling','Eye','Smile','Drifting','Orbital')):continue
    parent=o.parent
    while parent and not parent.name.startswith(('ORBIT','Helmet pivot','Shoulder gimbal','Spring antenna','Pflanziska','Cotton tie','Paper charm','Eyelid','EMBER')):
        parent=parent.parent
    sets.setdefault(parent,[]).append(o)
for parent,parts in sets.items():
    anchor=b.data.objects.new('Batch',b.data.meshes.new('Batch'))
    s.collection.objects.link(anchor)
    anchor.parent=parent
    b.context.view_layer.update()
    anchor.select_set(True)
    for o in parts:o.select_set(True)
    b.context.view_layer.objects.active=anchor
    b.ops.object.join()
    b.ops.object.select_all(action='DESELECT')
for mat in b.data.materials:
    if not mat.use_nodes:continue
    nodes=mat.node_tree.nodes
    p=nodes.get('Principled BSDF')
    if not p:continue
    for edge in list(p.inputs['Normal'].links):mat.node_tree.links.remove(edge)
    if p.inputs['Base Color'].is_linked:
        for edge in list(p.inputs['Emission Color'].links):mat.node_tree.links.remove(edge)
        p.inputs['Emission Color'].default_value=(0,0,0,1)
        p.inputs['Base Color'].default_value=(1,1,1,1)
# Preserve each animated tie's actual path so it follows its leaf after simplification.
ties=[o for o in s.objects if o.name.startswith('Cotton tie')]
for o in ties:
    o['path']=[v for f in range(1,182,6) for _ in [s.frame_set(f)] for v in (o.location.x,o.location.z,-o.location.y)]
s.frame_set(1)
b.ops.export_scene.gltf(export_extras=True,filepath=sys.argv[-1],export_format='GLB',export_animations=False,export_morph=True,export_morph_normal=False,export_apply=False,export_vertex_color='ACTIVE')
# Keep animation pivots, let gltfpack batch unnamed rigid parts.
import json,struct
path=sys.argv[-1]
data=open(path,'rb').read()
size=struct.unpack_from('<I',data,12)[0]
model=json.loads(data[20:20+size])
for node in model['nodes']:
    if not node.get('name','').startswith(('ORBIT','Helmet pivot','Shoulder gimbal','Spring antenna','Smiling crescent','EMBER','Eye','Catchlight','Drifting cinder','Smile','Orbital path','Pflanziska','Sword leaf','Cotton tie','Paper charm')):
        node.pop('name',None)
chunk=json.dumps(model).encode()
chunk+=b' '*(-len(chunk)%4)
open(path,'wb').write(data[:8]+struct.pack('<II',len(data)+len(chunk)-size,len(chunk))+data[16:20]+chunk+data[20+size:])
