"""Lado a lado de dos capturas del arnés (antes | después), con rótulo y SHA, para el informe de BP-DP.
   python3 -I scripts/qa/bpdp-validacion/antes-despues.py <antes.png> <despues.png> <salida.png> "<rótulo>" <sha-antes> <sha-despues>
Solo compone imágenes; el texto del rótulo lo pone quien llama (en español, sin caracteres CJK)."""
import sys
from PIL import Image, ImageDraw, ImageFont
a_p, d_p, out, titulo, sa, sd = sys.argv[1:7]
A, D = Image.open(a_p).convert('RGB'), Image.open(d_p).convert('RGB')
def fuente(n, b=False):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), n)
    except OSError: return ImageFont.load_default()
gap, cab, pie = 24, 64, 12
W = A.width + D.width + 3 * gap; H = max(A.height, D.height) + cab + pie
c = Image.new('RGB', (W, H), (244, 245, 248)); g = ImageDraw.Draw(c)
g.text((gap, 10), titulo, fill=(29, 34, 51), font=fuente(20, True))
for i, (im, et) in enumerate(((A, 'ANTES · ' + sa[:8]), (D, 'DESPUÉS · ' + sd[:8]))):
    x = gap + i * (A.width + gap)
    g.text((x, 38), et, fill=(138, 38, 38) if i == 0 else (31, 107, 69), font=fuente(15, True))
    c.paste(im, (x, cab)); g.rectangle((x - 1, cab - 1, x + im.width, cab + im.height), outline=(200, 204, 214))
c.save(out, optimize=True)
