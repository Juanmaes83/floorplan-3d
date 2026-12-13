"""Run inside Blender. Only generated GLBs enter this geometry check."""
import bpy
import subprocess
import tempfile
from pathlib import Path
from mathutils import Vector


def inspect(path, eye, width, depth, height):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(path))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    geometry, colors = {}, {}
    for obj in scene.objects:
        if obj.type != 'MESH':
            continue
        key = obj['rubik_id']
        assert key not in geometry
        geometry[key] = [tuple(obj.matrix_world @ v.co) for v in obj.data.vertices]
        colors[key] = tuple(obj.active_material.diffuse_color)
    assert len(geometry) == 6
    # OP-10 Y-up to Blender Z-up: (x,y,z) becomes (x,-z,y).
    for axis, distances in enumerate([(width/2,width/2),(depth/2,depth/2),(eye.z,height-eye.z)]):
        for sign, expected in zip((-1,1),distances):
            direction = Vector((0,0,0))
            direction[axis] = sign
            hit, point, _, _, obj, _ = scene.ray_cast(deps,eye,direction)
            assert hit and abs((point-eye).length-expected)<1e-4, (axis,sign,point)
            if axis == 2:
                assert obj['rubik_id'] == ('floor' if sign < 0 else 'ceiling')
    # The original pilot camera would miss both synthetic rooms.
    assert not scene.ray_cast(deps,Vector((.45,-2.62,1.52)),Vector((0,0,-1)))[0]
    return geometry, colors


with tempfile.TemporaryDirectory() as output:
    script = Path(__file__).resolve().with_name('geometry_samples.mjs')
    subprocess.run(['node',script],cwd=output,check=True,timeout=30)
    for name,eye,w,d,h in [('narrow',(8,-6,1.52),2.4,5,2.6),('wide',(-7,4,1.52),6,3.8,3.2)]:
        a,b = [inspect(Path(output)/f'{name}-{finish}.glb',Vector(eye),w,d,h)
               for finish in ('light','dark')]
        assert a[0] == b[0]
        assert {k for k in a[1] if a[1][k]!=b[1][k]} == {'floor'}
        print('PASS', name, eye, 'six distances, fixed vertices, floor color only')
