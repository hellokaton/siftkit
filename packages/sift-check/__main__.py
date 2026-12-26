"""Check whether the available inputs can determine the recorded outcome."""
import argparse
import csv
import json
import sys
from fractions import Fraction
from pathlib import Path

from preflight import check, read_csv

VERSION = "0.3.0-rc.1"


def names(value):
    result = [x.strip() for x in value.split(",")]
    if not all(result) or len(result) != len(set(result)):
        raise argparse.ArgumentTypeError("Expected distinct comma-separated field names.")
    return result


def demo():
    # Same request, different policies. No external files or network needed.
    def sample(kind, tier):
        return dict(request=kind, plan=tier, region="east",
                    response="agent" if tier == "plus" else "help")
    earlier = [sample(k, t) for k in ("refund", "exchange") for t in ("basic", "basic", "plus", "plus")]
    current = [sample(k, t) for k in ("refund", "exchange") for t in ("basic", "plus")]
    return dict(check(current, ["request"], "response", ["plan", "region"],
                      Fraction(95, 100), history=earlier), synthetic=True)


def render(result):
    if result.get("synthetic"):
        print("Synthetic demo | Same support request, different response by plan.")
    n = result["rows"]
    print(f"{n:,} rows | {result['distinct_inputs']:,} distinct inputs | "
          f"{result['singleton_rows']:,} rows occur alone")
    if result["status"] == "unlabeled":
        print("No outcome supplied. Accuracy and an error floor are unknown.")
        print("Missing inputs:", json.dumps(result["missing"], ensure_ascii=False))
        print("First records of repeated groups (sample):", result["review_rows"])
        for name, info in result["candidates"].items():
            print(f"+ {name}: varies in {info['groups_to_review']:,} groups. "
                  f"Should these pairs have different outcomes? {info['pairs']}")
        return
    maximum = result["max_correct"]
    print(f"Best possible on this file: {maximum:,}/{n:,} ({maximum/n:.2%}). "
          f"At least {result['min_errors']:,} errors.")
    print(f"Goal {float(Fraction(result['goal'])):.2%} requires {result['required']:,} correct rows.")
    if result["shortfall"]:
        print(f"Goal impossible with these fields. Short by {result['shortfall']:,} correct rows.")
    else:
        print("Goal still possible on this file. Future accuracy remains unknown.")
    for pair in result["examples"]:
        a, b = pair["rows"]
        print(f"Records {a} and {b}: same inputs, different outcomes. "
              f"Minimum errors in this group: {pair['unavoidable']:,}.")
        if pair["separated_by"]:
            print("  Fields that distinguish this pair:", ", ".join(pair["separated_by"]))
    for field, value in result["candidates"].items():
        print(f"+ {field}: ceiling {value['max_correct']/n:.2%}, "
              f"{value['singleton_rows']:,} rows occur alone.")
        if "replay" in value:
            r = value["replay"]
            print(f"  Later batch: {r['baseline_correct']:,} -> {r['with_field_correct']:,} correct. "
                  f"Fixed {r['gains']:,}, lost {r['losses']:,}, net {r['net']:+,}.")
            if "vs_reference" in r:
                print(f"  Supplied predictions: {r['reference_correct']:,} correct. "
                      f"Difference: {r['vs_reference']:+,} correct rows.")
    if result.get("synthetic"):
        print("Try your CSV: FILE --fields request --target response --try plan,region")


def main(argv=None):
    p = argparse.ArgumentParser(prog="sift-check", description=__doc__,
                                epilog="No arguments runs a synthetic support demo. No uploads.")
    p.add_argument("--version", action="version", version="%(prog)s " + VERSION)
    p.add_argument("file", type=Path, nargs="?", help="UTF-8 CSV to check (the later batch)")
    p.add_argument("--fields", type=names, help="visible input columns, comma separated")
    p.add_argument("--target", help="observed result column, omitted for unlabeled inventory")
    p.add_argument("--try", dest="candidates", type=names, default=[], help="additional columns, tested separately")
    p.add_argument("--history", type=Path, help="earlier labeled CSV, disjoint in time")
    p.add_argument("--amounts", type=names, default=[], help="integer components in --fields to sum before modeling residuals")
    p.add_argument("--support", type=int, help="minimum history count (default 2, or 10 with --amounts)")
    p.add_argument("--reference", help="existing predictor's output column in later batch only")
    p.add_argument("--goal", default="0.95", help="required fraction in (0, 1]")
    p.add_argument("--examples", type=int, default=3, help="maximum conflict pairs (0 to 100)")
    p.add_argument("--json", action="store_true", help="machine-readable result")
    p.add_argument("--fail-if-impossible", action="store_true", help="exit 1 if the observed ceiling misses the goal")
    a = p.parse_args(argv)
    if a.file is None:
        if any(x != "--json" for x in (sys.argv[1:] if argv is None else argv)):
            p.error("Provide a CSV, or use no arguments for the demo.")
        result = demo()
    else:
        if not a.fields:
            p.error("Use --fields to select columns available before the decision.")
        try:
            if len(a.goal) > 100 or "e" in a.goal.lower():
                raise ValueError
            goal = Fraction(a.goal)
        except (ValueError, ZeroDivisionError):
            p.error("Expected --goal as a fraction in (0, 1].")
        if not 0 < goal <= 1 or not 0 <= a.examples <= 100 or (a.support is not None and a.support < 1):
            p.error("Invalid goal, example limit or support.")
        if not a.target and (a.history or a.fail_if_impossible):
            p.error("A target is required for replay and the goal exit code.")
        if a.history and not a.candidates:
            p.error("--history requires at least one candidate via --try.")
        if (a.amounts or a.reference or a.support) and not a.history:
            p.error("Replay options require --history.")
        if not set(a.amounts).issubset(a.fields):
            p.error("--amounts must be a subset of --fields.")
        cols = a.fields + a.candidates + ([a.target] if a.target else [])
        required = cols + ([a.reference] if a.reference else [])
        if len(required) != len(set(required)) or a.target == "" or a.reference == "":
            p.error("Input, target, candidate and reference fields must be distinct.")
        try:
            data = read_csv(a.file, required)
            history = None
            if a.history:
                if a.history.samefile(a.file):
                    p.error("Use separate history and evaluation files.")
                history = read_csv(a.history, cols)
                if any(not row[a.target].strip() for row in history):
                    p.error("Missing outcome in history.")
                if a.reference and any(not r[a.reference].strip() for r in data):
                    p.error("Missing reference prediction.")
            result = check(data, a.fields, a.target, a.candidates, goal, a.examples, history,
                           a.amounts, a.support or (10 if a.amounts else 2), a.reference)
        except (OSError, UnicodeError, csv.Error):
            p.error("Cannot read CSV. Check the file path, UTF-8 encoding and quoting.")
        except ValueError as exc:
            p.error(str(exc))
    if a.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        render(result)
    return int(a.fail_if_impossible and result["status"] == "impossible_on_this_file")


if __name__ == "__main__":
    sys.exit(main())
