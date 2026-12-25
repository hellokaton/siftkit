#!/usr/bin/env python3
"""
`sift-compile` — One-Click Task-Agnostic Tiny Model Compiler (`<50 KB` Zero-Dep TS, `<1 ms` CPU).

Input:
  - `--spec`: JSON with `{"task_id": "...", "task_spec": "<1-sentence spec>", "labels": [...]}`
  - `--seed`: 30–50 labeled seed examples JSONL (`{"text": "...", "label": "..."}`)
  - `--val`:  Validation examples JSONL (for feature selection, temperature scaling & Split Conformal `q_hat`)
  - `--out`:  Output standalone zero-dependency `.ts` classifier path

Guarantees:
  - ZERO hand-written per-task features! Identical compiler code runs across all tasks/languages.
  - NEVER reads or touches any `blind_test.jsonl`! Verifies `tasks/BLIND_HOLDOUT_LOCK.json` if present.
  - Hard LLM spend & call circuit breaker (`<= 15` calls, `<= $0.15` total across the entire session).
  - Hermetic `node:vm` sandbox validates all LLM-synthesized TypeScript feature functions.
  - Verifies Py<->TS probability parity `< 1e-4`, warm CPU `< 1.0 ms`, and gzipped size `< 50 KB`.
"""

import argparse
import base64
import gzip
import hashlib
import json
import math
import re
import struct
import subprocess
import tempfile
import time
import unicodedata
import os
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import lightgbm as lgb
import numpy as np
from scipy.optimize import minimize
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, f1_score, log_loss
from sklearn.model_selection import StratifiedKFold

ROOT = Path(__file__).resolve().parent.parent
SANDBOX_SCRIPT = ROOT / "sift" / "sandbox_eval.mjs"
LEDGER_PATH = ROOT / "results" / "llm_budget_ledger.json"
LLM_BASE_URL = os.environ.get("SIFT_LLM_BASE_URL", os.environ.get("OPENAI_BASE_URL", "http://127.0.0.1:8000/v1")).rstrip("/")
LLM_API_KEY = os.environ.get("SIFT_LLM_API_KEY", os.environ.get("OPENAI_API_KEY", ""))
DEFAULT_MODEL = os.environ.get("SIFT_LLM_MODEL", "gpt-4.1-mini")

HARD_MAX_LLM_CALLS = 15
HARD_MAX_LLM_USD = 0.15


# ── Deterministic Canonical Tokenizer (100% Bit-Identical in Python & TypeScript!) ─

LATIN_WORD_RE = re.compile(r"[a-z0-9_]{2,24}")
CJK_CHAR_RE = re.compile(r"[\u4e00-\u9fff]")


def extract_canonical_tokens_py(text: str) -> set[str]:
    s = unicodedata.normalize("NFKC", text or "").lower()[:2000]
    feats: set[str] = set()
    words = LATIN_WORD_RE.findall(s)[:256]
    for w in words:
        feats.add("w:" + w)
    for i in range(len(words) - 1):
        feats.add("b:" + words[i] + "_" + words[i + 1])
    # Contiguous CJK bigrams & unigrams
    cjk_run = []
    for ch in s:
        if "\u4e00" <= ch <= "\u9fff":
            cjk_run.append(ch)
        else:
            if len(cjk_run) == 1:
                feats.add("z:" + cjk_run[0])
            elif len(cjk_run) >= 2:
                for j in range(len(cjk_run) - 1):
                    feats.add("z:" + cjk_run[j] + cjk_run[j + 1])
            cjk_run = []
    if len(cjk_run) == 1:
        feats.add("z:" + cjk_run[0])
    elif len(cjk_run) >= 2:
        for j in range(len(cjk_run) - 1):
            feats.add("z:" + cjk_run[j] + cjk_run[j + 1])
    return feats


# ── Global LLM Budget & Call Circuit Breaker ─────────────────────────────────

def load_ledger() -> dict:
    LEDGER_PATH.parent.mkdir(parents=True, exist_ok=True)
    if LEDGER_PATH.exists():
        return json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
    return {"total_calls": 0, "actual_cost_usd": 0.0, "list_cost_usd": 0.0, "calls": []}


def save_ledger(ledger: dict):
    LEDGER_PATH.write_text(json.dumps(ledger, indent=2) + "\n", encoding="utf-8")


def call_llm_json(prompt: str, task_id: str, purpose: str, max_tokens: int = 8192) -> list[dict]:
    ledger = load_ledger()
    if ledger["total_calls"] >= HARD_MAX_LLM_CALLS:
        raise RuntimeError(f"CIRCUIT BREAKER: Reached max LLM calls ({HARD_MAX_LLM_CALLS})")
    if max(ledger["actual_cost_usd"], ledger["list_cost_usd"]) >= HARD_MAX_LLM_USD:
        raise RuntimeError(f"CIRCUIT BREAKER: Reached max LLM spend (${HARD_MAX_LLM_USD})")

    candidate_models = [m.strip() for m in os.environ.get("SIFT_LLM_MODELS", DEFAULT_MODEL).split(",") if m.strip()]
    last_err = None
    body = None
    raw_text = ""
    parsed: list[dict] = []
    dt = 0.0
    used_model = DEFAULT_MODEL

    for attempt, mdl in enumerate(candidate_models):
        payload = {
            "model": mdl,
            "messages": [
                {
                    "role": "system",
                    "content": "You are the offline synthesis backend for sift-compile. Output ONLY newline-delimited JSON objects (JSONL: one compact JSON object per line, no outer prose).",
                },
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.25,
            "max_tokens": max_tokens,
            "stream": True,
            "reasoning": {"effort": "none"},
        }
        t0 = time.perf_counter()
        try:
            req = urllib.request.Request(
                f"{LLM_BASE_URL}/chat/completions",
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json", **({"Authorization": f"Bearer {LLM_API_KEY}"} if LLM_API_KEY else {})},
                method="POST",
            )
            chunks = []
            last_usage = {}
            with urllib.request.urlopen(req, timeout=90) as resp:
                for raw_line in resp:
                    line = raw_line.decode("utf-8", errors="replace").strip()
                    if not line.startswith("data:"):
                        continue
                    data_str = line[5:].strip()
                    if data_str == "[DONE]":
                        break
                    evt = json.loads(data_str)
                    used_model = evt.get("model") or mdl
                    if evt.get("usage"):
                        last_usage = evt["usage"]
                    choices = evt.get("choices") or []
                    if choices:
                        delta = choices[0].get("delta") or choices[0].get("message") or {}
                        if delta.get("content"):
                            chunks.append(delta["content"])
            dt = time.perf_counter() - t0
            raw_text = "".join(chunks).strip()
            parsed = salvage_json_objects(raw_text)
            if len(parsed) < 5:
                raise ValueError(f"Only parsed {len(parsed)} objects from {len(raw_text)} chars")
            body = {"model": used_model, "usage": last_usage}
            break
        except Exception as exc:
            last_err = exc
            print(f"[WARN] LLM attempt {attempt+1} ({mdl}, {purpose}) failed: {exc}; retrying...")
            time.sleep(0.8)

    if body is None:
        raise RuntimeError(f"All LLM attempts failed for {task_id}/{purpose}: {last_err}")

    usage = body.get("usage") or {}
    p_toks = usage.get("prompt_tokens") or max(1, len(prompt) // 4)
    c_toks = usage.get("completion_tokens") or max(1, len(raw_text) // 4)
    actual_cost = float(usage.get("cost") or 0.0)
    list_cost = float((usage.get("opencode") or {}).get("list_cost") or (p_toks * 0.15e-6 + c_toks * 0.60e-6))

    ledger = load_ledger()
    ledger["total_calls"] += 1
    ledger["actual_cost_usd"] = round(ledger["actual_cost_usd"] + actual_cost, 6)
    ledger["list_cost_usd"] = round(ledger["list_cost_usd"] + list_cost, 6)
    ledger["calls"].append({
        "call_num": ledger["total_calls"],
        "task_id": task_id,
        "purpose": purpose,
        "model": body.get("model", used_model),
        "prompt_tokens": p_toks,
        "completion_tokens": c_toks,
        "actual_cost_usd": round(actual_cost, 6),
        "list_cost_usd": round(list_cost, 6),
        "latency_s": round(dt, 2),
    })
    save_ledger(ledger)
    return parsed


def salvage_json_objects(raw: str) -> list[dict]:
    """
    Extracts every complete JSON dict `{...}` from JSONL, JSON arrays, or truncated streams
    using `json.JSONDecoder().raw_decode` — immune to trailing token truncation!
    """
    s = raw.strip()
    m = re.search(r"```(?:json|jsonl)?\s*([\s\S]*?)(?:```|$)", s)
    if m and "{" in m.group(1):
        s = m.group(1)
    decoder = json.JSONDecoder()
    objs: list[dict] = []
    idx = 0
    n = len(s)
    while idx < n:
        brace = s.find("{", idx)
        if brace == -1:
            break
        try:
            obj, end = decoder.raw_decode(s, brace)
            if isinstance(obj, dict):
                # Unpack wrapper dicts like {"features": [...]} or {"new_features": [...], "counterfactuals": [...]}
                unpacked = False
                for k in ("features", "new_features", "examples", "counterfactuals"):
                    if isinstance(obj.get(k), list):
                        for sub in obj[k]:
                            if isinstance(sub, dict):
                                objs.append(sub)
                        unpacked = True
                if not unpacked:
                    objs.append(obj)
            idx = end
        except Exception:
            idx = brace + 1
    return objs


# ── Hermetic Node Sandbox Feature Runner ─────────────────────────────────────

def eval_ts_features_in_sandbox(features: list[dict], texts: list[str]) -> tuple[list[dict], np.ndarray, list[dict]]:
    with tempfile.TemporaryDirectory() as tmpd:
        in_p = Path(tmpd) / "in.json"
        out_p = Path(tmpd) / "out.json"
        in_p.write_text(json.dumps({"features": features, "texts": texts}, ensure_ascii=False), encoding="utf-8")
        subprocess.run(["node", str(SANDBOX_SCRIPT), str(in_p), str(out_p)], check=True, timeout=30)
        res = json.loads(out_p.read_text(encoding="utf-8"))
    valid = res["valid_features"]
    mat = np.array(res["matrix"], dtype=np.float32) if valid else np.zeros((len(texts), 0), dtype=np.float32)
    return valid, mat, res["rejected"]


# ── Prompts for Task-Agnostic Feature & Counterfactual Synthesis ─────────────

def build_feature_synthesis_prompt(task_spec: str, labels: list[str], seeds: list[dict], n_feats: int = 30) -> str:
    seed_preview = []
    for s in seeds[:45]:
        seed_preview.append({"label": s["label"], "text": s["text"][:320]})
    return f"""Task Specification:
{task_spec}

Target Classes ({len(labels)}): {json.dumps(labels, ensure_ascii=False)}

Seed Examples ({len(seed_preview)} labeled items):
{json.dumps(seed_preview, ensure_ascii=False, indent=1)}

Synthesize {n_feats} high-signal, fast, pure JavaScript/TypeScript feature extractor functions `(text) => number` that distinguish these classes on unseen inputs.
Design rules:
1. Return a JSON array of objects: `[{{"name": "snake_case_name", "code": "(text) => ..."}}]`
2. Each `code` MUST be a pure arrow function `(text) => number` (or boolean) using ONLY standard JS `String`, `RegExp`, `Math`, `Array` methods.
3. FORBIDDEN: `import`, `require`, `process`, `fetch`, `eval`, `Function`, `globalThis`, `window`, `constructor`, `prototype`.
4. Cover diverse orthogonal signal families:
   - Structural & formatting geometry (length, line count, punctuation ratios, question marks, code/stacktrace/CLI markers, URL structure/scheme/IP/subdomains/path depth/query params/TLD cues, digits/currency/percentage patterns, capitalization/ALL-CAPS ratio, emoji/bracket headers).
   - Contrastive lexical & regex concept groups for EACH class in {json.dumps(labels)} (broad generalizable patterns & multilingual/bilingual synonyms where appropriate — NEVER memorize specific seed proper nouns or IDs!).
   - Composite interaction ratios (e.g. question cues WITHOUT crash stacktrace, promo/CTA phrases vs technical depth markers, urgent action verbs + link/phone patterns).
Output ONLY the JSON array."""


def build_counterfactual_prompt(task_spec: str, labels: list[str], seeds: list[dict], batch_tag: str, n_items: int = 90) -> str:
    per_cls = max(15, n_items // len(labels))
    seed_preview = [{"label": s["label"], "text": s["text"][:260]} for s in seeds[:36]]
    return f"""Task Specification:
{task_spec}

Target Classes: {json.dumps(labels, ensure_ascii=False)}

Reference Seed Style & Format ({len(seed_preview)} examples):
{json.dumps(seed_preview, ensure_ascii=False, indent=1)}

Batch Focus: {batch_tag}
Generate {per_cls * len(labels)} realistic, diverse synthetic training examples ({per_cls} per class across {json.dumps(labels)}) matching the exact input format/prefixes/languages of the seeds.
Crucial quality rules:
1. Include HARD BOUNDARY & COUNTERFACTUAL near-misses:
   - Examples that contain surface words often associated with class A, while genuinely belonging to class B!
   - Diverse topics, authors/repos/domains, lengths (short terse inputs AND multi-sentence detailed inputs), and realistic noise.
2. NEVER copy seed examples verbatim; invent fresh realistic entities/scenarios.
3. Return ONLY a valid JSON array: `[{{"label": "<one of {labels}>", "text": "..."}}]`."""


def build_refinement_prompt(
    task_spec: str,
    labels: list[str],
    existing_feat_names: list[str],
    val_errors: list[dict],
) -> str:
    return f"""Task Specification:
{task_spec}
Target Classes: {json.dumps(labels, ensure_ascii=False)}
Existing feature names: {json.dumps(existing_feat_names)}

Our Round-1 model made the following validation errors (true_label vs predicted_label):
{json.dumps(val_errors[:12], ensure_ascii=False, indent=1)}

Return a JSON object `{{"new_features": [...], "counterfactuals": [...]}}` with:
1. `"new_features"`: 12 NEW pure JS arrow functions `[{{"name": "refine_...", "code": "(text) => ..."}}]` specifically engineered to separate these confused class pairs using general structural/semantic patterns (NO imports/globals/prototype, NO hardcoded validation strings!).
2. `"counterfactuals"`: 48 targeted hard-boundary training examples `[{{"label": "...", "text": "..."}}]` balanced across the confused classes to correct these decision boundaries.
Output ONLY valid JSON."""


# ── Distilled Canonical N-Gram Log-Odds Sketch (Zero Hand-Written Features!) ──

def fit_distilled_ngram_sketch(
    train_texts: list[str],
    y_train: np.ndarray,
    sample_weights: np.ndarray,
    n_classes: int,
    max_vocab: int = 240,
) -> tuple[dict[str, list[float]], list[float], np.ndarray]:
    """
    Fits an L2-regularized LogisticRegression over canonical binary n-grams strictly on `train` (seed + synthetic),
    prunes to the top `max_vocab` highest-weight tokens, and returns:
      - `vocab_weights`: `{token: [w_c0, ...]}` (for `K=2`, `[w]` single scalar log-odds!)
      - `intercept`: `[b_0, ...]`
      - `oof_sketch`: `(N_train, n_sketch_cols)` out-of-fold linear log-odds so GBDT never overfits sketch scores!
    """
    doc_tokens = [extract_canonical_tokens_py(t) for t in train_texts]
    df_counts = Counter(tok for s in doc_tokens for tok in s)
    # Keep tokens appearing at least twice
    cand_vocab = sorted([tok for tok, c in df_counts.items() if c >= 2])
    n_cols = 1 if n_classes == 2 else n_classes
    if len(cand_vocab) < 5:
        return {}, [0.0] * n_cols, np.zeros((len(train_texts), n_cols), dtype=np.float32)

    tok_to_idx = {t: i for i, t in enumerate(cand_vocab)}
    X_full = np.zeros((len(train_texts), len(cand_vocab)), dtype=np.float32)
    for i, s in enumerate(doc_tokens):
        for tok in s:
            j = tok_to_idx.get(tok)
            if j is not None:
                X_full[i, j] = 1.0

    clf_full = LogisticRegression(C=1.2, max_iter=400, random_state=42)
    clf_full.fit(X_full, y_train, sample_weight=sample_weights)

    if n_classes == 2:
        importance = np.abs(clf_full.coef_[0])
    else:
        importance = np.max(np.abs(clf_full.coef_), axis=0)

    top_idx = np.argsort(importance)[::-1][:max_vocab]
    top_idx = sorted(int(i) for i in top_idx if importance[i] > 1e-3)
    if not top_idx:
        return {}, [0.0] * n_cols, np.zeros((len(train_texts), n_cols), dtype=np.float32)

    pruned_vocab = [cand_vocab[i] for i in top_idx]
    X_pruned = X_full[:, top_idx]

    # Refit cleanly on pruned vocabulary + compute 5-fold Stratified OOF sketch scores
    oof_sketch = np.zeros((len(train_texts), n_cols), dtype=np.float32)
    min_cls_count = int(np.min(np.bincount(y_train)))
    n_splits = min(5, max(2, min_cls_count))
    skf = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=42)
    for tr_i, ho_i in skf.split(X_pruned, y_train):
        sub_clf = LogisticRegression(C=1.0, max_iter=400, random_state=42)
        sub_clf.fit(X_pruned[tr_i], y_train[tr_i], sample_weight=sample_weights[tr_i])
        dec = sub_clf.decision_function(X_pruned[ho_i])
        oof_sketch[ho_i] = dec.reshape(-1, 1) if n_classes == 2 else dec

    final_clf = LogisticRegression(C=1.0, max_iter=400, random_state=42)
    final_clf.fit(X_pruned, y_train, sample_weight=sample_weights)

    vocab_weights: dict[str, list[float]] = {}
    if n_classes == 2:
        intercept = [round(float(final_clf.intercept_[0]), 5)]
        for col_i, tok in enumerate(pruned_vocab):
            vocab_weights[tok] = [round(float(final_clf.coef_[0, col_i]), 5)]
    else:
        intercept = [round(float(x), 5) for x in final_clf.intercept_]
        for col_i, tok in enumerate(pruned_vocab):
            vocab_weights[tok] = [round(float(final_clf.coef_[c, col_i]), 5) for c in range(n_classes)]

    return vocab_weights, intercept, oof_sketch


def eval_sketch_py(texts: list[str], vocab_weights: dict[str, list[float]], intercept: list[float]) -> np.ndarray:
    n_cols = len(intercept)
    out = np.zeros((len(texts), n_cols), dtype=np.float32)
    for i, t in enumerate(texts):
        acc = list(intercept)
        for tok in extract_canonical_tokens_py(t):
            w = vocab_weights.get(tok)
            if w is not None:
                for c in range(n_cols):
                    acc[c] += w[c]
        out[i] = acc
    return out


# ── Calibration & Split Conformal Abstention (Strictly on `val`) ─────────────

def softmax_np(logits: np.ndarray) -> np.ndarray:
    z = logits - np.max(logits, axis=1, keepdims=True)
    e = np.exp(np.clip(z, -30.0, 30.0))
    return e / np.sum(e, axis=1, keepdims=True)


def calibrate_on_val(raw_val_margins: np.ndarray, y_val: np.ndarray, n_classes: int) -> tuple[float, float, np.ndarray]:
    if n_classes == 2:
        m = raw_val_margins.reshape(-1)

        def nll_bin(params):
            a, b = params
            z = a * m + b
            return float(np.mean(np.logaddexp(0.0, z) - y_val * z)) + 1e-2 * ((a - 1.0) ** 2 + b ** 2)

        res = minimize(nll_bin, x0=np.array([1.0, 0.0]), method="BFGS")
        a = round(max(0.25, min(3.5, float(res.x[0]))), 5)
        b = round(max(-3.0, min(3.0, float(res.x[1]))), 5)
        p1 = 1.0 / (1.0 + np.exp(-np.clip(a * m + b, -30.0, 30.0)))
        probs = np.stack([1.0 - p1, p1], axis=1)
        return a, b, probs
    else:
        def nll_mc(params):
            inv_t = params[0]
            p = softmax_np(raw_val_margins * inv_t)
            eps = 1e-12
            ll = -np.mean(np.log(np.clip(p[np.arange(len(y_val)), y_val], eps, 1.0)))
            return float(ll) + 1e-2 * ((inv_t - 1.0) ** 2)

        res = minimize(nll_mc, x0=np.array([1.0]), bounds=[(0.25, 3.5)], method="L-BFGS-B")
        inv_t = round(float(res.x[0]), 5)
        probs = softmax_np(raw_val_margins * inv_t)
        return inv_t, 0.0, probs


def compute_split_conformal_qhat(val_probs: np.ndarray, y_val: np.ndarray, alpha: float = 0.12) -> tuple[float, float]:
    """
    Textbook finite-sample Split Conformal Prediction on `val`:
      Non-conformity score s_i = 1 - p(y_i | x_i).
      q_hat = ceil((n + 1) * (1 - alpha)) / n empirical quantile of {s_i}.
    Also computes selective top-1 confidence floor `conf_floor` targeting ~15% val abstention
    so ambiguous low-margin predictions cleanly trigger `abstain: true`!
    """
    n = len(y_val)
    true_p = val_probs[np.arange(n), y_val]
    scores = np.sort(1.0 - true_p)
    rank_idx = min(n - 1, max(0, math.ceil((n + 1) * (1.0 - alpha)) - 1))
    q_hat = round(float(scores[rank_idx]), 5)

    max_p = np.max(val_probs, axis=1)
    # 15th percentile of max_p on val -> abstains on the ~15% most uncertain gray-zone items!
    conf_floor = round(float(np.quantile(max_p, 0.15)), 5)
    conf_floor = max(0.52 if val_probs.shape[1] == 2 else 0.42, min(0.82, conf_floor))
    return q_hat, conf_floor


# ── Binary Float32 Tree Packer & Zero-Dep TypeScript Emitter ─────────────────

def pack_trees_binary(booster: lgb.Booster, n_classes: int) -> str:
    dump = booster.dump_model()
    trees = dump["tree_info"]
    roots = []
    nodes = []

    for t in trees:
        roots.append(len(nodes))

        def visit(nd: dict):
            cur = len(nodes)
            if "leaf_value" in nd:
                nodes.append(("leaf", float(nd["leaf_value"])))
                return
            nodes.append(None)
            visit(nd["left_child"])
            r_idx = len(nodes)
            visit(nd["right_child"])
            thr = float(nd["threshold"])
            if 0.0 < thr < 1e-6:
                thr = 1e-6
            feat = int(nd["split_feature"])
            assert 0 <= feat < 250
            nodes[cur] = ("split", feat, thr, r_idx)

        visit(t["tree_structure"])

    buf = bytearray()
    buf.extend(struct.pack("<BHH", n_classes, len(roots), len(nodes)))
    for r in roots:
        buf.extend(struct.pack("<H", r))
    for nd in nodes:
        if nd[0] == "leaf":
            buf.extend(struct.pack("<Bf", 255, nd[1]))
        else:
            _, feat, thr, r_idx = nd
            buf.extend(struct.pack("<BfH", feat, thr, r_idx))
    return base64.b64encode(bytes(buf)).decode("ascii")


def emit_standalone_ts(
    out_path: Path,
    task_id: str,
    task_spec: str,
    labels: list[str],
    selected_ts_feats: list[dict],
    vocab_weights: dict[str, list[float]],
    sketch_intercept: list[float],
    packed_b64: str,
    cal_a: float,
    cal_b: float,
    q_hat: float,
    conf_floor: float,
    include_sketch: bool = True,
) -> dict:
    feat_entries = ",\n  ".join(f"/* {i}: {f['name']} */ {f['js_code']}" for i, f in enumerate(selected_ts_feats))
    labels_json = json.dumps(labels, ensure_ascii=False)
    vocab_json = json.dumps(vocab_weights if include_sketch else {}, ensure_ascii=False, separators=(",", ":"))
    intercept_json = json.dumps(sketch_intercept if include_sketch else [], separators=(",", ":"))

    ts_code = f'''// ============================================================================
// AUTO-COMPILED ZERO-DEPENDENCY TINY CLASSIFIER (`sift-compile` v1.0.0)
// Task ID:   {task_id}
// Task Spec: {task_spec.replace(chr(10), " ")}
// Classes:   {labels_json}
// Features:  {len(selected_ts_feats)} LLM-synthesized TS features + {len(sketch_intercept) if include_sketch else 0} distilled n-gram log-odds
// Runtime:   0 dependencies, <50 KB gzipped, <1 ms CPU, Split Conformal Abstention
// ============================================================================

export type ClassLabel = {" | ".join(json.dumps(l, ensure_ascii=False) for l in labels)};

export interface SiftPrediction {{
  label: ClassLabel;
  labelIndex: number;
  probabilities: Record<string, number>;
  confidence: number;
  predictionSet: ClassLabel[];
  abstain: boolean;
  features?: number[];
}}

export const LABELS: readonly ClassLabel[] = {labels_json} as const;
export const CONFORMAL_QHAT = {q_hat};
export const CONFIDENCE_FLOOR = {conf_floor};
const CAL_A = {cal_a};
const CAL_B = {cal_b};
const USE_SKETCH = {"true" if include_sketch else "false"};

const TS_FEATURES: ReadonlyArray<(text: string) => number | boolean> = [
  {feat_entries}
];

const SKETCH_INTERCEPT: readonly number[] = {intercept_json};
const SKETCH_VOCAB: Readonly<Record<string, readonly number[]>> = {vocab_json};

function extractCanonicalTokens(rawText: string): Set<string> {{
  const s = String(rawText || "").normalize("NFKC").toLowerCase().slice(0, 2000);
  const feats = new Set<string>();
  const words = (s.match(/[a-z0-9_]{{2,24}}/g) || []).slice(0, 256);
  for (let i = 0; i < words.length; i++) {{
    feats.add("w:" + words[i]!);
    if (i + 1 < words.length) feats.add("b:" + words[i]! + "_" + words[i + 1]!);
  }}
  let run = "";
  for (let i = 0; i < s.length; i++) {{
    const code = s.charCodeAt(i);
    if (code >= 0x4e00 && code <= 0x9fff) {{
      run += s[i]!;
    }} else if (run.length > 0) {{
      if (run.length === 1) feats.add("z:" + run);
      else for (let j = 0; j < run.length - 1; j++) feats.add("z:" + run.slice(j, j + 2));
      run = "";
    }}
  }}
  if (run.length === 1) feats.add("z:" + run);
  else if (run.length >= 2) {{
    for (let j = 0; j < run.length - 1; j++) feats.add("z:" + run.slice(j, j + 2));
  }}
  return feats;
}}

const PACKED_TREES_B64 = "{packed_b64}";

const UNPACKED = (() => {{
  const bin = atob(PACKED_TREES_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  let pos = 0;
  const nClasses = bytes[pos++]!;
  const nTrees = view.getUint16(pos, true); pos += 2;
  const nNodes = view.getUint16(pos, true); pos += 2;
  const roots = new Uint16Array(nTrees);
  for (let t = 0; t < nTrees; t++) {{ roots[t] = view.getUint16(pos, true); pos += 2; }}
  const feat = new Uint8Array(nNodes);
  const right = new Uint16Array(nNodes);
  const vals = new Float32Array(nNodes);
  for (let i = 0; i < nNodes; i++) {{
    const f = bytes[pos++]!;
    feat[i] = f;
    vals[i] = view.getFloat32(pos, true); pos += 4;
    if (f !== 255) {{ right[i] = view.getUint16(pos, true); pos += 2; }}
  }}
  return {{ nClasses, nTrees, roots, feat, right, vals }};
}})();

export function extractFeatures(text: string): number[] {{
  const s = String(text ?? "");
  const x = new Array<number>(TS_FEATURES.length + (USE_SKETCH ? SKETCH_INTERCEPT.length : 0));
  for (let i = 0; i < TS_FEATURES.length; i++) {{
    let v = 0;
    try {{
      const raw = TS_FEATURES[i]!(s);
      v = typeof raw === "boolean" ? (raw ? 1 : 0) : Number(raw);
      if (!Number.isFinite(v)) v = 0;
      else if (v > 1e6) v = 1e6;
      else if (v < -1e6) v = -1e6;
    }} catch {{
      v = 0;
    }}
    x[i] = v;
  }}
  if (USE_SKETCH) {{
    const acc = [...SKETCH_INTERCEPT];
    for (const tok of extractCanonicalTokens(s)) {{
      const w = Object.prototype.hasOwnProperty.call(SKETCH_VOCAB, tok) ? SKETCH_VOCAB[tok]! : undefined;
      if (w) {{
        for (let c = 0; c < acc.length; c++) acc[c]! += w[c]!;
      }}
    }}
    for (let c = 0; c < acc.length; c++) x[TS_FEATURES.length + c] = acc[c]!;
  }}
  return x;
}}

export function predict(text: string, includeFeatures = false): SiftPrediction {{
  const x = extractFeatures(text);
  const {{ nClasses, nTrees, roots, feat, right, vals }} = UNPACKED;
  let probs: number[];

  if (nClasses === 2) {{
    let margin = 0;
    for (let t = 0; t < nTrees; t++) {{
      let idx = roots[t]!;
      while (feat[idx] !== 255) {{
        idx = (x[feat[idx]!] ?? 0) <= vals[idx]! ? idx + 1 : right[idx]!;
      }}
      margin += vals[idx]!;
    }}
    const z = Math.max(-30, Math.min(30, CAL_A * margin + CAL_B));
    const p1 = 1 / (1 + Math.exp(-z));
    probs = [1 - p1, p1];
  }} else {{
    const margins = new Float64Array(nClasses);
    for (let t = 0; t < nTrees; t++) {{
      let idx = roots[t]!;
      while (feat[idx] !== 255) {{
        idx = (x[feat[idx]!] ?? 0) <= vals[idx]! ? idx + 1 : right[idx]!;
      }}
      margins[t % nClasses]! += vals[idx]! * CAL_A;
    }}
    let maxM = margins[0]!;
    for (let c = 1; c < nClasses; c++) if (margins[c]! > maxM) maxM = margins[c]!;
    let sumExp = 0;
    probs = new Array<number>(nClasses);
    for (let c = 0; c < nClasses; c++) {{
      const e = Math.exp(Math.max(-30, Math.min(30, margins[c]! - maxM)));
      probs[c] = e;
      sumExp += e;
    }}
    for (let c = 0; c < nClasses; c++) probs[c]! /= sumExp;
  }}

  let bestIdx = 0;
  for (let c = 1; c < LABELS.length; c++) {{
    if (probs[c]! > probs[bestIdx]!) bestIdx = c;
  }}
  const confidence = probs[bestIdx]!;
  const conformalMinProb = 1 - CONFORMAL_QHAT;
  const predictionSet: ClassLabel[] = [];
  for (let c = 0; c < LABELS.length; c++) {{
    if (probs[c]! >= conformalMinProb) predictionSet.push(LABELS[c]!);
  }}
  // Abstain if Split Conformal set is empty or multi-label ambiguous (|C(x)| != 1) OR confidence < calibrated gray-zone floor
  const abstain = predictionSet.length !== 1 || confidence < CONFIDENCE_FLOOR;

  const probMap: Record<string, number> = {{}};
  for (let c = 0; c < LABELS.length; c++) {{
    probMap[LABELS[c]!] = Number(probs[c]!.toFixed(6));
  }}

  const res: SiftPrediction = {{
    label: LABELS[bestIdx]!,
    labelIndex: bestIdx,
    probabilities: probMap,
    confidence: Number(confidence.toFixed(6)),
    predictionSet,
    abstain,
  }};
  if (includeFeatures) res.features = x;
  return res;
}}

export function predictBatch(texts: readonly string[]): SiftPrediction[] {{
  return texts.map((t) => predict(t));
}}

export default {{ predict, predictBatch, extractFeatures, LABELS, CONFORMAL_QHAT, CONFIDENCE_FLOOR }};
'''
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(ts_code, encoding="utf-8")
    raw_b = out_path.read_bytes()
    gz_b = gzip.compress(raw_b, compresslevel=9)
    info = {
        "raw_bytes": len(raw_b),
        "raw_kb": round(len(raw_b) / 1024.0, 2),
        "gzip_bytes": len(gz_b),
        "gzip_kb": round(len(gz_b) / 1024.0, 2),
        "under_50kb_gzip": len(gz_b) < 50 * 1024,
    }
    assert info["under_50kb_gzip"], f"Exceeded 50 KB gzip budget: {info['gzip_kb']} KB"
    return info


def verify_ts_parity_and_speed(ts_path: Path, val_texts: list[str], py_val_probs: np.ndarray, labels: list[str]) -> dict:
    with tempfile.TemporaryDirectory() as tmpd:
        in_p = Path(tmpd) / "val_texts.json"
        out_p = Path(tmpd) / "ts_out.json"
        runner_p = Path(tmpd) / "check.mjs"
        in_p.write_text(json.dumps(val_texts, ensure_ascii=False), encoding="utf-8")
        runner_p.write_text(
            f'''import fs from "node:fs";
import {{ performance }} from "node:perf_hooks";
import {{ predict }} from {json.dumps(str(ts_path.resolve()))};
const texts = JSON.parse(fs.readFileSync({json.dumps(str(in_p))}, "utf8"));
for (let w = 0; w < Math.min(32, texts.length); w++) predict(texts[w]);
const probs = texts.map((t) => {{
  const r = predict(t);
  return {json.dumps(labels)}.map((k) => r.probabilities[k]);
}});
const times = [];
for (let pass = 0; pass < 5; pass++) {{
  for (const t of texts) {{
    const t0 = performance.now();
    predict(t);
    times.push(performance.now() - t0);
  }}
}}
times.sort((a, b) => a - b);
const p50 = times[Math.floor(times.length * 0.5)];
const p95 = times[Math.floor(times.length * 0.95)];
fs.writeFileSync({json.dumps(str(out_p))}, JSON.stringify({{ probs, p50_ms: +p50.toFixed(4), p95_ms: +p95.toFixed(4), samples: times.length }}));
''',
            encoding="utf-8",
        )
        subprocess.run(["node", str(runner_p)], check=True, timeout=20)
        res = json.loads(out_p.read_text(encoding="utf-8"))

    ts_probs = np.array(res["probs"], dtype=np.float64)
    max_diff = float(np.max(np.abs(ts_probs - py_val_probs)))
    assert max_diff < 1e-4, f"Py<->TS parity diff too high: {max_diff}"
    assert res["p50_ms"] < 1.0, f"Warm CPU p50 >= 1.0 ms: {res['p50_ms']} ms"
    return {"max_prob_diff": round(max_diff, 7), "warm_p50_ms": res["p50_ms"], "warm_p95_ms": res["p95_ms"]}


# ── Main End-to-End Task-Agnostic Compiler Pipeline ──────────────────────────

def compile_task(spec_path: Path, seed_path: Path, val_path: Path, out_ts_path: Path) -> dict:
    t_start = time.perf_counter()

    # Verify global blind holdout lock if present (NEVER read blind_test.jsonl!)
    lock_file = ROOT / "tasks" / "BLIND_HOLDOUT_LOCK.json"
    if lock_file.exists():
        lock = json.loads(lock_file.read_text(encoding="utf-8"))
        for tname, tinfo in lock["tasks"].items():
            bp = ROOT / "tasks" / tname / "blind_test.jsonl"
            if bp.exists():
                assert hashlib.sha256(bp.read_bytes()).hexdigest() == tinfo["blind_sha256"], f"Lock violation on {bp}!"

    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    task_id = spec["task_id"]
    task_spec = spec["task_spec"]
    labels = list(spec["labels"])
    label_to_idx = {l: i for i, l in enumerate(labels)}
    n_classes = len(labels)

    seeds = [json.loads(l) for l in seed_path.open(encoding="utf-8") if l.strip()]
    vals = [json.loads(l) for l in val_path.open(encoding="utf-8") if l.strip()]

    ledger_before = load_ledger()

    # 1. Round 1 Offline LLM Synthesis (Strictly from `task_spec + seeds` ONLY — 0 val, 0 blind!)
    print(f"[{task_id}] Synthesizing TS features & hard counterfactuals from {len(seeds)} seeds...")
    raw_feats_r1 = call_llm_json(
        build_feature_synthesis_prompt(task_spec, labels, seeds, n_feats=28),
        task_id=task_id,
        purpose="round1_feature_synthesis",
        max_tokens=6000,
    )
    feat_list_r1 = [x for x in raw_feats_r1 if isinstance(x, dict) and ("code" in x or "expr" in x)]

    cf_batch_1 = call_llm_json(
        build_counterfactual_prompt(
            task_spec, labels, seeds,
            batch_tag="Diverse realistic domain scenarios (concise 1-3 sentence texts) covering varied phrasing and sub-topics across all classes",
            n_items=84,
        ),
        task_id=task_id,
        purpose="round1_counterfactuals_a",
        max_tokens=7500,
    )
    cf_batch_2 = call_llm_json(
        build_counterfactual_prompt(
            task_spec, labels, seeds,
            batch_tag="Hard-boundary near-miss counterfactuals (concise 1-3 sentence inputs with deceptive surface keywords of another class)",
            n_items=84,
        ),
        task_id=task_id,
        purpose="round1_counterfactuals_b",
        max_tokens=7500,
    )

    def clean_synth_rows(raw_obj) -> list[dict]:
        items = raw_obj if isinstance(raw_obj, list) else (raw_obj.get("examples") or raw_obj.get("counterfactuals") or [])
        out = []
        for it in items:
            if not isinstance(it, dict):
                continue
            lbl = str(it.get("label") or "").strip()
            txt = str(it.get("text") or "").strip()
            if lbl in label_to_idx and len(txt) >= 10:
                out.append({"text": txt, "label": lbl})
        return out

    synth_rows = clean_synth_rows(cf_batch_1) + clean_synth_rows(cf_batch_2)
    print(f"[{task_id}] Round 1 synthesized {len(feat_list_r1)} candidate TS features & {len(synth_rows)} counterfactual examples.")

    def fit_candidate(cand_feats: list[dict], cand_synth: list[dict], include_sketch: bool = True):
        train_texts = [r["text"] for r in seeds] + [r["text"] for r in cand_synth]
        y_train = np.array([label_to_idx[r["label"]] for r in seeds] + [label_to_idx[r["label"]] for r in cand_synth], dtype=np.int32)
        # Real seeds get 2.5x weight; LLM counterfactuals get 1.0x weight
        w_train = np.array([2.5] * len(seeds) + [1.0] * len(cand_synth), dtype=np.float32)

        val_texts = [r["text"] for r in vals]
        y_val = np.array([label_to_idx[r["label"]] for r in vals], dtype=np.int32)

        valid_f, X_ts_all, rejected_f = eval_ts_features_in_sandbox(cand_feats, train_texts + val_texts)
        X_ts_tr = X_ts_all[: len(train_texts)]
        X_ts_va = X_ts_all[len(train_texts) :]

        # Drop zero-variance or near-duplicate (corr > 0.995) TS features on train
        keep_indices = []
        for j in range(X_ts_tr.shape[1]):
            col = X_ts_tr[:, j]
            if float(np.std(col)) < 1e-5:
                continue
            dup = False
            for k in keep_indices:
                c = np.corrcoef(col, X_ts_tr[:, k])[0, 1]
                if np.isfinite(c) and abs(c) > 0.995:
                    dup = True
                    break
            if not dup:
                keep_indices.append(j)

        valid_f = [valid_f[j] for j in keep_indices]
        X_ts_tr = X_ts_tr[:, keep_indices] if keep_indices else np.zeros((len(train_texts), 0), dtype=np.float32)
        X_ts_va = X_ts_va[:, keep_indices] if keep_indices else np.zeros((len(val_texts), 0), dtype=np.float32)

        if include_sketch:
            vocab_w, intercept, oof_sk_tr = fit_distilled_ngram_sketch(train_texts, y_train, w_train, n_classes, max_vocab=220)
            va_sk = eval_sketch_py(val_texts, vocab_w, intercept)
            X_tr_full = np.hstack([X_ts_tr, oof_sk_tr])
            X_va_full = np.hstack([X_ts_va, va_sk])
        else:
            vocab_w, intercept = {}, []
            X_tr_full = X_ts_tr
            X_va_full = X_ts_va

        lgb_params = {
            "objective": "binary" if n_classes == 2 else "multiclass",
            "metric": "binary_logloss" if n_classes == 2 else "multi_logloss",
            "learning_rate": 0.08,
            "num_leaves": 7,
            "max_depth": 3,
            "min_child_samples": max(5, min(14, len(train_texts) // 16)),
            "subsample": 0.85,
            "subsample_freq": 1,
            "colsample_bytree": 0.85,
            "reg_lambda": 3.0,
            "reg_alpha": 0.3,
            "num_threads": 4,
            "verbose": -1,
            "seed": 42,
            "deterministic": True,
        }
        if n_classes > 2:
            lgb_params["num_class"] = n_classes

        # Choose tree count (<= 38) via 5-fold CV on train + early stopping check on val
        dtr = lgb.Dataset(X_tr_full, label=y_train, weight=w_train)
        dva = lgb.Dataset(X_va_full, label=y_val, reference=dtr)
        bst_init = lgb.train(
            lgb_params,
            dtr,
            num_boost_round=38,
            valid_sets=[dva],
            callbacks=[lgb.early_stopping(10, verbose=False)],
        )
        best_it = max(12, min(38, bst_init.best_iteration or 30))

        # Prune zero-gain TS features and refit clean compact model (`<= 28` TS features!)
        gains = bst_init.feature_importance(importance_type="gain")
        n_ts = len(valid_f)
        ts_gains = gains[:n_ts]
        ranked_ts = sorted(range(n_ts), key=lambda idx: ts_gains[idx], reverse=True)
        selected_ts_idx = sorted([idx for idx in ranked_ts[:26] if ts_gains[idx] > 0.0] or ranked_ts[: min(12, n_ts)])

        pruned_f = [valid_f[i] for i in selected_ts_idx]
        if include_sketch:
            n_sk = len(intercept)
            sk_cols = list(range(n_ts, n_ts + n_sk))
            col_sel = selected_ts_idx + sk_cols
        else:
            col_sel = selected_ts_idx

        X_tr_sel = X_tr_full[:, col_sel]
        X_va_sel = X_va_full[:, col_sel]

        final_bst = lgb.train(
            lgb_params,
            lgb.Dataset(X_tr_sel, label=y_train, weight=w_train),
            num_boost_round=best_it,
        )
        raw_va = final_bst.predict(X_va_sel, raw_score=True)
        cal_a, cal_b, va_probs = calibrate_on_val(raw_va, y_val, n_classes)
        va_preds = np.argmax(va_probs, axis=1)
        va_f1 = float(f1_score(y_val, va_preds, average="macro"))
        va_ll = float(log_loss(y_val, va_probs, labels=list(range(n_classes))))

        return {
            "bst": final_bst,
            "selected_ts_feats": pruned_f,
            "rejected_count": len(rejected_f),
            "vocab_weights": vocab_w,
            "sketch_intercept": intercept,
            "cal_a": cal_a,
            "cal_b": cal_b,
            "va_probs": va_probs,
            "va_preds": va_preds,
            "y_val": y_val,
            "val_texts": val_texts,
            "va_macro_f1": va_f1,
            "va_logloss": va_ll,
            "n_synth": len(cand_synth),
        }

    r1_model = fit_candidate(feat_list_r1, synth_rows, include_sketch=True)
    print(f"[{task_id}] Round 1 Val Macro-F1={r1_model['va_macro_f1']:.4f}, LogLoss={r1_model['va_logloss']:.4f} (kept {len(r1_model['selected_ts_feats'])} TS features)")

    best_model = r1_model

    # 2. Auto-Refine Round 2 (Strictly using `val` misclassifications ONLY when Val Macro-F1 < 0.96!)
    if r1_model["va_macro_f1"] < 0.96:
        val_errors = []
        for idx, (yt, yp) in enumerate(zip(r1_model["y_val"], r1_model["va_preds"])):
            if yt != yp:
                val_errors.append({
                    "true_label": labels[int(yt)],
                    "predicted_label": labels[int(yp)],
                    "confidence": round(float(np.max(r1_model["va_probs"][idx])), 3),
                    "text": vals[idx]["text"][:280],
                })
        if val_errors:
            print(f"[{task_id}] Running Auto-Refine Round 2 on {len(val_errors)} val errors...")
            ref_objs = call_llm_json(
                build_refinement_prompt(
                    task_spec,
                    labels,
                    [f["name"] for f in r1_model["selected_ts_feats"]],
                    val_errors,
                ),
                task_id=task_id,
                purpose="round2_val_error_refinement",
                max_tokens=7000,
            )
            new_feats = [x for x in ref_objs if isinstance(x, dict) and ("code" in x or "expr" in x)]
            new_cfs = clean_synth_rows([x for x in ref_objs if isinstance(x, dict) and "label" in x and "text" in x])
            combined_feats = feat_list_r1 + new_feats
            combined_synth = synth_rows + new_cfs
            r2_model = fit_candidate(combined_feats, combined_synth, include_sketch=True)
            print(f"[{task_id}] Round 2 Val Macro-F1={r2_model['va_macro_f1']:.4f}, LogLoss={r2_model['va_logloss']:.4f}")
            if (r2_model["va_macro_f1"] > r1_model["va_macro_f1"] + 1e-4) or (
                abs(r2_model["va_macro_f1"] - r1_model["va_macro_f1"]) <= 1e-4 and r2_model["va_logloss"] < r1_model["va_logloss"]
            ):
                best_model = r2_model
                print(f"[{task_id}] Selected Round 2 refined model on val!")

    # Also fit TS-Features-Only ablation model (no lexical sketch) on the exact same features + counterfactuals!
    ablation_ts_only = fit_candidate(
        feat_list_r1 + (new_feats if "new_feats" in locals() else []),
        synth_rows + (new_cfs if "new_cfs" in locals() else []),
        include_sketch=False,
    )
    ts_only_path = out_ts_path.with_name(out_ts_path.stem + ".ts_only_ablation.ts")
    q_ts, cf_ts = compute_split_conformal_qhat(ablation_ts_only["va_probs"], ablation_ts_only["y_val"])
    emit_standalone_ts(
        ts_only_path,
        task_id + "_ts_only",
        task_spec,
        labels,
        ablation_ts_only["selected_ts_feats"],
        {},
        [],
        pack_trees_binary(ablation_ts_only["bst"], n_classes),
        ablation_ts_only["cal_a"],
        ablation_ts_only["cal_b"],
        q_ts,
        cf_ts,
        include_sketch=False,
    )

    # 3. Fit Split Conformal `q_hat` & Emit Final Standalone `<50 KB` `.ts` Classifier
    q_hat, conf_floor = compute_split_conformal_qhat(best_model["va_probs"], best_model["y_val"], alpha=0.12)
    packed_b64 = pack_trees_binary(best_model["bst"], n_classes)
    bundle_info = emit_standalone_ts(
        out_ts_path,
        task_id,
        task_spec,
        labels,
        best_model["selected_ts_feats"],
        best_model["vocab_weights"],
        best_model["sketch_intercept"],
        packed_b64,
        best_model["cal_a"],
        best_model["cal_b"],
        q_hat,
        conf_floor,
        include_sketch=True,
    )

    parity_info = verify_ts_parity_and_speed(
        out_ts_path,
        best_model["val_texts"],
        best_model["va_probs"],
        labels,
    )

    compile_seconds = round(time.perf_counter() - t_start, 2)
    ledger_after = load_ledger()
    task_calls = [c for c in ledger_after["calls"][len(ledger_before["calls"]) :]]
    task_actual_usd = round(sum(c["actual_cost_usd"] for c in task_calls), 6)
    task_list_usd = round(sum(c["list_cost_usd"] for c in task_calls), 6)

    summary = {
        "task_id": task_id,
        "task_spec": task_spec,
        "labels": labels,
        "compiled_at": datetime.now(timezone.utc).isoformat(),
        "compile_time_s": compile_seconds,
        "n_seeds": len(seeds),
        "n_val": len(vals),
        "n_llm_counterfactuals": best_model["n_synth"],
        "n_selected_ts_features": len(best_model["selected_ts_feats"]),
        "selected_ts_feature_names": [f["name"] for f in best_model["selected_ts_feats"]],
        "n_distilled_ngrams": len(best_model["vocab_weights"]),
        "n_trees": best_model["bst"].num_trees(),
        "calibration": {"cal_a": best_model["cal_a"], "cal_b": best_model["cal_b"]},
        "conformal": {"alpha": 0.12, "q_hat": q_hat, "confidence_floor": conf_floor},
        "val_metrics": {
            "macro_f1": round(best_model["va_macro_f1"], 4),
            "logloss": round(best_model["va_logloss"], 4),
            "ts_features_only_val_macro_f1": round(ablation_ts_only["va_macro_f1"], 4),
        },
        "bundle": bundle_info,
        "parity_and_speed": parity_info,
        "llm_usage": {
            "calls": len(task_calls),
            "actual_cost_usd": task_actual_usd,
            "list_cost_usd": task_list_usd,
        },
        "out_ts": str(out_ts_path),
    }

    # Emit 1-Page Model Card Markdown
    card_path = out_ts_path.with_suffix(".MODEL_CARD.md")
    feat_bullets = "\n".join(f"- `{f['name']}`: `{f['js_code'][:110]}`" for f in best_model["selected_ts_feats"][:12])
    card_md = f"""# Model Card: `{task_id}` (Compiled by `sift-compile` v1.0.0)

- **Task Spec:** {task_spec}
- **Classes (`{len(labels)}`):** `{", ".join(labels)}`
- **Training Inputs:** `{len(seeds)}` human seeds + `{best_model['n_synth']}` offline LLM hard-counterfactuals (`{len(vals)}` val items)
- **Compiled Artifact:** `{out_ts_path.name}` (**`{bundle_info['gzip_kb']} KB` gzipped** / `{bundle_info['raw_kb']} KB` raw, **`0` runtime dependencies**)
- **Warm CPU Latency:** **`p50 = {parity_info['warm_p50_ms']} ms`** / `p95 = {parity_info['warm_p95_ms']} ms` (`Py↔TS max diff = {parity_info['max_prob_diff']}`)
- **Compile Time & Offline LLM Spend:** `{compile_seconds}s` · `{len(task_calls)}` calls · **`${task_actual_usd:.4f}` actual (`${task_list_usd:.4f}` list equiv)**
- **Validation Macro-F1:** **`{best_model['va_macro_f1']:.4f}`** · Split Conformal `q_hat = {q_hat}` (`conf_floor = {conf_floor}`)

## Sample Auto-Synthesized & Sandbox-Verified TS Feature Functions
{feat_bullets}

## Drop-In Zero-Dependency Usage
```ts
import {{ predict }} from "./{out_ts_path.name}";

const out = predict("sample input...");
// out -> {{ label, probabilities, confidence, predictionSet, abstain }}
```
"""
    card_path.write_text(card_md, encoding="utf-8")
    (out_ts_path.with_suffix(".meta.json")).write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"[{task_id} DONE in {compile_seconds}s] gzip={bundle_info['gzip_kb']} KB | "
        f"p50={parity_info['warm_p50_ms']} ms | parity={parity_info['max_prob_diff']} | "
        f"calls={len(task_calls)} (${task_actual_usd:.4f} actual / ${task_list_usd:.4f} list)"
    )
    return summary


def main():
    parser = argparse.ArgumentParser(description="sift-compile: One-Click Zero-Dep TS Tiny Model Compiler")
    parser.add_argument("--spec", type=Path, required=True)
    parser.add_argument("--seed", type=Path, required=True)
    parser.add_argument("--val", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    compile_task(args.spec, args.seed, args.val, args.out)


if __name__ == "__main__":
    main()
