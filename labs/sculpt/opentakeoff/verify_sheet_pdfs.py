"""Verify that each exported sheet cites the correct immutable PDF and revision."""
import json
import sys
from pathlib import Path

from pypdf import PdfReader

from sheet_sources import SHEETS

evidence = Path(sys.argv[1])
cases = [
    ("A-01-R1", "exp-planta-r1", "11,00 m²"),
    ("A-02-R1", "exp-alta-r1", "14,00 m²"),
    ("A-01-R2", "exp-planta-r2", "14,00 m²"),
    ("A-01-R1-reabierta", "exp-planta-r1", "11,00 m²"),
    ("R-90-R1", "scan-rotado", "14,00 m²"),
]
checked = []
for name, key, quantity in cases:
    record = json.loads((evidence / f"{name}.json").read_text(encoding="utf-8"))
    sheet = SHEETS[key]
    source = PdfReader(sheet.pdf)
    if key.startswith("exp-"):
        assert len(source.pages) == 3
    elif key == "scan-rotado":
        assert source.pages[0].rotation == 90 and len(source.pages[0].images) == 1
        assert source.pages[0].extract_text() == ""
    exported = PdfReader(evidence / f"{name}.pdf")
    assert len(exported.pages) == 1
    page = exported.pages[0]
    assert tuple(page.mediabox[2:]) == ((480, 720) if key == "scan-rotado" else (720, 480))
    assert page.rotation == 0
    text = page.extract_text()
    fingerprint = sheet.hash()
    assert record["measurements"]["sourceSha256"] == fingerprint
    assert all(term in text for term in (sheet.sheet, sheet.revision, f"Hoja {sheet.page}", fingerprint[:16], quantity))
    checked.append({"file": name + ".pdf", "page": sheet.page, "revision": sheet.revision, "sha256": fingerprint, "quantity": quantity})

original = json.loads((evidence / "A-01-R1.json").read_text(encoding="utf-8"))
reopened = json.loads((evidence / "A-01-R1-reabierta.json").read_text(encoding="utf-8"))
assert original == reopened
(evidence / "comprobaciones-pdf-hojas.json").write_text(
    json.dumps(checked, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
)
print("Cinco PDF marcados verificados contra sus fuentes y revisiones.")
