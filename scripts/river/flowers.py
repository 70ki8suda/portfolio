"""Build meadow.json offline. Use a private Python 3.11 environment in .dream-loop
with bpy 4.2.0, procfunc 0.37.1, numpy 1.26.4 and fast-simplification 0.2.0.
Place Princeton's BSD-3-Clause flower.py in that folder from
https://github.com/princeton-vl/infinigen/blob/3a33ea7191a9cece395eb572ee6136643b3c2a80/src/infinigen2/objects/flower.py
"""

from pathlib import Path
import json
import sys

import bpy
import fast_simplification
import numpy as np

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / ".dream-loop"))
from flower import flower


def head(dims, angle, curl):
    mesh = (
        flower(
            center_rad=0.022,
            petal_dims=dims,
            seed_size=0.003,
            min_petal_angle=-0.10,
            max_petal_angle=angle,
            wrinkle=0.004,
            curl=curl,
        )
        .mesh.item()
        .data
    )
    mesh.calc_loop_triangles()
    xyz = np.array([v.co for v in mesh.vertices], dtype=np.float64)
    result = []
    for material, budget in [(1, 82), (2, 315)]:
        indices = np.array(
            [t.vertices for t in mesh.loop_triangles if t.material_index == material],
            dtype=np.int32,
        )
        # Keep the central disc separate so reducing the mesh cannot mix pigments.
        used, compact = np.unique(indices, return_inverse=True)
        v, f = fast_simplification.simplify(
            xyz[used], compact.reshape(-1, 3).astype(np.int32), target_count=budget
        )
        assert len(f) > 0 and np.isfinite(v).all()
        result.append(
            dict(
                vertices=(v * 10000).round().astype(int).flatten().tolist(),
                faces=f.flatten().tolist(),
            )
        )
    return result


meadow = [
    head((0.08, 0.011, 0.052), 0.37, 0.12),
    head((0.075, 0.019, 0.082), 0.87, 0.31),
]
(root / "experiments/river/meadow.json").write_text(
    json.dumps(meadow, separators=(",", ":")) + "\n"
)
print([[len(part["faces"]) // 3 for part in h] for h in meadow])
