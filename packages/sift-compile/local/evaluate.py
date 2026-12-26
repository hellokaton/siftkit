"""Held-out metrics for the selected local head. No training examples are logged."""
import json
import numpy as np


def summarize(scores, correct, threshold):
    if not scores:
        raise ValueError('Provide labeled JSONL on stdin')
    scores = np.asarray(scores)
    correct = np.asarray(correct, dtype=bool)
    keep = scores >= threshold
    order = np.argsort(-scores, kind='stable')
    errors = (~correct[order]).cumsum()
    n = len(scores)
    report = dict(n=n, correct=int(correct.sum()), accuracy=float(correct.mean()),
                  threshold=threshold, suggested=int(keep.sum()),
                  wrong_suggestions=int((keep & ~correct).sum()),
                  coverage=float(keep.mean()),
                  risk=float((~correct[keep]).mean()) if keep.any() else None)
    ranked = {}
    for percent in (50, 70, 80):
        k = n * percent // 100
        ranked[percent] = dict(n=k, errors=int(errors[k-1]) if k else 0)
    report['ranked_diagnostics'] = ranked
    return report


def evaluate_stream(stream, labels, head, embed):
    scores, correct = [], []
    seen = set()
    for number, line in enumerate(stream, 1):
        if not line.strip():
            continue
        row = json.loads(line)
        if (not isinstance(row, dict) or set(row) != {'text', 'label'}
                or not isinstance(row['text'], str) or row['label'] not in labels):
            raise ValueError(f'Expected text and a known label on line {number}')
        key = row['text'].strip().casefold()
        if key in seen:
            raise ValueError(f'Duplicate evaluation example on line {number}')
        seen.add(key)
        z = (head['w'].astype(float) @ embed(row['text']) + head['b']) / float(head['temp'])
        if not np.isfinite(z).all():
            raise ValueError('Invalid classifier output')
        scores.append(float(1 / np.exp(z - z.max()).sum()))
        correct.append(labels[int(z.argmax())] == row['label'])
    print(json.dumps(summarize(scores, correct, float(head['threshold']))))
