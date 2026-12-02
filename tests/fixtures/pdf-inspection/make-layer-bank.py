"""Generate a layered PDF with a nested menu and one initially hidden layer."""
from io import BytesIO
from pathlib import Path
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, DictionaryObject, NameObject, TextStringObject
from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas

buffer = BytesIO()
c = Canvas(buffer, pagesize=(620, 480), invariant=True)
c.drawString(40, 442, "I-06 | Distribucion y alumbrado")
c._code.append("/OC /Walls BDC")
c.setFillColor(HexColor("#304f58"))
c.rect(68, 105, 480, 268, fill=0)
c.rect(270, 105, 7, 268, fill=1, stroke=0)
c._code.append("EMC")
c._code.append("/OC /Lighting BDC")
c.setStrokeColor(HexColor("#aa6113"))
for x, y in ((170, 250), (345, 160), (455, 268)):
    c.circle(x, y, 13)
    c.line(x - 9, y, x + 9, y)
    c.line(x, y - 9, x, y + 9)
c._code.append("EMC")
c.save()

writer = PdfWriter()
page = writer.add_page(PdfReader(buffer).pages[0])
groups = DictionaryObject()
for key, label in (("/Walls", "Distribución"), ("/Lighting", "Alumbrado")):
    groups[NameObject(key)] = writer._add_object(DictionaryObject({
        NameObject("/Type"): NameObject("/OCG"), NameObject("/Name"): TextStringObject(label),
    }))
visible, hidden = groups.values()
refs = ArrayObject([visible, hidden])
page["/Resources"][NameObject("/Properties")] = groups
writer.root_object[NameObject("/OCProperties")] = DictionaryObject({
    NameObject("/OCGs"): refs,
    NameObject("/D"): DictionaryObject({
        NameObject("/Order"): ArrayObject([ArrayObject([TextStringObject("Proyecto"), *refs])]),
        NameObject("/BaseState"): NameObject("/ON"),
        NameObject("/OFF"): ArrayObject([hidden]),
    }),
})
writer.write(Path(__file__).with_name("capas-instalaciones.pdf"))
