"""Protocol test with synthetic files and a disposable worker. No Blender required."""
import hashlib, json, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

url = None
def read(path, headers=None):
    req=Request(url+path,headers={**(headers or {}),'Cookie':cookie},method='POST' if headers else 'GET')
    with urlopen(req, timeout=5) as r:
        return r.read()
def wait_for(expected):
    for _ in range(100):
        state=json.loads(read('/status'))
        if state['state']==expected:
            return state
        time.sleep(.1)
    raise AssertionError(state)

with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    for name in ['servicio.py','servicio.html','pilot_files.py']:
        shutil.copy(Path(__file__).with_name(name),root)
    for name in ['roble','nogal']:
        (root/f'salon-{name}.glb').write_bytes(name.encode())
    pair=[hashlib.sha256(n.encode()).hexdigest() for n in ['roble','nogal']]
    (root/'evidencia.json').write_text(json.dumps({'inputs':pair}))
    (root/'worker.py').write_text("""
import time,sys
from pathlib import Path
if len(list(Path('..').glob('attempt-*')))>1:sys.exit(1)
Path('roble.jpg').touch()
time.sleep(20)
""")
    p=subprocess.Popen([sys.executable,'servicio.py','.','out','--port','0'],cwd=root,stdout=subprocess.PIPE)
    try:
        url=p.stdout.readline().decode().strip()
        assert url.startswith('http://127.0.0.1:')
        key=p.stdout.readline().strip().split()[-1]
        with urlopen(Request(url+'/login',data=key,headers={'Origin':url}),timeout=5) as response:
            cookie=response.headers['Set-Cookie'].split(';')[0]
        headers={'Origin':url,'X-Rubik':re.search(rb"'X-Rubik':'([^']+)'",read('/')).group(1).decode()}
        try:
            read('/generate',dict(headers,Origin='https://invalid.example'))
            raise AssertionError()
        except HTTPError as e:
            assert e.code==403
        for path in ('/generate','/cancel'):
            try:
                urlopen(Request(url+path,method='POST',headers=headers),timeout=5)
                raise AssertionError('missing session')
            except HTTPError as e:
                assert e.code==403
        read('/generate',headers)
        read('/generate',headers)
        for _ in range(50):
            if wait_for('running')['stage']=='Renderizando nogal':
                break
            time.sleep(.1)
        else:
            raise AssertionError()
        read('/cancel',headers)
        wait_for('cancelled')
        read('/generate',headers)
        wait_for('failed')
        assert len(list((root/'out').glob('attempt-*')))==2
        print('PASS origin, single submission, progress, cancellation, retry and failure')
    finally:
        p.terminate()
        p.wait()
