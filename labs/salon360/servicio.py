"""One trusted RUBIK comparison per private output folder. Loopback pilot."""
import signal, tempfile, argparse, json, os, secrets, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from pilot_files import checked_bytes, reviewed, OUTPUT_LIMIT

HERE = Path(__file__).resolve().parent
FILES = ("Salon360.html", "salon.mp4", "salon-preview.mp4")
parser = argparse.ArgumentParser()
parser.add_argument("inputs", type=Path)
parser.add_argument("folder", type=Path)
parser.add_argument("--blender", default="blender")
parser.add_argument("--port", type=int, default=8741)
args = parser.parse_args()
inputs = args.inputs.resolve()
root = args.folder.resolve()
root.mkdir(parents=True, exist_ok=True)
pair = reviewed(inputs)
verified_outputs = {}
lock = threading.Lock()
ticket = secrets.token_urlsafe(24)
state = "idle"

base = root
process = None
def verified():
    global verified_outputs
    try:
        job = json.loads(checked_bytes(root/"job.json", 65536))
        if job["state"]!="done" or job["inputs"]!=pair:
            return False
        for name in FILES:
            expected = job["outputs"][name]
            if not isinstance(expected, str):
                return False
            checked_bytes(root/name, OUTPUT_LIMIT, expected)
        verified_outputs = dict(job["outputs"])
        return True
    except (ValueError, KeyError, TypeError, OSError):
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
            try:
                data = checked_bytes(root/name, OUTPUT_LIMIT, verified_outputs[name])
            except (OSError, ValueError):
                return self.send_error(409, "Output changed")
            return self.send(data,"application/octet-stream",name)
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

server=ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
host="127.0.0.1:"+str(server.server_port)
print("http://"+host,flush=True)
server.serve_forever()
