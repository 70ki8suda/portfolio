"""Export with ?export, then blender -b --factory-startup -P experiments/river/bake.py -- path/to/RiverGardens.glb"""
from math import sin, cos, sqrt
from pathlib import Path
import struct
import sys
import zlib

import bpy
from mathutils.bvhtree import BVHTree

source = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
bpy.context.view_layer.update()

# Trace only static geometry near the promenade. Transparent foliage cards would
# otherwise cast solid square shadows. Ground cover still has real grass and soil.
vertices, triangles = [], []
for obj in bpy.context.scene.objects:
    if obj.type != "MESH" or len(obj.data.vertices) <= 4:
        continue
    world = obj.matrix_world
    if not -6 < world.translation.x < 13 or world.translation.z < 0:
        continue
    base = len(vertices)
    vertices.extend(world @ v.co for v in obj.data.vertices)
    triangles.extend(tuple(base + j for j in f.vertices) for f in obj.data.loop_triangles)

tree = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)
width, height = 160, 1525
rays = []
for i in range(40):
    r = sqrt((i + .5) / 40)
    rays.append((cos(i * 2.39996)*r, sin(i * 2.39996)*r, sqrt(1-r*r)))

# Three Y-up becomes Blender Z-up. PNG scanlines start at the north end.
scanlines = bytearray()
for row in range(height):
    scanlines.append(0)
    y = 91 - (row + .5) * 122 / height
    for col in range(width):
        point = (-4.8 + (col + .5) * 12.8 / width, y, .014)
        blocked = 0
        for direction in rays:
            d = tree.ray_cast(point, direction, 9)[3]
            if d is not None:
                blocked += (1 - d/9) / (1 + d*.4)
        scanlines.append(round(255 * max(.105, 1 - 1.74 * blocked/len(rays))))

# Linear single-channel texture, independent of Blender's view transform.
def chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

header = struct.pack('>IIBBBBB', width, height, 8, 0, 0, 0, 0)
Path(__file__).with_name('shade.png').write_bytes(
    b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) +
    chunk(b'IDAT', zlib.compress(scanlines, 9)) + chunk(b'IEND', b''))
print('Bake', len(triangles), 'triangles', width * height * len(rays), 'rays')
