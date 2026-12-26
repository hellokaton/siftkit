"""Evaluate local triage. Suggestions are off until independently accepted."""
import argparse
import csv
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from trial import audit, live, read_csv, save, stream, verified


def demo():
    """Exercise all branches on synthetic webhook states. No business labels."""
    with TemporaryDirectory() as temp:
        root = Path(temp)
        run = root / "audit"
        rules = root / "rules.json"
        save(rules, {"en": ["payment.failed "], "zh": ["支付失败 "]})
        for day, part in enumerate(("train", "validation", "test"), 1):
            with (root / (part + ".csv")).open("x", encoding="utf-8", newline="") as stream:
                writer = csv.writer(stream)
                writer.writerow(["id", "lang", "text", "label", "time"])
                for lang, fail, ok in [("en", "payment.failed", "payment.received"),
                                       ("zh", "支付失败", "支付成功")]:
                    for i in range(500):
                        key = f"{day}-{lang}-{i}"
                        event, label = (fail, "target") if i % 5 == 0 else (ok, "other")
                        writer.writerow([key, lang, event + " " + key, label, f"2025-01-0{day}"])
        # Only the temporary fixture is eligible. Never reuse this receipt for real data.
        result = audit(root, run, "time", True, rules)
        enable(run, result["receipt"])
        batch = [dict(lang="zh", text="支付失败 42"), dict(lang="en", text="payment.received 77"),
                 dict(lang="fr", text="nouveau")]
        actions, alerts = live(run, batch)
        drift, warnings = live(run, [batch[0]] * 25)
        disable(run)
        rollback, _ = live(run, batch)
        if (actions != ["target", "review", "review"] or "unseen_language" not in alerts
                or "distribution_shift" not in warnings or set(drift + rollback) != {"review"}):
            raise RuntimeError("Demo check failed.")
        return dict(synthetic=True, actions=actions, alerts=alerts, drift=warnings,
                    disabled=rollback, note="Synthetic event formats only. No production action.")


def enable(run, receipt):
    verified(run, receipt)
    if (run / "DISABLED").exists():
        raise ValueError("Disabled audits stay disabled.")
    with (run / "enabled").open("x", encoding="ascii") as stream:
        stream.write(receipt)


def disable(run):
    (run / "DISABLED").touch(exist_ok=True)


def requests():
    for line in sys.stdin:
        try:
            row = json.loads(line)
            if not isinstance(row, dict) or not isinstance(row.get("lang"), str):
                raise ValueError
            yield {"lang": row["lang"], "text": row.get("text")}
        except (ValueError, RecursionError):
            yield {"lang": "", "text": ""}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    cmds = parser.add_subparsers(dest="action", required=True)
    cmds.add_parser("demo", help="offline bilingual example in a temporary folder")
    fit = cmds.add_parser("audit", help="lock a local trial and score its held-out batch")
    fit.add_argument("data", type=Path, help="directory with train, validation and test CSVs")
    fit.add_argument("run", type=Path, help="new private output directory")
    fit.add_argument("--split", required=True, choices=("time", "source"))
    fit.add_argument("--independent", action="store_true",
                     help="attest that outcomes are independent of the candidate and split is genuine")
    fit.add_argument("--rules", type=Path, help="JSON language codes mapped to literal target prefixes")
    fit.add_argument("--base", type=Path, help="optional local 0.2.0 base for small training sets")
    on = cmds.add_parser("enable", help="enable a passing local suggestion module using its receipt")
    on.add_argument("run", type=Path)
    on.add_argument("receipt")
    off = cmds.add_parser("disable", help="return all traffic to review until a new trial")
    off.add_argument("run", type=Path)
    apply = cmds.add_parser("run", help="read lang,text CSV and emit decisions in order")
    apply.add_argument("run", type=Path)
    apply.add_argument("batch", type=Path)
    apply.add_argument("--base", type=Path)
    serve = cmds.add_parser("serve", help="local JSON lines on stdin, one decision per request")
    serve.add_argument("run", type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    try:
        if args.action == "demo":
            result = demo()
        elif args.action == "audit":
            result = audit(args.data, args.run, args.split, args.independent, args.rules, args.base)
        elif args.action == "run":
            rows = read_csv(args.batch, ["lang", "text"])
            actions, alerts = live(args.run, rows, args.base)
            result = dict(actions=actions, alerts=alerts)
        elif args.action == "serve":
            for action, alert in stream(args.run, requests()):
                print(json.dumps(dict(action=action, alert=alert)), flush=True)
            return 0
        elif args.action == "enable":
            enable(args.run, args.receipt)
            result = dict(enabled=True)
        else:
            disable(args.run)
            result = dict(enabled=False)
    except (OSError, ValueError, RuntimeError, ImportError, csv.Error, TypeError, KeyError, IndexError):
        parser.exit(2, "No approval. Check partitions, evidence, dependencies and new output path. Route to review.\n")
    print(json.dumps(result, indent=2, allow_nan=False))
    return int(args.action == "audit" and not result["eligible"])


if __name__ == "__main__":
    sys.exit(main())
