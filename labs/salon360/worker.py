"""Local proof for RUBIK's demo living room only. Run in a clean output directory."""
import argparse, hashlib, json, os, shutil, subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("inputs", type=Path)
parser.add_argument("--blender", default="blender")
args = parser.parse_args()
if any(Path.cwd().iterdir()):
    parser.error("Use an empty output directory")

def run(*cmd):
    subprocess.run(cmd, check=True, timeout=900)

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

files = [args.inputs / f"salon-{wood}.glb" for wood in ("roble", "nogal")]
report = {"state":"rendering", "inputs":[sha(p) for p in files], "outputs":{}}
if len(set(report["inputs"])) != 2:
    parser.error("Expected two different materials")

def save():
    Path("job.tmp").write_text(json.dumps(report, indent=2))
    os.replace("job.tmp", "job.json")

save()
try:
    for wood, src in zip(("roble","nogal"), files):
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
