"""Local synthetic project export and Blender checks. No external inputs."""
import bpy
import math
import json
import os
import runpy
import subprocess
import tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
sample = runpy.run_path(str(here/'check_sample_camera.py'))
def preview(eye, target):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 4
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.65,.72,.82)
    bpy.ops.object.light_add(type='AREA',location=(0,0,2.45))
    light = bpy.context.object.data
    light.energy, light.size = 95, 1.8
    bpy.ops.object.camera_add(location=eye,rotation=(math.pi/2,0,0))
    scene.camera = bpy.context.object
    scene.camera.data.type = 'PANO'
    scene.camera.data.panorama_type = 'EQUIRECTANGULAR'
    scene.render.resolution_x, scene.render.resolution_y = (1536,768) if swatch else (768,384)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = str(target)
    assert 'FINISHED' in bpy.ops.render.render(write_still=True)


def floor_profile(eye, floor):
    # Reproduce the client projection. The central 80% of the height excludes
    # most UI, but the client pixel check below remains an independent gate.
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    scores = []
    for steps in range(5,12):
        pitch = -.36 - steps/10
        c,s = math.cos(pitch),math.sin(pitch)
        coverage = []
        for width,height in [(1280,720),(390,844),(844,390)]:
            for yaw in (-1.42, 1.75+2*math.pi*133/600):
                for sign in (-1,1):
                    visible = 0
                    for i in range(12):
                        x = sign*(i+.5)/12*width/height
                        for j in range(16):
                            y = ((j+.5)/8-1)*.8
                            f = 1.3*c-y*s
                            direction = (x*math.cos(yaw)+f*math.sin(yaw),
                                         f*math.cos(yaw)-x*math.sin(yaw), y*c+1.3*s)
                            hit, _, _, _, obj, _ = scene.ray_cast(deps,eye,direction)
                            visible += int(hit and obj==floor)
                    coverage.append(visible)
        scores.append(min(coverage))
    return scores


shots = os.getenv('P12_BENCH_SHOTS')
if shots:
    shots = Path(shots).resolve()
    shots.mkdir(exist_ok=False)

with tempfile.TemporaryDirectory() as output:
    subprocess.run(['node',here/'furnished.cjs'],cwd=output,check=True,timeout=150)
    narrow = os.getenv('P12_NARROW') == '1'
    projects = [('prj_narrow',2.64)] if narrow else [('prj_compact',5.76),('prj_wide',7.36)]
    swatch = os.getenv('P12_SWATCH')=='1'
    if swatch:
        assert narrow
        projects = [('prj_swatch',2.64)]
    for project, width in projects:
        pair = []
        profiles = []
        for finish in ['mat_wood','mat_walnut']:
            pair.append(sample['check'](Path(output)/f'{project}-{finish}.glb'))
            if swatch:
                digest = (Path(output)/f'{project}-{finish}.sha256').read_text()
                assert digest in pair[-1][1]
                print('CHECK texture',digest)
            meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
            floor, = [o for o in meshes if o.get('rubik_role')=='room' and o.get('rubik_id')=='rom_living']
            left,right = sample['camera']['bounds'](floor)[0]
            if os.getenv('P12_PROFILE_OUT'):
                profiles.append(floor_profile(pair[-1][0],floor))
            if narrow:
                scene = bpy.context.scene
                deps = bpy.context.evaluated_depsgraph_get()
                hit, pos, _, _, obj, _ = scene.ray_cast(deps,pair[-1][0],(0,0,1))
                assert hit and obj.get('rubik_role')=='fixture' and pos.z>2.5
                ceiling, = [o for o in meshes if o.get('rubik_role')=='ceiling' and o.get('rubik_id')=='rom_living']
                for x in (-1.20,1.20):
                    for y in (-2.70,2.70):
                        hit, pos, _, _, obj, _ = scene.ray_cast(deps,(x,y,1.52),(0,0,1))
                        print('CHECK ceiling',pos,obj and obj.get('rubik_role'))
                        assert hit and obj==ceiling and abs(pos.z-2.6)<.01
                for loop in floor.data.loops:
                    v = floor.matrix_world @ floor.data.vertices[loop.vertex_index].co
                    uv = floor.data.uv_layers.active.data[loop.index].uv
                    dx,dy = (.90,.45) if swatch else (1.80,.36)
                    assert abs(v.x-uv.x*dx)<1e-4 and abs(v.y-uv.y*dy)<1e-4
                print('CHECK UVS',len(floor.data.loops))
            if shots:
                preview(pair[-1][0],shots/f'{project}-{finish}.png')
            assert abs(right-left-width)<1e-4
            assert {'obj_bed-01','obj_sofa-01'} <= {o.get('rubik_id') for o in meshes}
        a,b = pair
        assert (a[0]-b[0]).length < 1e-4 and a[1]!=b[1] and a[2]==b[2]
        # Both plans are centred. The south wall runs east to west.
        # Entrance starts 1 m from the outside east corner and spans 0.9 m.
        east = width/2 + .12
        gaps = [math.radians(i) for i,distance in enumerate(a[2]) if distance is None]
        assert gaps and all(math.sin(angle)<0 for angle in gaps)
        south = -3 if narrow else -2
        crossings = [a[0].x + (south-a[0].y)*math.cos(angle)/math.sin(angle) for angle in gaps]
        print('CHECK entrance',project,min(crossings),max(crossings),east-1.9,east-1)
        assert all(east-1.9 <= x <= east-1 for x in crossings)
        if profiles:
            assert profiles[0]==profiles[1] and max(profiles[0])>0
            print('CHECK profile',project,profiles[0])
            dest = Path(os.environ['P12_PROFILE_OUT']) / (project+'.json')
            with dest.open('x') as out:
                json.dump(profiles[0],out)
        print('PASS',project,tuple(a[0]),'rays without hit',a[2].count(None))
