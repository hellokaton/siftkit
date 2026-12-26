"""Split the pinned small Chinese customer service sample, keeping its source labels."""
import csv
from hashlib import sha256
import json
from pathlib import Path
import sys

raw = Path(sys.argv[1]).read_bytes()
if sha256(raw).hexdigest() != "689c8225adab902a9b08ffb3e8c89e06b77fab0d67bca99f7756edb19b3418ad":
    raise SystemExit("Check source revision")
groups = [[] for _ in range(4)]
for i, row in enumerate(map(json.loads, raw.splitlines())):
    groups[row["label"]].append((sha256(row["text"].encode()).hexdigest(), i, row["text"]))
out = Path(sys.argv[2])
out.mkdir(mode=0o700)
for name, start, end in (("train", 0, 18), ("validation", 18, 24), ("test", 24, 30)):
    with (out / (name + ".csv")).open("x", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(("id", "lang", "text", "label", "source"))
        for label, group in enumerate(groups):
            for _, i, text in sorted(group)[start:end]:
                writer.writerow((i, "zh", text, "target" if label == 1 else "other", i))
