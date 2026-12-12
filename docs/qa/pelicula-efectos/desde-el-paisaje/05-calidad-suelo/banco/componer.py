"""Uso: python componer.py <carpeta-del-ZIP> <salida> [perfil]. Compone los pares antes/después (misma cámara) en una lámina por fotograma, con rótulo y recorte ampliado del suelo cercano."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
B = Path(sys.argv[1]); out = Path(sys.argv[2]); prof = sys.argv[3] if len(sys.argv) > 3 else "revision"
out.mkdir(parents=True, exist_ok=True)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
NOM = {60: "aereo", 200: "descenso", 263: "llegada"}
CAJA = {60: (380, 300, 1020, 555), 200: (560, 400, 1280, 558)}  # suelo cercano visible por encima de los rótulos (en f263 el suelo queda bajo ellos)
for f, nom in NOM.items():
    a = Image.open(B / f"antes-{prof}/frames/f{f:04d}.png").convert("RGB"); d = Image.open(B / f"despues-{prof}/frames/f{f:04d}.png").convert("RGB")
    w, h = a.size; s = 1280 / w
    a, d = a.resize((1280, int(h * s))), d.resize((1280, int(h * s))); h = a.size[1]
    lam = Image.new("RGB", (2560 + 16, h + 52), (24, 24, 24)); lam.paste(a, (0, 52)); lam.paste(d, (1296, 52)); dr = ImageDraw.Draw(lam)
    dr.text((14, 12), f"ANTES · suelo de maqueta (f{f})", fill=(235, 235, 235), font=font)
    dr.text((1310, 12), f"DESPUÉS · suelo cercano PBR (f{f})", fill=(235, 235, 235), font=font)
    lam.save(out / f"{f:04d}-{nom}-antes-despues.png", optimize=True)
    # recorte 2× del suelo cercano (sin los rótulos)
    if f not in CAJA: continue
    box = CAJA[f]
    ca, cd = a.crop(box).resize(((box[2] - box[0]) * 2, (box[3] - box[1]) * 2)), d.crop(box).resize(((box[2] - box[0]) * 2, (box[3] - box[1]) * 2))
    z = Image.new("RGB", (ca.size[0] * 2 + 16, ca.size[1]), (24, 24, 24)); z.paste(ca, (0, 0)); z.paste(cd, (ca.size[0] + 16, 0))
    z.save(out / f"{f:04d}-{nom}-detalle-2x.png", optimize=True)
print("ok", sorted(p.name for p in out.iterdir()))
