"""Decode historical WebM files from archive.cjs --movie. Requires FFmpeg and Pillow."""
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
import subprocess
import io


def run(*args):
    return subprocess.check_output(args)


for width in (1440,390,844,768,960):
    path=Path('output/archive')/str(width)/'orbit.webm'
    pts=run('ffprobe','-loglevel','error','-show_entries','packet=pts_time',
            '-of','csv=p=0',str(path)).decode().splitlines()
    times=[float(row.split(',')[0]) for row in pts if row.strip(', ')]
    assert len(times)>=45 and times[-1]>6
    frames=[]
    for ratio in (.05,.33,.69):
        raw=run('ffmpeg','-loglevel','error','-i',str(path),'-ss',str(times[-1]*ratio),
                '-frames:v','1','-f','image2pipe','-vcodec','png','-')
        frame=Image.open(io.BytesIO(raw)).convert('RGB')
        assert frame.size==(1280,720)
        crop=frame.crop((0,0,1280,620))
        assert ImageStat.Stat(crop).stddev[0]>10
        assert all(ImageStat.Stat(ImageChops.difference(crop,f)).mean[0]>3 for f in frames)
        frames.append(crop)
    print(width,len(times),round(times[-1],2),'PASS')
