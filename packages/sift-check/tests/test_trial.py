import csv
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from route import demo, disable, enable
from trial import PARTS, audit, live, predict, stream
from risk import assess


class TrialTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.run_dir = self.root / "pack"
        self.policy = self.root / "rules.json"
        self.policy.write_text('{"en":["refund "]}')

    def data(self, repeat=False, overlap=False, reverse=False, shared_source=False):
        for day, part in enumerate(PARTS, 1):
            with (self.root / (part+".csv")).open("w", newline="") as stream:
                out = csv.writer(stream)
                out.writerow(["id", "lang", "text", "label", "source", "time"])
                for i in range(500):
                    label, text = ("target", "refund ") if i % 5 == 0 else ("other", "order ")
                    key = f"{day}-{i}"
                    suffix = str(day) if repeat else key
                    if overlap and i == 4:
                        suffix = "same text"
                    out.writerow([key, "en", text + suffix, label, str(i) if shared_source else key,
                                  "2025-01-01" if reverse else f"2025-01-0{day}"])

    def test_demo(self):
        self.assertEqual(demo()["disabled"], ["review"] * 3)

    def test_repeated_evidence_cannot_unlock(self):
        self.data(repeat=True)
        result = audit(self.root, self.run_dir, "time", True, self.policy)
        item = result["by_language"]["en"]
        self.assertTrue(item["pass_risk"])
        self.assertFalse(item["unique_evidence"]["pass_risk"])
        self.assertFalse(result["eligible"])
        with self.assertRaises(ValueError):
            enable(self.run_dir, result["receipt"])

    def test_proxy_or_changed_data_never_enabled(self):
        self.data()
        proxy = audit(self.root, self.run_dir, "source", False, self.policy)
        self.assertTrue(proxy["by_language"]["en"]["pass_risk"])
        self.assertFalse(proxy["eligible"])
        with self.assertRaises(ValueError):
            enable(self.run_dir, proxy["receipt"])
        run = self.root / "valid"
        ok = audit(self.root, run, "source", True, self.policy)
        enable(run, ok["receipt"])
        query = [dict(lang="en", text="refund pending")]
        self.assertEqual(live(run, query)[0], ["target"])
        with (run/"frozen.json").open("a") as stream:
            stream.write(" ")
        self.assertEqual(live(run, query)[0], ["review"])
        disable(run)
        self.assertEqual(live(run, query)[1], ["disabled"])

    def test_leakage_and_order(self):
        for i, (split, args) in enumerate([("time", {"overlap": True}), ("time", {"reverse": True}),
                                            ("source", {"shared_source": True})]):
            self.data(**args)
            with self.subTest(split=split), self.assertRaises(ValueError):
                audit(self.root, self.root / str(i), split, True, self.policy)

    def test_twenty_point_boundary(self):
        metrics = {"en": dict(n=1000, issued=600, unknown=0)}
        routes = {"en": dict(kind="prefix", prefixes=["ask "], threshold=.5)}
        (self.root / "enabled").write_text("valid")
        rows = [dict(lang="en", text="ask x")]*16 + [dict(lang="en", text="other")]*4
        with patch("trial.verified", return_value=(metrics, routes)):
            self.assertEqual(live(self.root, rows)[0].count("target"), 16)
            rows[-1] = rows[0]
            self.assertEqual(live(self.root, rows), (["review"]*20, ["distribution_shift"]))

    def test_stream_burst_shift_and_stop(self):
        self.data()
        result = audit(self.root, self.run_dir, "time", True, self.policy)
        enable(self.run_dir, result["receipt"])
        yes = dict(lang="en", text="refund new")
        no = dict(lang="en", text="order new")
        requests = [yes]*20 + [no]*80 + [yes]*101
        output = list(stream(self.run_dir, requests))
        self.assertEqual(output[19], ("target", None))
        self.assertEqual(output[99], ("review", None))
        self.assertEqual(output[199:], [("review", "distribution_shift")]*2)
        listener = stream(self.run_dir, [yes, yes])
        self.assertEqual(next(listener), ("target", None))
        disable(self.run_dir)
        self.assertEqual(next(listener), ("review", "disabled"))
        listener.close()

    def test_range_without_model(self):
        rule = dict(kind="range", lo=0x4e00, hi=0x9fff, minimum=2)
        scores, _ = predict(self.root, "und", rule, ["hello", "hello 张", "你好 1"])
        self.assertEqual(scores, [0, 0, 1])

    def test_standalone_md_stats(self):
        source = (ROOT/"SKILL.md").read_text(encoding="utf-8").split("```python\n")[1].split("```")[0]
        self.data()
        script = self.root / "gate.py"
        script.write_text(source)
        csv_path = self.root / "joined.csv"
        for errors in (0, 1, 2, 100):
            with csv_path.open("w", newline="") as out:
                writer = csv.writer(out)
                writer.writerow(("id","group","lang","label","action"))
                for i in range(500):
                    writer.writerow((i,i,"en","target" if i < 100 else "other",
                                     "target" if i < 100 + errors else "review"))
            result = subprocess.run([sys.executable, str(script), str(csv_path)],
                                    capture_output=True, text=True, timeout=5)
            expected = assess(["target"]*100 + ["other"]*400,
                              [1.]*(100+errors) + [0.]*(400-errors), .5)
            self.assertEqual(result.returncode, int(not expected["pass_risk"]))
            self.assertEqual(json.loads(result.stdout)["all_rows"]["fp"], errors)
