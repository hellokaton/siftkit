"""Tests for the fixed-grid selection and held-out confidence bounds."""

import unittest

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from risk import assess, choose


class RiskTests(unittest.TestCase):
    def test_empty_and_one_class_referrals(self):
        empty = assess([], [], 0.5)
        self.assertEqual(empty["n"], 0)
        self.assertEqual(empty["issued"], 0)
        self.assertIsNone(empty["coverage"])
        self.assertIsNone(empty["referral_rate"])
        self.assertFalse(empty["pass_risk"])
        self.assertIsNone(choose([], []))

        for label in ("target", "other"):
            metrics = assess([label], [0.0], 0.5)
            self.assertEqual(metrics["coverage"], 0.0)
            self.assertEqual(metrics["referral_rate"], 1.0)
            self.assertIsNone(metrics["precision"])
            self.assertIsNone(metrics["precision_low"])
            self.assertFalse(metrics["pass_risk"])
            self.assertIsNone(choose([label] * 400, [1.0] * 400))

    def test_confusion_accounting(self):
        result = assess(["target", "target", "other", "other", "other"],
                        [0.8, 0.1, 0.9, 0.1, 0.2], 0.8)
        self.assertEqual(
            {key: result[key] for key in ("n", "target", "other", "tp", "fp", "fn", "tn", "issued")},
            {"n": 5, "target": 2, "other": 3, "tp": 1, "fp": 1, "fn": 1, "tn": 2, "issued": 2},
        )
        self.assertEqual(result["precision"], 0.5)
        self.assertEqual(result["recall"], 0.5)
        self.assertEqual(result["fpr"], 1 / 3)
        self.assertEqual(result["coverage"], 0.4)
        self.assertEqual(result["referral_rate"], 0.6)

    def test_risk_boundary(self):
        def assess_counts(tp, target, other, fp=0):
            return assess(["target"] * target + ["other"] * other,
                          [1.0] * tp + [0.0] * (target - tp) + [1.0] * fp + [0.0] * (other - fp),
                          0.5)

        passed = assess_counts(73, 730, 381)
        self.assertTrue(passed["pass_risk"])
        self.assertAlmostEqual(passed["precision_low"], 0.950007, places=5)
        self.assertAlmostEqual(passed["fpr_high"], 0.009982, places=5)
        for tp, target, other, fp in [(72, 720, 381, 0), (73, 730, 380, 0), (73, 731, 381, 0),
                                      (73, 730, 381, 1), (19, 19, 381, 0), (73, 730, 99, 0)]:
            with self.subTest(tp=tp, target=target, other=other, fp=fp):
                self.assertFalse(assess_counts(tp, target, other, fp)["pass_risk"])

    def test_choose_prioritizes_target_hits_then_false_positives_then_lower_threshold(self):
        labels = ["target"] * 30 + ["other"] * 100
        scores = [0.95] * 29 + [0.75] + [0.65] + [0.0] * 99
        self.assertEqual(choose(labels, scores), 0.7)

        scores[30] = 0.79
        self.assertEqual(choose(labels, scores), 0.5)

    def test_choose_requires_observed_limits(self):
        self.assertIsNone(choose(["target"] * 9 + ["other"], [0.99] * 9 + [0.0]))
        self.assertIsNone(choose(["target"] * 10 + ["other"], [0.99] * 11))
        self.assertIsNone(choose(["target"] * 30 + ["other"] * 99,
                                 [1.0] * 31 + [0.0] * 98))
        self.assertIsNone(choose(["target"] * 10 + ["other"] * 200,
                                 [1.0] * 12 + [0.0] * 198))
        self.assertEqual(choose(["target"] * 10 + ["other"], [0.5] * 10 + [0.0]), 0.5)

    def test_invalid_input(self):
        for labels, scores in [(["target"], []), (["unknown"], [0.5]),
                               (["target"], [float("nan")]), (["target"], [float("inf")]),
                               (["target"], [-0.01]), (["target"], [1.01]), (["target"], ["0.9"])]:
            with self.subTest(labels=labels, scores=scores):
                with self.assertRaises(ValueError):
                    assess(labels, scores, 0.5)
                with self.assertRaises(ValueError):
                    choose(labels, scores)
        for threshold in (-0.01, 1.01, float("inf"), float("nan"), "0.5"):
            with self.assertRaises(ValueError):
                assess([], [], threshold)


if __name__ == "__main__":
    unittest.main()
