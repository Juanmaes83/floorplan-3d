"""One trusted RUBIK comparison per private output folder. Loopback pilot."""
import signal, tempfile, argparse, hashlib, json, os, secrets, subprocess, sys, threading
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

base = root
process = None
def verified():
    try:
        job = json.loads((root/"job.json").read_text())
        return (job["state"]=="done" and job["inputs"]==pair and
                all(job["outputs"][name]==digest(root/name) for name in FILES))
    except (ValueError, KeyError, OSError):
        return False

# Retain compatibility with verified flat jobs. New attempts never overwrite results.
if verified():
    state = "done"
elif any(base.iterdir()):
    entries = list(base.iterdir())
    if not all(p.is_dir() and not p.is_symlink() and p.name.startswith("attempt-") for p in entries):
        sys.exit("Choose an empty directory or a verified job")
    state = "failed"
    for folder in sorted(entries, key=lambda p:p.stat().st_mtime, reverse=True):
        root = folder
        if verified():
            state = "done"
            break

def render(attempt):
    global state, process
    try:
        with lock:
            if state != "running" or root != attempt:
                return
            process = subprocess.Popen([sys.executable,HERE/"worker.py",inputs,"--blender",args.blender],
                                       cwd=root,start_new_session=os.name!="nt")
            current = process
        rc = current.wait()
        with lock:
            state = "cancelled" if state=="stopping" else ("done" if rc==0 and verified() else "failed")
    except Exception:
        with lock:
            state = "failed"

def cancel():
    global state
    if state!="running":
        return
    if process is None:
        state = "cancelled"
        return
    if process.poll() is not None:
        return
    if os.name=="nt":
        subprocess.run(["taskkill","/PID",str(process.pid),"/T","/F"],check=True,timeout=10)
    else:
        os.killpg(process.pid,signal.SIGKILL)
    state = "stopping"

def stage():
    if state!="running":
        return ""
    for name,label in [("salon-preview.mp4","Verificando"),("salon.mp4","Preparando copia"),
                       ("nogal.jpg","Montando vídeo"),("roble.jpg","Renderizando nogal")]:
        if (root/name).exists():
            return label
    return "Renderizando roble"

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
            return self.send(json.dumps(dict(state=state,stage=stage())).encode(),"application/json")
        name=self.path[1:]
        if state=="done" and name in FILES:
            return self.send((root/name).read_bytes(),"application/octet-stream",name)
        return self.send_error(404)

    def do_POST(self):
        global state, root, process
        if not (self.valid_host() and self.headers.get("Origin")=="http://"+host and
                self.path in ("/generate","/cancel") and self.headers.get("X-Rubik")==ticket):
            return self.send_error(403)
        with lock:
            if self.path=="/cancel":
                try:
                    cancel()
                except (OSError,subprocess.SubprocessError):
                    return self.send_error(503)
            elif state in ("idle","failed","cancelled"):
                root = Path(tempfile.mkdtemp(prefix="attempt-",dir=base))
                process = None
                state="running"
                threading.Thread(target=render,args=(root,)).start()
        self.send(b"{}","application/json")

host="127.0.0.1:8741"
server=ThreadingHTTPServer(("127.0.0.1",8741),Handler)
print("http://"+host,flush=True)
server.serve_forever()
