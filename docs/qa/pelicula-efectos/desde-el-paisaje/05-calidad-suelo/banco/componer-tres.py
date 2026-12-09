"""Uso: python componer-tres.py <antes> <corte1> <corte2> <salida> [caja60]. Tres columnas por fotograma con la MISMA cámara:
suelo de maqueta, suelo PBR del primer corte y suelo PBR del segundo (esquinas, senda y vado, tono). Cada argumento de entrada es
una carpeta con frames/fNNNN.png. caja60 = x0,y0,x1,y1 (píxeles a 1280×720) del recorte ampliado del plano aéreo.
ROTULOS="a|b|c" (entorno) cambia los títulos de las tres columnas (§6d: maqueta, segundo corte y acceso verificado)."""
import os, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
A, C1, C2, out = (Path(p) for p in sys.argv[1:5]); out.mkdir(parents=True, exist_ok=True)
caja = tuple(int(v) for v in sys.argv[5].split(",")) if len(sys.argv) > 5 else None
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
NOM = {60: "aereo", 200: "descenso", 263: "llegada"}
ROT = tuple(os.environ["ROTULOS"].split("|")) if os.environ.get("ROTULOS") else ("ANTES · suelo de maqueta", "CORTE 1 · suelo PBR", "CORTE 2 · esquinas, senda y vado, tono")
for f, nom in NOM.items():
    ims = [Image.open(c / f"frames/f{f:04d}.png").convert("RGB").resize((1280, 720)) for c in (A, C1, C2)]
    W = 864; H = int(720 * W / 1280); lam = Image.new("RGB", (3 * W + 32, H + 46), (24, 24, 24)); dr = ImageDraw.Draw(lam)
    for i, (im, r) in enumerate(zip(ims, ROT)):
        lam.paste(im.resize((W, H)), (i * (W + 16), 46)); dr.text((i * (W + 16) + 10, 11), f"{r} (f{f})", fill=(235, 235, 235), font=font)
    lam.save(out / f"{f:04d}-{nom}-tres.png", optimize=True)
    if f == 60 and caja:
        cs = [im.crop(caja).resize(((caja[2] - caja[0]) * 2, (caja[3] - caja[1]) * 2)) for im in ims]; w, h = cs[0].size
        z = Image.new("RGB", (3 * w + 32, h + 46), (24, 24, 24)); dz = ImageDraw.Draw(z)
        for i, (c, r) in enumerate(zip(cs, ROT)):
            z.paste(c, (i * (w + 16), 46)); dz.text((i * (w + 16) + 10, 11), f"{r} · detalle 2×", fill=(235, 235, 235), font=font)
        z.save(out / f"{f:04d}-{nom}-detalle-tres.png", optimize=True)
print("ok", sorted(p.name for p in out.iterdir()))
