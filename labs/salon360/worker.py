"""Local proof for RUBIK's demo living room only. Run in a clean output directory."""
import argparse, hashlib, json, os, shutil, subprocess, time
from pathlib import Path
from pilot_files import reviewed, WOODS, claim_folder, check_capacity, check_blender_log, verify_video

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("inputs", type=Path)
parser.add_argument("--blender", default="blender")
parser.add_argument("--reserved", action="store_true")
args = parser.parse_args()
if not args.reserved and any(Path.cwd().iterdir()):
    parser.error("Use an empty output directory")

deadline = time.monotonic() + 1800


def stage_timeout():
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise TimeoutError("P12 worker budget exhausted")
    return min(900, remaining)


def run(*cmd, log=None):
    if log is None:
        subprocess.run(cmd, check=True, timeout=stage_timeout())
    else:
        with Path(log).open("x+b") as output:
            subprocess.run(cmd, check=True, timeout=stage_timeout(),
                           stdout=output, stderr=subprocess.STDOUT)
            output.seek(0)
            check_blender_log(output)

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
check_capacity(Path.cwd())
private = Path.cwd() / "approved"
pair = reviewed(args.inputs, private)
if os.name == "nt":
    from worker_job import bind_worker, peak_commit
    process_job = bind_worker()
report = {"state":"rendering", "inputs":pair, "outputs":{}}

def save():
    Path("job.tmp").write_text(json.dumps(report, indent=2))
    os.replace("job.tmp", "job.json")

save()
try:
    for wood in WOODS:
        src = private / f"salon-{wood}.glb"
        run(args.blender, "-b", "--factory-startup", "--disable-autoexec",
            "--python-exit-code","1","-P",here/"salon.py","--",src,wood+".png",log="."+wood+".log")
        run("ffmpeg","-v","error","-i",wood+".png","-q:v","1",wood+".jpg")
    shutil.copyfile(here.parent.parent/"salon360"/"index.html","visor.html")
    run("node",here/"pelicula.cjs")
    run("ffmpeg","-v","error","-i","salon.mp4","-vf","scale=1280:720","-c:v","libx264",
        "-preset","fast","-b:v","1080k","-maxrate","1150k","-bufsize","1800k",
        "-movflags","+faststart","salon-preview.mp4")
    for video in ("salon.mp4","salon-preview.mp4"):
        verify_video(video, timeout=stage_timeout())
    run("node",here/"validar.cjs")
    report["outputs"] = {p:sha(p) for p in ("Salon360.html","salon.mp4","salon-preview.mp4")}
    if os.name == "nt":
        report["peakCommitBytes"] = peak_commit(process_job)
    report["state"]="done"
finally:
    if report["state"]!="done":
        report["state"]="interrupted"
    save()
