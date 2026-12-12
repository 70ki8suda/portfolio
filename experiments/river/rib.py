"""Blender --background --factory-startup --python experiments/river/rib.py"""
import bpy, math, json, pathlib
from mathutils import Vector

# One shared trunk, a long canopy cantilever and two shorter side braces.
# Coordinates are exported in the promenade's Y-up frame.
vertices, faces = [], []
def sweep(points, radius):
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
            vertices.append(c + (normal*math.cos(a)+binormal*math.sin(a)*.82)*radius(t))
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
mesh=bpy.data.meshes.new('Canopy')
mesh.from_pydata(vertices,[],faces)
mesh.calc_loop_triangles()
pathlib.Path(__file__).with_name('rib.json').write_text(json.dumps(dict(
    xyz=[round(v,5) for p in mesh.vertices for v in p.co],
    indices=[v for f in mesh.loop_triangles for v in f.vertices]),separators=(',',':')))
