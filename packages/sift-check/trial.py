"""Local-only binary triage. One action is suggested, everything else is reviewed."""
from collections import Counter, defaultdict
from datetime import date
from fractions import Fraction
from hashlib import sha256
import json
import re
from time import perf_counter
import unicodedata

from preflight import profile, read_csv
from risk import POLICY, assess, choose

PARTS = ("train", "validation", "test")
POLICY_VERSION = 1
SHADOW_THRESHOLD = .95
DRIFT_DELTA = Fraction(1, 5)
DRIFT_BATCH = 20


def fingerprint(path):
    return sha256(path.read_bytes()).hexdigest()


def save(path, obj):
    with path.open("x", encoding="utf-8") as output:
        json.dump(obj, output, allow_nan=False, sort_keys=True, indent=2)
        output.write("\n")
    return fingerprint(path)


def read_locked(path, expected):
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != expected:
        raise ValueError("Local evidence changed.")
    return json.loads(raw)


def words(lang, text):
    tokens = re.findall(r"\w+", unicodedata.normalize("NFKC", text).casefold())
    return list("".join(tokens)) if lang == "zh" else tokens


def load_part(path, digest, split, previous):
    fields = ["id", "lang", "text", "label"] + [split]
    rows = read_csv(path, fields)
    if fingerprint(path) != digest:
        raise ValueError("Partition changed during audit.")
    ids, keys, days, sources = set(), set(), [], set()
    groups = defaultdict(list)
    for row in rows:
        lang = row["lang"]
        if not re.fullmatch("[a-z]{2,8}(-[a-z0-9]{2,8})?", lang):
            raise ValueError("Use lowercase language codes.")
        key = " ".join(words(lang, row["text"]))
        uid = row["id"].strip()
        if not uid or uid in ids or uid in previous["ids"] or (lang, key) in previous["keys"]:
            raise ValueError("Repeated ID or cross-partition text. Split by source before fitting.")
        if not key or row["label"] not in ("target", "other"):
            raise ValueError("Expected nonempty words and binary target/other decisions.")
        if split == "time":
            days.append(date.fromisoformat(row["time"]))
        else:
            source = row["source"].strip()
            if not source or source in previous["sources"]:
                raise ValueError("Source groups must be disjoint across partitions.")
            sources.add(source)
        ids.add(uid)
        keys.add((lang, key))
        row["normalized"] = key
        groups[lang].append(row)
    if days and min(days) <= previous["last"]:
        raise ValueError("Periods must be strictly ordered and disjoint.")
    previous["sources"].update(sources)
    previous["ids"].update(ids)
    previous["keys"].update(keys)
    previous["last"] = max(days) if days else date.min
    return groups


def values(rows, field):
    return [row[field] for row in rows]


def fit(run, lang, train, rules, base):
    gate = profile(train, ["normalized"], "label", Fraction(95, 100))
    route = dict(kind="review", preflight=gate)
    texts, labels = values(train, "text"), values(train, "label")
    counts = Counter(labels)
    if gate["shortfall"] or min(counts["target"], counts["other"]) < 2:
        return route
    if rules is not None:
        prefixes = rules.get(lang, [])
        if isinstance(prefixes, dict):
            lo, hi = prefixes["range"]
            minimum = prefixes["min"]
            if (not all(type(n) is int for n in (lo, hi, minimum))
                    or not 0 <= lo <= hi <= 0x10FFFF or minimum < 1):
                raise ValueError("Expected a code point interval and positive count.")
            route.update(kind="range", lo=lo, hi=hi, minimum=minimum)
            return route
        if not isinstance(prefixes, list) or any(not isinstance(p, str) or not p.strip() for p in prefixes):
            raise ValueError("Expected nonblank literal prefixes.")
        if prefixes:
            route.update(kind="prefix", prefixes=sorted(set(prefixes)))
        return route
    model = run / (lang + ".model")
    if min(counts.values()) >= 50:
        import fast_route
        fast_route.train(texts, labels, model, "char" if lang == "zh" else "word")
        route.update(kind="fasttext")
    elif base is not None:
        import cold_route
        cold_route.train(texts, labels, model, base)
        route.update(kind="prototype")
    else:
        return route
    vocab = sorted({word for text in texts for word in words(lang, text)})
    route.update(model_sha256=fingerprint(model), model_bytes=model.stat().st_size,
                 vocab_sha256=save(run / (lang + ".vocab"), vocab))
    return route


def predict(run, lang, route, texts, base=None):
    kind = route["kind"]
    if kind == "review":
        return [0.] * len(texts), [True] * len(texts)
    if kind == "range":
        def match(text):
            return sum(route["lo"] <= ord(ch) <= route["hi"] for ch in text) >= route["minimum"]
        return [float(match(t)) for t in texts], [not t.strip() for t in texts]
    if kind == "prefix":
        prefixes = tuple(route["prefixes"])
        return [float(text.startswith(prefixes)) for text in texts], [not t.strip() for t in texts]
    model = run / (lang + ".model")
    if fingerprint(model) != route["model_sha256"]:
        raise ValueError("Model artifact changed.")
    vocab = set(read_locked(run / (lang + ".vocab"), route["vocab_sha256"]))
    unknown, usable = [], []
    for text in texts:
        tokens = set(words(lang, text))
        drift = not tokens or len(tokens & vocab) * 2 < len(tokens)
        if kind == "prototype" and (len(text) > 520 or "<|" in text):
            drift = True
        unknown.append(drift)
        if not drift:
            usable.append(text)
    if not usable:
        return [0.] * len(texts), unknown
    if kind == "fasttext":
        import fast_route
        result = fast_route.scores(usable, model)
    elif kind == "prototype" and base:
        import cold_route
        result = cold_route.scores(usable, model, base)
    else:
        raise ValueError("Missing local backend or base.")
    if len(result) != len(usable) or not all(0 <= p <= 1 for p in result):
        raise ValueError("Invalid local probabilities.")
    it = iter(result)
    return [0. if drift else next(it) for drift in unknown], unknown


def singles(rows, scores):
    """Repeated text or source cannot count as independent support for release."""
    keys = Counter(values(rows, "normalized"))
    sources = Counter(r.get("source", r["id"]).strip() for r in rows)
    pairs = [(r["label"], p) for r, p in zip(rows, scores, strict=True)
             if keys[r["normalized"]] == sources[r.get("source", r["id"]).strip()] == 1]
    return [y for y, _ in pairs], [p for _, p in pairs]


def audit(data, run, split, independent=False, rules_path=None, base=None):
    """Register file digests first. Freeze all routes before parsing any test labels."""
    if split not in ("time", "source"):
        raise ValueError("Select a partition scheme.")
    run.mkdir(mode=0o700)
    paths = {p: data / (p + ".csv") for p in PARTS}
    rules = json.loads(rules_path.read_text(encoding="utf-8")) if rules_path else None
    if rules_path and not isinstance(rules, dict):
        raise ValueError("Expected a mapping of languages to literal prefixes.")
    digests = {p: fingerprint(path) for p, path in paths.items()}
    plan = dict(version=POLICY_VERSION, policy=POLICY, split=split, independent=independent,
                partitions=digests, rules=rules, shadow_threshold=SHADOW_THRESHOLD)
    plan_hash = save(run / "plan.json", plan)
    seen = dict(ids=set(), keys=set(), sources=set(), last=date.min)

    def read(part):
        return load_part(paths[part], digests[part], split, seen)

    train, validation = read("train"), read("validation")
    routes = {}
    for lang, rows in train.items():
        route = fit(run, lang, rows, rules, base)
        valid = validation.get(lang, [])
        threshold = None
        if valid and route["kind"] != "review":
            scores, _ = predict(run, lang, route, values(valid, "text"), base)
            threshold = choose(*singles(valid, scores))
        route.update(threshold=threshold, validation_n=len(valid))
        routes[lang] = route
    frozen = dict(plan_sha256=plan_hash, routes=routes)
    lock = save(run / "frozen.json", frozen)
    test = read("test")
    if set(train) != set(validation) or set(train) != set(test):
        raise ValueError("Each language needs all three partitions.")
    # Only pass input text to the frozen predictors.
    results = {}
    for lang, rows in test.items():
        route = routes[lang]
        start = perf_counter()
        scores, unknown = predict(run, lang, route, values(rows, "text"), base)
        elapsed = perf_counter() - start
        threshold = route["threshold"]
        cutoff = threshold if threshold is not None else SHADOW_THRESHOLD
        metrics = assess(values(rows, "label"), scores, cutoff)
        unique = assess(*singles(rows, scores), cutoff)
        metrics.update(unique_evidence=unique, diagnostic_only=threshold is None,
                       measured_at=cutoff, missed_fraction=metrics["fn"]/metrics["target"]
                       if metrics["target"] else None)
        metrics.update(kind=route["kind"], selected_threshold=threshold,
                       unknown=sum(unknown), batch_ms_per_row=elapsed * 1000 / len(rows),
                       model_bytes=route.get("model_bytes", 0),
                       eligible=bool(independent and threshold is not None and metrics["pass_risk"]
                                     and unique["pass_risk"]))
        results[lang] = metrics
    report = dict(frozen_sha256=lock, by_language=results, independent=independent,
                  eligible=all(m["eligible"] for m in results.values()),
                  base_bytes=base.stat().st_size if any(r["kind"] == "prototype" for r in routes.values()) else 0)
    report["artifact_bytes_before_report"] = sum(f.stat().st_size for f in run.iterdir())
    receipt = save(run / "report.json", report)
    return dict(report, receipt=receipt)


def verified(run, receipt):
    report = read_locked(run / "report.json", receipt)
    frozen = read_locked(run / "frozen.json", report["frozen_sha256"])
    plan = read_locked(run / "plan.json", frozen["plan_sha256"])
    if (not plan["independent"] or not report["eligible"] or plan["policy"] != POLICY
            or plan["version"] != POLICY_VERSION or not frozen["routes"]
            or set(frozen["routes"]) != set(report["by_language"])):
        raise ValueError("No independent passing evaluation.")
    for lang, route in frozen["routes"].items():
        if route["threshold"] is None or not report["by_language"][lang]["eligible"]:
            raise ValueError("Missing threshold or failed language.")
        if "model_sha256" in route:
            if (fingerprint(run / (lang + ".model")) != route["model_sha256"]
                    or fingerprint(run / (lang + ".vocab")) != route["vocab_sha256"]):
                raise ValueError("Local artifact changed.")
    return report["by_language"], frozen["routes"]


def shifted(reference, n, issued, unknown):
    return n >= DRIFT_BATCH and (
        abs(Fraction(issued, n) - Fraction(reference["issued"], reference["n"])) > DRIFT_DELTA
        or Fraction(unknown, n) - Fraction(reference["unknown"], reference["n"]) > DRIFT_DELTA
    )


def live(run, rows, base=None):
    """Fail closed. A batch of human reviews is safer than a partial set of guesses."""
    answer = ["review"] * len(rows)
    alerts = []
    try:
        if (run / "DISABLED").exists() or not (run / "enabled").exists():
            return answer, ["disabled"]
        receipt = (run / "enabled").read_text(encoding="ascii").strip()
        metrics, routes = verified(run, receipt)
        groups = defaultdict(list)
        for i, row in enumerate(rows):
            groups[row["lang"]].append(i)
        for lang, indices in groups.items():
            if lang not in routes:
                alerts.append("unseen_language")
                continue
            route = routes[lang]
            scores, unknown = predict(run, lang, route, [rows[i]["text"] for i in indices], base)
            issued = [s >= route["threshold"] for s in scores]
            n = len(indices)
            reference = metrics[lang]
            if shifted(reference, n, sum(issued), sum(unknown)):
                alerts.append("distribution_shift")
                continue
            for i, take in zip(indices, issued):
                if take:
                    answer[i] = "target"
        if (run / "DISABLED").exists():
            return ["review"] * len(rows), ["disabled"]
        return answer, alerts
    except (OSError, ValueError, TypeError, KeyError, RuntimeError, IndexError, ImportError):
        return ["review"] * len(rows), ["invalid_artifact_or_backend"]


def stream(run, rows):
    """Yield one decision at a time from a pinned snapshot. Failure latches review."""
    from contextlib import ExitStack
    from zipfile import BadZipFile

    with ExitStack() as stack:
        state = None
        failure = None
        workers, vocab = {}, {}
        windows = defaultdict(list)
        for row in rows:
            try:
                if (run / "DISABLED").exists() or not (run / "enabled").exists():
                    failure = "disabled"
                if failure:
                    yield "review", failure
                    continue
                receipt = (run / "enabled").read_text(encoding="ascii").strip()
                if state is None:
                    metrics, routes = verified(run, receipt)
                    state = receipt
                if state != receipt:
                    raise ValueError("Restart to load a new audit.")
                lang, text = row["lang"], row["text"]
                if lang not in routes:
                    yield "review", "unseen_language"
                    continue
                if not isinstance(text, str) or not text.strip() or len(text) > 4000:
                    yield "review", "invalid_input"
                    continue
                route = routes[lang]
                if route["kind"] == "fasttext":
                    import fast_route
                    if lang not in workers:
                        path = run / (lang + ".model")
                        if fingerprint(path) != route["model_sha256"]:
                            raise ValueError("Model changed before loading.")
                        vocab[lang] = set(read_locked(run / (lang + ".vocab"), route["vocab_sha256"]))
                        workers[lang] = fast_route.warm(stack, path)
                    tokens = set(words(lang, text))
                    unknown = not tokens or len(tokens & vocab[lang]) * 2 < len(tokens)
                    score = 0. if unknown else workers[lang](text)
                elif route["kind"] in ("prefix", "range"):
                    scores, skipped = predict(run, lang, route, [text])
                    score, unknown = scores[0], skipped[0]
                else:
                    yield "review", "batch_only"
                    continue
                hit = score >= route["threshold"]
                history = windows[lang]
                history.append((hit, unknown))
                # Evaluate complete disjoint windows. Testing every overlapping prefix
                # makes an ordinary short burst look like a sustained shift.
                if len(history) == 100:
                    hits, misses = zip(*history)
                    if shifted(metrics[lang], len(history), sum(hits), sum(misses)):
                        failure = "distribution_shift"
                    history.clear()
                if (run / "DISABLED").exists():
                    failure = "disabled"
                yield ("target" if hit and not failure else "review"), failure
            except (OSError, ValueError, KeyError, TypeError, IndexError, ImportError, BadZipFile, RuntimeError):
                failure = "invalid_artifact_or_backend"
                yield "review", failure
