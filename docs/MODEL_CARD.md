# Model Card — `SiftJev-4B`

[Download SiftJev-4B Q4_K_M](https://huggingface.co/hellokaton/SiftJev-4B-GGUF/tree/main) for local text decisions. This file contains the base and learned updates in one quantized text model. Its 2,741,249,120 bytes are 2.74 GB or 2.55 GiB. The Q8 checkpoint below is an internal comparison. See [hashes](../MODELS_SHA256.txt) and the [separate answer checking experiment](../examples/relations).

## Model Summary

| Field | Value |
| :--- | :--- |
| **Model name** | `SiftJev-4B` |
| **Author** | `hellokaton` |
| **Base model** | `Qwen/Qwen3.5-4B` (selected over warm-start adapters after beating them by `+2.43 pp` on held-out `val`) |
| **Adapter architecture** | LoRA (`r=32, alpha=64`), `64.93M` trainable parameters (`1.41%` of base) across attention, Gated DeltaNet (`in_proj_*`, `out_proj`), and MLP projections |
| **Task family** | Calibrated single-prefill System-1 decisions (`noul`, `choice`, `score`) in Chinese and English (`0` output tokens) |
| **Quantization targets** | GGUF `Q4_K_M` (`2,741,249,120` bytes) and `Q8_0` (`4,482,400,128` bytes) for `llama.cpp` |
| **License** | Apache-2.0 (adapter/merged release subject to upstream `Qwen3.5-4B` license terms) |

## Intended Use & Out-of-Scope Uses

**Intended for:**
- High-frequency, closed-schema classification, triage, relevance scoring, and routing where single-prefill probabilities replace brittle autoregressive JSON parsing.
- Local/self-hosted deployments (`sift-serve`) requiring zero external egress and predictable sub-second latency.
- Tier-2 engines inside `sift-router` paired with Split Conformal Prediction and optional cloud escalation.

**Explicitly NOT intended for:**
- Open-ended text generation, translation, summarization, or multi-step code/math reasoning.
- Unsupervised execution of irreversible financial, legal, medical, or access-control decisions.
- Safety enforcement *alone* on adversarial UGC — pair with `Qwen3Guard-0.6B` (`/v1/moderation`) and deterministic rules.

## Verified Training & Calibration Recipe

- **Reference backbone selection (`val`, `n=948`)**: Clean `Qwen/Qwen3.5-4B` (`70.89%` Acc, `0.4014` Brier, composite obj `0.5637`) beat `JevAny-4B-Direct-Token-LoRA` (`68.46%` Acc, `0.4148` Brier, obj `0.5736`) by **`+2.43 pp`** and was selected as `pi_ref`.
- **Composite Proper-Scoring Objective**: `CE + Brier + Ranked Probability Score (RPS) + KL regularization` reduced `VAL` ECE by **`-29.1%` (`0.0227` vs `0.0320`)**, `Suite A` ECE by **`-33.5%`**, and real-social ordinal `score` (`0..3`) MAE by **`-35.0%` (`0.9400` vs `1.4467`)** compared to a step-matched `CE-Only` ablation.
- **Weight-space ensembling**: Held-out `val`-only **WiSE-FT** sweep (`alpha in {0.0, 0.5, 0.7, 0.85, 1.0}`) improved proper-score objective monotonically `0.5636 -> 0.3140` (`Val Acc 70.89% -> 83.33%`), selecting `alpha* = 1.00`.
- **5-Fold CV Post-Hoc Calibration (`val`)**: `contextual_prior_debias` (`T=0.90`) selected on `Q4_K_M`; `vector_qtype_scaling` reduced `VAL` OOF ECE by `-50.0%` (`0.0338 -> 0.0169`).
- **Training compute**: Ephemeral `NVIDIA A100-SXM4-80GB` (`gradient_checkpointing` ON, `14.75 GB` VRAM, `$2.84` total compute spend, verified `0` active pods post-teardown).

## Data Summary & Privacy

- Mixture of `8,476` publicly licensed decision/classification examples, author-disjoint multi-platform Chinese/English social posts, and synthetic edge-case templates (`0` hash or author overlap against `val` `n=948` and all `890` blind test items).
- **No private enterprise records, invoices, chat logs, or personal contact info are included in any public release.** Raw scraped social texts are excluded from git; see [`docs/DATA_POLICY.md`](DATA_POLICY.md).

## Verified Blind Evaluation (`llama.cpp` Vulkan GGUF)

| Blind Suite | `SiftJev-4B Q4_K_M` (`2.55 GiB`) | `SiftJev-4B Q8_0` (`4.18 GiB`) | `p50` Latency (`Vulkan0`) |
| :--- | :---: | :---: | :---: |
| `Suite A` Cross-Domain (`n=280`) | **`90.71%`** (`F1 0.9229`, `Brier 0.1345`, **`ECE 0.0200`**) | **`92.86%`** (`F1 0.9409`, `Brier 0.1227`, Real Chrono `81.00%`) | `597–604 ms` |
| `Suite B` Unseen Generalist + Safety (`n=160`) | **`95.63%`** (`F1 0.9461`, `Brier 0.0792`, `0/18` Benign FPR, `18/18` Hard Recall, Unseen-90 `94.44%`) | **`95.00%`** (`0/18` Benign FPR, `18/18` Hard Recall) | `595–598 ms` |
| `Suite C` Real Social Expanded (`n=450`, 425 unseen authors) | **`68.22%` (#1 overall)** (`F1 0.6395`, `Brier 0.3615`, `ECE 0.0620`; `safety_promo` `92.00%`; `n=150` subset `66.67%`) | `67.33%` *(on `n=150` subset)* | `617–627 ms` |

## Limitations & Failure Modes

1. **Aleatoric ceiling on text-only social engagement prediction**: While `post_category` and `safety_promo` reach `85–92%`, predicting 4-tier viral engagement from text alone has an inherent `~30–35%` ceiling across both local and frontier cloud models — use `sift-router` conformal abstention on high-entropy `score` queries.
2. **`Q4_K_M` vs. `Q8_0` quantization sensitivity on noisy chronological feeds**: `Q8_0` gains `+2.15 pp` over `Q4_K_M` on Suite A (`92.86%` vs `90.71%`) at `+1.63 GiB` memory cost.
3. **Text-only**: Does not inspect images or video frames; route multimodal inputs to a vision-capable endpoint.

## Release Gate Checklist

- [x] Local `Q4_K_M` & `Q8_0` GGUF artifacts exported and SHA-256 checksummed (`MODELS_SHA256.txt`)
- [x] Ephemeral cloud training pod confirmed terminated (`active pods = []`, `spend/hr = $0.00`)
- [x] `CE-only` vs. composite proper-scoring ablation recorded honestly
- [x] Independent verifier reproduced blind metrics & passed `12/12` fresh unseen OOS live HTTP checks
- [x] Zero PII, secrets, or proprietary text confirmed in release bundle
- [x] [Q4_K_M weights on Hugging Face](https://huggingface.co/hellokaton/SiftJev-4B-GGUF/tree/main) and [source on GitHub](https://github.com/hellokaton/siftkit) are public.
