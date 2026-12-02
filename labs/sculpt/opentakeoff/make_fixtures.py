"""Reproduce the two original synthetic plans. Requires pdftoppm on PATH."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, BooleanObject, DictionaryObject, NameObject, TextStringObject

from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas
from PIL import Image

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


def make_finish_schedule():
    c = Canvas(str(ROOT/"acabados-index.pdf"), pagesize=(W,H), invariant=1)
    for title, lines in (
        ("F-01 · Cuadro de acabados / Planta baja", [
            "SAL-01   Salón principal   TAR-18 Tarima de roble",
            "COC-01   Cocina   CER-07 Gres porcelánico",
            "BAN-01   Baño de invitados   CER-07 Gres porcelánico",
        ]),
        ("F-02 · Cuadro de acabados / Planta alta", [
            "SAL-02   Salón de lectura   TAR-09 Tarima de fresno",
            "BAN-02   Baño de planta alta   CER-12 Baldosa mate",
        ]),
    ):
        c.setFont("Helvetica-Bold",22)
        c.drawString(46,428,title)
        c.setStrokeColor(HexColor("#153f44"))
        c.line(46,408,660,408)
        c.setFont("Helvetica",14)
        for index,line in enumerate(lines):
            c.drawString(46,372-33*index,line)
        c.setFont("Helvetica",10)
        c.drawString(46,42,"Ensayo SCULPT · Cuadro sintético sin datos de clientes")
        c.showPage()
    c.save()


def make_symbols():
    c=Canvas(str(ROOT/"simbolos.pdf"), pagesize=(W,H), invariant=1)
    c.setFont("Helvetica-Bold",22)
    c.drawString(46,428,"S-01 · Recuento de símbolos en planta")
    c.setFont("Helvetica",11)
    c.drawString(65,400,"5,00 m")
    c.drawString(27,245,"3,00 m")
    c.rect(65,98,415,267)
    c.line(75,387,375,387)
    c.line(50,350,50,170)

    def symbol(x,y,angle=0,radius=9,mode="full"):
        c.saveState()
        c.translate(x,H-y)
        c.rotate(angle)
        if mode!="cross":
            c.circle(0,0,radius)
        if mode!="ring":
            c.line(-radius*.65,0,radius*.65,0)
            if mode!="partial":
                c.line(0,-radius*.65,0,radius*.65)
        c.restoreState()

    for args in [(140,170),(220,210,29),(315,275,68),(415,320,12)]:
        symbol(*args)
    symbol(115,300,mode="ring")
    symbol(285,172,mode="partial")
    symbol(188,320,mode="cross")
    symbol(416,180,radius=15)
    symbol(528,180)
    c.drawString(552,296,"Leyenda: símbolo")
    c.drawString(55,46,"Planta sintética · Los símbolos de leyenda quedan fuera del recuento")
    c.save()


def make_layers():
    from io import BytesIO
    data=BytesIO()
    c=Canvas(data,pagesize=(W,H),invariant=1)
    c.setFont("Helvetica-Bold",22)
    c.drawString(46,428,"L-01 · Plano con capas PDF")
    c.setFont("Helvetica",11)
    c.drawString(46,402,"La capa de muros y la de mobiliario se pueden inspeccionar por separado.")
    c._code.append("/OC /Walls BDC")
    c.setFillColor(HexColor("#304f58"))
    c.rect(103,150,20,190,fill=1,stroke=0)
    c.rect(103,320,380,20,fill=1,stroke=0)
    c.rect(463,150,20,190,fill=1,stroke=0)
    c.rect(103,150,380,20,fill=1,stroke=0)
    c._code.append("EMC")
    c._code.append("/OC /Furniture BDC")
    c.setFillColor(HexColor("#af6436"))
    c.rect(145,265,90,35,fill=1,stroke=0)
    c.circle(330,226,28,fill=1,stroke=0)
    c._code.append("EMC")
    c.save()
    data.seek(0)
    writer=PdfWriter()
    page=writer.add_page(PdfReader(data).pages[0])
    groups=DictionaryObject()
    for key,label in (("/Walls","Muros"),("/Furniture","Mobiliario")):
        group=DictionaryObject({NameObject("/Type"):NameObject("/OCG"),NameObject("/Name"):TextStringObject(label)})
        groups[NameObject(key)]=writer._add_object(group)
    refs=ArrayObject(list(groups.values()))
    page["/Resources"][NameObject("/Properties")]=groups
    writer.root_object[NameObject("/OCProperties")]=DictionaryObject({
        NameObject("/OCGs"):refs,NameObject("/D"):DictionaryObject({
            NameObject("/Order"):refs,NameObject("/ON"):refs,NameObject("/BaseState"):NameObject("/ON"),
        }),
    })
    writer.write(ROOT/"capas.pdf")


def make_recortes():
    with Image.open(ROOT/"exp-planta-r1.png") as original:
        original.crop((0,0,660,640)).save(ROOT/"recorte-a.png")
        original.crop((200,0,960,640)).resize((608,512),Image.Resampling.LANCZOS).transpose(Image.Transpose.ROTATE_90).save(ROOT/"recorte-b.png")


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
    make_finish_schedule()
    make_symbols()
    make_layers()
    for key, sheet in SHEETS.items():
        if key in {"vector", "scan"}:
            continue
        run(["pdftoppm", "-r", "96", "-f", str(sheet.page), "-l", str(sheet.page),
             "-singlefile", "-png", str(sheet.pdf), str(ROOT / key)], check=True)
    make_recortes()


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
    parser.add_argument("--schedule-only", action="store_true", help="Genera únicamente el cuadro de acabados.")
    parser.add_argument("--symbols-only", action="store_true", help="Genera únicamente la hoja de símbolos.")
    parser.add_argument("--layers-only", action="store_true", help="Genera únicamente la hoja de capas.")
    parser.add_argument("--stitch-only", action="store_true", help="Genera únicamente los recortes de registro.")
    args = parser.parse_args()
    if args.stitch_only:
        make_recortes()
    elif args.schedule_only or args.symbols_only or args.layers_only:
        if args.schedule_only:
            make_finish_schedule()
        if args.symbols_only:
            make_symbols()
        if args.layers_only:
            make_layers()
        from sheet_sources import SHEETS
        selected = (["acabados-planta","acabados-alta"] if args.schedule_only else []) + (["symbols"] if args.symbols_only else []) + (["layers"] if args.layers_only else [])
        for key in selected:
            sheet=SHEETS[key]
            run(["pdftoppm","-r","96","-f",str(sheet.page),"-l",str(sheet.page),"-singlefile","-png",str(sheet.pdf),str(ROOT/key)],check=True)
    else:
        if not args.catalogue_only:
            make_original_plans()
        make_catalogue()
