"""Windows-only process lifetime and commit limits for a dedicated P12 worker."""
import ctypes as c
from ctypes import wintypes as w

# JOBOBJECT_EXTENDED_LIMIT_INFORMATION, using native ABI alignment.
class Basic(c.Structure):
    _fields_ = [
        ("process_time", c.c_int64), ("job_time", c.c_int64),
        ("flags", w.DWORD), ("min_ws", c.c_size_t), ("max_ws", c.c_size_t),
        ("processes", w.DWORD), ("affinity", c.c_size_t),
        ("priority", w.DWORD), ("scheduling", w.DWORD),
    ]


class Extended(c.Structure):
    _fields_ = [
        ("basic", Basic), ("io_counters", c.c_uint64 * 6),
        ("process_memory", c.c_size_t), ("job_memory", c.c_size_t),
        ("peak_process", c.c_size_t), ("peak_job", c.c_size_t),
    ]


kernel = c.WinDLL("kernel32", use_last_error=True)


def api(name, result, *args):
    function = getattr(kernel, name)
    function.restype = result
    function.argtypes = args
    return function


_create = api("CreateJobObjectW", w.HANDLE, c.c_void_p, w.LPCWSTR)
_set = api("SetInformationJobObject", w.BOOL, w.HANDLE, w.INT, c.c_void_p, w.DWORD)
_query = api("QueryInformationJobObject", w.BOOL, w.HANDLE, w.INT, c.c_void_p, w.DWORD, c.c_void_p)
_assign = api("AssignProcessToJobObject", w.BOOL, w.HANDLE, w.HANDLE)
_self = api("GetCurrentProcess", w.HANDLE)
_close = api("CloseHandle", w.BOOL, w.HANDLE)

ACTIVE_PROCESS = 0x8
JOB_MEMORY = 0x200
KILL_ON_JOB_CLOSE = 0x2000
EXTENDED_LIMIT_INFORMATION = 9


def bind_worker():
    """Only call inside the disposable worker, never the HTTP process."""
    if c.sizeof(c.c_size_t) != 8:
        raise RuntimeError("P12 requires 64-bit Python on Windows")
    limits = Extended()
    limits.basic.flags = ACTIVE_PROCESS | JOB_MEMORY | KILL_ON_JOB_CLOSE
    limits.basic.processes = 32
    limits.job_memory = 16 * 1024**3
    # NULL security attributes: the handle is not inheritable. Keep this sole
    # handle open for the process lifetime, including abnormal worker exits.
    handle = _create(None, None)
    if not handle:
        raise c.WinError(c.get_last_error())
    if not (_set(handle, EXTENDED_LIMIT_INFORMATION, c.byref(limits), c.sizeof(limits))
            and _assign(handle, _self())):
        error = c.get_last_error()
        _close(handle)
        raise c.WinError(error)
    return handle


def peak_commit(handle):
    limits = Extended()
    if not _query(handle, EXTENDED_LIMIT_INFORMATION, c.byref(limits), c.sizeof(limits), None):
        raise c.WinError(c.get_last_error())
    return limits.peak_job
