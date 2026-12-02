"""Loopback-only SCULPT demo for the bundled synthetic PDF catalogue."""
import io
import json
import math
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from itertools import combinations, pairwise
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas
from shapely.geometry import LineString, MultiPoint, Polygon

from sheet_sources import SHEETS, catalogue, display_box
from revision_compare import compare
from review_marks import annex, draw_marks, export_marks
from finish_takeoff import MODEL, takeoff
from symbol_probe import sweep
from roll_plan import MODEL_ROLL, plan
from hashlib import sha256

ROOT = Path(__file__).resolve().parent
KINDS = {"area": "m2", "line": "m", "count": "unit"}


class LinearOverlap(ValueError):
    def __init__(self, shared, scale):
        length = f"{shared.length * scale:.3f}".rstrip("0").rstrip(".").replace(".", ",")
        super().__init__(f"Hay {length} m de longitud compartida. Corrige el tramo resaltado antes de guardar.")
        self.segments = linear_parts(shared)


def linear_parts(geometry):
    if geometry.geom_type == "LineString":
        return [list(geometry.coords)]
    return [segment for part in getattr(geometry, "geoms", ()) for segment in linear_parts(part)]


def points(raw, size, minimum, maximum=80):
    if not isinstance(raw, list) or not minimum <= len(raw) <= maximum:
        raise ValueError(f"El trazado necesita entre {minimum} y {maximum} puntos.")
    for pair in raw:
        if (not isinstance(pair, list) or len(pair) != 2
                or any(type(n) not in (int, float) or not math.isfinite(n) for n in pair)
                or not (0 <= pair[0] <= size[0] and 0 <= pair[1] <= size[1])):
            raise ValueError("Hay un punto fuera de la hoja.")
    return raw


def calibration(data, size):
    def reference(key):
        ref = data.get(key) or {}
        ends = points(ref.get("points"), size, 2, 2)
        metres = ref.get("metres")
        if type(metres) not in (int, float) or not math.isfinite(metres) or metres <= 0:
            raise ValueError("Introduce una cota real positiva en metros.")
        distance = math.dist(*ends)
        if distance < 10:
            raise ValueError("Selecciona dos extremos distintos de la cota.")
        return distance, metres

    length, metres = reference("primary")
    check_length, check_metres = reference("check")
    a, b = data["primary"]["points"]
    c, d = data["check"]["points"]
    direction = (b[0] - a[0], b[1] - a[1])
    check_direction = (d[0] - c[0], d[1] - c[1])
    if abs(sum(x * y for x, y in zip(direction, check_direction))) / (length * check_length) > 0.9:
        raise ValueError("Usa una segunda cota en otra dirección para verificar la escala.")
    scale = metres / length
    error = abs(check_length * scale / check_metres - 1)
    if error > 0.02 and not math.isclose(error, 0.02, rel_tol=0, abs_tol=1e-12):
        raise ValueError("Escala incompatible. La segunda cota difiere más del 2 %.")
    return scale, error


def trace_geometry(trace, size):
    kind = trace["kind"]
    ring = points(trace["points"], size, {"area": 3, "line": 2, "count": 1}[kind])
    if len({tuple(p) for p in ring}) != len(ring):
        raise ValueError("El trazado contiene puntos repetidos.")
    holes = trace.get("holes", [])
    if holes and kind != "area":
        raise ValueError("Las deducciones solo se aplican a superficies.")
    if kind == "area":
        outer = Polygon(ring)
        cutouts = [Polygon(points(hole, size, 3)) for hole in holes]
        if any(not cut.is_valid or not outer.contains_properly(cut) for cut in cutouts):
            raise ValueError("Cada deducción debe quedar por completo dentro del contorno.")
        shape = Polygon(ring, holes)
        if not shape.is_valid or shape.area <= 0:
            raise ValueError("Revisa el contorno y las deducciones. Hay cruces o solapes.")
        return shape
    return LineString(ring) if kind == "line" else MultiPoint(ring)


def evaluate(data):
    plan = data["plan"]
    sheet = SHEETS[plan]
    ref = sheet.sheet
    if not sheet.measurable:
        raise ValueError("Esta hoja de detalle está excluida del cómputo.")
    source_hash = sheet.hash()
    if data.get("sourceSha256", source_hash) != source_hash:
        raise ValueError("La huella del PDF no coincide con la revisión guardada.")
    size = display_box(sheet.reader_page())
    scale, error = calibration(data, size)
    traces = data["traces"]
    if not isinstance(traces, list) or len(traces) > 24:
        raise ValueError("El ensayo admite hasta 24 mediciones por hoja.")
    seen = []
    result = []
    for trace in traces:
        kind = trace["kind"]
        scope=trace.get("scope")
        if scope is not None and (not isinstance(scope,str) or len(scope)>80 or not scope.strip()):
            raise ValueError("La estancia asignada debe tener entre 1 y 80 caracteres.")
        geom = trace_geometry(trace, size)
        if any(kind == prev_kind and geom.equals(prev) for prev_kind, prev in seen):
            raise ValueError("Medición duplicada en la misma hoja.")
        if kind == "area" and any(k == kind and geom.intersection(p).area > 1e-6 for k, p in seen):
            raise ValueError("Hay superficies solapadas. Corrige el trazado antes de llevarlo a presupuesto.")
        if kind == "line":
            if not geom.is_simple:
                # Crossings are valid. Only retracing a segment adds its length twice.
                segments = [LineString(pair) for pair in pairwise(geom.coords)]
                for first, second in combinations(segments, 2):
                    shared = first.intersection(second)
                    if shared.length > 1e-8:
                        raise LinearOverlap(shared, scale)
            for other_kind, other in seen:
                if other_kind == "line":
                    shared = geom.intersection(other)
                    if shared.length > 1e-8:
                        raise LinearOverlap(shared, scale)
        if kind == "count" and any(k == kind and geom.intersects(p) for k, p in seen):
            raise ValueError("Hay elementos contados más de una vez.")
        seen.append((kind, geom))
        value = geom.area * scale**2 if kind == "area" else geom.length * scale if kind == "line" else len(geom.geoms)
        result.append(dict(trace, id=f"{ref}-{len(result) + 1:02d}", unit=KINDS[kind], value=round(value, 3)))
    return {
        "plan": plan, "sheet": ref, "document": sheet.document, "revision": sheet.revision,
        "page": sheet.page, "sourceSha256": source_hash,
        "metresPerPoint": scale, "verificationError": error, "references": {k: data[k] for k in ("primary", "check")},
        "traces": result,
    }


def marked_pdf(report, annotations=None):
    sheet = SHEETS[report["plan"]]
    if sheet.hash() != report["sourceSha256"]:
        raise ValueError("El PDF fuente cambió durante la exportación.")
    writer = PdfWriter()
    page = writer.add_page(sheet.reader_page())
    if page.rotation:
        page.transfer_rotation_to_content()
    width, height = display_box(page)
    marks = export_marks(annotations or [], report, (width, height), points)
    overlay = io.BytesIO()
    c = Canvas(overlay, pagesize=(width, height))
    colors = {"area": "#147d73", "line": "#923d26", "count": "#3e4b96"}
    labels = {"area": "Superficie neta", "line": "Longitud", "count": "Recuento"}
    units = {"m2": "m²", "m": "m", "unit": "ud"}

    def stroke(ring, close=False):
        path = c.beginPath()
        path.moveTo(ring[0][0], height - ring[0][1])
        for x, y in ring[1:]:
            path.lineTo(x, height - y)
        if close:
            path.close()
        c.drawPath(path)

    for trace in report["traces"]:
        kind, ring = trace["kind"], trace["points"]
        c.setStrokeColor(HexColor(colors[kind]))
        c.setLineWidth(2)
        if kind == "count":
            for x, y in ring:
                c.circle(x, height - y, 11)
        else:
            stroke(ring, kind == "area")
            for hole in trace.get("holes", []):
                c.setDash(4, 3)
                stroke(hole, True)
                c.setDash()
    c.setFillColor(HexColor("#153f44"))
    c.rect(42, 59, width - 84, 57, fill=1, stroke=0)
    c.setFillColor(HexColor("#ffffff"))
    c.setFont("Helvetica-Bold", 11)
    c.drawString(53, 101, f'RUBIK  |  {report["sheet"]} · {report["revision"]}  |  Mediciones aprobadas')
    c.setFont("Helvetica", 9)
    for index, kind in enumerate(colors):
        values = [t["value"] for t in report["traces"] if t["kind"] == kind]
        value = sum(values)
        shown = f"{value:.2f}".replace(".", ",") if kind != "count" else str(int(value))
        quantity = f"{shown} {units[KINDS[kind]]}" if values else "Sin medir"
        c.drawString(53 + index * (width - 100) / 3, 84, f"{labels[kind]}  {quantity}")
    c.drawString(53, 68, f'Hoja {report["page"]}  |  Huella del PDF fuente: {report["sourceSha256"][:16]}  |  Medición manual calibrada')
    draw_marks(c, marks, height)
    c.showPage()
    c.save()
    overlay.seek(0)
    page.merge_page(PdfReader(overlay).pages[0])
    if marks:
        extra = io.BytesIO()
        annex(extra, report, marks)
        extra.seek(0)
        writer.append(extra)
    target = io.BytesIO()
    writer.write(target)
    return target.getvalue()


class Handler(BaseHTTPRequestHandler):
    def respond(self, status, data, mime, filename=None):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        if filename:
            self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/api/finishes":
            self.respond(200, json.dumps(takeoff(MODEL)).encode(), "application/json")
            return
        if self.path == "/api/roll":
            self.respond(200, json.dumps(plan(MODEL_ROLL)).encode(), "application/json")
            return
        if self.path == "/api/stitch-sources":
            base=SHEETS["exp-planta-r1"]
            parts={}
            for key, name, size in (("left","recorte-a.png",(660,640)),("right","recorte-b.png",(512,608))):
                parts[key]={"url":"/fixtures/"+name,"width":size[0],"height":size[1],
                            "sha256":sha256((ROOT/"fixtures"/name).read_bytes()).hexdigest()}
            parts["source"]={"sheet":base.sheet,"page":base.page,"revision":base.revision,"sha256":base.hash()}
            self.respond(200,json.dumps(parts).encode(),"application/json")
            return
        if self.path == "/api/sheets":
            self.respond(200, json.dumps(catalogue()).encode(), "application/json")
            return
        routes = {"/": ROOT / "index.html", "/app.js": ROOT / "app.js",
                  "/revision-compare-ui.js": ROOT / "revision-compare-ui.js",
                  "/review-marks-ui.js": ROOT / "review-marks-ui.js",
                  "/finish-takeoff-ui.js": ROOT / "finish-takeoff-ui.js",
                  "/sheet-search-ui.js": ROOT / "sheet-search-ui.js",
                  "/symbol-probe-ui.js": ROOT / "symbol-probe-ui.js",
                  "/quantity-breakdown-ui.js": ROOT / "quantity-breakdown-ui.js",
                  "/roll-plan-ui.js": ROOT / "roll-plan-ui.js",
                  "/pdf-source.js": ROOT / "pdf-source.js",
                  "/pdf-layers-ui.js": ROOT / "pdf-layers-ui.js",
                  "/stitch-core.js": ROOT / "stitch-core.js",
                  "/stitch-ui.js": ROOT / "stitch-ui.js",
                  "/pdfjs/pdf.min.mjs": ROOT.parents[2] / "vendor" / "pdfjs" / "pdf.min.mjs",
                  "/pdfjs/pdf.worker.min.mjs": ROOT.parents[2] / "vendor" / "pdfjs" / "pdf.worker.min.mjs",
                  "/budget-core.js": ROOT.parents[2] / "js" / "budget-core.js"}
        routes.update({f"/fixtures/{s.filename}": s.pdf for s in SHEETS.values()})
        routes.update({f"/fixtures/{key}.png": ROOT / "fixtures" / f"{key}.png" for key in SHEETS})
        routes.update({f"/fixtures/{name}":ROOT/"fixtures"/name for name in ("recorte-a.png","recorte-b.png")})
        path = routes.get(self.path)
        if not path:
            self.respond(404, b"Not found", "text/plain")
            return
        mime = "text/javascript" if path.suffix==".mjs" else mimetypes.guess_type(path)[0]
        self.respond(200, path.read_bytes(), mime or "application/octet-stream")

    def do_POST(self):
        expected = f"http://127.0.0.1:{self.server.server_port}"
        if self.headers.get("Origin") != expected or self.path not in {"/api/evaluate", "/api/export", "/api/compare", "/api/symbols"}:
            self.respond(403, b"Forbidden", "text/plain")
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size < 100_000:
                raise ValueError("Solicitud fuera de los límites del laboratorio.")
            payload = json.loads(self.rfile.read(size))
            if self.path == "/api/compare":
                result = compare(payload, evaluate, trace_geometry)
                self.respond(200, json.dumps(result).encode(), "application/json")
                return
            if self.path == "/api/symbols":
                self.respond(200, json.dumps(sweep(payload)).encode(), "application/json")
                return
            report = evaluate(payload)
            if self.path == "/api/export":
                if payload.get("approved") is not True or not report["traces"]:
                    raise ValueError("Aprueba las mediciones antes de descargar el PDF.")
                self.respond(200, marked_pdf(report, payload.get("annotations")), "application/pdf", f'{report["sheet"]}-marcado.pdf')
                return
            self.respond(200, json.dumps(report).encode(), "application/json")
        except LinearOverlap as error:
            data = {"error": str(error), "sharedSegments": error.segments}
            self.respond(422, json.dumps(data).encode(), "application/json")
        except (ValueError, KeyError, TypeError, AttributeError) as error:
            self.respond(422, json.dumps({"error": str(error)}).encode(), "application/json")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        print(f"http://127.0.0.1:{server.server_port}", flush=True)
        server.serve_forever()
