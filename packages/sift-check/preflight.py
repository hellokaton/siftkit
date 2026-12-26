"""Finite-file bounds and out-of-time checks. No learned model or third-party imports."""
import csv
from collections import Counter, defaultdict
from math import ceil


def read_csv(path, required):
    """Read only requested cells. Keep diagnostics free of record contents."""
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream, strict=True)
        header = next(reader, [])
        if not header or any(not k.strip() for k in header) or len(set(header)) != len(header):
            raise ValueError("Expected unique, nonempty CSV column names.")
        if not set(required).issubset(header):
            raise ValueError("Required columns are missing. Check the header and field names.")
        indexes = [(key, header.index(key)) for key in required]
        records = []
        for number, row in enumerate(reader, 1):
            if len(row) != len(header):
                raise ValueError(f"Wrong number of cells in data record {number}.")
            records.append({k: row[i] for k, i in indexes})
    if not records:
        raise ValueError("No data rows.")
    return records


def profile(data, fields, target, goal, limit=3):
    """A single deterministic output per input key can cover at most its modal count."""
    groups = defaultdict(Counter)
    first = {}
    for index, row in enumerate(data, 1):
        x = tuple(row[k] for k in fields)
        if target and not row[target].strip():
            raise ValueError(f"Missing outcome in data record {index}.")
        y = row[target] if target else None
        groups[x][y] += 1
        first.setdefault((x, y), index)

    n = len(data)
    singletons = sum(counts.total() == 1 for counts in groups.values())
    report = dict(rows=n, distinct_inputs=len(groups), singleton_rows=singletons,
                  repeated_rows=n - singletons,
                  missing={k: sum(not r[k].strip() for r in data) for k in fields})
    if not target:
        # Supply review candidates without claiming any of them is wrong.
        pairs = []
        for x, counts in groups.items():
            if len(pairs) == limit:
                break
            if counts.total() > 1:
                pairs.append(first[x, None])
        return dict(report, status="unlabeled", review_rows=pairs)

    errors = 0
    examples = []
    for x, counts in groups.items():
        if len(counts) < 2:
            continue
        winners = counts.most_common(2)
        misses = counts.total() - winners[0][1]
        errors += misses
        examples.append(dict(rows=[first[x, y] for y, _ in winners],
                             group_size=counts.total(), unavoidable=misses))
    examples.sort(key=lambda e: -e["unavoidable"])
    required = ceil(goal * n)
    maximum = n - errors
    return dict(report, goal=str(goal), status="impossible_on_this_file" if maximum < required else "not_ruled_out",
                max_correct=maximum, min_errors=errors, required=required,
                shortfall=max(0, required - maximum), conflicting_inputs=len(examples),
                examples=examples[:limit])


def integer(text):
    try:
        value = int(text)
    except ValueError:
        raise ValueError("Amounts, outcomes and reference predictions must use integer units.") from None
    if str(value) != text:
        raise ValueError("Use canonical integer units without grouping, decimals or padding.")
    return value


def modes(records, fields, target, candidate, amounts, support):
    """Learn from the earlier batch only. For sums, learn adjustments for each missing pattern."""
    keys = [k for k in fields if k not in amounts]

    def inputs(row):
        group = tuple(row[k] for k in keys)
        missing = tuple(k for k in amounts if not row[k])
        total = sum(integer(row[k]) for k in amounts if row[k])
        return (group, missing), total

    base, extra = defaultdict(Counter), defaultdict(Counter)
    global_counts = Counter()
    for r in records:
        group, subtotal = inputs(r)
        y = integer(r[target]) - subtotal if amounts else r[target]
        base[group][y] += 1
        global_counts[y] += 1
        if r[candidate].strip():
            extra[group, r[candidate]][y] += 1

    def mode(freq):
        return max(freq, key=lambda v: (freq[v], -v)) if amounts else min(freq, key=lambda v: (-freq[v], v))

    fallback = 0 if amounts else mode(global_counts)
    defaults = {key: mode(hist) for key, hist in base.items()}
    updates = {}
    for key, hist in extra.items():
        val = mode(hist)
        if hist.total() >= support and 2 * hist[val] > hist.total():
            updates[key] = val

    def predict(row):
        group, subtotal = inputs(row)
        old = defaults.get(group, fallback)
        new = updates.get((group, row[candidate]), old)
        if amounts:
            return str(subtotal + old), str(subtotal + new)
        return old, new

    return predict


def replay(history, data, fields, target, candidate, amounts, support, reference):
    predict = modes(history, fields, target, candidate, amounts, support)
    before = after = gains = losses = ref_correct = 0
    for row in data:
        old, new = predict(row)
        truth = row[target]
        if amounts:
            integer(truth)
            if reference:
                integer(row[reference])
        before += old == truth
        after += new == truth
        gains += old != truth == new
        losses += old == truth != new
        if reference:
            ref_correct += row[reference] == truth
    result = dict(history_rows=len(history), baseline_correct=before, with_field_correct=after,
                  gains=gains, losses=losses, net=gains-losses, support=support)
    if reference:
        result.update(reference_correct=ref_correct, vs_reference=after-ref_correct)
    return result


def contrast(data, fields, candidate, limit):
    """Find pairs worth labeling. Changing a field alone does not establish causality."""
    first = {}
    split = {}
    for i, row in enumerate(data, 1):
        x = tuple(row[k] for k in fields)
        if row[candidate].strip():
            previous = first.setdefault(x, i)
            if data[previous - 1][candidate] != row[candidate]:
                split.setdefault(x, [previous, i])
    return dict(groups_to_review=len(split), pairs=list(split.values())[:limit])


def check(data, fields, target, candidates, goal, limit=3, history=None,
          amounts=(), support=2, reference=None):
    report = profile(data, fields, target, goal, limit)
    if not target:
        report["candidates"] = {c: contrast(data, fields, c, limit) for c in candidates}
        return report
    report["candidates"] = {}
    for candidate in candidates:
        result = profile(data, [*fields, candidate], target, goal, 0)
        result["ceiling_gain"] = result["max_correct"] - report["max_correct"]
        if history is not None:
            result["replay"] = replay(history, data, fields, target, candidate,
                                      amounts, support, reference)
        report["candidates"][candidate] = result
    for example in report["examples"]:
        i, j = example["rows"]
        example["separated_by"] = [c for c in candidates if data[i-1][c] != data[j-1][c]]
    return report
