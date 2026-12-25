# ADR 0001: Two-Tier Tiny-Model Architecture + Conformal Cascade

- **Status:** Accepted
- **Date:** 2026-12-25
- **Author:** `hellokaton`

## Context

Early experiments evaluated replacing all classification, extraction, and triage calls with a single 4B fine-tuned LLM served on a dedicated cloud GPU. Cost modeling showed two problems:
1. Always-on GPU hosting is significantly more expensive than cheap commercial decision APIs at low-to-medium volume.
2. Many high-frequency tasks (HTML boilerplate stripping, metadata extraction, obvious spam filtering, structured ranking) do not need a multi-billion-parameter model at all.

## Decision

Split the runtime into **two local tiers plus an optional capped escalation tier**:
- **Tier 1 (`siftdom`, `sift-forge`)**: Compile narrow structured tasks into `<70 KB` pure-TypeScript quantized GBDTs running in `0.03–5.5 ms` on CPU with zero dependencies.
- **Tier 2 (`SiftJev-4B` + `Qwen3Guard-0.6B`)**: Serve a single-prefill (`0` output tokens) System-1 model locally on consumer hardware (CPU/iGPU/Apple Silicon) for open-semantic closed decisions.
- **Tier 3 (`sift-router` escalation)**: Use Split Conformal Prediction (`|C(x)| != 1`) to escalate only genuinely uncertain items — either to a budget-capped cloud API or to `human_review` (zero-egress mode).

## Consequences

- **Positive**: Dramatically lower latency and marginal cost; zero external egress when desired; each tier can be upgraded, audited, and rolled back independently.
- **Negative**: Slightly more surface area than calling one hosted endpoint; requires maintaining held-out calibration sets for conformal thresholds.
