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
ACERA = {"ancho": 1.8, "bordillo": 0.15, "alto": 0.14, "radio": 3.0}  # m: pisada, coronación del bordillo, altura sobre la calzada y
                                                                       # radio del bordillo en las esquinas de los cruces
SUELO_USOS = ("ext-asfalto", "ext-acera", "ext-bordillo", "ext-cesped", "ext-grava")
ALBEDO = {"ext-asfalto": 0.085, "ext-acera": 0.19, "ext-bordillo": 0.27}  # luminancia lineal media objetivo de cada superficie
SATURACION = {"ext-asfalto": 1.0, "ext-acera": 0.35, "ext-bordillo": 0.35}  # las losetas y el bordillo de Poly Haven son crema: con
                                                                       # su color se confundían con la fachada clara del proyecto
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


def cruces(secciones, tol=.05, fusion=1.0, brazo=1.0):
    """Nudos donde se encuentran dos calzadas con acera (vértice compartido o cruce de ejes). Geometría pura.
    Devuelve [{"x", "y", "brazos": [{"j", "s", "sentido", "dx", "dy", "w", "lon"}]}]: cada brazo sale del nudo por la sección j
    (posición s a lo largo de su eje, sentido ±1) con dirección unitaria (dx, dy), semiancho w y lon metros disponibles."""
    import math
    tramos = []                                         # (j, x0, y0, x1, y1, s0, s1) entre puntos válidos consecutivos
    for j, s in enumerate(secciones):
        acu = 0.0; prev = None
        for p in s["pts"]:
            if p is None:
                prev = None; continue
            if prev is not None:
                L = math.hypot(p[0] - prev[0], p[1] - prev[1])
                if L > 1e-9: tramos.append((j, prev[0], prev[1], p[0], p[1], acu, acu + L))
                acu += L
            prev = p
    celda = 4.0; rej = {}
    for i, t in enumerate(tramos):
        for gx in range(math.floor(min(t[1], t[3]) / celda), math.floor(max(t[1], t[3]) / celda) + 1):
            for gy in range(math.floor(min(t[2], t[4]) / celda), math.floor(max(t[2], t[4]) / celda) + 1):
                rej.setdefault((gx, gy), []).append(i)
    hits = []; vistos = set()
    for lista in rej.values():
        for a in range(len(lista)):
            for b in range(a + 1, len(lista)):
                i, k = sorted((lista[a], lista[b]))
                if (i, k) in vistos: continue
                vistos.add((i, k)); A, B = tramos[i], tramos[k]
                if A[0] == B[0]: continue
                ax, ay, bx, by = A[3] - A[1], A[4] - A[2], B[3] - B[1], B[4] - B[2]; den = ax * by - ay * bx
                LA, LB = math.hypot(ax, ay), math.hypot(bx, by)
                if abs(den) < 1e-9 * LA * LB: continue                     # paralelos: la unión en línea la cubre el vértice
                cx, cy = B[1] - A[1], B[2] - A[2]; t = (cx * by - cy * bx) / den; u = (cx * ay - cy * ax) / den
                if -tol / LA <= t <= 1 + tol / LA and -tol / LB <= u <= 1 + tol / LB:
                    t, u = min(1.0, max(0.0, t)), min(1.0, max(0.0, u))
                    hits.append((A[1] + ax * t, A[2] + ay * t, ((A[0], A[5] + (A[6] - A[5]) * t), (B[0], B[5] + (B[6] - B[5]) * u))))
    nudos = []
    for x, y, pares in hits:
        for n in nudos:
            if math.hypot(n["x"] - x, n["y"] - y) < fusion:
                n["pos"].extend(pares); break
        else:
            nudos.append({"x": x, "y": y, "pos": list(pares)})
    import bisect
    por_j = {}; corridas = {}
    for t in tramos: por_j.setdefault(t[0], []).append(t)
    for j, ts in por_j.items():
        cs = []
        for t in ts:
            if cs and abs(cs[-1][1] - t[5]) < 1e-9 and (cs[-1][2], cs[-1][3]) == (t[1], t[2]): cs[-1] = [cs[-1][0], t[6], t[3], t[4]]
            else: cs.append([t[5], t[6], t[3], t[4]])
        corridas[j] = [(c[0], c[1]) for c in cs]
    claves = {j: [t[5] for t in ts] for j, ts in por_j.items()}
    def punto(j, s):
        """(x, y) en la posición s del eje de la sección j."""
        ts = por_j.get(j, ()); i = max(0, bisect.bisect_right(claves[j], s + 1e-9) - 1) if ts else 0
        for t in ts[max(0, i - 1):i + 2]:
            if t[5] - 1e-9 <= s <= t[6] + 1e-9:
                f = (s - t[5]) / (t[6] - t[5]); return t[1] + (t[3] - t[1]) * f, t[2] + (t[4] - t[2]) * f
        return None
    def extremos(j, s):
        for a, b in corridas.get(j, ()):
            if a - 1e-6 <= s <= b + 1e-6: return a, b
        return s, s
    out = []
    for n in nudos:
        por = {}
        for j, s in n["pos"]: por.setdefault(j, []).append(s)
        brazos = []
        for j, ss in por.items():
            s = sum(ss) / len(ss); ini, fin = extremos(j, s)
            for sentido, lon in ((1, fin - s), (-1, s - ini)):
                if lon < brazo: continue
                q = punto(j, s + sentido * min(4.0, lon))
                if q is None: continue
                dx, dy = q[0] - n["x"], q[1] - n["y"]; L = math.hypot(dx, dy) or 1
                brazos.append({"j": j, "s": s, "sentido": sentido, "dx": dx / L, "dy": dy / L, "w": secciones[j]["w"], "lon": lon})
        if len({b["j"] for b in brazos}) >= 2:
            brazos.sort(key=lambda b: math.atan2(b["dy"], b["dx"]))
            out.append({"x": n["x"], "y": n["y"], "brazos": brazos})
    return out


def aceras(secciones, gz, excluir=(), cajas=(), ancho=ACERA["ancho"], bordillo=ACERA["bordillo"], alto=ACERA["alto"],
           radio=ACERA["radio"], vados=(), info=None):
    """Aceras con bordillo a los dos lados de cada calzada con tráfico. Geometría pura (sin Blender; la prueba la llama).
    secciones: [{"w": semiancho, "pts": [(x, y, ux, uy, zl, zr) | None, ...]}], con (ux, uy) la normal unitaria a la IZQUIERDA del
    sentido de la vía y zl/zr la cota de la superficie de la calzada en su borde izquierdo/derecho; gz(x, y) → cota del terreno o
    None. En los CRUCES (cruces()) cada esquina entre dos brazos se cierra con un cuarto de círculo de acera de `radio` en el
    bordillo, tangente a las dos aceras, que se recortan justo en los puntos de tangencia (sin huecos ni solapes); el asfalto
    entre el bordillo curvo y la esquina de las dos calzadas se rellena. En la cara exterior de una unión en ángulo (calles que
    terminan en el nudo) la acera gira alrededor del nudo. Sin acera sobre otra calzada, sobre la propia en una curva cerrada,
    dentro de un edificio vecino (excluir: anillos) o en la huella del proyecto (cajas: (x0, y0, x1, y1)). La coronación queda
    `alto` sobre la calzada y siempre 3 cm por encima del terreno; en un VADO ((x, y, semilargo, (j, lado)) en el bordillo) el
    bordillo baja a 2 cm y la pisada sube en rampa hasta la coronación (transición de 0,9 m a cada lado). El vado solo se aplica a
    la acera recta de la sección j y el lado indicados (nunca a otra calle ni a las piezas de esquina) y el tramo rebajado se corta
    exactamente en sus extremos (secciones insertadas), de modo que el rebaje existe en la geometría con su ancho completo.
    Devuelve (V, F, n): F = [(índices, material)] con 0 = bordillo (cara vista, coronación y cara exterior), 1 = pisada de acera y
    2 = asfalto de las esquinas; n = tramos de acera. info (dict, opcional) recibe esquinas, giros, «tramos» (borde exterior de cada
    tramo recto de acera generado: ((j, lado), (x0, y0), (x1, y1), coronación)) y «vados_z» (cada sección rebajada: x, y y
    coronación del borde exterior, fracción de rebaje, (j, lado), x, y del bordillo, cota del bordillo y de la calzada)."""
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

    def fuera_de_obras(x, y):
        for (x0, y0, x1, y1) in cajas:
            if x0 <= x <= x1 and y0 <= y <= y1:
                return False
        for i in rej_ed.get((math.floor(x / 8), math.floor(y / 8)), ()):
            x0, y0, x1, y1, ring = anillos[i]
            if x0 <= x <= x1 and y0 <= y <= y1 and en_poligono(x, y, ring):
                return False
        return True

    def libre(x, y, j):
        if not fuera_de_obras(x, y):
            return False
        cx, cy = math.floor(x / celda), math.floor(y / celda)
        for gx in range(cx - k, cx + k + 1):
            for gy in range(cy - k, cy + k + 1):
                for (qx, qy, jj) in rej.get((gx, gy), ()):
                    d = math.hypot(qx - x, qy - y); w = secciones[jj]["w"]
                    if (jj != j and d < w + .05) or (jj == j and d < w - .1):
                        return False
        return True

    vados = [tuple(v) + (None,) * (4 - len(v)) for v in vados]
    def baja(ax, ay, kk):
        """Fracción de rebaje del bordillo (1 = vado completo) en el punto de bordillo (ax, ay) de la acera kk = (j, lado)."""
        f = 0.0
        if kk is None: return f                                          # piezas de esquina: nunca rebajadas
        for vx, vy, sl, cl in vados:
            if cl is not None and tuple(cl) != kk: continue                  # el vado pertenece a otra calle o al otro lado
            d = math.hypot(ax - vx, ay - vy); f = max(f, 1.0 if d <= sl + 1e-6 else max(0.0, 1 - (d - sl) / .9))
        return f

    V, F = [], []; tramos = [0]
    def corte(ax, ay, dx, dy, ze, j=None, comprobar=True, kk=None):
        """Sección de acera desde el punto de bordillo (ax, ay) hacia dentro (dx, dy): 5 vértices o None si no cabe."""
        c = [(ax + dx * d, ay + dy * d) for d in (0.0, bordillo, bordillo + ancho / 2, bordillo + ancho)]
        gs = [gz(*q) for q in c[1:]]
        if any(g is None for g in gs): return None
        if comprobar and not all((libre(qx, qy, j) if j is not None else fuera_de_obras(qx, qy)) for qx, qy in c[1:]): return None
        zt = max(ze + alto, *(g + .03 for g in gs)); f = baja(ax, ay, kk); zb = max(zt + (ze + .02 - zt) * f, gs[0] + .03) if f > 0 else zt
        i0 = len(V); V.extend([(ax, ay, ze - .05), (ax, ay, zb), (c[1][0], c[1][1], zb), (c[3][0], c[3][1], zt), (c[3][0], c[3][1], gs[-1] - .2)])
        if f > 0 and info is not None: info.setdefault("vados_z", []).append((c[3][0], c[3][1], zt, f, kk, ax, ay, zb, ze))
        return i0
    def une(a, b, kk=None):
        """Une dos secciones consecutivas: cara vista, coronación del bordillo, pisada y cara exterior; pisada siempre hacia arriba."""
        (x0, y0, _), (x1, y1, _), (x2, y2, _), (x3, y3, _) = V[a + 2], V[b + 2], V[b + 3], V[a + 3]
        area = (x0 * y1 - x1 * y0) + (x1 * y2 - x2 * y1) + (x2 * y3 - x3 * y2) + (x3 * y0 - x0 * y3)
        for p, q, m in ((0, 1, 0), (1, 2, 0), (2, 3, 1), (3, 4, 0)):
            quad = (a + p, b + p, b + q, a + q); F.append((quad if area > 0 else quad[::-1], m))
        tramos[0] += 1
        if kk is not None and info is not None:
            info.setdefault("tramos", []).append((kk, (V[a + 3][0], V[a + 3][1]), (V[b + 3][0], V[b + 3][1]), (V[a + 3][2] + V[b + 3][2]) / 2))
    def asfalto(pts):
        """Abanico de asfalto (cota de la calzada) con las caras hacia arriba."""
        i0 = len(V); V.extend(pts)
        for t in range(1, len(pts) - 1):
            a, b, c = pts[0], pts[t], pts[t + 1]; cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            F.append(((i0, i0 + t, i0 + t + 1) if cr > 0 else (i0, i0 + t + 1, i0 + t), 2))

    # Esquinas: tramos prohibidos a cada lado de cada sección (se recortan exactamente en la tangencia) y piezas curvas.
    prohib = {}; piezas = []; n_esq = n_giro = 0
    def en_s(j, s):
        """Sección interpolada (x, y, ux, uy, zl, zr) en la posición s del eje de j (None si cae en un hueco)."""
        acu = 0.0; prev = None
        for p in secciones[j]["pts"]:
            if p is None:
                prev = None; continue
            if prev is not None:
                L = math.hypot(p[0] - prev[0], p[1] - prev[1])
                if acu - 1e-9 <= s <= acu + L + 1e-9 and L > 1e-12:
                    f = (s - acu) / L; q = [prev[i] + (p[i] - prev[i]) * f for i in range(6)]; nn = math.hypot(q[2], q[3]) or 1
                    q[2] /= nn; q[3] /= nn; return tuple(q)
                acu += L
            prev = p
        return None
    nds = cruces(secciones) if secciones else []
    for nd in nds:
        Nx, Ny, B = nd["x"], nd["y"], nd["brazos"]
        for i in range(len(B)):
            a, b = B[i], B[(i + 1) % len(B)]
            if a["j"] == b["j"]: continue                                   # la misma vía sigue: su acera ya es continua
            th = (math.atan2(b["dy"], b["dx"]) - math.atan2(a["dy"], a["dx"])) % (2 * math.pi)
            la = (-a["dy"], a["dx"]); rb = (b["dy"], -b["dx"])              # la manzana queda a la izquierda de a y a la derecha de b
            lado_a = 1 if a["sentido"] > 0 else -1; lado_b = -1 if b["sentido"] > 0 else 1
            za = en_s(a["j"], a["s"]); zb_ = en_s(b["j"], b["s"])
            if za is None or zb_ is None: continue
            if th < math.pi - .01:
                # Esquina cóncava: centro C a radio+w de los dos bordillos; tangencias Ta, Tb; recorte exacto y cuarto de círculo.
                R = max(radio, bordillo + ancho + .1); det = -(a["dx"] * b["dy"] - a["dy"] * b["dx"])
                def tang(R):
                    rx = (b["w"] + R) * rb[0] - (a["w"] + R) * la[0]; ry = (b["w"] + R) * rb[1] - (a["w"] + R) * la[1]
                    s = (rx * -b["dy"] - (-b["dx"]) * ry) / det; t = (a["dx"] * ry - a["dy"] * rx) / det
                    return s, t
                s, t = tang(R)
                while (s > a["lon"] - .5 or t > b["lon"] - .5) and R > bordillo + ancho + .15:
                    R = max(bordillo + ancho + .1, R - .25); s, t = tang(R)
                if s < 0 or t < 0 or s > a["lon"] - .5 or t > b["lon"] - .5: continue
                sa = a["s"] + a["sentido"] * s; sb = b["s"] + b["sentido"] * t
                pa, pb = en_s(a["j"], sa), en_s(b["j"], sb)
                if pa is None or pb is None: continue
                prohib.setdefault((a["j"], lado_a), []).append((min(a["s"], sa), max(a["s"], sa)))
                prohib.setdefault((b["j"], lado_b), []).append((min(b["s"], sb), max(b["s"], sb)))
                Cx = Nx + a["dx"] * s + la[0] * (a["w"] + R); Cy = Ny + a["dy"] * s + la[1] * (a["w"] + R)
                zea = pa[4] if lado_a > 0 else pa[5]; zeb = pb[4] if lado_b > 0 else pb[5]
                f0 = math.atan2(-la[1], -la[0]); f1 = math.atan2(-rb[1], -rb[0]); barr = (f1 - f0 + math.pi) % (2 * math.pi) - math.pi
                m = max(2, int(math.ceil(abs(barr) / math.radians(10))))
                arco = [(Cx + R * math.cos(f0 + barr * q / m), Cy + R * math.sin(f0 + barr * q / m), zea + (zeb - zea) * q / m) for q in range(m + 1)]
                # En pendiente la media de las tangencias deja el relleno suspendido.
                # Interpolar las dos cotas en la intersección real de los bordes.
                sp, tp = tang(0)
                ea = en_s(a["j"], a["s"] + a["sentido"] * sp) or pa
                eb = en_s(b["j"], b["s"] + b["sentido"] * tp) or pb
                z_union = min(ea[4 if lado_a > 0 else 5], eb[4 if lado_b > 0 else 5])
                P = (Nx + a["dx"] * sp + la[0] * a["w"], Ny + a["dy"] * sp + la[1] * a["w"], z_union)
                piezas.append(("esquina", arco, (Cx, Cy), P))
            elif th > math.pi + .01:
                # Cara exterior de una unión en ángulo: la acera gira alrededor del nudo y la calzada se completa en abanico.
                f0 = math.atan2(la[1], la[0]); barr = (th - math.pi); m = max(2, int(math.ceil(barr / math.radians(10))))
                zea = za[4] if lado_a > 0 else za[5]; zeb = zb_[4] if lado_b > 0 else zb_[5]
                arco = []
                for q in range(m + 1):
                    f = f0 + barr * q / m; w = a["w"] + (b["w"] - a["w"]) * q / m
                    arco.append((Nx + w * math.cos(f), Ny + w * math.sin(f), zea + (zeb - zea) * q / m))
                piezas.append(("giro", arco, (Nx, Ny), (Nx, Ny, (zea + zeb) / 2)))
    for kk in prohib:
        iv = sorted(prohib[kk]); fus = [list(iv[0])]
        for x0, x1 in iv[1:]:
            if x0 <= fus[-1][1] + 1e-9: fus[-1][1] = max(fus[-1][1], x1)
            else: fus.append([x0, x1])
        prohib[kk] = fus
    dentro = lambda kk, s: any(x0 + 1e-6 < s < x1 - 1e-6 for x0, x1 in prohib.get(kk, ()))

    def s_de(j, x, y):
        """Posición a lo largo del eje de j del punto más cercano a (x, y)."""
        acu = 0.0; prev = None; best = None
        for p in secciones[j]["pts"]:
            if p is None:
                prev = None; continue
            if prev is not None:
                dx, dy = p[0] - prev[0], p[1] - prev[1]; L = math.hypot(dx, dy)
                if L > 1e-12:
                    t = max(0.0, min(1.0, ((x - prev[0]) * dx + (y - prev[1]) * dy) / (L * L))); d = math.hypot(prev[0] + dx * t - x, prev[1] + dy * t - y)
                    if best is None or d < best[0]: best = (d, acu + L * t)
                acu += L
            prev = p
        return best[1] if best else None
    # Tramos rectos: cada punto del eje y, además, las tangencias exactas y los extremos de los vados; un tramo se une si su punto
    # medio no está prohibido.
    for j, s in enumerate(secciones):
        w = s["w"]
        for lado in (1, -1):
            kk = (j, lado); bordes = [x for iv in prohib.get(kk, ()) for x in iv]
            for vx, vy, sl, cl in vados:
                if cl is not None and tuple(cl) == kk:
                    sv = s_de(j, vx, vy)
                    if sv is not None: bordes += [sv - sl - .9, sv - sl, sv + sl, sv + sl + .9]
            bordes = sorted(bordes)
            prev = None; acu = 0.0; ant = None
            for p in s["pts"]:
                if p is None:
                    prev = None; ant = None; continue
                pos = []
                if ant is not None:
                    L = math.hypot(p[0] - ant[0], p[1] - ant[1])
                    for bd in bordes:
                        if acu + 1e-6 < bd < acu + L - 1e-6:
                            f = (bd - acu) / L; q = [ant[i] + (p[i] - ant[i]) * f for i in range(6)]; pos.append((bd, tuple(q)))
                    acu += L
                pos.append((acu, p)); ant = p
                for sp, q in pos:
                    x, y, ux, uy, zl, zr = q; nn = math.hypot(ux, uy) or 1; ux, uy = ux / nn, uy / nn
                    i0 = None if dentro(kk, sp) else corte(x + ux * lado * w, y + uy * lado * w, ux * lado, uy * lado, zl if lado > 0 else zr, j, kk=kk)
                    if i0 is not None and prev is not None and not dentro(kk, (prev[1] + sp) / 2):
                        une(prev[0], i0, kk)
                    prev = (i0, sp) if i0 is not None else None
    # Piezas de esquina y de giro.
    for tipo, arco, (Cx, Cy), P in piezas:
        ids = []
        for (ax, ay, ze) in arco:
            dx, dy = ax - Cx, ay - Cy; L = math.hypot(dx, dy) or 1
            dx, dy = (-dx / L, -dy / L) if tipo == "esquina" else (dx / L, dy / L)
            ids.append(corte(ax, ay, dx, dy, ze, None))
        if all(i is not None for i in ids):
            for u, v in zip(ids, ids[1:]): une(u, v)
            asfalto([P] + [(ax, ay, ze) for ax, ay, ze in arco])
            if tipo == "esquina": n_esq += 1
            else: n_giro += 1
    if info is not None:
        info.update({"esquinas": n_esq, "giros": n_giro, "nudos": len(nds)})
    return V, F, tramos[0]


def _dist_seg(p, q, a, b):
    """Distancia en planta entre los segmentos pq y ab."""
    import math
    def pt(x, y, u, v):
        dx, dy = v[0] - u[0], v[1] - u[1]; L2 = dx * dx + dy * dy
        t = max(0.0, min(1.0, ((x - u[0]) * dx + (y - u[1]) * dy) / L2)) if L2 else 0.0
        return math.hypot(x - u[0] - dx * t, y - u[1] - dy * t)
    def lado(o, u, v): return (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0])
    d1, d2, d3, d4 = lado(p, q, a), lado(p, q, b), lado(a, b, p), lado(a, b, q)
    if ((d1 > 0) != (d2 > 0)) and ((d3 > 0) != (d4 > 0)) and d1 and d2 and d3 and d4: return 0.0
    return min(pt(*p, a, b), pt(*q, a, b), pt(*a, p, q), pt(*b, p, q))


def llegada_acera(tramos, claves, tol=.3, paso=.1):
    """Comprobador de llegada para senda_acceso: f(E, t, semi) devuelve la acera (j, lado) de `claves` cuyo borde exterior GENERADO
    (aceras() › info["tramos"]) cubre sin interrupción el segmento E ± t·semi (a menos de `tol`), o None. Una acera de otra calle,
    un hueco de la acera (edificio, proyecto, borde del terreno) o el cambio de una vía a otra no cuentan como llegada."""
    import math
    rej = {}; segs = [(tuple(k), a, b) for k, a, b, *_ in tramos if tuple(k) in claves]
    for i, (k, a, b) in enumerate(segs):
        for gx in range(math.floor((min(a[0], b[0]) - tol) / 2), math.floor((max(a[0], b[0]) + tol) / 2) + 1):
            for gy in range(math.floor((min(a[1], b[1]) - tol) / 2), math.floor((max(a[1], b[1]) + tol) / 2) + 1):
                rej.setdefault((gx, gy), []).append(i)
    def cerca(x, y):
        out = set()
        for i in rej.get((math.floor(x / 2), math.floor(y / 2)), ()):
            k, a, b = segs[i]
            if _dist_seg((x, y), (x, y), a, b) <= tol: out.add(k)
        return out
    def f(E, t, semi):
        n = max(1, int(math.ceil(2 * semi / paso))); comun = None
        for i in range(n + 1):
            u = -semi + 2 * semi * i / n; ks = cerca(E[0] + t[0] * u, E[1] + t[1] * u)
            comun = ks if comun is None else comun & ks
            if not comun: return None
        return min(comun)
    return f


def senda_acceso(puerta, fuera, calle, w_calle, obst, ancho=1.2, holgura=.3, ancho_acera=ACERA["ancho"] + ACERA["bordillo"], puerta_ancho=.9,
                 cerramientos=(), calzadas=(), llegada=None, diag=None):
    """Senda peatonal inferida desde la PUERTA del modelo (rubik-estancias.json › entrance: centro y normal hacia fuera) hasta la
    acera de la CALLE DE ACCESO elegida en RUBIK (rubik-entorno.json › access: eje y anchura). No hay dato del camino real: se
    elige el recorrido más corto con forma de L (rellano recto delante de la puerta y tramo perpendicular a la calle) que:
    - no pisa el proyecto ni edificios vecinos (obst(x, y) → True si hay obra), con `holgura` a cada lado;
    - no cruza muros ni vallas de parcela (`cerramientos`: polilíneas en planta; OSM no trae cancelas, así que solo un hueco real
      entre dos cerramientos de al menos el ancho de la senda cuenta como paso);
    - no cruza otra calzada (`calzadas`: [(polilínea del eje, semiancho)] de las vías que NO son la calle elegida);
    - llega a la acera generada de la calle elegida (llegada(E, t, semi) → (j, lado) o None; ver llegada_acera()).
    En una puerta en rincón el eje se desplaza de lado (hasta 0,3 m) siempre que la senda siga cubriendo el ancho de la puerta
    (5 cm de tolerancia). Geometría pura. Devuelve {"eje": [(x, y), ...] de la puerta a la acera, "vado": (x, y) en el bordillo,
    "pie": (x, y) en el eje de la calle, "longitud", "rellano", "desplazamiento", "acera": (j, lado) o None} o None si ningún
    recorrido cumple. diag (dict, opcional) cuenta los candidatos descartados por causa: edificio, cerramiento, calzada,
    sin_acera (no llega a la acera de la calle elegida) y solo_cerramiento (válido salvo por un muro o valla)."""
    import math
    def pie(x, y):
        best = None
        for (ax, ay), (bx, by) in zip(calle, calle[1:]):
            dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
            t = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / L2)) if L2 else 0.0
            qx, qy = ax + dx * t, ay + dy * t; d = math.hypot(x - qx, y - qy)
            if best is None or d < best[0]: best = (d, qx, qy)
        return best
    hw = ancho / 2
    def libre(p, q, desde=0.0):
        L = math.hypot(q[0] - p[0], q[1] - p[1])
        if L < 1e-9: return True
        dx, dy = (q[0] - p[0]) / L, (q[1] - p[1]) / L; nx, ny = -dy, dx; n = max(1, int(L / .25))
        for i in range(n + 1):
            s = L * i / n
            if s < desde: continue
            x, y = p[0] + dx * s, p[1] + dy * s
            for o in (0.0, hw + holgura, -(hw + holgura)):
                if obst(x + nx * o, y + ny * o): return False
        return True
    muros = [(a, c) for pl in cerramientos for a, c in zip(pl, pl[1:])]
    vias = [(a, c, w) for pl, w in calzadas for a, c in zip(pl, pl[1:])]
    def cruza_muro(p, q): return any(_dist_seg(p, q, a, c) < hw + .15 for a, c in muros)       # muro de 20 cm + 5 cm
    def cruza_via(p, q): return any(_dist_seg(p, q, a, c) < w + hw for a, c, w in vias)
    if diag is not None:
        for k in ("candidatos", "edificio", "cerramiento", "calzada", "sin_acera", "solo_cerramiento"): diag.setdefault(k, 0)
    ox, oy = fuera; L0 = math.hypot(ox, oy) or 1; ox, oy = ox / L0, oy / L0; sx, sy = -oy, ox; mejor = None
    for lat in (0.0, .1, -.1, .2, -.2, .3, -.3):
      if abs(lat) > hw - puerta_ancho / 2 + .05 + 1e-9: continue           # la senda cubre la puerta (5 cm de tolerancia en el marco)
      bx, by = puerta[0] + sx * lat, puerta[1] + sy * lat; umbral = (bx + ox * .05, by + oy * .05)
      for i in range(0, 61):
        k = 1.2 + .25 * i; R = (bx + ox * k, by + oy * k)
        d, fx, fy = pie(*R)
        if d <= w_calle + ancho_acera: continue                        # el rellano ya pisaría la acera o la calzada
        nx, ny = (R[0] - fx) / d, (R[1] - fy) / d; E = (fx + nx * (w_calle + ancho_acera), fy + ny * (w_calle + ancho_acera))
        Lt = k + math.hypot(E[0] - R[0], E[1] - R[1]); coste = Lt + 2 * abs(lat)
        if mejor is not None and coste >= mejor["coste"] - 1e-9: continue
        causas = set()
        if not libre(umbral, R, desde=.6) or not libre(R, E): causas.add("edificio")
        if cruza_muro(umbral, R) or cruza_muro(R, E): causas.add("cerramiento")
        if cruza_via(umbral, R) or cruza_via(R, E): causas.add("calzada")
        t = (-ny, nx); acera = llegada(E, t, hw + .3) if llegada else None
        if diag is not None:
            diag["candidatos"] += 1
            for c in causas: diag[c] += 1
            if causas == {"cerramiento"} and (llegada is None or acera): diag["solo_cerramiento"] += 1
        if causas: continue
        if llegada and not acera:
            if diag is not None: diag["sin_acera"] += 1
            continue
        mejor = {"eje": [umbral, R, E], "vado": (fx + nx * w_calle, fy + ny * w_calle), "pie": (fx, fy), "longitud": Lt, "rellano": k,
                 "desplazamiento": lat, "coste": coste, "acera": acera}
    return mejor


MOTIVOS_SENDA = {
    "calle-sin-acera": "la calle elegida{nombre} no lleva acera en el modelo de RUBIK{clase}; no se dibuja una senda hacia la acera de otra calle",
    "sin-calle": "RUBIK no ha elegido calle de acceso",
    "sin-puerta": "el modelo no declara la puerta de entrada",
    "cerramiento": "el único recorrido hasta la acera de la calle elegida cruza un muro o valla de parcela sin paso (OpenStreetMap no trae cancelas)",
    "acera-discontinua": "la acera de la calle elegida no es continua frente a la puerta (interrumpida por edificios, el proyecto o el borde del terreno)",
    "calzada": "el recorrido cruzaría otra calzada antes de llegar a la calle elegida",
    "sin-recorrido": "ningún recorrido en L entre la puerta y la acera de la calle elegida queda libre del edificio y de los vecinos",
    "sin-terreno": "la senda no se apoya en la malla de terreno",
}


def conexion_acceso(secciones, gz, puerta, calle, obst, excluir=(), cajas=(), cerramientos=(), calzadas=(), sin_acera=None):
    """Continuidad calle → acera → puerta, PROPUESTA VISUAL de RUBIK (no hay dato del camino real). Geometría pura.
    secciones: las de aceras(), con "acceso": True en las de la calle elegida; puerta: {"x", "y", "fx", "fy", "ancho"}; calle: eje de
    la calle elegida (access › pathPlanMm en planta de Blender); sin_acera: (nombre, clase) si la calle elegida es de una clase sin
    acera; cerramientos y calzadas: ver senda_acceso().
    1. Aceras sin vado y, de ellas, el borde exterior de la acera de la calle elegida (solo esa calle cuenta como llegada).
    2. Senda en L que llega a esa acera sin pisar obra ni cruzar muros, vallas u otras calzadas; si no existe, se omite con motivo.
    3. Aceras con el vado restringido a la acera alcanzada; el rebaje se declara solo si la geometría lo contiene con su ancho
       completo en esa acera (secciones rebajadas a los dos extremos); si no, la senda llega a la coronación sin rebaje.
    Devuelve (V, F, n, info, acceso): las aceras finales, su info y acceso = {"estado": "propuesta" | "omitida", "causa", "motivo",
    ...} con, si es propuesta, eje, longitud, ancho, rellano, holgura, desplazamiento, acera (j, lado), rebaje ({"punto", "ancho",
    "secciones", "cotaBordillo"} o None) y cinta (V, F)."""
    import math
    info = {}
    V, F, n = aceras(secciones, gz, excluir, cajas, info=info)
    def omitida(causa, **kw):
        nombre, clase = sin_acera if sin_acera else ("", "")
        motivo = MOTIVOS_SENDA[causa].format(nombre=f" («{nombre}»)" if nombre else "", clase=f" (clase {clase})" if clase else "")
        return V, F, n, info, {"estado": "omitida", "causa": causa, "motivo": motivo, **kw}
    if not puerta: return omitida("sin-puerta")
    if not calle or len(calle) < 2: return omitida("sin-calle")
    claves = {(j, l) for j, s in enumerate(secciones) if s.get("acceso") for l in (1, -1)}
    if sin_acera or not claves: return omitida("calle-sin-acera")
    w_calle = max(secciones[j]["w"] for j, _ in claves)
    lleg = llegada_acera(info.get("tramos", []), claves); diag = {}; acc = None
    for ancho_s, holg in ((1.2, .3), (1.2, .15), (1.0, .1), (1.0, 0.0)):
        a = max(ancho_s, puerta["ancho"] + .3)
        acc = senda_acceso((puerta["x"], puerta["y"]), (puerta["fx"], puerta["fy"]), calle, w_calle, obst, ancho=a, holgura=holg,
                           puerta_ancho=puerta["ancho"], cerramientos=cerramientos, calzadas=calzadas, llegada=lleg, diag=diag)
        if acc:
            acc["ancho"] = a; acc["holgura"] = holg; break
    if not acc:
        causa = ("cerramiento" if diag.get("solo_cerramiento") else "acera-discontinua" if diag.get("sin_acera")
                 else "calzada" if diag.get("calzada") and not diag.get("edificio") else "sin-recorrido")
        return omitida(causa, descartes=diag)
    sl = acc["ancho"] / 2 + .3; vx, vy = acc["vado"]; info2 = {}
    V2, F2, n2 = aceras(secciones, gz, excluir, cajas, vados=[(vx, vy, sl, acc["acera"])], info=info2)
    llenas = [q for q in info2.get("vados_z", []) if q[4] == acc["acera"] and q[3] >= .99 and math.hypot(q[5] - vx, q[6] - vy) <= sl + .05]
    tramo = max((math.hypot(p[5] - q[5], p[6] - q[6]) for p in llenas for q in llenas), default=0.0)
    fin = acc["eje"][-1]; rebaje = None
    if len(llenas) >= 2 and tramo >= 2 * sl - .1:
        V, F, n, info = V2, F2, n2, info2
        rebaje = {"punto": [vx, vy], "ancho": round(tramo, 2), "secciones": len(llenas), "cotaBordillo": round(min(q[7] - q[8] for q in llenas), 3)}
        z_fin = min(llenas, key=lambda q: math.hypot(q[0] - fin[0], q[1] - fin[1]))[2]
    else:
        tr = [t for t in info.get("tramos", []) if tuple(t[0]) == acc["acera"]]
        z_fin = min(tr, key=lambda t: _dist_seg(fin, fin, t[1], t[2]))[3] if tr else None
    SV, SF = cinta(acc["eje"], gz, acc["ancho"], z_fin=z_fin)
    if not SF: return omitida("sin-terreno")
    acc.update({"estado": "propuesta", "causa": None, "motivo": None, "rebaje": rebaje, "cinta": (SV, SF), "descartes": diag})
    return V, F, n, info, acc


def cinta(eje, gz, ancho=1.2, z_fin=None, rampa=2.0, paso=.5):
    """Cinta de la senda sobre el terreno (3 cm por encima, con faldón de 10 cm bajo tierra a cada lado); en los últimos `rampa`
    metros sube hasta z_fin (la coronación de la acera) para entrar en ella sin escalón. Inglete en los quiebros. Geometría pura.
    Devuelve (V, F) con material 1 = pisada y 0 = canto."""
    import math
    dense = []
    for (ax, ay), (bx, by) in zip(eje, eje[1:]):
        L = math.hypot(bx - ax, by - ay); n = max(1, int(math.ceil(L / paso)))
        for i in range(n): dense.append((ax + (bx - ax) * i / n, ay + (by - ay) * i / n))
    dense.append(eje[-1])
    # sin secciones a menos de medio ancho de un quiebro: el vértice interior del inglete retrocede hw·tan(giro/2) y cruzaría la
    # sección anterior (cara invertida)
    hw = ancho / 2; quiebros = eje[1:-1]
    dense = [p for p in dense if p in quiebros or p in (eje[0], eje[-1]) or all(math.hypot(p[0] - q[0], p[1] - q[1]) > hw * 1.05 for q in quiebros)]
    tot = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(dense, dense[1:])); acu = 0.0; V, F = [], []; prev = None
    for i, (x, y) in enumerate(dense):
        if i: acu += math.hypot(x - dense[i - 1][0], y - dense[i - 1][1])
        tin = (x - dense[max(0, i - 1)][0], y - dense[max(0, i - 1)][1]); tout = (dense[min(len(dense) - 1, i + 1)][0] - x, dense[min(len(dense) - 1, i + 1)][1] - y)
        n1 = math.hypot(*tin) or 1; n2 = math.hypot(*tout) or 1
        tx, ty = (tin[0] / n1 if i else tout[0] / n2) + (tout[0] / n2 if i < len(dense) - 1 else 0), (tin[1] / n1 if i else tout[1] / n2) + (tout[1] / n2 if i < len(dense) - 1 else 0)
        tl = math.hypot(tx, ty) or 1; tx, ty = tx / tl, ty / tl; nx, ny = -ty, tx
        cosm = max(.5, abs(nx * (-(tout[1] / n2)) + ny * (tout[0] / n2))) if i < len(dense) - 1 else 1.0
        e = hw / cosm; L_, R_ = (x + nx * e, y + ny * e), (x - nx * e, y - ny * e)
        gl, gr, gc = gz(*L_), gz(*R_), gz(x, y)
        if None in (gl, gr, gc):
            prev = None; continue
        z = max(gl, gr, gc) + .03
        if z_fin is not None and tot - acu < rampa: z = z + (max(z, z_fin) - z) * (1 - (tot - acu) / rampa)
        i0 = len(V); V.extend([(L_[0], L_[1], min(gl, z) - .1), (L_[0], L_[1], z), (R_[0], R_[1], z), (R_[0], R_[1], min(gr, z) - .1)])
        if prev is not None:
            for p, q, m in ((0, 1, 0), (1, 2, 1), (2, 3, 0)):
                quad = (prev + p, i0 + p, i0 + q, prev + q)
                F.append((quad[::-1] if m != 1 else quad, m))
        prev = i0
    # pisada hacia arriba: la orientación se comprueba con la primera cara de pisada
    for idx, (q, m) in enumerate(F):
        if m == 1:
            a, b, c = V[q[0]], V[q[1]], V[q[2]]
            if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0:
                F = [(qq[::-1], mm) for qq, mm in F]
            break
    return V, F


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
    """Superficie pavimentada con su albedo medio (ALBEDO) y su saturación (SATURACION) fijados y manchas de desgaste de ~7 m que
    rompen la repetición."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    t = _muestras(nt, suelo, use, caja, sin_mosaico=not caja)
    ruido = _nodo(nt, "ShaderNodeTexNoise"); ruido.inputs["Scale"].default_value = .15
    nt.links.new(nt.nodes["RUBIK_coord"].outputs["Object"], ruido.inputs["Vector"])
    mr = _nodo(nt, "ShaderNodeMapRange"); nt.links.new(ruido.outputs["Fac"], mr.inputs["Value"])
    for k, v in (("From Min", .3), ("From Max", .7), ("To Min", 1 - desgaste), ("To Max", 1 + desgaste)): mr.inputs[k].default_value = v
    dif = t["diff"]
    if SATURACION.get(use, 1.0) < 1.0:
        hs = _nodo(nt, "ShaderNodeHueSaturation"); nt.links.new(dif, hs.inputs["Color"]); hs.inputs["Saturation"].default_value = SATURACION[use]; dif = hs.outputs["Color"]
    base = _vmath(nt, "SCALE", dif, escala=ALBEDO[use] / max(1e-4, t["lum"]))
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
        puerta = None; est = pkg / "rubik-estancias.json"
        if est.exists():
            ent = json.loads(est.read_text(encoding="utf-8")).get("entrance")
            if ent and ent.get("centerMm") and ent.get("outward"):
                c = to_blender(ent["centerMm"]["x"], ent["centerMm"]["y"], origin)
                puerta = {"x": c[0], "y": c[1], "fx": float(ent["outward"]["x"]), "fy": -float(ent["outward"]["y"]), "ancho": float(ent.get("widthMm") or 900) / 1000}
        out["urban"] = urbano(doc, origin, col, ob, mat, suelo, puerta)
    return out


def informe_senda(acceso, acc=None, puerta=None):
    """Resumen de conexion_acceso() para el informe del rodaje (sin geometría): estado «propuesta» u «omitida», motivo y, si es
    propuesta, trazado y rebaje. Todo lo que contiene es inferido por RUBIK: «naturaleza» lo dice para quien lo lea fuera del kit."""
    if not acceso: return None
    r = lambda v: [round(float(c), 3) for c in v]
    out = {"estado": acceso["estado"], "naturaleza": "propuesta visual de RUBIK (inferida, no documentada)", "calle": (acc or {}).get("streetName"),
           "motivo": acceso.get("motivo"), "causa": acceso.get("causa"), "descartes": acceso.get("descartes"),
           "puerta": r((puerta["x"], puerta["y"])) if puerta else None}
    if acceso["estado"] == "propuesta":
        reb = acceso.get("rebaje")
        out.update({"longitud": round(acceso["longitud"], 2), "ancho": acceso["ancho"], "rellano": acceso["rellano"], "holgura": acceso["holgura"],
                    "desplazamiento": acceso["desplazamiento"], "acera": list(acceso["acera"]) if acceso.get("acera") else None,
                    "eje": [r(q) for q in acceso["eje"]], "rebaje": ({**reb, "punto": r(reb["punto"])} if reb else None)})
    return out


def urbano(doc, origin, col, terr, orto, suelo=None, puerta=None):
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
    RV, RF = [], []; n_calles = 0; secciones = []; calzadas = []
    acc = doc.get("access") or {}; ids_acc = set(acc.get("wayIds") or [])
    calle_acc = [to_blender(x, y, origin)[:2] for x, y in acc.get("pathPlanMm") or []]
    def es_acceso(r, pts):
        """La vía es la calle elegida en RUBIK: por su id de OSM (access › wayIds) o, sin ids, porque su eje sigue al de access."""
        if ids_acc: return r.get("id") in ids_acc
        if len(calle_acc) < 2: return False
        w = float(r.get("widthM") or 5) / 2
        cerca = [min(_dist_seg(q, q, a, c) for a, c in zip(calle_acc, calle_acc[1:])) <= w + .5 for q in pts]
        return sum(cerca) >= .6 * len(cerca)
    clase_acc = None
    orden = {"motorway": 6, "trunk": 6, "primary": 5, "secondary": 4, "tertiary": 3}
    for r in u.get("roads", []):
        if r.get("tunnel"): continue
        pts = [to_blender(x, y, origin) for x, y in r["pathPlanMm"]]; dense = []
        for a, c in zip(pts, pts[1:]):
            L = math.hypot(c[0] - a[0], c[1] - a[1]); k = max(1, int(L))
            for i in range(k): dense.append((a[0] + (c[0] - a[0]) * i / k, a[1] + (c[1] - a[1]) * i / k))
        dense.append((pts[-1][0], pts[-1][1]))
        w = float(r.get("widthM") or 5) / 2; lift = .06 + .006 * orden.get(r["highway"], 1); mi = 1 if r["highway"] in SENDAS else 0
        acceso_r = es_acceso(r, [q[:2] for q in pts])
        if acceso_r and clase_acc is None: clase_acc = r["highway"] + (" (puente)" if r.get("bridge") else "")
        if not acceso_r and r["highway"] not in SENDAS: calzadas.append(([q[:2] for q in pts], w))
        prev = None; sec = {"w": w, "pts": [], "id": r.get("id"), "acceso": acceso_r} if r["highway"] in CALZADAS_CON_ACERA and not r.get("bridge") else None
        if sec and acceso_r: clase_acc = r["highway"]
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
    aceras_ob = senda_ob = None; n_aceras = 0; ainfo = {}; acceso = None
    cerramientos = [[to_blender(x, y, origin)[:2] for x, y in bb["pathPlanMm"]] for bb in u.get("barriers", []) if len(bb.get("pathPlanMm") or []) >= 2]
    if suelo and secciones:
        # Continuidad calle → acera → puerta (propuesta visual de RUBIK): conexion_acceso() decide la senda y el rebaje del bordillo
        # solo sobre la acera generada de la calle elegida, sin cruzar obra, muros, vallas ni otras calzadas; si no, se omite con motivo.
        PV, PF = [], []
        for o in bpy.data.objects:
            if o.type == "MESH" and o.get("rubik_role") in ("room", "wall"):
                n0 = len(PV); PV.extend(o.matrix_world @ v.co for v in o.data.vertices); PF.extend([n0 + i for i in q.vertices] for q in o.data.polygons)
        PB = BVHTree.FromPolygons(PV, PF) if PF else None
        cajas_ed = [(min(q[0] for q in r_), min(q[1] for q in r_), max(q[0] for q in r_), max(q[1] for q in r_), r_) for r_ in anillos]
        def obst(x, y):
            if PB is not None and PB.ray_cast(Vector((x, y, 500.0)), Vector((0, 0, -1)))[0] is not None: return True
            return any(x0 <= x <= x1 and y0 <= y <= y1 and en_poligono(x, y, r_) for x0, y0, x1, y1, r_ in cajas_ed)
        sin_acera = (acc.get("streetName") or "", clase_acc) if clase_acc and not any(sc_.get("acceso") for sc_ in secciones) else None
        AV, AF, n_aceras, ainfo, acceso = conexion_acceso(secciones, gz, puerta, calle_acc, obst, anillos, huella_proyecto(),
                                                          cerramientos=cerramientos, calzadas=calzadas, sin_acera=sin_acera)
        if AF:
            bordillo = material_suelo("RUBIK_bordillo", suelo, "ext-bordillo", caja=True, relieve=.3); pisada = material_suelo("RUBIK_acera", suelo, "ext-acera")
            aceras_ob = objeto("RUBIK_aceras", AV, AF, [bordillo, pisada, asfalto], "site-sidewalk")
            for poly in aceras_ob.data.polygons: poly.use_smooth = False
            if acceso["estado"] == "propuesta" and acceso.get("rebaje"):
                aceras_ob["rubik_rebaje_propuesto"] = "rebaje del bordillo en la acera de la calle elegida: propuesta visual de RUBIK, no documentada"
            if acceso["estado"] == "propuesta":
                SV, SF = acceso["cinta"]
                senda_ob = objeto("RUBIK_senda_acceso", SV, SF, [bordillo, pisada], "site-access-path")
                senda_ob["rubik_inferido"] = "propuesta visual de RUBIK: trazado inferido de la puerta del modelo y la calle de acceso; sin dato del camino real"
                for poly in senda_ob.data.polygons: poly.use_smooth = False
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
        if acceso and acceso["estado"] == "propuesta":
            sen = (f"; PROPUESTA VISUAL DE RUBIK (inferida, no documentada): senda de acceso de {acceso['longitud']:.1f} m y {acceso['ancho']:.1f} m de ancho "
                   f"de la puerta a la acera de la calle elegida" + (f", con rebaje del bordillo de {acceso['rebaje']['ancho']:.1f} m en esa acera" if acceso.get("rebaje")
                   else ", sin rebaje del bordillo (no se ha podido generar en esa acera)") + " (no hay dato del camino real)")
        elif acceso:
            sen = f"; sin senda de acceso ni rebaje: {acceso['motivo']}"
        else:
            sen = ""
        txt = (f"suelo cercano PBR a escala real (CC0, Poly Haven): asfalto, sendas de adoquín, {n_aceras} tramos de acera de {ACERA['ancho']:.1f} m "
               f"con bordillo de {ACERA['alto'] * 100:.0f} cm en {len(secciones)} calzadas con tráfico ({ainfo.get('esquinas', 0)} esquinas de cruce "
               f"cerradas con bordillo curvo de {ACERA['radio']:.0f} m y {ainfo.get('giros', 0)} giros; interrumpidas en edificios y huella del proyecto), "
               f"acera y bordillo en gris neutro (saturación {SATURACION['ext-acera']:.2f}){sen} y detalle de césped/grava/hormigón sobre la ortofoto "
               f"sin cambiar su color medio (tono {TONO_ORTOFOTO['saturacion']:.2f} sat., {TONO_ORTOFOTO['valor']:.2f} valor); vecinos en gris de maqueta")
    else:
        txt = "suelo cercano de maqueta: calzadas y sendas en color plano, sin aceras ni bordillos; ortofoto sin detalle"
    return {"edificios": n_ok, "edificiosFueraDeMalla": n_fuera, "calles": n_calles, "muros": len(BF) // 5, "alturas": hs, "aceras": n_aceras,
            "esquinas": ainfo.get("esquinas", 0), "giros": ainfo.get("giros", 0),
            "senda": informe_senda(acceso, acc, puerta),
            "objetos": [o.name for o in (ed, calles, aceras_ob, senda_ob, muros) if o], "atribucion": atr, "suelo": txt}


if __name__ == "__main__" and "--" in sys.argv:
    print(json.dumps(importar(sys.argv[sys.argv.index("--") + 1]), ensure_ascii=False, indent=1))
