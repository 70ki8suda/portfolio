"""Blender --background --factory-startup --python experiments/river/rib.py"""
import bpy, math, json, pathlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree

# One shared trunk, a long canopy cantilever and two pairs of side braces.
# Coordinates are exported in the promenade's Y-up frame.
vertices, faces = [], []
def sweep(points, radius, aspect=.82):
    base = len(vertices)
    count = 64
    sides = 20
    p, q, r, s = map(Vector, points)
    for i in range(count+1):
        t = i/count
        u = 1-t
        c = p*u**3 + q*(3*u*u*t) + r*(3*u*t*t) + s*t**3
        tangent = ((q-p)*u*u+(r-q)*(2*u*t)+(s-r)*t*t).normalized()
        normal = tangent.cross(Vector((0,0,1))).normalized()
        binormal = normal.cross(tangent)
        for j in range(sides):
            a = j*math.tau/sides
            vertices.append(c + (normal*math.cos(a)+binormal*math.sin(a)*aspect)*radius(t))
            if i:
                k=base+i*sides+j
                m=base+i*sides+(j+1)%sides
                faces.append((k-sides,k,m,m-sides))
    faces.append(tuple(range(base,base+sides)))
    end=base+count*sides
    faces.append(tuple(reversed(range(end,end+sides))))
sweep([(6.95,-.05,0),(6.95,5.65,0),(6.45,6.06,0),(-.32,6.06,0)],
      lambda t:.115+.28*(1-t)+.14*math.exp(-((t-.4)/.2)**2))
for side in [-1,1]:
    sweep([(6.93,1.8,0),(6.93,5,.04*side),(6.55,5.95,1.42*side),(6.34,6.06,3.55*side)],
          lambda t:.13+.18*(1-t))
    sweep([(6.91,1.16,0),(6.72,4.9,.21*side),(5.21,6,2.27*side),(2.45,6.04,3.5*side)],
          lambda t:.083+.155*(1-t)**2, 1)
mesh=bpy.data.meshes.new('Canopy')
mesh.from_pydata(vertices,[],faces)
# Fuse the five sweeps before shading so the branch roots form a single casting.
obj=bpy.data.objects.new("Arcade support", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
mesh.remesh_voxel_size=.022
bpy.ops.object.voxel_remesh()
smooth=obj.modifiers.new("Fillet", "SMOOTH")
smooth.factor=.77
smooth.iterations=12
bpy.ops.object.modifier_apply(modifier=smooth.name)
reduce=obj.modifiers.new("Web", "DECIMATE")
reduce.ratio=min(1., 9400/sum(len(f.vertices)-2 for f in obj.data.polygons))
bpy.ops.object.modifier_apply(modifier=reduce.name)
mesh=obj.data
mesh.calc_loop_triangles()

# Bake local contact shading inside the forks only, shared by every instance.
tree=BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
samples=[]
for i in range(48):
    r=math.sqrt((i+.5)/48)
    samples.append(Vector((math.cos(i*2.39996)*r,math.sin(i*2.39996)*r,math.sqrt(1-r*r))))
ao=[]
for v in mesh.vertices:
    frame=v.normal.to_track_quat('Z','Y')
    occlusion=0
    for ray in samples:
        distance=tree.ray_cast(v.co+.005*v.normal,frame@ray,1.1)[3]
        if distance is not None:
            occlusion+=(1-distance/1.1)**2
    ao.append(round(255*max(.27,1-1.45*occlusion/len(samples))))
pathlib.Path(__file__).with_name('rib.json').write_text(json.dumps(dict(
    xyz=[round(v,5) for p in mesh.vertices for v in p.co],ao=ao,
    indices=[v for f in mesh.loop_triangles for v in f.vertices]),separators=(',',':')))
