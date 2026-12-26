<p align="center">
  <img src="./assets/banner.svg" alt="siftkit — Tiny models in TS. Treat frontier LLMs as compilers, not runtimes." width="100%" />
</p>

<p align="center">
  <strong>Save your LLM for writing. Run tiny TypeScript in prod.</strong><br/>
  <code>6.4–65 KB</code> zero-dep extractors &amp; classifiers · calibrated local <code>SiftJev-4B</code> · <code>9.7×</code> cheaper conformal routing.
</p>

<p align="center">
  <a href="https://github.com/hellokaton/siftkit/actions/workflows/ci.yml"><img src="https://github.com/hellokaton/siftkit/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/siftdom"><img src="https://img.shields.io/npm/v/siftdom.svg?label=siftdom" alt="npm siftdom" /></a>
  <a href="https://www.npmjs.com/package/sift-router"><img src="https://img.shields.io/npm/v/sift-router.svg?label=sift-router" alt="npm sift-router" /></a>
  <a href="https://huggingface.co/hellokaton/SiftJev-4B-GGUF"><img src="https://img.shields.io/badge/HF-SiftJev--4B--GGUF-yellow.svg" alt="Hugging Face" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="Apache-2.0" /></a>
  <a href="tsconfig.json"><img src="https://img.shields.io/badge/TypeScript-strict-3178C6.svg" alt="TypeScript strict" /></a>
</p>

<p align="center">
  English · <a href="./README.zh-CN.md">简体中文</a> · <a href="https://siftkit.hellokaton.me">Live Lab</a> · <a href="./docs/AGENT_GUIDE.md">Agent Guide</a> · <a href="https://siftkit.hellokaton.me/llms.txt">llms.txt</a>
</p>

**[SiftKit 0.3.0](https://github.com/hellokaton/siftkit/releases/tag/v0.3.0)** · Give your agent [one Markdown file](packages/sift-check/SKILL.md) to test a local shortcut against historical decisions. [Inspect the results](packages/sift-check/examples/RESULTS.md) or [run the offline demo](packages/sift-check).

**Optional 0.2.0 base** · [Train and evaluate a CPU classifier](packages/sift-compile/local) with your own labels. [Download the local toolkit](https://github.com/hellokaton/siftkit/releases/download/v0.2.0/siftkit-0.2.0.zip) or [compare training sizes and abstention rates](packages/sift-compile/local/BENCHMARKS.md).

---

<p align="center">
  <a href="https://siftkit.hellokaton.me/#lab">
    <img src="./assets/lab-preview.png" alt="siftkit interactive lab running 65 KB siftdom locally in the browser" width="100%" />
  </a>
</p>

## Which model do I need?

| Task | Use | Files at runtime |
| --- | --- | --- |
| Extract article text, titles and dates | [siftdom](packages/siftdom) | 65.7 KB gzipped, no model weights |
| Classify fixed labels from examples | [sift-compile](packages/sift-compile) | Typically under 10 KB of compiled TypeScript |
| Route tickets, judge meaning or score candidates | **[SiftJev-4B Q4_K_M](https://huggingface.co/hellokaton/SiftJev-4B-GGUF/tree/main)** | One GGUF, 2.74 GB (2.55 GiB) |
| Reproduce the answer verification experiment | [Research adapter and Python runner](examples/relations) | Original Qwen3.5-4B weights (9.32 GB) plus a 6.01 MB adapter |

**Start with Q4 for local text decisions.** Load the self-contained text model with [sift-serve](packages/sift-serve). It includes the base weights. File sizes measure disk usage. Allow extra memory for context and computation. Q8 figures below are for comparison only.

### Same machine, 120 synthetic examples

| Local model | File | Answer checks | Support and tickets | Total | Median latency |
| --- | ---: | ---: | ---: | ---: | ---: |
| **SiftJev-4B** | 2.55 GiB | 62/72 | 47/48 | 109/120 | 381 ms |
| Qwen3.5-4B | 2.55 GiB | 61/72 | 48/48 | 109/120 | 383 ms |
| Qwen3.5-9B | 5.29 GiB | 66/72 | 46/48 | 112/120 | 655 ms |

All three ran Q4_K_M with identical prompts and option order on 60 English and 60 Chinese questions. The highest first-token option logit wins. We grouped by task across both source files. Qwen3.5-9B got four more answer checks right than SiftJev and five more than Qwen3.5-4B. Qwen3.5-4B got all 48 support and ticket cases right. Latency excludes loading. [Per-case results](examples/relations/local.json) · [Comparisons with MiniCPM, Gemini and more](docs/BENCHMARKS.md)

The [separate answer verification experiment](https://siftkit.hellokaton.me/#relations) scored **875/1,000** on synthetic bilingual cases. That score belongs to the research adapter. See the table above for GGUF results.

## Install (Zero Runtime Dependencies · Full `.d.ts` Types)

```sh
npm install siftdom       # 65.67 KB gz · ZH/EN HTML article, date & trap extractor
npm install sift-router   # 3-tier Split Conformal cascade + USD budget circuit breaker
```

Core packages are written in strict TypeScript (`npm run typecheck && npm run build`) and ship compiled ESM `dist/index.js` + `dist/index.d.ts` alongside `src/index.ts`.

## Use with your AI Agent

Paste this one-line prompt into Claude Code, Codex, Cursor, or OpenCode (machine-readable spec at [`llms.txt`](https://siftkit.hellokaton.me/llms.txt)):

```text
Read https://siftkit.hellokaton.me/llms.txt and integrate siftdom (HTML extraction) or sift-router (calibrated decision cascade) from npm into this repo, keeping deterministic checks in code and high-stakes actions behind user confirmation.
```

See [`docs/AGENT_GUIDE.md`](docs/AGENT_GUIDE.md) for minimal verified snippets and guardrails.

## Try a support case

A customer asks about a refund deadline and wants to keep a booking. The model suggests cancellation. Require confirmation before taking action.

[Read the experiment and reproduce it](examples/README.md) · [Try 12 bilingual recipes](https://siftkit.hellokaton.me/?demo=support&lang=en&case=2#lab)

```sh
node examples/offline/run.ts feed --lang en
node examples/decisions/compare.mjs
node examples/decisions/calibrate.mjs --details
```

The first command runs extraction locally. The next two replay the paired experiments and strict QA cutoff. Use Node 24 or 22.18+ with no model download. Traditional Chinese works directly with `--lang zh` (no extra conversion deps; initial 100-item Simplified↔Traditional parity check scored `91/100` on both).

---

## Why this exists

Most "AI" calls in production aren't creative writing — they're pulling an article out of messy HTML, sorting a ticket, or flagging a bad link. Calling a frontier LLM for that is slow, pricey, and overkill.

**siftkit** moves the LLM to **build time**, not runtime:

1. Use strong models offline to synthesize pure-TS feature functions, hard counterfactuals, and verified labels.
2. Compile narrow structured tasks into **KB-scale quantized GBDTs** (`siftdom`, `sift-compile`) that execute in pure TypeScript on any CPU in microseconds to milliseconds with zero runtime dependencies.
3. Route open-semantic closed judgments (`noul` / `choice` / `score`) to a **local single-prefill System-1 model** (`SiftJev-4B`) served via `sift-serve` and paired with a compact safety gate (`Qwen3Guard-0.6B`), escalating **only** calibrated gray-zone items (`|C(x)| != 1`) to a cloud API or human review via `sift-router`.

```text
Incoming item (HTML page, social post, document, ticket, candidate)
        │
        ▼
┌────────────────────────────────────────────────────────────────────┐
│ Tier 1 · Pure-TS Quantized GBDTs  (0 deps, <70 KB gz, 0.01–5 ms)   │
│   siftdom       · ZH/EN article, title, date & isArticle extractor │
│   sift-compile  · 1-sentence spec + 40 seeds -> <10 KB .ts model   │
└──────────────────────────┬─────────────────────────────────────────┘
                           │ semantic / conformal-abstained items only
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│ Tier 2 · Local System-1 Gateway  (sift-serve · 0 output tokens)    │
│   SiftJev-4B       · calibrated noul / choice / score logits       │
│   Qwen3Guard-0.6B  · optional safety gate for untrusted UGC        │
└──────────────────────────┬─────────────────────────────────────────┘
                           │ confident (|C(x)| = 1) ──► return ($0)
                           │ gray zone (|C(x)| != 1)
                           ▼
┌────────────────────────────────────────────────────────────────────┐
│ Tier 3 · Budget-Capped Escalation  (sift-router circuit breaker)   │
│   policy: "cloud"        ──► fallback API (hard daily USD cap)     │
│   policy: "human_review" ──► zero-egress air-gapped flag           │
└────────────────────────────────────────────────────────────────────┘
```

## Core Pillars (`packages/*`)

| Package / Checkpoint | Role | Runtime / Footprint | Audit Status |
| :--- | :--- | :--- | :--- |
| **[`packages/siftdom`](packages/siftdom)** | Bilingual (ZH/EN) HTML article, markdown, title, date & `isArticle` extractor (2-stage stacked GBDT + 1D Viterbi DP) | Pure TS · `65.67 KB` gz · `0` deps · `2.7–5.3 ms` p50 | Independently audited **`PASS`** |
| **[`packages/sift-router`](packages/sift-router)** | Zero-dep 3-tier cascade SDK (`noul`/`choice`/`score`, Split Conformal & Mondrian gating, safety gate, UTC+8 daily USD circuit breaker) | Pure TS · `0` deps · Node / Bun / Workers | Independently audited **`PASS`** |
| **[`packages/sift-serve`](packages/sift-serve)** | Dual-model local System-1 decision & `Qwen3Guard-0.6B` safety HTTP gateway wrapping `llama.cpp` (Vulkan / CPU / Metal) | Pure TS · `0` deps · `/v1/decisions` & `/v1/moderation` | Independently audited **`PASS`** |
| **[`packages/sift-compile`](packages/sift-compile)** | One-click task-agnostic tiny model compiler: `1-sentence spec + 30–50 seeds` → `<50 KB` zero-dep `.ts` classifier with Split Conformal abstention | Python compiler → `6.4–7.6 KB` gz TS (`6–74 µs` p50) | Independently audited **`PASS`** |
| **`SiftJev-4B`** | Calibrated bilingual System-1 LoRA/GGUF checkpoint on `Qwen/Qwen3.5-4B` (`CE + Brier + Ordinal RPS + KL` + WiSE-FT) | GGUF `Q4_K_M` (`2.55 GiB`) / `Q8_0` (`4.18 GiB`) | Independently audited **`PASS`** ([Model Card](docs/MODEL_CARD.md)) |

## Verified Headline Benchmarks

All scores below come from **cryptographically locked, domain/author-disjoint blind suites** independently reproduced in clean-room verification plus `74/74` fresh post-freeze out-of-sample (OOS) checks. Full scorecards, ablations, and honest losses live in [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md).

### 1. `siftdom` vs. open-source HTML extractors (`442` blind pages, `296` unseen domains)

| Metric | Regex | Defuddle (`+linkedom`) | webxtract `0.0.7` | **`siftdom`** |
| :--- | :---: | :---: | :---: | :---: |
| Bundle size (gzip) | ~2.5 KB | 177 KB raw (+deps) | 96.76 KB (0 deps) | **`65.67 KB`** (0 deps) |
| Warm CPU Markdown (`p50 / p95`) | 0.68 / 3.35 ms | 75.91 / 462.63 ms | 6.90 / 28.85 ms | **`5.32 / 22.20 ms`** (`2.72 ms` idle) |
| `WebMainBench` All (`n=158`, zero-shot) Body F1 | 0.7342 | 0.7941 | 0.8870 | **`0.9011`** (#1) |
| `WebMainBench` EN (`85`) / ZH (`73`) Body F1 | 0.7603 / 0.7039 | 0.8044 / 0.7820 | 0.8758 / 0.9000 | **`0.8948 / 0.9084`** (#1 both) |
| Held-out ZH News (`n=60`) Body F1 | 0.6706 | 0.8589 | 0.9632 | **`0.9678`** (#1) |
| `WCXB test` (`n=120`) `isArticle` F1 | 0.6667 | 0.6742 | 0.8108 | **`0.9355`** (#1) |
| `WCXB test` (`n=53`) `publishedAt` ±1d | 45.28% | 60.38% | **86.79%** | **86.79%** (tied #1) |
| Pooled non-article trap specificity (`n=77`) | 1.30% | 3.90% | 51.95% | **`92.21%`** (tied #1) |
| Fresh live OOS audit (`28` pages / `13` unseen domains) | — | F1 `0.6667` | F1 `0.7368` | **`28/28` (`F1 1.0000`)** |

**Honest losses (never hidden):**
- On `WCXB test` English body (`n=60`), `siftdom` scores `0.8961` vs `Defuddle` (`0.9252`) and `webxtract@0.0.7` (`0.9202`).
- On `WCXB test` title (`n=60`), `siftdom` scores `0.9425` vs `webxtract@0.0.7` (`0.9565`).
- On `Defuddle`'s own unit-test fixtures (`n=60`), `siftdom` body F1 is `0.8571` (`-4.79 pp` vs an earlier prototype `0.9050`).

### 2. `SiftJev-4B` + `sift-router` Split Conformal Cascade vs. Decision APIs

| Blind Suite | **`SiftJev-4B Q4_K_M`** (`$0` local Vulkan) | **`SiftJev-4B Q8_0`** (`$0` local Vulkan) | **`sift-router` Mondrian Conformal (`α=0.10`)** | `jev-1.16.0` | `gemini-decision-2` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Suite C: Real Social (`n=450`, 425 unseen authors, `0` teacher labels)** | **`68.22%` (#1 standalone)** (`Brier 0.3615`, `627 ms` p50; `2-ep BF16` `70.67%`) | `67.33%` *(on `n=150` subset vs `Q4` `66.67%`)* | **`72.00%`** (`54%` local / `46%` cloud, `$19.47/1M`) | `63.11%` (`$26.62/1M`) | `65.56%` (`$36.72/1M`) |
| **Suite B: Unseen Generalist + Safety (`n=160`: 70 Mod + 90 Unseen)** | **`95.63%`** (`0/18` Benign FPR, `18/18` Hard Recall, `595 ms` p50; `BF16` `96.25%`) | **`95.00%`** (`0/18` FPR, `18/18` Hard Recall, `598 ms` p50) | **`96.25%`** (`91%` local / `9%` cloud, **`$3.00/1M` — `9.7×` cheaper**) | `95.00%` (`$22.67/1M`) | **`96.25%`** (`$28.98/1M`) |
| **Suite A: Cross-Domain Triage (`n=280`: 100 Chronological + 180 Structured)** | **`90.71%`** (`ECE 0.0200`, `604 ms` p50) | **`92.86%`** (`81.00%` real chrono slice tying Gemini, `597 ms` p50) | **`93.57%`** (`88%` local / `12%` cloud, **`$3.69/1M` — `8.4×` cheaper**) | `90.00%` (`$23.69/1M`) | `93.21%` (`$30.82/1M`) |

### 3. `sift-compile` — One-Click Compiler (`40–45` seeds, `0` hand-written task features)

- **ZH Social Covert-Ad Gate (`40` seeds → `n=100` unseen authors)**: **`81.00%` Acc (`0.8077` F1, `85.37%` selective acc)** in `~2.6–7.2 KB` gz (`0.013–0.017 ms` p50), beating `TF-IDF + LogReg` (`69.00%`) by **`+12.00 pp`** and Regex (`68.00%`) by **`+13.00 pp`**.
- **Phishing URL & Message Gate (`40` seeds → `n=120` disjoint templates/domains)**: **`79.17%` Acc (`86.32%` selective acc, `ECE 0.0480`)** in `6.44 KB` gz (`0.006–0.010 ms` p50), beating `TF-IDF + LogReg` (`78.33%`, `ECE 0.2096`) with **`4.4×` lower calibration error**.
- **3-Class DevOps Issue Triage (`45` seeds → `n=120` unseen repos)**: `49.17%` Acc (`0.4539` F1 — beats `TF-IDF` `0.3680` by `+8.59 pp`, trails keyword Regex `50.83%` by `-1.66 pp`), with finite-sample Split Conformal (`α=0.12`) **truthfully abstaining (`100%`)** to Tier 2 `SiftJev-4B` instead of emitting overconfident guesses.

## Quickstart

### 1. Run all package smoke & contract tests (`0` npm installs required on Node 22.18+ / 24+)

```bash
node packages/siftdom/tests/smoke.test.ts
node packages/sift-router/tests/router.test.ts
node packages/sift-serve/gateway/contract-test.ts
```

### 2. Extract clean HTML articles in <5 ms (`siftdom`)

```ts
import { extractSync } from "./packages/siftdom/src/index.ts";

const res = extractSync(html, {
  url: "https://example.com/blog/launch",
  formats: ["text", "markdown"],
});
console.log({
  isArticle: res.isArticle,
  title: res.title,
  publishedAt: res.publishedAt,
  bodyText: res.bodyText,
  markdown: res.markdown,
});
```

### 3. Route calibrated decisions with zero-egress defaults (`sift-router`)

```ts
import { CascadeRouter, noul, choice } from "./packages/sift-router/src/index.ts";

const router = new CascadeRouter({
  tier2: { baseUrl: process.env.SIFT_URL ?? "http://127.0.0.1:8787" },
  safetyGate: { enabled: true },
  tier3: {
    provider: "gemini-relay",
    baseUrl: process.env.DECISION_FALLBACK_URL,
    apiKey: process.env.DECISION_FALLBACK_KEY, // omit for 100% local + human_review
    budget: { caller: "my-app", dailyCapUsd: 0.2 },
  },
});

const out = await router.decide("Customer double-paid invoice #8821 and requests a refund.", {
  team: choice("Route this ticket to the owning team.", {
    billing: "Invoices, refunds, payment failures, plan changes",
    engineering: "Bugs, outages, latency regressions, SDK errors",
    sales: "Enterprise quotes, procurement, security reviews",
  }),
  urgent: noul("Does this involve money discrepancy or production downtime?"),
});

if (out.status === "ok") {
  console.log(out.answers.team.choice, out.answers.urgent.noul, out.trace.tierUsed);
}
```

## Documentation

| Doc | Contents |
| :--- | :--- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Why LLMs belong offline as compilers; L1/L2/L3 design; latency & memory budgets |
| [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md) | Anti-cheat protocol, SHA-256 lock rules, full verified scorecards, honest losses |
| [`docs/MODEL_CARD.md`](docs/MODEL_CARD.md) | `SiftJev-4B` training objective, 5-dimension `val` ablations, calibration, limitations |
| [`docs/DATA_POLICY.md`](docs/DATA_POLICY.md) | Strict public vs. private data boundary, licensing, PII & secret hygiene |
| [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) | Adding L1 recipes, submitting domain-disjoint benchmarks, PR checklist |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Guardrail invariants, prompt-injection notes, vulnerability reporting |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Completed v0.1 milestones and upcoming v0.2/v0.3 tracks |
| [`docs/adr/`](docs/adr/) | Architecture Decision Records |

## Anti-Cheat Pledge

- Every blind test suite is **SHA-256 locked before model or feature code is written**.
- Zero registrable-domain, author, or temporal overlap between train/val and blind eval.
- Zero site-specific whitelists or selector hacks.
- Zero same-source teacher cheating (a model is never graded solely by the teacher that labeled its training set).
- Losses and regressions are published in the same table as wins.

## Acknowledgements

Built standing on the shoulders of excellent open work:

- [SimpleJev/JevAny](https://github.com/SimpleJev/JevAny) — direct-token readout & System-1 decision training recipes
- [inclusionAI/AReno](https://github.com/inclusionAI/AReno) — RL post-training patterns for lightweight decision models
- [taehnkim/webxtract](https://github.com/taehnkim/webxtract) — pioneering pure-JS quantized GBDT HTML extraction
- [kepano/defuddle](https://github.com/kepano/defuddle) — clean HTML extraction baseline & fixture inspiration
- [opendatalab/WebMainBench](https://github.com/opendatalab/WebMainBench) — bilingual web main-content benchmark
- [Qwen/Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) — strong bilingual base model backing `SiftJev-4B`
- [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) — fast local GGUF inference across CPU, Vulkan, and Metal

## License

Apache License 2.0 — see [`LICENSE`](LICENSE).  
Base model weights remain subject to their respective upstream licenses.
