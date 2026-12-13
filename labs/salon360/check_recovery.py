"""Opt-in Windows recovery test. Only kills its own service. Keeps results private."""
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from check_blender import HERE, child
from pilot_files import reviewed


def run(inputs, blender, parent, room=None):
    if not room:
        reviewed(inputs)
    folder = Path(tempfile.mkdtemp(prefix="p12-recovery-", dir=parent))
    print("New private test directory:", folder.name)
    cmd = [sys.executable, "-B", HERE/"servicio.py", inputs, folder,
           "--port", "0", "--blender", blender]

    if room:
        cmd.extend(['--room',room])

    def connect(proc):
        url = proc.stdout.readline().decode().strip()
        assert url.startswith("http://127.0.0.1:")
        key = proc.stdout.readline().strip().split()[-1]
        with urlopen(Request(url+"/login", data=key, headers={"Origin":url}), timeout=5) as reply:
            headers = {"Cookie":reply.headers["Set-Cookie"].split(";")[0], "Origin":url}

        def request(path, method="GET"):
            with urlopen(Request(url+path, method=method, headers=headers), timeout=30) as reply:
                return reply.read()

        headers["X-Rubik"] = re.search(rb"'X-Rubik':'([^']+)'", request("/")).group(1).decode()
        return request

    start = time.monotonic()
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as service:
        try:
            request = connect(service)
            request("/generate", "POST")
            for _ in range(40 if room else 12):
                worker = child(service.pid, "python.exe")
                if worker and child(worker, "blender.exe"):
                    break
                time.sleep(.25)
            else:
                raise RuntimeError("Blender not started")
            assert json.loads(request("/status"))["state"] == "running"
        finally:
            service.kill()
            service.wait(timeout=10)
    assert child(worker, "blender.exe")
    print("PASS abrupt HTTP shutdown while Blender is alive")
    attempt, = folder.glob("attempt-*")
    with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as replacement:
        try:
            request = connect(replacement)
            assert json.loads(request("/status"))["state"] == "recovering"
            duplicate = subprocess.run(cmd, capture_output=True, timeout=10)
            assert duplicate.returncode and b"already in use" in duplicate.stderr
            for path in ("/generate","/cancel"):
                try:
                    request(path,"POST")
                except HTTPError as error:
                    assert error.code == 409
                else:
                    raise AssertionError("Recovery must be read only")
            print("PASS read-only recovery, duplicate refused")
            while json.loads(request("/status"))["state"] == "recovering":
                if time.monotonic() > start+1800:
                    raise TimeoutError("Check private attempt before retrying")
                time.sleep(2)
            assert json.loads(request("/status"))["state"] == "done"
            report = json.loads(((attempt/"delivery" if room else attempt)/"job.json").read_text())
            assert report["state"] == ("verified" if room else "done")
            request("/generate", "POST")
            assert list(folder.glob("attempt-*")) == [attempt]
            try:
                request("/.worker.log")
            except HTTPError as e:
                assert e.code == 404
            else:
                raise AssertionError("Private log exposed")
            for name in ("Salon360.html", "salon.mp4", "salon-preview.mp4"):
                data = request("/"+name)
                digest = hashlib.sha256(data).hexdigest()
                assert report["outputs"][name] == digest
                print(name, len(data), digest)
        finally:
            replacement.terminate()
            replacement.wait(timeout=10)
    print("PASS recovered without duplicate render", round(time.monotonic()-start,1), "seconds")


if __name__ == "__main__":
    if sys.platform != "win32" or len(sys.argv) not in (4,5):
        sys.exit("Windows only: check_recovery.py INPUTS BLENDER_EXE PRIVATE_PARENT [ROOM]")
    run(*(Path(arg).resolve() for arg in sys.argv[1:4]),room=sys.argv[4] if len(sys.argv)==5 else None)
