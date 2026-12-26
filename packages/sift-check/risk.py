"""Validation threshold selection and held-out risk accounting."""

from math import sqrt
from statistics import NormalDist

POLICY = {
    "threshold_grid": [0.5, 0.7, 0.8, 0.9, 0.95, 0.975, 0.99, 0.995, 0.999, 1.0],
    "confidence": 0.95,
    "min_target": 20,
    "min_other": 100,
    "min_recall": 0.10,
    "min_precision": 0.95,
    "max_fpr": 0.01,
    "min_issued": 10,
}


def _valid_score(value: float) -> bool:
    return isinstance(value, (int, float)) and 0.0 <= value <= 1.0


def _validate(labels: list[str], scores: list[float]) -> None:
    if len(labels) != len(scores) or any(label not in ("target", "other") for label in labels):
        raise ValueError("Each score must have one target or other label.")
    if not all(map(_valid_score, scores)):
        raise ValueError("Each score must be finite and between zero and one.")


def _wilson(successes: int, total: int) -> tuple[float | None, float | None]:
    if total == 0:
        return None, None
    z = NormalDist().inv_cdf((1.0 + POLICY["confidence"]) / 2.0)
    observed = successes / total
    variance = observed * (1 - observed) / total
    adjustment = z * z / total
    center = observed + adjustment / 2
    margin = z * sqrt(variance + adjustment / (4 * total))
    return (
        max(0.0, (center - margin) / (1 + adjustment)),
        min(1.0, (center + margin) / (1 + adjustment)),
    )


def _counts(labels: list[str], scores: list[float], threshold: float) -> tuple[int, int]:
    tp = fp = 0
    for label, score in zip(labels, scores):
        if score >= threshold:
            tp += label == "target"
            fp += label == "other"
    return tp, fp


def assess(
    labels: list[str], scores: list[float], threshold: float
) -> dict[str, int | float | None]:
    """Apply a fixed threshold and assess its results with two-sided Wilson intervals."""
    _validate(labels, scores)
    if not _valid_score(threshold):
        raise ValueError("The threshold must be finite and between zero and one.")

    n = len(labels)
    target = labels.count("target")
    other = n - target
    tp, fp = _counts(labels, scores, threshold)
    issued = tp + fp
    precision = tp / issued if issued else None
    recall = tp / target if target else None
    fpr = fp / other if other else None
    precision_low, _ = _wilson(tp, issued)
    _, fpr_high = _wilson(fp, other)

    return {
        "n": n,
        "target": target,
        "other": other,
        "tp": tp,
        "fp": fp,
        "fn": target - tp,
        "tn": other - fp,
        "issued": issued,
        "precision": precision,
        "recall": recall,
        "fpr": fpr,
        "referral_rate": (n - issued) / n if n else None,
        "coverage": issued / n if n else None,
        "precision_low": precision_low,
        "fpr_high": fpr_high,
        "pass_risk": (
            target >= POLICY["min_target"]
            and other >= POLICY["min_other"]
            and recall is not None
            and recall >= POLICY["min_recall"]
            and precision_low is not None
            and precision_low >= POLICY["min_precision"]
            and fpr_high is not None
            and fpr_high <= POLICY["max_fpr"]
        ),
    }


def choose(labels: list[str], scores: list[float]) -> float | None:
    """Choose a threshold from labeled validation data using observed rates."""
    _validate(labels, scores)
    other = labels.count("other")
    if not 0 < other < len(labels):
        return None

    accepted = []
    for threshold in POLICY["threshold_grid"]:
        tp, fp = _counts(labels, scores, threshold)
        issued = tp + fp
        if (
            issued >= POLICY["min_issued"]
            and tp / issued >= POLICY["min_precision"]
            and fp / other <= POLICY["max_fpr"]
        ):
            accepted.append((tp, -fp, -threshold))
    return -max(accepted)[2] if accepted else None
