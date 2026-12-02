"""Generate the independent labelled installations sheet and its negative control."""
from pathlib import Path
from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas

DEST = Path(__file__).with_name("instalaciones-vector.pdf")
WIDTH, HEIGHT = 620, 480


def symbol(canvas, x, y, angle, radius=8, mode="full"):
    canvas.saveState()
    canvas.translate(x, HEIGHT - y)
    canvas.rotate(angle)
    if mode != "cross":
        canvas.circle(0, 0, radius)
    if mode != "ring":
        canvas.line(-radius * .61, 0, radius * .61, 0)
    if mode in {"full", "cross"}:
        canvas.line(0, -radius * .61, 0, radius * .61)
    canvas.restoreState()


def page(canvas, title):
    canvas.setStrokeColor(HexColor("#28455a"))
    canvas.setFillColor(HexColor("#28455a"))
    canvas.setLineWidth(1)
    canvas.drawString(40, 454, title)
    canvas.rect(56, 70, 418, 330)
    canvas.rect(490, 255, 108, 145)
    canvas.line(270, 70, 270, 400)
    canvas.line(56, 235, 474, 235)
    canvas.drawString(503, 370, "LEYENDA")


c = Canvas(str(DEST), pagesize=(WIDTH, HEIGHT), invariant=True)
page(c, "I-04 | Alumbrado de oficinas")
for x, y, angle in [(100, 145, 0), (180, 214, 37), (335, 299, 112), (395, 325, 29), (441, 360, 72)]:
    symbol(c, x, y, angle)
for x, y, angle, radius, mode in [
    (135, 170, 15, 8, "ring"), (300, 103, 53, 8, "cross"),
    (366, 170, 25, 16, "full"), (352, 350, 45, 8, "single"),
    (523, 147, 0, 8, "full"), (553, 181, 31, 8, "full"),
]:
    symbol(c, x, y, angle, radius, mode)
c.showPage()
page(c, "I-05 | Detalle de canalizaciones")
for mode, x, y in [("ring", 100, 145), ("cross", 180, 214), ("single", 335, 299)]:
    symbol(c, x, y, 35, mode=mode)
c.showPage()
c.save()
