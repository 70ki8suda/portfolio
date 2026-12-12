"""Blender --background --factory-startup --python experiments/river/rib.py"""
import bpy, math, json, pathlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree

# One shared trunk, a long canopy cantilever and two pairs of side braces.
# Coordinates are exported in the promenade's Y-up frame.
vertices, faces = [], []
def sweep(points, radius, aspect=.82, start=0):
    base = len(vertices)
    count = 64
    sides = 20
    p, q, r, s = map(Vector, points)
    for i in range(count+1):
        t = start+(1-start)*i/count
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
# The foot forks around a slender oculus. Join opposite halves at the
# ends and flare out toward the cantilever, leaving a clear sightline.
for side in [-1,1]:
    base=len(vertices)
    for i in range(97):
        a=math.pi*i/96
        t=-math.cos(a)
        y=2.22+1.91*t
        x=6.95+side*(.392+.056*t)*math.sin(a)**.79
        width=.168+.126*t**6+.036*t
        for j in range(24):
            b=math.tau*j/24
            def oval(v):
                return math.copysign(abs(v)**.76,v)
            vertices.append(Vector((x+width*oval(math.cos(b)),y,
                                    (.247+.062*t**4)*oval(math.sin(b)))))
            if i:
                k=base+i*24+j
                m=base+i*24+(j+1)%24
                faces.append((k-24,k,m,m-24))
    faces.append(tuple(range(base,base+24)))
    end=base+96*24
    faces.append(tuple(reversed(range(end,end+24))))
sweep([(6.95,-.05,0),(6.95,.3,0),(6.95,.38,0),(6.95,.71,0)],
      lambda t:.463-.035*t-.388*t**5,.72)
# Fill the crown of the oculus with a rounded reveal. Grow the
# cantilever out of the forward stile without exposing a cut end.
sweep([(6.95,3.71,0),(6.95,3.93,0),(6.95,4.18,0),(6.86,4.43,0)],
      lambda t:.33*math.sin(t*math.pi)**.56+.012,.81)
def cantilever(t):
    fade=min(1.,max(0.,(t-.235)/.164))
    return (.115+.28*(1-t)+.14*math.exp(-((t-.4)/.2)**2))*(.13+.87*fade*fade*(3-2*fade))
sweep([(6.95,-.05,0),(6.95,5.65,0),(6.45,6.06,0),(-.32,6.06,0)],
      cantilever,start=.235)
for side in [-1,1]:
    sweep([(7.25,3.29,0),(7.21,5.33,.15*side),(6.55,5.95,1.42*side),(6.34,6.06,3.55*side)],
          lambda t:(.13+.139*(1-t))*min(1.,.46+2.45*t))
    sweep([(6.57,3.13,0),(6.52,5.42,.55*side),(5.21,6,2.27*side),(2.45,6.04,3.5*side)],
          lambda t:(.083+.139*(1-t)**2)*min(1.,.48+2.61*t), 1)
mesh=bpy.data.meshes.new('Canopy')
mesh.from_pydata(vertices,[],faces)
# Fuse the sweeps before shading so the branch roots form a single casting.
obj=bpy.data.objects.new("Arcade support", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
mesh.remesh_voxel_size=.022
bpy.ops.object.voxel_remesh()
smooth=obj.modifiers.new("Fillet", "SMOOTH")
smooth.factor=.77
smooth.iterations=21
bpy.ops.object.modifier_apply(modifier=smooth.name)
reduce=obj.modifiers.new("Web", "DECIMATE")
reduce.ratio=min(1., 10800/sum(len(f.vertices)-2 for f in obj.data.polygons))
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
