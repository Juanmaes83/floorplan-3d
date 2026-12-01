"""Reproduce the two original synthetic plans. Requires pdftoppm on PATH."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from pypdf import PdfReader, PdfWriter

from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).parent / "fixtures"
W, H = 720, 480


def plan(path, width_m, scale, count, label):
    c = Canvas(str(path), pagesize=(W, H), invariant=1)
    dark = HexColor("#253c41")
    light = HexColor("#829494")

    def line(x1, y1, x2, y2):
        c.line(x1, H - y1, x2, H - y2)

    def title(x, y, value, size=12, bold=False):
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        c.drawString(x, H - y, value)

    c.setFillColor(dark)
    title(48, 47, "REFORMA DE ENSAYO", 20, True)
    title(48, 67, label + "  /  Cotas sintéticas en metros")
    x, y = 110, 142
    right, bottom = x + width_m * scale, y + 3 * scale
    c.setStrokeColor(light)
    c.setLineWidth(0.7)
    line(x, 112, right, 112)
    line(x, 103, x, 121)
    line(right, 103, right, 121)
    title(x + (right - x) / 2 - 15, 103, f"{width_m},00 m")
    line(80, y, 80, bottom)
    line(72, y, 88, y)
    line(72, bottom, 88, bottom)
    title(30, (y + bottom) / 2, "3,00 m")
    c.setStrokeColor(dark)
    c.setLineWidth(3)
    c.rect(x, H - bottom, right - x, bottom - y)
    c.setLineWidth(1)
    c.setDash(4, 3)
    c.rect(x + scale, H - y - 2 * scale, scale, scale)
    c.setDash()
    title(x + scale + 4, y + scale + 20, "Hueco", 10)
    title(x + 16, y + 26, "Zona de pavimento", 12, True)
    for i in range(count):
        px, py = right - 29 - 32 * i, bottom - 23
        c.circle(px, H - py, 7)
        line(px - 4, py, px + 4, py)
        line(px, py - 4, px, py + 4)
    title(414, 155, "LEYENDA", 12, True)
    title(414, 179, "Contorno · pavimento")
    title(414, 198, "Hueco punteado · deducción")
    title(414, 217, "Círculo con cruz · unidad")
    title(48, 452, "Plano sintético  ·  Ensayo SCULPT  ·  Sin datos de clientes", 10)
    c.save()


def preview(pdf, target, dpi):
    run(["pdftoppm", "-r", str(dpi), "-singlefile", "-png", str(pdf), str(target)], check=True)


def make_catalogue():
    from sheet_sources import SHEETS
    with TemporaryDirectory() as temp:
        temp = Path(temp)
        for revision, width in (("r1", 4), ("r2", 5)):
            plan(temp / "baja.pdf", width, 60, 3, f"A-01 · Planta baja · {revision.upper()}")
            plan(temp / "alta.pdf", 5, 50, 2, "A-02 · Planta alta")
            plan(temp / "detalle.pdf", 4, 60, 3, "D-01 · Detalle · Excluido del cómputo")
            writer = PdfWriter()
            for name in ("baja", "alta", "detalle"):
                writer.append(temp / f"{name}.pdf")
            writer.write(ROOT / f"expediente-{revision}.pdf")
        writer = PdfWriter(clone_from=str(ROOT / "scan.pdf"))
        writer.pages[0].rotate(90)
        writer.write(ROOT / "scan-rotado.pdf")
    for key, sheet in SHEETS.items():
        if key in {"vector", "scan"}:
            continue
        run(["pdftoppm", "-r", "96", "-f", str(sheet.page), "-l", str(sheet.page),
             "-singlefile", "-png", str(sheet.pdf), str(ROOT / key)], check=True)


def make_original_plans():
    ROOT.mkdir(exist_ok=True)
    plan(ROOT / "vector.pdf", 4, 60, 3, "V-01 · PDF vectorial")
    with TemporaryDirectory() as temp:
        temp = Path(temp)
        plan(temp / "original.pdf", 5, 50, 2, "R-01 · PDF rasterizado")
        preview(temp / "original.pdf", temp / "raster", 144)
        c = Canvas(str(ROOT / "scan.pdf"), pagesize=(W, H), invariant=1)
        c.drawImage(str(temp / "raster.png"), 0, 0, W, H)
        c.save()
    for name in ("vector", "scan"):
        preview(ROOT / f"{name}.pdf", ROOT / name, 96)


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalogue-only", action="store_true", help="Conserva los dos PDF de los ensayos anteriores.")
    if not parser.parse_args().catalogue_only:
        make_original_plans()
    make_catalogue()
