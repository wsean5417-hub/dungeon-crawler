"""python look3.py out.png beast ... : quick look at a sculpt from three sides, clay only"""
import bpy,sys,numpy as np,math
from mathutils import Vector
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
out,name=sys.argv[1:3]; d=np.load(f'ten/{name}.npz'); sc=bpy.context.scene
C=dict(pole=(.5,.4,.3),dark=(0,0,0),cloth=(.25,.42,.38),veil=(.5,.48,.6),flesh=(.30,.27,.20),hair=(.03,.025,.03),gold=(.7,.45,.12),iron=(.08,.08,.08),flame=(1,.8,.3),steel=(.45,.46,.48),mail=(.12,.12,.13),tabard=(.10,.18,.35),leather=(.12,.06,.03),wood=(.3,.18,.08),trim=(.3,.27,.22),hide=(.20,.07,.06) if name!='crawler' else (.03,.09,.075),bone=(.62,.50,.33),shell=(.05,.045,.05),eye=(1,.6,.1))
for k in C:
    if k+'_v' not in d: continue
    v,f=d[k+'_v'],d[k+'_f']; v=v[:,[0,2,1]]*[1,-1,1]
    for j,a in enumerate((-.6,.9,2.6)):
        me=bpy.data.meshes.new(k); c,s=math.cos(a-1.57),math.sin(a-1.57); R=np.array([[c,-s,0],[s,c,0],[0,0,1]]); me.from_pydata((v@R.T+[j*1.75,0,0]).tolist(),[],f.tolist()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=bpy.data.objects.new(k,me); sc.collection.objects.link(o)
        m=bpy.data.materials.new(k); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*C[k],1); p.inputs['Roughness'].default_value=.42; p.inputs['Metallic'].default_value=.9 if k in('steel','gold','trim') else 0; me.materials.append(m)
for loc,e,c in (((-2,-5,5),420,(1,.95,.9)),((6,2,4),500,(.6,.8,1)),((2,-4,.3),60,(1,1,1))):
    L=bpy.data.lights.new('l','AREA'); L.energy=e; L.size=2.5; L.color=c; o=bpy.data.objects.new('l',L); o.location=loc; o.rotation_euler=(Vector((1.75,0,.7))-o.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=30)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(1.75,-7,1.9 if name!='crawler' else 2.6); co.rotation_euler=(Vector((1.75,0,.72 if name!='crawler' else .45))-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=48
r=sc.render; r.engine='CYCLES'; r.resolution_x,r.resolution_y=1500,560; r.filepath=out; sc.cycles.samples=14; sc.cycles.use_denoising=True; sc.cycles.max_bounces=3; sc.view_settings.view_transform='AgX'; bpy.ops.render.render(write_still=True)
