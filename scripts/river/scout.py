"""Build the photo route from the static city (Three.js ?export -> Blender).

From the repo root, use AnyScene at revision 88c1daf in .dream-loop/anyscene
(https://github.com/apekshik/anyscene), then run
blender -b output/river/RiverSeats.blend --python-exit-code 1 -P scripts/river/scout.py
node scripts/river/inspect.mjs .dream-loop/before
Repeat the node command with a new output folder after each visual change.
"""

import json
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.abspath(".dream-loop/anyscene/camera"))
import camrig

shot = dict(
    name="meadow",
    frames=145,
    lens=15.59,
    sensor=36,
    ease="inout",
    move="push_in",
    keys=[
        dict(t=0, pos=[1.15, 5.96, 1.62], aim=[-2.11, 15.96, 2.74]),
        dict(t=0.48, pos=[-0.25, 8.02, 1.62], aim=[-5.75, 12.0, 1.74]),
        dict(t=1, pos=[-1.58, 10.22, 1.62], aim=[-2.85, 10.6, 0.68]),
    ],
)
cam = camrig.build(shot)
s = bpy.context.scene
s.camera = cam
s.frame_end = shot["frames"]
s.render.fps = 24
s.render.resolution_x, s.render.resolution_y = 1152, 648
s.render.resolution_percentage = 100
frames = []
for frame in range(1, s.frame_end + 1):
    s.frame_set(frame)
    m = cam.matrix_world
    loc = m.translation
    d = -m.col[2].xyz
    frames.append(
        dict(
            eye=[loc.x, loc.z, -loc.y],
            direction=[d.x, d.z, -d.y],
            fov=math.degrees(2 * math.atan(36 * 0.5625 / (2 * cam.data.lens))),
        )
    )
s.frame_set(1)
with open(".dream-loop/path.json", "w") as stream:
    json.dump(frames, stream)

bpy.ops.wm.save_as_mainfile(
    filepath=os.path.abspath("output/river/RiverScout.blend"), compress=True
)
