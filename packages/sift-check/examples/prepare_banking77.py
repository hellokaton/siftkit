"""Convert the official English BANKING77 parquet export to ATM routing CSVs."""

import argparse
import csv
import hashlib
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import pyarrow.parquet as pq

TARGETS = {
    "atm_support",
    "card_swallowed",
    "cash_withdrawal_charge",
    "cash_withdrawal_not_recognised",
    "declined_cash_withdrawal",
    "pending_cash_withdrawal",
    "wrong_amount_of_cash_received",
    "wrong_exchange_rate_for_cash_withdrawal",
}
HASHES = {
    "train": "8dc89b87a188509c42cce5a086e8f7c1ff4a225bdd9ae3f23e6cdfa5806e363a",
    "test": "1f40f777c33f0edfa6c530ff84fe2878db6490838c12d22d036f626948905341",
}


def load(raw_dir, split):
    path = raw_dir / f"{split}-00000-of-00001.parquet"
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASHES[split]:
        raise ValueError(f"Unexpected SHA-256 for {path}")
    table = pq.read_table(path, columns=["text", "label"])
    metadata = json.loads(table.schema.metadata[b"huggingface"])
    names = metadata["info"]["features"]["label"]["names"]
    if len(names) != 77 or not TARGETS.issubset(names):
        raise ValueError(f"Unexpected intent schema for {path}")
    return [
        (f"banking77:{split}:{index}", row["text"], names[row["label"]])
        for index, row in enumerate(table.to_pylist(), start=1)
    ]


def validation_sources(training_rows):
    by_intent = defaultdict(list)
    for source, _, intent in training_rows:
        by_intent[intent].append(source)

    def source_hash(source):
        return hashlib.sha256(source.encode("utf-8")).digest()

    selected = set()
    for sources in by_intent.values():
        selected.update(sorted(sources, key=source_hash)[: len(sources) // 5])
    return selected


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, default=Path("raw"))
    parser.add_argument("--out-dir", type=Path, default=Path("data"))
    args = parser.parse_args()
    training_rows = load(args.raw_dir, "train")
    validation = validation_sources(training_rows)
    splits = {"train": [], "validation": [], "test": load(args.raw_dir, "test")}
    for row in training_rows:
        split = "validation" if row[0] in validation else "train"
        splits[split].append(row)

    args.out_dir.mkdir(parents=True)
    earlier_texts = set()
    for split, rows in splits.items():
        texts = set()
        counts = Counter()
        with (args.out_dir / f"{split}.csv").open("x", encoding="utf-8", newline="") as output:
            writer = csv.writer(output)
            writer.writerow(("id", "lang", "text", "label", "source"))
            for source, text, intent in rows:
                normalized = " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", text).casefold()))
                if not normalized:
                    counts["empty"] += 1
                    continue
                if normalized in earlier_texts:
                    counts["duplicate"] += 1
                    continue
                texts.add(normalized)
                label = "target" if intent in TARGETS else "other"
                writer.writerow((f"en:{source}", "en", text, label, source))
                counts[label] += 1
        earlier_texts.update(texts)
        print(split, dict(sorted(counts.items())))


if __name__ == "__main__":
    main()
