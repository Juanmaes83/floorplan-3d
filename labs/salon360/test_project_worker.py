"""Fast local guards. No external files or running worker required."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from project_worker import HERE, OUTPUTS, apply_camera, digest, generate
from pilot_files import FolderBusy, claim_folder


class OperatorTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.src = self.root/'source.json'
        self.src.write_bytes(b'{}')
        self.dest = self.root/'delivery'
        self.dest.mkdir()
        for name in OUTPUTS:
            (self.dest/name).write_bytes(name.encode())
        self.report = dict(room='rom_test',revision=digest(b'{}'),state='verified',
                           outputs={n:digest(n.encode()) for n in OUTPUTS})
        self.save()

    def save(self):
        (self.dest/'job.json').write_text(json.dumps(self.report))

    def submit(self):
        return generate(self.src,'rom_test',self.dest,Path('unused'))

    def test_completed_request_reuses_bytes(self):
        with patch('project_worker.subprocess.run') as proc:
            self.submit()
            proc.assert_not_called()

    def test_changed_original_never_silently_overwrites(self):
        (self.dest/'salon.mp4').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.submit()
        self.assertEqual((self.dest/'salon.mp4').read_bytes(),b'changed')

    def test_revision_and_room_are_bound(self):
        self.report['room']='rom_other'
        self.save()
        with self.assertRaises(ValueError):
            self.submit()
        self.report['room']='rom_test'
        self.save()
        self.src.write_bytes(b'{"changed":true}')
        with self.assertRaises(ValueError):
            self.submit()

    def test_rejects_running_job(self):
        self.report['state']='rendering'
        self.save()
        with self.assertRaises(ValueError):
            self.submit()

    def test_parallel_use_is_denied(self):
        folder=self.root/'.rubik-p12-operator'
        folder.mkdir()
        with claim_folder(folder), self.assertRaises(FolderBusy):
            self.submit()

    def test_bad_input_and_repository_destination(self):
        for file,room,dest in [(self.src,'bad',self.dest),(self.src,'rom_test',HERE),
                               (self.root/'bad.glb','rom_test',self.dest)]:
            with self.assertRaises(ValueError):
                generate(file,room,dest,Path('unused'))

    def test_projection_guard(self):
        template=(HERE.parents[1]/'salon360/index.html').read_text(encoding='utf-8')
        pose={'focus':{'yaw':1.2,'pitch':-.92}}
        self.assertIn('let yaw=1.2,pitch=-0.92',apply_camera(template,pose))
        with self.assertRaises(ValueError):
            apply_camera('',pose)
        for val in [float('nan'),-3,7]:
            pose['focus']['yaw']=val
            with self.assertRaises(ValueError):
                apply_camera(template,pose)


if __name__=='__main__':
    unittest.main()
