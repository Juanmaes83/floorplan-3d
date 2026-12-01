"""Compare registered images of one synthetic sheet at a common page origin."""
from hashlib import sha256

from PIL import Image, ImageChops
from shapely.geometry import box
from shapely.ops import unary_union

from sheet_sources import ROOT, SHEETS, display_box

TILE = 4
MIN_DELTA = 48
MIN_CHANGED_PIXELS = 3
NEARBY_PT = 2


def _ink_runs(before, after, size):
    """Return horizontal runs of qualifying tiles, in PDF points."""
    mask = ImageChops.subtract(before, after).point(lambda value: 255 if value >= MIN_DELTA else 0)
    small = mask.reduce(TILE)
    threshold = round(255 * MIN_CHANGED_PIXELS / TILE**2)
    dx, dy = size[0] / before.width, size[1] / before.height
    result = []
    for row in range(small.height):
        run = None
        for col in range(small.width + 1):
            marked = col < small.width and small.getpixel((col, row)) >= threshold
            if marked and run is None:
                run = col
            if not marked and run is not None:
                result.append([run * TILE * dx, row * TILE * dy, min(col * TILE, before.width) * dx,
                               min((row+1) * TILE, before.height) * dy])
                run = None
    return result


def compare(payload, evaluate, trace_geometry):
    before_key, after_key = payload["before"], payload["after"]
    before, after = SHEETS[before_key], SHEETS[after_key]
    if before_key == after_key or before.document != after.document or before.sheet != after.sheet:
        raise ValueError("Elige dos revisiones distintas de la misma hoja.")
    if not before.measurable or not after.measurable:
        raise ValueError("Esta hoja está excluida del cómputo y de la comparación de mediciones.")
    if payload.get("confirmAlignment") is not True:
        raise ValueError("Confirma la correspondencia y la alineación de las dos hojas.")
    bpage, apage = before.reader_page(), after.reader_page()
    size = display_box(bpage)
    if (size != display_box(apage) or bpage.rotation != apage.rotation
            or list(bpage.mediabox) != list(apage.mediabox) or list(bpage.cropbox) != list(apage.cropbox)):
        raise ValueError("Las hojas tienen un encuadre o una rotación distintos. Requieren registro previo.")
    paths = [ROOT / f"{key}.png" for key in (before_key, after_key)]
    with Image.open(paths[0]) as first, Image.open(paths[1]) as second:
        if first.size != second.size or abs(first.width/first.height - size[0]/size[1]) > 0.003:
            raise ValueError("Las imágenes de las dos hojas no comparten las mismas coordenadas.")
        old, new = first.convert("L"), second.convert("L")
        added = _ink_runs(old, new, size)
        removed = _ink_runs(new, old, size)
    changed = unary_union([box(*rect) for rect in [*added, *removed]])
    saved = payload.get("applied")
    evaluated = None
    if saved is not None:
        if saved.get("plan") != before_key or saved.get("sourceSha256") != before.hash():
            raise ValueError("La medición aplicada debe proceder de la revisión anterior.")
        evaluated = evaluate({**saved["references"], "plan": before_key, "sourceSha256": before.hash(),
                              "traces": saved["traces"]})
    rows = []
    for trace in evaluated["traces"] if evaluated else []:
        applies = trace_geometry(trace, size).distance(changed) <= NEARBY_PT if not changed.is_empty else False
        rows.append({"id": trace["id"], "kind": trace["kind"], "points": trace["points"],
                     "holes": trace.get("holes", []), "value": trace["value"], "unit": trace["unit"],
                     "status": "review" if applies else "no-overlap"})

    def reference(key, sheet, image):
        return {"key": key, "sheet": sheet.sheet, "page": sheet.page, "revision": sheet.revision,
                "sha256": sheet.hash(), "imageSha256": sha256(image.read_bytes()).hexdigest()}

    return {"before": reference(before_key, before, paths[0]), "after": reference(after_key, after, paths[1]),
            "added": added, "removed": removed, "measurements": rows,
            "method": {"type": "ink-diff", "tilePixels": TILE, "minDelta": MIN_DELTA,
                       "minChangedPixels": MIN_CHANGED_PIXELS, "nearbyPt": NEARBY_PT}}
