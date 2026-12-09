# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Juan Manuel Espinosa Galant · Rubik Sota
"""«Desde el paisaje» · importa el entorno de la «Escena para Blender» (rubik-entorno.json + rubik-ortofoto.jpg).

Rama claude/pelicula-efectos (fuera de #324). Lo llaman el kit de rodaje o la preparación; también se puede usar suelto:
    blender -b escena.blend --python blender-entorno.py -- <carpeta-del-ZIP>

- El terreno llega en el PLANO del modelo (mm) y en cotas sobre la cota cero del modelo (m), ya transformado por RUBIK con el
  emplazamiento introducido por el profesional (giro al norte, anclajes y cota cero). Aquí solo se pasa al marco de la escena con
  la misma regla que el resto del kit (to_blender: x/1000, −y/1000, z) y el mismo origen del plano (`originPlanMm`).
- La ortofoto se aplica con las UV que calcula RUBIK (misma fórmula que el visor). Sin red: todo sale del ZIP.
- La parcela catastral no viaja en el ZIP (licencia restringida) y no se reconstruye.
- Todo lo creado vive en la colección RUBIK_entorno con propiedades rubik_role='site-terrain' y la atribución obligatoria.
- Entorno urbano (rubik-entorno.json 1.1.0 › urban, OpenStreetMap): edificios vecinos, calzadas, muros/vallas y faldón de suelo
  (función urbano); el ACCESO elegido en RUBIK (access) lo usa la cámara de «Desde el paisaje» en blender-rodaje.py.
"""
import json
import sys
from pathlib import Path

import bpy


def to_blender(x_mm, y_mm, origin, z=0.0):
    return ((x_mm - origin["x"]) / 1000.0, -((y_mm - origin["y"]) / 1000.0), z)


def importar(pkg, origin=None):
    pkg = Path(pkg)
    doc = json.loads((pkg / "rubik-entorno.json").read_text(encoding="utf-8"))
    if doc.get("format") != "rubik-sota.scene-site":
        raise ValueError("rubik-entorno.json: formato inesperado")
    if origin is None:
        man = json.loads((pkg / "manifest.json").read_text(encoding="utf-8"))
        origin = man["scene"]["frame"]["originPlanMm"]
    t = doc["terrain"]
    index, verts, uvs = {}, [], []
    for i, v in enumerate(t["vertices"]):
        if v is None:
            continue
        index[i] = len(verts); verts.append(to_blender(v[0], v[1], origin, v[2])); uvs.append(t["uv"][i])
    faces = [tuple(index[k] for k in tri) for tri in t["triangles"] if all(k in index for k in tri)]
    me = bpy.data.meshes.new("RUBIK_terreno"); me.from_pydata(verts, [], faces); me.update()
    uvl = me.uv_layers.new(name="ortofoto")
    for poly in me.polygons:
        for li in poly.loop_indices:
            u, v = uvs[me.loops[li].vertex_index]; uvl.data[li].uv = (u, 1.0 - v)  # RUBIK: v hacia el sur; Blender: v hacia arriba
    for poly in me.polygons:
        poly.use_smooth = True
    col = bpy.data.collections.get("RUBIK_entorno") or bpy.data.collections.new("RUBIK_entorno")
    if col.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(col)
    ob = bpy.data.objects.new("RUBIK_terreno", me); col.objects.link(ob)
    ob["rubik_role"] = "site-terrain"; ob["rubik_attribution"] = " · ".join(doc.get("attributions", []))
    ob["rubik_source_terrain"] = json.dumps(t.get("source"), ensure_ascii=False); ob["rubik_source_orthophoto"] = json.dumps(doc["orthophoto"].get("source"), ensure_ascii=False)
    mat = bpy.data.materials.new("RUBIK_ortofoto"); mat.use_nodes = True; N = mat.node_tree.nodes; L = mat.node_tree.links
    bs = N.get("Principled BSDF"); bs.inputs["Roughness"].default_value = 0.95
    img = bpy.data.images.load(str(pkg / doc["orthophoto"]["file"])); img.colorspace_settings.name = "sRGB"
    tx = N.new("ShaderNodeTexImage"); tx.image = img; tx.extension = "EXTEND"; L.new(tx.outputs["Color"], bs.inputs["Base Color"])
    me.materials.append(mat)
    zs = [p[2] for p in verts]
    out = {"object": ob.name, "vertices": len(verts), "faces": len(faces), "zMin": min(zs), "zMax": max(zs),
           "attributions": doc.get("attributions", []), "placement": doc.get("placement"), "corners": doc["orthophoto"].get("cornersPlanMm"),
           "coverage": t.get("coverage", "parcel"), "access": doc.get("access")}
    if doc.get("urban"):
        out["urban"] = urbano(doc, origin, col, ob, mat)
    return out


def urbano(doc, origin, col, terr, orto):
    """Entorno urbano (rubik-entorno.json › urban, OpenStreetMap): edificios vecinos extruidos desde el terreno real (fachada
    neutra; cubierta con la ortofoto, así desde el aire conservan su color), calzadas sobre el terreno con la anchura orientativa
    de su clase, muros/vallas de parcela y un faldón de suelo más allá de la malla para que el horizonte a la altura de los ojos
    no quede vacío. Todo en la colección RUBIK_entorno, con rubik_role propio y la atribución de OpenStreetMap."""
    import math
    import random
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    u = doc["urban"]; me = terr.data; mw = terr.matrix_world
    TB = BVHTree.FromPolygons([mw @ v.co for v in me.vertices], [list(p.vertices) for p in me.polygons])
    def gz(x, y):
        hit = TB.ray_cast(Vector((x, y, 5000.0)), Vector((0, 0, -1)))
        return hit[0].z if hit[0] is not None else None
    def material(name, rgb, rough=.85):
        m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes.get("Principled BSDF")
        b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rough
        return m
    atr = " · ".join(doc.get("attributions", []))
    def objeto(name, verts, faces, mats, role, uvs=None):
        m = bpy.data.meshes.new(name); m.from_pydata(verts, [], [f for f, _ in faces]); m.update()
        for mt in mats: m.materials.append(mt)
        for poly, (_, mi) in zip(m.polygons, faces): poly.material_index = mi
        if uvs is not None:
            uvl = m.uv_layers.new(name="ortofoto")
            for poly in m.polygons:
                for li in poly.loop_indices:
                    uu, vv = uvs[m.loops[li].vertex_index]; uvl.data[li].uv = (uu, 1.0 - vv)
        o = bpy.data.objects.new(name, m); col.objects.link(o); o["rubik_role"] = role; o["rubik_attribution"] = atr
        return o
    # Edificios: una malla con fachadas y cubiertas con la ortofoto. Fachadas en gris de maqueta (convención de presentación:
    # el contexto en gris, el proyecto en su color), con una variación leve y estable por edificio. Con tonos cálidos claros
    # los vecinos se confundían con la vivienda de RUBIK, que también es clara.
    rnd = random.Random(1729)
    tonos = [material(f"RUBIK_vecinos_fachada_{i}", c) for i, c in enumerate([(.24, .24, .235), (.27, .27, .26), (.22, .22, .22), (.26, .255, .24)])]
    V, F, UV = [], [], []; n_ok = n_fuera = 0
    for b in u.get("buildings", []):
        ring = [to_blender(x, y, origin) for x, y in b["ringPlanMm"]]
        zs = [gz(p[0], p[1]) for p in ring]; val = [z for z in zs if z is not None]
        if len(val) < len(zs):
            n_fuera += 1; continue                       # fuera de la malla de terreno: no se inventa cota
        area = sum(ring[i][0] * ring[(i + 1) % len(ring)][1] - ring[(i + 1) % len(ring)][0] * ring[i][1] for i in range(len(ring)))
        uv = b.get("roofUv") or [[0, 0]] * len(ring)
        if area < 0: ring = ring[::-1]; uv = uv[::-1]          # contorno antihorario visto desde arriba: normales hacia fuera
        base, top = min(val) - .4, sum(val) / len(val) + float(b["heightM"])
        tono = rnd.randrange(len(tonos)); n = len(ring); i0 = len(V)
        for (x, y, _), q in zip(ring, uv): V.append((x, y, base)); UV.append(q)
        for (x, y, _), q in zip(ring, uv): V.append((x, y, top)); UV.append(q)
        for i in range(n):
            j = (i + 1) % n; F.append(((i0 + i, i0 + j, i0 + n + j, i0 + n + i), 1 + tono))
        F.append((tuple(i0 + n + i for i in range(n)), 0)); n_ok += 1
    ed = objeto("RUBIK_vecinos", V, F, [orto] + tonos, "site-building", UV) if F else None
    if ed:
        for poly in ed.data.polygons: poly.use_smooth = False
    # Calzadas: cinta de la anchura de su clase, remuestreada cada metro y apoyada en el terreno. Cada sección se apoya en cinco
    # muestras a lo ancho y se eleva lo necesario para quedar por encima de todas (+6–9 cm): con solo los dos bordes, el terreno
    # convexo atravesaba la calzada y aparecían manchas de ortofoto sobre el asfalto.
    asfalto = material("RUBIK_calzada", (.075, .075, .08), .9); acera = material("RUBIK_senda", (.42, .40, .37), .9)
    RV, RF = [], []; n_calles = 0
    orden = {"motorway": 6, "trunk": 6, "primary": 5, "secondary": 4, "tertiary": 3}
    for r in u.get("roads", []):
        if r.get("tunnel"): continue
        pts = [to_blender(x, y, origin) for x, y in r["pathPlanMm"]]; dense = []
        for a, c in zip(pts, pts[1:]):
            L = math.hypot(c[0] - a[0], c[1] - a[1]); k = max(1, int(L))
            for i in range(k): dense.append((a[0] + (c[0] - a[0]) * i / k, a[1] + (c[1] - a[1]) * i / k))
        dense.append((pts[-1][0], pts[-1][1]))
        w = float(r.get("widthM") or 5) / 2; lift = .06 + .006 * orden.get(r["highway"], 1); mi = 1 if r["highway"] in ("footway", "path", "cycleway", "steps", "bridleway", "pedestrian") else 0
        prev = None
        for i, (x, y) in enumerate(dense):
            a = dense[max(0, i - 1)]; c = dense[min(len(dense) - 1, i + 1)]; dx, dy = c[0] - a[0], c[1] - a[1]; L = math.hypot(dx, dy) or 1
            nx, ny = -dy / L * w, dx / L * w
            zl, zr = gz(x + nx, y + ny), gz(x - nx, y - ny)
            if zl is None or zr is None: prev = None; continue
            sube = 0.0
            for t in (.25, .5, .75):
                zt = gz(x + nx * (1 - 2 * t), y + ny * (1 - 2 * t))
                if zt is not None: sube = max(sube, zt - (zl + (zr - zl) * t))
            zl += sube; zr += sube
            k = len(RV); RV.extend([(x + nx, y + ny, zl + lift), (x - nx, y - ny, zr + lift)])
            if prev is not None: RF.append(((prev, prev + 1, k + 1, k), mi))
            prev = k
        n_calles += 1
    calles = objeto("RUBIK_calles", RV, RF, [asfalto, acera], "site-road") if RF else None
    # Muros y vallas de parcela (si OSM los tiene): 20 cm de grueso.
    muro = material("RUBIK_muros_parcela", (.70, .67, .61)); BV, BF = [], []
    for b in u.get("barriers", []):
        pts = [to_blender(x, y, origin) for x, y in b["pathPlanMm"]]
        for a, c in zip(pts, pts[1:]):
            dx, dy = c[0] - a[0], c[1] - a[1]; L = math.hypot(dx, dy)
            if L < .05: continue
            nx, ny = -dy / L * .1, dx / L * .1; za, zc = gz(a[0], a[1]), gz(c[0], c[1])
            if za is None or zc is None: continue
            k = len(BV); h = float(b["heightM"])
            BV.extend([(a[0] + nx, a[1] + ny, za - .2), (c[0] + nx, c[1] + ny, zc - .2), (c[0] - nx, c[1] - ny, zc - .2), (a[0] - nx, a[1] - ny, za - .2),
                       (a[0] + nx, a[1] + ny, za + h), (c[0] + nx, c[1] + ny, zc + h), (c[0] - nx, c[1] - ny, zc + h), (a[0] - nx, a[1] - ny, za + h)])
            for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)): BF.append((tuple(k + i for i in q), 0))
    muros = objeto("RUBIK_muros_parcela", BV, BF, [muro], "site-barrier") if BF else None
    # Faldón: corona de suelo del color medio de la ortofoto alrededor de la malla, un poco por debajo de su borde (horizonte).
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zb = [v.co.z for v in me.vertices]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); zf = sorted(zb)[len(zb) // 10] - .6; ext = max(x1 - x0, y1 - y0) * 6
    img = orto.node_tree.nodes.get("Image Texture").image; px = list(img.pixels[:]) if img and img.size[0] else []
    media = [sum(px[c::4 * 97]) / max(1, len(px[c::4 * 97])) for c in range(3)] if px else [.45, .42, .36]
    falda = material("RUBIK_faldon", tuple(media), .95)
    FV = [(x0, y0, zf), (x1, y0, zf), (x1, y1, zf), (x0, y1, zf), (x0 - ext, y0 - ext, zf - 2), (x1 + ext, y0 - ext, zf - 2), (x1 + ext, y1 + ext, zf - 2), (x0 - ext, y1 + ext, zf - 2)]
    FF = [((0, 4, 5, 1), 0), ((1, 5, 6, 2), 0), ((2, 6, 7, 3), 0), ((3, 7, 4, 0), 0)]
    objeto("RUBIK_faldon", FV, FF, [falda], "site-skirt")
    hs = u.get("counts", {}).get("heights", {})
    return {"edificios": n_ok, "edificiosFueraDeMalla": n_fuera, "calles": n_calles, "muros": len(BF) // 5, "alturas": hs,
            "objetos": [o.name for o in (ed, calles, muros) if o], "atribucion": atr}


if __name__ == "__main__" and "--" in sys.argv:
    print(json.dumps(importar(sys.argv[sys.argv.index("--") + 1]), ensure_ascii=False, indent=1))
