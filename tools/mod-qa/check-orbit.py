"""Decode historical WebM files from archive.cjs --movie. Requires FFmpeg and Pillow."""
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
import subprocess
import io,sys
building="--building" in sys.argv


def run(*args):
    return subprocess.check_output(args)


for width in (1440,390,844,768,960):
    path=Path('output/multilevel' if building else 'output/archive')/str(width)/'orbit.webm'
    pts=run('ffprobe','-loglevel','error','-show_entries','packet=pts_time',
            '-of','csv=p=0',str(path)).decode().splitlines()
    times=[float(row.split(',')[0]) for row in pts if row.strip(', ')]
    assert len(times)>=45 and times[-1]>6
    if building: assert len(times)>=180 and times[-1]>14
    frames=[]
    labels=[]
    for ratio in ((.05,.31,.55,.81) if building else (.05,.33,.69)):
        raw=run('ffmpeg','-loglevel','error','-i',str(path),'-ss',str(times[int(len(times)*ratio)]),
                '-frames:v','1','-f','image2pipe','-vcodec','png','-')
        frame=Image.open(io.BytesIO(raw)).convert('RGB')
        assert frame.size==(1280,720)
        crop=frame.crop((0,0,1280,620))
        assert ImageStat.Stat(crop).stddev[0]>10
        if building:
            labels.append(frame.crop((136,687,340,715)))
            if len(frames)%2: assert ImageStat.Stat(ImageChops.difference(crop,frames[-1])).mean[0]>3
        else:
            assert all(ImageStat.Stat(ImageChops.difference(crop,f)).mean[0]>3 for f in frames)
        frames.append(crop)
    if building:
        delta=lambda a,b:ImageStat.Stat(ImageChops.difference(labels[a],labels[b])).mean[0]
        assert delta(0,2)>max(delta(0,1),delta(2,3))+1
    print(width,len(times),round(times[-1],2),'PASS')
