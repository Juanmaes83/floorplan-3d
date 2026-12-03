# Medición del camino de cámara del kit de rodaje SIN renderizar (Maqueta abierta, Desde el paisaje, Pieza a pieza).
# Ejecuta el kit real del ZIP con sus mismos argumentos y sustituye solo el render: en cada fotograma registra la cámara
# evaluada (posición, rumbo, cabeceo, focal) y lanza una rejilla de 16×9 rayos por el encuadre para medir qué fracción
# queda tapada por geometría a menos de 0,8 m (muro rozando la cámara) y la distancia mínima a la escena.
# uso: blender --background --factory-startup --python medir-camara.py -- <argumentos del kit> --medir-kit <rubik_blender_rodaje.py> --medir-salida <camara.json>
#   (mismos argumentos que rodar.sh pasa al kit; la carpeta de salida del kit recibe PNG de 1×1 en lugar de fotogramas)
import bpy, json, math, runpy, struct, sys, zlib
from mathutils import Vector

a = sys.argv; i = a.index("--"); extra = a[i + 1:]
def saca(n):
    k = extra.index(n); v = extra[k + 1]; del extra[k:k + 2]; return v
KIT, SALIDA = saca("--medir-kit"), saca("--medir-salida")
sys.argv = [KIT, "--", *extra]
CERCA, NX, NY = 0.8, 16, 9

def png1x1():
    raw = b"\x00\x80\x80\x80"; ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
PNG = png1x1(); FILAS = []

def rol(o):
    while o is not None:
        r = o.get("rubik_role")
        if r: return r
        o = o.parent
    return None

def medir():
    sc = bpy.context.scene; cam = sc.camera; mw = cam.matrix_world; R = mw.to_3x3(); o = mw.translation.copy()
    d = (R @ Vector((0, 0, -1))).normalized()
    fr = [v for v in cam.data.view_frame(scene=sc)]  # esquinas en espacio de cámara: sup-der, inf-der, inf-izq, sup-izq
    tr, br, bl, tl = fr; dg = bpy.context.evaluated_depsgraph_get(); dist, roles = [], {}
    for y in range(NY):
        for x in range(NX):
            u, v = (x + .5) / NX, (y + .5) / NY
            p = (tl.lerp(tr, u)).lerp(bl.lerp(br, u), v); w = (R @ p).normalized()
            hit, loc, _n, _i, obj, _m = sc.ray_cast(dg, o, w)
            if hit:
                t = (loc - o).length; dist.append(t)
                if t < CERCA: roles[rol(obj) or "otro"] = roles.get(rol(obj) or "otro", 0) + 1
            else: dist.append(math.inf)
    n = NX * NY; cerca = sum(1 for t in dist if t < CERCA)
    FILAS.append({"f": sc.frame_current, "ojo": [round(c, 3) for c in o], "dir": [round(c, 4) for c in d],
                  "rumboDeg": round(math.degrees(math.atan2(d.y, d.x)), 2), "cabeceoDeg": round(math.degrees(math.asin(max(-1, min(1, d.z)))), 2),
                  "focalMm": round(cam.data.lens, 2), "tapadoCerca": round(cerca / n, 3), "rolesCerca": roles,
                  "distMinM": round(min(dist), 3) if dist and min(dist) < math.inf else None})

class _Render:
    def render(self, **k):
        medir(); open(bpy.context.scene.render.filepath, "wb").write(PNG); return {"FINISHED"}
bpy.ops.render = _Render()
try:
    runpy.run_path(KIT, run_name="__main__")
finally:
    gir = []
    for p, q in zip(FILAS, FILAS[1:]):
        dr = (q["rumboDeg"] - p["rumboDeg"] + 180) % 360 - 180; q["giroRumboDeg"] = round(dr, 2); gir.append((abs(dr), q["f"], q["cabeceoDeg"]))
    tap = sorted(((x["tapadoCerca"], x["f"], x["rolesCerca"]) for x in FILAS), reverse=True)
    json.dump({"kit": KIT, "argumentos": extra, "umbralCercaM": CERCA, "rejilla": [NX, NY], "fotogramas": len(FILAS),
               "mayoresGirosRumbo": [{"f": f, "giroDeg": g, "cabeceoDeg": c} for g, f, c in sorted(gir, reverse=True)[:12]],
               "mayorTapadoCerca": [{"f": f, "fraccion": t, "roles": r} for t, f, r in tap[:12]], "serie": FILAS},
              open(SALIDA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"medidos": len(FILAS), "salida": SALIDA}))
