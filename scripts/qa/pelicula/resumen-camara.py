# Resumen por plano de la medición de cámara (camara.json de medir-camara.py) frente al guion del ZIP.
# Por plano: giro de rumbo entre fotogramas consecutivos (máximo, p95, fotogramas con más de UMBRAL_GIRO grados),
# cabeceo (mínimo y máximo; casi vertical si baja de -80°), fracción del encuadre tapada a menos de 0,8 m
# (máximo, fotogramas por encima de UMBRAL_TAPADO) y distancia mínima a la escena.
# uso: python3 -I resumen-camara.py <camara.json> <rubik-pelicula-guion.json> <resumen.json>
# Salida: 0 siempre que lea las entradas (es una medición, no un veredicto); 2 si falta o está dañada una entrada.
import json, sys

UMBRAL_GIRO, UMBRAL_TAPADO, VERTICAL = 8.0, 0.2, -80.0

def p95(v):
    v = sorted(v); return v[min(len(v) - 1, int(0.95 * len(v)))] if v else None

def main(cam_p, guion_p, out_p):
    try:
        cam = json.load(open(cam_p, encoding="utf-8")); guion = json.load(open(guion_p, encoding="utf-8"))
        serie = cam["serie"]; planos = guion["shots"]
    except (OSError, ValueError, KeyError) as e:
        json.dump({"error": str(e)}, open(out_p, "w", encoding="utf-8")); print("error:", e); return 2
    # el giro se mide entre fotogramas consecutivos medidos; si la tanda no es continua, se normaliza por fotograma
    for p, q in zip(serie, serie[1:]):
        paso = max(1, q["f"] - p["f"]); q["giroPorFotograma"] = round(abs(q.get("giroRumboDeg", 0)) / paso, 3)
    res = {"camara": cam_p, "guion": guion_p, "efecto": guion.get("effect"), "revision": guion.get("revision"),
           "umbrales": {"giroDegPorFotograma": UMBRAL_GIRO, "tapadoCerca": UMBRAL_TAPADO, "cabeceoCasiVerticalDeg": VERTICAL,
                        "cercaM": cam.get("umbralCercaM"), "rejilla": cam.get("rejilla")},
           "fotogramasMedidos": len(serie), "planos": []}
    for pl in planos:
        a, b = pl["frames"]; s = [x for x in serie if a <= x["f"] <= b]
        if not s: res["planos"].append({"id": pl["id"], "fotogramas": [a, b], "medidos": 0}); continue
        g = [x["giroPorFotograma"] for x in s if "giroPorFotograma" in x and x["f"] != a]
        t = [x["tapadoCerca"] for x in s]; c = [x["cabeceoDeg"] for x in s]
        dmin = [x["distMinM"] for x in s if x["distMinM"] is not None]
        res["planos"].append({
            "id": pl["id"], "fotogramas": [a, b], "medidos": len(s),
            "giroMaxDegPorFotograma": max(g) if g else None, "giroP95": p95(g),
            "fotogramaGiroMax": max((x for x in s if "giroPorFotograma" in x and x["f"] != a), key=lambda x: x["giroPorFotograma"], default={}).get("f"),
            "fotogramasGiroAlto": [x["f"] for x in s if x.get("giroPorFotograma", 0) > UMBRAL_GIRO and x["f"] != a],
            "cabeceoDeg": [min(c), max(c)], "fotogramasCasiVerticales": [x["f"] for x in s if x["cabeceoDeg"] < VERTICAL],
            "tapadoMax": max(t), "fotogramaTapadoMax": max(s, key=lambda x: x["tapadoCerca"])["f"],
            "fotogramasTapadoAlto": [x["f"] for x in s if x["tapadoCerca"] > UMBRAL_TAPADO],
            "rolesTapado": sorted({r for x in s if x["tapadoCerca"] > UMBRAL_TAPADO for r in x["rolesCerca"]}),
            "distMinM": min(dmin) if dmin else None, "focalMm": sorted({x["focalMm"] for x in s})})
    json.dump(res, open(out_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for p in res["planos"]:
        if p.get("medidos"):
            print(f'{p["id"]:10s} {p["fotogramas"]} giroMax {p["giroMaxDegPorFotograma"]} (f{p["fotogramaGiroMax"]}) p95 {p["giroP95"]} '
                  f'altos {len(p["fotogramasGiroAlto"])} cabeceo {p["cabeceoDeg"]} vert {len(p["fotogramasCasiVerticales"])} '
                  f'tapado {p["tapadoMax"]} (f{p["fotogramaTapadoMax"]}) altos {len(p["fotogramasTapadoAlto"])} {p["rolesTapado"]} dmin {p["distMinM"]}')
    return 0

if __name__ == "__main__":
    if len(sys.argv) != 4: print(__doc__ or "uso: resumen-camara.py <camara.json> <guion.json> <resumen.json>"); sys.exit(2)
    sys.exit(main(*sys.argv[1:]))
