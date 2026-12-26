"""Known zh/en queue only. Select a single locale per source ID before scoring."""
from hashlib import sha256
from pathlib import Path
import csv
import json
import sys

source, out = map(Path, sys.argv[1:])
out.mkdir(mode=0o700)
# Freeze one declared script range. Ground truth comes only from the source locale.
(out / "rules.json").write_text(json.dumps({"und": {"range": [0x4E00, 0x9FFF], "min": 2}}))
for part in ("train", "validation", "test"):
    with (source / (part + ".csv")).open(encoding="utf-8") as src, (
        out / (part + ".csv")
    ).open("x", encoding="utf-8", newline="") as dst:
        reader = csv.DictReader(src)
        writer = csv.DictWriter(dst, fieldnames=reader.fieldnames)
        writer.writeheader()
        for row in reader:
            selected = ("zh", "en")[sha256(row["source"].encode()).digest()[0] % 2]
            if row["lang"] == selected:
                row.update(lang="und", label="target" if selected == "zh" else "other")
                writer.writerow(row)
