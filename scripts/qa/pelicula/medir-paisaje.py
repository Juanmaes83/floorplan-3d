# «Desde el paisaje» · medición del camino de cámara SIN renderizar, con tres medidas separadas por fotograma:
#  1. Altura sobre la MALLA DE TERRENO (solo el objeto de terreno, rol «site-terrain»): rayo vertical contra su BVH; negativa
#     = cámara bajo el terreno.
#  2. EDIFICIO: distancia mínima del ojo a la geometría construida (muros, suelos, techos, cubierta, huecos y hojas) y si el ojo
#     está DENTRO de la huella (sobre un suelo de estancia y por debajo de la altura de muro).
#  3. PASO POR LA PUERTA: en cada cambio fuera → dentro, el segmento entre fotogramas debe cortar el plano del hueco real de
#     la entrada (rubik-estancias.json › entrance) dentro de su anchura y altura.
# Además: fracción del encuadre tapada a menos de 1,5 m, por rol (16×9 rayos), como medir-camara.py.
# uso: blender --background --factory-startup --python medir-paisaje.py -- <argumentos del kit> --medir-kit <kit> --medir-salida <json>
#   La carpeta de salida del kit debe estar vacía (el kit reanuda). Código 1 si no se mide ningún fotograma.
import bpy, json, math, runpy, struct, sys, zlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a = sys.argv; i = a.index("--"); extra = a[i + 1:]
def saca(n):
    k = extra.index(n); v = extra[k + 1]; del extra[k:k + 2]; return v
KIT, SALIDA = saca("--medir-kit"), saca("--medir-salida")
pos = [x for x in extra if not x.startswith("--")][:3]; PKG = Path(pos[1]).resolve()
sys.argv = [KIT, "--", *extra]
NX, NY, CERCA, CONTACTO = 16, 9, 1.5, 0.2
EDIFICIO = {"wall", "room", "ceiling", "roof", "opening", "opening-leaf", "fixture"}
ENT = json.loads((PKG / "rubik-estancias.json").read_bytes()).get("entrance")
H_MURO = None

def png1x1():
    raw = b"\x00\x80\x80\x80"; ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
PNG = png1x1(); FILAS = []; B = {}

def rol(o):
    while o is not None:
        r = o.get("rubik_role")
        if r: return r
        o = o.parent
    return None

def bvh(objs, dg):
    V, F = [], []
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); mw = ev.matrix_world; n0 = len(V)
        V.extend(mw @ v.co for v in me.vertices); F.extend([n0 + j for j in p.vertices] for p in me.polygons); ev.to_mesh_clear()
    return BVHTree.FromPolygons(V, F) if F else None

def preparar(dg):
    global H_MURO
    mallas = [o for o in bpy.data.objects if o.type == "MESH" and not o.hide_render]
    B["terreno"] = bvh([o for o in mallas if rol(o) == "site-terrain"], dg)
    B["edificio"] = bvh([o for o in mallas if rol(o) in EDIFICIO], dg)
    B["suelos"] = bvh([o for o in mallas if rol(o) == "room"], dg)
    muros = [o.matrix_world @ Vector(c) for o in mallas if rol(o) == "wall" for c in o.bound_box]
    H_MURO = max(p.z for p in muros) if muros else 3.0
    # Hueco real de la entrada: el objeto «opening» cuyo id es el de la entrada (o el más cercano a su centro declarado).
    ops = [o for o in mallas if rol(o) == "opening"]
    cand = [o for o in ops if ENT and o.get("rubik_id") == ENT.get("openingId")]
    B["puertaPiezas"] = [o.name for o in cand]  # el marco viene en varias mallas con el mismo rubik_id: se usa su caja conjunta
    if cand:
        pts = [o.matrix_world @ Vector(c) for o in cand for c in o.bound_box]
        B["puerta"] = ([min(p[k] for p in pts) for k in range(3)], [max(p[k] for p in pts) for k in range(3)])

def medir():
    sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get()
    if not B: preparar(dg)
    cam = sc.camera; mw = cam.matrix_world; R = mw.to_3x3(); o = mw.translation.copy(); d = (R @ Vector((0, 0, -1))).normalized()
    alt = None
    if B["terreno"]:
        hit = B["terreno"].ray_cast(Vector((o.x, o.y, o.z + 1000.0)), Vector((0, 0, -1)))
        if hit[0] is not None: alt = round(o.z - hit[0].z, 3)
    dist = None
    if B["edificio"]:
        nn = B["edificio"].find_nearest(o); dist = round(nn[3], 3) if nn[0] is not None else None
    dentro = False
    if B["suelos"]:
        hit = B["suelos"].ray_cast(Vector((o.x, o.y, o.z + 0.01)), Vector((0, 0, -1)))
        dentro = hit[0] is not None and o.z < H_MURO
    fr = [v for v in cam.data.view_frame(scene=sc)]; tr, br, bl, tl = fr; roles = {}; n = NX * NY
    for y in range(NY):
        for x in range(NX):
            u, v = (x + .5) / NX, (y + .5) / NY; w = (R @ (tl.lerp(tr, u)).lerp(bl.lerp(br, u), v)).normalized()
            ok, loc, _n, _i, ob, _m = sc.ray_cast(dg, o, w)
            if ok and (loc - o).length < CERCA: k = rol(ob) or "otro"; roles[k] = roles.get(k, 0) + 1
    FILAS.append({"f": sc.frame_current, "ojo": [round(c, 3) for c in o], "cabeceoDeg": round(math.degrees(math.asin(max(-1, min(1, d.z)))), 2),
                  "alturaTerrenoM": alt, "distEdificioM": dist, "dentro": dentro,
                  "tapado15": round(sum(roles.values()) / n, 3), "tapado15PorRol": {k: round(c / n, 3) for k, c in roles.items()}})

class _Render:
    def render(self, **k):
        medir(); open(bpy.context.scene.render.filepath, "wb").write(PNG); return {"FINISHED"}
bpy.ops.render = _Render()

def cruce(p, q):
    """Punto donde el segmento p→q corta el plano vertical medio del hueco de la puerta, y si cae dentro del hueco."""
    if "puerta" not in B: return None
    lo, hi = B["puerta"]; c = Vector([(lo[k] + hi[k]) / 2 for k in range(3)]); dx, dy = hi[0] - lo[0], hi[1] - lo[1]
    nrm = Vector((1, 0, 0)) if dx < dy else Vector((0, 1, 0))  # el hueco es delgado en la dirección del grosor del muro
    P, Q = Vector(p), Vector(q); den = (Q - P).dot(nrm)
    if abs(den) < 1e-9: return {"corta": False}
    t = (c - P).dot(nrm) / den
    if not 0 <= t <= 1: return {"corta": False, "t": round(t, 3)}
    X = P.lerp(Q, t); tol = .02
    dentro = all(lo[k] - tol <= X[k] <= hi[k] + tol for k in range(3) if abs(nrm[k]) < .5)
    return {"corta": True, "punto": [round(v, 3) for v in X], "dentroDelHueco": dentro}

try:
    runpy.run_path(KIT, run_name="__main__")
finally:
    cruces = []
    for p, q in zip(FILAS, FILAS[1:]):
        if p["dentro"] != q["dentro"]:
            cruces.append({"de": p["f"], "a": q["f"], "sentido": "entra" if q["dentro"] else "sale", "puerta": cruce(p["ojo"], q["ojo"])})
    alt = [x["alturaTerrenoM"] for x in FILAS if x["alturaTerrenoM"] is not None and not x["dentro"]]
    primera_entrada = next((c for c in cruces if c["sentido"] == "entra"), None)
    res = {"kit": KIT, "argumentos": extra, "rejilla": [NX, NY], "cercaM": CERCA, "contactoM": CONTACTO, "alturaMuroM": H_MURO,
           "entrada": ENT, "puertaBBox": B.get("puerta"), "puertaPiezas": B.get("puertaPiezas"), "fotogramas": len(FILAS),
           "resumen": {
               "alturaTerrenoMinM_fuera": min(alt) if alt else None,
               "fotogramasBajoTerreno": [x["f"] for x in FILAS if x["alturaTerrenoM"] is not None and x["alturaTerrenoM"] < 0],
               "fotogramasAMenosDe04mDelTerreno_fuera": [x["f"] for x in FILAS if x["alturaTerrenoM"] is not None and x["alturaTerrenoM"] < .4 and not x["dentro"]],
               "distEdificioMinM_fuera": min((x["distEdificioM"] for x in FILAS if not x["dentro"] and x["distEdificioM"] is not None), default=None),
               "fotogramasContactoEdificio": [x["f"] for x in FILAS if x["distEdificioM"] is not None and x["distEdificioM"] < CONTACTO],
               "cruces": cruces,
               "primeraEntrada": primera_entrada,
               "entraSoloPorLaPuerta": bool(cruces) and all(c["sentido"] == "entra" and (c["puerta"] or {}).get("dentroDelHueco") for c in cruces),
               "dentroAntesDeLaPuerta": [x["f"] for x in FILAS if x["dentro"] and primera_entrada and x["f"] <= primera_entrada["de"]],
               "tapado15Max": max((x["tapado15"] for x in FILAS), default=None)},
           "serie": FILAS}
    json.dump(res, open(SALIDA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"medidos": len(FILAS), "salida": SALIDA, "cruces": len(cruces)}))
if not FILAS:
    raise SystemExit("medir-paisaje: ningún fotograma medido (¿carpeta de salida con fotogramas de una tanda anterior?); usa una carpeta vacía")
