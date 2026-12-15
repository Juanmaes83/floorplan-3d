"""Supervised local rendering for an operator's own trusted RUBIK project.
Separate from the demo HTTP pilot. No public file intake, no remote worker.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from pilot_files import checked_bytes, check_capacity, check_blender_log, verify_video, OUTPUT_LIMIT, claim_folder

HERE=Path(__file__).resolve().parent
LIMIT=4*1024**2
OUTPUTS=('salon.mp4','salon-preview.mp4','Salon360.html')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def apply_camera(template, camera):
    # Fail closed when the shared viewer contract changes. Never inject project text.
    pose=camera['focus']
    yaw,pitch=float(pose['yaw']),float(pose['pitch'])
    if not (0<=yaw<6.284 and -1.4<=pitch<=-.5):
        raise ValueError('Invalid camera')
    for old,new in [
        ('let yaw=1.75,pitch=-.36,',f'let yaw={yaw},pitch={pitch},'),
        ('yaw=1.75+2*Math.PI*i/600;pitch=-.36;',
         f'yaw={yaw}+2*Math.PI*(i-300)/600;pitch=-.36+({pitch}+.36)*Math.sin(Math.PI*i/600)**4;')
    ]:
        if template.count(old)!=1:
            raise ValueError('Viewer changed')
        template=template.replace(old,new)
    return template


def validate_paths(src,room,output):
    if not re.fullmatch(r'rom_[a-zA-Z0-9_-]{1,80}',room) or src.suffix.lower()!='.json':
        raise ValueError('Expected native JSON and room ID')
    if output.resolve().is_relative_to(HERE.parents[1]) or output.is_symlink():
        raise ValueError('Use a private folder outside the repository')

def generate(src,room,output,blender):
    validate_paths(src,room,output)
    lock=output.parent/'.rubik-p12-operator'
    lock.mkdir(exist_ok=True,mode=0o700)
    if lock.is_symlink() or lock.resolve().parent!=output.parent.resolve():
        raise ValueError('Invalid lock directory')
    with claim_folder(lock):
        return run_locked(src,room,output,blender)


def run_locked(src,room,output,blender,expected=None):
    raw=checked_bytes(src,LIMIT,expected)
    def stage(i):
        if expected:
            (output.parent/f'.stage-{i}').touch(exist_ok=False)
    revision=digest(raw)
    if output.exists():
        job=json.loads(checked_bytes(output/'job.json',8192))
        if (job.get('revision'),job.get('room'),job.get('state'))!=(revision,room,'verified'):
            raise ValueError('Destination belongs to another job')
        for filename in OUTPUTS:
            if digest(checked_bytes(output/filename,OUTPUT_LIMIT))!=job['outputs'][filename]:
                raise ValueError('Output mismatch')
        print('Reused verified files without rendering')
        return
    check_capacity(output.parent)
    if sys.platform!='win32':
        raise RuntimeError('Tested Windows host required')
    from worker_job import bind_worker,peak_commit
    job=bind_worker()
    started=time.monotonic()
    with tempfile.TemporaryDirectory(dir=output.parent,prefix='.p12-') as name:
        work=Path(name)
        def run(*cmd,data=None):
            left=1800-(time.monotonic()-started)
            if left<=0:
                raise TimeoutError('P12 time limit')
            with tempfile.TemporaryFile(dir=work) as log:
                subprocess.run(cmd,cwd=work,input=data,stdout=log,stderr=subprocess.STDOUT,
                               timeout=min(left,900),check=True)
                log.seek(0)
                check_blender_log(log)
        print('Capturing project',flush=True)
        run('node',HERE/'project_capture.cjs',room,data=raw)
        manifest=json.loads(checked_bytes(work/'pair.json',4096))
        if manifest['revision']!=revision or manifest['room']!=room:
            raise ValueError('Wrong snapshot')
        stage(3)
        print('Checking both scenes and rendering',flush=True)
        run(blender,'-b','--factory-startup','--disable-autoexec','--python-exit-code','1',
            '-P',HERE/'project_scene.py')
        camera=json.loads(checked_bytes(work/'camera.json',4096))
        for preset,label in [('wood','roble'),('walnut','nogal')]:
            run('ffmpeg','-v','error','-i',preset+'.png','-q:v','1',label+'.jpg')
        template=(HERE.parents[1]/'salon360/index.html').read_text(encoding='utf-8')
        template=apply_camera(template,camera).replace('Salón de ejemplo','Estancia · '+revision[:8])
        (work/'visor.html').write_bytes(template.encode())
        stage(2)
        print('Encoding 1440p and 720p',flush=True)
        run('node',HERE/'pelicula.cjs')
        run('ffmpeg','-v','error','-i','salon.mp4','-vf','scale=1280:720','-c:v','libx264',
            '-preset','fast','-b:v','1080k','-maxrate','1150k','-bufsize','1800k',
            '-movflags','+faststart','salon-preview.mp4')
        stage(1)
        run('node',HERE/'validar.cjs')
        for video in OUTPUTS[:2]:
            verify_video(work/video,timeout=max(1,1800-(time.monotonic()-started)))
        if checked_bytes(src,LIMIT,revision)!=raw:
            raise ValueError('Project changed')
        result=work/'result'
        result.mkdir()
        hashes={}
        for filename in OUTPUTS:
            hashes[filename]=digest(checked_bytes(work/filename,OUTPUT_LIMIT))
            (work/filename).rename(result/filename)
        report=dict(manifest,camera=camera,outputs=hashes,peakCommitBytes=peak_commit(job),
                    seconds=round(time.monotonic()-started,1),state='verified')
        (result/'job.json').write_text(json.dumps(report,indent=2))
        result.rename(output)
    print('Verified',report['seconds'],'seconds')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('src',type=Path)
    parser.add_argument('room')
    parser.add_argument('output',type=Path)
    parser.add_argument('--blender',required=True,type=Path)
    parser.add_argument('--reserved-sha')
    args=parser.parse_args()
    blender=args.blender.resolve(strict=True)
    if args.reserved_sha is None:
        generate(args.src,args.room,args.output,blender)
    else:
        validate_paths(args.src,args.room,args.output)
        attempt=Path.cwd()
        if args.output!=attempt/'delivery' or not re.fullmatch('[a-f0-9]{64}',args.reserved_sha):
            parser.error('Invalid reservation')
        with claim_folder(attempt):
            (attempt/'.launch-p12').unlink()
            if any(p.name not in ('.worker.log','.rubik-p12.lock') for p in attempt.iterdir()):
                parser.error('Attempt is not empty')
            run_locked(args.src,args.room,args.output,blender,args.reserved_sha)
