"""Lámina en planta de las esquinas de cruce: aceras del kit anterior (5e3e1f8c) frente a las del corte nuevo, con la misma
geometría pura que usa el rodaje (sin Blender). Uso: python3 -I lamina_esquinas.py <entorno-anterior.py> <entorno-nuevo.py> <salida.png>"""
import ast, math, sys
from PIL import Image, ImageDraw, ImageFont
def extrae(p):
    mod = ast.parse(open(p, encoding="utf-8").read())
    keep = [n for n in mod.body if (isinstance(n, ast.Assign) and any(getattr(t, "id", "") in ("ACERA",) for t in n.targets)) or
            (isinstance(n, ast.FunctionDef) and n.name in ("en_poligono", "cruces", "aceras"))]
    ns = {}; exec(compile(ast.Module(body=keep, type_ignores=[]), p, "exec"), ns); return ns
VIEJO, NUEVO = extrae(sys.argv[1]), extrae(sys.argv[2])
def seccion(pts, w, z=.07):
    o = []
    for i, (x, y) in enumerate(pts):
        p = pts[max(0, i - 1)]; q = pts[min(len(pts) - 1, i + 1)]; dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy) or 1
        o.append((x, y, -dy / L, dx / L, z, z))
    return {"w": w, "pts": o}
def linea(a, b):
    n = int(math.ceil(max(abs(b[0] - a[0]), abs(b[1] - a[1])))); return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
d = lambda g, L: (math.cos(math.radians(g)) * L, math.sin(math.radians(g)) * L)
ESC = [("Cruce", [((-20, 0), (20, 0), 3), ((0, -20), (0, 20), 2.5)]), ("Calle en T", [((-20, 0), (20, 0), 3), ((0, 0), (0, 20), 2.5)]),
       ("Unión en ángulo", [((-20, 0), (0, 0), 3), ((0, 0), (0, 20), 3)]), ("Cruce agudo (40°)", [((-20, 0), (20, 0), 3), ((0, 0), d(40, 25), 3)]),
       ("Cruce oblicuo (70°)", [((-20, 0), (20, 0), 3), (d(250, 20), d(70, 20), 3.25)])]
T = 420; M = 19.0; esc = T / (2 * M)
f1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22); f2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17)
img = Image.new("RGB", (len(ESC) * (T + 12) + 12, 2 * (T + 44) + 92), (24, 24, 26)); dr = ImageDraw.Draw(img)
dr.text((12, 10), "Esquinas de cruce en planta · aceras del kit 5e3e1f8c (arriba) y del corte nuevo (abajo) · misma geometría pura del rodaje", fill=(235, 235, 235), font=f1)
dr.text((12, 40), "verde: terreno · gris oscuro: calzada · gris claro: acera · blanco: bordillo · rojo: suelo que dos aceras pisan a la vez", fill=(200, 200, 200), font=f2)
for c, (nombre, calles) in enumerate(ESC):
    secs = [seccion(linea(a, b), w) for a, b, w in calles]
    for r, ns in enumerate((VIEJO, NUEVO)):
        V, F, n = ns["aceras"](secs, lambda x, y: 0.0)
        ox, oy = 12 + c * (T + 12), 92 + r * (T + 44)
        tile = Image.new("RGB", (T, T), (70, 104, 58)); td = ImageDraw.Draw(tile); P = lambda x, y: ((x + M) * esc, (M - y) * esc)
        for s in secs:
            for a, b in zip(s["pts"], s["pts"][1:]):
                w = s["w"]; td.polygon([P(a[0] + a[2] * w, a[1] + a[3] * w), P(b[0] + b[2] * w, b[1] + b[3] * w), P(b[0] - b[2] * w, b[1] - b[3] * w), P(a[0] - a[2] * w, a[1] - a[3] * w)], fill=(52, 52, 55))
        capa = Image.new("L", (T, T), 0)
        for q, m in F:
            pts = [P(V[i][0], V[i][1]) for i in q]
            if len({(round(x, 2), round(y, 2)) for x, y in pts}) < 3: continue
            col = {0: (235, 235, 235), 1: (176, 174, 170), 2: (52, 52, 55)}[m]; td.polygon(pts, fill=col)
            if m == 1:
                import numpy as np
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]; x0, x1 = max(0, int(min(xs))), min(T - 1, int(max(xs)) + 1); y0, y1 = max(0, int(min(ys))), min(T - 1, int(max(ys)) + 1)
                if x1 < x0 or y1 < y0: continue
                gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); ok = np.ones(gx.shape, bool); sg = None; eps = .01 * esc
                area = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
                for i in range(len(pts)):
                    (ax, ay), (bx, by) = pts[i], pts[(i + 1) % len(pts)]; L = math.hypot(bx - ax, by - ay)
                    if L < 1e-9: continue
                    cr = ((bx - ax) * (gy - ay) - (by - ay) * (gx - ax)) / L * (1 if area > 0 else -1); ok &= cr > eps
                cap = np.array(capa, dtype="uint8"); cap[y0:y1 + 1, x0:x1 + 1] = np.minimum(cap[y0:y1 + 1, x0:x1 + 1] + ok.astype("uint8"), 2); capa = Image.fromarray(cap)
        import numpy as np
        a = np.array(tile); a[np.array(capa) >= 2] = (220, 40, 40); img.paste(Image.fromarray(a), (ox, oy))
        dr.text((ox, oy - 26), f"{nombre} · {'antes' if r == 0 else 'después'}", fill=(235, 235, 235), font=f2)
img.save(sys.argv[3]); print("ok", img.size)
