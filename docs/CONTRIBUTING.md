# Contributing to `siftkit`

Thank you for helping make small, calibrated models practical in real software.

## Development Principles

- **Minimal runtime dependencies.** `siftdom` and `sift-router` ship with **zero** npm dependencies. Keep it that way.
- **Measure before claiming.** Every accuracy, latency, or bundle-size claim must include a reproducible command, hardware note, and honest regression check.
- **Never trade integrity for a leaderboard score.** Read [`docs/BENCHMARKS.md`](BENCHMARKS.md) before touching evaluation code or data splits.

## Adding a New L1 Recipe (`sift-forge`)

1. Provide a reproducible data generator or public dataset downloader (see [`docs/DATA_POLICY.md`](DATA_POLICY.md)).
2. Split train / val / blind **by entity, domain, author, or timestamp** — never random row splits on correlated documents.
3. Lock the blind split with SHA-256 before tuning features or hyperparameters.
4. Export a standalone zero-dependency `.ts` artifact (`<50 KB` target) and verify parity between Python and TypeScript predictions (`max |Δp| < 1e-4` or documented quantization tolerance).
5. Include a baseline comparison against simple heuristics and report both wins and failure modes.

## Submitting a Benchmark Suite (`sift-bench`)

- Verify license permits evaluation use.
- Check zero overlap against existing train/val sets (eTLD+1 domain, author, content hash, and 7-token shingle overlap).
- Document retrieval date, sample size `n`, class balance, and scoring metric definition.

## Pull Request Checklist

- [ ] Tests pass locally for every touched package
- [ ] Zero secrets, PII, internal URLs, or raw restricted datasets in the diff
- [ ] Bundle size and warm CPU latency reported for any `siftdom` / `sift-router` change
- [ ] Losses or regressions listed honestly in the PR description
- [ ] Docs updated alongside behavior changes
