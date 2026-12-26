import json
import os
from pathlib import Path
import tempfile
import unittest

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import cold_route


class Smoke(unittest.TestCase):
    @unittest.skipUnless(os.getenv("SIFTKIT_PUBLIC_BASE"), "optional local base not set")
    def test_offline_model(self):
        base = Path(os.environ["SIFTKIT_PUBLIC_BASE"])
        target = [
            "The violinist tuned a string", "A pianist rehearsed the new sonata",
            "She practiced scales on the cello", "The horn section played in unison",
            "The flute player joined the orchestra", "The clarinet solo ended the concert",
        ]
        other = [
            "The recipe uses three garlic cloves", "The oven must reach 200 degrees",
            "The chef added oil to the pan", "Coat the tomatoes in olive oil",
            "She peeled vegetables for the stew", "He roasted the chicken with lemon",
        ]
        with tempfile.TemporaryDirectory() as folder:
            head = Path(folder) / "head.json"
            cold_route.train(target + other, ["target"] * len(target) + ["other"] * len(other),
                             head, base)
            metadata = json.loads(head.read_text())
            self.assertEqual((metadata["fit_count"], metadata["calibration_count"]), (8, 4))
            self.assertEqual(metadata["base_sha256"], cold_route.MODEL_SHA)
            scores = cold_route.scores(
                ["An orchestra performed a symphony", "He sliced the carrots"], head, base)
            print(f"held-out probabilities={scores}, scale={metadata['scale']}, head={head.stat().st_size} bytes")
            self.assertTrue(all(0 <= score <= 1 for score in scores))
            self.assertGreater(scores[0], scores[1])
            self.assertEqual(cold_route.scores([], head, base), [])
            with self.assertRaisesRegex(ValueError, "exact SiftKit"):
                cold_route.scores(["New example"], head, Path(__file__))

    def test_too_few_or_duplicate_examples(self):
        with self.assertRaisesRegex(ValueError, "at least two examples"):
            cold_route.train(["a", "b"], ["target", "other"], Path("unused"), Path("missing"))
        with self.assertRaisesRegex(ValueError, "Deduplicate"):
            cold_route.train(["a", "A"], ["target", "other"], Path("unused"), Path("missing"))


if __name__ == "__main__":
    unittest.main()
