"""Source identities and page geometry for the fixed SCULPT fixture catalogue."""
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent / "fixtures"


@dataclass(frozen=True)
class Sheet:
    sheet: str
    document: str
    filename: str
    page: int
    revision: str
    label: str
    measurable: bool = True
    vector: bool = True

    @property
    def pdf(self):
        return ROOT / self.filename

    def reader_page(self):
        return PdfReader(self.pdf).pages[self.page - 1]

    def hash(self):
        return sha256(self.pdf.read_bytes()).hexdigest()


SHEETS = {
    "vector": Sheet("V-01", "vector", "vector.pdf", 1, "R1", "Plano vectorial"),
    "scan": Sheet("R-01", "scan", "scan.pdf", 1, "R1", "Plano rasterizado", vector=False),
    "exp-planta-r1": Sheet("A-01", "expediente", "expediente-r1.pdf", 1, "R1", "Planta baja"),
    "exp-alta-r1": Sheet("A-02", "expediente", "expediente-r1.pdf", 2, "R1", "Planta alta"),
    "exp-detalle-r1": Sheet("D-01", "expediente", "expediente-r1.pdf", 3, "R1", "Detalle (excluido)", measurable=False),
    "exp-planta-r2": Sheet("A-01", "expediente", "expediente-r2.pdf", 1, "R2", "Planta baja"),
    "exp-alta-r2": Sheet("A-02", "expediente", "expediente-r2.pdf", 2, "R2", "Planta alta"),
    "exp-detalle-r2": Sheet("D-01", "expediente", "expediente-r2.pdf", 3, "R2", "Detalle (excluido)", measurable=False),
    "scan-rotado": Sheet("R-90", "rotado", "scan-rotado.pdf", 1, "R1", "Escaneado girado", vector=False),
    "acabados-planta": Sheet("F-01", "acabados", "acabados-index.pdf", 1, "R1", "Cuadro de acabados · planta baja", measurable=False),
    "acabados-alta": Sheet("F-02", "acabados", "acabados-index.pdf", 2, "R1", "Cuadro de acabados · planta alta", measurable=False),
    "symbols": Sheet("S-01", "simbolos", "simbolos.pdf", 1, "R1", "Planta con símbolos de ensayo"),
    "layers": Sheet("L-01", "capas", "capas.pdf", 1, "R1", "Plano con capas PDF", measurable=False),
}


def display_box(page):
    width, height = float(page.mediabox.width), float(page.mediabox.height)
    return (height, width) if page.rotation % 180 else (width, height)


def endpoints(page):
    """Extract endpoints of straight path segments in the vector fixtures."""
    contents = page.get_contents()
    if contents is None:
        return []
    mx = (1, 0, 0, 1, 0, 0)
    stack = []
    result = set()

    def add(x, y):
        a, b, c, d, e, f = mx
        x, y = a * x + c * y + e, b * x + d * y + f
        x -= float(page.mediabox.left)
        y = float(page.mediabox.top) - y
        result.add((round(x, 3), round(y, 3)))

    for operands, opcode in contents.operations:
        if opcode == b"q":
            stack.append(mx)
        elif opcode == b"Q":
            mx = stack.pop()
        elif opcode == b"cm":
            a, b, c, d, e, f = mx
            u, v, w, z, s, t = map(float, operands)
            mx = (a*u + c*v, b*u + d*v, a*w + c*z, b*w + d*z, a*s + c*t + e, b*s + d*t + f)
        elif opcode in (b"m", b"l"):
            add(*map(float, operands))
        elif opcode == b"re":
            x, y, width, height = map(float, operands)
            for corner in ((x, y), (x + width, y), (x + width, y + height), (x, y + height)):
                add(*corner)
    width, height = display_box(page)
    return sorted((x, y) for x, y in result if 0 <= x <= width and 0 <= y <= height)


def catalogue():
    out = []
    for key, sheet in SHEETS.items():
        page = sheet.reader_page()
        width, height = display_box(page)
        out.append({
            "key": key, "id": sheet.sheet, "document": sheet.document, "revision": sheet.revision,
            "page": sheet.page, "pageCount": len(PdfReader(sheet.pdf).pages), "label": sheet.label,
            "width": width, "height": height, "rotation": page.rotation,
            "measurable": sheet.measurable, "sourceSha256": sheet.hash(),
            "pdf": f"/fixtures/{sheet.filename}", "preview": f"/fixtures/{key}.png",
            "snap": endpoints(page) if sheet.vector and sheet.measurable else [],
        })
    return out
