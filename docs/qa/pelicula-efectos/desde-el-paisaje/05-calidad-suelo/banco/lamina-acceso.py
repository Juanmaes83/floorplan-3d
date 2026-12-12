# «Desde el paisaje» · lámina de revisión del acceso (§6d): la vista --vista-acceso del kit y dos detalles a 3× (puerta y rebaje),
# localizados proyectando sus coordenadas con la cámara que el kit declara en rodaje-report.json › vistaAcceso.
# Uso: python3 lamina-acceso.py <rodaje-report.json> <revision-acceso.png> <salida.png>
import json, sys, math
from PIL import Image, ImageDraw, ImageFont
rep = json.load(open(sys.argv[1])); va, ac = rep["vistaAcceso"], rep["accesoPropuesto"]; im = Image.open(sys.argv[2]).convert("RGB"); W, H = im.size
L, C, lens = va["camara"]["loc"], va["camara"]["look"], va["camara"]["lens"]
sub = lambda a, b: [a[i] - b[i] for i in range(3)]; dot = lambda a, b: sum(a[i] * b[i] for i in range(3))
def nor(a): n = math.sqrt(dot(a, a)); return [c / n for c in a]
def cruz(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
f = nor(sub(C, L)); r = nor(cruz(f, [0, 0, 1])); u = cruz(r, f)
def px(x, y, z=C[2]):
    d = sub([x, y, z], L); k = lens / 18.0 * (W / 2) / dot(d, f); return (W / 2 + dot(d, r) * k, H / 2 - dot(d, u) * k)
def detalle(c, lado=110, esc=3):
    x, y = c; caja = (int(x - lado), int(y - lado * .62), int(x + lado), int(y + lado * .62)); return caja, im.crop(caja).resize(((caja[2] - caja[0]) * esc, (caja[3] - caja[1]) * esc), Image.LANCZOS)
puerta = px(*ac["puerta"], va.get("puertaZ", C[2])); vado = px(*ac["rebaje"]["punto"]) if ac.get("rebaje") else px(*ac["eje"][-1])
(c1, d1), (c2, d2) = detalle(puerta), detalle(vado)
try: fn = ImageFont.truetype("DejaVuSans.ttf", 22)
except OSError: fn = ImageFont.load_default()
out = Image.new("RGB", (W + d1.width, max(H, d1.height + d2.height) + 70), (24, 24, 26)); out.paste(im, (0, 70)); out.paste(d1, (W, 70)); out.paste(d2, (W, 70 + d1.height))
g = ImageDraw.Draw(out)
for c, col in ((c1, (255, 200, 0)), (c2, (0, 200, 255))): g.rectangle((c[0], c[1] + 70, c[2], c[3] + 70), outline=col, width=3)
g.rectangle((W, 70, W + d1.width - 1, 70 + d1.height - 1), outline=(255, 200, 0), width=3); g.rectangle((W, 70 + d1.height, W + d2.width - 1, 70 + d1.height + d2.height - 1), outline=(0, 200, 255), width=3)
reb = ac.get("rebaje")
g.text((12, 8), f"Vista de revisión (--vista-acceso, sin rótulos): puerta, senda propuesta de {ac['longitud']:.1f} m y acera de la calle elegida · "
       + (f"rebaje de {reb['ancho']:.1f} m, bordillo a {reb['cotaBordillo'] * 100:.0f} cm" if reb else "sin rebaje"), fill=(235, 235, 235), font=fn)
g.text((12, 36), "Senda y rebaje: propuesta visual de RUBIK, no documentada · terreno, ortofoto y OpenStreetMap: datos del ZIP con su atribución", fill=(235, 235, 235), font=fn)
g.text((W + 10, 78), "Puerta y arranque de la senda (3×)", fill=(255, 200, 0), font=fn); g.text((W + 10, 78 + d1.height), "Llegada a la acera y rebaje (3×)", fill=(0, 200, 255), font=fn)
out.save(sys.argv[3]); print(sys.argv[3], out.size, [round(v) for v in puerta], [round(v) for v in vado])
