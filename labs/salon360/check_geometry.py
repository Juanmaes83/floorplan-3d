"""Run inside Blender. Only generated GLBs enter this geometry check."""
import bpy
import runpy
import subprocess
import tempfile
from pathlib import Path
from mathutils import Vector

camera = runpy.run_path(str(Path(__file__).with_name('bench_camera.py')))
CLEARANCE, select_eye = camera['CLEARANCE'], camera['select_eye']


def inspect(path, expected_eye, width, depth, height):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(path))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    eye = select_eye(scene, deps, 'floor')
    assert eye is not None and (eye-expected_eye).length < 1e-4
    assert select_eye(scene, deps, 'missing') is None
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
    # A low table blocks the standing footprint even when below the lens.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(eye.x,eye.y,.35))
    table = bpy.context.object
    table.dimensions = (.8,.8,.7)
    bpy.context.view_layer.update()
    shifted = select_eye(scene,deps,'floor')
    assert shifted is not None and max(abs(shifted[i]-eye[i]) for i in (0,1)) >= .4+CLEARANCE-1e-5
    assert abs(shifted.z-eye.z)<1e-5
    table.dimensions = (width,depth,.7)
    bpy.context.view_layer.update()
    assert select_eye(scene,deps,'floor') is None
    # Check floor-relative height and overhead clearance.
    bpy.data.objects.remove(table, do_unlink=True)
    for obj in scene.objects:
        if obj.parent is None:
            obj.location.z += 3
    bpy.context.view_layer.update()
    upper = select_eye(scene,deps,'floor')
    assert upper and (upper-eye-Vector((0,0,3))).length < 1e-4
    bpy.ops.mesh.primitive_cube_add(size=1, location=(eye.x,eye.y,upper.z+.25))
    bpy.context.object.dimensions = (width,depth,.1)
    bpy.context.view_layer.update()
    assert select_eye(scene,deps,'floor') is None
    return geometry, colors, tuple(shifted)


with tempfile.TemporaryDirectory() as output:
    script = Path(__file__).resolve().with_name('geometry_samples.mjs')
    subprocess.run(['node',script],cwd=output,check=True,timeout=30)
    for name,eye,w,d,h in [('narrow',(8,-6,1.52),2.4,5,2.6),('wide',(-7,4,1.52),6,3.8,3.2)]:
        a,b = [inspect(Path(output)/f'{name}-{finish}.glb',Vector(eye),w,d,h)
               for finish in ('light','dark')]
        assert a[0] == b[0]
        assert {k for k in a[1] if a[1][k]!=b[1][k]} == {'floor'}
        assert a[2] == b[2]
        print('PASS',name,'centre',eye,'table',a[2],'blocked room refused')
