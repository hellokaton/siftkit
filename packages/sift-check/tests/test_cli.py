import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

CLI = Path(__file__).resolve().parents[1]


class CliTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "sample.csv"

    def invoke(self, *args):
        return subprocess.run(
            [sys.executable, str(CLI), *map(str, args)],
            capture_output=True,
            encoding="utf-8",
            timeout=10,
        )

    def write_rows(self, rows):
        with self.path.open("w", encoding="utf-8", newline="") as output:
            csv.writer(output).writerows(rows)

    def check_json(self, *args, private=()):
        result = self.invoke(self.path, "--fields", "a,b", *args, "--json")
        self.assertEqual(result.returncode, 0, result.stderr)
        for value in private:
            self.assertNotIn(value, result.stdout + result.stderr)
        return json.loads(result.stdout)

    def test_demo_and_version(self):
        demo = self.invoke()
        self.assertEqual(demo.returncode, 0, demo.stderr)
        self.assertTrue(demo.stdout.strip())
        version = self.invoke("--version")
        self.assertEqual(version.returncode, 0, version.stderr)
        self.assertEqual(version.stdout.strip(), "sift-check 0.3.0")

    def test_utf8_quoted_collision_and_candidate(self):
        key = "天气 private-key"
        quoted = '， private-quoted, "text"'
        self.write_rows([
            ("a", "b", "y", "c"),
            ("first", quoted, "private-label-A", "private-first"),
            (key, quoted, "private-label-A", "private-split-A"),
            ("third", quoted, "private-label-B", "private-third"),
            (key, quoted, "private-label-B", "private-split-B"),
        ])
        data = self.check_json("--target", "y", "--try", "c", private=(
            "private-key", "private-quoted", "private-label", "private-split",
        ))
        self.assertEqual(data["status"], "impossible_on_this_file")
        self.assertEqual(data["rows"], 4)
        self.assertEqual(data["max_correct"], 3)
        self.assertEqual(data["min_errors"], 1)
        self.assertEqual(data["shortfall"], 1)
        self.assertIn([2, 4], [sorted(item["rows"]) for item in data["examples"]])
        self.assertEqual(data["candidates"]["c"]["max_correct"], 4)
        self.assertEqual(data["candidates"]["c"]["min_errors"], 0)

    def test_exact_goal_boundary(self):
        rows = [(str(i), "same", "yes") for i in range(19)]
        self.write_rows([("a", "b", "y"), *rows, ("0", "same", "no")])
        for goal, status, shortfall in (
            ("0.95", "not_ruled_out", 0),
            ("0.95000000000000001", "impossible_on_this_file", 1),
        ):
            with self.subTest(goal=goal):
                data = self.check_json("--target", "y", "--goal", goal)
                self.assertEqual(data["rows"], 20)
                self.assertEqual(data["max_correct"], 19)
                self.assertEqual(data["status"], status)
                self.assertEqual(data["shortfall"], shortfall)

    def test_unlabeled_has_no_accuracy_ceiling(self):
        row = ("private-duplicate", "same")
        self.write_rows([("a", "b"), row, row])
        data = self.check_json(private=("private-duplicate",))
        self.assertEqual(data["status"], "unlabeled")
        self.assertEqual(data["rows"], 2)
        self.assertNotIn("max_correct", data)

    def test_invalid_input_does_not_expose_cells(self):
        private = "private-invalid-sentinel"
        good = f"a,b,y\n{private},same,yes\n"
        cases = (
            ("duplicate header", f"a,a,y\n{private},same,yes\n", "a,b", ()),
            ("ragged row", f"a,b,y\n{private},same,yes,extra\n", "a,b", ()),
            ("missing outcome", f"a,b,y\n{private},same,\n", "a,b", ()),
            ("target in fields", good, "a,y", ()),
            ("invalid goal", good, "a,b", ("--goal", "not-a-number")),
        )
        for name, contents, fields, extra in cases:
            with self.subTest(case=name):
                self.path.write_text(contents, encoding="utf-8")
                result = self.invoke(
                    self.path, "--fields", fields, "--target", "y", *extra, "--json",
                )
                self.assertNotEqual(result.returncode, 0)
                self.assertNotIn(private, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
