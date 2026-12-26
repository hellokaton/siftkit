# Changelog

All notable changes to `siftkit` are documented in this file.

## [0.3.0] - 2026-12-26

- Start with [one Markdown file](packages/sift-check/SKILL.md) or run an offline [local triage audit](packages/sift-check).
- Check for contradictory decisions, measure the net benefit of an extra field on later data and route uncertain requests back to review.
- Compare [six public evaluations](packages/sift-check/examples/RESULTS.md) with explicit false-positive counts, missed targets and measured latency.
- This GitHub release contains no model weights. The optional 0.2.0 base and both npm packages are unchanged.

## [0.2.0] - 2026-12-26

- Train, calibrate and evaluate a custom classifier on a CPU with the [local toolkit](packages/sift-compile/local).
- Compare four model configurations on two tasks as training sets grow from 45 to 480 examples.
- The bundled public GGUF is frozen. No fitted heads or training corpora are distributed. The DOM extractor and router APIs are unchanged.

## [0.1.1] - 2026-12-26

- Added an experimental offline Qwen3.5-4B adapter, CPU runner, bilingual examples and a checksum.
- Published seven sets of predictions on 1,000 synthetic cases with an interactive comparison of improvements and regressions.
- Updated package versions. The DOM model, router behavior and SiftJev GGUF are unchanged.

## [0.1.0] - 2026-12-25

### Added
- `siftdom`: Zero-dependency bilingual (ZH/EN) HTML article, Markdown, title, date, and `isArticle` extractor (`65.67 KB` gzipped, 2-stage stacked GBDT + 1D Viterbi DP).
- `sift-compile`: One-click task-agnostic tiny model compiler turning a 1-sentence spec + 30–50 seeds into `<10 KB` zero-dependency TypeScript classifiers with Split Conformal abstention.
- `sift-router`: Zero-dependency 3-tier calibrated cascade SDK (`noul`/`choice`/`score`, Split Conformal & Mondrian gating, safety check, daily USD circuit breaker).
- `sift-serve`: Local dual-model `llama.cpp` gateway serving `SiftJev-4B` and `Qwen3Guard-0.6B` over HTTP with `systemd` reference unit.
- `SiftJev-4B-GGUF` weights published on Hugging Face (`hellokaton/SiftJev-4B-GGUF`).
- Published `siftdom@0.1.0` and `sift-router@0.1.0` to npm with compiled ESM `dist/index.js` and `.d.ts` declarations (`0` runtime dependencies).
- Strict TypeScript configuration (`tsconfig.json`, `npm run typecheck`, `npm run build`) and automated tag-driven GitHub Release + npm provenance workflow (`.github/workflows/release.yml`, `docs/RELEASING.md`).
- Bilingual dark-only interactive lab website at `siftkit.hellokaton.me` with 170 EN/ZH examples and opt-in strict QA mode (`40/48 → 44/48`).
- GitHub Actions CI workflow (Node 22/24 tests, TypeScript strict check & build, Python syntax checks, hygiene/secret guard).
