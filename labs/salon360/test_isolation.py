"""Two disposable loopback jobs. Never start Blender or write production data."""
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen
from pilot_files import GLB_LIMIT, checked_bytes, reviewed


def digest(b):
    return hashlib.sha256(b).hexdigest()


class Isolation(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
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
        child = subprocess.Popen([sys.executable, '-B', 'servicio.py', '.', name, '--port', '0'],
                                 cwd=self.root, stdout=subprocess.PIPE)
        self.addCleanup(child.stdout.close)
        self.addCleanup(child.wait, 5)
        self.addCleanup(child.terminate)
        url = child.stdout.readline().decode().strip()
        self.assertTrue(url.startswith('http://127.0.0.1:'))
        return url

    def test_distinct_outputs_and_post_verification_change(self):
        a,b = self.launch('alpha'), self.launch('bravo')
        self.assertNotEqual(a,b)
        def get(url):
            with urlopen(url+'/salon.mp4',timeout=5) as response:
                return response.read()
        self.assertEqual(get(a), b'alpha')
        self.assertEqual(get(b), b'bravo')
        (self.root/'alpha'/'salon.mp4').write_bytes(b'other')
        with self.assertRaises(HTTPError) as error:
            get(a)
        self.assertEqual(error.exception.code, 409)
        self.assertEqual(get(b), b'bravo')

    def test_worker_refuses_changed_pair_before_launch(self):
        out = self.root / 'attempt'
        out.mkdir()
        (self.root/'salon-nogal.glb').write_bytes(b'other')
        result = subprocess.run([sys.executable, '-B', self.root/'worker.py', self.root,
                                 '--blender', 'must-not-start'], cwd=out, capture_output=True, timeout=5)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b'not approved', result.stderr)
        self.assertFalse((out/'job.json').exists())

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
