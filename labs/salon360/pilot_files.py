"""Bounded file operations for the two reviewed sample assets, not an upload API."""
import hashlib
import json
import stat
from pathlib import Path

HERE = Path(__file__).resolve().parent
WOODS = ("roble", "nogal")
GLB_LIMIT = 32 * 1024**2
OUTPUT_LIMIT = 64 * 1024**2


def checked_bytes(path, limit, expected=None):
    info = path.lstat()
    if (not stat.S_ISREG(info.st_mode) or not 0 < info.st_size <= limit or
            getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT):
        raise ValueError("Invalid local file or size")
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    if len(data) != info.st_size or (expected is not None and
            hashlib.sha256(data).hexdigest() != expected):
        raise ValueError("File changed or not approved")
    return data


def reviewed(inputs, destination=None):
    pair = json.loads((HERE / "evidencia.json").read_text(encoding="utf-8"))["inputs"]
    if len(pair) != len(WOODS) or len(set(pair)) != len(WOODS):
        raise ValueError("Invalid evidence")
    if destination:
        destination.mkdir(mode=0o700)
    for wood, fingerprint in zip(WOODS, pair):
        name = f"salon-{wood}.glb"
        data = checked_bytes(inputs / name, GLB_LIMIT, fingerprint)
        if destination:
            with (destination / name).open("xb") as target:
                target.write(data)
    return pair


def claim_folder(folder):
    """Hold an OS lock until process exit. Never unlink the shared lock inode."""
    import os
    path = folder / ".rubik-p12.lock"
    if path.is_symlink():
        raise ValueError("Invalid lock file")
    handle = path.open("a+b")
    try:
        if os.name == "nt":
            import msvcrt
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        handle.close()
        raise SystemExit("Output folder already in use or unavailable")
    return handle
