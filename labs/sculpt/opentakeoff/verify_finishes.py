import copy
import unittest

from finish_takeoff import MODEL, takeoff


class Finishes(unittest.TestCase):
    def test_exact_quantities_and_receipts(self):
        data = takeoff(MODEL)
        self.assertEqual(data["skirtingTotal"], 53.7)
        self.assertEqual(data["jointTotal"], 3.2)
        self.assertEqual([r["net"] for r in data["rooms"]], [16.4,14.8,12.5,10])
        self.assertEqual(data["rooms"][2]["deducted"], 3.5)
        self.assertEqual(sorted(j["length"] for j in data["joints"]), [1.2,2])
        self.assertEqual([(r["baseArea"],r["required"],r["packages"],r["purchased"]) for r in data["recipes"]],
                         [(24,118.8,5,125),(36,38.52,18,39.6)])

    def test_overlapping_opening_does_not_count_twice(self):
        model = copy.deepcopy(MODEL)
        model["interruptions"] = [row for row in model["interruptions"] if row["id"] != "p3-duplicate"]
        self.assertEqual(takeoff(model)["skirtingTotal"], takeoff(MODEL)["skirtingTotal"])

    def test_same_finish_and_partition_have_no_joint(self):
        model = copy.deepcopy(MODEL)
        for room in model["rooms"]:
            room["material"] = "Madera"
        data = takeoff(model)
        self.assertEqual(data["skirtingTotal"], 53.7)
        self.assertEqual(data["jointTotal"], 0)
        self.assertEqual(data["joints"], [])

    def test_opening_must_lie_on_both_boundaries(self):
        model = copy.deepcopy(MODEL)
        model["interruptions"][0]["line"][0][0] -= 0.1
        with self.assertRaisesRegex(ValueError, "borde"):
            takeoff(model)

    def test_overlap_between_rooms_is_rejected(self):
        model = copy.deepcopy(MODEL)
        model["rooms"][0]["ring"][1][0] += 1
        with self.assertRaisesRegex(ValueError, "solapan"):
            takeoff(model)

    def test_purchase_rounding_boundary(self):
        model = copy.deepcopy(MODEL)
        model["recipes"][0].update(rate=2.5,waste=0,package=20)
        self.assertEqual(takeoff(model)["recipes"][0]["packages"],3)

    def test_bad_pack_size_rejected(self):
        model = copy.deepcopy(MODEL)
        model["recipes"][0]["package"] = 0
        with self.assertRaisesRegex(ValueError, "consumos"):
            takeoff(model)


if __name__ == "__main__":
    unittest.main()
