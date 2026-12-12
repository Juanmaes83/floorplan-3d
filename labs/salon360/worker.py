"""Local proof for RUBIK's demo living room only. Run in a clean output directory."""
import argparse, hashlib, json, os, shutil, subprocess
from pathlib import Path
from pilot_files import reviewed, WOODS, claim_folder

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("inputs", type=Path)
parser.add_argument("--blender", default="blender")
parser.add_argument("--reserved", action="store_true")
args = parser.parse_args()
if not args.reserved and any(Path.cwd().iterdir()):
    parser.error("Use an empty output directory")

def run(*cmd):
    subprocess.run(cmd, check=True, timeout=900)

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

attempt_lock = claim_folder(Path.cwd())
if args.reserved:
    # A restarted service can withdraw the permit only under this same lock.
    try:
        Path(".launch-p12").unlink()
    except FileNotFoundError:
        parser.error("Expired launch")
    if any(p.name not in (".worker.log", ".rubik-p12.lock") for p in Path.cwd().iterdir()):
        parser.error("Reserved attempt is not empty")
# Validate both files again at job time. Blender reads only the attempt's copies.
private = Path.cwd() / "approved"
pair = reviewed(args.inputs, private)
report = {"state":"rendering", "inputs":pair, "outputs":{}}

def save():
    Path("job.tmp").write_text(json.dumps(report, indent=2))
    os.replace("job.tmp", "job.json")

save()
try:
    for wood in WOODS:
        src = private / f"salon-{wood}.glb"
        run(args.blender, "-b", "--factory-startup", "--disable-autoexec",
            "--python-exit-code","1","-P",here/"salon.py","--",src,wood+".png")
        run("ffmpeg","-v","error","-i",wood+".png","-q:v","1",wood+".jpg")
    shutil.copyfile(here.parent.parent/"salon360"/"index.html","visor.html")
    run("node",here/"pelicula.cjs")
    run("ffmpeg","-v","error","-i","salon.mp4","-vf","scale=1280:720","-c:v","libx264",
        "-preset","fast","-b:v","1080k","-maxrate","1150k","-bufsize","1800k",
        "-movflags","+faststart","salon-preview.mp4")
    for video in ("salon.mp4","salon-preview.mp4"):
        run("ffmpeg","-v","error","-xerror","-i",video,"-f","null","-")
    run("node",here/"validar.cjs")
    report["outputs"] = {p:sha(p) for p in ("Salon360.html","salon.mp4","salon-preview.mp4")}
    report["state"]="done"
finally:
    if report["state"]!="done":
        report["state"]="interrupted"
    save()
