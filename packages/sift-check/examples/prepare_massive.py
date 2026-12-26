"""Convert pinned Amazon MASSIVE 1.1 Parquet files to bilingual routing CSVs."""

import argparse
import csv
import hashlib
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

import pyarrow.parquet as pq

LOCALES = {"zh": "zh-CN", "en": "en-US"}
PARTITIONS = {"train": "train", "validation": "dev", "test": "test"}
TARGETS = {
    "alarm_query",
    "alarm_set",
    "calendar_query",
    "calendar_set",
    "music_query",
    "play_music",
}
HASHES = {
    ("zh", "train"): "ff3f4ff65f2e7419ec8ee01f9e5e8f50b500fd1fdc4affcb29dc57e04aa7a6bf",
    ("zh", "validation"): "582f45a93e7a5b8f8094746b585f12e5f98ba13be3ee1a42ee4d866f190d7506",
    ("zh", "test"): "7eca92a47e6bffeec3fc7de751948b82904680353a42eef7e8c6fdbe89adb2db",
    ("en", "train"): "9c8b3ce8a96ec3b0d4aee104d8778d9f6bacdbd18f2cea232f6d8333d24401b1",
    ("en", "validation"): "cf22bf142963c86ee164c5bb1fe22c67c1261df5c52dfd7217ea87b977c7bb43",
    ("en", "test"): "c418da9a5f3a7425b5cf44941bcea032a31040dbda2da85e0dd9323785c7731e",
}


def normalize(lang, text):
    words = re.findall(r"\w+", unicodedata.normalize("NFKC", text).casefold())
    return ("" if lang == "zh" else " ").join(words)


def load_rows(raw_dir, lang, split):
    path = raw_dir / lang / f"massive-{split}.parquet"
    if hashlib.sha256(path.read_bytes()).hexdigest() != HASHES[lang, split]:
        raise ValueError(f"Unexpected SHA-256 for {path}")
    table = pq.read_table(path, columns=["id", "locale", "partition", "intent", "utt"])
    metadata = json.loads(table.schema.metadata[b"huggingface"])
    names = metadata["info"]["features"]["intent"]["names"]
    for row in table.to_pylist():
        if (row["locale"], row["partition"]) != (LOCALES[lang], PARTITIONS[split]):
            raise ValueError(f"Unexpected locale or partition for ID {row['id']} in {path}")
        intent = names[row["intent"]]
        yield str(row["id"]), row["utt"], "target" if intent in TARGETS else "other"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, default=Path("raw"))
    parser.add_argument("--out-dir", type=Path, default=Path("data"))
    args = parser.parse_args()
    seen_ids = set()
    seen_source_splits = {}
    earlier_texts = set()
    splits = {}
    counts = Counter()
    for split in PARTITIONS:
        split_texts = set()
        splits[split] = []
        for lang in LOCALES:
            for source_id, text, label in load_rows(args.raw_dir, lang, split):
                row_id = f"{lang}:{source_id}"
                if row_id in seen_ids or seen_source_splits.setdefault(source_id, split) != split:
                    raise ValueError(f"Source ID {row_id} is repeated or spans source partitions")
                seen_ids.add(row_id)
                normalized = normalize(lang, text)
                if not normalized:
                    counts[split, lang, "empty"] += 1
                    continue
                key = (lang, normalized)
                if key in earlier_texts:
                    counts[split, lang, "removed"] += 1
                    continue
                split_texts.add(key)
                splits[split].append((row_id, lang, text, label, source_id))
                counts[split, lang, "kept"] += 1
        earlier_texts.update(split_texts)

    args.out_dir.mkdir(parents=True)
    for split, rows in splits.items():
        with (args.out_dir / f"{split}.csv").open("x", encoding="utf-8", newline="") as output:
            writer = csv.writer(output)
            writer.writerow(("id", "lang", "text", "label", "source"))
            writer.writerows(rows)
        for lang in LOCALES:
            print(f"{split} {lang}: {counts[split, lang, 'kept']} kept,"
                  f" {counts[split, lang, 'removed']} duplicates removed,"
                  f" {counts[split, lang, 'empty']} empty removed")


if __name__ == "__main__":
    main()
