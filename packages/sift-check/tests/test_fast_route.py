"""Isolated contract tests with an opt-in smoke test for the local fastText CLI."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import fast_route


class RouteTests(unittest.TestCase):
    def setUp(self):
        scratch = TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.path = Path(scratch.name) / "model.zip"

    def write_bundle(self, mode=b"siftkit-fasttext-1\nword\n"):
        with ZipFile(self.path, "w") as archive:
            archive.writestr("model.ftz", b"stand-in")
            archive.writestr("tokenizer.txt", mode)

    def test_labels_can_arrive_in_either_order(self):
        self.write_bundle()
        rows = b"@class:other 0.9 @class:target 0.1\n@class:target 0.75 @class:other 0.25\n"
        with patch("fast_route._run", return_value=rows) as run:
            self.assertEqual(fast_route.scores(["Hello\n@CLASS:target!", "", "one"], self.path),
                             [0.1, 0.0, 0.75])
            self.assertEqual(run.call_args.kwargs["data"], b"hello class target\none\n")
            self.assertEqual(run.call_args.args[1], "predict-prob")

    def test_invalid_predictions_fail_without_echoing_output(self):
        self.write_bundle()
        invalid = (
            b"@class:target PRIVATE @class:other 0.1\n",
            b"@class:target nan @class:other 0.1\n",
            b"@class:target 0.8 @class:target 0.1\n",
            b"@class:target 0.8 PRIVATE 0.1\n",
            b"",
        )
        for output in invalid:
            with self.subTest(output=output), patch("fast_route._run", return_value=output):
                with self.assertRaises(ValueError) as raised:
                    fast_route.scores(["hello"], self.path)
                self.assertNotIn("PRIVATE", str(raised.exception))

    def test_timeout_is_bounded(self):
        import subprocess
        self.write_bundle()
        with patch("fast_route.subprocess.run", side_effect=subprocess.TimeoutExpired("stub", 1)) as call:
            with self.assertRaises(ValueError):
                fast_route.scores(["test"], self.path)
            self.assertEqual(call.call_args.kwargs["timeout"], 15)

    def test_unknown_mode_fails_before_running_binary(self):
        self.write_bundle(b"unknown")
        with patch("fast_route._run") as run:
            with self.assertRaisesRegex(ValueError, "Unsupported"):
                fast_route.scores(["hello"], self.path)
            run.assert_not_called()

    def test_existing_output_is_preserved(self):
        self.path.write_bytes(b"keep this")
        with patch("fast_route._run") as run:
            with self.assertRaisesRegex(ValueError, "new fastText model path"):
                fast_route.train(["buy", "paint"], ["target", "other"], self.path, "word")
            run.assert_not_called()
        self.assertEqual(self.path.read_bytes(), b"keep this")

    def test_missing_executable_does_not_echo_path(self):
        self.write_bundle()
        missing = str(self.path.parent / "PRIVATE-executable")
        with self.assertRaises(ValueError) as raised:
            fast_route.scores(["hello"], self.path, missing)
        self.assertNotIn("PRIVATE", str(raised.exception))

    @unittest.skipUnless(os.getenv("SIFTKIT_FASTTEXT_TEST_BIN"), "local fastText executable not set")
    def test_official_quantized_model_for_english_and_chinese(self):
        binary = os.environ["SIFTKIT_FASTTEXT_TEST_BIN"]
        cases = {
            "word": ["buy green apples", "ripe apples are cheap", "paint the blue sky", "paint the yellow stars"],
            "char": ["买苹果多少钱", "三个苹果便宜", "画蓝天白云", "星星绘画"],
        }
        for mode, texts in cases.items():
            with self.subTest(mode=mode):
                model = self.path.with_name(mode)
                labels = ["target", "target", "other", "other"] * 10
                fast_route.train(texts * 10, labels, model, mode, binary)
                with ZipFile(model) as archive:
                    self.assertEqual(set(archive.namelist()), {"model.ftz", "tokenizer.txt"})
                target, empty, other, punctuation = fast_route.scores(
                    [texts[0], "", texts[-1], "!? "], model, binary
                )
                self.assertGreater(target, 0.5)
                self.assertLess(other, 0.5)
                self.assertEqual([empty, punctuation], [0.0, 0.0])


if __name__ == "__main__":
    unittest.main()
