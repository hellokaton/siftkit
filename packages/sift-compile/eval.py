#!/usr/bin/env python3
"""
`sift-compile` — Reproducible Blind Holdout Evaluation Harness (`eval.py`).

Verifies SHA-256 locks (`tasks/BLIND_HOLDOUT_LOCK.json`), zero group overlap (`seed`, `val`, `blind_test`),
zero runtime dependencies & `<50 KB` gzipped bundle size on all 3 compiled `.ts` classifiers,
and benchmarks 4 models head-to-head on the EXACT SAME locked blind holdouts:
  1. `naive_keyword_regex`: Hand-picked obvious surface keyword regex baseline
  2. `tfidf_logreg_seed`:   Standard `TfidfVectorizer(word+char_wb) + LogisticRegression` trained on `seed.jsonl`
     (plus `tfidf_logreg_seed_plus_val` reference for complete transparency!)
  3. `sift_ts_only`:        `sift-compile` ablation (LLM-synthesized TS functions + LLM counterfactuals + GBDT, 0 n-gram sketch)
  4. `sift_compile_full`:   Full `sift-compile` zero-dep `.ts` executable executed natively in Node.js!

Reports:
  - Accuracy, Macro-F1
  - Selective Accuracy & Selective Macro-F1 after Split Conformal Abstention (+ % Abstained)
  - Multiclass Brier Score & Expected Calibration Error (ECE, 10-bin)
  - Gzipped Bundle KB, Warm CPU Latency (`p50 / p95 ms`), Compile Time (s), and LLM Spend ($)
"""

import gzip
import hashlib
import json
import re
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.pipeline import FeatureUnion

ROOT = Path(__file__).resolve().parent
TASKS_DIR = ROOT / "tasks"
COMPILED_DIR = ROOT / "compiled"
RESULTS_DIR = ROOT / "results"
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

TASK_CONFIGS = [
    ("task1_zh_social_promo", "compiled/task1_zh_social_promo.ts"),
    ("task2_devops_issue_triage", "compiled/task2_devops_issue_triage.ts"),
    ("task3_phishing_risk_gate", "compiled/task3_phishing_risk_gate.ts"),
]


def load_jsonl(p: Path) -> list[dict]:
    return [json.loads(l) for l in p.open(encoding="utf-8") if l.strip()]


def verify_anti_cheat_and_bundles() -> dict:
    lock = json.loads((TASKS_DIR / "BLIND_HOLDOUT_LOCK.json").read_text(encoding="utf-8"))
    bundle_checks = {}

    for task_id, rel_ts in TASK_CONFIGS:
        tdir = TASKS_DIR / task_id
        seed = load_jsonl(tdir / "seed.jsonl")
        val = load_jsonl(tdir / "val.jsonl")
        blind_p = tdir / "blind_test.jsonl"
        actual_sha = hashlib.sha256(blind_p.read_bytes()).hexdigest()
        assert actual_sha == lock["tasks"][task_id]["blind_sha256"], f"LOCK VIOLATION on {task_id}!"
        blind = load_jsonl(blind_p)

        g_seed = {r["group"] for r in seed}
        g_val = {r["group"] for r in val}
        g_blind = {r["group"] for r in blind}
        assert not (g_seed & g_blind), f"Seed/Blind group leak in {task_id}"
        assert not (g_val & g_blind), f"Val/Blind group leak in {task_id}"
        assert not (g_seed & g_val), f"Seed/Val group leak in {task_id}"

        ts_path = ROOT / rel_ts
        raw_b = ts_path.read_bytes()
        gz_b = gzip.compress(raw_b, compresslevel=9)
        src_no_comments = re.sub(r"/\*[\s\S]*?\*/|//.*$", "", raw_b.decode("utf-8"), flags=re.M)
        if re.search(r"\bimport\s+[\w*{]|\brequire\s*\(", src_no_comments):
            raise AssertionError(f"Runtime import/require found in {ts_path}!")
        assert len(gz_b) < 50 * 1024, f"{ts_path} exceeded 50 KB gzip ({len(gz_b)/1024:.2f} KB)"

        bundle_checks[task_id] = {
            "blind_sha256_verified": True,
            "zero_group_overlap_verified": True,
            "zero_runtime_imports_verified": True,
            "raw_kb": round(len(raw_b) / 1024.0, 2),
            "gzip_kb": round(len(gz_b) / 1024.0, 2),
            "under_50kb_gzip": True,
        }

    return {"locked_at": lock["locked_at"], "tasks": bundle_checks}


def multiclass_brier(probs: np.ndarray, y_true: np.ndarray) -> float:
    n, k = probs.shape
    onehot = np.zeros((n, k), dtype=np.float64)
    onehot[np.arange(n), y_true] = 1.0
    return float(np.mean(np.sum((probs - onehot) ** 2, axis=1)))


def compute_ece(probs: np.ndarray, y_true: np.ndarray, n_bins: int = 10) -> float:
    conf = np.max(probs, axis=1)
    pred = np.argmax(probs, axis=1)
    acc = (pred == y_true).astype(np.float64)
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    n = len(y_true)
    for b in range(n_bins):
        lo, hi = bins[b], bins[b + 1]
        mask = (conf >= lo) & (conf <= hi if b == n_bins - 1 else conf < hi)
        if np.any(mask):
            ece += (np.sum(mask) / n) * abs(float(np.mean(acc[mask])) - float(np.mean(conf[mask])))
    return float(ece)


def summarize_probs(probs: np.ndarray, y_true: np.ndarray, abstain_mask: np.ndarray | None = None) -> dict:
    preds = np.argmax(probs, axis=1)
    acc = float(accuracy_score(y_true, preds))
    mf1 = float(f1_score(y_true, preds, average="macro"))
    brier = multiclass_brier(probs, y_true)
    ece = compute_ece(probs, y_true)

    if abstain_mask is None:
        # Default 15% lowest-confidence abstention for baselines so selective acc can also be compared fairly
        conf = np.max(probs, axis=1)
        thr = float(np.quantile(conf, 0.15))
        abstain_mask = conf < thr

    keep = ~abstain_mask
    abstain_rate = float(np.mean(abstain_mask))
    if np.sum(keep) >= 5:
        sel_acc = float(accuracy_score(y_true[keep], preds[keep]))
        sel_f1 = float(f1_score(y_true[keep], preds[keep], average="macro"))
    else:
        sel_acc, sel_f1 = acc, mf1

    return {
        "accuracy": round(acc, 4),
        "macro_f1": round(mf1, 4),
        "brier": round(brier, 4),
        "ece": round(ece, 4),
        "abstain_rate": round(abstain_rate, 4),
        "selective_accuracy": round(sel_acc, 4),
        "selective_macro_f1": round(sel_f1, 4),
    }


def naive_regex_predict(task_id: str, texts: list[str], labels: list[str]) -> np.ndarray:
    probs = np.zeros((len(texts), len(labels)), dtype=np.float64)
    if task_id == "task1_zh_social_promo":
        # labels: ["clean_organic", "promo_ad"]
        ad_re = re.compile(r"(?:私信|领取|加微|vx|wechat|优惠|限时|扫码|进群|购买|链接|折扣|训练营|报名|变现|引流|免费领|戳|福利|带货|推广|合作)", re.I)
        for i, t in enumerate(texts):
            hits = len(ad_re.findall(t))
            p_ad = min(0.92, 0.25 + 0.28 * hits) if hits > 0 else 0.25
            probs[i] = [1.0 - p_ad, p_ad]
    elif task_id == "task2_devops_issue_triage":
        # labels: ["bug_crash", "feature_request", "question_docs"]
        bug_re = re.compile(r"\b(?:error|exception|traceback|crash|panic|segfault|fail(?:s|ed|ure)?|broken|unexpected|regression|nan|nullpointer)\b", re.I)
        feat_re = re.compile(r"\b(?:support|add|allow|implement|proposal|feature|would be nice|request|enhance|option to)\b", re.I)
        q_re = re.compile(r"\b(?:how to|how do i|is there a way|docs?|documentation|readme|typo|clarify|example|question)\b|\?", re.I)
        for i, t in enumerate(texts):
            sb = 1.0 + 1.2 * len(bug_re.findall(t))
            sf = 1.0 + 1.2 * len(feat_re.findall(t))
            sq = 1.0 + 1.0 * len(q_re.findall(t))
            tot = sb + sf + sq
            probs[i] = [sb / tot, sf / tot, sq / tot]
    elif task_id == "task3_phishing_risk_gate":
        # labels: ["safe", "suspicious"]
        susp_re = re.compile(r"(?:http://|\d{1,3}(?:\.\d{1,3}){3}|login|verify|account|urgent|winner|prize|free|claim|bank|password|update|suspended|click|call\s+\d{4,}|txt\s+[a-z0-9]+|£|\$\d+)", re.I)
        for i, t in enumerate(texts):
            hits = len(susp_re.findall(t))
            p_s = min(0.94, 0.22 + 0.26 * hits) if hits > 0 else 0.22
            probs[i] = [1.0 - p_s, p_s]
    return probs


def tfidf_logreg_predict(train_rows: list[dict], blind_texts: list[str], labels: list[str]) -> np.ndarray:
    l2i = {l: i for i, l in enumerate(labels)}
    X_tr = [r["text"] for r in train_rows]
    y_tr = np.array([l2i[r["label"]] for r in train_rows], dtype=np.int32)
    vec = FeatureUnion([
        ("word", TfidfVectorizer(ngram_range=(1, 2), max_features=3000, sublinear_tf=True)),
        ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 4), max_features=4000, sublinear_tf=True)),
    ])
    Xm_tr = vec.fit_transform(X_tr)
    Xm_bl = vec.transform(blind_texts)
    clf = LogisticRegression(C=2.0, max_iter=500, random_state=42)
    clf.fit(Xm_tr, y_tr)
    return clf.predict_proba(Xm_bl)


def run_compiled_ts_in_node(ts_path: Path, texts: list[str], labels: list[str]) -> tuple[np.ndarray, np.ndarray, dict]:
    with tempfile.TemporaryDirectory() as tmpd:
        in_p = Path(tmpd) / "texts.json"
        out_p = Path(tmpd) / "preds.json"
        run_p = Path(tmpd) / "run.mjs"
        in_p.write_text(json.dumps(texts, ensure_ascii=False), encoding="utf-8")
        run_p.write_text(
            f'''import fs from "node:fs";
import {{ performance }} from "node:perf_hooks";
import {{ predict }} from {json.dumps(str(ts_path.resolve()))};
const texts = JSON.parse(fs.readFileSync({json.dumps(str(in_p))}, "utf8"));
for (let w = 0; w < Math.min(32, texts.length); w++) predict(texts[w]);
const probs = [];
const abstains = [];
for (const t of texts) {{
  const r = predict(t);
  probs.push({json.dumps(labels)}.map((k) => r.probabilities[k]));
  abstains.push(r.abstain);
}}
const times = [];
for (let pass = 0; pass < 7; pass++) {{
  for (const t of texts) {{
    const t0 = performance.now();
    predict(t);
    times.push(performance.now() - t0);
  }}
}}
times.sort((a, b) => a - b);
const pct = (q) => Number(times[Math.min(times.length - 1, Math.floor(times.length * q))].toFixed(4));
fs.writeFileSync({json.dumps(str(out_p))}, JSON.stringify({{
  probs,
  abstains,
  latency: {{ samples: times.length, p50_ms: pct(0.50), p90_ms: pct(0.90), p95_ms: pct(0.95) }}
}}));
''',
            encoding="utf-8",
        )
        subprocess.run(["node", str(run_p)], check=True, timeout=25)
        res = json.loads(out_p.read_text(encoding="utf-8"))
    return (
        np.array(res["probs"], dtype=np.float64),
        np.array(res["abstains"], dtype=bool),
        res["latency"],
    )


def main():
    audit = verify_anti_cheat_and_bundles()
    ledger = json.loads((RESULTS_DIR / "llm_budget_ledger.json").read_text(encoding="utf-8"))

    task_reports = {}
    print("=== EXPERIMENT C1 (`sift-compile`) LOCKED BLIND BENCHMARK ===")

    for task_id, rel_ts in TASK_CONFIGS:
        tdir = TASKS_DIR / task_id
        spec = json.loads((tdir / "spec.json").read_text(encoding="utf-8"))
        labels = spec["labels"]
        l2i = {l: i for i, l in enumerate(labels)}

        seeds = load_jsonl(tdir / "seed.jsonl")
        vals = load_jsonl(tdir / "val.jsonl")
        blind = load_jsonl(tdir / "blind_test.jsonl")
        blind_texts = [r["text"] for r in blind]
        y_blind = np.array([l2i[r["label"]] for r in blind], dtype=np.int32)

        p_regex = naive_regex_predict(task_id, blind_texts, labels)
        p_tfidf_seed = tfidf_logreg_predict(seeds, blind_texts, labels)
        p_tfidf_seed_val = tfidf_logreg_predict(seeds + vals, blind_texts, labels)

        ts_full = ROOT / rel_ts
        ts_only = ts_full.with_name(ts_full.stem + ".ts_only_ablation.ts")
        meta = json.loads(ts_full.with_suffix(".meta.json").read_text(encoding="utf-8"))

        p_sift_ts_only, abs_ts_only, lat_ts_only = run_compiled_ts_in_node(ts_only, blind_texts, labels)
        p_sift_full, abs_full, lat_full = run_compiled_ts_in_node(ts_full, blind_texts, labels)

        models_out = {
            "naive_keyword_regex": summarize_probs(p_regex, y_blind),
            "tfidf_logreg_seed_only": summarize_probs(p_tfidf_seed, y_blind),
            "tfidf_logreg_seed_plus_val": summarize_probs(p_tfidf_seed_val, y_blind),
            "sift_compile_ts_features_only": {
                **summarize_probs(p_sift_ts_only, y_blind, abs_ts_only),
                "latency_ms": lat_ts_only,
            },
            "sift_compile_full": {
                **summarize_probs(p_sift_full, y_blind, abs_full),
                "latency_ms": lat_full,
                "gzip_kb": audit["tasks"][task_id]["gzip_kb"],
                "raw_kb": audit["tasks"][task_id]["raw_kb"],
                "compile_time_s": meta["compile_time_s"],
                "llm_calls": meta["llm_usage"]["calls"],
                "llm_actual_usd": meta["llm_usage"]["actual_cost_usd"],
                "llm_list_usd": meta["llm_usage"]["list_cost_usd"],
                "n_ts_features": meta["n_selected_ts_features"],
                "n_distilled_ngrams": meta["n_distilled_ngrams"],
                "n_counterfactuals": meta["n_llm_counterfactuals"],
                "n_trees": meta["n_trees"],
                "parity_max_diff": meta["parity_and_speed"]["max_prob_diff"],
            },
        }
        task_reports[task_id] = {
            "n_seeds": len(seeds),
            "n_val": len(vals),
            "n_blind": len(blind),
            "labels": labels,
            "models": models_out,
        }

        print(f"\n--- {task_id} (seeds={len(seeds)}, val={len(vals)}, blind={len(blind)}) ---")
        for mname, mres in models_out.items():
            extra = ""
            if "gzip_kb" in mres:
                extra = f" | gz={mres['gzip_kb']}KB | p50={mres['latency_ms']['p50_ms']}ms | compile={mres['compile_time_s']}s"
            print(
                f"  {mname:30s}: Acc={100*mres['accuracy']:6.2f}% | MacroF1={mres['macro_f1']:.4f} | "
                f"SelAcc={100*mres['selective_accuracy']:6.2f}% (@{100*mres['abstain_rate']:4.1f}% abs) | "
                f"Brier={mres['brier']:.4f} | ECE={mres['ece']:.4f}{extra}"
            )

    full_report = {
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
        "anti_cheat_and_bundles": audit,
        "total_llm_budget": {
            "total_calls": ledger["total_calls"],
            "actual_cost_usd": ledger["actual_cost_usd"],
            "list_cost_usd": ledger["list_cost_usd"],
            "hard_cap_calls": 15,
            "hard_cap_usd": 0.15,
        },
        "tasks": task_reports,
    }
    (RESULTS_DIR / "c1_blind_benchmark_results.json").write_text(
        json.dumps(full_report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print("\nTotal LLM Budget Ledger:", json.dumps(full_report["total_llm_budget"]))
    print("[ALL EXPERIMENT C1 CHECKS PASSED]")


if __name__ == "__main__":
    main()
