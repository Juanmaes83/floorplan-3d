"""Two disposable loopback jobs. Never start Blender or write production data."""
import hashlib
import json
import time
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from pilot_files import GLB_LIMIT, checked_bytes, reviewed, claim_folder


def digest(b):
    return hashlib.sha256(b).hexdigest()


class Isolation(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.cookies = {}
        self.children = {}
        self.root = Path(tmp.name)
        for name in ('servicio.py', 'worker.py', 'pilot_files.py'):
            shutil.copy(Path(__file__).with_name(name), self.root)
        for wood in ('roble', 'nogal'):
            (self.root / f'salon-{wood}.glb').write_bytes(wood.encode())
        self.pair = [digest(b'roble'), digest(b'nogal')]
        (self.root / 'evidencia.json').write_text(json.dumps({'inputs': self.pair}))

    def launch(self, name):
        folder = self.root / name
        folder.mkdir()
        outputs = {}
        for file in ('salon.mp4', 'salon-preview.mp4', 'Salon360.html'):
            (folder / file).write_bytes(name.encode())
            outputs[file] = digest(name.encode())
        (folder / 'job.json').write_text(json.dumps(dict(inputs=self.pair, outputs=outputs, state='done')))
        return self.restart(name)

    def restart(self,name):
        child = subprocess.Popen([sys.executable, '-B', 'servicio.py', '.', name, '--port', '0'],
                                 cwd=self.root, stdout=subprocess.PIPE)
        self.addCleanup(child.stdout.close)
        self.addCleanup(child.wait, 5)
        self.addCleanup(child.terminate)
        url = child.stdout.readline().decode().strip()
        self.assertTrue(url.startswith('http://127.0.0.1:'))
        key=child.stdout.readline().strip().split()[-1]
        with urlopen(Request(url+'/login',data=key,headers={'Origin':url}),timeout=5) as response:
            self.cookies[url]=response.headers['Set-Cookie'].split(';')[0]
        self.children[url]=child
        return url

    def test_distinct_outputs_and_post_verification_change(self):
        a,b = self.launch('alpha'), self.launch('bravo')
        self.assertNotEqual(a,b)
        def get(url):
            with urlopen(Request(url+'/salon.mp4',headers={'Cookie':self.cookies[url]}),timeout=5) as response:
                return response.read()
        self.assertEqual(get(a), b'alpha')
        self.assertEqual(get(b), b'bravo')
        (self.root/'alpha'/'salon.mp4').write_bytes(b'other')
        with self.assertRaises(HTTPError) as error:
            get(a)
        self.assertEqual(error.exception.code, 409)
        self.assertEqual(get(b), b'bravo')

    def test_sessions_and_folder_exclusion(self):
        a,b = self.launch('first'), self.launch('second')
        for path in ('/status','/salon.mp4','/Salon360.html','/salon-preview.mp4'):
            with self.assertRaises(HTTPError) as error:
                urlopen(Request(a+path,headers={'Cookie':self.cookies[b]}),timeout=5)
            self.assertEqual(error.exception.code,403)
        second=subprocess.run([sys.executable,'-B','servicio.py','.','first','--port','0'],
                              cwd=self.root,timeout=5,capture_output=True)
        self.assertNotEqual(second.returncode,0)
        self.assertIn(b'already in use',second.stderr)

    def test_restart_recovers_output_but_invalidates_session(self):
        old=self.launch('saved')
        self.children[old].terminate()
        self.children[old].wait(5)
        new=self.restart('saved')
        with self.assertRaises(HTTPError) as error:
            urlopen(Request(new+'/status',headers={'Cookie':self.cookies[old]}),timeout=5)
        self.assertEqual(error.exception.code,403)
        with urlopen(Request(new+'/salon.mp4',headers={'Cookie':self.cookies[new]}),timeout=5) as response:
            self.assertEqual(response.read(),b'saved')

    def test_worker_can_log_after_http_process_dies(self):
        # The pipe used for the operator URL must never be the worker console.
        (self.root/'servicio.html').write_text("__TICKET__")
        (self.root/'worker.py').write_text('''
import sys, time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from pilot_files import claim_folder
with claim_folder(Path.cwd()):
    Path("started").touch()
    for _ in range(500):
        if Path("continue").exists():
            print("worker finished", flush=True)
            Path("done").touch()
            break
        time.sleep(.02)
''')
        url = self.restart('console')
        headers = {'Cookie':self.cookies[url], 'Origin':url}
        with urlopen(Request(url+'/',headers=headers),timeout=5) as r:
            headers['X-Rubik'] = r.read().decode()
        with urlopen(Request(url+'/generate',method='POST',headers=headers),timeout=5):
            pass
        attempt, = (self.root/'console').glob('attempt-*')
        def wait(name):
            for _ in range(200):
                if (attempt/name).exists():
                    return
                time.sleep(.02)
            self.fail(name)
        try:
            wait('started')
            child = self.children[url]
            child.kill()
            child.wait(5)
            child.stdout.close()
        finally:
            (attempt/'continue').touch()
        wait('done')
        self.assertIn('worker finished',(attempt/'.worker.log').read_text())
        for _ in range(200):
            try:
                claim_folder(attempt).close()
                return
            except SystemExit:
                time.sleep(.02)
        self.fail('worker still holds lock')

    def test_restart_with_surviving_worker(self):
        attempt=self.root/'busy'/'attempt-one'
        attempt.mkdir(parents=True)
        (self.root/'servicio.html').write_text("__TICKET__")
        with claim_folder(attempt):
            url=self.restart('busy')
            headers={'Cookie':self.cookies[url], 'Origin':url}
            with urlopen(Request(url+'/',headers=headers),timeout=5) as r:
                headers['X-Rubik']=r.read().decode()
            with urlopen(Request(url+'/status',headers=headers),timeout=5) as r:
                self.assertEqual(json.load(r)['state'],'recovering')
            for path in ('/generate','/cancel'):
                with self.assertRaises(HTTPError) as error:
                    urlopen(Request(url+path,method='POST',headers=headers),timeout=5)
                self.assertEqual(error.exception.code,409)
            result=subprocess.run([sys.executable,'-B','servicio.py','.','busy','--port','0'],
                                  cwd=self.root,timeout=5,capture_output=True)
            self.assertIn(b'already in use',result.stderr)
            self.assertEqual(list(attempt.parent.glob('attempt-*')),[attempt])
        with urlopen(Request(url+'/status',headers={'Cookie':self.cookies[url]}),timeout=5) as response:
            self.assertEqual(json.load(response)['state'],'failed')

    def test_recovery_access_error_and_long_wait_never_restart(self):
        attempt=self.root/'blocked'/'attempt-one'
        attempt.mkdir(parents=True)
        (self.root/'servicio.html').write_text("__TICKET__")
        # Simulate an inaccessible lock file without changing host permissions.
        bad_lock=attempt/'.rubik-p12.lock'
        bad_lock.mkdir()
        script=self.root/'servicio.py'
        script.write_text(script.read_text(encoding="utf-8").replace(
            "recovery_start = time.monotonic()", "recovery_start = time.monotonic() - 1801"),encoding="utf-8")
        url=self.restart('blocked')
        headers={'Cookie':self.cookies[url], 'Origin':url}
        with urlopen(Request(url+'/',headers=headers),timeout=5) as r:
            headers['X-Rubik']=r.read().decode()
        def check_wait(expected):
            with urlopen(Request(url+'/status',headers=headers),timeout=5) as r:
                self.assertEqual(json.load(r),dict(state=expected,stage=""))
            for path in ('/generate','/cancel'):
                with self.assertRaises(HTTPError) as error:
                    urlopen(Request(url+path,method="POST",headers=headers),timeout=5)
                self.assertEqual(error.exception.code,409)
            self.assertEqual(list(attempt.parent.glob('attempt-*')),[attempt])
        check_wait("recovery_unavailable")
        bad_lock.rmdir()
        with claim_folder(attempt):
            check_wait("recovery_delayed")
        with urlopen(Request(url+'/status',headers=headers),timeout=5) as r:
            self.assertEqual(json.load(r)['state'],'failed')

    def test_recovery_waits_for_release_before_serving(self):
        attempt=self.root/'restore'/'attempt-one'
        attempt.mkdir(parents=True)
        with claim_folder(attempt):
            url=self.restart('restore')
            headers={'Cookie':self.cookies[url]}
            outputs={}
            for name in ('Salon360.html','salon.mp4','salon-preview.mp4'):
                (attempt/name).write_bytes(b'finished')
                outputs[name]=digest(b'finished')
            (attempt/'job.json').write_text(json.dumps(dict(state='done',inputs=self.pair,outputs=outputs)))
            with urlopen(Request(url+'/status',headers=headers),timeout=5) as r:
                self.assertEqual(json.load(r)['state'],'recovering')
            with self.assertRaises(HTTPError) as error:
                urlopen(Request(url+'/salon.mp4',headers=headers),timeout=5)
            self.assertEqual(error.exception.code,404)
        with urlopen(Request(url+'/status',headers=headers),timeout=5) as r:
            self.assertEqual(json.load(r)['state'],'done')
        with urlopen(Request(url+'/salon.mp4',headers=headers),timeout=5) as r:
            self.assertEqual(r.read(),b'finished')

    def test_restart_with_delayed_worker(self):
        attempt = self.root/'pending'/'attempt-one'
        attempt.mkdir(parents=True)
        (attempt/'.launch-p12').touch()
        self.restart('pending')
        late = subprocess.run([sys.executable,'-B',self.root/'worker.py',self.root,
                               '--reserved','--blender','must-not-start'],
                              cwd=attempt, timeout=5, capture_output=True)
        self.assertIn(b'Expired launch',late.stderr)
        self.assertFalse((attempt/'job.json').exists())

    def test_worker_refuses_changed_pair_before_launch(self):
        out = self.root / 'attempt'
        out.mkdir()
        (self.root/'salon-nogal.glb').write_bytes(b'other')
        result = subprocess.run([sys.executable, '-B', self.root/'worker.py', self.root,
                                 '--blender', 'must-not-start'], cwd=out, capture_output=True, timeout=5)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b'not approved', result.stderr)
        self.assertFalse((out/'job.json').exists())

    def test_recovery_rejects_legacy_report_with_allocation_error(self):
        old = self.launch("old")
        self.children[old].terminate()
        self.children[old].wait(5)
        (self.root/"old"/".worker.log").write_bytes(b"Calloc returns null: len=301989888")
        result = subprocess.run([sys.executable, "-B", "servicio.py", ".", "old", "--port", "0"],
                                cwd=self.root, timeout=5, capture_output=True)
        self.assertIn(b"Choose an empty directory or a verified job", result.stderr)

    def test_failed_allocation_despite_saved_image(self):
        from io import BytesIO
        from pilot_files import check_blender_log
        check_blender_log(BytesIO(b"Saved render"))
        with self.assertRaises(RuntimeError):
            check_blender_log(BytesIO(b"Calloc returns null: len=301989888\nSaved render"))

    @unittest.skipUnless(shutil.which("ffmpeg"), "Requires FFmpeg")
    def test_decodable_black_section_rejected(self):
        from pilot_files import verify_video
        video = self.root / "sample.mp4"
        for black in (False, True):
            subprocess.run(["ffmpeg","-v","error","-y","-f","lavfi","-i","color=white:s=128x72:d=1",
                            "-vf","drawbox=color=black:t=fill:enable=gte(t\\,0.5)" if black else "null",
                            "-c:v","mpeg4",video],check=True,timeout=10)
            if black:
                with self.assertRaisesRegex(ValueError, "black segment"):
                    verify_video(video, timeout=10)
            else:
                verify_video(video, timeout=10)

    def test_disk_threshold(self):
        from unittest.mock import patch
        from pilot_files import MIN_FREE_MIB, check_capacity
        with patch("pilot_files.shutil.disk_usage") as usage:
            usage.return_value.free = MIN_FREE_MIB * 1024**2
            check_capacity(self.root)
            usage.assert_called_once_with(self.root)
            usage.return_value.free -= 1
            with self.assertRaises(OSError):
                check_capacity(self.root)

    def test_disk_refusal_and_retry(self):
        # Only change the synthetic server's local copy. Never fill a real disk.
        with (self.root/'pilot_files.py').open("a") as out:
            out.write("""
def check_capacity(folder):
    flag = folder.parent / 'refuse'
    if flag.exists():
        raise OSError(int(flag.read_text()), 'private path')
""")
        (self.root/'servicio.html').write_text("__TICKET__")
        (self.root/'worker.py').write_text("raise SystemExit(1)")
        import errno
        flag = self.root/'refuse'
        url = self.restart('space')
        headers = {'Cookie':self.cookies[url], 'Origin':url}
        with urlopen(Request(url+'/',headers=headers),timeout=5) as r:
            headers['X-Rubik'] = r.read().decode()
        def submit():
            with urlopen(Request(url+'/generate',method='POST',headers=headers),timeout=5):
                pass
        for reason, code in [(errno.ENOSPC,507),(errno.EACCES,503)]:
            flag.write_text(str(reason))
            with self.assertRaises(HTTPError) as error:
                submit()
            self.assertEqual(error.exception.code,code)
            self.assertEqual(json.load(error.exception), {"minimumMiB":512} if code==507 else {})
            self.assertFalse(list((self.root/'space').glob('attempt-*')))
            with urlopen(Request(url+'/status',headers=headers), timeout=5) as response:
                self.assertEqual(json.load(response)['state'],'idle')
        flag.unlink()
        submit()
        self.assertEqual(len(list((self.root/'space').glob('attempt-*'))),1)
        for _ in range(100):
            with urlopen(Request(url+'/status',headers=headers),timeout=5) as response:
                if json.load(response)['state']=='failed':
                    return
            time.sleep(.02)
        self.fail('synthetic worker did not exit')

    def test_bounded_file(self):
        f = self.root/'large.glb'
        with f.open('wb') as stream:
            stream.truncate(GLB_LIMIT+1)
        with self.assertRaises(ValueError):
            checked_bytes(f, GLB_LIMIT)
        with self.assertRaises(ValueError):
            checked_bytes(self.root, GLB_LIMIT)

    def test_snapshot_is_independent(self):
        from unittest.mock import patch
        out = self.root/'private'
        with patch('pilot_files.HERE', self.root):
            self.assertEqual(reviewed(self.root, out), self.pair)
        (self.root/'salon-roble.glb').write_bytes(b'other')
        self.assertEqual((out/'salon-roble.glb').read_bytes(), b'roble')


if __name__ == '__main__':
    unittest.main()
