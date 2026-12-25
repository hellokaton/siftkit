# Architecture

siftkit applies one rule to production AI systems: **use large models offline to generate, critique, and verify; ship the smallest calibrated artifact that satisfies the error budget at runtime.**

## Why Three Tiers?

| Tier | Model class | Footprint | Latency (p50) | Best for | Marginal cost |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | Quantized GBDT compiled to pure TS (`siftdom`, `sift-forge`) | `12–66 KB` gzip | `0.03–5.5 ms` CPU | Structural extraction (HTML, DOM, metadata), deterministic spam/noise gates, feature-based reranking | `$0` |
| **Tier 2a** | Compact guard encoder/decoder (`Qwen3Guard-0.6B` Q8_0) | `~805 MB` | `~130–280 ms` | Untrusted UGC safety gating with low benign false-positive rate | `$0` |
| **Tier 2b** | Single-prefill System-1 LLM (`SiftJev-4B` Q4_K_M / `9B` Q4_K_M) | `~2.7–5.7 GB` | `~450–1,150 ms` | Open-semantic closed questions (`noul`, `choice`, `score`) requiring world knowledge or ZH/EN nuance | `$0` |
| **Tier 3** | Commercial decision / frontier API | Remote | `500–1,500 ms` | Ambiguous gray-zone items (`|C(x)| != 1`), multimodal image decisions, cold-start tasks | Capped daily USD |

## Key Design Decisions

### 1. Single-prefill logit readout (`0` output tokens)
Unlike chat models that decode JSON token-by-token, System-1 decision models run a **single forward pass** and normalize answer-slot logits (`A–Z` / calibrated head) into proper probabilities:

- **Faster and cheaper**: no autoregressive decoding loop, deterministic schema (`Top1Valid ~100%`).
- **Directly calibratable**: optimizes `CE + Brier + Ranked Probability Score (RPS) + KL` instead of pure cross-entropy, producing trustworthy confidence scores for downstream routing.
- **No regex JSON repair**: eliminates malformed structured outputs.

### 2. Two-stage stacked GBDTs for structured DOM extraction (`siftdom`)
Single-pass block classifiers miss context (e.g., short lead sentences, adjacent captions, wrapper `<div class="sidebar">` containers). `siftdom` splits inference into:

1. **Arena HTML parser** (zero dependencies, handles malformed HTML, inline split words, `<link rel="canonical">`, multi-line JSON-LD).
2. **Stage-1 block GBDT (`blockS1`)** — 49 structural/lexical features per block, 5-fold domain-grouped out-of-fold probabilities.
3. **Stage-2 stacked GBDT (`blockS2`)** — 30 neighborhood & container consensus features (`[i-3..i+3]` window, rolling word-weighted means, parent/grandparent prose agreement).
4. **1D Viterbi DP smoother** — penalizes single-block flips inside contiguous prose containers.
5. **Dedicated auxiliary heads** — exact-F1 regression title ranker, multilingual date ranker, and 50%-URL-dropout `isArticle` classifier.

All five heads pack into `bfloat16`/`u16` base64-encoded trees inside one standalone TypeScript file (`65.67 KB` gzipped).

### 3. Split Conformal & Mondrian gating (`sift-router`)
Hand-picked probability cutoffs (`if (p < 0.2) drop()`) break whenever class priors shift. For imbalanced pipelines (e.g. ~5% positive rate), a naive `0.15` threshold can drop most true positives.

`sift-router` replaces heuristics with held-out **Split Conformal Prediction**:
- **Multi-class (`choice` / `score`)**: Least Ambiguous Set-Valued Classifier (LAC). Only auto-accepts when the prediction set has size `|C(x)| == 1`. Empty or multi-label sets escalate to Tier 3 or `human_review`.
- **Asymmetric binary (`noul`)**: Mondrian class-conditional calibration (`alphaNeg`, `alphaPos`) lets callers bound false negatives (missed incidents/launches) independently from false positives.

### 4. Failure modes & hard invariants
- **Tiny models never own irreversible authority.** Financial execution, ACL/auth checks, and destructive writes remain enforced by deterministic code and human confirmation.
- **Fail-open vs. fail-closed by task.** Discovery/triage filters fail-open (pass uncertain items downstream). Safety/moderation gates fail-closed to `review=true` or block-queue on timeout.
- **Zero-egress mode.** Omit Tier 3 credentials and `sift-router` never sends payloads outside the local network; gray-zone items return `review=true`.

## Hardware Targets

| Workload | Pure CPU (AVX2 / AVX-512) | Consumer iGPU (Vulkan UMA) | Apple Silicon (MLX) | Cloud GPU (Training only) |
| :--- | :---: | :---: | :---: | :---: |
| `siftdom` / `sift-forge` | `<6 ms` (ideal) | — | `<5 ms` | Not needed |
| `Qwen3Guard-0.6B` Q8_0 | Viable (~0.3–0.6s) | `~130–280 ms` | Fast | — |
| `SiftJev-4B` Q4_K_M | Slow (~1–2s+) | `~450–650 ms` | Fast | 20–45 min LoRA on A100 (~$1–2) |
| Multimodal image decisions | Not recommended | Marginal | Marginal | Keep on cloud API |

> Note: Cloud GPUs are used strictly for **short, ephemeral LoRA training runs** with immediate teardown and verified zero lingering spend — never for always-on inference when a local host or API is cheaper.
