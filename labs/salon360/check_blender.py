"""Opt-in Windows smoke test for the approved sample. Never reads existing jobs."""
import json
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent


def child(pid, name):
    query = f"Get-CimInstance Win32_Process -Filter \"ParentProcessId={pid} AND Name='{name}'\" | Select-Object -ExpandProperty ProcessId"
    values = subprocess.check_output(['powershell.exe','-NoProfile','-Command',query],
                                     text=True, timeout=10).split()
    if len(values) > 1:
        raise RuntimeError("Unexpected additional worker")
    return int(values[0]) if values else None


def check(inputs, blender, folder, restart):
    with tempfile.TemporaryFile() as logs:
        service = subprocess.Popen([sys.executable,'-B',HERE/'servicio.py',inputs,folder,
                                    '--port','0','--blender',blender],
                                   stdout=subprocess.PIPE, stderr=logs)
        try:
            url = service.stdout.readline().decode().strip()
            key = service.stdout.readline().strip().split()[-1]
            with urlopen(Request(url+'/login',data=key,headers={'Origin':url}),timeout=5) as reply:
                headers = {'Cookie':reply.headers['Set-Cookie'].split(';')[0],'Origin':url}

            def request(path, method='GET'):
                with urlopen(Request(url+path,method=method,headers=headers),timeout=30) as result:
                    return result.read()

            headers['X-Rubik'] = re.search(rb"'X-Rubik':'([^']+)'",request('/')).group(1).decode()
            status = lambda: json.loads(request('/status'))['state']
            assert status() == ('cancelled' if restart else 'idle')
            if restart:
                print('PASS restart preserves cancellation, now retrying')
            request('/generate','POST')
            try:
                worker = child(service.pid,'python.exe')
                assert worker and child(worker,'blender.exe')
                time.sleep(2)
                assert status() == 'running' and child(worker,'blender.exe')
                print('PASS Blender running in isolated attempt')
            finally:
                request('/cancel','POST')
            for _ in range(100):
                if status() == 'cancelled':
                    break
                time.sleep(.1)
            assert status() == 'cancelled' and not child(worker,'blender.exe')
            assert len(list(folder.glob('attempt-*'))) == (2 if restart else 1)
            print('PASS cancellation and child exit')
        except Exception:
            logs.seek(0)
            print(logs.read()[-900:],file=sys.stderr)
            raise
        finally:
            service.terminate()
            service.wait(timeout=10)
            service.stdout.close()


if __name__ == '__main__':
    if sys.platform != 'win32' or len(sys.argv) != 3:
        sys.exit('Windows only: check_blender.py INPUTS BLENDER_EXE')
    with tempfile.TemporaryDirectory() as tmp:
        for restart in (False, True):
            check(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), Path(tmp), restart)
