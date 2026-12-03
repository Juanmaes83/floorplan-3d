# Resumen por plano de la medición de cámara (camara.json de medir-camara.py) frente al guion del ZIP.
# Por plano: giro de la IMAGEN entre fotogramas consecutivos (rumbo del eje derecho de la cámara, válido también en
# cenital; máximo, p95, giro acumulado y fotogramas por encima de UMBRAL_GIRO grados/fotograma), cabeceo (casi vertical
# si baja de -80°), fracción del encuadre tapada a menos de 1,5 m y 2,5 m (máximo, fotogramas por encima de
# UMBRAL_TAPADO, roles que tapan) y distancia mínima a la escena. Los umbrales son orientativos: describen, no aprueban.
# uso: python3 -I resumen-camara.py <camara.json> <rubik-pelicula-guion.json> <resumen.json>
# Salida: 0 siempre que lea las entradas (es una medición, no un veredicto); 2 si falta o está dañada una entrada.
import json, sys

UMBRAL_GIRO, UMBRAL_TAPADO, VERTICAL = 1.5, 0.2, -80.0  # 1,5°/fotograma = 36°/s a 24 fps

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
        paso = max(1, q["f"] - p["f"]); g = q.get("giroImagenDeg", q.get("giroRumboDeg", 0))
        q["giroPorFotograma"] = round(abs(g) / paso, 3); q["_giro"] = g
    res = {"camara": cam_p, "guion": guion_p, "efecto": guion.get("effect"), "revision": guion.get("revision"),
           "umbrales": {"giroDegPorFotograma": UMBRAL_GIRO, "tapadoCerca": UMBRAL_TAPADO, "cabeceoCasiVerticalDeg": VERTICAL,
                        "tapadoM": cam.get("umbralesTapadoM"), "rejilla": cam.get("rejilla"),
                        "giro": "giroImagenDeg" if any("giroImagenDeg" in x for x in serie) else "giroRumboDeg"},
           "fotogramasMedidos": len(serie), "planos": []}
    for pl in planos:
        a, b = pl["frames"]; s = [x for x in serie if a <= x["f"] <= b]
        if not s: res["planos"].append({"id": pl["id"], "fotogramas": [a, b], "medidos": 0}); continue
        g = [x["giroPorFotograma"] for x in s if "giroPorFotograma" in x and x["f"] != a]
        tap = lambda x, u: x.get("tapado", {}).get(u, x["tapadoCerca"]); t = [tap(x, "1.5") for x in s]; t25 = [tap(x, "2.5") for x in s]
        c = [x["cabeceoDeg"] for x in s]; acum = round(sum(x.get("_giro", 0) for x in s if x["f"] != a), 2)
        dmin = [x["distMinM"] for x in s if x["distMinM"] is not None]
        res["planos"].append({
            "id": pl["id"], "fotogramas": [a, b], "medidos": len(s),
            "giroMaxDegPorFotograma": max(g) if g else None, "giroP95": p95(g),
            "fotogramaGiroMax": max((x for x in s if "giroPorFotograma" in x and x["f"] != a), key=lambda x: x["giroPorFotograma"], default={}).get("f"),
            "fotogramasGiroAlto": [x["f"] for x in s if x.get("giroPorFotograma", 0) > UMBRAL_GIRO and x["f"] != a],
            "giroAcumuladoDeg": acum,
            "cabeceoDeg": [min(c), max(c)], "fotogramasCasiVerticales": [x["f"] for x in s if x["cabeceoDeg"] < VERTICAL],
            "tapado15Max": max(t), "fotogramaTapado15Max": max(s, key=lambda x: tap(x, "1.5"))["f"], "tapado25Max": max(t25),
            "fotogramasTapado15Alto": [x["f"] for x in s if tap(x, "1.5") > UMBRAL_TAPADO],
            "rolesTapado15": sorted({r for x in s if tap(x, "1.5") > UMBRAL_TAPADO for r in x.get("rolesCerca15", x.get("rolesCerca", {}))}),
            "distMinM": min(dmin) if dmin else None, "focalMm": sorted({x["focalMm"] for x in s})})
    for x in serie: x.pop("_giro", None)
    json.dump(res, open(out_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for p in res["planos"]:
        if p.get("medidos"):
            print(f'{p["id"]:10s} {p["fotogramas"]} giroMax {p["giroMaxDegPorFotograma"]} (f{p["fotogramaGiroMax"]}) p95 {p["giroP95"]} '
                  f'acum {p["giroAcumuladoDeg"]} altos {len(p["fotogramasGiroAlto"])} cabeceo {p["cabeceoDeg"]} vert {len(p["fotogramasCasiVerticales"])} '
                  f'tapado1.5 {p["tapado15Max"]} (f{p["fotogramaTapado15Max"]}) 2.5 {p["tapado25Max"]} altos {len(p["fotogramasTapado15Alto"])} {p["rolesTapado15"]} dmin {p["distMinM"]}')
    return 0

if __name__ == "__main__":
    if len(sys.argv) != 4: print(__doc__ or "uso: resumen-camara.py <camara.json> <guion.json> <resumen.json>"); sys.exit(2)
    sys.exit(main(*sys.argv[1:]))
