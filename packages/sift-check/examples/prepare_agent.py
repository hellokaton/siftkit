#!/usr/bin/env python3
"""Build the frozen read-only organizer task from the public CLINC150 JSON."""

import argparse
from collections import Counter
import csv
import hashlib
import json
from pathlib import Path
import re
import unicodedata

_SOURCE_SHA256 = "36923c3705a59e08fe9c3883d8bc2dd966ef93e22cb78ac41171782a698d56e0"
_TARGET = {"calendar", "shopping_list", "todo_list"}
_SCOPE = {
    # Official home domain.
    "what_song", "play_music", "todo_list_update", "reminder", "reminder_update",
    "calendar_update", "order_status", "update_playlist", "shopping_list", "calendar",
    "next_song", "order", "todo_list", "shopping_list_update", "smart_home",
    # Official utility domain.
    "weather", "alarm", "date", "find_phone", "share_location", "timer", "make_call",
    "calculator", "definition", "measurement_conversion", "flip_coin", "spelling",
    "time", "roll_dice", "text",
    # Closely related work-domain requests.
    "meeting_schedule", "schedule_meeting",
}
_SPLITS = (("test", "test"), ("val", "validation"), ("train", "train"))
_FIELDS = ("id", "lang", "text", "label", "source")
_CONTACT_SHAPE = re.compile(r"@|(?:\+?\d[\s().-]*){7,}")


def normalize(text: str) -> str:
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", text).casefold()))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="pinned upstream data_full.json")
    parser.add_argument("--out", type=Path, default=Path(__file__).parent / "data")
    args = parser.parse_args()

    source_data = args.source.read_bytes()
    if hashlib.sha256(source_data).hexdigest() != _SOURCE_SHA256:
        raise SystemExit("Input checksum differs from the frozen source.")
    corpus = json.loads(source_data)
    args.out.mkdir(parents=True, exist_ok=True)

    seen = set()
    for upstream, destination in _SPLITS:
        rows = []
        drops = Counter()
        for index, (text, intent) in enumerate(corpus[upstream]):
            if intent not in _SCOPE:
                continue
            if _CONTACT_SHAPE.search(unicodedata.normalize("NFKC", text)):
                drops["contact-shaped"] += 1
                continue
            normalized = normalize(text)
            if not normalized or normalized in seen:
                drops["duplicate-or-empty"] += 1
                continue
            seen.add(normalized)
            label = "target" if intent in _TARGET else "other"
            rows.append({
                "id": f"clinc150-{upstream}-{index}",
                "lang": "en",
                "text": text,
                "label": label,
                "source": f"clinc/oos-eval:data/data_full.json:{upstream}:{index}",
            })
        with (args.out / f"{destination}.csv").open("x", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=_FIELDS)
            writer.writeheader()
            writer.writerows(rows)
        print(destination, len(rows), dict(Counter(row["label"] for row in rows)), dict(drops))


if __name__ == "__main__":
    main()
