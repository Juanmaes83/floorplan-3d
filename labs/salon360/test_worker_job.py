"""Exercise worker loss with disposable processes. Real Blender only when requested."""
import ctypes as c
from ctypes import wintypes as w
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from check_blender import HERE, child

if sys.platform == 'win32':
    from worker_job import api
    open_for_wait = api('OpenProcess', w.HANDLE, w.DWORD, w.BOOL, w.DWORD)
    wait_for = api('WaitForSingleObject', w.DWORD, w.HANDLE, w.DWORD)
    close_handle = api('CloseHandle', w.BOOL, w.HANDLE)

SYNCHRONIZE = 0x100000
TIMEOUT = 258
SLEEP = 'import time; time.sleep(60)'


def interrupt_worker(worker, pid):
    # This handle can wait, never kill. Only the Popen object we own is stopped.
    handle = open_for_wait(SYNCHRONIZE, False, pid)
    if not handle:
        raise c.WinError(c.get_last_error())
    try:
        if wait_for(handle, 0) != TIMEOUT:
            raise AssertionError("Child had already exited")
        worker.kill()
        worker.wait(timeout=10)
        if wait_for(handle, 15000) != 0:
            raise AssertionError("Child stayed alive after worker exit")
    finally:
        close_handle(handle)


@unittest.skipUnless(sys.platform == 'win32', 'Windows job test')
class TestWorkerJob(unittest.TestCase):
    def test_only_owned_descendants_exit(self):
        # The grandchild inherits stdout, not the job handle.
        nested = """import os, time
print(os.getpid(), flush=True)
time.sleep(60)"""
        intermediate = f"""import subprocess, sys
subprocess.run([sys.executable,'-c',{nested!r}], check=True)"""
        worker_code = f"""import subprocess, sys
from worker_job import bind_worker
job = bind_worker()
subprocess.run([sys.executable,'-c',{intermediate!r}], check=True)"""
        with subprocess.Popen([sys.executable,'-c',SLEEP]) as unrelated:
            try:
                with subprocess.Popen([sys.executable,'-B','-c',worker_code],
                                      cwd=HERE, stdout=subprocess.PIPE) as worker:
                    try:
                        interrupt_worker(worker, int(worker.stdout.readline()))
                        self.assertIsNone(unrelated.poll())
                    finally:
                        worker.kill()
            finally:
                unrelated.kill()

    def test_configuration_rejected_before_launch(self):
        import worker_job
        from unittest.mock import patch
        with patch.object(worker_job, '_set', return_value=0), patch.object(worker_job, '_assign') as assign:
            with self.assertRaises(OSError):
                worker_job.bind_worker()
            assign.assert_not_called()


def with_blender(inputs, executable):
    from pilot_files import reviewed
    reviewed(inputs)
    with tempfile.TemporaryDirectory() as output:
        with subprocess.Popen([sys.executable, '-B', HERE/'worker.py', inputs,
                               '--blender', executable], cwd=output,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as worker:
            try:
                for _ in range(10):
                    if worker.poll() is not None:
                        raise AssertionError("Worker exited before Blender")
                    blender = child(worker.pid, 'blender.exe')
                    if blender:
                        break
                    time.sleep(.25)
                else:
                    raise AssertionError("No Blender child")
                time.sleep(2)
                interrupt_worker(worker, blender)
                if (Path(output)/'salon.mp4').exists():
                    raise AssertionError("Unexpected video")
                print("PASS Blender exited after worker loss")
            finally:
                worker.kill()


if __name__ == '__main__':
    if len(sys.argv)==4 and sys.argv[1]=='--blender' and sys.platform=='win32':
        with_blender(Path(sys.argv[2]).resolve(), Path(sys.argv[3]).resolve())
    else:
        unittest.main()
