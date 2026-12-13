"""One trusted RUBIK comparison per private output folder. Loopback pilot."""
import time, errno, io, signal, tempfile, argparse, json, os, secrets, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from http.cookies import SimpleCookie, CookieError
from pilot_files import FolderBusy, MIN_FREE_MIB, check_capacity, claim_folder, checked_bytes, reviewed, OUTPUT_LIMIT, check_blender_log

HERE = Path(__file__).resolve().parent
FILES = ("Salon360.html", "salon.mp4", "salon-preview.mp4")
parser = argparse.ArgumentParser()
parser.add_argument("inputs", type=Path)
parser.add_argument("folder", type=Path)
parser.add_argument("--blender", default="blender")
parser.add_argument("--expected-project-sha")
parser.add_argument("--room", help="Opt in to a trusted native project selected by the local operator")
parser.add_argument("--port", type=int, default=8741)
args = parser.parse_args()
inputs = args.inputs.resolve()
root = args.folder.resolve()
if args.room is not None:
    from project_worker import LIMIT, digest, validate_paths
    validate_paths(args.inputs, args.room, args.folder)
    if os.name!="nt":
        sys.exit("Windows operator only")
    pair=[digest(checked_bytes(inputs,LIMIT,args.expected_project_sha)),args.room]
else:
    pair=reviewed(inputs)
root.mkdir(parents=True, exist_ok=True)
folder_lock = claim_folder(root)
operator_key = secrets.token_urlsafe(24)
session_key = secrets.token_urlsafe(32)
cookie_name = "rubik_" + secrets.token_hex(8)
verified_outputs = {}
lock = threading.Lock()
ticket = secrets.token_urlsafe(24)
state = "idle"

base = root
process = None
def result_folder():
    return root/"delivery" if args.room else root


def verified():
    global verified_outputs
    try:
        folder=result_folder()
        if folder.is_symlink() or (args.room and folder.resolve().parent!=root.resolve()):
            return False
        job = json.loads(checked_bytes(folder/"job.json", 65536))
        if args.room:
            if job["state"]!="verified" or [job["revision"],job["room"]]!=pair:
                return False
        elif job["state"]!="done" or job["inputs"]!=pair:
            return False
        for name in FILES:
            expected = job["outputs"][name]
            if not isinstance(expected, str):
                return False
            checked_bytes(result_folder()/name, OUTPUT_LIMIT, expected)
        # Before per-render logs, Blender wrote diagnostics into the worker log.
        legacy = root / ".worker.log"
        if legacy.exists() and legacy.stat().st_size:
            check_blender_log(io.BytesIO(checked_bytes(legacy, 4 * 1024**2)))
        verified_outputs = dict(job["outputs"])
        return True
    except (ValueError, KeyError, TypeError, OSError, RuntimeError):
        return False

RECOVERY_STATES = ("recovering", "recovery_delayed", "recovery_unavailable")
recovery_start = time.monotonic()


def recover():
    # Keep the service read-only on storage errors. Never assume that the
    # renderer stopped simply because the lock could not be inspected.
    try:
        return inspect_attempts()
    except FolderBusy:
        if time.monotonic() - recovery_start >= 1800:
            return "recovery_delayed"
        return "recovering"
    except (OSError, ValueError):
        return "recovery_unavailable"


def inspect_attempts():
    global root
    # The HTTP service holds the base lock. Never start, cancel or serve a
    # surviving attempt until its independent worker has released its lock.
    for folder in entries:
        if folder.is_symlink() or not folder.is_dir():
            raise ValueError("Invalid attempt")
        with claim_folder(folder):
            (folder / ".launch-p12").unlink(missing_ok=True)
    recent = sorted(entries, key=lambda p:p.stat().st_mtime_ns, reverse=True)
    for folder in recent:
        if (folder/".cancelled").is_file():
            continue
        root = folder
        if verified():
            return "done"
    return "cancelled" if (recent[0]/".cancelled").is_file() else "failed"


# Retain compatibility with verified flat jobs. New attempts never overwrite results.
entries = [p for p in base.iterdir() if p != Path(folder_lock.name)]
if not args.room and verified():
    state = "done"
elif entries:
    if not all(p.is_dir() and not p.is_symlink() and p.name.startswith("attempt-") for p in entries):
        sys.exit("Choose an empty directory or a verified job")
    state = recover()

def render(attempt):
    global state, process
    try:
        with lock:
            if state != "running" or root != attempt:
                return
            (attempt / ".launch-p12").touch(exist_ok=False)
            # Keep the worker independent of the HTTP console's pipes. The
            # attempt is private, and this log is never a downloadable artifact.
            with (attempt / ".worker.log").open("xb") as log:
                command=[HERE/"worker.py",inputs,"--reserved","--blender",args.blender]
                if args.room:
                    command=[HERE/"project_worker.py",inputs,args.room,attempt/"delivery",
                             "--reserved-sha",pair[0],"--blender",args.blender]
                process = subprocess.Popen(
                    [sys.executable,"-B",*command],
                    cwd=attempt, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
                    start_new_session=os.name!="nt")
            current = process
        rc = current.wait()
        with lock:
            if state=="stopping":
                (attempt/".cancelled").touch()
                state = "cancelled"
            else:
                state = "done" if rc==0 and verified() else "failed"
    except Exception:
        with lock:
            state = "failed"

def cancel():
    global state
    if state!="running":
        return
    if process is None:
        (root/".cancelled").touch()
        state = "cancelled"
        return
    if process.poll() is not None:
        return
    if os.name=="nt":
        try:
            subprocess.run(["taskkill","/PID",str(process.pid),"/T","/F"],check=True,timeout=20)
        except subprocess.SubprocessError:
            # The worker may have exited while Windows enumerated child processes.
            # Do not signal the PID a second time or report a live job as cancelled.
            if process.poll() is None:
                raise
            if process.returncode == 0:
                return
    else:
        os.killpg(process.pid,signal.SIGKILL)
    state = "stopping"

def stage():
    if state!="running":
        return ""
    if args.room:
        for i,label in enumerate(("Verificando archivos","Montando película","Renderizando panorámicas"),1):
            if (root/f".stage-{i}").exists():
                return label
        return "Preparando la estancia"
    for name,label in [("salon-preview.mp4","Verificando"),("salon.mp4","Preparando copia"),
                       ("nogal.jpg","Montando vídeo"),("roble.jpg","Renderizando nogal")]:
        if (root/name).exists():
            return label
    return "Renderizando roble"

class Handler(BaseHTTPRequestHandler):
    def send(self, body, mime="text/html; charset=utf-8", filename=None, code=200):
        self.send_response(code)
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

    def authorized(self):
        try:
            cookie = SimpleCookie(self.headers.get("Cookie", "")).get(cookie_name)
            return cookie and secrets.compare_digest(cookie.value.encode(), session_key.encode())
        except CookieError:
            return False

    def do_GET(self):
        global state
        if not self.valid_host():
            return self.send_error(403)
        if not self.authorized():
            if self.path!="/":
                return self.send_error(403)
            return self.send(b"""<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>RUBIK P12</title><h1>Blender local</h1>
<label>Clave de esta sesi&oacute;n en la consola del servicio <input type="password" autocomplete="off"></label>
<button>Entrar</button><p role="status"></p><script>
document.querySelector('button').onclick=async()=>{
 const input=document.querySelector('input');
 const res=await fetch('/login',{method:'POST',body:input.value.trim()});
 input.value='';
 if(res.ok)location.reload();else document.querySelector('p').textContent='Comprueba la clave de la consola.';
};
</script></html>""")
        if self.path=="/":
            view=(HERE/"servicio.html").read_text(encoding="utf-8")
            if args.room:
                view=view.replace("Salón 360°","Estancia 360°").replace(
                    "Vivienda de ejemplo",f"Proyecto local · revisión {pair[0][:8]}")
            return self.send(view.replace("__TICKET__",ticket).encode())
        if self.path=="/status":
            with lock:
                if state in RECOVERY_STATES:
                    state = recover()
                snapshot = dict(state=state,stage=stage())
            return self.send(json.dumps(snapshot).encode(),"application/json")
        name=self.path[1:]
        if state=="done" and name in FILES:
            try:
                data = checked_bytes(result_folder()/name, OUTPUT_LIMIT, verified_outputs[name])
            except (OSError, ValueError):
                return self.send_error(409, "Output changed")
            return self.send(data,"application/octet-stream",name)
        return self.send_error(404)

    def do_POST(self):
        global state, root, process
        if not self.valid_host() or self.headers.get("Origin")!="http://"+host:
            return self.send_error(403)
        if self.path=="/login":
            if self.headers.get("Content-Length")!=str(len(operator_key)) or not secrets.compare_digest(
                    self.rfile.read(len(operator_key)), operator_key.encode()):
                return self.send_error(403)
            self.send_response(204)
            self.send_header("Cache-Control","no-store")
            self.send_header("Set-Cookie",cookie_name+"="+session_key+"; HttpOnly; SameSite=Strict; Path=/")
            return self.end_headers()
        if not (self.authorized() and
                self.path in ("/generate","/cancel") and self.headers.get("X-Rubik")==ticket):
            return self.send_error(403)
        with lock:
            if state in RECOVERY_STATES:
                return self.send_error(409, "Waiting for existing worker")
            if self.path=="/cancel":
                try:
                    cancel()
                except (OSError,subprocess.SubprocessError):
                    return self.send_error(503)
            elif state in ("idle","failed","cancelled"):
                if args.room:
                    try:
                        checked_bytes(inputs,LIMIT,pair[0])
                    except (ValueError,OSError):
                        return self.send_error(412,"Project changed")
                try:
                    check_capacity(base)
                    root = Path(tempfile.mkdtemp(prefix="attempt-",dir=base))
                except OSError as error:
                    if error.errno == errno.ENOSPC:
                        return self.send(json.dumps({"minimumMiB": MIN_FREE_MIB}).encode(),
                                         "application/json", code=507)
                    return self.send(b"{}", "application/json", code=503)
                process = None
                state="running"
                threading.Thread(target=render,args=(root,)).start()
        self.send(b"{}","application/json")

server=ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
host="127.0.0.1:"+str(server.server_port)
print("http://"+host,flush=True)
print("Clave local: "+operator_key,flush=True)
server.serve_forever()
