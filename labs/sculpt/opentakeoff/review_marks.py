"""Export an explicit selection of resolved review marks for the original sheet."""
from math import dist
from re import sub
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

LABELS = {"note": "Nota", "dimension": "Cota de comprobación", "clarification": "Aclaración resuelta"}


def export_marks(raw, report, size, validate_points):
    if not isinstance(raw, list) or len(raw) > 32:
        raise ValueError("El anexo admite hasta 32 marcas seleccionadas.")
    marks = []
    for item in raw:
        kind = item.get("kind")
        if (kind not in LABELS or item.get("share") is not True or item.get("resolved") is not True
                or item.get("sourceSha256") != report["sourceSha256"]):
            raise ValueError("La marca debe estar resuelta y seleccionada en esta revisión.")
        if not isinstance(item.get("text"), str) or not item["text"].strip() or len(item["text"]) > 240:
            raise ValueError("El texto de la marca no es válido.")
        required = 2 if kind == "dimension" else 1
        coords = validate_points(item.get("points"), size, required, required)
        if kind == "dimension" and coords[0] == coords[1]:
            raise ValueError("La cota necesita extremos distintos.")
        mark = {"kind": kind, "points": coords, "text": " ".join(item["text"].split())}
        if kind == "dimension":
            mark["metres"] = dist(*coords) * report["metresPerPoint"]
        marks.append(mark)
    return marks


def draw_marks(canvas, marks, height):
    ink = HexColor("#3e4b96")
    for index, mark in enumerate(marks, 1):
        x, y = mark["points"][0]
        canvas.setStrokeColor(ink)
        if mark["kind"] == "dimension":
            a, b = mark["points"][1]
            canvas.setDash(4, 3)
            canvas.line(x, height-y, a, height-b)
            canvas.setDash()
        canvas.setFillColor(ink)
        canvas.circle(x, height-y, 7, fill=1)
        canvas.setFillColor(HexColor("#ffffff"))
        canvas.setFont("Helvetica-Bold", 6)
        canvas.drawCentredString(x, height-y-2, str(index))


def annex(target, report, marks):
    canvas = Canvas(target, pagesize=(595, 842))

    def heading():
        canvas.setFillColor(HexColor("#153f44"))
        canvas.setFont("Helvetica-Bold", 17)
        canvas.drawString(48, 786, "Marcas de revisión seleccionadas")
        canvas.setFont("Helvetica", 10)
        canvas.drawString(48, 763, f'{report["sheet"]} · {report["revision"]} · Hoja {report["page"]}')
        return 731

    y = heading()
    for index, mark in enumerate(marks, 1):
        wrapped = sub(r"\S{48}(?=\S)", r"\g<0> ", mark["text"])
        lines = simpleSplit(wrapped, "Helvetica", 11, 493)
        if y - 40 - len(lines)*16 < 48:
            canvas.showPage()
            y = heading()
        canvas.setFont("Helvetica-Bold", 11)
        length = f' · {mark["metres"]:.3f} m'.replace(".", ",") if mark["kind"] == "dimension" else ""
        canvas.drawString(48, y, f'{index}. {LABELS[mark["kind"]]}{length}')
        for line in lines:
            y -= 16
            canvas.setFont("Helvetica", 11)
            canvas.drawString(58, y, line)
        y -= 32
    canvas.save()
