"""Only launched by project_worker on two internally generated OP-10 files."""
import bpy
import hashlib
import json
import math
import runpy
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
camera = runpy.run_path(str(here/'bench_camera.py'))
manifest = json.loads(Path('pair.json').read_text())
room = manifest['room']


def focus(scene, deps, eye, floor):
    # Evaluate both halves of the comparison at desktop and mobile aspect ratios.
    # Start near the horizon and use a steeper pitch only for constrained views.
    best = None
    for pitch in (-.72,-.92,-1.12,-1.32):
        c,s = math.cos(pitch),math.sin(pitch)
        for i in range(24):
            yaw = i*math.pi/12
            cy,sy = math.cos(yaw),math.sin(yaw)
            counts = []
            for aspect in (390/844,1280/720,844/390):
                for sign in (-1,1):
                    count = 0
                    for col in range(6):
                        x = sign*aspect*(col+.5)/6
                        for row in range(8):
                            y = .72-(row+.5)*1.32/8
                            f = 1.3*c-y*s
                            direction=(x*cy+f*sy,f*cy-x*sy,y*c+1.3*s)
                            hit, _, _, _, obj, _ = scene.ray_cast(deps,eye,direction)
                            count += int(hit and obj==floor)
                    counts.append(count)
            score=(min(counts),sum(counts),pitch,-i)
            if best is None or score>best[0]:
                best=(score,dict(yaw=yaw,pitch=pitch,minHits=min(counts)))
        if best[0][0]>=20:
            break
    if best[0][0]<14:
        raise ValueError('Floor not visible enough on both sides')
    return best[1]


def layout(preset, expected):
    src = Path(preset+'.glb')
    if hashlib.sha256(src.read_bytes()).hexdigest() != expected:
        raise ValueError('Capture changed')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(src.resolve()))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    eye = camera['select_eye'](scene, deps, room)
    if eye is None:
        raise ValueError('No safe camera in requested room')
    hit, _, _, _, floor, _ = scene.ray_cast(deps,eye,(0,0,-1))
    if not hit or floor.get('rubik_id')!=room or not floor.data.uv_layers.active:
        raise ValueError('No textured floor')
    images = [hashlib.sha256(n.image.packed_file.data).hexdigest()
              for n in floor.active_material.node_tree.nodes
              if n.type=='TEX_IMAGE' and n.image and n.image.packed_file]
    if not images:
        raise ValueError('Missing floor texture')
    distances = []
    for degree in range(360):
        angle = math.radians(degree)
        hit, p, _, _, _, _ = scene.ray_cast(deps, eye, (math.cos(angle),math.sin(angle),0))
        distances.append(round((p-eye).length,5) if hit else None)
    if distances.count(None)>90 or min(d for d in distances if d is not None)<camera['CLEARANCE']:
        raise ValueError('Exposed or obstructed camera')
    hit, top, _, _, obj, _ = scene.ray_cast(deps,eye,(0,0,1))
    if not hit or obj.get('rubik_role') not in ('ceiling','fixture') or top.z-eye.z<.4:
        raise ValueError('Check ceiling and fixture clearance')
    return dict(focus=focus(scene,deps,eye,floor),eye=list(eye),lightZ=top.z-.14,missing=distances.count(None),
                rays=hashlib.sha256(json.dumps(distances).encode()).hexdigest()),images


def render(preset, pose):
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    prefs=bpy.context.preferences.addons['cycles'].preferences
    if 'OPTIX' in {x[0] for x in prefs.get_device_types(bpy.context)}:
        prefs.compute_device_type='OPTIX'
        prefs.refresh_devices()
        for d in prefs.devices:
            d.use=d.type=='OPTIX'
        if any(d.use for d in prefs.devices):
            scene.cycles.device='GPU'
    scene.cycles.samples=24
    scene.cycles.max_bounces=5
    scene.cycles.use_denoising=True
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.7,.77,.9)
    x,y,z=pose['eye']
    bpy.ops.object.light_add(type='AREA',location=(x,y,pose['lightZ']))
    lamp=bpy.context.object.data
    lamp.energy, lamp.size=90,.6
    bpy.ops.object.camera_add(location=(x,y,z),rotation=(math.pi/2,0,0))
    scene.camera=bpy.context.object
    scene.camera.data.type='PANO'
    scene.camera.data.panorama_type='EQUIRECTANGULAR'
    scene.render.resolution_x,scene.render.resolution_y=6144,3072
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath=str(Path(preset+'.png').resolve())
    assert 'FINISHED' in bpy.ops.render.render(write_still=True)


presets=('wood','walnut')
a,b=[layout(k,h) for k,h in zip(presets,manifest['inputs'])]
if a[0]!=b[0] or a[1]==b[1]:
    raise ValueError('Scene mismatch or identical floor textures')
Path('camera.json').write_text(json.dumps(a[0]))
if '--inspect-only' not in sys.argv:
    render('walnut',b[0])
    if layout('wood',manifest['inputs'][0])!=a:
        raise ValueError('Unstable first view')
    render('wood',a[0])
