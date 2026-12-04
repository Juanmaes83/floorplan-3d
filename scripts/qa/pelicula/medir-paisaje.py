# «Desde el paisaje» · medición del camino de cámara SIN renderizar, con tres medidas separadas por fotograma:
#  1. Altura sobre la MALLA DE TERRENO (solo el objeto de terreno, rol «site-terrain»): rayo vertical contra su BVH; negativa
#     = cámara bajo el terreno.
#  2. EDIFICIO: distancia mínima del ojo a la geometría construida (muros, suelos, techos, cubierta, huecos y hojas) y si el ojo
#     está DENTRO de la huella (sobre un suelo de estancia y por debajo de la altura de muro).
#  3. PASO POR LA PUERTA: sobre TODA la serie se sigue la distancia con signo del ojo al plano medio del hueco real de la
#     entrada (rubik-estancias.json › entrance: normal «outward», anchura widthMm y altura heightMm; centro lateral y cota de
#     suelo tomados de las mallas del hueco con su rubik_id). Cada cambio de signo es un cruce del plano; el punto de corte se
#     compara con el rectángulo del hueco (márgenes lateral y superior en metros). Además, cada tramo entre fotogramas se
#     lanza como rayo contra la geometría construida: si la corta, la cámara atraviesa un muro, una hoja u otro elemento.
#     Corrección del 04/12 (Codex, reproducción de fa9b2127): el cambio de huella llega fotogramas después de cruzar el plano,
#     así que el cruce ya no se busca solo en ese cambio.
# Además: fracción del encuadre tapada a menos de 1,5 m, por rol (16×9 rayos), como medir-camara.py.
#  4. BORDE DE LA MALLA (C3.3, encuadre): rejilla de 65×37 rayos (≈1°) que cubre el encuadre de borde a borde; un rayo que mira hacia
#     abajo y no toca la malla de terreno ve el vacío más allá de su borde. Por fotograma: fracción de esos rayos («fueraDeTerreno»)
#     y la peor inclinación bajo el horizonte entre ellos (grados): cerca de 0° es la línea del horizonte; más abajo, el borde.
#     «sinMallaMinElevDeg»: elevación mínima (grados sobre la horizontal) de los rayos del encuadre que no tocan la malla. Si es
#     ≥ 0, lo que se ve por encima de la silueta del terreno es cielo; un valor pequeño indica una cresta casi rasante.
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
ROTULOS = "RUBIK_rotulos_paisaje"  # colección del rótulo fijo en pantalla (texto y fondo), que cuelga de la cámara
es_rotulo = lambda ob: any(c.name == ROTULOS for c in ob.users_collection)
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

def bvh(objs, dg, etiquetas=None):
    V, F = [], []
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); mw = ev.matrix_world; n0 = len(V)
        V.extend(mw @ v.co for v in me.vertices); F.extend([n0 + j for j in p.vertices] for p in me.polygons)
        if etiquetas is not None: etiquetas.extend([f"{rol(o)}:{o.get('rubik_id') or o.name}"] * len(me.polygons))
        ev.to_mesh_clear()
    return BVHTree.FromPolygons(V, F) if F else None

def preparar(dg):
    global H_MURO
    mallas = [o for o in bpy.data.objects if o.type == "MESH" and not o.hide_render]
    B["terreno"] = bvh([o for o in mallas if rol(o) == "site-terrain"], dg)
    B["edificioCaras"] = []; B["edificio"] = bvh([o for o in mallas if rol(o) in EDIFICIO], dg, B["edificioCaras"])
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
    dist = cerca = None
    if B["edificio"]:
        nn = B["edificio"].find_nearest(o)
        if nn[0] is not None: dist = round(nn[3], 3); cerca = B["edificioCaras"][nn[2]]
    dentro = False
    if B["suelos"]:
        hit = B["suelos"].ray_cast(Vector((o.x, o.y, o.z + 0.01)), Vector((0, 0, -1)))
        dentro = hit[0] is not None and o.z < H_MURO
    fr = [v for v in cam.data.view_frame(scene=sc)]; tr, br, bl, tl = fr; roles = {}; n = NX * NY
    fuera = 0; peor = None; cielo = None; BX, BY = 65, 37
    if B["terreno"]:
        for y in range(BY):
            for x in range(BX):
                u, v = x / (BX - 1), y / (BY - 1); w = (R @ (tl.lerp(tr, u)).lerp(bl.lerp(br, u), v)).normalized()
                if B["terreno"].ray_cast(o, w)[0] is None:   # rayo que no toca la malla: cielo o, si mira hacia abajo, borde
                    e = math.degrees(math.asin(max(-1, min(1, w.z)))); cielo = e if cielo is None else min(cielo, e)
                    if w.z < 0: fuera += 1; peor = -e if peor is None else max(peor, -e)
    # Silueta exacta del terreno en el ancho del encuadre: la rejilla anterior tiene ≈1° de paso y una cresta a menos de 1° bajo la
    # horizontal podría quedar entre dos filas. Por acimut (65 en el ancho del encuadre, con un 5 % de margen) se busca por bisección
    # la elevación a la que el rayo deja de tocar la malla (0,0005°). «crestaMinDeg» < 0 significa que en algún acimut queda una
    # franja de vacío bajo el horizonte; se cuenta como visible si la parte alta del encuadre llega a esa elevación.
    cresta = None; arriba = None
    if B["terreno"]:
        ws = [(R @ c).normalized() for c in (tl, tr)]; az = [math.atan2(w.y, w.x) for w in ws]
        da = (az[1] - az[0] + math.pi) % (2 * math.pi) - math.pi
        arriba = max(math.degrees(math.asin(max(-1, min(1, (R @ tl.lerp(tr, k / 8)).normalized().z)))) for k in range(9))  # borde superior, conservador
        for i in range(65):
            a = az[0] + da * (-.05 + 1.1 * i / 64); ray = lambda e: Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
            lo, hi = math.radians(-20), math.radians(20)
            if B["terreno"].ray_cast(o, ray(lo))[0] is None: cresta = -20.0 if cresta is None else min(cresta, -20.0); continue
            if B["terreno"].ray_cast(o, ray(hi))[0] is not None: continue
            for _ in range(32):
                m = (lo + hi) / 2
                if B["terreno"].ray_cast(o, ray(m))[0] is None: hi = m
                else: lo = m
            cresta = math.degrees(hi) if cresta is None else min(cresta, math.degrees(hi))
    for y in range(NY):
        for x in range(NX):
            u, v = (x + .5) / NX, (y + .5) / NY; w = (R @ (tl.lerp(tr, u)).lerp(bl.lerp(br, u), v)).normalized()
            ok, loc, _n, _i, ob, _m = sc.ray_cast(dg, o, w); q = o
            while ok and es_rotulo(ob):  # el rótulo fijo en pantalla no tapa la escena: el rayo sigue detrás
                q = loc + w * 1e-4; ok, loc, _n, _i, ob, _m = sc.ray_cast(dg, q, w)
            if ok and (loc - o).length < CERCA: k = rol(ob) or "otro"; roles[k] = roles.get(k, 0) + 1
    FILAS.append({"f": sc.frame_current, "ojo": [round(c, 3) for c in o], "cabeceoDeg": round(math.degrees(math.asin(max(-1, min(1, d.z)))), 2), "mirada": [round(c, 5) for c in d],
                  "alturaTerrenoM": alt, "distEdificioM": dist, "elementoCercano": cerca, "dentro": dentro,
                  "fueraDeTerreno": round(fuera / (BX * BY), 4), "fueraDeTerrenoPeorDeg": None if peor is None else round(peor, 2),
                  "sinMallaMinElevDeg": None if cielo is None else round(cielo, 3),
                  "crestaMinDeg": None if cresta is None else round(cresta, 4), "encuadreArribaDeg": None if arriba is None else round(arriba, 3),
                  "vacioBajoHorizonteVisible": bool(cresta is not None and cresta < 0 and arriba is not None and arriba > cresta),
                  "tapado15": round(sum(roles.values()) / n, 3), "tapado15PorRol": {k: round(c / n, 3) for k, c in roles.items()}})

class _Render:
    def render(self, **k):
        medir(); open(bpy.context.scene.render.filepath, "wb").write(PNG); return {"FINISHED"}
bpy.ops.render = _Render()

def plano_puerta():
    """Plano medio del hueco real: centro lateral y cota de suelo de sus mallas; normal hacia fuera; anchura y altura declaradas."""
    if "puerta" not in B or not ENT: return None
    lo, hi = B["puerta"]; c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    n = Vector((ENT["outward"]["x"], -ENT["outward"]["y"], 0)).normalized(); s = n.cross(Vector((0, 0, 1))).normalized()
    return c, n, s, ENT["widthMm"] / 1000, ENT["heightMm"] / 1000

def cruces_plano(filas):
    """Todos los cruces del plano del hueco en la serie (cambio de signo de la distancia con signo), con el punto de corte
    respecto al rectángulo del hueco."""
    pp = plano_puerta()
    if not pp: return []
    c, n, s, w, H = pp; res = []
    for a, b in zip(filas, filas[1:]):
        P, Q = Vector(a["ojo"]), Vector(b["ojo"]); d0, d1 = (P - c).dot(n), (Q - c).dot(n)
        if (d0 > 0) == (d1 > 0): continue
        t = d0 / (d0 - d1); X = P.lerp(Q, t); lat = (X - c).dot(s); alt = X.z - c.z
        mlat, msup, minf = w / 2 - abs(lat), H - alt, alt
        res.append({"de": a["f"], "a": b["f"], "sentido": "entra" if d1 <= 0 else "sale", "punto": [round(v, 3) for v in X],
                    "lateralM": round(lat, 3), "alturaSobreUmbralM": round(alt, 3), "margenLateralM": round(mlat, 3),
                    "margenSuperiorM": round(msup, 3), "dentroDelHueco": mlat > 0 and msup > 0 and minf > 0})
    return res

def atraviesa(filas):
    """Tramos entre fotogramas que cortan geometría construida (rayo del ojo de un fotograma al del siguiente)."""
    T = B.get("edificio"); res = []
    if not T: return res
    for a, b in zip(filas, filas[1:]):
        P, Q = Vector(a["ojo"]), Vector(b["ojo"]); L = (Q - P).length
        if L < 1e-6: continue
        hit = T.ray_cast(P, (Q - P) / L, L)
        if hit[0] is not None: res.append({"de": a["f"], "a": b["f"], "elemento": B["edificioCaras"][hit[2]], "punto": [round(v, 3) for v in hit[0]]})
    return res

try:
    runpy.run_path(KIT, run_name="__main__")
finally:
    huella = [{"de": p["f"], "a": q["f"], "sentido": "entra" if q["dentro"] else "sale"} for p, q in zip(FILAS, FILAS[1:]) if p["dentro"] != q["dentro"]]
    cruces = cruces_plano(FILAS); paso = atraviesa(FILAS)
    entradas = [c for c in cruces if c["sentido"] == "entra"]; primera = entradas[0] if entradas else None
    alt = [x["alturaTerrenoM"] for x in FILAS if x["alturaTerrenoM"] is not None and not x["dentro"]]
    fuera = [x for x in FILAS if primera and x["f"] <= primera["de"]]
    sin_alt = [x["f"] for x in FILAS if x["alturaTerrenoM"] is None and not x["dentro"]]
    res = {"kit": KIT, "argumentos": extra, "rejilla": [NX, NY], "cercaM": CERCA, "contactoM": CONTACTO, "alturaMuroM": H_MURO,
           "entrada": ENT, "puertaBBox": B.get("puerta"), "puertaPiezas": B.get("puertaPiezas"), "fotogramas": len(FILAS),
           "plano": (lambda pp: pp and {"centro": [round(v, 3) for v in pp[0]], "normalFuera": [round(v, 3) for v in pp[1]], "anchoM": pp[3], "altoM": pp[4]})(plano_puerta()),
           "resumen": {
               "alturaTerrenoMinM_fuera": min(alt) if alt else None,
               "fotogramasSinTerrenoDebajo_fuera": sin_alt,
               "fotogramasBajoTerreno": [x["f"] for x in FILAS if x["alturaTerrenoM"] is not None and x["alturaTerrenoM"] < 0],
               "fotogramasAMenosDe04mDelTerreno_fuera": [x["f"] for x in FILAS if x["alturaTerrenoM"] is not None and x["alturaTerrenoM"] < .4 and not x["dentro"]],
               "distEdificioMinM_antesDelCruce": min((x["distEdificioM"] for x in fuera if x["distEdificioM"] is not None), default=None),
               "fotogramasContactoEdificio": [x["f"] for x in FILAS if x["distEdificioM"] is not None and x["distEdificioM"] < CONTACTO],
               "contactoPorElemento": (lambda L: {e: [min(L[e]), max(L[e]), len(L[e])] for e in L})(
                   {e: [x["f"] for x in FILAS if x["elementoCercano"] == e and x["distEdificioM"] is not None and x["distEdificioM"] < CONTACTO] for e in {x["elementoCercano"] for x in FILAS if x["distEdificioM"] is not None and x["distEdificioM"] < CONTACTO}}),
               "crucesPlanoPuerta": cruces,
               "primeraEntrada": primera,
               "tramosQueAtraviesanGeometria": paso,
               "cambiosHuella": huella,
               "dentroDeLaHuellaAntesDelCruce": [x["f"] for x in fuera if x["dentro"]],
               "entradasHuellaAntesDelCruce": [h for h in huella if h["sentido"] == "entra" and (not primera or h["a"] <= primera["de"])],
               "entraSoloPorLaPuerta": bool(cruces) and len(cruces) == 1 and cruces[0]["sentido"] == "entra" and cruces[0]["dentroDelHueco"]
                                       and not paso and not [x for x in fuera if x["dentro"]],
               "tapado15Max": max((x["tapado15"] for x in FILAS), default=None),
               "giroMiradaMaxDegPorFotograma": (lambda g: {"max": max(g, default=0), "f": (g.index(max(g)) if g else None), "fotogramasPorEncimaDe15": [i for i, v in enumerate(g) if v > 1.5]})(
                   [round(math.degrees(Vector(a["mirada"]).angle(Vector(b["mirada"]))), 3) for a, b in zip(FILAS, FILAS[1:])]),
               "bordeDeMalla": {"fotogramasConRayosFuera": [x["f"] for x in FILAS if x["fueraDeTerreno"] > 0],
                                "fraccionMax": max((x["fueraDeTerreno"] for x in FILAS), default=None),
                                "peorInclinacionDeg": max((x["fueraDeTerrenoPeorDeg"] for x in FILAS if x["fueraDeTerrenoPeorDeg"] is not None), default=None),
                                "vacioBajoHorizonteVisible": [x["f"] for x in FILAS if x["vacioBajoHorizonteVisible"]],
                                "crestaMinDeg": min((x["crestaMinDeg"] for x in FILAS if x["crestaMinDeg"] is not None), default=None)}},
           "serie": FILAS}
    json.dump(res, open(SALIDA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"medidos": len(FILAS), "salida": SALIDA, "crucesPlano": len(cruces), "atraviesa": len(paso)}))
if not FILAS:
    raise SystemExit("medir-paisaje: ningún fotograma medido (¿carpeta de salida con fotogramas de una tanda anterior?); usa una carpeta vacía")
