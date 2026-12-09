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
- Suelo cercano (importar(..., suelo={dir, assets})): asfalto, aceras con bordillo, sendas de adoquín y detalle de césped/grava/
  hormigón sobre la ortofoto con recursos CC0 verificados (rodaje-recursos.json › ext-*). Sin `suelo`, el suelo de maqueta.
"""
import json
import sys
from pathlib import Path

import bpy


def to_blender(x_mm, y_mm, origin, z=0.0):
    return ((x_mm - origin["x"]) / 1000.0, -((y_mm - origin["y"]) / 1000.0), z)


# ── Suelo cercano (corte de calidad «Desde el paisaje», rama claude/paisaje-calidad) ─────────────────────────────────────────
# Con --suelo pbr (por defecto en el kit de rodaje) el suelo que se ve a la altura de los ojos deja de ser de maqueta: asfalto,
# aceras con bordillo a los dos lados de las calzadas con tráfico, sendas de adoquín y detalle de césped, grava u hormigón sobre la
# ortofoto (sin cambiar su color medio). Los edificios vecinos siguen en gris de maqueta. Recursos CC0 de Poly Haven listados en
# rodaje-recursos.json con uso ext-* y huella SHA-256. Sin recursos verificados, el suelo de maqueta de siempre (declarado).
CALZADAS_CON_ACERA = ("primary", "secondary", "tertiary", "unclassified", "residential")
SENDAS = ("footway", "path", "cycleway", "steps", "bridleway", "pedestrian")
ACERA = {"ancho": 1.8, "bordillo": 0.15, "alto": 0.14}           # m: pisada, coronación del bordillo y altura sobre la calzada
SUELO_USOS = ("ext-asfalto", "ext-acera", "ext-bordillo", "ext-cesped", "ext-grava")
ALBEDO = {"ext-asfalto": 0.085, "ext-acera": 0.26, "ext-bordillo": 0.36}  # luminancia lineal media objetivo de cada superficie
TONO_ORTOFOTO = {"saturacion": 0.88, "valor": 0.93}               # el proyecto (claro) se lee mejor sobre un suelo algo más sobrio
DETALLE = 0.85                                                    # cuánto del relieve de la textura pasa a la ortofoto (0–1)


def en_poligono(x, y, ring):
    dentro = False; n = len(ring)
    for i in range(n):
        (x1, y1), (x2, y2) = ring[i][:2], ring[(i + 1) % n][:2]
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            dentro = not dentro
    return dentro


def clase_suelo(r, g, b):
    """Referencia en Python del reparto de detalle que hace el material del terreno con el color LINEAL de la ortofoto:
    (verde, cálido) en 0–1. Verde → césped; cálido sin verde → grava/tierra; el resto (gris) → hormigón."""
    verde = min(1.0, max(0.0, (g - max(r, b)) * 25))
    calido = min(1.0, max(0.0, (r - b - .03) * 15))
    return verde, calido


def aceras(secciones, gz, excluir=(), cajas=(), ancho=ACERA["ancho"], bordillo=ACERA["bordillo"], alto=ACERA["alto"]):
    """Aceras con bordillo a los dos lados de cada calzada con tráfico. Geometría pura (sin Blender; la prueba la llama).
    secciones: [{"w": semiancho, "pts": [(x, y, ux, uy, zl, zr) | None, ...]}], con (ux, uy) la normal unitaria a la IZQUIERDA del
    sentido de la vía y zl/zr la cota de la superficie de la calzada en su borde izquierdo/derecho; gz(x, y) → cota del terreno o
    None. Una sección se queda sin acera si alguno de sus puntos cae sobre otra calzada (cruces: la acera se interrumpe como un
    paso), sobre la propia en una curva cerrada, dentro de un edificio vecino (excluir: anillos) o en la huella del proyecto
    (cajas: (x0, y0, x1, y1)). La coronación queda `alto` sobre la calzada y siempre 3 cm por encima del terreno.
    Devuelve (V, F, n): F = [(índices, material)] con 0 = bordillo (cara vista, coronación y cara exterior) y 1 = pisada de acera;
    n = tramos de acera."""
    import math
    celda = 4.0; rej = {}
    for j, s in enumerate(secciones):
        for p in s["pts"]:
            if p is not None:
                rej.setdefault((math.floor(p[0] / celda), math.floor(p[1] / celda)), []).append((p[0], p[1], j))
    anillos = []; rej_ed = {}
    for ring in excluir:
        xs = [q[0] for q in ring]; ys = [q[1] for q in ring]; i = len(anillos); anillos.append((min(xs), min(ys), max(xs), max(ys), ring))
        for gx in range(math.floor(min(xs) / 8), math.floor(max(xs) / 8) + 1):
            for gy in range(math.floor(min(ys) / 8), math.floor(max(ys) / 8) + 1):
                rej_ed.setdefault((gx, gy), []).append(i)
    wmax = max((s["w"] for s in secciones), default=0.0); k = int(math.ceil((wmax + .6) / celda))

    def libre(x, y, j):
        for (x0, y0, x1, y1) in cajas:
            if x0 <= x <= x1 and y0 <= y <= y1:
                return False
        for i in rej_ed.get((math.floor(x / 8), math.floor(y / 8)), ()):
            x0, y0, x1, y1, ring = anillos[i]
            if x0 <= x <= x1 and y0 <= y <= y1 and en_poligono(x, y, ring):
                return False
        cx, cy = math.floor(x / celda), math.floor(y / celda)
        for gx in range(cx - k, cx + k + 1):
            for gy in range(cy - k, cy + k + 1):
                for (qx, qy, jj) in rej.get((gx, gy), ()):
                    d = math.hypot(qx - x, qy - y); w = secciones[jj]["w"]
                    if (jj != j and d < w + .05) or (jj == j and d < w - .1):
                        return False
        return True

    V, F = [], []; n = 0
    for j, s in enumerate(secciones):
        w = s["w"]
        for lado in (1, -1):
            prev = None
            for p in s["pts"]:
                if p is None:
                    prev = None; continue
                x, y, ux, uy, zl, zr = p; ze = zl if lado > 0 else zr
                cortes = [(x + ux * lado * d, y + uy * lado * d) for d in (w, w + bordillo, w + bordillo + ancho / 2, w + bordillo + ancho)]
                gs = [gz(*c) for c in cortes[1:]]
                if any(g is None for g in gs) or not all(libre(cx, cy, j) for cx, cy in cortes[1:]):
                    prev = None; continue
                zt = max(ze + alto, *(g + .03 for g in gs))
                (ax, ay), (bx, by), _, (cx, cy) = cortes
                i0 = len(V); V.extend([(ax, ay, ze - .05), (ax, ay, zt), (bx, by, zt), (cx, cy, zt), (cx, cy, gs[-1] - .2)])
                if prev is not None:
                    for a, b, m in ((0, 1, 0), (1, 2, 0), (2, 3, 1), (3, 4, 0)):
                        q = (prev + a, i0 + a, i0 + b, prev + b)
                        F.append((q if lado > 0 else q[::-1], m))
                    n += 1
                prev = i0
    return V, F, n


def _img(suelo, use, k, colour):
    a = suelo["assets"][use]
    im = bpy.data.images.load(str(Path(suelo["dir"]) / a["files"][k]["file"]), check_existing=True)
    im.colorspace_settings.name = "sRGB" if colour else "Non-Color"
    return im


_LUM = {}
def _lum_media(im):
    if im.name not in _LUM:
        import numpy as np
        px = np.empty(len(im.pixels), dtype=np.float32); im.pixels.foreach_get(px); px = px.reshape(-1, 4)[::7, :3]
        lin = np.where(px <= .04045, px / 12.92, ((px + .055) / 1.055) ** 2.4)  # imágenes de 8 bits: valores sRGB codificados
        _LUM[im.name] = float((lin @ np.array([.2126, .7152, .0722], dtype=np.float32)).mean())
    return _LUM[im.name]


def _tam(suelo, use):
    return float(suelo["assets"][use].get("dimensionsMm", [2000])[0]) / 1000.0


def _nodo(nt, tipo, **kw):
    n = nt.nodes.new(tipo)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def _ent(nt, sock, v):
    if hasattr(v, "is_output"):
        nt.links.new(v, sock)
    else:
        sock.default_value = v


def _math(nt, op, a, b=None, clamp=False):
    m = _nodo(nt, "ShaderNodeMath", operation=op, use_clamp=clamp); _ent(nt, m.inputs[0], a)
    if b is not None: _ent(nt, m.inputs[1], b)
    return m.outputs[0]


def _vmath(nt, op, a, b=None, escala=None):
    m = _nodo(nt, "ShaderNodeVectorMath", operation=op); _ent(nt, m.inputs[0], a)
    if b is not None: _ent(nt, m.inputs[1], b)
    if escala is not None: _ent(nt, m.inputs["Scale"], escala)
    return m.outputs[0]


def _mezcla(nt, f, a, b):
    m = _nodo(nt, "ShaderNodeMix", data_type="RGBA"); ins = {s.identifier: s for s in m.inputs}
    _ent(nt, ins["Factor_Float"], f); _ent(nt, ins["A_Color"], a); _ent(nt, ins["B_Color"], b)
    return {s.identifier: s for s in m.outputs}["Result_Color"]


def _muestras(nt, suelo, use, caja=False, sin_mosaico=False):
    """Difusa, rugosidad y normal de un recurso a ESCALA REAL (dimensiones del autor), en coordenadas del objeto (metros).
    sin_mosaico: una segunda muestra girada 52° y desplazada se funde con la primera por manchas de ruido de ~3 m, para que la
    repetición del mosaico no se lea desde el aire (calzadas largas)."""
    tc = nt.nodes.get("RUBIK_coord") or _nodo(nt, "ShaderNodeTexCoord", name="RUBIK_coord")
    s = 1.0 / _tam(suelo, use); mapas = []
    for giro, desp in ((0.0, (0, 0, 0)), (0.9, (.37, .61, 0)))[:2 if sin_mosaico else 1]:
        mp = _nodo(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (s, s, s)
        mp.inputs["Rotation"].default_value = (0, 0, giro); mp.inputs["Location"].default_value = desp
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"]); mapas.append(mp)
    if sin_mosaico:
        rz = _nodo(nt, "ShaderNodeTexNoise"); rz.inputs["Scale"].default_value = .35; nt.links.new(tc.outputs["Object"], rz.inputs["Vector"])
        fm = _nodo(nt, "ShaderNodeMapRange"); nt.links.new(rz.outputs["Fac"], fm.inputs["Value"]); fm.inputs["From Min"].default_value = .42; fm.inputs["From Max"].default_value = .58
    out = {}
    for k, colour in (("diff", True), ("rough", False), ("nor", False)):
        ts = []
        for mp in mapas:
            t = _nodo(nt, "ShaderNodeTexImage"); t.image = _img(suelo, use, k, colour)
            if caja:
                t.projection = "BOX"; t.projection_blend = .25
            nt.links.new(mp.outputs["Vector"], t.inputs["Vector"]); ts.append(t.outputs["Color"])
        out[k] = ts[0] if len(ts) == 1 else _mezcla(nt, fm.outputs["Result"], ts[0], ts[1])
        if k == "diff": out["lum"] = _lum_media(ts[0].node.image)
    return out


def _relieve(nt, nor, fuerza):
    """Normal de la textura (GL, plano XY) sumada a la normal sombreada SOLO en caras que miran arriba (peso = n_z · fuerza):
    no necesita UV ni tangentes y conserva el sombreado del relieve del terreno; en caras verticales no actúa."""
    geo = _nodo(nt, "ShaderNodeNewGeometry")
    d = _nodo(nt, "ShaderNodeVectorMath", operation="MULTIPLY_ADD"); nt.links.new(nor, d.inputs[0])
    d.inputs[1].default_value = (2, 2, 2); d.inputs[2].default_value = (-1, -1, -2)       # (2c − 1) − (0, 0, 1)
    nz = _nodo(nt, "ShaderNodeSeparateXYZ"); nt.links.new(geo.outputs["Normal"], nz.inputs[0])
    peso = _math(nt, "MULTIPLY", nz.outputs["Z"], fuerza, clamp=True)
    return _vmath(nt, "NORMALIZE", _vmath(nt, "ADD", geo.outputs["Normal"], _vmath(nt, "SCALE", d.outputs[0], escala=peso)))


def material_suelo(nombre, suelo, use, caja=False, relieve=.6, desgaste=.12):
    """Superficie pavimentada con su albedo medio fijado (ALBEDO) y manchas de desgaste de ~7 m que rompen la repetición."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    t = _muestras(nt, suelo, use, caja, sin_mosaico=not caja)
    ruido = _nodo(nt, "ShaderNodeTexNoise"); ruido.inputs["Scale"].default_value = .15
    nt.links.new(nt.nodes["RUBIK_coord"].outputs["Object"], ruido.inputs["Vector"])
    mr = _nodo(nt, "ShaderNodeMapRange"); nt.links.new(ruido.outputs["Fac"], mr.inputs["Value"])
    for k, v in (("From Min", .3), ("From Max", .7), ("To Min", 1 - desgaste), ("To Max", 1 + desgaste)): mr.inputs[k].default_value = v
    base = _vmath(nt, "SCALE", t["diff"], escala=ALBEDO[use] / max(1e-4, t["lum"]))
    nt.links.new(_vmath(nt, "SCALE", base, escala=mr.outputs["Result"]), b.inputs["Base Color"])
    nt.links.new(t["rough"], b.inputs["Roughness"]); nt.links.new(_relieve(nt, t["nor"], relieve), b.inputs["Normal"])
    m["rubik_suelo"] = use
    return m


def detalle_terreno(orto, suelo):
    """Ortofoto con detalle a escala real: césped donde la ortofoto es verde, grava donde es cálida y hormigón en lo gris. La
    textura entra como COCIENTE de luminancia sobre su media (no cambia el tono ni el color medio de la ortofoto: grano y relieve).
    La ortofoto se modera (TONO_ORTOFOTO) para que el proyecto, claro, se lea mejor; los vecinos siguen en gris de maqueta."""
    nt = orto.node_tree; b = nt.nodes.get("Principled BSDF"); tx = nt.nodes.get("Image Texture")
    hsv = _nodo(nt, "ShaderNodeHueSaturation"); nt.links.new(tx.outputs["Color"], hsv.inputs["Color"])
    hsv.inputs["Saturation"].default_value = TONO_ORTOFOTO["saturacion"]; hsv.inputs["Value"].default_value = TONO_ORTOFOTO["valor"]
    sep = _nodo(nt, "ShaderNodeSeparateColor"); nt.links.new(tx.outputs["Color"], sep.inputs["Color"])
    r, g, bl = sep.outputs["Red"], sep.outputs["Green"], sep.outputs["Blue"]
    verde = _math(nt, "MULTIPLY", _math(nt, "SUBTRACT", g, _math(nt, "MAXIMUM", r, bl)), 25, clamp=True)
    calido = _math(nt, "MULTIPLY", _math(nt, "SUBTRACT", _math(nt, "SUBTRACT", r, bl), .03), 15, clamp=True)
    c = {u: _muestras(nt, suelo, u) for u in ("ext-cesped", "ext-grava", "ext-bordillo")}
    def cociente(t):  # solo luminancia: el tono es siempre el de la ortofoto
        bw = _nodo(nt, "ShaderNodeRGBToBW"); nt.links.new(t["diff"], bw.inputs["Color"])
        return _math(nt, "MULTIPLY", bw.outputs["Val"], 1.0 / max(1e-4, t["lum"]))
    q = {u: cociente(t) for u, t in c.items()}
    reparto = lambda sel: _mezcla(nt, verde, _mezcla(nt, calido, sel("ext-bordillo"), sel("ext-grava")), sel("ext-cesped"))
    detalle = _mezcla(nt, DETALLE, (1, 1, 1, 1), reparto(lambda u: q[u]))
    nt.links.new(_vmath(nt, "MULTIPLY", hsv.outputs["Color"], detalle), b.inputs["Base Color"])
    rug = _nodo(nt, "ShaderNodeMapRange"); nt.links.new(reparto(lambda u: c[u]["rough"]), rug.inputs["Value"])
    rug.inputs["To Min"].default_value = .75; rug.inputs["To Max"].default_value = 1.0; nt.links.new(rug.outputs["Result"], b.inputs["Roughness"])
    nt.links.new(_relieve(nt, reparto(lambda u: c[u]["nor"]), .8), b.inputs["Normal"])
    orto["rubik_suelo"] = "detalle"
    return orto


def huella_proyecto(margen=.5):
    """Caja en planta del proyecto (estancias y muros ya importados): ahí no se pone acera."""
    from mathutils import Vector
    pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == "MESH" and o.get("rubik_role") in ("room", "wall") for c in o.bound_box]
    if not pts: return []
    return [(min(p.x for p in pts) - margen, min(p.y for p in pts) - margen, max(p.x for p in pts) + margen, max(p.y for p in pts) + margen)]


def importar(pkg, origin=None, suelo=None):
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
    if suelo:
        detalle_terreno(mat, suelo)
    zs = [p[2] for p in verts]
    out = {"object": ob.name, "vertices": len(verts), "faces": len(faces), "zMin": min(zs), "zMax": max(zs),
           "attributions": doc.get("attributions", []), "placement": doc.get("placement"), "corners": doc["orthophoto"].get("cornersPlanMm"),
           "coverage": t.get("coverage", "parcel"), "access": doc.get("access"), "suelo": "pbr" if suelo else "modelo"}
    if doc.get("urban"):
        out["urban"] = urbano(doc, origin, col, ob, mat, suelo)
    return out


def urbano(doc, origin, col, terr, orto, suelo=None):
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
    V, F, UV = [], [], []; n_ok = n_fuera = 0; anillos = []
    for b in u.get("buildings", []):
        ring = [to_blender(x, y, origin) for x, y in b["ringPlanMm"]]
        zs = [gz(p[0], p[1]) for p in ring]; val = [z for z in zs if z is not None]
        if len(val) < len(zs):
            n_fuera += 1; continue                       # fuera de la malla de terreno: no se inventa cota
        area = sum(ring[i][0] * ring[(i + 1) % len(ring)][1] - ring[(i + 1) % len(ring)][0] * ring[i][1] for i in range(len(ring)))
        uv = b.get("roofUv") or [[0, 0]] * len(ring)
        if area < 0: ring = ring[::-1]; uv = uv[::-1]          # contorno antihorario visto desde arriba: normales hacia fuera
        anillos.append(ring)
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
    if suelo:
        asfalto = material_suelo("RUBIK_calzada", suelo, "ext-asfalto"); acera = material_suelo("RUBIK_senda", suelo, "ext-acera")
    else:
        asfalto = material("RUBIK_calzada", (.075, .075, .08), .9); acera = material("RUBIK_senda", (.42, .40, .37), .9)
    RV, RF = [], []; n_calles = 0; secciones = []
    orden = {"motorway": 6, "trunk": 6, "primary": 5, "secondary": 4, "tertiary": 3}
    for r in u.get("roads", []):
        if r.get("tunnel"): continue
        pts = [to_blender(x, y, origin) for x, y in r["pathPlanMm"]]; dense = []
        for a, c in zip(pts, pts[1:]):
            L = math.hypot(c[0] - a[0], c[1] - a[1]); k = max(1, int(L))
            for i in range(k): dense.append((a[0] + (c[0] - a[0]) * i / k, a[1] + (c[1] - a[1]) * i / k))
        dense.append((pts[-1][0], pts[-1][1]))
        w = float(r.get("widthM") or 5) / 2; lift = .06 + .006 * orden.get(r["highway"], 1); mi = 1 if r["highway"] in SENDAS else 0
        prev = None; sec = {"w": w, "pts": []} if r["highway"] in CALZADAS_CON_ACERA and not r.get("bridge") else None
        for i, (x, y) in enumerate(dense):
            a = dense[max(0, i - 1)]; c = dense[min(len(dense) - 1, i + 1)]; dx, dy = c[0] - a[0], c[1] - a[1]; L = math.hypot(dx, dy) or 1
            nx, ny = -dy / L * w, dx / L * w
            zl, zr = gz(x + nx, y + ny), gz(x - nx, y - ny)
            if zl is None or zr is None:
                prev = None
                if sec: sec["pts"].append(None)
                continue
            sube = 0.0
            for t in (.25, .5, .75):
                zt = gz(x + nx * (1 - 2 * t), y + ny * (1 - 2 * t))
                if zt is not None: sube = max(sube, zt - (zl + (zr - zl) * t))
            zl += sube; zr += sube
            k = len(RV); RV.extend([(x + nx, y + ny, zl + lift), (x - nx, y - ny, zr + lift)])
            if sec: sec["pts"].append((x, y, nx / w, ny / w, zl + lift, zr + lift))
            if prev is not None: RF.append(((prev, prev + 1, k + 1, k), mi))
            prev = k
        n_calles += 1
        if sec: secciones.append(sec)
    calles = objeto("RUBIK_calles", RV, RF, [asfalto, acera], "site-road") if RF else None
    aceras_ob = None; n_aceras = 0
    if suelo and secciones:
        AV, AF, n_aceras = aceras(secciones, gz, anillos, huella_proyecto())
        if AF:
            bordillo = material_suelo("RUBIK_bordillo", suelo, "ext-bordillo", caja=True, relieve=.3); pisada = material_suelo("RUBIK_acera", suelo, "ext-acera")
            aceras_ob = objeto("RUBIK_aceras", AV, AF, [bordillo, pisada], "site-sidewalk")
            for poly in aceras_ob.data.polygons: poly.use_smooth = False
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
    if suelo:
        txt = (f"suelo cercano PBR a escala real (CC0, Poly Haven): asfalto, sendas de adoquín, {n_aceras} tramos de acera de {ACERA['ancho']:.1f} m "
               f"con bordillo de {ACERA['alto'] * 100:.0f} cm en {len(secciones)} calzadas con tráfico (interrumpidas en cruces, edificios y huella del "
               f"proyecto) y detalle de césped/grava/hormigón sobre la ortofoto sin cambiar su color medio (tono {TONO_ORTOFOTO['saturacion']:.2f} sat., "
               f"{TONO_ORTOFOTO['valor']:.2f} valor); vecinos en gris de maqueta")
    else:
        txt = "suelo cercano de maqueta: calzadas y sendas en color plano, sin aceras ni bordillos; ortofoto sin detalle"
    return {"edificios": n_ok, "edificiosFueraDeMalla": n_fuera, "calles": n_calles, "muros": len(BF) // 5, "alturas": hs, "aceras": n_aceras,
            "objetos": [o.name for o in (ed, calles, aceras_ob, muros) if o], "atribucion": atr, "suelo": txt}


if __name__ == "__main__" and "--" in sys.argv:
    print(json.dumps(importar(sys.argv[sys.argv.index("--") + 1]), ensure_ascii=False, indent=1))
