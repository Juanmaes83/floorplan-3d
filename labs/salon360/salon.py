import bpy, sys, math
from pathlib import Path
src, out = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path(src).resolve()))
s=bpy.context.scene
s.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type='OPTIX'
p.refresh_devices()
for d in p.devices: d.use=d.type=='OPTIX'
if any(d.use for d in p.devices): s.cycles.device='GPU'
s.cycles.samples=24
s.cycles.use_denoising=True
s.cycles.max_bounces=5
s.world=bpy.data.worlds.new("Sky")
s.world.color=(0.7,0.77,0.9)
bpy.ops.object.light_add(type='AREA',location=(1.62,-3.305,2.58))
lamp=bpy.context.object.data
lamp.energy=105
lamp.size=2.3
bpy.ops.object.camera_add(location=(0.45,-2.62,1.52),rotation=(math.pi/2,0,0))
s.camera=bpy.context.object
s.camera.data.type='PANO'
s.camera.data.panorama_type='EQUIRECTANGULAR'
s.render.resolution_x=6144
s.render.resolution_y=3072
s.render.resolution_percentage=100
s.render.filepath=str(Path(out).resolve())
s.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
