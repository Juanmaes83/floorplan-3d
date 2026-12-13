"""Check only the reviewed, furnished OP-10 demo. Do not start a render."""
import bpy
import math
import hashlib
import runpy
import sys
import tempfile
from pathlib import Path
from mathutils import Vector

here = Path(__file__).resolve().parent
pilot = runpy.run_path(str(here / 'pilot_files.py'))
camera = runpy.run_path(str(here / 'bench_camera.py'))



def check(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(path))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    room = 'rom_living'
    eye = camera['select_eye'](scene, deps, room)
    assert eye is not None, 'No valid eye in furnished room'
    hit, point, _, _, floor, _ = scene.ray_cast(deps, eye, Vector((0,0,-1)))
    assert hit and floor.get('rubik_id') == room and floor.get('rubik_role') == 'room'
    assert abs(eye.z - point.z - camera['EYE_HEIGHT']) < 1e-4
    assert floor.data.uv_layers.active
    images = [node.image for node in floor.active_material.node_tree.nodes
              if node.type == 'TEX_IMAGE' and node.image and node.image.packed_file]
    assert images, 'Missing embedded texture on selected floor'
    textures = sorted(hashlib.sha256(im.packed_file.data).hexdigest() for im in images)
    distances = []
    for degree in range(360):
        angle = math.radians(degree)
        direction = Vector((math.cos(angle),math.sin(angle),0))
        hit, point, _, _, _, _ = scene.ray_cast(deps,eye,direction)
        if hit:
            assert (point-eye).length >= camera['CLEARANCE']
        distances.append((point-eye).length if hit else None)
    return eye, textures, distances


if __name__ == '__main__':
    source, = sys.argv[sys.argv.index('--')+1:]
    with tempfile.TemporaryDirectory() as tmp:
        private = Path(tmp)/'approved'
        pilot['reviewed'](Path(source), private)
        a, b = [check(private/f'salon-{wood}.glb') for wood in pilot['WOODS']]
        assert (a[0]-b[0]).length < 1e-4
        assert a[1] != b[1], 'The two floor texture sets are identical'
        assert a[2] == b[2], 'Horizontal intersections changed between finishes'
        hits = [value for value in a[2] if value is not None]
        assert hits
        print('PASS furnished room, same camera, different embedded textures, rays',len(hits),'nearest',min(hits))
