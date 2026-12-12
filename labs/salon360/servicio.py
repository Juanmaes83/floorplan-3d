"""One trusted RUBIK comparison per private output folder. Loopback pilot."""
import argparse, hashlib, json, os, secrets, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
FILES = ("Salon360.html", "salon.mp4", "salon-preview.mp4")
parser = argparse.ArgumentParser()
parser.add_argument("inputs", type=Path)
parser.add_argument("folder", type=Path)
parser.add_argument("--blender", default="blender")
args = parser.parse_args()
inputs = args.inputs.resolve()
root = args.folder.resolve()
root.mkdir(parents=True, exist_ok=True)
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

pair = [digest(inputs / ("salon-"+k+".glb")) for k in ("roble","nogal")]
if pair != json.loads((HERE/"evidencia.json").read_text())["inputs"]:
    sys.exit("This pilot only accepts the reviewed sample GLBs")
lock = threading.Lock()
ticket = secrets.token_urlsafe(24)
state = "idle"

def verified():
    try:
        job = json.loads((root/"job.json").read_text())
        return (job["state"]=="done" and job["inputs"]==pair and
                all(job["outputs"][name]==digest(root/name) for name in FILES))
    except (ValueError, KeyError, OSError):
        return False

if any(root.iterdir()):
    if not verified():
        sys.exit("Choose an empty directory or a verified job")
    state = "done"

def render():
    global state
    try:
        subprocess.run([sys.executable,HERE/"worker.py",inputs,"--blender",args.blender],
                       cwd=root,check=True)
        if not verified():
            raise ValueError("Invalid output")
        state = "done"
    except Exception:
        state = "failed"

class Handler(BaseHTTPRequestHandler):
    def send(self, body, mime="text/html; charset=utf-8", filename=None):
        self.send_response(200)
        self.send_header("Content-Type",mime)
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Frame-Options","DENY")
        self.send_header("Content-Length",str(len(body)))
        if filename:
            self.send_header("Content-Disposition",'attachment; filename="'+filename+'"')
        self.end_headers()
        self.wfile.write(body)

    def valid_host(self):
        return self.headers.get("Host")==host

    def do_GET(self):
        if not self.valid_host():
            return self.send_error(403)
        if self.path=="/":
            return self.send((HERE/"servicio.html").read_bytes().replace(b"__TICKET__",ticket.encode()))
        if self.path=="/status":
            return self.send(json.dumps(dict(state=state)).encode(),"application/json")
        name=self.path[1:]
        if state=="done" and name in FILES:
            return self.send((root/name).read_bytes(),"application/octet-stream",name)
        return self.send_error(404)

    def do_POST(self):
        global state
        if not (self.valid_host() and self.headers.get("Origin")=="http://"+host and
                self.path=="/generate" and self.headers.get("X-Rubik")==ticket):
            return self.send_error(403)
        with lock:
            if state=="idle":
                state="running"
                threading.Thread(target=render).start()
        self.send(b"{}","application/json")

host="127.0.0.1:8741"
server=ThreadingHTTPServer(("127.0.0.1",8741),Handler)
print("http://"+host,flush=True)
server.serve_forever()
