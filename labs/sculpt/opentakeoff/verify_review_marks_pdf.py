import sys
from pathlib import Path

from pypdf import PdfReader

base = Path(sys.argv[1])
plain = PdfReader(base / "solo-plano.pdf")
selected = PdfReader(base / "plano-con-anexo.pdf")
assert len(plain.pages) == 1 and len(selected.pages) == 2
text = " ".join(page.extract_text() for page in selected.pages)
assert "Observación privada" not in text
assert "Confirmar el hueco con la dirección de obra" in text
assert "4,000 m" in text
assert "A-01 · R1 · Hoja 1" in text
print("PASS PDF de una hoja y anexo de dos hojas con selección exacta")
