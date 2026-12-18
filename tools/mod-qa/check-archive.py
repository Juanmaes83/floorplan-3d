"""Independent decode of archived boards. Requires PyMuPDF, Pillow and ffmpeg."""
import base64
import io
import re
import subprocess
from pathlib import Path
import pymupdf
from PIL import Image, ImageChops, ImageStat


def diff(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean)/3


for width in (1440,390,844,768,960):
    folder = Path("output/archive")/str(width)
    pages = []
    for i in range(2):
        html = (folder/f"{i}.html").read_text(encoding="utf8")
        raw = re.search(r'<img src="data:image/png;base64,([^"]+)',html)[1]
        board = Image.open(io.BytesIO(base64.b64decode(raw))).convert("RGB")
        with pymupdf.open(folder/f"{i}.pdf") as doc:
            assert len(doc) == 1
            pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(2,2))
            page = Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
        k = min(1560/board.width,1100/board.height)
        w,h = round(board.width*k),round(board.height*k)
        x,y = round((1600-w)/2),round(85+(1100-h)/2)
        assert diff(page.crop((x,y,x+w,y+h)),board.resize((w,h))) < 5
        pages.append(page.resize((1280,960)))
    assert diff(*pages) > 0.5
    for at,i in [('0.8',1),('3.6',0)]:
        raw = subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(folder/'pair.webm'),'-ss',at,'-frames:v','1','-f','image2pipe','-vcodec','png','-'])
        frame = Image.open(io.BytesIO(raw)).convert("RGB")
        score = diff(frame,pages[i])
        assert score < 6 and score < diff(frame,pages[1-i]), (width,at,score)
        print(width, at, 'PASS',round(score,3))
