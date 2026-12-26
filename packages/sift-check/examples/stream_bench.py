"""Replay a frozen local audit in a temporary copy. Emit only aggregate timing."""
from hashlib import sha256
from pathlib import Path
import csv
import json
import shutil
from statistics import median
import sys
from tempfile import TemporaryDirectory
from time import perf_counter

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from route import enable, disable
from trial import fingerprint, live, stream


def measure(run, batch):
    with batch.open(encoding="utf-8") as f:
        rows = sorted(csv.DictReader(f), key=lambda r: sha256(r["id"].encode()).digest())
    features = [dict(text=r["text"], lang=r["lang"]) for r in rows]
    with TemporaryDirectory() as tmp:
        pack = Path(tmp) / "copy"
        shutil.copytree(run, pack)
        enable(pack, fingerprint(pack / "report.json"))
        expected, _ = live(pack, features)
        worker = stream(pack, iter(features + features[:1]))
        timings, predictions, warnings = [], [], []
        for _ in rows:
            start = perf_counter()
            action, reason = next(worker)
            timings.append(1000 * (perf_counter() - start))
            predictions.append(action)
            if reason:
                warnings.append(reason)
        disable(pack)
        assert next(worker) == ("review", "disabled")
        worker.close()
        warm = sorted(timings[1:])
        tp = sum(a == "target" and r["label"] == "target" for r, a in zip(rows, predictions))
        issued = predictions.count("target")
        return dict(n=len(rows), issued=issued, tp=tp, fp=issued-tp,
                    batch_matches=sum(a==b for a,b in zip(predictions,expected)), alerts=len(warnings),
                    first_ms=timings[0], median_ms=median(warm), p95_ms=warm[int(.95*len(warm))],
                    under_1ms=sum(t<1 for t in warm), rollback=True)


if __name__ == "__main__":
    print(json.dumps(measure(*map(Path, sys.argv[1:])), indent=2))
