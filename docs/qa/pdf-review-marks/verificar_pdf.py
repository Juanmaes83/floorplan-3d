"""Verify the synthetic one-sheet PDF and the explicit selection exported by RUBIK."""
import io
from pathlib import Path

from PIL import Image, ImageChops
from pypdf import PdfReader


def main():
    root = Path(__file__).parent
    standard = PdfReader(root / "plano-sin-anexo.pdf")
    selected = PdfReader(root / "plano-review-anexo.pdf")
    assert len(standard.pages) == 1 and len(selected.pages) == 2
    assert list(selected.pages[1].mediabox) == [0, 0, 595, 842]

    def pixels(page):
        assert len(page.images) == 1
        return Image.open(io.BytesIO(page.images[0].data)).convert("RGB")

    base, annotated = pixels(standard.pages[0]), pixels(selected.pages[0])
    assert base.size == annotated.size
    scale = base.width / float(standard.pages[0].mediabox.width)

    def anchor_changed(point, radius):
        x, y = (round(value * scale) for value in point)
        box = (x - radius, y - radius, x + radius, y + radius)
        return bool(ImageChops.difference(base.crop(box), annotated.crop(box)).getbbox())

    assert not anchor_changed((220, 360), 25), "The private anchor appeared in the client PDF"
    for anchor in ((110, 142), (350, 250)):
        assert anchor_changed(anchor, 20), f"Selected anchor missing at {anchor}"
    print("PASS: 1/2 pages, expected A4 annex, both selected anchors and no private anchor")


if __name__ == "__main__":
    main()
