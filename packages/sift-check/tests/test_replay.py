from fractions import Fraction
from itertools import product
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

CLI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(CLI))
from preflight import profile, check


class ReplayTests(unittest.TestCase):
    def test_ceiling_matches_every_lookup_table(self):
        for outputs in product("01", repeat=5):
            rows = [dict(key=str(i % 2), y=y) for i, y in enumerate(outputs)]
            result = profile(rows, ["key"], "y", Fraction(4, 5))
            maximum = max(sum(table[i % 2] == y for i, y in enumerate(outputs))
                          for table in product("01", repeat=2))
            self.assertEqual(result["max_correct"], maximum)
            for pair in result["examples"]:
                i, j = pair["rows"]
                self.assertEqual(i % 2, j % 2)
                self.assertNotEqual(outputs[i-1], outputs[j-1])

    def test_unlabeled_pair_is_a_question(self):
        rows = [dict(key="k", held=a) for a in ["", "b", "c", "d"]]
        result = check(rows, ["key"], None, ["held"], Fraction(1))
        self.assertEqual(result["candidates"]["held"], {"groups_to_review": 1, "pairs": [[2, 3]]})
        self.assertNotIn("min_errors", result)

    def test_no_gain_from_unique_ids(self):
        old = [dict(k="k", code=str(i), y=str(i % 2)) for i in range(6)]
        new = [dict(k="k", code=str(i), y=str(i % 2)) for i in range(6, 12)]
        result = check(new, ["k"], "y", ["code"], Fraction(1), history=old)
        item = result["candidates"]["code"]
        self.assertEqual(item["max_correct"], 6)
        self.assertEqual(item["singleton_rows"], 6)
        self.assertEqual(item["replay"]["net"], 0)

    def test_report_gains_losses_and_stronger_reference(self):
        def row(area, value):
            return dict(amount="100", extra="", area=area, y=str(value), ref=str(value))
        old = [row("a", 100)] * 3 + [row("b", 125)] * 2
        new = [row("b", v) for v in [125, 100, 125]] + [row("c", 100)]
        result = check(new, ["amount", "extra"], "y", ["area"], Fraction(1),
                       history=old, amounts=["amount", "extra"], support=2, reference="ref")
        stats = result["candidates"]["area"]["replay"]
        self.assertEqual([stats[k] for k in ("gains","losses","net","vs_reference")], [2,1,1,-1])

    def test_wrong_currency_shape_refused(self):
        rows = [dict(k="1.2", y="3", code="a")]
        with self.assertRaises(ValueError):
            check(rows, ["k"], "y", ["code"], Fraction(1), history=rows, amounts=["k"])

    def test_gate_and_history(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "demo.csv"
            path.write_text("x,y,c\nx,yes,one\nx,no,two\n", encoding="utf-8")
            cmd = [sys.executable, str(CLI), str(path), "--fields", "x", "--target", "y", "--json"]
            result = subprocess.run(cmd + ["--fail-if-impossible"], capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertEqual(json.loads(result.stdout)["min_errors"], 1)
            result = subprocess.run(cmd + ["--history", str(path), "--try", "c"], capture_output=True)
            self.assertEqual(result.returncode, 2)

    def test_whitespace_is_missing_during_replay(self):
        old = [dict(k="z", c="a", y="0")]*3 + [dict(k="z", c=" ", y="1")]*2
        data = old[-2:]
        candidate = check(data, ["k"], "y", ["c"], Fraction(1), history=old)["candidates"]["c"]
        self.assertEqual(candidate["missing"]["c"], 2)
        self.assertEqual(candidate["replay"]["net"], 0)

    def test_later_amount_outcome_and_reference_are_canonical(self):
        row = dict(a="300", c="z", y="300", ref="300")
        for field in ("y", "ref"):
            with self.subTest(field=field), self.assertRaises(ValueError):
                check([{**row, field: "0300"}], ["a"], "y", ["c"], Fraction(1),
                      history=[row], amounts=["a"], reference="ref")

    def test_disjoint_periods_can_have_identical_selected_values(self):
        with tempfile.TemporaryDirectory() as directory:
            paths = [Path(directory) / name for name in ("train.csv", "test.csv")]
            for i, path in enumerate(paths):
                path.write_text(f"day,x,c,y\n{i},k,b,ok\n", encoding="utf-8")
            result = subprocess.run([sys.executable, str(CLI), str(paths[1]), "--fields", "x",
                                     "--target", "y", "--try", "c", "--history", str(paths[0]),
                                     "--json"], capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(json.loads(result.stdout)["candidates"]["c"]["replay"]["net"], 0)
