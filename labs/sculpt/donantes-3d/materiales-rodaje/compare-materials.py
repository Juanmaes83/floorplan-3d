"""Controlled material comparison on a scene exported by RUBIK.

Run with Blender on the prepared F1 scene, passing the folder containing the
six named Poly Haven maps and an empty destination folder after --.
"""
import hashlib
import json
from pathlib import Path
import sys
import time

import bpy
from mathutils import Vector

assets, output = map(Path, sys.argv[sys.argv.index("--") + 1:])
output.mkdir(exist_ok=False)
scene = bpy.context.scene
objects = sorted((o for o in scene.objects if o.type == "MESH"), key=lambda o: o.name)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def geometry_signature():
    rows = [
        [obj.get("rubik_mesh"), [list(obj.matrix_world @ v.co) for v in obj.data.vertices],
         [list(p.vertices) for p in obj.data.polygons]]
        for obj in objects
    ]
    return hashlib.sha256(json.dumps(rows, separators=(",", ":")).encode()).hexdigest()


geometry = geometry_signature()
camera = scene.camera
camera.rotation_mode = 'XYZ'
camera.location = (-1.9, -1.65, 1.60)
camera.rotation_euler = (Vector((1.1, 0.9, 0.95)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.lens = 24
camera.data.dof.use_dof = False
scene.render.engine = "CYCLES"
preferences = bpy.context.preferences.addons['cycles'].preferences
try:
    preferences.compute_device_type = 'OPTIX'
    preferences.get_devices()
    for device in preferences.devices:
        device.use = device.type == 'OPTIX'
    if any(device.use for device in preferences.devices):
        scene.cycles.device = 'GPU'
except (TypeError, RuntimeError):
    scene.cycles.device = 'CPU'
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.cycles.seed = 42
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = 0

def area(name, position, aim, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.size, data.color = energy, size, color
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = position
    obj.rotation_euler = (Vector(aim) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


key = area("Controlled key", (0.25, 0.3, 2.45), (-1.6, 1.9, 0.2), 190, 1.55, (1, 0.97, 0.91))
fill = area("Controlled fill", (1.6, -1.8, 2.25), (0, 0.7, 0.4), 115, 2, (0.88, 0.94, 1))
report = {"blender": bpy.app.version_string, "geometrySha256": geometry, "resolution": [1280, 720],
          "samples": 32, "assets": [], "variants": {}, "materialAssignments": {}}

def render(name):
    if geometry_signature() != geometry:
        raise RuntimeError("The material comparison changed geometry")
    path = output / (name + ".png")
    scene.render.filepath = str(path)
    started = time.monotonic()
    bpy.ops.render.render(write_still=True)
    report["variants"][name] = {"seconds": round(time.monotonic() - started, 2), "sha256": sha(path)}


def finish(asset):
    material = bpy.data.materials.new(asset)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    bsdf = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    coords = nodes.new("ShaderNodeTexCoord")
    for channel, socket in (("Diffuse", "Base Color"), ("Rough", "Roughness"), ("nor_gl", "Normal")):
        path = assets / (asset + "-" + channel + ".jpg")
        image = bpy.data.images.load(str(path), check_existing=True)
        if channel != "Diffuse":
            image.colorspace_settings.name = "Non-Color"
        texture = nodes.new("ShaderNodeTexImage")
        texture.image = image
        links.new(coords.outputs["UV"], texture.inputs["Vector"])
        result = texture.outputs["Color"]
        if channel == "nor_gl":
            normal = nodes.new("ShaderNodeNormalMap")
            normal.inputs["Strength"].default_value = 0.42
            links.new(result, normal.inputs["Color"])
            result = normal.outputs["Normal"]
        links.new(result, bsdf.inputs[socket])
        report["assets"].append({"asset": asset, "channel": channel, "sha256": sha(path), "bytes": path.stat().st_size})
    return material


def map_surface(obj, repeats_m):
    mesh = obj.data
    uv = mesh.uv_layers.active or mesh.uv_layers.new(name="Audit metric UV")
    for poly in mesh.polygons:
        n = obj.matrix_world.to_3x3() @ poly.normal
        axis = max(range(3), key=lambda i: abs(n[i]))
        u, v = ((1, 2), (0, 2), (0, 1))[axis]
        for i in poly.loop_indices:
            p = obj.matrix_world @ mesh.vertices[mesh.loops[i].vertex_index].co
            uv.data[i].uv = p[u] / repeats_m[0], p[v] / repeats_m[1]


render("A-color-plano")
for role, asset, repeats in [
    ("room", "oak_veneer_01", (1.8, 1.8)),
    ("wall", "white_plaster_02", (1.5, 1.5)),
]:
    material = finish(asset)
    targets = [obj for obj in objects if obj.get("rubik_role") == role]
    if not targets:
        raise RuntimeError("No matching geometry for " + role)
    for obj in targets:
        map_surface(obj, repeats)
        obj.data.materials.clear()
        obj.data.materials.append(material)
    report["materialAssignments"][role] = {"meshes": len(targets), "asset": asset, "demoRepeatMetres": repeats}

render("B-materiales-escaneados")
key.data.color = (1, 0.74, 0.49)
key.data.energy = 295
key.data.size = 0.8
key.location = (1.75, -0.75, 2.03)
key.rotation_euler = (Vector((-1.8, 1.85, 0.2)) - key.location).to_track_quat("-Z", "Y").to_euler()
fill.data.energy = 70
scene.view_settings.view_transform = "Khronos PBR Neutral"
render("C-materiales-y-luz-calida")
(output / "ensayo.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
