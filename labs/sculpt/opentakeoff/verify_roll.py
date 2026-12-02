import copy
import unittest

from roll_plan import MODEL_ROLL, plan


class Roll(unittest.TestCase):
    def test_exact_purchase_and_piece_geometry(self):
        data=plan(MODEL_ROLL)
        self.assertEqual((data["cutLengthMm"],data["purchaseLengthMm"]),(5550,5600))
        global_ids=[]
        for band in data["bandLayout"]:
            self.assertLessEqual(band["usedWidthMm"],data["widthMm"])
            self.assertEqual(band["yMm"]%data["repeatMm"],0)
            end=0
            for piece in band["pieces"]:
                self.assertGreaterEqual(piece["xMm"],end)
                self.assertEqual(piece["cutWidthMm"]-piece["widthMm"],2*data["trimMm"])
                self.assertEqual(piece["cutLengthMm"]-piece["lengthMm"],2*data["trimMm"])
                end=piece["xMm"]+piece["cutWidthMm"]
                global_ids.append(piece["id"])
        self.assertEqual(sorted(global_ids),["P1","P2","P3","P4"])

    def test_refuses_to_rotate_an_oversize_part(self):
        model=copy.deepcopy(MODEL_ROLL)
        model["pieces"][0].update(widthMm=1970,lengthMm=1000)
        with self.assertRaisesRegex(ValueError,"despiece autorizado"):
            plan(model)

    def test_material_without_pattern_has_no_alignment_loss(self):
        model=copy.deepcopy(MODEL_ROLL)
        model["repeatMm"]=0
        data=plan(model)
        self.assertEqual(data["cutLengthMm"],5500)
        self.assertEqual(data["purchaseLengthMm"],5500)


if __name__=="__main__":
    unittest.main()
