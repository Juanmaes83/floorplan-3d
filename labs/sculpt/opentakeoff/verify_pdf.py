"""Verify that the marked PDFs remain readable and linked to their reports."""
import json
import sys
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).parent
evidence = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "evidence"
vector = PdfReader(ROOT / "fixtures/vector.pdf").pages[0]
scan = PdfReader(ROOT / "fixtures/scan.pdf").pages[0]
assert "REFORMA DE ENSAYO" in vector.extract_text() and len(vector.images) == 0
assert scan.extract_text() == "" and len(scan.images) == 1

results = {}
for sheet, terms in [("V-01", ("11,00 m²", "4,00 m", "3 ud")), ("R-01", ("14,00 m²", "5,00 m", "2 ud"))]:
    pdf = PdfReader(evidence / f"{sheet}-marcado.pdf")
    assert len(pdf.pages) == 1 and tuple(pdf.pages[0].mediabox[2:]) == (720, 480)
    text = pdf.pages[0].extract_text()
    report = json.loads((evidence / f"{sheet}-mediciones.json").read_text(encoding="utf-8"))
    assert all(value in text for value in (*terms, sheet, report["measurements"]["sourceSha256"][:16]))
    results[sheet] = {"pages": len(pdf.pages), "verifiedText": list(terms), "sourceFingerprintMatches": True}
(evidence / "comprobaciones-pdf.json").write_text(
    json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
)
print("PDF vectorial, PDF rasterizado y dos entregables marcados verificados.")
